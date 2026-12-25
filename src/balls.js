// Залипательная симуляция: шарики удваиваются о вращающуюся мешалку, пока колба не лопнет.
// simulate() считает всё заранее (Node), drawBalls() рисует кадр (браузер).
export const R = 340, BR = 9.2, CX = 540, CY = 392; // координаты внутри нижней панели 1080x768
const COL = ['#19e3c2', '#ff2f8b', '#7a5cff', '#ffffff', '#ff8a3d', '#2fa8ff'];
const SHAPES = [{ arms: 2, len: 292, w: 17, speed: 2.3 }, { arms: 3, len: 288, w: 15, speed: -1.9 }, { arms: 4, len: 262, w: 14, speed: 1.8 }];
const BURST = 1.7; // сколько длится разлёт

export function simulate(duration, fps = 60, cycles = 3, maxN = 900) {
  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const total = Math.round(duration * fps), clen = duration / cycles, frames = [], events = [];
  const SUB = Math.max(2, Math.round(240 / fps)), dt = 1 / fps / SUB, G = 620;
  let B, cyc = -1, broke = false, spawn = 0;
  for (let f = 0; f < total; f++) {
    const t = f / fps, c = Math.min(cycles - 1, Math.floor(t / clen)), ct = t - c * clen, sh = SHAPES[c % 3];
    if (c !== cyc) { cyc = c; broke = false; B = [{ x: -90 + 40 * c, y: -190, vx: 90, vy: 0, c: 0, cd: 0 }]; events.push({ t, k: 'start' }); }
    const breakT = clen - BURST, dbl = (breakT - 2.2) / Math.log2(maxN); // время одного удвоения
    if (!broke && ct >= breakT) { broke = true; events.push({ t, k: 'burst' }); B.forEach((b) => { const d = Math.hypot(b.x, b.y) || 1, k = 260 + 420 * rand(); b.vx += (b.x / d) * k; b.vy += (b.y / d) * k - 160; }); }
    const allowed = Math.min(maxN, 2 ** ((ct + 0.4) / dbl)); let hits = 0;
    for (let s = 0; s < SUB; s++) {
      const ang = (ct + s * dt) * sh.speed + 0.6, add = [];
      for (const b of B) {
        b.vy += G * dt; const v = Math.hypot(b.vx, b.vy); if (v > 1000) { b.vx *= 1000 / v; b.vy *= 1000 / v; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.cd -= dt;
        if (broke) continue;
        for (let a = 0; a < sh.arms; a++) { // лопасти
          const th = ang + (a * Math.PI * 2) / sh.arms, ux = Math.cos(th), uy = Math.sin(th);
          const k = Math.max(0, Math.min(sh.len, b.x * ux + b.y * uy)), dx = b.x - ux * k, dy = b.y - uy * k, d = Math.hypot(dx, dy), m = sh.w + BR;
          if (d < m && d > 1e-6) {
            const nx = dx / d, ny = dy / d; b.x += nx * (m - d); b.y += ny * (m - d);
            const wx = -uy * k * sh.speed, wy = ux * k * sh.speed, vn = (b.vx - wx) * nx + (b.vy - wy) * ny;
            if (vn < 0) { const e = B.length < 60 ? 1.95 : 1.35; b.vx -= e * vn * nx; b.vy -= e * vn * ny; }
            if (b.cd <= 0 && B.length + add.length < allowed) { b.cd = 0.13; hits++; const kids = B.length > 6 && B.length < allowed * 0.6 ? 2 : 1; for (let q = 0; q < kids; q++) add.push({ x: b.x + nx * BR * (1 + q), y: b.y + ny * BR * (1 + q), vx: b.vx + ny * 130 * (1 + q), vy: b.vy - nx * 130 * (1 + q), c: Math.floor(rand() * COL.length), cd: 0.13 }); b.vx -= ny * 130; b.vy += nx * 130; }
          }
        }
        const d = Math.hypot(b.x, b.y), m = R - BR - 4;
        if (d > m) { const nx = b.x / d, ny = b.y / d, vn = b.vx * nx + b.vy * ny; b.x = nx * m; b.y = ny * m; if (vn > 0) { const e = B.length < 60 ? 1.92 : 1.4; b.vx -= e * vn * nx; b.vy -= e * vn * ny; } }
      }
      B.push(...add);
      // столкновения через сетку
      if (B.length > 1 && !broke) {
        const S = BR * 2, W = 44, grid = new Map(), key = (b) => Math.floor((b.x + 400) / S) * W + Math.floor((b.y + 400) / S);
        B.forEach((b, i) => { const k = key(b); const q = grid.get(k); if (q) q.push(i); else grid.set(k, [i]); });
        for (let i = 0; i < B.length; i++) { const p = B[i], k0 = key(p); for (let ox = -1; ox < 2; ox++) for (let oy = -1; oy < 2; oy++) { const q = grid.get(k0 + ox * W + oy); if (!q) continue; for (const j of q) { if (j <= i) continue; const o = B[j], dx = o.x - p.x, dy = o.y - p.y, d2 = dx * dx + dy * dy; if (d2 < S * S && d2 > 1e-6) { const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = (S - d) * 0.45; p.x -= nx * pen; p.y -= ny * pen; o.x += nx * pen; o.y += ny * pen; const vn = (o.vx - p.vx) * nx + (o.vy - p.vy) * ny; if (vn < 0) { const j2 = vn * 0.8; p.vx += j2 * nx; p.vy += j2 * ny; o.vx -= j2 * nx; o.vy -= j2 * ny; } } } } }
      }
    }
    if (hits) events.push({ t, k: 'hit', n: B.length });
    frames.push(B.map((b) => [Math.round(b.x * 4), Math.round(b.y * 4), b.c]));
  }
  // упаковка: заголовок со смещениями + int16
  const n = frames.reduce((a, f) => a + f.length, 0), head = new Int32Array(total + 1), data = new Int16Array(n * 3); let o = 0;
  frames.forEach((f, i) => { head[i] = o; f.forEach((b) => { data.set(b, o * 3); o++; }); }); head[total] = o;
  return { head, data, events, total };
}

let sprites;
function mk() {
  sprites = COL.map((c) => { const s = document.createElement('canvas'), q = 44; s.width = s.height = q; const g = s.getContext('2d'), r = (BR * q) / (BR * 2 + 2); g.beginPath(); g.arc(q / 2, q / 2, r, 0, 7); g.fillStyle = c; g.fill(); const h = g.createRadialGradient(q * 0.36, q * 0.32, 1, q / 2, q / 2, r); h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(0.28, 'rgba(255,255,255,.15)'); h.addColorStop(0.65, 'rgba(0,0,20,.05)'); h.addColorStop(1, 'rgba(0,0,30,.62)'); g.fillStyle = h; g.fill(); return s; });
}
export function drawBalls(g, sim, f, fps, duration, cycles = 3) {
  if (!sprites) mk();
  const { head, data } = sim; f = Math.min(f, head.length - 2);
  const t = f / fps, clen = duration / cycles, c = Math.min(cycles - 1, Math.floor(t / clen)), ct = t - c * clen, sh = SHAPES[c % 3], bt = ct - (clen - BURST);
  g.fillStyle = '#05060d'; g.fillRect(0, 0, 1080, 768);
  const bg = g.createRadialGradient(CX, CY, 20, CX, CY, 560); bg.addColorStop(0, '#111a35'); bg.addColorStop(1, '#05060d'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 768);
  g.save(); g.translate(CX, CY);
  const n = head[f + 1] - head[f], inn = Math.min(1, ct / 0.35);
  g.lineCap = 'round';
  if (bt < 0) { // колба
    const heat = Math.max(0, Math.min(1, (n - 500) / 400)), wob = heat * Math.sin(t * 70) * 2.5;
    [[16, 0.1], [8, 0.25], [3.5, 1]].forEach(([w, a]) => { g.strokeStyle = `rgba(${Math.round(120 + 135 * heat)},${Math.round(230 - 130 * heat)},${Math.round(255 - 150 * heat)},${a * inn})`; g.lineWidth = w; g.beginPath(); g.arc(wob, 0, R + 2, 0, 7); g.stroke(); });
  } else { // осколки
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, k = 1 + bt * (0.8 + 0.5 * Math.sin(i * 5)), x = Math.cos(a) * R * k, y = Math.sin(a) * R * k + 420 * bt * bt; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + bt * 5 * Math.sin(i * 3)); g.strokeStyle = `rgba(255,150,130,${Math.max(0, 1 - bt / 1.2)})`; g.lineWidth = 4; g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.stroke(); g.restore(); }
    if (bt < 0.16) { g.fillStyle = `rgba(255,255,255,${0.75 * (1 - bt / 0.16)})`; g.fillRect(-CX, -CY, 1080, 768); }
  }
  for (let i = head[f]; i < head[f + 1]; i++) { const x = data[i * 3] / 4, y = data[i * 3 + 1] / 4; if (Math.abs(x) < 560 && y > -420 && y < 400) g.drawImage(sprites[data[i * 3 + 2]], x - BR - 1, y - BR - 1, BR * 2 + 2, BR * 2 + 2); }
  // мешалка
  const ms = bt < 0 ? inn : Math.max(0, 1 - bt / 0.25);
  if (ms > 0) {
    g.scale(ms, ms); const ang = ct * sh.speed + 0.6;
    for (let a = 0; a < sh.arms; a++) { g.save(); g.rotate(ang + (a * Math.PI * 2) / sh.arms); const l = g.createLinearGradient(0, -sh.w, 0, sh.w); l.addColorStop(0, '#4a5a86'); l.addColorStop(0.5, '#243056'); l.addColorStop(1, '#141c38'); g.fillStyle = l; g.strokeStyle = '#a9c4ff'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(0, -sh.w, sh.len + sh.w, sh.w * 2, sh.w); g.fill(); g.stroke(); g.fillStyle = '#19e3c2'; g.shadowColor = '#19e3c2'; g.shadowBlur = 14; g.beginPath(); g.arc(sh.len, 0, sh.w * 0.42, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#1b2547'; g.strokeStyle = '#a9c4ff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
  // счётчик
  const cnt = bt < 0 ? n : n; g.font = '800 40px Montserrat'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText('×' + cnt, 40, 722);
  g.font = '700 21px Montserrat'; g.fillStyle = 'rgba(170,190,255,.7)'; g.fillText('шариков', 42, 750);
}
