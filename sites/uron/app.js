// Сцена сайта «Урон». Страница листается вниз, лента едет вбок.
// Один рой кубиков перестраивается из фигуры в фигуру; места фигур берутся из элементов .slot в вёрстке.
import { SHAPES, voxels } from './shapes.js';
const $ = id => document.getElementById(id);
const stage = $('stage'), track = $('track'), words = $('words'), bar = $('bar'), fx = $('fx');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const secs = [...track.children], links = [...document.querySelectorAll('header a')];
const ORDER = ['pad', 'sword', 'cat', 'car', 'rocket', 'heart', 'boss'];

/* ───────── лента ───────── */
let vw = 1, vh = 1, s = 0, max = 1, slots = {}, left = {}, stops = [];
function measure() {
  vw = stage.clientWidth; vh = stage.clientHeight;
  const T = track.getBoundingClientRect().left;
  for (const e of secs) left[e.id] = e.getBoundingClientRect().left - T;
  max = left.end + secs.at(-1).offsetWidth - vw; document.body.style.height = max + vh + 'px';
  for (const e of document.querySelectorAll('.slot')) { const r = e.getBoundingClientRect(); slots[e.dataset.o] = { x: r.left - T + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  stops = ORDER.map(k => k === 'pad' ? 0 : k === 'heart' ? left.work : k === 'boss' ? left.end : slots[k].x - vw / 2);
}
const go = x => scrollTo({ top: clamp(x, 0, max), behavior: calm ? 'auto' : 'smooth' });
const spot = id => id === 'games' ? stops[1] : left[id];
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); go(spot(a.hash.slice(1))); } });
track.addEventListener('focusin', e => { // Tab не должен уводить фокус за край экрана
  if (!e.target.matches(':focus-visible')) return;
  const r = e.target.getBoundingClientRect(); if (r.left < 0 || r.right > vw) go(left[e.target.closest('section').id]);
});
addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') scrollBy({ top: (e.key === 'ArrowRight' ? .5 : -.5) * vw, behavior: calm ? 'auto' : 'smooth' }); });
$('play').onclick = () => go(stops[1]); $('toboss').onclick = () => go(left.end); $('again').onclick = () => go(0);

const Z = [[[255, 255, 255], [214, 214, 218]], [[50, 52, 62], [7, 7, 10]], [[228, 10, 44], [96, 0, 20]]];
function paint() {
  const a = smooth((s - mix(stops[2], stops[3], .5) + vw * .14) / (vw * .28)), b = smooth((s - left.end + vw * .75) / (vw * .5));
  const c = i => Z[0][i].map((v, k) => Math.round(mix(mix(v, Z[1][i][k], a), Z[2][i][k], b)));
  stage.style.setProperty('--a', `rgb(${c(0)})`); stage.style.setProperty('--b', `rgb(${c(1)})`);
  document.body.classList.toggle('night', a > .45); document.body.classList.toggle('end', b > .3);
  return [a, b];
}

/* ───────── счёт, босс, звук ───────── */
const HP = 800; let score = 0, hp = HP, dead = false, sound = null;
function hud() {
  $('score').textContent = 'Урон: ' + score.toLocaleString('ru');
  $('bh').textContent = dead ? 'Здоровье: 0' : `Здоровье: ${hp} из ${HP}`; $('hp').setAttribute('aria-valuenow', hp); $('hp').firstChild.style.transform = `scaleX(${hp / HP})`;
  $('bt').textContent = dead ? 'Босс повержен' : 'Последний босс'; $('hit').textContent = dead ? 'Ещё раз' : 'Ударить';
  $('bp').textContent = dead ? 'Кубок ваш. Его, кстати, тоже можно разбить.' : 'Схватите булаву, раскачайте её и ударьте по черепу. Чем быстрее летит, тем больнее.';
}
function damage(n, x, y, boss) {
  score += n; const big = n >= 150;
  if (fx.childElementCount < 14) { const e = document.createElement('span'); e.textContent = '−' + n; if (big) e.className = 'big'; e.style.left = clamp(x, 50, vw - 50) + 'px'; e.style.top = clamp(y, 120, vh - 20) + 'px'; e.onanimationend = () => e.remove(); fx.append(e); }
  if (boss && !dead) { hp = Math.max(0, hp - n); if (!hp) { dead = true; world?.boom(); } }
  hud(); thud(big);
}
function thud(big) {
  if (!sound) return; const t = sound.currentTime, o = sound.createOscillator(), g = sound.createGain(), n = sound.sampleRate * .12 | 0, b = sound.createBuffer(1, n, sound.sampleRate), d = b.getChannelData(0), k = sound.createBufferSource(), kg = sound.createGain();
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  o.type = 'triangle'; o.frequency.setValueAtTime(big ? 190 : 260, t); o.frequency.exponentialRampToValueAtTime(big ? 38 : 70, t + .22); g.gain.setValueAtTime(big ? .7 : .35, t); g.gain.exponentialRampToValueAtTime(.001, t + .32);
  k.buffer = b; kg.gain.value = big ? .5 : .22; k.connect(kg).connect(sound.destination); k.start(); o.connect(g).connect(sound.destination); o.start(); o.stop(t + .34);
}
$('snd').onclick = () => { if (sound) { sound.close(); sound = null; } else try { sound = new AudioContext(); sound.resume().catch(() => {}); thud(true); } catch { sound = null; } $('snd').setAttribute('aria-pressed', !!sound); };
$('hit').onclick = () => { if (dead) { dead = false; hp = HP; hud(); } else if (world) world.kick(); else damage(120, vw * .7, vh * .4, true); };

