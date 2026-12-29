#!/usr/bin/env python3
"""Озвучка сценария по ролям: script.json -> build/voice.wav, build/timing.json.

Говорит Chatterbox ("engine": "chatterbox" в сценарии) или Supertonic 3. Времени слов они не отдают,
поэтому ту же фразу тихонько проговаривает Piper, у которого тайминги есть, и одна запись совмещается с другой (DTW).
"""
import hashlib, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, sherpa_onnx, soundfile as sf
from piper_tts import PiperVoice
from piper_tts.config import SynthesisConfig
from scipy.signal import butter, resample_poly, sosfiltfilt

ROOT = Path(__file__).resolve().parent.parent
ep = Path(sys.argv[1]).resolve(); script = json.loads((ep / "script.json").read_text())
out = ep / "build"; out.mkdir(exist_ok=True)
M = ROOT / "models/supertonic"; SR = 44100; HOP = 0.01
C = sherpa_onnx
if script.get("engine") != "chatterbox": tts = C.OfflineTts(C.OfflineTtsConfig(model=C.OfflineTtsModelConfig(supertonic=C.OfflineTtsSupertonicModelConfig(
    *[str(M / f) for f in ("duration_predictor.int8.onnx", "text_encoder.int8.onnx", "vector_estimator.int8.onnx", "vocoder.int8.onnx", "tts.json", "unicode_indexer.bin", "voice.bin")]), num_threads=4)))
piper = PiperVoice.load(ROOT / "models/ru_RU-dmitri-medium.onnx", include_alignments=True)

CACHE = out / "voice-cache"; CACHE.mkdir(exist_ok=True)
def speak(text, v):
    f = CACHE / (hashlib.md5(json.dumps([text, v], ensure_ascii=False, sort_keys=True).encode()).hexdigest() + ".npy")
    if not f.exists(): np.save(f, synth(text, v))
    return np.load(f)

