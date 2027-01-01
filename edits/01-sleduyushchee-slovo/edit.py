"""Монтажный лист: 150 BPM, 60 к/с, удар ровно 24 кадра. Каждый план это функция от времени."""
import sys, math, os
import numpy as np
from engine import *

FPS, BEAT, BAR = 60, .4, 1.6
EN = os.environ.get('EDIT_LANG') == 'en'
# весь текст ролика: вопрос скептика, ответы (секунда, строка), слова первого и второго дропа, титр перебивки, финал
TXT = dict(q=["you're just guessing", 'the next word'], type1=[(1.7, 'yeah.'), (2.9, 'watch this one.')], a=['EVERY', 'FRAME', 'IS', 'CODE'], b=['NO\nCAMERA', 'NO\nSAMPLES', 'NO\nGPU', 'JUST\nWORDS'], mid='one word at a time', tail='no way claude made this', type2=[(1.42, 'guess.')]) if EN else \
      dict(q=['ты просто угадываешь', 'следующее слово'], type1=[(1.7, 'да.'), (2.9, 'смотри, какое.')], a=['КАЖДЫЙ', 'КАДР', 'ЗДЕСЬ', 'КОД'], b=['НИ\nКАМЕРЫ', 'НИ\nСЭМПЛА', 'НИ\nВИДЕОКАРТЫ', 'ТОЛЬКО\nСЛОВА'], mid='одно слово за другим', tail='это точно не клод делал', type2=[(1.42, 'угадай.')])
TAIL = os.environ.get('TAIL', TXT['tail'])  # последняя реплика скептика
sat = lambda x: min(max(x, 0.), 1.)
def ss(a, b, x): x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x)
lerp = lambda a, b, t: a + (b - a) * t
eo = lambda x, k=5: 1 - math.exp(-k * max(x, 0)) # быстрый вход и долгий доезд
hit = lambda t, k=7: math.exp(-k * t) if t >= 0 else 0.
def beats(t, k=7, step=BEAT): return hit(t % step, k)
def sh(t, a, seed=0, f=11): return a * (math.sin(t * f * 6.1 + seed) * .6 + math.sin(t * f * 9.7 + seed * 2.3) * .4)
def ramp(t, T, a=.30, b=.55):
    """Рывок скорости: быстро, вязко, быстро."""
    x = t / T; return a * eo(x, 9) + (1 - a) * (x * b + (1 - b) * x ** 6)
CORAL, IVORY, INK = (.93, .36, .20), (.945, .925, .88), (.055, .045, .043)
RIM = dict(KX=-.75, KY=.55, KZ=-.75, KR=2.6, KG=2.3, KB=2.0)

def shake(p, t, a=.05, seed=0, k=6):
    e = a * hit(t, k); p['SHX'] = p.get('SHX', 0) + sh(t, e, seed); p['SHY'] = p.get('SHY', 0) + sh(t, e, seed + 4); p['ROLL'] = p.get('ROLL', 0) + sh(t, e * .5, seed + 9); return p
def orbit(p, ang, r, y, tx=0, ty=1.2, tz=0): p.update(CX=tx + math.sin(ang) * r, CZ=tz + math.cos(ang) * r, CY=y, TX=tx, TY=ty, TZ=tz); return p

# ---------- планы: (t, T) -> параметры, постобработка, прочее ----------
def eye_open(t, T):
    o = ss(.12, .75, t / T) * .74 + .32 * ss(.86, 1, t / T); fl = .06 * math.exp(-((t - T * .52) * 14) ** 2)
    p = dict(FOV=lerp(1.22, .92, ss(0, 1, t / T)) - .35 * ss(.88, 1, t / T), M0=max(o - fl * 5, .0), M1=lerp(.78, .50, ss(.4, .9, t / T)), M2=1.5 * ss(.78, 1, t / T), ROLL=.10 - .10 * t / T, BROT=.4 * ss(.7, 1, t / T), M3=.12 * (1 - ss(.3, .5, t / T)), SHX=sh(t, .012 * ss(.7, 1, t / T)), SHY=sh(t, .012 * ss(.7, 1, t / T), 3))
    return p, dict(expo=ss(0, .25, t / T) * .95, vig=1.1, bloom=.06, flash=ss(.965, 1, t / T)), dict(sid=4)
