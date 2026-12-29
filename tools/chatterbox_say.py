#!/usr/bin/env python3
"""Говорит голосом Chatterbox Multilingual V3 (запускать из .venv-voice).

На входе JSON-список заданий: text (ударения знаком U+0301), out (wav), seed,
prompt (образец голоса; без него родной голос модели), exaggeration, cfg, temp.
Готовые файлы не переделываются.
"""
import json, os, sys, time, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
import soundfile as sf, torch
import chatterbox.models.tokenizers.tokenizer as tok
tok.add_russian_stress = lambda t: t                     # ударения уже стоят в тексте
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

ROOT = Path(__file__).resolve().parent.parent
jobs = [j for j in json.load(sys.stdin) if not os.path.exists(j["out"])]
if not jobs: sys.exit()
torch.set_num_threads(int(os.environ.get("THREADS", 4)))
tts = ChatterboxMultilingualTTS.from_local(ROOT / "models/chatterbox", "cpu", t3_model="v3")
own, cur = tts.conds, None
for j in sorted(jobs, key=lambda j: j.get("prompt") or ""):
    p, ex = j.get("prompt"), j.get("exaggeration", 0.5)
    if p != cur or cur is None:
        if p: tts.prepare_conditionals(str(ROOT / p), exaggeration=ex)
        else: tts.conds = own
        cur = p
    torch.manual_seed(j.get("seed", 1)); t = time.time()
    a = tts.generate(j["text"], "ru", exaggeration=ex, cfg_weight=j.get("cfg", 0.5), temperature=j.get("temp", 0.8))[0].numpy()
    sf.write(j["out"], a, tts.sr, subtype="PCM_24")
    print(f"{Path(j['out']).name}: {len(a) / tts.sr:.1f} c за {time.time() - t:.0f} c", flush=True)
