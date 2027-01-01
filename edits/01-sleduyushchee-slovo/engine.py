"""Обёртка над render.ispc: сцена, надписи, частицы и постобработка из Python."""
import ctypes as C, os, subprocess, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build'); os.makedirs(BUILD, exist_ok=True)
FONT = {k: os.path.join(HERE, 'fonts', v) for k, v in dict(black='SofiaSansExtraCondensed_900Black.ttf', serif='SourceSerif4_500Medium.ttf', ital='SourceSerif4_400Regular_Italic.ttf').items()}
NAMES = '''CX,CY,CZ,TX,TY,TZ,ROLL,FOV,APER,FOCUS,SHX,SHY,TIME,FX,FZ,FYAW,LEAN,WIND,ARML,ARMR,HEADY,BROT,BGLOW,BSIZE,HX,HY,HZ,HSIZE,HGLOW,HROT,
KX,KY,KZ,KR,KG,KB,BGR,BGG,BGB,FOG,FOGL,AMB,LX,LY,LZ,LW,LH,LD,LYAW,LGLOW,LIT,FLOOR,REFL,CODE,M0,M1,M2,M3,M4,M5,FY,HYAW'''.replace('\n', '').split(',')
IDX = {n: i for i, n in enumerate(NAMES)}; NP = len(NAMES)
BASE = dict(CX=0, CY=1.2, CZ=4, TX=0, TY=1.15, FOV=.7, FOCUS=4, HEADY=1.90, BGLOW=3, BSIZE=.27, KY=1, REFL=1, FLOOR=1, FOG=.02, FOGL=1, AMB=.0, BGR=.004, BGG=.0035, BGB=.0035, LD=.12, LIT=1, WIND=.3, HZ=-3)

def build():
    so = os.path.join(BUILD, 'render.so'); srcs = [os.path.join(HERE, 'render.ispc'), os.path.join(HERE, 'splat.cpp')]
    if not os.path.exists(so) or any(os.path.getmtime(s) > os.path.getmtime(so) for s in srcs):
        subprocess.run([os.environ.get('ISPC', 'ispc'), '-O3', '--target=avx512spr-x16' if 'avx512_fp16' in open('/proc/cpuinfo').read() else '--target=avx2-i32x8', '--math-lib=fast', '--opt=fast-math', '--pic', '--woff', srcs[0], '-o', BUILD + '/r.o'], check=True)
        subprocess.run(['g++', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', srcs[1], BUILD + '/r.o', '-o', so], check=True)
    return C.CDLL(so)

F = C.POINTER(C.c_float)
class Tex(C.Structure): _fields_ = [('d', F), ('w', C.c_int), ('h', C.c_int)]
class Scene(C.Structure):
    _fields_ = [('id', C.c_int), ('w', C.c_int), ('h', C.c_int), ('spp', C.c_int), ('frame', C.c_int), ('P0', F), ('P1', F), ('text', Tex), ('code', Tex),
                ('rc', C.c_float * 12), ('rs', C.c_float * 12), ('rl', C.c_float * 12), ('rw', C.c_float * 12), ('jx', C.c_float * 20), ('jy', C.c_float * 20), ('jz', C.c_float * 20), ('jr', C.c_float * 20)]
class Post(C.Structure): _fields_ = [(n, C.c_float) for n in 'expo,bloom,ray,ca,grain,vig,flash,fr,fg,fb,inv,sat,mode,thr,lift,zoom'.split(',')] + [('frame', C.c_int)]
fp = lambda a: a.ctypes.data_as(F)

lib = build()

def font(k, size): return ImageFont.truetype(FONT[k], size)
_txt = {}; TRACK = .035
def text_sdf(s, k='black', H=384):
    """Поле расстояний надписи; возвращает массив (в долях высоты) и отношение сторон."""
    if (s, k) in _txt: return _txt[s, k]
    ss = 2; W0 = H * ss * 2; pad = int(H * ss * .08); rows = []
    for line in s.split('\n'):  # ширину задаёт самая длинная строка
        l, t, r, b = font(k, 400).getbbox(line); f = font(k, 400 * W0 / max(font(k, 400).getlength(x) for x in s.split('\n'))); l, t, r, b = f.getbbox(line); rows.append((line, f, l, t, r, b))
    w = int(max(r - l + (len(x) - 1) * TRACK * f.size for x, f, l, t, r, b in rows)) + 2 * pad; h = sum(b - t for _, _, l, t, r, b in rows) + pad * (len(rows) + 1); im = Image.new('L', (w, h), 0); y = pad
    for line, f, l, t, r, b in rows:
        x = pad - l
        for ch in line: ImageDraw.Draw(im).text((x, y - t), ch, font=f, fill=255); x += f.getlength(ch) + TRACK * f.size  # разрядка, чтобы объёмные буквы не слипались
        y += b - t + pad
    a = np.asarray(im) > 127
    d = (distance_transform_edt(~a) - distance_transform_edt(a)).astype(np.float32)[::ss, ::ss] * (1.0 / h); d = np.ascontiguousarray(d)
    _txt[s, k] = (d, w / h); return _txt[s, k]

_code = None
def code_tex():
    global _code
    if _code is None:
        W, H, n = 2048, 2048, 48
        src = [l.strip() for l in open(os.path.join(HERE, 'render.ispc'), encoding='utf8')]
        if os.environ.get('EDIT_LANG') == 'en': src = [l.split('//')[0].strip() for l in src]
        src = [l for l in src if len(l) > 50]; f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 30)
        im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); lh = H / n
        for i in range(n): d.text((6, i * lh + 3), (src[(i * 5) % len(src)] + '   ' + src[(i * 5 + 2) % len(src)])[:112], font=f, fill=255)
        _code = np.ascontiguousarray(np.asarray(im).astype(np.float32) / 255)
    return _code