def hero_wide(t, T):
    x = ramp(t, T); p = orbit(dict(FOV=.78, HZ=-2.4, HY=1.95, HSIZE=lerp(.5, 2.05, eo(t, 9)), HGLOW=.75 + .8 * hit(t, 4), HROT=.12 * t + .5 * (1 - eo(t, 6)), BGLOW=1.0, WIND=.9, FOGL=.30, HEADY=1.93), lerp(-.35, .06, eo(x, 4)), lerp(9.5, 5.6, eo(t, 6)) - .5 * x, .32, ty=1.42)
    p.update(RIM); p['KR'], p['KG'], p['KB'] = .9, .8, .7
    return shake(p, t, .10), dict(ray=.30, flash=hit(t, 11), ca=.0015 + .010 * hit(t, 7)), dict(ctr='halo', emb=2500, pulse=hit(t, 5))
def hero_side(t, T):
    x = t / T; p = orbit(dict(FOV=.42, HZ=-2.4, HY=1.95, HSIZE=1.7, HGLOW=.9 + .5 * beats(t), HROT=.4 + .1 * t, BGLOW=1.1 + .7 * beats(t), WIND=1.2, FOGL=.30, HEADY=1.92 + .02 * math.sin(t * 5), FYAW=-.35), lerp(.62, .28, eo(x, 3)), 3.9 - 1.0 * x, 1.45 - .25 * x, ty=1.62)
    p.update(RIM); p.update(APER=.03, FOCUS=3.4, KX=.9, SHX=.5 * (1 - eo(t, 16))); return shake(p, t, .05, 3), dict(ray=.25, ca=.0015 + .006 * hit(t)), dict(ctr='halo', emb=2500, pulse=.6 * beats(t))
def word(s, glow, cam, **kw):
    n = s.count('\n') + 1
    def f(t, T):
        _, asp = text_sdf(s); x = t / T; w = min(kw.get('w', 1.30), asp * ((.58 if n == 1 else .78) if EN else 1.))  # короткие слова не должны налезать на голову
        W = dict(LX=-math.sin(cam) * 1.1, LY=3.72 - w / asp + kw.get('dy', 0), LZ=-1.1, LW=w, LH=w / asp, LD=.16, LYAW=cam * .45, LGLOW=glow * (1 + 1.2 * hit(t, 9)), LIT=.25)
        p = orbit(dict(FOV=.72 * (1 - .10 * hit(t, 8)) - .05 * x, HSIZE=0, BGLOW=1.0 + .6 * hit(t), WIND=1.1, FOGL=.22, FYAW=cam * 1.4, TIME0=kw.get('t0', 0), REFL=1, ARML=kw.get('al', 0), ARMR=kw.get('ar', 0)), cam + .10 * x, 6.3 - .7 * eo(t, 9), kw.get('y', .8), ty=1.86)
        p.update(W); p.update(RIM); p.update(kw.get('p', {})); return shake(p, t, .09, len(s)), dict(dict(ray=.14, ca=.001 + .012 * hit(t, 9), flash=.75 * hit(t, 22)), **kw.get('post', {})), dict(text=s, ctr='head', emb=900, pulse=hit(t, 6))
    return f
def tunnel(t, T):
    x = t / T; z = -34 * (eo(x, 5) * .45 + .12 * x + .43 * x ** 5); a = eo(t - .25, 5) if t > .25 else 0
    zoom = ss(.48, .56, x); p = dict(CX=.25 * math.sin(t * 1.4), CY=1.15 + .2 * math.cos(t * 1.7), CZ=lerp(6.2, 2.9, zoom) - 1.2 * x ** 6, TX=0, TY=lerp(1.15, 1.55, zoom), TZ=0, FOV=.95 + .5 * hit(t, 5) + .6 * x ** 8, ROLL=lerp(-.7, .22, eo(t, 3)) + .12 * x, FLOOR=0, HSIZE=0, CODE=.85 + .7 * beats(t), ARML=.15 + .95 * a, ARMR=.15 + .95 * a, WIND=.6 + 1.0 * math.sin(t * 3), BGLOW=1.1 + 1.0 * beats(t), FOG=0, FOGL=.28, FZ=0, ZMOVE=z)
    p.update(RIM); return shake(p, t, .06), dict(ray=.22 + .3 * x ** 6, raylen=.7, ca=.002 + .008 * beats(t, 9) + .01 * x ** 8, flash=.6 * hit(t, 20)), dict(ctr='head', emb=0, pulse=.8 * beats(t), curl=(.12, .1, .1, .15, .1))
