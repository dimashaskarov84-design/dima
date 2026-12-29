// «Точка»: вся жизнь в неделях. Чёрный фон, белые точки, один тёплый цвет, который появляется только на ударе бита.
// Всё считается от времени t, единица монтажа — удар музыки B(n).
const W = 1080, H = 1920, q = new URLSearchParams(location.search), scale = +(q.get('scale') || 1), FPS = +(q.get('fps') || 60);
const out = document.getElementById('out'), g = out.getContext('2d', { alpha: false }); out.width = W * scale; out.height = H * scale;
const { sin, cos, PI, max, min, abs, floor, exp, hypot, sqrt } = Math, TAU = PI * 2;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eo = (k) => 1 - (1 - cl(k)) ** 4, eio = (k) => { k = cl(k); return k < 0.5 ? 8 * k ** 4 : 1 - 8 * (1 - k) ** 4; }, hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const keys = (t, ks) => { for (let i = ks.length - 1; i >= 0; i--) if (t >= ks[i][0]) { if (!ks[i + 1]) return ks[i][1]; return lerp(ks[i][1], ks[i + 1][1], eio((t - ks[i][0]) / (ks[i + 1][0] - ks[i][0]))); } return ks[0][1]; };
const BT = 0.55875, B = (n) => n * BT, DROP = B(24), HOTC = [255, 146, 38], WHITE = [238, 238, 232], F = 'Montserrat';