/* ───────── указатель ───────── */
const ptr = { x: 0, y: 0, in: false, grab: false }, grip = $('grip');
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.in = e.pointerType === 'mouse' || ptr.grab; });
document.documentElement.addEventListener('pointerleave', () => ptr.in = false);
grip.addEventListener('pointerdown', e => { ptr.grab = ptr.in = true; ptr.x = e.clientX; ptr.y = e.clientY; grip.setPointerCapture(e.pointerId); });
for (const t of ['pointerup', 'pointercancel']) grip.addEventListener(t, e => { ptr.grab = false; if (e.pointerType !== 'mouse') ptr.in = false; });
stage.addEventListener('click', e => { if (!e.target.closest('a,button,#grip')) world?.shot(e.clientX, e.clientY); });

/* ───────── запуск ───────── */
let world = null;
window.claude?.hot?.snapshot?.(() => ({ score, hp, dead }));
window.claude?.hot?.ready?.(d => { if (d?.score) { score = d.score; hp = d.hp; dead = d.dead; hud(); } });
measure(); paint(); hud();
const T = await import('three').catch(() => null);
if (T) try { world = build(T); } catch (e) { console.error(e); }
if (document.fonts) { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); measure(); }
world?.fit();
new ResizeObserver(() => { measure(); world?.fit(); }).observe(stage);
let then = performance.now(); const born = then; s = clamp(scrollY, 0, max);
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop);
  const dt = clamp((now - then) / 1000, 0, .05), goal = clamp(scrollY, 0, max); then = now;
  s = calm ? goal : mix(s, goal, 1 - Math.exp(-dt * 7)); if (Math.abs(goal - s) < .05) s = goal;
  track.style.transform = words.style.transform = `translate3d(${-s}px,0,0)`; bar.style.transform = `scaleX(${s / max})`;
  const z = paint(), mid = s + vw / 2;
  for (const a of links) { const i = secs.findIndex(x => x.id === a.hash.slice(1)), on = mid >= left[secs[i].id] && (i === secs.length - 1 || mid < left[secs[i + 1].id]); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }
  world?.draw(dt, (now - born) / 1000, z);
});