def hand(t, T):
    x = t / T; o = ss(.05, .40, x); c = lerp(1.35, .16, o); b = eo(max(t - .20, 0), 8)
    p = dict(CX=lerp(.21, .11, eo(x, 3)), CY=lerp(.13, .20, x), CZ=lerp(.47, .37, eo(x, 3)), TX=0, TY=.085, TZ=-.075, FOV=.62, FLOOR=0, HEADY=lerp(.055, .165, b), BSIZE=.004 + .058 * b, BGLOW=1.15 + 1.2 * hit(t - .2, 6), BROT=1.2 * t, FYAW=lerp(-.35, .05, x), KX=-.8, KY=.35, KZ=-.75, KR=1.1, KG=1.05, KB=1.0, FOG=0, FOGL=.4, APER=.006, FOCUS=.44, ROLL=-.08)
    return shake(p, t, .04), dict(ray=.22, flash=.5 * hit(t, 20), ca=.0015 + .006 * hit(t - .2)), dict(sid=1, ctr='hand', curl=(c, c * 1.06, c * 1.12, c * 1.2, c * .7), emb=1200, escale=.05, pulse=.9 * hit(t - .2, 6))
def macro(t, T):
    x = t / T; p = orbit(dict(FOV=.36, HSIZE=0, BSIZE=.27, BGLOW=.62 + .35 * beats(t), BROT=.5 * t + .5 * eo(t, 6), FYAW=0, HEADY=1.9, FOGL=.25, APER=.010, FOCUS=.95 - .16 * x), lerp(1.15, .55, eo(x, 3)), .98 - .16 * x, 1.93, ty=1.90); p.update(ROLL=.45 - .75 * x, SHX=-.25 + .1 * x)
    return shake(p, t, .05, 2), dict(ray=.20, flash=.5 * hit(t, 20), ca=.002, bloom=.04), dict(ctr='head', emb=3500, escale=.55, pulse=1.1 * beats(t, 6))
def sun(t, T):
    x = t / T; r = eo(t, 2.2); p = dict(CX=0, CY=lerp(.5, 1.5, r), CZ=lerp(5, 17, r) + 3.5 * x, TX=0, TY=lerp(1.4, 4.9, r), TZ=0, FOV=.72, HZ=-46, HY=11.5, HSIZE=lerp(11, 14.5, eo(x, 2)), HGLOW=.62 + .28 * beats(t, 5), HROT=.10 * t, BGLOW=1.4, WIND=1.3, FOG=.004, FOGL=.05, REFL=1.0, HEADY=1.93)
    p.update(KX=0, KY=.45, KZ=-1, KR=1.6, KG=.5, KB=.2); return shake(p, t, .07), dict(ray=.35, raylen=.6, flash=.8 * hit(t, 14), ca=.0015 + .006 * hit(t)), dict(ctr='halo', emb=5000, escale=3.0, pulse=.5 * beats(t, 5))
def sunback(t, T):
    x = t / T; p = orbit(dict(FOV=.50, HZ=-46, HY=7, HSIZE=17, HGLOW=.70 + .3 * beats(t), HROT=.3 + .1 * t, BGLOW=.9, WIND=1.5, FOG=.004, FOGL=.05, FYAW=2.7, HEADY=1.93, ARML=.5 * eo(t, 3), ARMR=.5 * eo(t, 3)), .30 - .42 * x, 5.8 - 1.7 * eo(x, 2), .35, ty=1.55)
    p.update(KX=0, KY=.35, KZ=-1, KR=2.2, KG=.7, KB=.25); return shake(p, t, .05), dict(ray=.35, raylen=.6, flash=.5 * hit(t, 18)), dict(ctr='halo', emb=4000, escale=1.6, pulse=.5 * beats(t))
