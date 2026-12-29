#!/usr/bin/env python3
"""Русские образцы голосов героев для Chatterbox: говорит Supertonic 3, шипение убирает DPDFNet -> models/voices/dn_N.wav"""
from pathlib import Path
import numpy as np, sherpa_onnx as C, soundfile as sf
from scipy.signal import resample_poly
R = Path(__file__).resolve().parent.parent; M = R / "models/supertonic"; O = R / "models/voices"; O.mkdir(exist_ok=True)
todo = [n for n in (2, 3, 7, 8) if not (O / f"dn_{n}.wav").exists()]
if todo:
    tts = C.OfflineTts(C.OfflineTtsConfig(model=C.OfflineTtsModelConfig(supertonic=C.OfflineTtsSupertonicModelConfig(
        *[str(M / f) for f in ("duration_predictor.int8.onnx", "text_encoder.int8.onnx", "vector_estimator.int8.onnx", "vocoder.int8.onnx", "tts.json", "unicode_indexer.bin", "voice.bin")]), num_threads=4)))
    clean = C.OfflineSpeechDenoiser(C.OfflineSpeechDenoiserConfig(model=C.OfflineSpeechDenoiserModelConfig(dpdfnet=C.OfflineSpeechDenoiserDpdfNetModelConfig(model=str(R / "models/dpdfnet.onnx")), num_threads=4)))
T = "Ой, ну ничего себе! Вы только посмотрите, какая красота. А я ведь говорил, что всё получится! Ладно, пойдёмте скорее, а то без нас начнут."
for n in todo:
    g = C.GenerationConfig(); g.sid = n; g.num_steps = 24; g.speed = 1.05; g.extra["lang"] = "ru"; r = tts.generate(T, g)
    q = clean.run(resample_poly(np.array(r.samples, np.float32), 160, 147).astype(np.float32), 48000)
    sf.write(O / f"dn_{n}.wav", np.array(q.samples, np.float32), q.sample_rate); print(f"dn_{n}.wav")
