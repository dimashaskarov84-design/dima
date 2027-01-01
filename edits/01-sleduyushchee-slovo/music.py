"""Трек и звуковые эффекты с нуля: фонк 150 BPM, фа минор. Ни одного сэмпла, всё считается формулами."""
import os, numpy as np, wave
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
import edit as E
SR = 48000; GAIN = .90; N = int(E.CUTS[-1][1] * SR); rng = np.random.default_rng(1); BEAT = .4; S16 = .1; BAR = 1.6
A0, BRK, B0, OUT = 4 * BAR, 10 * BAR, 12 * BAR, 18 * BAR
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=0)
def sweep(x, f0, f1, res=.7, kind='lp'):
    """Фильтр с плывущей частотой (state variable)."""
    y = np.zeros_like(x); f = f0 * (f1 / f0) ** np.linspace(0, 1, len(x)); g = np.tan(np.pi * np.minimum(f, 20000) / SR); k = 1 / res; a = b = 0.; out = []
    for v, G in zip(x.tolist(), g.tolist()):
        h = (v - (k + G) * a - b) / (1 + G * (G + k)); bp = G * h + a; a = G * h + bp; lp = G * bp + b; b = G * bp + lp; out.append(lp if kind == 'lp' else (bp * k if kind == 'bp' else h))
    return np.array(out)
note = lambda m: 440 * 2 ** ((m - 69) / 12)
def saw(f, d, ph=0): p = (np.cumsum(np.broadcast_to(f, int(d * SR))) / SR + ph) % 1; dt = np.broadcast_to(f, len(p)) / SR; y = 2 * p - 1; m = p < dt; q = p / dt; y = y - np.where(m, 2 * q - q * q - 1, 0); q = (p - 1) / dt; return y - np.where(p > 1 - dt, q * q + 2 * q + 1, 0)
def square(f, d): return (saw(f, d) - saw(f, d, .5)) * .5
clip = lambda x, g=1: np.tanh(x * g)
def drive(x, g): return resample_poly(np.tanh(resample_poly(x, 4, 1) * g), 1, 4)[:len(x)] # с передискретизацией, без песка
bus = {k: np.zeros((N + SR * 6, 2)) for k in 'drums bass bell pad fx dry'.split()}
def put(b, x, t, g=1., pan=0.):
    i = int(round(t * SR)); 
    if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414
    if i < 0: x = x[-i:]; i = 0
    x = x[:len(bus[b]) - i]; bus[b][i:i + len(x)] += x * g
def reverb(d, dark=5000, pre=.012, seed=2):
    r = np.random.default_rng(seed); n = int(d * SR); x = r.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; x = filt(filt(x, 'lowpass', dark), 'highpass', 220); x = np.concatenate([np.zeros((int(pre * SR), 2)), x]); return x / np.sqrt((x ** 2).sum(0))

# ---------- инструменты ----------
def kick():
    t = tt(.34); f = 47 + 210 * np.exp(-t * 34) + 700 * np.exp(-t * 260); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) * np.minimum(1, (.34 - t) * 60); return drive(x, 2.6) * .95 + filt(rng.standard_normal(len(t)), 'highpass', 3500) * np.exp(-t * 420) * .30
def sub808(m, d, slide=None):
    t = tt(d); f = np.full(len(t), note(m)); 
    if slide: f = note(m + (slide - m) * np.clip((t - d * .55) / (d * .25), 0, 1))
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-t * 60))) / SR) * np.exp(-t * 1.6) * np.minimum(1, t * 500) * np.minimum(1, (d - t) * 90); g = drive(x, 5.5); return .42 * x + .20 * filt(g, 'lowpass', 1200) + .62 * filt(g, 'bandpass', [190, 1500]) + .30 * filt(drive(x, 16), 'bandpass', [700, 3600])
def clap():
    t = tt(.30); n = rng.standard_normal((len(t), 2)); e = sum(np.where(t >= o, np.exp(-np.maximum(t - o, 0) * k), 0) * g for o, k, g in ((0, 190, .7), (.011, 190, .7), (.023, 190, .8), (.034, 21, 1))); x = filt(n, 'bandpass', [900, 7500]) * e[:, None]; sn = np.sin(2 * np.pi * (185 * t + 6 * (1 - np.exp(-t * 60)))) * np.exp(-t * 26) * .5; return clip(x * 1.5 + sn[:, None], 1.4) * .8