function build(T) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2, Q = () => new T.Quaternion();
  const ren = new T.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: true, powerPreference: 'high-performance' });
  ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1.05;
  const scene = new T.Scene(), D = 24, cam = new T.PerspectiveCamera(28, 1, .5, 90), H = 2 * D * Math.tan(T.MathUtils.degToRad(14)); let u = 1;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  { // студийный свет: тёмная комната с длинными софтбоксами, из неё берётся блеск хрома
    const room = new T.Scene(), pm = new T.PMREMGenerator(ren);
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x2b2d34, side: T.BackSide })));
    const box = (x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    box(0, 13, 4, 16, 5, 9); box(-13, 3, 6, 3, 14, 7); box(12, 5, 5, 2.4, 12, 8); box(5, -12, 7, 12, 2, 2.5); box(-5, 5, 14, 9, 5, 2.4); box(6, -3, 15, 6, 6, 1);
    scene.environment = pm.fromScene(room, .025).texture; pm.dispose();
  }
  const sun = new T.DirectionalLight(0xffffff, 1.35); scene.add(sun, sun.target);
  const rim = new T.PointLight(0xff1030, 90, 40, 1.8); scene.add(rim);
  const chrome = new T.MeshStandardMaterial({ color: 0xb4b9c4, metalness: 1, roughness: .13 });

  /* ── рой ── */
  const N = 740, COL = { R: new T.Color(0xc80019), K: new T.Color(0x0c0c10), W: new T.Color(0xf2f2f2), C: new T.Color(.5, .54, .62) };
  const cubeG = (() => { // кубик со скруглёнными рёбрами
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, r = .1, a = V(), b = V();
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); for (const k of 'xyz') a[k] = Math.sign(a[k]) * (Math.abs(a[k]) > .4 ? .5 : .5 - r); b.copy(a).clampScalar(-.5 + r, .5 - r); a.sub(b).normalize(); n.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); p.setXYZ(i, b.x, b.y, b.z); }
    return g;
  })();
  const cubeM = new T.MeshPhysicalMaterial({ roughness: .24, metalness: .05, clearcoat: .7, clearcoatRoughness: .12 });
  cubeM.onBeforeCompile = sh => { // холодный серый цвет кубика означает хром
    sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nfloat chr = smoothstep(.05, .1, vColor.b - vColor.r); metalnessFactor = mix(metalnessFactor, 1., chr);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, smoothstep(.05, .1, vColor.b - vColor.r));');
  };
  const swarm = new T.InstancedMesh(cubeG, cubeM, N); swarm.frustumCulled = false; scene.add(swarm);
  const F = {};
  for (const k in SHAPES) {
    const { list, w, h } = voxels(SHAPES[k]), pos = new Float32Array(N * 3), size = new Float32Array(N), col = []; 
    for (let i = list.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[list[i], list[j]] = [list[j], list[i]]; }
    for (let i = 0; i < N; i++) {
      const c = list[i];
      if (c) { pos.set(c.slice(0, 3), i * 3); size[i] = .97; col.push(COL[c[3].toUpperCase()]); }
      else { const o = i - list.length < 16, a = rnd() * TAU, r = Math.max(w, h) * (.56 + rnd() * .2); pos.set([Math.cos(a) * r, Math.sin(a) * r * .8, (rnd() - .5) * 10], i * 3); size[i] = o ? .35 + rnd() * .5 : 0; col.push([COL.R, COL.K, COL.C][i % 3]); }
    }
    F[k] = { pos, size, col, w, h, tilt: SHAPES[k].tilt || 0, c: V(), cell: 1, q: Q() };
  }
  const C = Array.from({ length: N }, () => ({ d: V(), v: V(), w: V(), far: V(rnd() * 30 - 15, rnd() * 18 - 9, rnd() * 16 - 10), axis: V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), lag: rnd(), sz: 0 }));

  /* ── булава и цепь ── */
  function spikes(r, len, n, m = chrome) {
    const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 40, 28), m));
    for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y, Math.sin(a) * q), c = new T.Mesh(new T.ConeGeometry(r * .27, len, 20), m); c.position.copy(d).multiplyScalar(r * .93 + len / 2); c.quaternion.setFromUnitVectors(V(0, 1), d); g.add(c); }
    return g;
  }
  const star = spikes(.62, .62, 20); scene.add(star);
  const PITCH = .42, WIRE = .11;
  const linkG = (() => {
    const L = PITCH + WIRE, r = .135, h = L / 2 - r;
    class K extends T.Curve { getPoint(t, o = V()) { const q = Math.PI * r, P = 2 * q + 4 * h; let d = t * P; if (d < 2 * h) return o.set(-h + d, -r, 0); d -= 2 * h; if (d < q) return o.set(h + Math.sin(d / r) * r, -Math.cos(d / r) * r, 0); d -= q; if (d < 2 * h) return o.set(h - d, r, 0); d -= 2 * h; return o.set(-h - Math.sin(d / r) * r, Math.cos(d / r) * r, 0); } }
    return new T.TubeGeometry(new K(), 30, WIRE / 2, 8, true);
  })();
  const q1 = Q(), q2 = Q(), X = V(1), m4 = new T.Matrix4(), one = V(1, 1, 1), A = V(), B = V(), E = new T.Euler();
  class Rope {
    constructor(n, drag) { this.n = n; this.drag = drag; this.p = Array.from({ length: n + 1 }, () => V()); this.o = this.p.map(() => V()); this.w = this.p.map(() => 1); this.mesh = new T.InstancedMesh(linkG, chrome, n); this.mesh.frustumCulled = false; scene.add(this.mesh); }
    step(g, hit) {
      const { p, o, w, n } = this;
      for (let i = 0; i <= n; i++) if (w[i]) { A.copy(p[i]).sub(o[i]).multiplyScalar(this.drag); o[i].copy(p[i]); p[i].add(A); p[i].y -= g; hit?.(p[i]); }
      for (let k = 0; k < 18; k++) for (let j = 0; j < n; j++) { const i = k & 1 ? n - 1 - j : j, a = p[i], b = p[i + 1]; A.copy(b).sub(a); const l = A.length() || 1e-4, W = w[i] + w[i + 1]; if (!W) continue; A.multiplyScalar((l - PITCH) / l / W); a.addScaledVector(A, w[i]); b.addScaledVector(A, -w[i + 1]); }
    }
    show() { const { p, n, mesh } = this; for (let i = 0; i < n; i++) { A.copy(p[i + 1]).sub(p[i]).normalize(); q1.setFromUnitVectors(X, A); q2.setFromAxisAngle(X, .45 + i % 2 * Math.PI / 2); q1.multiply(q2); B.copy(p[i]).add(p[i + 1]).multiplyScalar(.5); m4.compose(B, q1, one); mesh.setMatrixAt(i, m4); } mesh.instanceMatrix.needsUpdate = true; }
    free() { scene.remove(this.mesh); this.mesh.dispose(); }
  }
  let rope, tail, nails = [], key = '', starS = 1;
  const wx = px => (px - vw / 2) * u, wy = py => (vh / 2 - py) * u;
  const sx = x => x / u + vw / 2 - s, sy = y => vh / 2 - y / u;

  function fit() {
    ren.setPixelRatio(Math.min(devicePixelRatio, vw < 760 ? 2 : 1.75)); ren.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); u = H / vh;
    if (key === vw + 'x' + vh) return; key = vw + 'x' + vh;
    for (const k in F) { const f = F[k], q = slots[k === 'cup' ? 'boss' : k], c = Math.abs(Math.cos(f.tilt)), d = Math.abs(Math.sin(f.tilt)); f.c.set(wx(q.x), wy(q.y), 0); f.cell = Math.min(q.w * u / (f.w * c + f.h * d + 1), q.h * u / (f.h * c + f.w * d + 1)) * (k === 'cup' ? .86 : 1); }
    // цепь через весь сайт, висит на шипастых звёздах
    nails.forEach(n => scene.remove(n)); nails = []; rope?.free(); tail?.free();
    const mob = vw < 760, P = [V(wx(-vw * .12), wy(vh * (mob ? .7 : .66)), mob ? -3 : 2.5)], pin = (x, y, z = -2.4) => P.push(V(wx(x), wy(vh * y), z)), G = ['sword', 'cat', 'car', 'rocket'];
    pin(vw * 1.06, mob ? .2 : .3);
    for (let i = 0; i < 3; i++) pin((slots[G[i]].x + slots[G[i + 1]].x) / 2, i % 2 ? .22 : .36);
    pin(left.work - vw * .05, .14); pin(left.work + vw * .5, .11); pin(left.end - vw * .08, .13); pin(left.end + vw * (mob ? -.03 : .3), -.25);
    for (const v of P.slice(1, -1)) { const n = spikes(.26, .36, 14); n.position.copy(v); n.rotation.set(rnd() * 3, rnd() * 3, 0); scene.add(n); nails.push(n); }
    const cnt = P.slice(1).map((b, i) => Math.ceil(P[i].distanceTo(b) * (i < 1 ? 1.03 : i < 5 ? 1.07 : 1.012) / PITCH)); rope = new Rope(cnt.reduce((a, b) => a + b), .985);
    let k = 0; cnt.forEach((c, i) => { for (let j = 0; j <= c; j++) rope.p[k + j].lerpVectors(P[i], P[i + 1], j / c); k += c; rope.w[k] = 0; }); rope.w[0] = 0;
    rope.p.forEach((v, i) => rope.o[i].copy(v)); for (let i = 0; i < 160; i++) rope.step(.0028);
    starS = mob ? .72 : 1.05; const x = wx(slots.star.x), y = wy(slots.star.y), n = Math.max(6, Math.round((H / 2 + 1.5 - y) / PITCH));
    tail = new Rope(n, .9965); tail.p.forEach((v, i) => { v.set(x, y + (n - i) * PITCH, 1.1); tail.o[i].copy(v); }); tail.w[0] = 0; tail.w[n] = .03;
  }

  /* ── удары ── */
  const now = new Float32Array(N * 3); let active = 'pad', deadT = 0, cool = 0, shake = 0, kicked = false, acc = 0, px = 0, py = 0;
  function blast(x, y, R, F, lift = .5) {
    let n = 0;
    for (let i = 0; i < N; i++) { if (C[i].sz < .05) continue; const dx = now[i * 3] - x, dy = now[i * 3 + 1] - y, d = Math.hypot(dx, dy); if (d > R) continue; const k = (1 - d / R) * F, c = C[i]; c.v.x += (dx / (d + .2) + (Math.random() - .5)) * k; c.v.y += (dy / (d + .2) + lift * Math.random()) * k; c.v.z += (Math.random() * 1.1 - .15) * k; n++; }
    return n;
  }
  const atEnd = () => s > mix(left.work, left.end, .6);
  function shot(cx, cy) { const n = blast(wx(cx + s), wy(cy), 1.5, 15); if (n > 1) damage(Math.round(6 + n * .7 + Math.random() * 12), cx, cy, atEnd()); }
  const boom = () => { const c = F.boss.c; blast(c.x, c.y, 7, 34); shake = 1; };
  const mouse = V(), old = V(), mv = V(), Ca = V(), Cb = V(), la = V(), lb = V(), qq = Q(), col = new T.Color(), ve = V(), E2 = V();

  function pose(f, t, i) { const ph = (s * u - f.c.x) / (vw * u); E.set(-.16 + py * .5, -.38 + px * .9 + ph * .7 + Math.sin(t * .7 + i) * .13, f.tilt + Math.sin(t * .9 + i) * .03); f.q.setFromEuler(E); }
  function draw(dt, t, [za, zb]) {
    if (calm) t = 9; const X0 = s * u, VW = vw * u;
    shake *= Math.exp(-dt * 6); cam.position.set(X0 + Math.sin(t * 70) * shake * .25, Math.cos(t * 83) * shake * .25, D); cam.updateMatrixWorld();
    sun.position.set(X0 - 4, 9, 11); sun.target.position.set(X0, 0, 0); sun.target.updateMatrixWorld(); rim.position.set(X0 + 7, -3, 5); rim.intensity = mix(30, 70, za) * (1 - zb * .7);
    old.copy(mouse); mouse.set(wx(ptr.x + s), wy(ptr.y), 0); mv.copy(mouse).sub(old).clampLength(0, .8); const moving = ptr.in && !ptr.grab && mv.length() > .002;
    px += ((ptr.in ? ptr.x / vw - .5 : 0) - px) * (1 - Math.exp(-dt * 5)); py += ((ptr.in ? ptr.y / vh - .5 : 0) - py) * (1 - Math.exp(-dt * 5));

    // между какими фигурами сейчас рой
    let k = 0; while (k < stops.length - 2 && s >= stops[k + 1]) k++;
    const p = clamp(((s - stops[k]) / (stops[k + 1] - stops[k]) - .1) / .8), a = F[ORDER[k]], b = F[ORDER[k + 1]], isBoss = k + 1 === stops.length - 1;
    deadT = clamp(deadT + (dead ? dt / 2.2 : -dt / 1.2)); pose(a, t, k); pose(b, t, k + 1); const cup = F.cup; if (isBoss) pose(cup, t, k + 1);
    const bob = Math.sin(t * 1.3) * .12;
    for (let i = 0; i < N; i++) {
      const c = C[i], j = i * 3, e = smooth((p * 1.45 - c.lag * .45)), arc = Math.sin(e * Math.PI), intro = calm ? 1 : 1 - (1 - clamp((t - .05 - c.lag * .5) / 1.5)) ** 4;
      la.fromArray(a.pos, j).applyQuaternion(a.q).multiplyScalar(a.cell).add(a.c); lb.fromArray(b.pos, j); let cb = b.cell, sb = b.size[i], qb = b.q, colB = b.col[i];
      if (isBoss && deadT > 0) { const g = smooth((deadT * 1.5 - .25 - c.lag * .25)); lb.multiplyScalar(cb).applyQuaternion(b.q); B.fromArray(cup.pos, j).applyQuaternion(cup.q).multiplyScalar(cup.cell); lb.lerp(B, g); cb = mix(cb, cup.cell, g); sb = mix(sb, cup.size[i], g); if (g > .5) { qb = cup.q; colB = cup.col[i]; } }
      else lb.applyQuaternion(b.q).multiplyScalar(cb);
      lb.add(b.c); la.lerp(lb, e); la.y += bob + arc * c.axis.y * (vw < 760 ? 2.6 : 5); la.z += arc * (c.axis.z * 6 - 1); la.x += arc * c.axis.x * 3;
      if (intro < 1) { la.x += c.far.x * (1 - intro); la.y += c.far.y * (1 - intro); la.z += c.far.z * (1 - intro); }
      // пружина возвращает выбитый кубик на место
      const L = c.d.length(); c.v.addScaledVector(c.d, -7 * dt).multiplyScalar(Math.exp(-dt * 2.3)); c.d.addScaledVector(c.v, dt);
      if (L < .004 && c.v.lengthSq() < 1e-4) { c.d.setScalar(0); c.v.setScalar(0); }
      la.add(c.d); now[j] = la.x; now[j + 1] = la.y; now[j + 2] = la.z;
      if (moving) { const dx = la.x - mouse.x, dy = la.y - mouse.y, d = dx * dx + dy * dy; if (d < .8) { const f = (1 - d / .8) * 7; c.v.x += mv.x * f; c.v.y += mv.y * f; c.v.z += mv.length() * f * .6; } }
      qq.slerpQuaternions(a.q, qb, e); const spin = arc * 5 * (c.lag - .5) + L * 1.1 + (1 - intro) * 5; if (spin) qq.multiply(q1.setFromAxisAngle(c.axis, spin));
      c.sz = mix(a.size[i], sb, e) * mix(a.cell, cb, e) * (.25 + .75 * intro); m4.compose(la, qq, A.setScalar(c.sz)); swarm.setMatrixAt(i, m4);
      swarm.setColorAt(i, col.copy(a.col[i]).lerp(colB, e > .5 ? 1 : 0));
    }
    swarm.instanceMatrix.needsUpdate = swarm.instanceColor.needsUpdate = true;

    // цепи и булава
    const R = vw < 760 ? 0 : 1.1, touch = moving ? v => { const dx = v.x - mouse.x, dy = v.y - mouse.y, d = Math.hypot(dx, dy); if (d < R) { const q = (1 - d / R) * .55; v.x += mv.x * q; v.y += mv.y * q; } } : null;
    const e = tail.p[tail.n], eo = tail.o[tail.n], top = tail.p[0], near = atEnd(); cool -= dt; acc = Math.min(acc + dt, .05);
    while (acc >= 1 / 90) {
      acc -= 1 / 90; rope.step(.0028, touch);
      if (kicked) { eo.x -= .19; kicked = false; }
      if (ptr.grab) { const reach = tail.n * PITCH * .985; B.copy(mouse).setZ(1.1).sub(top); if (B.length() > reach) B.setLength(reach); B.y = Math.min(B.y, -reach * .2); e.lerp(B.add(top), .2); }
      tail.step(.0044); e.z = mix(e.z, 1.1, .1);
      if (!near) continue;
      ve.copy(e).sub(eo); const sp = ve.length(); if (sp < .035) continue;
      let n = 0; const r = starS * 1.05;
      for (let i = 0; i < N; i++) { const j = i * 3, dx = now[j] - e.x, dy = now[j + 1] - e.y; if (C[i].sz < .05 || dx * dx + dy * dy > r * r) continue; const d = Math.hypot(dx, dy) + .1, c = C[i], f = Math.min(sp, .35) * 26; c.v.x += (dx / d * .5 + ve.x / sp) * f * (.4 + Math.random() * .5); c.v.y += (dy / d * .6 + ve.y / sp + Math.random() * .4) * f * .6; c.v.z += (Math.random() - .25) * f * .5; n++; }
      if (n > 5 && cool <= 0) { cool = .4; shake = Math.min(1, .25 + sp * 2.5); eo.x = mix(eo.x, e.x, .5); eo.y = mix(eo.y, e.y, .5); damage(Math.round(50 + Math.min(sp, .4) * 800 + Math.random() * 30), sx(e.x), sy(e.y), true); }
    }
    rope.show(); tail.show();
    const pr = tail.p[tail.n - 2]; star.position.copy(e).add(B.copy(e).sub(pr).normalize().multiplyScalar(.55 * starS)); star.scale.setScalar(starS); star.rotation.z = Math.atan2(e.x - pr.x, pr.y - e.y) * 1.6; star.rotation.y = .4 + e.x * .25;
    star.visible = tail.mesh.visible = Math.abs(star.position.x - X0) < VW;
    grip.style.transform = `translate(${star.position.x / u + vw / 2 - left.end}px,${sy(star.position.y)}px)`;
    ren.render(scene, cam);
  }
  return { fit, draw, shot, boom, kick() { kicked = true; } };
}