(async () => {
  await Promise.all([700, 800].flatMap((w) => ['Привет', 'Hello 0123'].map((s) => document.fonts.load(`${w} 40px ${F}`, s))));
  const timing = await (await fetch('build/timing.json')).json(), D = timing.duration;
  const L = (id) => timing.lines.find((l) => l.id === id), w_ = (id, w) => { const k = L(id).words.find((x) => x.w === w); if (!k) throw new Error(`нет слова ${w} в ${id}`); return k.s; };
  const T = { zoom: w_('week', 'точка') - 0.12, unzoom: L('week').end - 0.1, gone: L('gone').start, sleep: L('sleep').start, fall: w_('sleep', 'проспишь') + 0.05, scroll: L('scroll').start, swipe: w_('scroll', 'пролистаешь') + 0.02, lost: L('lost').start, light: L('light').start, drop: DROP,
    five: B(26), line: B(32), drop1: w_('fall', 'упадёшь'), up1: w_('fall', 'вставай'), drop2: w_('back', 'Пропустишь'), up2: w_('back', 'возвращайся'), climb: B(48), win: w_('win', 'Побеждает'), year: B(56), man: B(64), grid: B(72), yours: L('yours').start, out: B(82), alone: B(87.2), shine: B(92), write: B(96), start: B(100), hit: B(104), end: D };

  // ---------- точки ----------
  const PITCH = 14, X0 = 540 - 25.5 * PITCH, Y0 = 460, R0 = 4.4, home = (r, c) => [X0 + c * PITCH, Y0 + r * PITCH], ME = home(20, 24);
  const LIVED = [], REST = [], GONE = []; for (let r = 0; r < 80; r++) for (let c = 0; c < 52; c++) { const o = { r, c, i: r * 52 + c, h: home(r, c) }; if (r < 20 || (r === 20 && c < 24)) LIVED.push(o); else if (r < 50) REST.push(o); else { o.swipe = r < 60; GONE.push(o); } }
  const N = REST.length; [...REST].sort((a, b) => a.c - b.c || a.r - b.r).forEach((o, k) => (o.k = k));
  const life = [...LIVED, ...REST, ...GONE];

  // фигуры: закрашиваем силуэт и раскладываем по нему ровно N точек
  function sample(paint) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; paint(x); const px = x.getImageData(0, 0, W, H).data, pts = (p) => { const a = []; for (let y = p / 2, r = 0; y < H; y += p * 0.88, r++) for (let X = (r % 2) * p / 2; X < W; X += p) if (px[((y | 0) * W + (X | 0)) * 4 + 3] > 120) a.push([X, y]); return a; };
    let lo = 4, hi = 60; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; pts(m).length > N ? (lo = m) : (hi = m); } const a = pts(hi); a.sort((u, v) => u[0] - v[0] || u[1] - v[1]); return { p: hi, at: (k) => a[floor((k / N) * a.length)] };
  }
  const word = (s, size, y) => sample((x) => { x.font = `800 ${size}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 520, y); });
  const DIG = ['5:00', '4:59', '4:58', '4:57', '4:56', '4:55'].map((s) => word(s, 370, 930));
  const MAN = sample((x) => { x.beginPath(); x.arc(540, 640, 78, 0, TAU); x.fill(); x.lineWidth = 78; const l = (...p) => { x.beginPath(); p.forEach((a, i) => (i ? x.lineTo(...a) : x.moveTo(...a))); x.stroke(); }; l([492, 815], [360, 690], [292, 520]); l([588, 815], [720, 690], [788, 520]); l([505, 1100], [470, 1270], [440, 1440]); l([575, 1100], [610, 1270], [640, 1440]); x.beginPath(); x.moveTo(455, 800); x.quadraticCurveTo(540, 740, 625, 800); x.lineTo(612, 1110); x.lineTo(468, 1110); x.closePath(); x.fill(); x.lineWidth = 40; x.stroke(); });
  const BUB = sample((x) => { x.lineWidth = 34; x.beginPath(); x.moveTo(330, 1120); x.lineTo(230, 1120); x.arcTo(130, 1120, 130, 1020, 100); x.lineTo(130, 840); x.arcTo(130, 740, 230, 740, 100); x.lineTo(810, 740); x.arcTo(910, 740, 910, 840, 100); x.lineTo(910, 1020); x.arcTo(910, 1120, 810, 1120, 100); x.lineTo(470, 1120); x.lineTo(300, 1260); x.closePath(); x.stroke(); });
  const curve = (u) => 1330 - 700 * u ** 1.25 + 210 * exp(-(((u - 0.34) / 0.055) ** 2)) + 260 * exp(-(((u - 0.68) / 0.06) ** 2)); // путь вверх с двумя провалами
  const FX = 90, FW = 860, FLOOR = 1230;

  // ---------- камера: только для сетки жизни ----------
  const cam = (t) => {
    if (t >= DROP + 0.9 && t < T.grid - 0.05 || t >= T.shine) return { z: 1, cx: 540, cy: 960 };
    const M = ME, C = [540, 960], ks = [[0, 0], [T.zoom, 0], [T.zoom + 0.34, 1], [T.unzoom, 1], [T.unzoom + 0.34, 0], [T.lost, 0], [T.lost + 0.5, 0.04], [T.light, 0.05], [T.light + 0.75, 0.86], [DROP - 0.05, 1], [DROP + 0.45, 0], [T.yours - 0.1, 0], [T.yours + 0.6, 0.62], [T.alone, 0.75], [T.shine, 0.8]], k = keys(t, ks), z = exp(k * Math.log(10.5));
    const m = 1 - (1 / z - 1 / 10.5) / (1 - 1 / 10.5); return { z, cx: lerp(C[0], M[0], m), cy: lerp(C[1], M[1] , m) };
  };

  // ---------- сцены для оставшихся точек: (точка, t) -> [x, y, r, цвет 0..1, яркость] ----------
  const beat = (t) => { const b = t / BT; return exp(-(b - floor(b)) * 4.2); }, pop = (t, a) => (t < a ? 0 : exp(-(t - a) * 7));
  const wave = (x, y, t) => { // кольцо света от горящей точки; повторяется каждый такт
    let s = 0; for (const b of [24, 26, 28]) { const u = t - B(b); if (u > 0 && u < 1.3) { const d = hypot(x - ME[0], y - ME[1]); s += exp(-(((d - u * 950) / 70) ** 2)) * (1 - u / 1.3); } } return s; };
  const heroX = (t) => FX + FW * cl((t - T.line) / (T.up2 + 1.1 - T.line)) ** 0.9;
  const SC = [
    [-1, (o, t) => { // жизнь сеткой
      let [x, y] = o.h, k = 1; if (t < 1.4) { const d = hypot(x - 540, y - 1000), u = eo((t + 0.16 - d / 5200) / 0.62); x = lerp(540, x, u); y = lerp(1000, y, u); }
      const li = t < DROP ? 0 : ss(0, 0.12, t - DROP - hypot(x - ME[0], y - ME[1]) / 950), wv = wave(x, y, t), a = Math.atan2(y - ME[1], x - ME[0]); if (t > T.light) k = lerp(1, 0.16, ss(T.light + 0.2, T.light + 0.9, t)); if (t > T.lost && t < T.light + 1) k *= 1; k = lerp(k, 1, li);
      return [x + cos(a) * wv * 30, y + sin(a) * wv * 30, R0 * (1 + wv * 1.1), li, k]; }],
    [T.five, (o, t) => { const n = cl(floor((t - B(27)) / BT) + 1, 0, DIG.length - 1), tn = B(26 + n), a = DIG[max(0, n - 1)].at(o.k), b = DIG[n].at(o.k), u = eo((t - tn) / 0.26); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), DIG[n].p * lerp(0.34, 0.47, beat(t)), 1, 1]; }],
    [T.line, (o, t) => { // линия: оживает там, где уже прошли
      const u = (o.k + 0.5) / N, x = FX - 90 + (W + 60) * u, hx = heroX(t), beh = ss(-10, 190, hx - x), row = o.k % 8, am = keys(t, [[T.line, 0], [B(34), 0.35], [B(39.4), 1], [B(40), 0.12]]), hit = (a, X) => { const v = t - a; if (v < 0 || v > 1.4) return 0; return exp(-(((abs(x - X) - v * 640) / 60) ** 2)) * (1 - v / 1.4); };
      const y = FLOOR + row * 13 - beh * am * (90 + 60 * sin(x * 0.012 - t * 5)) * (1 - row / 11) - 70 * (hit(T.land1, heroX(T.land1)) + hit(T.land2, heroX(T.land2)) * 0.8); return [x, y, 4.6 + beh * am * 1.6, beh, lerp(0.34, 1, beh) * (1 - row / 14)]; }],
    [T.climb, (o, t) => { const u = o.k / N, x = FX + FW * u, hd = climbU(t), on = u <= hd ? 1 : 0, row = o.k % 5, y = curve(u); return on ? [x, y + (row - 2) * 9, 5 + 3 * exp(-(hd - u) * 30), 1, 1] : [x, y + (row - 2) * 5, 2.6, 0, 0.14]; }],
    [T.year, (o, t) => { const n = o.k % 365, c = n % 15, r = floor(n / 15), x = 520 + (c - 7) * 50, y = 520 + r * 39, f = 365 * yearU(t), on = n < f ? 1 : 0; return [x, y, on ? 11 + 9 * exp(-(f - n) / 9) : 6, on, on ? 1 : 0.24]; }],
    [T.man, (o, t) => { const p = MAN.at(o.k), v = (1470 - p[1]) / 1000, on = ss(v * 0.86 * (B(70.4) - T.man), v * 0.86 * (B(70.4) - T.man) + 0.15, t - T.man - 0.25), b = beat(t); return [p[0] + (p[0] - 540) * 0.035 * b, p[1] - 14 * b * ss(1200, 600, p[1]), MAN.p * (0.3 + 0.16 * on), on, lerp(0.24, 1, on)]; }],
    [T.grid, (o, t) => { const [x, y] = o.h, end = T.grid + 0.9 + 2.1 * hash(o.r * 3.3) ** 0.7 * (1.15 - (o.r - 20) / 62), q1 = o.r > 34 ? ss(end, end + 0.12, t) : 0, last = T.out + (T.alone - T.out) * (1 - (1 - hash(o.i * 1.7)) ** 1.6), fl = o.r > 34 && t > T.grid + 0.6 && t < end ? 0.55 + 0.45 * sin(t * 34 + o.r * 5) : 1, v = (1 - q1) * fl * (1 - ss(last - 0.12, last, t)); return [x, y, R0 * lerp(0.75, 1, v), v, lerp(0.1, 1, v) * (1 - ss(T.alone - 0.35, T.alone, t))]; }],
    [T.shine, (o, t) => field(o, t)],
    [T.write, (o, t) => { const p = BUB.at(o.k); return [p[0] + (p[0] - 520) * 0.02 * beat(t), p[1] + (p[1] - 930) * 0.03 * beat(t), BUB.p * 0.42, 1, 1]; }],
    [T.start, (o, t) => { const u = cl((t - T.start) / (T.hit - T.start)), a = hash(o.i) * TAU + t * (1.5 + 3 * u), R = lerp(470, 0, u ** 1.7) * (0.12 + 1.03 * sqrt(hash(o.i * 3.1))) * (1 + 0.1 * beat(t)); return [540 + cos(a) * R, 960 + sin(a) * R, lerp(5.5, 3, u), 1, 1 - ss(T.hit - 0.03, T.hit, t)]; }],
  ];
  const climbU = (t) => keys2(t, [[T.climb, 0], [B(50), 0.31], [B(50.8), 0.36], [T.win - 0.1, 0.62], [T.win + 0.35, 0.7], [B(55.4), 1]]), yearU = (t) => cl((t - B(57)) / (B(62) - B(57))) ** 1.7;
  const keys2 = (t, ks) => { for (let i = ks.length - 1; i >= 0; i--) if (t >= ks[i][0]) { if (!ks[i + 1]) return ks[i][1]; return lerp(ks[i][1], ks[i + 1][1], (t - ks[i][0]) / (ks[i + 1][0] - ks[i][0])); } return ks[0][1]; };
  // поле огней: каждая точка это чей-то экран
  const FP = 23, FCOL = 47, field = (o, t) => { const n = floor(hash(o.i * 0.917) * 4183), c = n % FCOL, r = floor(n / FCOL), x = c * FP + (r % 2) * FP / 2, y = r * FP * 0.95, d = hypot(x - 540, y - 960), li = ss(0, 0.16, t - T.shine - d / 1500), tw = 0.55 + 0.45 * sin(t * (2 + 3 * hash(o.i * 5)) + o.i), wv = exp(-(((d - (t - B(94)) * 1300) / 90) ** 2)); return [x, y + sin(t * 1.3 + x * 0.01) * 9, (3 + 5.5 * hash(o.i * 7.7) ** 2) * (1 + wv * 0.9), 1, li * lerp(0.5, 1, tw) * lerp(1, 0.2, ss(190, 60, abs(y - 300)) * ss(560, 420, abs(x - 520)))]; };
  T.land1 = T.drop1 + 0.42; T.land2 = T.drop2 + 0.42;

  function rest(o, t) {
    let k = 0; while (k + 1 < SC.length && t >= SC[k + 1][0] - 0.06) k++; const b = SC[k][1](o, t); if (!k) return b; const t0 = SC[k][0] - 0.06, dur = 0.5, u = (t - t0 - hash(o.i * 2.7) * 0.12) / dur; if (u >= 1) return b; const a = SC[k - 1][1](o, min(t, SC[k][0])), e = eio(u), arc = sin(cl(u) * PI) * 46 * (hash(o.i * 9) - 0.5) * 2, dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) + 1;
    return [lerp(a[0], b[0], e) - (dy / l) * arc, lerp(a[1], b[1], e) + (dx / l) * arc, lerp(a[2], b[2], e), lerp(a[3], b[3], e), lerp(a[4], b[4], e)];
  }
  function other(o, t) { // прожитые, сон, телефон
    let [x, y] = o.h, a = 1, r = R0; if (t < 1.4) { const d = hypot(x - 540, y - 1000), u = eo((t + 0.16 - d / 5200) / 0.62); x = lerp(540, x, u); y = lerp(1000, y, u); }
    if (o.r <= 20) { const u = t - T.gone - 0.12 - o.r * 0.02 - o.c * 0.002; if (u > 0) { a = lerp(1, 0.17, ss(0.06, 0.2, u)); r = R0 * lerp(1.7, 0.82, ss(0, 0.2, u)); } if (t > T.lost) { const f = ss(T.lost + 0.1, T.lost + 0.35, t) * (1 - ss(T.lost + 0.6, T.light, t)); a += f * 0.3 * hash(o.i + floor(t * 14)); } if (t > T.light) a *= lerp(1, 0.5, ss(T.light, T.light + 0.6, t)); if (t > DROP) { a = 0.13 * (1 - ss(T.five - 0.05, T.five + 0.25, t)) + 0.13 * ss(T.grid, T.grid + 0.4, t) * (1 - ss(T.alone - 0.4, T.alone, t)); } }
    else if (!o.swipe) { const s = T.fall + (79 - o.r) * 0.011 + hash(o.i) * 0.16, u = t - s; if (t > T.sleep) a = lerp(1, 0.5, ss(T.sleep, T.sleep + 0.2, t)); if (u > 0) { y += 2600 * u * u; x += (hash(o.i * 3) - 0.5) * 220 * u; } if (y > H + 40) a = 0; }
    else { const u = t - T.swipe; if (t > T.scroll) a = 1; const f1 = eo(u / 0.2) * 150, u2 = max(0, u - 0.26 - hash(o.c) * 0.07); if (u > 0) y -= f1 + 9000 * u2 * u2; if (y < -60) a = 0; }
    if (t >= T.shine - 0.02) { const f = field(o, t), k = 1 - ss(T.write - 0.06, T.write + 0.4, t); const u = eo((t - T.shine) / 0.7); return [lerp(540, f[0], u), lerp(960, f[1], u), f[2], 1, f[4] * lerp(0.26, 1, k) * (1 - ss(T.start, T.start + 0.7, t)) ]; }
    return [x, y, r, 0, a];
  }
  // главная точка
  function hero(t) {
    const pz = 0.5 + 0.5 * sin((t - T.light) * 9); if (t < DROP) { const o = rest(REST[0], t); const w = ss(w_('light', 'эту') - 0.05, w_('light', 'эту') + 0.25, t), s = ss(DROP - 0.5, DROP - 0.04, t); return [ME[0], ME[1], R0 * (1 + w * (0.25 + 0.2 * pz)) * lerp(1, 0.45, s), 0, max(t < 1.4 ? 0 : 1, 0), t < 1.4 ? 0 : w * 0.5]; }
    const S = [[DROP, () => [ME[0], ME[1], R0 * lerp(2.1, 3.4, beat(t))]], [T.five, () => [540, 1190, 16 + 9 * beat(t)]], [T.line, () => { const x = heroX(t), base = FLOOR - 34 - 95 * keys(t, [[T.line, 0], [B(34), 0.35], [B(39.4), 1], [B(40), 0.12]]); const jump = (a, l, up) => { if (t < a) return 0; if (t < l) return -260 * sin(PI * cl((t - a) / (l - a)) * 0.5) * (1 - ((t - a) / (l - a)) ** 2) * 1.6; const e = up - 0.05; if (t < e) return 26; const v = (t - e) / 0.85; return v < 1 ? -430 * sin(PI * v) : 0; }; return [x, base + (t < T.drop2 - 0.02 ? jump(T.drop1, T.land1, T.up1) : jump(T.drop2, T.land2, T.up2)), 27]; }], [T.climb, () => { const u = climbU(t); return [FX + FW * u, curve(u) - 22, 24 + 8 * beat(t)]; }], [T.year, () => { const n = min(364, floor(365 * yearU(t))); return [520 + ((n % 15) - 7) * 50, 520 + floor(n / 15) * 39, 22]; }], [T.man, () => [540, 905 - 14 * beat(t), 24 + 12 * beat(t)]], [T.grid, () => [ME[0], ME[1], R0 * lerp(1.5, 1.9, beat(t))]], [T.shine, () => [540, 960, 22 + 14 * beat(t)]], [T.write, () => [540, 960, 0]], [T.start, () => [540, 960, lerp(14, 60, ss(T.start, T.hit, t)) * (1 + 0.25 * beat(t))]]];
    let k = 0; while (k + 1 < S.length && t >= S[k + 1][0] - 0.06) k++; let b = S[k][1](); if (k) { const u = eio((t - S[k][0] + 0.06) / 0.45); if (u < 1) { const a = S[k - 1][1](); b = b.map((v, i) => lerp(a[i], v, u)); } }
    let a = 1; if (t > T.alone && t < T.shine) { const u = (t - T.alone) / (T.shine - T.alone); b[2] *= lerp(1, 0.42, u); a = lerp(1, 0.3, u) * (0.75 + 0.25 * sin(t * 23) * sin(t * 7.1)); } if (t > T.hit) { const u = t - T.hit; b[2] = 60 + 90 * eo(u / 0.35) - 144 * ss(0.42, 1.0, u); }
    return [b[0], b[1], b[2], 1, a, a];
  }

  const spr = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, s]) => r.addColorStop(o, s)); x.fillStyle = r; x.fillRect(0, 0, 256, 256); return c; };
  const GL = spr([[0, 'rgba(255,150,50,.9)'], [0.2, 'rgba(255,120,30,.42)'], [0.5, 'rgba(255,90,20,.12)'], [1, 'rgba(255,80,10,0)']]), GW = spr([[0, 'rgba(255,255,250,.7)'], [0.25, 'rgba(230,235,255,.22)'], [1, 'rgba(220,230,255,0)']]);

  // ---------- текст ----------
  const HOT = new Set(['начал', 'вставай', 'возвращайся', 'вернулся', 'тридцать', 'часов', 'точке', 'твоя', 'светим', 'начинаю', 'начни', 'сейчас']);
  const CH = []; for (const l of timing.lines) { const raw = l.text.split(' '); let cur = []; l.words.forEach((w, i) => { cur.push(w); if (/[.!?:]$/.test(raw[i]) || i === l.words.length - 1 || (/,$/.test(raw[i]) && l.words.length > 3)) { CH.push(cur); cur = []; } }); }
  function caption(t) {
    const st = (c, k) => (k ? c[0].s - 0.07 : -9); let i = -1; CH.forEach((c, k) => { if (t >= st(c, k)) i = k; }); if (i < 0) return; const c = CH[i], hold = i === CH.length - 1 ? 9 : 0.95; if (t > c.at(-1).e + hold) return; const al = 1 - ss(c.at(-1).e + hold - 0.15, c.at(-1).e + hold, t), all = i === 0;
    let size = 112; const meas = () => { g.font = `800 ${size}px ${F}`; const sp = size * 0.25, rows = []; let r = [], w = 0; c.forEach((k, n) => { const m = g.measureText(k.w).width, nx = k.w.length < 3 && c[n + 1] ? sp + g.measureText(c[n + 1].w).width : 0; if (r.length && w + sp + m + nx > 860) { rows.push([r, w]); r = []; w = 0; } w += (r.length ? sp : 0) + m; r.push([k, m]); }); rows.push([r, w]); return [rows, sp]; };
    let [rows, sp] = meas(); while (rows.length > 2 || rows.some((r) => r[1] > 900)) { size -= 6; [rows, sp] = meas(); } const lh = size * 1.1, y0 = 300 - (rows.length - 1) * lh / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
    rows.forEach(([r, w], j) => { let x = 540 - w / 2; for (const [k, m] of r) { const u = all ? 1 : cl((t - k.s + 0.07) / 0.13); if (u > 0) { g.save(); g.globalAlpha = al * min(1, u * 2); g.translate(x + m / 2, y0 + j * lh); const s = lerp(1.28, 1, eo(u)); g.scale(s, s); g.shadowColor = 'rgba(8,8,9,.95)'; g.shadowBlur = 34 * scale; g.fillStyle = t > DROP && HOT.has(k.w.toLowerCase()) ? '#ffa03c' : '#fff'; g.fillText(k.w, 0, 0); g.restore(); } x += m + sp; } });
  }
  function label(t, a, b, y, big, small) { const o = ss(a, a + 0.1, t) * (1 - ss(b - 0.1, b, t)); if (!o) return; const s = lerp(1.35, 1, eo((t - a) / 0.22)); g.save(); g.globalAlpha = o; g.translate(540, y); g.scale(s, s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#08080a'; g.shadowBlur = 40 * scale; g.fillStyle = '#fff'; g.font = `800 130px ${F}`; for (let i = 0; i < 3; i++) g.fillText(big, 0, small ? -26 : 0); if (small) { g.font = `700 46px ${F}`; for (let i = 0; i < 3; i++) g.fillText(small, 0, 62); } g.restore(); }

  const buf = new Map();
  function draw(t) {
    const kick = t > DROP && t < T.alone || t > T.shine ? beat(t) : t < DROP - 0.6 ? beat(t) * 1.3 : 0, rip = t < T.light && t > 0.3 ? ((t / BT) % 2) * 520 : -1, fl = max(pop(t, DROP), pop(t, T.shine) * 0.8, pop(t, T.hit) * 0.9);
    g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgb(${8 + fl * 120 | 0},${8 + fl * 55 | 0},${10 + fl * 8 | 0})`; g.fillRect(0, 0, W, H);
    const c = cam(t), c0 = cam(t - 1 / 100), sh = pop(t, DROP) * 16 + pop(t, T.land1) * 12 + pop(t, T.land2) * 9 + pop(t, T.shine) * 10 + pop(t, T.hit) * 12, qx = sin(t * 91) * sh, qy = cos(t * 77) * sh, zz = 1 + 0.012 * kick, P = (p, c) => [((p[0] - c.cx) * c.z * zz + 540) + qx, ((p[1] - c.cy) * c.z * zz + 960) + qy];
    // точки с настоящим смазом: каждая тянется от места, где была мгновение назад
    g.lineCap = 'round'; buf.clear(); const glow = []; const put = (o, fn) => {
      const p = fn(o, t); if (p[4] < 0.012) return; const [x, y] = P(p, c), r = p[2] * c.z * (rip < 0 ? 1 : 1 + 0.42 * exp(-(((hypot(p[0] - 540, p[1] - 1000) - rip) / 70) ** 2))); if (x < -80 || x > W + 80 || y < -260 || y > H + 260) return; let [x1, y1] = P(fn(o, t - 1 / 100), c0); const L_ = hypot(x - x1, y - y1); if (L_ > 260) { x1 = x + (x1 - x) * 260 / L_; y1 = y + (y1 - y) * 260 / L_; } const mv = min(L_, 260), a = p[4] * (mv > r * 2 ? max(0.35, sqrt(2 * r / mv)) : 1);
      const kk = (Math.round(p[3] * 8) * 100 + Math.round(a * 20)) * 100 + min(99, Math.round(r * 2)); let b = buf.get(kk); if (!b) buf.set(kk, (b = { l: Math.round(p[3] * 8) / 8, a: Math.round(a * 20) / 20, r: max(0.6, Math.round(r * 2) / 2), v: [] })); b.v.push(x1, y1, x, y); if (p[3] > 0.4 && p[4] > 0.5 && o.i % 3 === 0) glow.push(x, y, r, p[4] * p[3]); };
    if (t < T.five + 0.4 || t > T.grid - 0.1) { for (const o of LIVED) put(o, other); } if (t < T.lost || t >= T.shine - 0.02) for (const o of GONE) put(o, other); for (const o of REST) if (o.i !== REST[0].i || t > DROP || t < 1.4) put(o, rest);
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < glow.length; i += 4) { g.globalAlpha = glow[i + 3] * 0.2 * (0.8 + 0.6 * kick); const R = glow[i + 2] * 6 + 8; g.drawImage(GL, glow[i] - R, glow[i + 1] - R, 2 * R, 2 * R); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const b of buf.values()) { const m = WHITE.map((v, i) => lerp(v, HOTC[i], b.l) | 0); g.strokeStyle = `rgba(${m},${b.a})`; g.lineWidth = b.r * 2; g.beginPath(); for (let i = 0; i < b.v.length; i += 4) { g.moveTo(b.v[i], b.v[i + 1]); g.lineTo(b.v[i + 2] + 0.01, b.v[i + 3]); } g.stroke(); }
    // ударные кольца
    for (const [a, X, Y, k] of [[DROP, 540, 960, 1], [T.shine, 540, 960, 1], [T.hit, 540, 960, 1.2]]) { const u = t - a; if (u > 0 && u < 0.9) { g.strokeStyle = `rgba(255,190,110,${(1 - u / 0.9) ** 2 * 0.9})`; g.lineWidth = 26 * (1 - u / 0.9) + 1; g.beginPath(); g.arc(X, Y, 1500 * eo(u / 0.9) * k + 10, 0, TAU); g.stroke(); } }
    const h = hero(t), hr = h[2] * c.z; if (h[4] > 0 && hr > 0.5) { const [x, y] = P(h, c); if (h[5] > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = h[5]; const R = hr * (h[3] ? 7 + 2 * kick : 4) + 20; g.drawImage(h[3] ? GL : GW, x - R, y - R, 2 * R, 2 * R); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = h[4]; g.fillStyle = h[3] ? '#ffb04a' : '#fff'; g.beginPath(); g.arc(x, y, hr, 0, TAU); g.fill(); if (h[3]) { g.fillStyle = 'rgba(255,244,214,.9)'; g.beginPath(); g.arc(x, y, hr * 0.62, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (c.z > 1.05) { const v = g.createLinearGradient(0, 0, 0, 520); v.addColorStop(0, 'rgba(8,8,10,.95)'); v.addColorStop(0.72, 'rgba(8,8,10,.8)'); v.addColorStop(1, 'rgba(8,8,10,0)'); g.globalAlpha = cl((c.z - 1.05) * 2) ; g.fillStyle = v; g.fillRect(0, 0, W, 520); g.globalAlpha = 1; }
    label(t, T.gone + 0.25, T.sleep, Y0 + 9.5 * PITCH, '20 лет', 'если тебе двадцать'); label(t, T.sleep + 0.12, T.fall + 0.75, Y0 + 69.5 * PITCH - 30, '20 лет', 'сон'); label(t, T.scroll + 0.1, T.swipe + 0.95, Y0 + 54.5 * PITCH + 20, '10 лет', 'телефон, 4 часа в день');
    if (t > T.year + 0.3 && t < T.man) { const o = ss(T.year + 0.3, T.year + 0.5, t) * (1 - ss(T.man - 0.15, T.man, t)), hrs = 30 * yearU(t); g.save(); g.globalAlpha = o; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#08080a'; g.shadowBlur = 50 * scale; g.fillStyle = '#fff'; g.font = `800 210px ${F}`; for (let i = 0; i < 4; i++) g.fillText(Math.round(hrs), 520, 930); g.font = `700 60px ${F}`; for (let i = 0; i < 4; i++) g.fillText(((n) => (n % 10 === 1 && n !== 11 ? 'час' : n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'часа' : 'часов'))(Math.round(hrs)), 520, 1070); g.restore(); }
    if (t > T.write + 0.25 && t < T.start + 0.1) { const s = 'начинаю', a = w_('write', 'начинаю') - 0.15, n = cl(floor((t - a) / 0.075), 0, s.length), o = ss(T.write + 0.25, T.write + 0.4, t) * (1 - ss(T.start - 0.05, T.start + 0.1, t)); g.save(); g.globalAlpha = o; g.font = `800 126px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const w = g.measureText(s).width, x = 520 - w / 2; g.fillText(s.slice(0, n), x, 930); if ((t * 2.2) % 1 < 0.6 || n < s.length) { g.fillStyle = '#ffa03c'; g.fillRect(x + g.measureText(s.slice(0, n)).width + 8, 868, 7, 118); } g.restore(); }
    caption(t);
  }
  window.META = { duration: D, fps: FPS, frames: Math.round(D * FPS), T, beat: BT };
  window.renderFrame = async (f) => { draw(f / FPS); const b = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.96)); await fetch(`/frame/${f}`, { method: 'POST', body: b }); };
  window.READY = true;
})().catch((e) => { window.FAIL = String(e?.stack || e); console.error(e); });