def hat(d=.05, k=95): t = tt(d); m = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (4123, 5441, 6283, 7919, 8731, 10007)) / 6; x = filt(m * .6 + rng.standard_normal(len(t)) * .5, 'highpass', 7600, 4); return x * np.exp(-t * k) * np.minimum(1, (d - t) * 400)
def bell(m, d=.34, bright=1.):
    """Ковбелл 808: два квадрата в отношении 1:1.48, полоса и перегруз."""
    t = tt(d); f = note(m) * (1 + .012 * np.exp(-t * 55)); x = square(f, d) * .6 + square(f * 1.4826, d) * .45 + .25 * square(f * 2.001, d); x = filt(x, 'bandpass', [note(m) * .75, min(note(m) * 5.5 * bright, 15000)]); e = .72 * np.exp(-t * 24) + .28 * np.exp(-t * 7.5); return drive(x * e, 2.6) * .55 * np.minimum(1, (d - t) * 200)
def keys(m, d=2.2, v=1.):
    t = tt(d); f = note(m); x = sum(a * np.sin(2 * np.pi * f * h * (1 + .00035 * h * h) * t + p) * np.exp(-t * (1.3 + .75 * h)) for h, a, p in ((1, 1, 0), (2, .42, 1), (3, .20, 2), (4, .10, .4), (5, .05, 1.7), (7, .03, 1))); th = filt(rng.standard_normal(len(t)), 'lowpass', 900) * np.exp(-t * 130) * .35; return (x + th) * np.minimum(1, t * 260) * v * .32 * np.minimum(1, (d - t) * 12)
def choir(ms, d, cut=2600, seed=0):
    """Хор: расстроенные пилы через форманты «а»."""
    r = np.random.default_rng(seed); t = tt(d); L = np.zeros((len(t), 2))
    for m in ms:
        for j in range(5): vib = 1 + .0035 * np.sin(2 * np.pi * (4.6 + r.random()) * t + r.random() * 6) * np.minimum(1, t * 1.5); x = saw(note(m) * vib * 2 ** ((r.random() - .5) * .28 / 12), d, r.random()); p = (r.random() - .5) * 1.5; L[:, 0] += x * (1 - p * .5); L[:, 1] += x * (1 + p * .5)
    y = .9 * filt(L, 'lowpass', 420) + 1.5 * filt(L, 'bandpass', [640, 900]) + 1.0 * filt(L, 'bandpass', [1050, 1350]) + .45 * filt(L, 'bandpass', [2400, 2950]); return filt(y, 'lowpass', cut) * (np.minimum(1, t / .05) * np.minimum(1, (d - t) / .08))[:, None] / (len(ms) * 3.2)
def braam(m, d=1.5):
    t = tt(d); x = sum(saw(note(m + o) * (1 + s), d, abs(s) * 37 % 1) for o, s in ((0, .002), (0, -.003), (12, .004), (7, -.002), (-12, .001))) / 3; y = sweep(x, 2600, 140, 1.1); return drive(y, 2.6) * np.minimum(1, t * 90) * np.exp(-t * 1.9) * np.minimum(1, (d - t) * 20)
