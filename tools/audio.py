#!/usr/bin/env python3
"""Музыка, эффекты и сведение. Всё синтезируется здесь же, чужих сэмплов нет."""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly

SR = 44100
B = Path(sys.argv[1]).resolve() / "build"
meta, balls = json.loads((B / "meta.json").read_text()), json.loads((B / "balls.json").read_text())["events"]
D = meta["duration"]; N = int(D * SR); rng = np.random.default_rng(5)
t_ = lambda d: np.arange(int(d * SR)) / SR
def flt(x, f, kind="low", o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def env(d, a=0.004, k=8.0): t = t_(d); return np.minimum(1, t / a) * np.exp(-t * k)
def sweep(f0, f1, d): t = t_(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR)
def hump(d, p=0.4): x = t_(d) / d; return np.where(x < p, (x / p) ** 2, ((1 - x) / (1 - p)) ** 1.5)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)

def seq(notes, step, d, k, a=0.003):  # короткая мелодия из синусов
    o = np.zeros(int((step * len(notes) + d + 0.05) * SR))
    for i, m in enumerate(notes): x = np.sin(2 * np.pi * mid(m) * t_(d)) * env(d, a, k); j = int(i * step * SR); o[j:j + len(x)] += x
    return o

class Track:
    def __init__(s): s.L, s.R = np.zeros(N + SR * 4), np.zeros(N + SR * 4)
    def add(s, x, at, g=1.0, pan=0.0):
        i = int(at * SR); x = x[-min(0, i):]; i = max(0, i); x = x[: len(s.L) - i]
        s.L[i:i + len(x)] += x * g * np.sqrt((1 - pan) / 2) * 1.414; s.R[i:i + len(x)] += x * g * np.sqrt((1 + pan) / 2) * 1.414
    def st(s): return np.stack([s.L[:N], s.R[:N]], 1)