def pose(kind, cam, al, ar, mode=0, y=1.0, r=4.2, inv=0, yaw=0, ty=1.25, fov=.72):
    def f(t, T):
        x = t / T; p = orbit(dict(FOV=fov * (1 - .12 * hit(t, 10)), HSIZE=0, WIND=1.2, ARML=al * (1 + .1 * hit(t, 9)), ARMR=ar, FYAW=yaw, LEAN=.3 * (al - ar), BGLOW=1.1, HEADY=1.93), cam + .15 * x, r - .5 * eo(t, 8), y, ty=ty)
        if kind == 'ivory': p.update(BGR=.80, BGG=.76, BGB=.68, AMB=.0, KX=.6, KY=.8, KZ=.5, KR=.75, KG=.7, KB=.66, FOGL=.05, FOG=.004, BGLOW=.85, REFL=.5)
        elif kind == 'coral': p.update(BGR=.86, BGG=.13, BGB=.045, AMB=.0, KX=-.6, KY=.7, KZ=-.7, KR=1.5, KG=1.2, KB=1.0, FOGL=.0, FOG=.006, BGLOW=2.0, REFL=.4)
        else: p.update(RIM); p.update(HZ=-2.2, HY=1.95, HSIZE=1.5, HGLOW=1.0, FOGL=.25)
        return shake(p, t, .08, cam * 9), dict(ray=.10 if kind == 'dark' else .0, mode=mode, thr=.33 if kind == 'dark' else .5, inv=inv, vig=.25, ca=.001 + .012 * hit(t, 9), flash=.6 * hit(t, 25), fcol=IVORY, bloom=.035), dict(ctr='head', emb=0, pulse=hit(t, 7), curl=(.15, .12, .18, .3, .1))
    return f
def eye_hit(t, T):
    x = t / T; p = dict(FOV=lerp(.95, .62, eo(t, 7)) - .30 * ss(.6, 1, x), M0=1.0, M1=lerp(.35, .78, eo(t, 6)), M2=1.7 * hit(t, 3) + 1.4 * ss(.5, 1, x), BROT=1.0 * eo(t, 3) + 1.5 * x ** 4, ROLL=-.16 + .2 * x)
    return shake(p, t, .06), dict(vig=1.0, bloom=.06, flash=max(.5 * hit(t, 20), ss(.88, 1, x)), ca=.002 + .008 * hit(t)), dict(sid=4)
def army(t, T):
    x = t / T; d = ramp(t, T, .5, .6); p = dict(CX=.775, CY=lerp(1.5, 6.2, ss(.25, 1, x)), CZ=lerp(3.2, -9.5, d), TX=.775 * (1 - .4 * x), TY=lerp(1.5, .4, ss(.2, 1, x)), TZ=lerp(-6, -24, d), FOV=.85 + .35 * hit(t, 5), ROLL=lerp(.35, -.06, eo(t, 4)), HZ=-66, HY=8, HSIZE=11, HGLOW=.75 + .3 * beats(t), HROT=.1 * t, BGLOW=.85 + .7 * beats(t), WIND=.9, FOG=.012, FOGL=.05, REFL=.8, HEADY=1.90)
    p.update(KX=0, KY=.45, KZ=-1, KR=9, KG=3.0, KB=1.2); return shake(p, t, .09), dict(ray=.22, raylen=.5, flash=hit(t, 11), ca=.0015 + .008 * hit(t)), dict(sid=2, ctr='halo', emb=3500, escale=2.2, pulse=.7 * beats(t))
def fist(t, T):
    P, q, e = hand(.62 + t * .3, .8); c = lerp(.16, 1.45, ss(.35, .8, t / T)); e['curl'] = (c, c * 1.05, c * 1.1, c * 1.15, c * .8); P['BGLOW'] = 1.2 + 3 * ss(.5, 1, t / T); P['HEADY'] = lerp(.16, .06, ss(.3, .8, t / T)); P['BSIZE'] = lerp(.06, .03, ss(.4, .9, t / T)); P['SHX'] = 0; P['SHY'] = 0; q.update(flash=.5 * hit(t, 25)); return shake(P, t, .05), q, e
def collar(t, T):
    x = t / T; p = orbit(dict(FOV=.5, HSIZE=0, BGLOW=1.1 + hit(t, 6), BROT=2 * t, FOGL=.2, WIND=.5, HEADY=lerp(1.72, 1.98, eo(t, 7))), -.5 + .5 * x, 1.5, 1.75, ty=1.78); p.update(RIM); return shake(p, t, .06), dict(ray=.2, flash=.4 * hit(t, 25)), dict(ctr='head', emb=2500, pulse=hit(t, 6))