def boom(d=1.6): t = tt(d); x = np.sin(2 * np.pi * np.cumsum(32 + 85 * np.exp(-t * 11)) / SR) * np.exp(-t * 2.7); n = filt(rng.standard_normal((len(t), 2)), 'lowpass', 2600) * np.exp(-t * 9)[:, None]; return clip((drive(x, 2.2) * .9)[:, None] + n * .8, 1.2)
def crash(d=2.2): t = tt(d); return filt(rng.standard_normal((len(t), 2)), 'highpass', 4200) * (np.exp(-t * 2.6) * np.minimum(1, t * 900))[:, None] * .32
def whoosh(d, up=True, lo=280, hi=6500): x = rng.standard_normal(int(d * SR)); y = sweep(x, *(lo, hi) if up else (hi, lo), 1.6, 'bp'); p = np.linspace(0, 1, len(y)); e = p ** 2.6 if up else (1 - p) ** 2.2; pan = np.linspace(-.7, .7, len(y)); return np.stack([y * e * (1 - pan) * .5, y * e * (1 + pan) * .5], 1)
def click(v=1.): t = tt(.045); return (filt(rng.standard_normal(len(t)), 'bandpass', [1500, 6500]) * np.exp(-t * 210) + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 120) * .5 + np.where(t > .016, 1, 0) * filt(rng.standard_normal(len(t)), 'highpass', 3000) * np.exp(-np.maximum(t - .016, 0) * 380) * .35) * .5 * v
def riser(d, m0, m1): t = tt(d); p = t / d; f = note(m0 + (m1 - m0) * p ** 2); x = saw(f, d) + saw(f * 1.007, d, .3) + saw(f * .5, d, .6); y = sweep(x / 3, 220, 9000, 1.3); n = sweep(rng.standard_normal(len(t)), 400, 9500, 1.2, 'bp'); g = .55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(5 + 25 * p ** 2) / SR)); return (y * .55 * (.5 + .5 * g) + n * .5) * p ** 1.8

K, CL, HH, OH = kick(), clap(), hat(), hat(.17, 20)
# ---------- мелодия: 4 такта, шаг 1/16; фа минор с гармонической седьмой ----------
X = None
M1 = [77, X, X, 77, X, X, 80, X, 77, X, X, 75, X, X, 72, X]; M2 = [73, X, X, 73, X, X, 77, X, 72, X, X, 70, X, 72, X, 75]
M3 = [77, X, X, 77, X, X, 84, X, 82, X, X, 80, X, X, 77, X]; M4 = [79, X, X, 79, X, 80, 79, X, 77, X, 76, X, X, 72, 76, 79]
MEL = [M1, M2, M3, M4]; ROOT = [29, 25, 22, 24]; CH = [(53, 60, 65, 68), (49, 56, 65, 68), (46, 58, 65, 70), (48, 55, 64, 70)]
kicks = []
def drop(t0, bars, second):
    for b in range(bars):
        T = t0 + b * BAR; c = b % 4; last = b == bars - 1
        for i in range(4):
            if last and i == 3 and not second: continue
            put('drums', K, T + i * BEAT, .62); kicks.append(T + i * BEAT)
            if i % 2: put('drums', CL, T + i * BEAT, .62)
            put('drums', OH, T + i * BEAT + .2, .50, .15)
        if b % 2: put('drums', K, T + 3.5 * BEAT, .48); kicks.append(T + 3.5 * BEAT)
        for i in range(16): put('drums', HH, T + i * S16, (.40, .18, .32, .24)[i % 4] * (1.2 if second else 1), -.3 + .6 * (i % 2))
        if last:
            for i in range(8): put('drums', CL, T + 1.2 + i * .05, .16 + .05 * i)
        r = ROOT[c] + 12
        for s, d, g, sl in ((1, .3, 1, X), (3, .3, .9, X), (6, .28, 1, X), (9, .3, 1, X), (11, .3, .9, X), (14, .22, 1, r + (12 if c % 2 else 7))): put('bass', sub808(r, d, sl), T + s * S16, .62 * g)
        for s, m in enumerate(MEL[c]):
            if m is not None:
                put('bell', bell(m), T + s * S16, .50, .12 * (-1) ** s)
                if second: put('bell', bell(m + 12, .22, .8), T + s * S16, .20, -.45 * (-1) ** s); put('bell', bell(m - 12, .4), T + s * S16, .26)
        put('pad', choir([x + (12 if second and b > 1 else 0) for x in CH[c]], BAR, 3800, b), T, .62 if second else .46)
        if b % 2 == 0: put('fx', braam(ROOT[c] + 12, 1.55), T, .34)