ANG = np.radians([2, 33, 58, 92, 121, 149, 183, 211, 243, 268, 302, 331]); LEN = np.array([.98, .80, 1.05, .86, 1.04, .78, .94, 1.06, .80, 1.0, .84, 1.08]); WID = np.array([1.05, .9, 1.12, .95, 1.0, .88, 1.1, 1.0, .92, 1.1, .9, 1.04])
def hand_joints(curl, spread=1.0):
    base = [(.0295, .099, .001), (.0100, .104, .0), (-.0095, .1015, .0), (-.0275, .0945, .001), (.026, .030, .006)]
    ph = [(.043, .027, .0215), (.047, .031, .023), (.043, .029, .0225), (.034, .021, .020), (.040, .033, .027)]
    rad = [(.0099, .0088, .0079, .0068), (.0102, .0091, .0081, .0070), (.0098, .0086, .0077, .0067), (.0086, .0076, .0068, .0060), (.0125, .0110, .0098, .0080)]
    sp = [.13, .03, -.07, -.19, .95]; J = np.zeros((4, 5, 4), np.float32)
    for f in range(5):
        p = np.array(base[f], float); a = 0; J[:3, f, 0] = p; s = sp[f] * spread if f < 4 else sp[f]
        for k in range(3):
            a += curl[f] * ((.75, 1.0, .75)[k] if f < 4 else (.9, .5, .5)[k]); v = np.array([math.sin(s) * math.cos(a), math.cos(s) * math.cos(a), math.sin(a)])
            if f == 4: s -= .16
            p = p + v * ph[f][k]; J[:3, f, k + 1] = p
        J[3, f] = rad[f]
    return J

def pvec(d):
    v = np.zeros(NP, np.float32)
    for k, x in {**BASE, **d}.items(): v[IDX[k]] = x
    return v