# ---------- эффекты ----------
def fx(k, d=None):
    if k == "pop": return sweep(320, 980, 0.09) * env(0.09, 0.002, 22)
    if k == "thud": return sweep(150, 42, 0.32) * env(0.32, 0.002, 11) * 1.3 + flt(noise(0.32), 700) * env(0.32, 0.002, 22) * 0.7
    if k == "boing": t = t_(0.5); return np.sin(2 * np.pi * (230 * t + 9 * np.sin(2 * np.pi * 9 * t))) * env(0.5, 0.004, 7) * 0.7
    if k == "whoosh": return flt(flt(noise(0.5), 2400), 350, "high") * hump(0.5) * 1.5
    if k == "wind": t = t_(d); return flt(flt(noise(d), 1100, o=3), 250, "high") * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * np.minimum(1, np.minimum(t / 0.3, (d - t) / 0.4)).clip(0) * 1.4
    if k == "glass": return sum(np.sin(2 * np.pi * f * t_(0.5)) * env(0.5, 0.002, q) for f, q in [(2100, 9), (3370, 12), (4910, 16)]) * 0.28
    if k == "on": return seq([72, 76, 79], 0.06, 0.5, 7) * 0.35
    if k == "steps":
        o = np.zeros(int(d * SR) + 4000)
        for i in range(int(d * 14)): x = flt(noise(0.06), 1800) * env(0.06, 0.002, 50); j = int((i / 14 + rng.uniform(0, 0.02)) * SR); o[j:j + len(x)] += x * rng.uniform(0.5, 1)
        return o
    if k == "squeak": return sweep(700, 1250, 0.22) * hump(0.22) * 0.4
    if k == "ladder": return seq([67, 69, 71, 72, 74, 76, 78, 79, 81], 0.045, 0.16, 22) * 0.5
    if k == "ding": return sum(np.sin(2 * np.pi * f * t_(1.0)) * env(1.0, 0.002, q) for f, q in [(1568, 4), (3136, 6), (4710, 9)]) * 0.3
    if k == "splash": return flt(flt(noise(0.5), 3500), 500, "high") * env(0.5, 0.01, 9)
    if k == "zap": t = t_(d); return flt(np.sign(np.sin(2 * np.pi * 100 * t)) * noise(d), 900, "high") * (rng.uniform(0, 1, int(d * 40) + 2)[(t * 40).astype(int)] > 0.4) * np.exp(-t * 2) * 0.7
    if k == "down": return flt(np.sign(sweep(330, 38, 0.95)), 900) * env(0.95, 0.004, 2.4) * 0.6
    if k == "click": return flt(noise(0.05), 1500, "high") * env(0.05, 0.001, 90)
    if k == "blip": return np.sin(2 * np.pi * 1180 * t_(0.09)) * env(0.09, 0.003, 24) * 0.7
    if k == "bus": t = t_(d); return flt(np.sin(2 * np.pi * 62 * t * (1.06 - 0.12 * t / d)) + 0.6 * np.sign(np.sin(2 * np.pi * 93 * t)) + noise(d) * 0.9, 620) * hump(d, 0.5) * 1.3
    if k == "tick":
        o, c = np.zeros(int(d * SR) + 3000), flt(noise(0.03), 2500, "high") * env(0.03, 0.001, 120)
        for i in range(int(d * 4)): j = int(i * 0.25 * SR); o[j:j + len(c)] += c
        return o
    if k == "drill": t = t_(d); return flt(np.sign(np.sin(2 * np.pi * (150 + 60 * np.minimum(1, t / 0.1)) * t)), 2600) * np.minimum(1, np.minimum(t / 0.02, (d - t) / 0.05)).clip(0) * 0.35
    if k == "jack": t = t_(d); return flt(np.sign(np.sin(2 * np.pi * (70 + 45 * t / d) * t)) * 0.6 + noise(d) * 0.5, 1000) * np.minimum(1, np.minimum(t / 0.05, (d - t) / 0.1)).clip(0) * 0.8
    if k == "clank": return sum(np.sin(2 * np.pi * f * t_(0.35)) * env(0.35, 0.001, q) for f, q in [(523, 14), (1187, 18), (2210, 26)]) * 0.45
    if k == "engine": t = t_(d); f = 46 + 16 * np.clip((t - 2) / 2, 0, 1); ph = 2 * np.pi * np.cumsum(f) / SR; return flt(np.sin(ph) + 0.7 * np.sign(np.sin(ph * 2)) * 0.5 + noise(d) * 0.35 * (0.6 + 0.4 * np.sin(ph)), 420) * np.minimum(1, np.minimum(t / 0.25, (d - t) / 0.25)).clip(0) * 0.7
    if k == "horn": t = t_(0.5); return flt(sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (370, 466)), 1900) * np.minimum(1, np.minimum(t / 0.02, (0.5 - t) / 0.06)).clip(0) * 0.35
    if k == "fanfare":
        o = np.zeros(int(2.0 * SR))
        for at, ns, dd in [(0, (60, 64, 67), 0.16), (0.16, (60, 64, 67), 0.16), (0.32, (62, 67, 71), 0.2), (0.52, (64, 67, 72, 76), 1.1)]:
            for m in ns: t = t_(dd); x = flt(2 * ((t * mid(m)) % 1) - 1, 2600) * np.minimum(1, t / 0.015) * np.exp(-t * 2.2) * 0.22; i = int(at * SR); o[i:i + len(x)] += x
        return o
    if k == "yay": return seq([72, 76, 79, 84], 0.07, 0.4, 7) * 0.4
    if k == "burst": return np.concatenate([flt(noise(0.9), 1400, "high") * env(0.9, 0.001, 7) * 0.7]) + sum(np.sin(2 * np.pi * f * t_(0.9)) * env(0.9, 0.001, 9) for f in (2700, 3900, 5300)) * 0.12
    if k == "build":  # детали встают на место: стук всё выше
        o = np.zeros(int(d * SR) + 8000); n = max(3, int(d / 0.062))
        for i in range(n):
            x = sweep(260 + 420 * i / n, 150 + 260 * i / n, 0.07) * env(0.07, 0.001, 46) + flt(noise(0.07), 2600) * env(0.07, 0.001, 80) * 0.6; j = int((i * d / n + rng.uniform(0, 0.012)) * SR); o[j:j + len(x)] += x * rng.uniform(0.6, 1)
        return o
    if k == "skid": t = t_(d); return (flt(flt(noise(d), 3200), 900, "high") * 0.8 + np.sin(2 * np.pi * np.cumsum(980 - 260 * t / d + 40 * np.sin(2 * np.pi * 23 * t)) / SR) * 0.25) * hump(d, 0.25)
    if k == "firework": t = t_(1.3); return sweep(95, 34, 1.3) * env(1.3, 0.002, 6) * 1.2 + flt(noise(1.3), 1500) * env(1.3, 0.001, 7) * 0.7 + flt(noise(1.3), 5000, "high") * (rng.uniform(0, 1, 160)[(t * 110).astype(int)] > 0.62) * np.minimum(1, t / 0.15) * np.exp(-t * 3) * 0.35
    if k == "knock": return sweep(310, 170, 0.09) * env(0.09, 0.001, 38) * 1.2 + flt(noise(0.09), 2200) * env(0.09, 0.001, 70) * 0.8
    if k == "bubble":
        o = np.zeros(int(d * SR) + 6000)
        for i in range(int(d * 13)): q = rng.uniform(0.05, 0.12); f = rng.uniform(190, 520); x = sweep(f, f * rng.uniform(1.6, 2.6), q) * hump(q, 0.3) * rng.uniform(0.3, 1); j = int(rng.uniform(0, d) * SR); o[j:j + len(x)] += x
        return o * 0.8
    if k == "siren": t = t_(d); return flt(np.sign(np.sin(2 * np.pi * np.cumsum(620 + 260 * np.sign(np.sin(2 * np.pi * 3.2 * t))) / SR)), 2200) * np.minimum(1, np.minimum(t / 0.03, (d - t) / 0.05)).clip(0) * 0.4
    if k == "rocket":
        t = t_(d); n = noise(d); g = np.minimum(1, t / 0.9) ** 1.5 * np.minimum(1, (d - t) / 1.0).clip(0); return (flt(n, 180, o=3) * 3.2 + flt(flt(n, 900), 120, "high") * 1.0 * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * t))) * g
    if k == "rip": return flt(flt(noise(0.2), 6500), 1400, "high") * hump(0.2, 0.7) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 95 * t_(0.2)))) * 0.9
    if k == "shine": return sum(np.sin(2 * np.pi * mid(m) * t_(2.4)) * np.minimum(1, t_(2.4) / (0.05 + 0.12 * i)) * np.exp(-t_(2.4) * 1.5) for i, m in enumerate((72, 79, 84, 88, 91))) * 0.17
    if k == "flush": t = t_(1.5); return flt(flt(noise(1.5), 2600), 260, "high") * np.minimum(1, t / 0.08) * np.exp(-t * 1.7) * (0.75 + 0.25 * np.sin(2 * np.pi * (5 + 6 * t) * t)) * 1.2 + sweep(420, 130, 1.5) * env(1.5, 0.1, 2.4) * 0.25
    if k == "fall": return sweep(1500, 420, d) * hump(d, 0.7) * 0.35
    if k == "chop":  # нож по доске
        o = np.zeros(int(d * SR) + 6000); n = max(1, int(d * 10.8))
        for i in range(n): x = sweep(420, 210, 0.05) * env(0.05, 0.001, 60) + flt(noise(0.05), 3800) * env(0.05, 0.001, 95) * 0.8; j = int((i / 10.8 + rng.uniform(0, 0.008)) * SR); o[j:j + len(x)] += x * rng.uniform(0.6, 1)
        return o
    if k == "pops":  # сыплются кубики
        o = np.zeros(int(d * SR) + 6000)
        for i in range(int(d * 34)): f = rng.uniform(330, 900); x = sweep(f, f * 0.6, 0.05) * env(0.05, 0.001, 55) * rng.uniform(0.2, 0.9); j = int(rng.uniform(0, d) * SR); o[j:j + len(x)] += x
        return o
    if k == "beep":  # задний ход
        t = t_(d); return np.sin(2 * np.pi * 1050 * t) * ((t * 3.2) % 1 < 0.5) * 0.5
    if k == "cough": t = t_(0.16); return flt(flt(noise(0.16), 1700), 260, "high") * np.minimum(1, t / 0.01) * np.exp(-t * 20) * (0.7 + 0.3 * np.sin(2 * np.pi * 95 * t)) * 1.5
    if k == "glug":  # густая струя
        o = flt(flt(noise(d), 700), 120, "high") * 0.35; o = np.pad(o, (0, 9000))
        for i in range(int(d * 9)): f = rng.uniform(95, 190); q = rng.uniform(0.09, 0.16); x = sweep(f, f * 2.1, q) * hump(q, 0.35) * rng.uniform(0.5, 1); j = int((i / 9 + rng.uniform(0, 0.05)) * SR); o[j:j + len(x)] += x
        return o
    if k == "freeze":  # треск льда
        o = np.zeros(int(1.2 * SR) + 4000)
        for i in range(46): q = (i / 46) ** 0.7; f = rng.uniform(1800, 5200); x = np.sin(2 * np.pi * f * t_(0.06)) * env(0.06, 0.001, 70) * rng.uniform(0.2, 0.9) + flt(noise(0.06), 4000, "high") * env(0.06, 0.001, 90) * 0.5; j = int(q * SR); o[j:j + len(x)] += x
        return o
    if k == "rattle":  # зубы стучат
        o = np.zeros(int(d * SR) + 4000)
        for i in range(int(d * 19)): x = np.sin(2 * np.pi * 1500 * t_(0.02)) * env(0.02, 0.001, 200); j = int(i / 19 * SR); o[j:j + len(x)] += x * rng.uniform(0.5, 1)
        return o
    if k == "skate": t = t_(d); return flt(flt(noise(d), 6500), 2300, "high") * (np.maximum(0, np.sin(2 * np.pi * 1.45 * t)) ** 1.5 + 0.6 * np.maximum(0, np.sin(2 * np.pi * 1.1 * t + 2)) ** 2) * np.minimum(1, np.minimum(t / 0.1, (d - t) / 0.2)).clip(0)
    if k == "chime": return sum(a * np.sin(2 * np.pi * f * t_(2.6)) * env(2.6, 0.003, q) for f, a, q in [(131, 0.5, 1.3), (262, 1, 1.6), (314, 0.7, 2.0), (393, 0.5, 2.4), (524, 0.6, 2.6), (786, 0.3, 4)]) * 0.45
    raise KeyError(k)