def vortex(t, T):
    x = t / T; a = eo(t, 3); p = orbit(dict(FOV=.80 + .3 * hit(t, 5), FY=lerp(0, .75, eo(x, 3)), HSIZE=0, BGLOW=1.2 + .8 * beats(t), ARML=.2 + 1.05 * a, ARMR=.2 + 1.05 * a, WIND=.8 * math.sin(t * 4), FOGL=.34, HEADY=1.93, FYAW=0), lerp(-2.2, 1.0, ramp(t, T, .45, .7)), 5.0 - .9 * x, lerp(.4, 1.6, x), ty=1.35 + .6 * eo(x, 3)); p.update(RIM); p.update(ROLL=.18 * math.sin(t * 2.5))
    return shake(p, t, .07), dict(ray=.25, flash=.7 * hit(t, 16), ca=.0015 + .007 * beats(t, 9)), dict(ctr='head', emb=1500, vort=150000, pulse=.8 * beats(t), curl=(.15, .12, .18, .3, .1))
def title(t, T):
    s = 'CLAUDE'; _, asp = text_sdf(s); x = t / T; w = 2.55; back = eo(t, 1.7); z = ss(.80, 1, x) ** 2
    p = dict(CX=lerp(-1.0, 0, back), CY=lerp(.25, .85, back) + z * 1.06, CZ=lerp(4.2, 12.3, back) - 1.5 * x - 9.7 * z, TX=0, TY=lerp(1.5, 2.45, back) - z * .54, TZ=0, FOV=.74 * (1 - .08 * beats(t, 8)), LX=0, LY=3.25, LZ=-1.6, LW=w, LH=w / asp, LD=.45, LYAW=0, LGLOW=.02, LIT=1, HZ=-7.5, HY=3.4, HSIZE=lerp(2.0, 4.6, eo(t, 2.5)), HGLOW=.55 + .30 * beats(t, 6), HROT=.12 * t, BGLOW=1.2 + .5 * beats(t) + 3 * z, WIND=1.3, FOG=.008, FOGL=.16, HEADY=1.93, ROLL=lerp(.12, 0, back))
    p.update(KX=-.35, KY=.45, KZ=.9, KR=1.5, KG=1.42, KB=1.3); return shake(p, t, .09), dict(ray=.34, raylen=.6, flash=max(hit(t, 11), ss(.965, 1, x)), ca=.0015 + .009 * hit(t)), dict(text=s, ctr='halo', emb=6000, escale=1.7, pulse=.6 * beats(t))

HALF = BEAT / 2
# (длина в ударах, план)
DROP_A = [(1.5, hero_wide), (2.5, hero_side), (1, word(TXT['a'][0], -.75, -.28, al=0)), (1, word(TXT['a'][1], .62, .30, ar=.9, y=.5)), (1, word(TXT['a'][2], -.8, .12, al=.95, ar=.95, y=1.5, p=dict(FOGL=.95 if EN else 1.1), post=dict(mode=2, thr=.61 if EN else .50))), (1, word(TXT['a'][3], -.95, -.10, y=.35, al=1.5, w=1.16)),
          (4, tunnel), (2, hand), (2, macro), (2, sun), (2, sunback), (1, pose('ivory', -.3, .75, 1.55)), (1, pose('coral', .35, 1.0, 1.0, yaw=.2, r=5.4)), (.5, pose('dark', 0, .2, 1.7, mode=1)), (.5, pose('ivory', .5, 1.5, .4, inv=1, r=3.2)), (1, eye_hit)]
DROP_B = [(4, army), (1, word(TXT['b'][0], -.75, .25, ar=1.3)), (1, word(TXT['b'][1], .62, -.28, al=.8, y=.5)), (1, word(TXT['b'][2], -.8, .10, al=1.0, ar=1.0, y=1.4)), (1, word(TXT['b'][3], .75, -.06, y=.4)),
          (.5, eye_hit), (.5, pose('coral', -.5, .3, 1.5, r=3.4)), (.5, collar), (.5, pose('dark', .4, 1.0, 1.0, mode=2, r=4.6)), (1, fist), (.5, macro), (.5, pose('ivory', .2, 1.6, 1.6, y=.4)),
          (4, vortex), (8, title)]
assert sum(n for n, _ in DROP_A) == 24 and sum(n for n, _ in DROP_B) == 24
def layout():
    L = [(0., 3 * BAR, 'chat1'), (3 * BAR, 4 * BAR, eye_open)]; t = 4 * BAR
    for n, f in DROP_A: L.append((t, t + n * BEAT, f)); t += n * BEAT
    L.append((t, t + 2 * BAR, 'break')); t += 2 * BAR
    for n, f in DROP_B: L.append((t, t + n * BEAT, f)); t += n * BEAT
    L.append((t, t + 2 * BAR, 'chat2')); return L
CUTS = layout(); TOTAL = round(CUTS[-1][1] * FPS)