class Frame:
    def __init__(s, w, h): s.w, s.h = w, h; s.hdr = np.zeros((h, w, 3), np.float32); s.z = np.full((h, w), 1e6, np.float32); s.out = np.zeros((h, w, 3), np.uint8)
    def scene(s, sid, p0, p1, spp, frame, text=None, curl=(.2,) * 5, pulse=0, spread=1.0):
        S = Scene(); S.id, S.w, S.h, S.spp, S.frame = sid, s.w, s.h, spp, frame; s.v0, s.v1 = pvec(p0), pvec(p1)
        d = np.zeros((2, 2), np.float32)
        if text: d, asp = text_sdf(text); 
        c = code_tex(); S.text = Tex(fp(d), d.shape[1], d.shape[0]); S.code = Tex(fp(c), c.shape[1], c.shape[0]); s.keep = d, c
        t = float(p0.get('TIME', 0)); L = LEN * (1 + .07 * np.sin(t * 2.1 + np.arange(12) * 2.4)) * (1 + pulse * (.25 + .2 * np.cos(np.arange(12) * 4.1)))
        S.rc[:] = np.cos(ANG).astype(np.float32); S.rs[:] = np.sin(ANG).astype(np.float32); S.rl[:] = (L * .9).astype(np.float32); S.rw[:] = WID.astype(np.float32)
        J = hand_joints(curl, spread); S.jx[:], S.jy[:], S.jz[:], S.jr[:] = [J[i].ravel() for i in range(4)]
        s.S = S; return s
    def render(s): s.S.P0, s.S.P1 = fp(s.v0), fp(s.v1); lib.render(C.byref(s.S), fp(s.hdr), fp(s.z)); return s
    def cam(s, v=None):
        v = s.v0 if v is None else v; g = lambda n: float(v[IDX[n]]); ro = np.array([g('CX'), g('CY'), g('CZ')]); w = np.array([g('TX'), g('TY'), g('TZ')]) - ro; w /= np.linalg.norm(w)
        u = np.cross(w, [0, 1, 0]); u /= np.linalg.norm(u); vv = np.cross(u, w); c, n = math.cos(g('ROLL')), math.sin(g('ROLL'))
        return np.concatenate([ro, u * c + vv * n, vv * c - u * n, w, [1 / math.tan(g('FOV') / 2), g('SHX'), g('SHY'), g('APER'), max(g('FOCUS'), .01)]]).astype(np.float32)
    def project(s, p):
        c = s.cam(); d = np.array(p) - c[:3]; z = max(d @ c[9:12], .05); return ((d @ c[3:6]) / z * c[12] - c[13]) * s.h / 2 + s.w / 2, -((d @ c[6:9]) / z * c[12] - c[14]) * s.h / 2 + s.h / 2
    def splat(s, p0, p1, col, size, sub=1, depth=True, seed=0):
        """Частицы: линии от p0 к p1 за время затвора, с размытием вне фокуса."""
        a, b, c = [np.ascontiguousarray(x, dtype=np.float32) for x in (p0, p1, col)]; z = np.ascontiguousarray(np.broadcast_to(size, len(a)), dtype=np.float32); c0, c1 = s.cam(s.v0), s.cam(s.v1)
        lib.splat(fp(s.hdr), fp(s.z) if depth else None, s.w, s.h, fp(a), fp(b), fp(c), fp(z), len(a), fp(c0), fp(c1), sub, seed); return s
    def finish(s, frame, center=None, expo=1, bloom=.05, ray=.0, raylen=.55, ca=.0012, grain=.05, vig=.55, flash=0, fcol=(1, .97, .92), inv=0, sat=1.05, mode=0, thr=.5, lift=.012):
        w, h = s.w, s.h; lv = [(s.hdr, w, h)]
        while min(lv[-1][1:]) > 12 and len(lv) < 9:
            a, W, H = lv[-1]; o = np.empty((H // 2, W // 2, 3), np.float32); lib.bloomDown(fp(a), W, H, fp(o), W // 2, H // 2); lv.append((o, W // 2, H // 2))
        k = max(1, round(math.log2(h / 480))); src, rw, rh = lv[min(k, len(lv) - 1)]; ry = np.zeros((2, 2, 3), np.float32); rW = rH = 2
        if ray > 0:
            cx, cy = center or (w / 2, h / 2); src = src.copy(); ry = np.empty_like(src); rW, rH = rw, rh; lib.rays(fp(src), rw, rh, fp(ry), C.c_float(cx * rw / w), C.c_float(cy * rh / h), C.c_float(raylen), frame)
        for i in range(len(lv) - 1, 1, -1):
            a, W, H = lv[i]; o, W2, H2 = lv[i - 1]; lib.bloomUp(fp(a), W, H, fp(o), W2, H2, C.c_float(1.0), C.c_float(.75))
        b, bw, bh = lv[1]; P = Post(expo, bloom, ray, ca, grain, vig, flash, *fcol, inv, sat, mode, thr, lift, 0, frame)
        lib.finish(fp(s.hdr), w, h, fp(b), bw, bh, fp(ry), rW, rH, C.byref(P), s.out.ctypes.data_as(C.POINTER(C.c_ubyte))); return s.out

def surface(n, sid=0, seed=1, box=((-.75, 0, -.5), (.75, 2.25, .5)), **pose):
    """n точек на поверхности фигуры: позиции, нормали, материал."""
    f = Frame(16, 16); f.scene(sid, {**pose, 'FLOOR': 0}, {**pose, 'FLOOR': 0}, 1, 0); f.S.P0, f.S.P1 = fp(f.v0), fp(f.v1); rng = np.random.default_rng(seed)
    p = (rng.random((n, 3)) * (np.array(box[1]) - box[0]) + box[0]).astype(np.float32); nr = np.zeros_like(p); m = np.zeros(n, np.float32); lib.surfacePoints(C.byref(f.S), fp(p), fp(nr), fp(m), n); k = m >= 0
    return p[k], nr[k], m[k]