GAIN = dict(pop=.5, thud=.6, boing=.4, whoosh=.4, wind=.3, glass=.4, on=.55, steps=.4, squeak=.5, ladder=.4, ding=.5, splash=.4, zap=.35, down=.45, click=.5, blip=.4, bus=.6, tick=.5, drill=.3, jack=.3, clank=.45, engine=.3, horn=.5, build=.55, skid=.35, firework=.5, fanfare=.75, yay=.6, knock=.7, bubble=.4, siren=.3, rocket=.5, rip=.4, shine=.45, flush=.55, fall=.5,
    burst=.45, chop=.5, pops=.45, beep=.3, cough=.55, glug=.6, freeze=.55, rattle=.35, skate=.3, chime=.75)
S = Track()
for ev in meta["sfx"]: S.add(fx(ev[0], ev[2] if len(ev) > 2 else None), ev[1], GAIN[ev[0]], rng.uniform(-0.25, 0.25))

# ---------- шарики: пентатоника вверх по мере размножения ----------
P = Track(); pent = [0, 2, 4, 7, 9]; last = -1
for e in balls:
    if e["k"] == "burst": P.add(fx("burst"), e["t"], 0.5); continue
    if e["k"] != "hit" or e["t"] - last < 0.07: continue
    last = e["t"]; lv = min(14, int(np.log2(e["n"]) * 1.35)); m = 67 + 12 * (lv // 5) + pent[(lv + int(rng.integers(0, 3))) % 5]
    P.add(np.sin(2 * np.pi * mid(m) * t_(0.22)) * env(0.22, 0.002, 17), e["t"], 0.10, rng.uniform(-0.6, 0.6))

# ---------- музыка: бодрое пиццикато, 116 bpm ----------
M = Track(); bt = 60 / 116; bars = int(D / (bt * 4)) + 1
prog = [(48, (60, 64, 67)), (45, (57, 60, 64)), (41, (57, 60, 65)), (43, (59, 62, 67))]
def pizz(m, d=0.32): t = t_(d); f = mid(m); return (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 14) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 22)) * env(d, 0.003, 11)
def bass(m, d=0.4): t = t_(d); return (np.sin(2 * np.pi * mid(m) * t) + 0.3 * np.sin(4 * np.pi * mid(m) * t)) * env(d, 0.006, 6)
mel = [[0, 4, 7, 4, 9, 7, 4, 2], [0, 4, 7, 12, 9, 7, 4, 7], [5, 9, 12, 9, 7, 5, 4, 5], [7, 11, 14, 11, 7, 5, 4, 2]]
XMAS = "bells" in meta["shots"]            # новогодний выпуск: Jingle Bells (1857, общественное достояние) и бубенцы
if XMAS:
    _ = None; C, F, G7, D7 = (48, (60, 64, 67)), (41, (60, 65, 69)), (43, (59, 65, 67)), (50, (60, 66, 69))
    prog = [C, C, C, C, F, C, D7, G7, C, C, C, C, F, C, G7, C]
    jb = [[76, _, 76, _, 76, _, _, _]] * 2 + [[76, _, 79, _, 72, _, _, 74], [76, _, _, _, _, _, _, _], [77, _, 77, _, 77, _, _, 77], [77, _, 76, _, 76, _, 76, 76], [76, _, 74, _, 74, _, 76, _], [74, _, _, _, 79, _, _, _]]
    jb = jb + jb[:6] + [[79, _, 79, _, 77, _, 74, _], [72, _, _, _, 72, 74, 76, 79]]
    sleigh = sum(np.sin(2 * np.pi * f * t_(0.09)) * env(0.09, 0.001, 42) for f in (4200, 5150, 6330, 7420)) * 0.3