# ---------- частицы ----------
_rng = np.random.default_rng(5); _E = _rng.random((8000, 8)).astype(np.float32)
def embers(F, t0, t1, n, scale, ctr, seed):
    """Искры: медленно всплывают вокруг центра, ближние уходят в боке."""
    e = np.roll(_E, seed * 577, 0)[:n]; box = np.array([4.2, 4.6, 6.0]) * scale
    def pos(t):
        q = e[:, :3] + np.stack([.035 * np.sin(t * (1 + e[:, 3]) + e[:, 4] * 6.28), (.05 + .16 * e[:, 5]) * t, .035 * np.cos(t * (1 + e[:, 5]) + e[:, 3] * 6.28)], 1); return ((q - ctr / box) % 1 - .5) * box + ctr
    a, b = pos(t0), pos(t1); bad = np.abs(a - b).max(1) > scale; b[bad] = a[bad]
    fl = .4 + .6 * np.sin(t0 * (8 + 20 * e[:, 6]) + e[:, 7] * 6.28) ** 2; h = e[:, 6:7]; col = np.where(h < .8, [[1, .24, .07]], [[1, .62, .35]]) * (fl[:, None] * (3 + 14 * e[:, 7:8] ** 3))
    F.splat(a, b, col, (.0022 + .0060 * e[:, 7] ** 4) * scale, sub=20, seed=seed)
def vort(F, t, dt, n, T):
    """Орбиты вокруг фигуры: девять наклонных колец, у каждого яркая голова и гаснущий хвост."""
    r = np.random.default_rng(9).random((n, 5)).astype(np.float32); K = np.floor(r[:, 0] * 9); g = eo(t, 2.2); s = r[:, 1] ** 1.5
    R = (1.05 + .19 * K) * (1.8 - .8 * g); th = (r[:, 2] - .5) ** 3 * .16 + (r[:, 3] - .5) * .012; inc = .25 + .33 * np.sin(K * 2.4 + 1); az = K * 2.05; w = (5.2 - .3 * K) * np.where(K % 2, 1, -1)
    def pos(t):
        a = K * 1.7 + w * (t + .10 * math.sin(t * 7.85)) - np.sign(w) * s * 4.6; x, y, z = np.cos(a) * (R + th), th * np.sin(a * 5), np.sin(a) * (R + th); y, z = y * np.cos(inc) - z * np.sin(inc), y * np.sin(inc) + z * np.cos(inc)
        return np.stack([x * np.cos(az) - z * np.sin(az), y + 1.25 + .75 * eo(t / T, 3) + (r[:, 4] - .5) * .01, x * np.sin(az) + z * np.cos(az)], 1)
    c = np.where((K % 3 == 1)[:, None], [[1, .82, .62]], [[1, .24, .07]]) * ((1 - s) ** 2.2 * 1.5 + 6 * np.exp(-s * 60))[:, None]; F.splat(pos(t), pos(t + dt), c * g, .0030 + .0035 * r[:, 4] ** 10, sub=4)

