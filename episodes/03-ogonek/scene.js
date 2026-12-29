// «Огонёк»: ночная тропа в гору, путник с фонарём, к нему сходятся другие, на вершине рассвет.
// Мир плоский: x вдоль тропы, высота h(x). Всё считается от времени t, поэтому кадры можно рендерить в любом порядке.
const W = 1080, H = 1920, q = new URLSearchParams(location.search), scale = +(q.get('scale') || 1), FPS = +(q.get('fps') || 60);
const out = document.getElementById('out'), g = out.getContext('2d'); out.width = W * scale; out.height = H * scale;
const { sin, cos, PI, max, min, abs, floor, exp, hypot, acos, atan2 } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const vn = (x) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
const fbm = (x, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x); x = x * 2.03 + 17.3; a *= 0.5; } return s; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = (c, a = 1) => `rgba(${c.map((v) => v | 0).join(',')},${a})`;
const keys = (t, ks) => { for (let i = ks.length - 1; i >= 0; i--) if (t >= ks[i][0]) { if (!ks[i + 1]) return ks[i][1]; return lerp(ks[i][1], ks[i + 1][1], ss(ks[i][0], ks[i + 1][0], t)); } return ks[0][1]; };
const WARM = hex('#ffb347');

(async () => {
  await Promise.all([700, 800].flatMap((w) => ['Привет', 'Hello 0123'].map((s) => document.fonts.load(`${w} 40px Montserrat`, s))));
  const timing = await (await fetch('build/timing.json')).json(), D = timing.duration;
  const L = (id) => timing.lines.find((l) => l.id === id), W_ = (id, w) => { const k = L(id).words.find((x) => x.w === w); if (!k) throw new Error(`нет слова ${w} в ${id}`); return k.s; };
  const T = { sit: W_('rest', 'отдохни') - 0.75, up: L('back').start - 0.1, lost: L('back').start + 0.3, ret: W_('back', 'вернись') - 0.2, look: W_('look', 'оглянись') - 0.15, crowd: L('crowd').start, go: L('together').start - 0.1, five: W_('together', 'Прямо'), top: L('write').start + 0.2, write: L('write').start, done: W_('done', 'готово'), end: D };

  // ---------- движение путников ----------
  const DT = 1 / 240, NT = floor((D + 1) / DT), V = 128, heroX = new Float32Array(NT);
  { let x = 0, v = V; for (let i = 0; i < NT; i++) { const t = i * DT; let w = V; if (t > T.sit - 0.5 && t < T.up + 0.75) w = 0; if (t > T.look - 0.35 && t < T.go + 0.25) w = 0; if (t > T.top) w = 0; v += (w - v) * DT * 5; x += v * DT; heroX[i] = x; } }
  const S = heroX[NT - 1], at = (a, t) => { const f = clamp(t / DT, 0, NT - 2), i = floor(f); return lerp(a[i], a[i + 1], f - i); };
  const PEOPLE = [ // off: место в группе (меньше нуля значит впереди), size, цвет плаща, убор
    { off: 150, far: 640, size: 0.94, c: '#3f7f86', hat: 'cap' }, { off: -150, far: 830, size: 1.03, c: '#7a5a9c', hat: 'hood' }, { off: -285, far: 1010, size: 0.7, c: '#d9a13b', hat: 'pom' },
    { off: 285, far: 1230, size: 1.0, c: '#5c8a4e', hat: 'straw' }, { off: 400, far: 1400, size: 0.66, c: '#c2587a', hat: 'pom' }, { off: 520, far: 1640, size: 0.98, c: '#4a69a8', hat: 'hood' }, { off: 645, far: 1850, size: 1.04, c: '#8a5a3c', hat: 'cap' }, { off: 770, far: 2080, size: 0.92, c: '#6f6aa8', hat: 'straw' }];
  PEOPLE.forEach((p, k) => { p.x = new Float32Array(NT); let x = -p.far, v = V; for (let i = 0; i < NT; i++) { const t = i * DT, goal = heroX[i] - (t < T.look ? p.far : p.off), vm = t < T.look ? 160 : 205 + k * 14; v += (clamp((goal - x) * 1.5, 0, vm) - v) * DT * 4; x += v * DT; p.x[i] = x; } p.ph = hash(k + 5) * 150; });
  const HERO = { x: heroX, size: 1.06, c: '#b5472f', hat: 'hood', ph: 0, hero: 1 };

  // ---------- рельеф ----------
  const X0 = -5200, X1 = S + 4200, GS = 4, GN = floor((X1 - X0) / GS), gh = new Float32Array(GN);
  { let y = 0; for (let i = 0; i < GN; i++) { const x = X0 + i * GS; y += GS * (0.25 * (1 - ss(S - 620, S - 60, x)) - 0.42 * ss(S + 330, S + 900, x)); gh[i] = y + (fbm(x / 420, 3) - 0.45) * 95 * (1 - 0.8 * ss(S - 700, S - 200, x) * (1 - ss(S + 500, S + 900, x))) + (fbm(x / 60 + 9, 2) - 0.4) * 7; } }
  const h = (x) => { const f = clamp((x - X0) / GS, 0, GN - 2), i = floor(f); return lerp(gh[i], gh[i + 1], f - i); }, hs = (x) => { let s = 0; for (let k = -4; k <= 4; k++) s += h(x + k * 70); return s / 9; };
  const pines = []; for (let x = X0 + 200, i = 0; x < X1 - 200; i++) { x += 150 + hash(i * 3.1) * 430; if (x > S - 760 && x < S + 760) continue; pines.push({ x, s: 250 + hash(i * 7.7) * 330, k: i, d: hash(i * 1.9) }); }

  // ---------- камера ----------
  const cam = (t) => {
    const z = keys(t, [[0, 1.5], [L('less').end + 0.3, 1.24], [T.sit - 0.6, 1.16], [T.sit + 1.2, 1.36], [T.up, 1.36], [T.look, 1.18], [T.look + 2.1, 0.44], [T.go, 0.46], [T.go + 2.4, 0.66], [T.write, 0.72], [T.end, 0.62]]);
    const ax = keys(t, [[0, 500], [T.look, 500], [T.look + 2.1, 770], [T.go, 770], [T.go + 2.6, 590], [T.top + 1, 620]]), ay = keys(t, [[0, 1450], [T.look, 1430], [T.look + 2.1, 1170], [T.go, 1180], [T.go + 2.4, 1370], [T.top + 1, 1420]]);
    const x = at(heroX, t); return { z, ax, ay, x, y: hs(x) };
  };

  // ---------- спрайты ----------
  const spr = (w, hh, f) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d')); return c; };
  const glow = (stops) => spr(512, 512, (c) => { const r = c.createRadialGradient(256, 256, 0, 256, 256, 256); stops.forEach(([o, col]) => r.addColorStop(o, col)); c.fillStyle = r; c.fillRect(0, 0, 512, 512); });
  const G_LAMP = glow([[0, 'rgba(255,214,140,.85)'], [0.08, 'rgba(255,186,96,.5)'], [0.25, 'rgba(255,150,64,.2)'], [0.55, 'rgba(230,110,50,.06)'], [1, 'rgba(200,80,40,0)']]);
  const G_CORE = glow([[0, 'rgba(255,250,225,1)'], [0.25, 'rgba(255,225,150,.75)'], [0.6, 'rgba(255,180,80,.18)'], [1, 'rgba(255,160,60,0)']]);
  const G_SUN = glow([[0, 'rgba(255,246,214,1)'], [0.12, 'rgba(255,226,160,.72)'], [0.34, 'rgba(255,182,110,.3)'], [0.68, 'rgba(255,140,100,.08)'], [1, 'rgba(255,120,90,0)']]);
  const grain = [0, 1, 2, 3].map((k) => spr(540, 960, (c) => { const d = c.createImageData(540, 960); for (let i = 0; i < 540 * 960; i++) { const v = hash(i * 0.731 + k * 91.7) > 0.5 ? 255 : 0; d.data.set([v, v, v, hash(i * 1.37 + k * 13) * 10], i * 4); } c.putImageData(d, 0, 0); }));
  const blit = (s, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

  // ---------- цвета суток: ночь, предрассветье, рассвет ----------
  const SKY = [['#050918', '#0d1838', '#24376a'], ['#151b48', '#4a4182', '#cf7f7c'], ['#27508f', '#c98a8e', '#ffd693']].map((r) => r.map(hex));
  const day = (t) => keys(t, [[0, 0], [T.look, 0.05], [T.go, 0.32], [T.write, 1.15], [T.end - 1, 2]]);
  const pal = (d) => { const i = min(1, floor(d)), k = d - i; return SKY[i].map((c, j) => mix(c, SKY[i + 1][j], k)); };

  function sky(t, d, P, c) {
    const hy = 1330; let l = g.createLinearGradient(0, 0, 0, hy); l.addColorStop(0, css(P[0])); l.addColorStop(0.55, css(P[1])); l.addColorStop(1, css(P[2])); g.fillStyle = l; g.fillRect(0, 0, W, H);
    const st = clamp(1.25 - d); if (st > 0) for (let i = 0; i < 260; i++) { const x = hash(i * 2.3) * W, y = hash(i * 5.9) ** 1.3 * 1150, r = 0.7 + hash(i * 9.1) ** 6 * 2.6, a = st * (0.35 + 0.65 * hash(i * 3.7)) * (0.72 + 0.28 * sin(t * (1 + hash(i) * 2.4) + i)); g.fillStyle = `rgba(226,234,255,${a * (1 - y / 1500)})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    if (st > 0) { const mx = 830, my = 236 + t * 0.8; g.globalCompositeOperation = 'lighter'; blit(G_MOON, mx, my, 250, st * 0.6); g.globalCompositeOperation = 'source-over'; g.save(); g.globalAlpha = min(1, st); g.beginPath(); g.arc(mx, my, 50, 0, TAU); g.fillStyle = '#f3efdc'; g.fill(); g.clip(); g.fillStyle = 'rgba(160,165,190,.28)'; [[-16, -12, 13], [14, 8, 17], [-8, 20, 8], [20, -20, 7]].forEach(([a, b, r]) => { g.beginPath(); g.arc(mx + a, my + b, r, 0, TAU); g.fill(); }); g.restore(); }
    const up = ss(T.write - 0.6, T.end - 0.8, t); // солнце
    if (d > 1) { const sx = 540, sy = lerp(1300, 850, up); g.globalCompositeOperation = 'lighter'; blit(G_SUN, sx, sy, 900, ss(1, 1.6, d) * 0.85); g.save(); g.translate(sx, sy); g.rotate(t * 0.03); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + hash(i) * 0.3, w = 0.045 + 0.05 * hash(i * 4), k = (0.55 + 0.45 * sin(t * 0.8 + i * 2)) * ss(1.3, 2, d) * 0.13; const r = g.createRadialGradient(0, 0, 100, 0, 0, 1000); r.addColorStop(0, `rgba(255,220,150,${k})`); r.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1000, a - w, a + w); g.fill(); } g.restore(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(sx, sy, 128, 0, TAU); g.fill(); }
    for (let i = 0; i < 7; i++) { const y = 560 + i * 88 + hash(i) * 40, x = ((hash(i * 8) * 1700 + t * (5 + i * 2)) % 1700) - 300, w = 260 + hash(i * 3) * 320; const cc = mix(P[2], [255, 255, 255], 0.15); g.save(); g.translate(x, y); g.scale(1, 0.055 + 0.03 * hash(i * 6)); const r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0, css(cc, 0.12 + 0.3 * clamp(d - 0.5))); r.addColorStop(1, css(cc, 0)); g.fillStyle = r; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
  }
  const G_MOON = glow([[0, 'rgba(190,205,255,.75)'], [0.3, 'rgba(140,165,240,.25)'], [1, 'rgba(110,140,230,0)']]);

  const RIDGE = [{ p: 0.04, y: 1120, a: 330, f: 430, k: 0.24 }, { p: 0.08, y: 1200, a: 300, f: 330, k: 0.42 }, { p: 0.15, y: 1300, a: 270, f: 260, k: 0.6 }, { p: 0.26, y: 1420, a: 240, f: 230, k: 0.76 }];
  function ridges(t, d, P, c) {
    const near = mix(hex('#070c1e'), hex('#3a3560'), clamp(d / 2)), zc = keys(c.z, [[0.44, 0], [1.5, 1]]), lit = ss(T.look + 0.6, T.crowd + 1.8, t) * (1 - ss(1.3, 1.9, d));
    RIDGE.forEach((r, n) => {
      const z = lerp(1, 0.8 + 0.35 * zc, r.p * 2.5), off = c.x * r.p + n * 900, yy = r.y + (1 - z) * -120, Y = (x) => { const u = ((x - W / 2) / z + off) / r.f, m = 1 - abs(2 * vn(u) - 1), s = 1 - abs(2 * vn(u * 2.1 + 40) - 1); return yy - z * r.a * (0.55 * m + 0.25 * s + 0.12 * fbm(u * 5, 3) + 0.05 * fbm(u * 19, 2)); };
      const col = mix(P[2], near, r.k), ys = []; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) { const y = Y(x); ys.push(y); g.lineTo(x, y); } g.lineTo(W, H); g.closePath();
      const l = g.createLinearGradient(0, yy - r.a * 0.8, 0, yy + 160); l.addColorStop(0, css(col)); l.addColorStop(1, css(mix(col, P[2], 0.42))); g.fillStyle = l; g.fill();
      if (n > 0 && lit > 0) { g.globalCompositeOperation = 'lighter'; const N = 9; for (let i = 0; i < N; i++) { const a = ss(i / N * 0.75, i / N * 0.75 + 0.25, lit) * (0.65 + 0.35 * sin(t * 3 + i * 2 + n)), wx = hash(i * 3.3 + n * 7) * 1300 - 60 + t * 5 * z, x = ((wx % 1240) + 1240) % 1240 - 80; const y = Y(x) + 16 + 90 * hash(i * 6.1 + n); blit(G_CORE, x, y, 13 + n * 5, a * 0.95); blit(G_LAMP, x, y, 60 + n * 22, a * 0.42); } g.globalCompositeOperation = 'source-over'; }
    });
    const m = g.createLinearGradient(0, 1110, 0, 1610); m.addColorStop(0, css(P[2], 0)); m.addColorStop(0.6, css(mix(P[2], P[1], 0.3), 0.36)); m.addColorStop(1, css(P[2], 0)); g.fillStyle = m; g.fillRect(0, 1110, W, 500);
  }

  // ---------- человек ----------
  const limb = (x0, y0, x1, y1, a, b, bend) => { const dx = x1 - x0, dy = y1 - y0, L0 = min(hypot(dx, dy), a + b - 1.5), A = atan2(dy, dx), B = acos(clamp((a * a + L0 * L0 - b * b) / (2 * a * L0), -1, 1)); return [x0 + a * cos(A + bend * B), y0 + a * sin(A + bend * B)]; };
  function pose(p, t) {
    const x = at(p.x, t), v = (at(p.x, t + 0.02) - at(p.x, t - 0.02)) / 0.04, sit = p.hero ? ss(T.sit, T.sit + 0.85, t) * (1 - ss(T.up, T.up + 0.8, t)) : 0;
    const turn = p.hero ? lerp(1, -1, ss(T.look, T.look + 0.32, t) - ss(T.go, T.go + 0.32, t)) : 1; const raise = p.hero ? ss(T.look + 0.25, T.look + 0.9, t) * (1 - ss(T.go, T.go + 0.6, t)) + 0 : 0;
    const cheer = ss(T.done - 0.1 + p.ph * 0.0022, T.done + 0.35 + p.ph * 0.0022, t);
    const m = clamp(v / 90), s = p.size, face = abs(turn) < 0.2 ? 0.2 * (turn < 0 ? -1 : 1) : turn, cyc = (x + p.ph) / (152 * s);
    const lift = max(raise, cheer), flick = 0.9 + 0.1 * vn(t * 9 + p.ph), sway = sin(t * 3.1 + p.ph) * 0.05 + sin(cyc * TAU * 2) * 0.09 * m, bob = m * 4 * abs(sin(cyc * TAU)), slope = (dx) => (h(x + dx * s * face) - h(x)) / s, hip = lerp(103 + 8 * (1 - m), 15 + slope(-30), sit) - bob * 0.6 - 2, hx = lerp(0, -30, sit), lean = lerp(5 * m, 2, sit);
    const sh = [hx + lean + 1, -hip - 72], hand = [lerp(lerp(48, 62, lift), 72, sit), lerp(lerp(-hip - 26 + 2 * sin(cyc * TAU * 2) * m, -hip - 122, lift), -62 - slope(72), sit)], pend = [hand[0] + sin(sway) * 26, hand[1] + 26 * cos(sway)];
    return { p, t, x, m, sit, face, cyc, s, hip, hx, lean, sh, hand, lamp: [pend[0], pend[1] + 14], sway, flick, lampW: [x + pend[0] * s * face, h(x) - (pend[1] + 14) * s] };
  }
  function person(o, d, P) {
    const { p, t, s, cyc, m, sit, hip, hx, lean, sh, hand, face } = o, gy = h(o.x); g.save(); g.scale(s * face, s); g.lineCap = g.lineJoin = 'round';
    const amb = mix(mix(hex('#0c1230'), P[1], 0.22), hex('#241b38'), clamp(d - 1)), c = hex(p.c), litc = mix(amb, mix(c, WARM, 0.18), 0.92), dk = mix(amb, c, 0.2), md = mix(amb, c, 0.5), rim = mix(c, [255, 226, 170], 0.6);
    const foot = (u) => { u -= floor(u); let fx, fy = 0; if (u < 0.5) fx = lerp(38, -38, u * 2); else { const k = (u - 0.5) * 2; fx = lerp(-38, 38, k * k * (3 - 2 * k)); fy = -20 * sin(k * PI); } return [fx, fy]; };
    const legs = [0, 0.5].map((o2, i) => { let [fx, fy] = foot(cyc + o2); fx = lerp(i ? -9 : 10, fx, m); fy *= m; fx = lerp(fx, i ? 44 : 60, sit); fy -= (h(o.x + fx * s * face) - gy) / s; return [fx, fy]; });
    const leg = ([fx, fy], col, dx) => { const a = [hx + dx, -hip], k = limb(a[0], a[1], fx - 3, fy - 9, 52, 50, -1); g.strokeStyle = col; g.lineWidth = 15; g.beginPath(); g.moveTo(...a); g.lineTo(...k); g.lineTo(fx - 3, fy - 9); g.stroke(); g.fillStyle = col; g.beginPath(); g.ellipse(fx + 4, fy - 6, 14, 7, 0, 0, TAU); g.fill(); };
    leg(legs[1], css(mix(amb, [10, 10, 20], 0.35)), -4);
    // дальняя рука, рюкзак
    if (p.hat === 'cap' || p.hero) { g.fillStyle = css(mix(amb, hex('#6b4a33'), 0.35)); g.beginPath(); g.roundRect(hx + lean - 48, -hip - 70, 34, 58, 13); g.fill(); }
    leg(legs[0], css(mix(amb, hex('#3b2f3a'), 0.55)), 4);
    // плащ
    const wv = (k) => sin(t * 3.4 + k + p.ph) * 4 * (1 - sit) + sin(cyc * TAU * 2 + k) * 5 * m, hem = lerp(54, 16, sit), gr = g.createLinearGradient(hx - 40, 0, hx + 46, -30); gr.addColorStop(0, css(dk)); gr.addColorStop(0.5, css(md)); gr.addColorStop(1, css(litc));
    g.fillStyle = gr; g.beginPath(); g.moveTo(sh[0] - 9, sh[1] - 13); g.bezierCurveTo(hx - 30 + lean, -hip - 62, hx - 34, -hip - 10, hx - 40 - wv(0) - 10 * m, -hip + hem); g.quadraticCurveTo(hx - 10, -hip + hem + 9 + wv(1), hx + 27 + wv(2) * 0.5 + sit * 12, -hip + hem - 2); g.bezierCurveTo(hx + 28, -hip - 14, hx + 25 + lean, -hip - 56, sh[0] + 11, sh[1] - 13); g.closePath(); g.fill();
    g.strokeStyle = css(rim, 0.62); g.lineWidth = 2.6; g.beginPath(); g.moveTo(hx + 27 + wv(2) * 0.5 + sit * 12, -hip + hem - 2); g.bezierCurveTo(hx + 28, -hip - 14, hx + 25 + lean, -hip - 56, sh[0] + 11, sh[1] - 13); g.stroke();
    // голова
    const nod = lerp(0, 0.16, sit) - 0.1 * ss(T.write, T.write + 1, t); g.save(); g.translate(sh[0] + 2, sh[1] - 13); g.rotate(nod); const hg = g.createLinearGradient(-20, 0, 24, 0), skin = hex('#e8b48c'); hg.addColorStop(0, css(mix(amb, skin, 0.25))); hg.addColorStop(1, css(mix(skin, WARM, 0.25)));
    g.fillStyle = hg; g.beginPath(); g.arc(3, -21, 20, 0, TAU); g.fill(); g.beginPath(); g.arc(23, -19, 3.6, 0, TAU); g.fill();
    g.fillStyle = '#1a1420'; const bl = (t * 0.37 + hash(p.ph)) % 1 > 0.965 ? 0.15 : lerp(1, 0.25, sit); g.beginPath(); g.ellipse(14, -23, 2.5, 3.6 * bl, 0, 0, TAU); g.fill();
    const hc = g.createLinearGradient(-24, 0, 22, 0); hc.addColorStop(0, css(dk)); hc.addColorStop(1, css(mix(litc, rim, 0.12))); g.fillStyle = hc;
    if (p.hat === 'hood') { g.beginPath(); g.moveTo(9, -45); g.bezierCurveTo(-16, -52, -34, -28, -24, 4); g.quadraticCurveTo(-8, 10, 6, 2); g.bezierCurveTo(-4, -10, -2, -32, 13, -38); g.closePath(); g.fill(); }
    else if (p.hat === 'straw') { g.fillStyle = css(mix(amb, hex('#e0b868'), 0.72)); g.beginPath(); g.moveTo(-36, -27); g.quadraticCurveTo(-4, -44, 3, -58); g.quadraticCurveTo(14, -44, 41, -29); g.quadraticCurveTo(2, -20, -36, -27); g.fill(); }
    else { g.beginPath(); g.arc(1, -26, 21.5, PI * 0.98, TAU * 0.995); g.quadraticCurveTo(2, -20, -20, -24); g.fill(); g.lineWidth = 7; g.strokeStyle = css(mix(litc, [255, 240, 220], 0.25)); g.beginPath(); g.moveTo(-19, -26); g.lineTo(21, -29); g.stroke(); if (p.hat === 'pom') { g.fillStyle = css(mix(amb, [255, 236, 205], 0.75)); g.beginPath(); g.arc(-2, -51, 8, 0, TAU); g.fill(); } }
    g.restore();
    // шарф на ветру
    g.strokeStyle = css(mix(amb, p.hero ? hex('#ffcf6b') : mix(c, [255, 255, 255], 0.45), 0.72)); g.lineWidth = 10; g.beginPath(); g.moveTo(sh[0] + 9, sh[1] - 12); g.lineTo(sh[0] - 10, sh[1] - 11); const sl = 1 - 0.5 * sit; for (let i = 1; i <= 7; i++) g.lineTo(sh[0] - 10 - i * 7.5 * sl, sh[1] - 11 + i * lerp(4.4, 1.6, m) + sin(t * 6 - i * 0.75 + p.ph) * i * 1.15); g.stroke();
    // рука с фонарём
    const el = limb(sh[0] + 4, sh[1] + 6, hand[0], hand[1], 36, 36, 1); g.strokeStyle = css(litc); g.lineWidth = 13; g.beginPath(); g.moveTo(sh[0] + 4, sh[1] + 6); g.lineTo(...el); g.lineTo(...hand); g.stroke(); g.fillStyle = css(mix(skin, WARM, 0.3)); g.beginPath(); g.arc(hand[0], hand[1], 6.5, 0, TAU); g.fill();
    g.save(); g.translate(...hand); g.rotate(-o.sway); g.strokeStyle = '#2b2026'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 20); g.moveTo(-9, 27); g.quadraticCurveTo(0, 11, 9, 27); g.stroke(); g.fillStyle = '#2b2026'; g.beginPath(); g.roundRect(-12, 25, 24, 6, 3); g.roundRect(-12, 54, 24, 6, 3); g.fill(); g.fillStyle = '#ffd98a'; g.beginPath(); g.roundRect(-10, 31, 20, 23, 4); g.fill(); g.fillStyle = '#fffbe8'; g.beginPath(); g.ellipse(0, 44, 4.5, 8 * o.flick, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(43,32,38,.8)'; g.lineWidth = 2; g.strokeRect(-10, 31, 20, 23); g.restore();
    g.restore();
  }

  function pine(x, y, s, col, k, t) { g.save(); g.translate(x, y); g.rotate(sin(t * 0.7 + k) * 0.008); g.fillStyle = col; g.fillRect(-s * 0.022, -s * 0.16, s * 0.044, s * 0.2); g.beginPath(); g.moveTo(0, -s); const n = 7; const side = (sg) => { const pts = []; for (let i = 1; i <= n; i++) { const w = s * (0.05 + 0.19 * i / n) * (0.85 + 0.3 * hash(k * 5 + i + sg)); pts.push([sg * w, -s + s * 0.88 * i / n + s * 0.02], [sg * w * 0.45, -s + s * 0.88 * i / n - s * 0.012]); } return pts; }; side(1).forEach((p) => g.lineTo(...p)); side(-1).reverse().forEach((p) => g.lineTo(...p)); g.closePath(); g.fill(); g.restore(); }

  function ground(t, d, P, c, poses) {
    const sx = (x) => (x - c.x) * c.z + c.ax, sy = (y) => c.ay - (y - c.y) * c.z, xl = c.x - c.ax / c.z - 20, xr = c.x + (W - c.ax) / c.z + 20;
    const base = mix(hex('#070b1a'), hex('#2a2038'), clamp(d / 2)), top = mix(mix(base, P[1], 0.2), hex('#7a5560'), clamp(d - 1) * 0.35);
    for (const q of pines) if (q.x > xl - 300 && q.x < xr + 300) pine(sx(q.x), sy(h(q.x) - 14), q.s * c.z * 1.25, css(mix(mix(base, P[2], 0.1 + 0.16 * q.d), P[1], 0.12)), q.k, t);
    const path = () => { g.beginPath(); g.moveTo(-10, H + 10); for (let X = -10; X <= W + 10; X += 5) g.lineTo(X, sy(h(c.x + (X - c.ax) / c.z))); g.lineTo(W + 10, H + 10); g.closePath(); };
    path(); const l = g.createLinearGradient(0, c.ay - 120, 0, H); l.addColorStop(0, css(top)); l.addColorStop(0.4, css(base)); l.addColorStop(1, css(mix(base, [2, 3, 10], 0.6))); g.fillStyle = l; g.fill();
    // свет фонарей на земле: каждый видит только свой шаг
    const ls = poses.map((o) => [...o.lampW, o.flick * (1 - 0.45 * o.sit), o.s]); g.save(); path(); g.clip(); g.globalCompositeOperation = 'lighter';
    for (const [x, y, f, s] of ls) { const X = sx(x), Y = sy(h(x)) + 6 * c.z, R = 330 * c.z * s; if (X < -R || X > W + R) continue; g.save(); g.translate(X, Y); g.scale(1, 0.46); blit(G_LAMP, 0, 0, R, 0.95 * f * (1 - 0.6 * clamp(d - 1))); g.restore(); }
    g.globalCompositeOperation = 'source-over';
    // ряды травы вниз по склону
    g.lineCap = 'round'; const buckets = new Map(), step = c.z > 0.8 ? 7 : 12, wind = (x) => sin(x * 0.012 - t * 1.7) * 0.5 + sin(x * 0.041 - t * 3.1) * 0.25;
    for (let r = 0; r < 9; r++) { const dy = r * r * 9 + r * 14; for (let i = floor(xl / step); i * step < xr; i++) { const n = i * 1.31 + r * 77.7, x = i * step + hash(n) * step, yb = h(x) - dy - hash(n + 3) * 16; if (hash(n * 0.37 + floor(x / 160) * 3.3) < 0.42) continue; const X = sx(x), Y = sy(yb); if (Y > H + 20) continue; let b = 0; for (const [lx, ly, f] of ls) { const D2 = ((x - lx) / 215) ** 2 + ((yb - ly + 60) / 150) ** 2; if (D2 < 5) b += exp(-D2 * 1.5) * f; } const k = min(9, floor(b * 9)), hh = (9 + 17 * hash(n + 8)) * c.z * (1 + r * 0.1); (buckets.get(k) || buckets.set(k, []).get(k)).push(X, Y, X + wind(x) * hh * 0.7 + (hash(n + 5) - 0.5) * hh * 0.7, Y - hh); } }
    g.restore(); g.lineWidth = max(1.1, 2.5 * c.z); for (const [k, a] of [...buckets].sort((a, b) => a[0] - b[0])) { g.strokeStyle = css(mix(mix(mix(base, P[1], 0.13), hex('#8a6a70'), clamp(d - 1) * 0.3), hex('#e3a852'), k / 11)); g.beginPath(); for (let i = 0; i < a.length; i += 4) { g.moveTo(a[i], a[i + 1]); g.lineTo(a[i + 2], a[i + 3]); } g.stroke(); }
    return { sx, sy };
  }

  // ---------- подписи ----------
  const HOT = new Set(['меньше', 'шаг', 'идти', 'отдохни', 'вернись', 'оглянись', 'вместе', 'пять', 'минут', 'готово', 'одиночку']);
  const CH = []; for (const l of timing.lines) { const raw = l.text.split(' '); let cur = []; l.words.forEach((w, i) => { cur.push(w); if (/[.!?]$/.test(raw[i]) || i === l.words.length - 1 || (/[,:]$/.test(raw[i]) && cur.length > 1)) { CH.push(cur); cur = []; } }); }
  function caption(t) {
    const i = CH.findIndex((c, k) => { const a = k ? c[0].s - 0.22 : -1, nx = CH[k + 1]; return t >= a && t < min(nx ? nx[0].s - 0.22 : 1e9, c.at(-1).e + (k === CH.length - 1 ? 0.45 : 0.75)); }); if (i < 0) return;
    const c = CH[i], a0 = i ? c[0].s - 0.22 : -1, nx = CH[i + 1], z = min(nx ? nx[0].s - 0.22 : D + 9, c.at(-1).e + (nx ? 0.75 : 0.45)), al = ss(a0, a0 + 0.2, t) * (1 - ss(z - 0.14, z, t)); let s = 88; const rows = [];
    g.font = `800 ${s}px Montserrat`; let r = [], w = 0; const sp = s * 0.27; for (const [n, k] of c.entries()) { const m = g.measureText(k.w).width, tail = k.w.length < 3 ? c.slice(n + 1, n + (c[n + 1]?.w.length < 3 ? 3 : 2)).reduce((a, q) => a + sp + g.measureText(q.w).width, 0) : 0; if (r.length && w + sp + m + tail > 820) { rows.push([r, w]); r = []; w = 0; } w += (r.length ? sp : 0) + m; r.push([k, m]); } rows.push([r, w]);
    g.textBaseline = 'middle'; g.textAlign = 'left'; const lh = 106, y0 = 500 - (rows.length - 1) * lh / 2;
    rows.forEach(([r, w], j) => { let x = 520 - w / 2; for (const [k, m] of r) { const on = ss(k.s - 0.08, k.s + 0.14, t), hot = HOT.has(k.w.toLowerCase()); g.save(); g.globalAlpha = al * lerp(0.36, 1, on); g.translate(x, y0 + j * lh + (1 - al) * 14 - 5 * sin(on * PI)); g.shadowColor = 'rgba(8,8,30,.72)'; g.shadowBlur = 26 * scale; g.shadowOffsetY = 4 * scale; g.fillStyle = hot && on > 0 ? css(mix([255, 255, 255], [255, 208, 110], on)) : '#fff'; g.fillText(k.w, 0, 0); g.fillText(k.w, 0, 0); g.restore(); x += m + sp; } });
  }
  // последний кадр: вопрос, на который хочется ответить
  function ask(t) { const a = L('done').end + 0.3, o = ss(a, a + 0.35, t); if (!o) return; g.save(); g.globalAlpha = o; g.translate(520, 470 + (1 - o) * 18); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(24,14,52,.85)'; g.shadowBlur = 30 * scale; g.shadowOffsetY = 4 * scale; g.fillStyle = '#fff'; g.font = '800 88px Montserrat'; for (let i = 0; i < 2; i++) { g.fillText('Что сделаешь', 0, -53); g.fillText('за 5 минут?', 0, 53); } g.restore(); }
  // маленькие дела, которые каждый несёт с собой
  const CARDS = [[0, 'прочитать страницу', 300, 800], [1, '10 приседаний', 742, 865], [3, 'помыть кружку', 262, 960], [-1, 'написать другу', 700, 1020]];
  function cards(t, S_, poses) { CARDS.forEach(([k, txt, X, Y], i) => { const a = T.five - 0.1 + i * 0.32, u = ss(a, a + 0.5, t), o = u * (1 - ss(T.write - 0.35 + i * 0.05, T.write + i * 0.05, t)); if (o <= 0) return; const p = poses.find((q) => q.p === (k < 0 ? HERO : PEOPLE[k])), lx = S_.sx(p.lampW[0]), ly = S_.sy(p.lampW[1]), x = lerp(lx, X, u), y = lerp(ly, Y, u) + sin(t * 1.6 + i) * 5; g.save(); g.globalAlpha = o; g.font = '700 38px Montserrat'; const w = g.measureText(txt).width + 60; g.strokeStyle = 'rgba(255,214,140,.5)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(lx, ly - 14); g.quadraticCurveTo(lx, y + 90, x, y + 36); g.stroke(); g.translate(x, y); g.scale(lerp(0.4, 1, u), lerp(0.4, 1, u)); g.fillStyle = 'rgba(255,240,212,.96)'; g.beginPath(); g.roundRect(-w / 2, -37, w, 74, 37); g.fill(); g.fillStyle = '#3a2140'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 2); g.restore(); }); }

  function birds(t) { const a = ss(T.write, T.write + 1.2, t); if (!a) return; g.strokeStyle = `rgba(50,34,66,${0.75 * a})`; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const u = t - T.write, x = -60 + u * (120 + 10 * hash(i)) + i * 46 + hash(i * 3) * 30, y = 870 - u * 14 - abs(i - 3) * 22 + hash(i * 5) * 18, f = sin(t * 9 + i * 1.7) * 9, s = 0.9 + 0.3 * hash(i * 2); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 20 * s, y - f); g.quadraticCurveTo(x - 8 * s, y - 7, x, y); g.quadraticCurveTo(x + 8 * s, y - 7, x + 20 * s, y - f); g.stroke(); } }

  const vig = spr(W / 4, H / 4, (c) => { const r = c.createRadialGradient(135, 250, 120, 135, 250, 320); r.addColorStop(0, 'rgba(3,3,14,0)'); r.addColorStop(1, 'rgba(3,3,14,.6)'); c.fillStyle = r; c.fillRect(0, 0, 270, 480); });
  function draw(t, f) {
    const d = day(t), P = pal(d), c = cam(t); g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'high';
    sky(t, d, P, c); birds(t); ridges(t, d, P, c);
    const poses = [...PEOPLE].reverse().map((p) => pose(p, t)); poses.push(pose(HERO, t)); const S_ = ground(t, d, P, c, poses), vis = poses.filter((o) => { const X = S_.sx(o.x); return X > -260 && X < W + 260; });
    g.globalCompositeOperation = 'lighter'; for (const o of vis) blit(G_LAMP, S_.sx(o.lampW[0]), S_.sy(o.lampW[1]), 430 * c.z * o.s, (o.p.hero ? 0.62 : 0.5) * o.flick * (1 - 0.35 * o.sit) * (1 - 0.55 * clamp(d - 1))); g.globalCompositeOperation = 'source-over';
    for (const o of vis) { g.save(); g.translate(S_.sx(o.x), S_.sy(h(o.x)) + 3 * c.z); g.scale(c.z, c.z); person(o, d, P); g.restore(); }
    g.globalCompositeOperation = 'lighter'; const fl = 1 + 0.8 * ss(T.done - 0.05, T.done + 0.3, t) * exp(-max(0, t - T.done - 0.3) * 0.8); for (const o of vis) { const X = S_.sx(o.lampW[0]), Y = S_.sy(o.lampW[1]) ; blit(G_CORE, X, Y, max(20, 58 * c.z) * o.flick * fl, 0.85); }
    for (let i = 0; i < 46; i++) { const o = vis[i % vis.length], u = (t * (0.1 + 0.12 * hash(i)) + hash(i * 7)) % 1, X = S_.sx(o.lampW[0]) + ((hash(i * 3) - 0.5) * 380 + sin(t * 1.1 + i) * 26) * c.z, Y = S_.sy(o.lampW[1]) + lerp(120, -300, u) * c.z; blit(G_CORE, X, Y, (4 + 7 * hash(i * 9)) * max(0.6, c.z), sin(u * PI) * 0.75); }
    g.globalCompositeOperation = 'source-over';
    // трава у самого объектива
    const fg = css(mix(hex('#03050f'), hex('#1b1228'), clamp(d / 2))); g.strokeStyle = fg; g.lineCap = 'round'; for (let i = -2; i < 62; i++) { const n = i + floor(c.x * 1.5 * c.z / 20), x = i * 20 - ((c.x * 1.5 * c.z) % 20) + hash(n) * 14, hh = 70 + 120 * hash(n * 1.7) * (0.55 + 0.45 * sin(n * 0.21)), b = (sin(t * 1.4 + n * 0.3) * 0.14 + (hash(n * 2.2) - 0.5) * 0.7) * hh; g.lineWidth = 5 + 5 * hash(n * 4); g.beginPath(); g.moveTo(x, H + 10); g.quadraticCurveTo(x, H - hh * 0.5, x + b, H - hh); g.stroke(); }
    g.drawImage(vig, 0, 0, W, H); cards(t, S_, poses); caption(t); ask(t); g.drawImage(grain[f % 4], 0, 0, W, H);
  }
  // шаги героя для звука
  const steps = []; for (let i = 1, pr = 0; i < NT; i++) { const k = floor(heroX[i] / (76 * HERO.size)); if (k !== pr) steps.push(+(i * DT).toFixed(3)); pr = k; }
  window.META = { duration: D, fps: FPS, frames: Math.round(D * FPS), T, steps };
  window.renderFrame = async (f) => { draw(f / FPS, f); const b = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.97)); await fetch(`/frame/${f}`, { method: 'POST', body: b }); };
  window.READY = true;
})().catch((e) => { window.FAIL = String(e?.stack || e); console.error(e); });