drop(A0, 6, False); drop(B0, 6, True)
# ---------- интро ----------
t = tt(A0); dr = filt((saw(note(29), A0) + saw(note(29.08), A0) + saw(note(36.05), A0)) / 3, 'lowpass', 190) * np.minimum(1, t / 2.5) * .22; put('pad', dr, 0)
for s, m in ((0, 77), (3, 77), (6, 80), (8, 77), (11, 75), (14, 72), (16, 73), (19, 73), (22, 77), (24, 72), (27, 70)): put('bell', keys(m - 12, 2.0, .7), s * .15, .62, .2 * (-1) ** s)
def typing(base, lines):
    for at, s in lines:
        for i, c in enumerate(s):
            if c != ' ': put('dry', click(.8 + .3 * rng.random()), base + at + i / E.CPS, .55, -.15 + .3 * rng.random())
        put('dry', click(1.5), base + at + (len(s) - 1) / E.CPS, .5)
typing(0, E.TYPE1); put('fx', boom(1.8), E.TYPE1[0][0], .34); put('fx', boom(1.8), E.TYPE1[1][0] + .8, .42)
t0 = 3 * BAR; put('fx', riser(BAR - .16, 41, 65), t0, .60); put('fx', whoosh(BAR - .16), t0, .55)
for i in range(4): put('fx', boom(.5), t0 + (0, .4, .8, 1.1)[i], .30 + .08 * i)
# ---------- удары под склейки ----------
for a, b, f in E.CUTS:
    if (A0 <= a < BRK or B0 <= a < OUT) and isinstance(f, type(drop)):
        L = b - a; w = min(.30, L * .8); put('fx', whoosh(w), a - w, .22 if L > .3 else .14); put('fx', whoosh(.28, False, 500, 9000), a, .18)
        if L <= .4 + 1e-6: t = tt(.09); put('dry', (filt(rng.standard_normal(len(t)), 'highpass', 2500) * (np.exp(-t * 160) + np.where(t > .035, np.exp(-np.maximum(t - .035, 0) * 200), 0) * .7)) * .5, a, .30) # щелчок затвора на коротких планах