_pts = None
def dissolve(F, u, dt, T):
    """Перебивка: фигура рассыпается на полтора миллиона точек и схлопывается обратно в искру."""
    global _pts
    if _pts is None:
        p, n, m = surface(1700000, ARML=.55, ARMR=.55, WIND=.8, TIME=2, HEADY=1.93, BGLOW=1); _pts = p, n, m, np.random.default_rng(3).random((len(p), 4)).astype(np.float32)
    p, n, m, r = _pts
    def pos(t):
        x = t / T; edge = p[:, 0] * .35 + p[:, 1] * .55 + .20 * np.sin(p[:, 0] * 9 + p[:, 2] * 7) + .22 * r[:, 0]  # волна распада идёт снизу вверх
        k = np.clip((x * 2.3 - edge * .85 - .02), 0, None).astype(np.float32); k = k * k / (k + .35)
        q = p + n * (k * .10)[:, None]; e = (k * .30)[:, None]
        for j in range(4):  # точки текут по полю, поверхность складывается в шёлковые пряди
            u_ = q * (1.5 + .75 * j) + j * 1.7; q = q + e * np.stack([np.sin(u_[:, 1] * 1.9 + t * .8) + .5 * np.sin(u_[:, 2] * 2.6), .62 + .8 * np.sin(u_[:, 0] * 2.1 + u_[:, 2] + t * .6), np.cos(u_[:, 0] * 1.8 + t * .5) + .5 * np.sin(u_[:, 1] * 2.4)], 1).astype(np.float32) * (1 - .14 * j)
        q = q + (r[:, 1:4] - .5) * (k * .05 + .55 * np.maximum(r[:, 0] - .86, 0) * k * 7)[:, None]
        c = np.array([0, 1.75, 0]); z = max(0, (x - .80) / .20) ** 3; d = q - c; an = z * 5; X = d[:, 0] * math.cos(an) - d[:, 2] * math.sin(an); Z = d[:, 0] * math.sin(an) + d[:, 2] * math.cos(an); return np.stack([X, d[:, 1], Z], 1) * (1 - .985 * z) + c, k
    a, k = pos(u); b, _ = pos(u + dt); L = np.array([-.6, .45, -.65]); rim = np.clip(n @ L, 0, 1) ** 1.5; front = np.clip(n @ np.array([.7, .5, .5]), 0, 1); z = max(0, (u / T - .8) / .2)
    base = np.where((m == 3)[:, None], [[1, .30, .10]], np.where((m == 2)[:, None], [[.9, .8, .7]], [[.62, .55, .50]])); lum = np.where(m == 3, .95, np.where(m == 2, .14 + rim, .05 + .75 * rim + .10 * front)); hot = np.clip(k * 2.2, 0, 1)[:, None]
    col = base * lum[:, None] * (1 - hot) + np.where(r[:, 3:4] < .7, [[1, .26, .085]], [[.95, .82, .68]]) * hot * (.25 + 3.5 * r[:, 1:2] ** 6 + .25 * z); F.splat(a, b, col * .062, .0022 + .0012 * r[:, 2], sub=1, depth=False)

# ---------- титры в интро и финале ----------
def layer(F, items):
    """Текст кладётся в HDR-кадр, поэтому курсор и буквы светятся по-настоящему."""
    k = F.w / 1080
    for kind, s, x, y, size, col, a in items:
        if a <= 0: continue
        im = Image.new('L', (F.w, F.h), 0); d = ImageDraw.Draw(im)
        if kind == 'box': d.rectangle([x * k, y * k, (x + size[0]) * k, (y + size[1]) * k], fill=255)
        else: d.text((x * k, y * k), s, font=font(kind, size * k), fill=255, anchor='ls')
        F.hdr += (np.asarray(im).astype(np.float32) / 255)[..., None] * np.array(col, np.float32) * a
wid = lambda s, k, z: font(k, 200).getlength(s) * z / 200
GREY, LIGHT, HOT = (.17, .16, .155), (.86, .80, .72), (1.6, .42, .14)
# (секунда, сколько букв уже набрано) считаются из одного расписания, его же читает звук
TYPE1, TYPE2 = TXT['type1'], TXT['type2']; CPS = 15
def typed(t, at, s): return s[:max(0, min(len(s), int((t - at) * CPS) + 1))] if t >= at else ''
def chat(F, t, T, which):
    if which == 1: Q = TXT['q']; a = ss(-.2, .1, t); y = 800
    else: Q = [TAIL]; a = ss(.18, .30, t); y = 850
    size = 74; 
    while max(wid(q, 'ital', size) for q in Q) > 900: size -= 1
    out = 1 - ss(T - .28, T - .06, t) if which == 1 else 1; it = [('ital', q, 90, y + i * 92, size, GREY, a * out) for i, q in enumerate(Q)]; Y = y + (len(Q) - 1) * 92 + 150; x = 90; line = 0
    lines = TYPE1 if which == 1 else TYPE2; cx, cy = 90, Y
    for i, (at, s) in enumerate(lines):
        w = typed(t, at, s)
        if w: it.append(('serif', w, 90, Y + i * 118, 96, LIGHT, 1.0 * out)); cx, cy = 90 + wid(w, 'serif', 96) + 14, Y + i * 118
    busy = any(at <= t < at + len(s) / CPS + .1 for at, s in lines); on = busy or (t % .8) < .46
    if t > (0 if which == 1 else .62): it.append(('box', '', cx, cy - 70, (15 if cx > 100 else 44, 84), HOT, (1.0 if on else .0) * out))
    layer(F, it)

def params(f, t, T, g):
    P, post, ex = f(t, T); P['TIME'] = g + P.pop('TIME0', 0)
    if f is not eye_open and f is not title: P['FOV'] *= 1 - .055 * beats(g + 1e-6, 8); P['ROLL'] = P.get('ROLL', 0) + .012 * math.sin(g * 2.1)  # камера вздрагивает на каждый удар
    z = P.pop('ZMOVE', None)
    return P, post, ex, z