def key(o): return hashlib.md5(json.dumps(o, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
def polish(a):
    i = np.where(np.abs(a) > 0.016 * np.abs(a).max())[0]
    a = a[max(0, i[0] - 700):i[-1] + 5000].copy(); n = min(1500, len(a)); a[-n:] *= np.linspace(1, 0, n)
    return a / np.sqrt((a[np.abs(a) > 0.02] ** 2).mean()) * 0.15              # ровная громкость ролей

def warm(a, db):  # добавить грудных низов
    return (a + (10 ** (db / 20) - 1) * sosfiltfilt(butter(1, (95, 210), "band", fs=SR, output="sos"), a)).astype(np.float32) if db else a

def chatter(lines):  # все реплики разом: модель грузится один раз на поток
    jobs = []
    for l in lines:
        v = script["voices"][l.get("who", "диктор")]; o = {k: v[k] for k in ("prompt", "exaggeration", "cfg", "temp", "seed") if k in v}
        o.update({k: l[k] for k in ("exaggeration", "cfg", "temp", "seed") if k in l}); o["text"] = l.get("say", l["text"]).replace("'", "\u0301")
        if o.get("prompt"): o["prompt"] = f"models/voices/{o['prompt']}"
        jobs.append({**o, "out": str(CACHE / (key(o) + ".wav"))})
    todo = [j for j in jobs if not os.path.exists(j["out"])]; ps = []
    for k in range(2):  # два процесса по два потока
        part = todo[k::2]
        if part: p = subprocess.Popen([ROOT / ".venv-voice/bin/python", ROOT / "tools/chatterbox_say.py"], stdin=subprocess.PIPE, stderr=subprocess.DEVNULL, env={**os.environ, "THREADS": "2"}); p.stdin.write(json.dumps(part).encode()); p.stdin.close(); ps.append(p)
    if any([p.wait() for p in ps]): sys.exit("Chatterbox не справился, запустите tools/chatterbox_say.py отдельно")
    res = []
    for l, j in zip(lines, jobs):
        a, sr = sf.read(j["out"], dtype="float32"); v = script["voices"][l.get("who", "диктор")]; st = l.get("pitch", v.get("pitch", 0))
        res.append(polish(warm(resample_poly(a, SR // 100, int(round(sr * 2 ** (st / 12) / 100))), v.get("warm", 0))))   # выше тон, чуть бодрее темп
    return res

def synth(text, v):
    g = C.GenerationConfig(); g.sid = v["sid"]; g.num_steps = 16; g.extra["lang"] = "ru"
    p = 2 ** (v.get("pitch", 0) / 12); g.speed = v.get("speed", 1.15) / p
    r = tts.generate(text, g); a = np.array(r.samples, np.float32); assert r.sample_rate == SR
    if p != 1: a = resample_poly(a, 1000, int(round(1000 * p)))            # высота меняется, темп учтён в speed
    return polish(a)

def piper_words(text):
    parts, words, pos = [], [], 0
    for ch in piper.synthesize(text, SynthesisConfig(noise_scale=0.0, noise_w_scale=0.0), include_alignments=True):
        t, cur = pos, None
        for p in ch.phoneme_alignments:
            s, t = t, t + p.num_samples
            if p.phoneme == " " and cur: words.append(cur); cur = None
            if p.phoneme in " ^$_.,!?;:": continue
            cur = [cur[0] if cur else s, t]
        if cur: words.append(cur)
        parts.append(ch.audio_float_array); pos += len(parts[-1])
    sr = piper.config.sample_rate
    return np.concatenate(parts), sr, [(s / sr, e / sr) for s, e in words]

def feats(a, sr):
    a = resample_poly(a, 16000, sr); w, h = 400, int(16000 * HOP); n = max(1, (len(a) - w) // h)
    fr = np.stack([a[i * h:i * h + w] for i in range(n)]) * np.hanning(w); sp = np.abs(np.fft.rfft(fr, 512)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700); ed = 700 * (10 ** (np.linspace(mel(80), mel(7600), 34) / 2595) - 1) / 16000 * 512
    k = np.arange(257); fb = np.stack([np.clip(np.minimum((k - ed[i]) / (ed[i + 1] - ed[i]), (ed[i + 2] - k) / (ed[i + 2] - ed[i + 1])), 0, None) for i in range(32)])
    x = np.log(sp @ fb.T + 1e-6 * sp.max()); e = x.mean(1, keepdims=True); x = x - e
    x = (x - x.mean(0)) / (x.std(0) + 1e-6); e = (e - e.mean()) / (e.std() + 1e-6)
    d = np.vstack([np.zeros((1, 32)), np.diff(x, axis=0)])
    return np.hstack([x, d * 0.7, e * 4])

def align(a, text):
    b, bsr, words = piper_words(text); A, B = feats(b, bsr), feats(a, SR); n, m = len(A), len(B)
    D = ((A[:, None] - B[None]) ** 2).sum(2) ** 0.5
    pen = np.abs(np.arange(n)[:, None] / n - np.arange(m)[None] / m); D = D + 40 * np.clip(pen - 0.12, 0, None)
    cost = np.full((n + 1, m + 1), np.inf); cost[0, 0] = 0; bt = np.zeros((n, m), np.int8)
    for q in range(n + m - 1):                                            # по антидиагоналям, векторно
        i = np.arange(max(0, q - m + 1), min(n, q + 1)); j = q - i
        c = np.stack([cost[i, j], cost[i, j + 1] + 1.2, cost[i + 1, j] + 1.2]); k = c.argmin(0)
        bt[i, j] = k; cost[i + 1, j + 1] = D[i, j] + c[k, np.arange(len(i))]
    i, j, mp = n - 1, m - 1, np.zeros(n)
    while i >= 0 and j >= 0:
        mp[i] = j; k = bt[i, j]; i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
    f = lambda t: mp[min(n - 1, max(0, int(t / HOP)))] * HOP
    return [[f(s), max(f(e), f(s) + 0.05)] for s, e in words]

GAP = {"same": 0.13, "swap": 0.07}; LEAD, TAIL = 0.12, script.get("tail", 1.5)
def fit(a, sec):  # точная длина реплики: после правки текста остальной ролик не сдвигается
    n = int(sec * SR + 1e-6); a = np.pad(a, (0, max(0, n - len(a))))[:n].copy(); a[-600:] *= np.linspace(1, 0, 600); return a
clips = chatter(script["lines"]) if script.get("engine") == "chatterbox" else [speak(l["text"], script["voices"][l.get("who", "диктор")]) for l in script["lines"]]
clips = [fit(a, l["fit"]) if "fit" in l else a for a, l in zip(clips, script["lines"])]
with ThreadPoolExecutor(4) as ex: als = list(ex.map(align, clips, [l["text"] for l in script["lines"]]))

audio, pos, lines, prev = [np.zeros(int(SR * LEAD), np.float32)], LEAD, [], None
for l, a, al in zip(script["lines"], clips, als):
    who = l.get("who", "диктор")
    if prev is not None: g = max(0.02, l["at"] - pos) if "at" in l else l.get("pause", GAP["same" if who == prev else "swap"]); audio.append(np.zeros(int(SR * g), np.float32)); pos += g
    show = [re.sub(r'[.,!?:;«»"…]+$|^[«"]+', "", t) if who == "диктор" else re.sub(r"[,.;:]+$", "", t) for t in l["text"].split()]
    assert len(show) == len(al), (show, len(al))
    q = {"id": l["id"], "who": who, "text": l["text"], "start": round(pos, 3), "end": round(pos + len(a) / SR, 3),
         "words": [{"w": w, "s": round(pos + s, 3), "e": round(pos + e, 3)} for w, (s, e) in zip(show, al)]}
    if who != "диктор":  # огибающая для губ, 60 точек в секунду
        h = SR // 60; q["lips"] = [round(float(min(1, np.sqrt((a[i:i + h] ** 2).mean()) / 0.16)), 2) for i in range(0, len(a), h)]
    lines.append(q); audio.append(a.astype(np.float32)); pos += len(a) / SR; prev = who
audio.append(np.zeros(int(SR * TAIL), np.float32)); a = np.concatenate(audio); a = a / np.abs(a).max() * 0.9
sf.write(out / "voice.wav", a, SR, subtype="PCM_16"); dur = round(len(a) / SR, 3)
(out / "timing.json").write_text(json.dumps({"title": script["title"], "duration": dur, "lines": lines}, ensure_ascii=False, indent=1))
print(f"озвучка {dur} c, слов {sum(len(l['words']) for l in lines)}")
