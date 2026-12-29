#!/usr/bin/env python3
"""Музыка, природа и сведение для «Огонька». Всё синтезируется здесь, чужих сэмплов нет."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt

SR = 44100; B = Path(__file__).resolve().parent / "build"; meta = json.loads((B / "meta.json").read_text()); T = meta["T"]; D = meta["duration"]; N = int(D * SR)
rng = np.random.default_rng(7); tt = np.arange(N) / SR; t_ = lambda d: np.arange(int(d * SR)) / SR; mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def flt(x, f, kind="low", o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
def ramp(a, b, t=tt): k = np.clip((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
class Bus:
    def __init__(s): s.a = np.zeros((N + 8 * SR, 2))
    def add(s, x, at, g=1.0, pan=0.0):
        i = int(at * SR); x = x[: len(s.a) - i]; s.a[i:i + len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.414; s.a[i:i + len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.414

def piano(m, d=3.2, v=1.0):  # мягкое пианино: обертоны гаснут тем быстрее, чем они выше
    t = t_(d); f = mid(m); x = sum((0.62 ** k) * np.sin(2 * np.pi * f * (k + 1) * np.sqrt(1 + 0.0004 * (k + 1) ** 2) * t) * np.exp(-t * (0.9 + 0.75 * k + f / 900)) for k in range(6) if f * (k + 1) < 9000)
    return (x * np.minimum(1, t / 0.006) + flt(rng.normal(0, 1, len(t)), 900) * np.exp(-t * 60) * 0.08) * np.minimum(1, (d - t) / 0.3) * v
def pad(ch, d):  # струнный фон
    t = t_(d); o = np.zeros((len(t), 2))
    for m in ch:
        for c, det in ((0, -0.05), (1, 0.05), (0, 0.02), (1, -0.02)): ph = mid(m + det) * t + 0.002 * np.sin(2 * np.pi * 4.6 * t + m) + rng.uniform(); o[:, c] += 2 * (ph % 1) - 1
    return np.stack([flt(o[:, c], 950, o=3) for c in (0, 1)], 1) * (np.minimum(1, t / 1.4) * np.clip((d - t) / 1.6, 0, 1))[:, None]

# темп подогнан так, чтобы раскрытие («оглянись») и финал пришлись на сильную долю
beats = 24; bt = T["look"] / beats; bar = 4 * bt; M, S, P = Bus(), Bus(), np.zeros((N + 8 * SR, 2))
NIGHT = [(38, (57, 62, 65), (69, 74, 77, 74)), (34, (58, 62, 65), (70, 74, 77, 74)), (41, (57, 60, 65), (69, 72, 77, 72)), (36, (55, 60, 64), (67, 72, 76, 72))]   # Dm Bb F C
DAWN = [(34, (58, 62, 65), (70, 74, 77, 82)), (41, (57, 60, 65), (72, 77, 81, 77)), (36, (55, 60, 64), (72, 76, 79, 84)), (41, (57, 60, 65), (69, 77, 81, 84))]        # Bb F C F
tune = {1: [(2, 81)], 3: [(0, 79), (2, 76)], 5: [(1, 77), (3, 79)], 6: [(0, 82), (2, 81), (3, 77)], 7: [(0, 84), (2, 81)], 8: [(0, 79), (1.5, 81), (3, 84)], 9: [(0, 81)]}
nb = int(np.ceil(D / bar))
for b in range(nb):
    at = b * bar; late = b >= 6; root, ch, arp = (DAWN[(b - 6) % 4] if late else NIGHT[b % 4]); last = at + bar > D - 0.6
    x = pad((root + 12,) + ch + ((ch[0] + 12, ch[1] + 12) if late else ()), bar + 1.6); i = int(at * SR); n = min(len(x), len(P) - i); P[i:i + n] += x[:n] * (0.05 if late else 0.034)
    M.add(piano(root + 12, 4.5), at, 0.34 if late else 0.24, -0.15)
    for k in range(8 if late else 4):
        s = k * (bt / 2 if late else bt); note = arp[k % 4] - (12 if late and k % 2 else 0)
        if at + s < D - 0.8: M.add(piano(note, 2.8), at + s + rng.uniform(0, 0.012), (0.2 if late else 0.17) * rng.uniform(0.8, 1), 0.3 * (-1) ** k)
    for bb, m in tune.get(b, []): M.add(piano(m, 3.5), at + bb * bt, 0.27, 0.1)
    if late:  # мягкий барабан, как сердце
        for k in (0, 2): t = t_(0.5); M.add(np.sin(2 * np.pi * np.cumsum(44 + 50 * np.exp(-t * 28)) / SR) * np.exp(-t * 9), at + k * bt, 0.5)

# природа: ветер, сверчки, утренние птицы, шаги по траве
n1, n2 = (flt(flt(rng.normal(0, 1, N), 520), 110, "high") for _ in range(2)); g = 0.55 + 0.45 * np.sin(2 * np.pi * 0.09 * tt + 1) * np.sin(2 * np.pi * 0.23 * tt); S.a[:N, 0] += n1 * g * 0.05; S.a[:N, 1] += n2 * g[::-1] * 0.05
cr = np.sin(2 * np.pi * 4300 * tt) * np.clip(np.sin(2 * np.pi * 31 * tt), 0, 1) * (np.sin(2 * np.pi * 0.85 * tt) > 0.25) * 0.012; cr2 = np.sin(2 * np.pi * 3750 * tt) * np.clip(np.sin(2 * np.pi * 27 * tt), 0, 1) * (np.sin(2 * np.pi * 0.62 * tt + 2) > 0.4) * 0.009; q = 1 - ramp(T["go"], T["write"]); S.a[:N, 0] += flt(cr, 6000) * q; S.a[:N, 1] += flt(cr2, 6000) * q
for i, at in enumerate(meta["steps"]):
    if at < D - 0.3: t = t_(0.16); S.add(flt(flt(rng.normal(0, 1, len(t)), 2600), 260, "high") * np.minimum(1, t / 0.012) * np.exp(-t * 30), at, 0.12 * rng.uniform(0.7, 1), 0.12 * (-1) ** i)
for i in range(13):
    at = T["write"] + 0.3 + i * 0.42 + rng.uniform(0, 0.25); f = rng.uniform(2500, 3800); pan = rng.uniform(-0.8, 0.8)
    for k in range(int(rng.integers(2, 5))):
        t = t_(0.085); x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.22 * np.sin(np.pi * t / 0.085) * (-1) ** k)) / SR) * np.sin(np.pi * t / 0.085) ** 2
        if at + k * 0.11 < D - 0.3: S.add(x, at + k * 0.11, 0.035, pan)
def chime(at, notes, g):
    for i, m in enumerate(notes): t = t_(2.6); S.add((np.sin(2 * np.pi * mid(m) * t) + 0.35 * np.sin(2 * np.pi * mid(m) * 2.76 * t) * np.exp(-t * 5)) * np.minimum(1, t / 0.003) * np.exp(-t * 2.1), at + i * 0.075, g, -0.5 + i / max(1, len(notes) - 1))
chime(T["look"] + 0.9, (77, 81, 84, 89, 93, 96), 0.035); chime(T["done"], (77, 81, 84, 89), 0.06)
for i in range(4): chime(T["five"] - 0.1 + i * 0.32 + 0.2, (84 + (0, 5, 9, 12)[i],), 0.045)

ir = np.stack([rng.normal(0, 1, int(2.6 * SR)) * np.exp(-t_(2.6) * 2.5) for _ in (0, 1)], 1); ir = np.stack([flt(flt(ir[:, c], 4200), 220, "high") for c in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
wet = lambda x, k: x + k * np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], 1)
music = (wet(M.a, 0.5) + wet(P, 0.35))[:N] * (0.8 + 0.35 * ramp(T["look"], T["look"] + 1.5))[:, None]; nature = wet(S.a, 0.3)[:N]

v, vsr = sf.read(B / "voice.wav"); v = resample_poly(v, SR, vsr) if vsr != SR else v; v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = flt(v, 70, "high"); v = v + 0.1 * flt(v, 4500, "high")
lv = np.sqrt(sosfiltfilt(butter(2, 7, fs=SR, output="sos"), v ** 2).clip(1e-9)); lv /= np.percentile(lv, 90); v = v * np.minimum(1.5, np.maximum(lv, 0.25) ** -0.4); v = v / np.sqrt((v[np.abs(v) > 0.02] ** 2).mean()) * 0.19
v2 = wet(np.stack([v, v], 1), 0.045)[:N]                                    # чуть воздуха вокруг голоса
talk = np.zeros(N)
for l in json.loads((B / "timing.json").read_text())["lines"]: talk = np.maximum(talk, ramp(l["start"] - 0.25, l["start"]) * (1 - ramp(l["end"], l["end"] + 0.5)))
music *= 0.11 / np.sqrt((music ** 2).mean()); fade = 1 - ramp(D - 1.1, D - 0.02)
mix = v2 + (music * (1 - 0.52 * talk)[:, None] + nature * 1.25 * (1 - 0.3 * talk)[:, None]) * fade[:, None]
mix *= 0.135 / np.sqrt((mix ** 2).mean()); pk = np.abs(mix).max(1); w = int(0.005 * SR);
gain = np.minimum(1, 0.8 / np.maximum(maximum_filter1d(pk, 2 * w + 1), 1e-9)); k = np.hanning(w); gain = np.convolve(gain, k / k.sum(), "same"); mix = np.clip(mix * gain[:, None], -0.86, 0.86)
sf.write(B / "mix.wav", mix, SR, subtype="PCM_16"); print(f"сведено {D:.1f} c, темп {60 / bt:.0f} уд/мин")
