#!/usr/bin/env python3
"""Сведение «Точки»: музыка из build/music.wav (в проект не входит, у неё свои права), голос и короткие эффекты в долях трека.
Создаёт build/mix.wav (всё вместе) и build/mix-voice.wav (без музыки, чтобы добавить её звуком прямо в TikTok)."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt
SR = 44100; R = Path(__file__).resolve().parent / "build"; meta = json.loads((R / "meta.json").read_text()); T, D, BT = meta["T"], meta["duration"], meta["beat"]; N = int(D * SR); tt = np.arange(N) / SR; B = lambda n: n * BT
OFF = 17.896 - 24 * BT                                                    # удар трека (17,896 c) попадает на долю 24
rng = np.random.default_rng(3); t_ = lambda d: np.arange(int(d * SR)) / SR
flt = lambda x, f, kind="low", o=2: sosfilt(butter(o, f, kind, fs=SR, output="sos"), x, axis=0)
def ramp(a, b, t=tt): k = np.clip((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
m, sr = sf.read(R / "music.wav"); assert sr == SR; i = int(OFF * SR); m = m[i:i + N]; m = np.pad(m, ((0, N - len(m)), (0, 0)))
def shut(x, a, b, f, up=0.25): k = (ramp(a, a + up) * (1 - ramp(b - 0.02, b)))[:, None]; return x * (1 - k) + flt(x, f, o=3) * k   # глухо, как из-за стены
m = shut(m, B(22), B(24), 220, 0.9); m = shut(m, B(88), B(92), 200, 0.12)
g = 1 - 0.93 * ramp(B(23), B(23.7)) * (tt < B(24)); g *= 1 - 0.55 * ramp(B(88) - 0.02, B(88) + 0.1) * (tt < B(92)); g *= np.where(tt > B(104), np.exp(-(tt - B(104)) * 3.2), 1) * (1 - ramp(D - 0.25, D - 0.01)); m = m * g[:, None]

fx = np.zeros((N + 4 * SR, 2))
def add(x, at, g=1.0, pan=0.0): i = int(at * SR); x = x[: max(0, len(fx) - i)]; fx[i:i + len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.414; fx[i:i + len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.414
noise = lambda d: rng.normal(0, 0.35, int(d * SR))
def boom(d=1.4): t = t_(d); return np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-t * 22)) / SR) * np.exp(-t * 3.6) + flt(noise(d), 3000) * np.exp(-t * 14) * 0.6
def whoosh(d, up=True): t = t_(d) / d; x = noise(d); e = t ** 2.2 if up else (1 - t) ** 2; return flt(flt(x, 5200), 500, "high") * e * np.minimum(1, (1 - t) / 0.04)
def tick(f=1900): t = t_(0.05); return np.sin(2 * np.pi * f * t) * np.exp(-t * 110)
def pop(f): t = t_(0.14); return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-t * 45))) / SR) * np.exp(-t * 28)
add(whoosh(0.35, False), 0.0, 0.5); add(whoosh(0.3), T["zoom"], 0.4); add(whoosh(0.3), T["unzoom"], 0.3)
for r in range(20): add(tick(2600 - r * 70), T["gone"] + 0.12 + r * 0.02, 0.10, (r % 2 - 0.5))
t = t_(0.8); add(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t * 2.6)) / SR) * np.exp(-t * 3), T["fall"] + 0.05, 0.16); add(whoosh(0.7, False), T["fall"] + 0.1, 0.35)
add(whoosh(0.14), T["swipe"], 0.6); add(whoosh(0.34), T["swipe"] + 0.2, 0.9)
t = t_(B(24) - B(20)); add(flt(noise(len(t) / SR)[: len(t)], 3800) * (t / t[-1]) ** 3, B(20), 0.32)
for a, k in ((T["drop"], 0.85), (T["shine"], 0.5), (T["hit"], 0.9)): add(boom(), a, k)
for n in range(27, 32): add(tick(), B(n), 0.2)
for a in (T["drop1"] + 0.42, T["drop2"] + 0.42): add(boom(0.5), a, 0.5)
for a in (T["up1"], T["up2"]): add(pop(420), a, 0.35)
for k in range(24): add(pop(330 * 2 ** (k / 12)), B(57) + (B(62) - B(57)) * ((k + 1) / 24) ** (1 / 1.7), 0.09, (k % 3 - 1) * 0.5)
for k in range(7): add(tick(1100 + 60 * (k % 2)), T.get("write") + 1.0 + k * 0.075, 0.12)
t = t_(B(104) - B(102)); add(flt(noise(len(t) / SR)[: len(t)], 5000) * (t / t[-1]) ** 3, B(102), 0.3)
t = t_(2.0); add(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (2 + k)) for k, f in enumerate((523.25, 784, 1046.5))) * np.minimum(1, t / 0.004), T["hit"], 0.09)
fx = fx[:N] * (1 - ramp(D - 0.2, D - 0.01))[:, None]

v, vsr = sf.read(R / "voice.wav"); v = resample_poly(v, SR, vsr) if vsr != SR else v; v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = flt(v, 80, "high"); v = v + 0.2 * flt(v, 3500, "high")
lv = np.sqrt(sosfiltfilt(butter(2, 7, fs=SR, output="sos"), v ** 2).clip(1e-9)); lv /= np.percentile(lv[lv > 0.01], 90); v = v * np.minimum(1.7, np.maximum(lv, 0.2) ** -0.5); v = v / np.sqrt((v[np.abs(v) > 0.02] ** 2).mean()) * 0.2
ir = np.stack([flt(flt(rng.normal(0, 1, int(1.1 * SR)) * np.exp(-t_(1.1) * 5.5), 5000), 300, "high") for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0)); v2 = v[:, None] + 0.05 * np.stack([fftconvolve(v, ir[:, c])[:N] for c in (0, 1)], 1)
talk = np.zeros(N)
for l in json.loads((R / "timing.json").read_text())["lines"]: talk = np.maximum(talk, ramp(l["start"] - 0.1, l["start"] + 0.02) * (1 - ramp(l["end"] - 0.08, l["end"] + 0.18)))
mid = flt(flt(m, 350, "high"), 5000); m = m * 0.5 - mid * (0.5 * 0.75 * talk)[:, None]; m *= (1 - 0.55 * talk)[:, None]         # под голосом уходит прежде всего середина, где слова
def master(x, rms, fn):
    x = x * rms / np.sqrt((x ** 2).mean()); w = int(0.004 * SR); pk = maximum_filter1d(np.abs(x).max(1), 2 * w + 1); g = np.minimum(1, 0.8 / np.maximum(pk, 1e-9)); k = np.hanning(w); g = np.convolve(g, k / k.sum(), "same"); x = np.clip(x * g[:, None], -0.86, 0.86); sf.write(R / fn, x, SR, subtype="PCM_16")
master(m + v2 * 1.15 + fx * 0.5, 0.19, "mix.wav"); master(v2 * 1.15 + fx * 0.4, 0.12, "mix-voice.wav"); print(f"сведено {D:.1f} c")