def frame(F, i, spp=6):
    g = i / FPS
    for a, b, f in CUTS:
        if a - 1e-6 <= g < b - 1e-6: break
    t, T = max(g - a, 0.), b - a; F.hdr[:] = 0; F.z[:] = 1e6; sd = CUTS.index((a, b, f)); dt = .8 / FPS
    if f in ('chat1', 'chat2'):
        chat(F, t, T, 1 if f == 'chat1' else 2); return F.finish(i, bloom=.10, grain=.035, vig=0, ca=.0004, lift=.018, flash=0 if f == 'chat1' else hit(t, 9) * .9)
    if f == 'break':
        p = lambda t: orbit(dict(FOV=.72 - .10 * t / T, HSIZE=0, FLOOR=0, APER=.012, FOCUS=4.2), lerp(-.42, .28, t / T), 4.6 - .5 * t / T, 1.35, ty=1.30)
        F.scene(3, p(t), p(t + dt), 1, i); dissolve(F, t, dt, T); e = ss(.93, 1, t / T); al = ss(.55, .9, t) * (1 - ss(2.25, 2.5, t)); 
        s = TXT['mid']; z = 66; layer(F, [('ital', s, 540 - wid(s, 'ital', z) / 2, 1660, z, (.8, .74, .66), al)])
        return F.finish(i, center=F.project((0, 1.75, 0)), bloom=.07, ray=.10 + .5 * ss(.8, 1, t / T), grain=.04, vig=.5, flash=max(hit(t, 9) * .9, e), sat=1.05)
    P0, post, ex, z0 = params(f, t, T, g); P1, _, _, z1 = params(f, t + dt, T, g + dt)
    if z0 is not None:  # полёт по тоннелю: едет вся сцена целиком
        for P, z in ((P0, z0), (P1, z1)): P['CZ'] += z; P['TZ'] += z; P['FZ'] = z; 
        P1['FZ'] = P0['FZ']; P1['CZ'] -= z1 - z0; P1['TZ'] -= z1 - z0
    if T < .3: post['flash'] = post.get('flash', 0) * .25  # частые вспышки вредны, на коротких планах почти убраны
    F.scene(ex.get('sid', 0), P0, P1, spp, i, text=ex.get('text'), curl=ex.get('curl', (.2, .22, .26, .34, .15)), pulse=ex.get('pulse', 0)).render(); v = F.v0; G = lambda n: float(v[IDX[n]])
    c = {'halo': (G('HX'), G('HY'), G('HZ')), 'head': (G('FX'), G('FY') + G('HEADY'), G('FZ')), 'hand': (0, G('HEADY'), -.075)}.get(ex.get('ctr')); ctr = F.project(c) if c else None
    if ex.get('vort'): vort(F, t, dt, ex['vort'], T)
    if ex.get('emb'):
        s = ex.get('escale', 1); fwd = np.array([G('TX') - G('CX'), G('TY') - G('CY'), G('TZ') - G('CZ')]); fwd /= np.linalg.norm(fwd); embers(F, g * .7, (g + dt) * .7, ex['emb'], s, np.array([G('CX'), G('CY'), G('CZ')]) + fwd * 2.9 * s, sd)
    return F.finish(i, center=ctr, **{**dict(grain=.032), **post})

if __name__ == '__main__':
    import argparse; A = argparse.ArgumentParser(); A.add_argument('--scale', type=float, default=1); A.add_argument('--spp', type=int, default=6); A.add_argument('--part', default='0/1'); A.add_argument('--frames'); A.add_argument('--out', default=os.path.join(BUILD, 'frames')); A = A.parse_args()
    k, n = map(int, A.part.split('/')); W, H = int(1080 * A.scale) // 2 * 2, int(1920 * A.scale) // 2 * 2; F = Frame(W, H); os.makedirs(A.out, exist_ok=True)
    todo = [int(x) for x in A.frames.split(',')] if A.frames else range(k, TOTAL, n)
    for i in todo:
        fn = f'{A.out}/{i:05d}.png'
        if not A.frames and os.path.exists(fn): continue
        Image.fromarray(frame(F, i, A.spp)).save(fn + '.tmp', 'png', compress_level=1); os.replace(fn + '.tmp', fn)