for t, g in ((A0, 1.), (B0, 1.)): put('fx', boom(2.2), t, .85 * g); put('fx', crash(2.6), t, .9)
for t in (A0 + 4 * BAR, B0 + 3 * BAR, B0 + 4 * BAR): put('fx', boom(1.5), t, .5); put('fx', crash(2.0), t, .7)
# ---------- перебивка: рояль, хор вдалеке, сердце, схлопывание ----------
put('fx', boom(2.4), BRK, .7); put('pad', choir((41, 53, 60, 65, 68), 2 * BAR - .25, 1100, 77), BRK, .55)
for s, m in ((0, 53), (0, 65), (4, 72), (6, 77), (10, 80), (12, 79), (16, 49), (16, 72), (20, 77), (22, 84), (26, 79), (28, 76)): put('bell', keys(m, 2.6), BRK + s * S16, .75, .25 * (-1) ** s)
for i in range(3): put('fx', boom(.45), BRK + .8 + i * .8, .30); put('fx', boom(.4), BRK + .98 + i * .8, .20)
put('fx', riser(1.25, 41, 77), B0 - 1.40, .62); put('fx', whoosh(1.25), B0 - 1.40, .7)
# ---------- финал ----------
put('fx', whoosh(.75), OUT - .75, .8); put('fx', boom(2.6), OUT, 1.0); typing(OUT, E.TYPE2); e0 = OUT + E.TYPE2[0][0] + len(E.TYPE2[0][1]) / E.CPS + .10
put('bell', bell(77, .5), e0, .42); put('bell', bell(65, .5), e0, .30); put('fx', boom(1.2), e0, .40)
# ---------- сведение ----------
duck = np.ones(len(bus['bass'])); w = tt(.20)
for k in kicks: i = int(k * SR); duck[i:i + len(w)] = np.minimum(duck[i:i + len(w)], .12 + .88 * (np.arange(len(w)) / len(w)) ** 1.4)
D = duck[:, None]; gate = np.ones(len(duck))
for a, b in ((A0 - .14, A0), (B0 - .14, B0)): i, j = int(a * SR), int(b * SR); gate[i - 480:i] = np.linspace(1, 0, 480); gate[i:j] = 0  # тишина прямо перед дропом
i = int(OUT * SR); gm = np.ones(len(duck)); gm[i:] = 0
R1, R2 = reverb(1.5, 6500), reverb(3.4, 4200, .03, 5); send = lambda x, r: fftconvolve(x, r, axes=0)[:len(x)]
bl = bus['bell']; dl = np.zeros_like(bl)
for n, g in ((1, .34), (2, .20), (3, .11)): k = int(n * .3 * SR); dl[k:] += (bl[:-k] if n % 2 else bl[:-k, ::-1]) * g
dl = filt(dl, 'lowpass', 4500); bl2 = bl + dl * (.35 + .65 * D)
wet = send(bl * .5 + bus['drums'] * .035, R1) * .55 + send(bl * .30 + bus['pad'] * .5 + bus['fx'] * .22 + bus['dry'] * .10, R2) * .75
# в дропе мелодия и хор громче, чем в тихих частях
sec = np.zeros(len(duck))
for a, b in ((A0, BRK), (B0, OUT)): sec[int(a * SR):int(b * SR)] = 1
BELL = (1.05 + 1.10 * sec)[:, None]; PAD = (.95 + 1.25 * sec)[:, None]
mix = bus['drums'] * .92 + filt(bus['bass'], 'highpass', 28) * D * .86 + bl2 * (.55 + .45 * D) * BELL + bus['pad'] * (.22 + .78 * D) * PAD + bus['fx'] * (.5 + .5 * D) * .80 + wet * (.25 + .75 * D)
mix = filt(mix, 'highpass', 25) * gate[:, None] + bus['dry']; lo = filt(mix, 'lowpass', 130); mix = mix - lo + lo.mean(1, keepdims=True)  # низ в моно
mix = mix[:N]; ramp = np.ones(N); k = int(.25 * SR); ramp[-k:] = np.linspace(1, 0, k) ** 1.5; mix *= ramp[:, None]
x = resample_poly(mix * GAIN, 4, 1, axis=0); x = np.where(np.abs(x) < .6, x, np.sign(x) * (.6 + .36 * np.tanh((np.abs(x) - .6) / .36))); mix = np.clip(resample_poly(x, 1, 4, axis=0)[:N] * .89, -.92, .92)
with wave.open(os.path.join(E.BUILD, 'mix-en.wav' if E.EN else 'mix.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
for n, a, b in (('интро', 0, A0), ('дроп A', A0, BRK), ('перебивка', BRK, B0), ('дроп B', B0, OUT), ('финал', OUT, N / SR)): s = mix[int(a * SR):int(b * SR)]; print(n, 'rms %.1f dB, пик %.2f' % (20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), np.abs(s).max()))
if os.environ.get('STEMS'):
    a, b = int(A0 * SR), int(BRK * SR); db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    for n, s in dict(drums=bus['drums'] * .92, bass=bus['bass'] * D * .62, bell=bl2 * (.55 + .45 * D) * BELL, pad=bus['pad'] * (.22 + .78 * D) * PAD, fx=bus['fx'] * (.5 + .5 * D) * .8, wet=wet * (.25 + .75 * D)).items(): print(n, 'дроп %.1f' % db(s[a:b]), 'интро %.1f' % db(s[:a]), 'перебивка %.1f' % db(s[b:int(B0 * SR)]))
    m = mix.mean(1)[a:b]; F = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); tot = F.sum()
    for lo_, hi_ in ((20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)): print(lo_, hi_, '%.1f dB' % (10 * np.log10(F[(f >= lo_) & (f < hi_)].sum() / tot)))