kick, hat, clap = sweep(120, 45, 0.18) * env(0.18, 0.002, 18), flt(noise(0.04), 7000, "high") * env(0.04, 0.001, 90), flt(flt(noise(0.12), 3500), 900, "high") * env(0.12, 0.001, 32)
T = meta["shots"]; dark = (T["spark"], T["lit"]) if "lit" in T else (T["orbit"], T["yay"]) if "orbit" in T else (0, 0)   # здесь остаётся один бас
for b in range(bars):
    root, ch = prog[b % len(prog)]; t0 = b * 4 * bt
    for i in range(8):
        at = t0 + i * bt / 2
        if dark[0] < at < dark[1]:
            if i % 4 == 0: M.add(bass(root - 12, 0.7), at, 0.30)
            continue
        if i % 4 == 0: M.add(kick, at, 0.5); M.add(bass(root - 12), at, 0.32)
        if i % 4 == 2: M.add(clap, at, 0.22); M.add(bass(root - 5), at, 0.22)
        M.add(hat, at + bt / 4, 0.10, 0.3)
        if i % 2: [M.add(pizz(n), at, 0.085, -0.3) for n in ch]
        if XMAS:
            M.add(sleigh, at, 0.16 if i % 2 == 0 else 0.09, 0.4); m = jb[b % 16][i]
            if m: M.add(pizz(m, 0.45), at, 0.17, 0.2); M.add(pizz(m + 12, 0.3), at, 0.05, -0.2)
        elif (b // 4) % 2 or b % 4 > 1 or i % 2 == 0: M.add(pizz(72 + mel[b % 4][i], 0.4), at, 0.13, 0.25)

v, vsr = sf.read(B / "voice.wav"); v = resample_poly(v, SR, vsr); v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = flt(v, 75, "high"); v = v + 0.12 * flt(v, 4500, "high")            # чуть «воздуха»
lv = np.sqrt(flt(v ** 2, 9).clip(1e-9)); lv = lv / np.percentile(lv, 90) # мягкий компрессор вместо перегруза: голос живой, но ровный
v = v * np.minimum(1.6, np.maximum(lv, 0.25) ** -0.45); v = v / np.percentile(np.abs(v), 99.95) * 0.8; v = np.where(np.abs(v) > 0.7, np.sign(v) * (0.7 + 0.25 * np.tanh((np.abs(v) - 0.7) / 0.25)), v)
e = maximum_filter1d(np.sqrt(flt(v ** 2, 8).clip(0)), int(0.4 * SR)); e = sosfiltfilt(butter(1, 3, fs=SR, output="sos"), e)   # фон держится тихим всю фразу, а не прыгает в паузах между словами
duck = 1 - 0.84 * np.clip(e / 0.07, 0, 1)
fade = np.minimum(1, (D - np.arange(N) / SR) / 0.25).clip(0, 1)
mix = v[:, None] * 0.95 + (M.st() * 0.6 * duck[:, None] + S.st() * 0.5 * (0.05 + 0.95 * duck[:, None]) + P.st() * 0.55 * (0.1 + 0.9 * duck[:, None])) * fade[:, None]
r = np.sqrt((mix ** 2).mean()); mix *= 0.157 / r                          # около -14 LUFS
pk = np.abs(mix).max(1); w = int(0.004 * SR); pk = np.maximum.reduce([np.roll(pk, k) for k in range(-w, w + 1, 8)])   # лимитер с заглядыванием вперёд
g = np.minimum(1, 0.78 / np.maximum(pk, 1e-9)); g = np.convolve(g, np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), "same"); mix = np.clip(mix * g[:, None], -0.84, 0.84); sf.write(B / "mix.wav", mix, SR, subtype="PCM_16")
bg = mix - v[:, None]; print(f"сведено {D:.1f} c; голос {20*np.log10(np.sqrt((v**2).mean())):.1f} dB, общий {20*np.log10(np.sqrt((mix**2).mean())):.1f} dB")
