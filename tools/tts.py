#!/usr/bin/env python3
"""Озвучка сценария: script.json -> build/voice.wav + build/timing.json (тайминг каждого слова)."""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
from piper_tts import PiperVoice
from piper_tts.config import SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
ep = Path(sys.argv[1]).resolve()
script = json.loads((ep / "script.json").read_text())
out = ep / "build"; out.mkdir(exist_ok=True)

voice = PiperVoice.load(ROOT / "models" / f"ru_RU-{script.get('voice', 'dmitri')}-medium.onnx", include_alignments=True)
sr = voice.config.sample_rate
cfg = SynthesisConfig(length_scale=1 / script.get("speed", 1.1), noise_scale=0.6, noise_w_scale=0.7)
GAP_LINE, GAP_SENT, LEAD, TAIL = 0.16, 0.12, 0.15, script.get("tail", 0.9)

audio, lines, pos = [np.zeros(int(sr * LEAD), np.float32)], [], int(sr * LEAD)

def add(a):
    global pos
    audio.append(a.astype(np.float32)); pos += len(a)

for line in script["lines"]:
    # «сказать|показать»: слева то, что произносится, справа то, что в субтитрах
    toks = line["text"].split()
    say = " ".join(t.split("|")[0] for t in toks)
    show = [re.sub(r'[.,!?:;«»"…]+$|^[«"]+', "", t.split("|")[-1]) for t in toks]
    words, w0 = [], None
    start = pos / sr
    for chunk in voice.synthesize(say, cfg, include_alignments=True):
        a, al = chunk.audio_float_array, chunk.phoneme_alignments
        assert al, "модель без выравнивания"
        # обрезаем тишину по краям предложения
        idx = np.where(np.abs(a) > 0.012)[0]
        lo, hi = max(0, idx[0] - 300), min(len(a), idx[-1] + 900)
        base, t, cur = pos - lo, 0, None
        for p in al:
            s, t = t, t + p.num_samples
            if p.phoneme in " ^$" or p.phoneme in ".,!?;:":
                if p.phoneme == " " and cur: words.append(cur); cur = None
                continue
            if p.phoneme == "_": continue
            cur = [cur[0] if cur else (base + s) / sr, (base + t) / sr]
        if cur: words.append(cur)
        add(a[lo:hi]); add(np.zeros(int(sr * GAP_SENT)))
    assert len(words) == len(show), (len(words), len(show), show)
    lines.append({"id": line["id"], "text": " ".join(show), "start": start, "end": pos / sr - GAP_SENT,
                  "words": [{"w": w, "s": round(max(s, start), 3), "e": round(e, 3)} for w, (s, e) in zip(show, words)]})
    add(np.zeros(int(sr * GAP_LINE)))

add(np.zeros(int(sr * TAIL)))
a = np.concatenate(audio); a = a / np.abs(a).max() * 0.9
sf.write(out / "voice.wav", a, sr)
dur = len(a) / sr
(out / "timing.json").write_text(json.dumps({"title": script["title"], "duration": round(dur, 3), "lines": lines}, ensure_ascii=False, indent=1))
print(f"озвучка {dur:.1f} c, слов {sum(len(l['words']) for l in lines)}")
