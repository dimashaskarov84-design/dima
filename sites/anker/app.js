// Сцена сайта «Анкер». Страница листается вниз, лента едет вбок.
// Каждый 3D-предмет привязан к элементу .slot в вёрстке, поэтому сам встаёт на место на любом экране.
const $ = id => document.getElementById(id);
const stage = $('stage'), track = $('track'), words = $('words'), bar = $('bar');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const secs = [...track.children], links = [...document.querySelectorAll('header a')];

/* ───────── лента ───────── */
let vw = 1, vh = 1, s = 0, goal = 0, max = 1, slots = {}, left = {};
function measure() {
  vw = stage.clientWidth; vh = stage.clientHeight;
  const T = track.getBoundingClientRect().left;
  for (const e of secs) left[e.id] = e.getBoundingClientRect().left - T;
  const end = secs.at(-1); max = left.end + end.offsetWidth - vw;
  document.body.style.height = max + vh + 'px';
  for (const e of document.querySelectorAll('.slot')) {
    const r = e.getBoundingClientRect();
    slots[e.dataset.o] = { x: r.left - T + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
}
const go = (x, how = 'smooth') => scrollTo({ top: clamp(x, 0, max), behavior: calm ? 'auto' : how });
const spot = id => id === 'parts' ? slots.p0.x - vw / 2 : left[id];
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault(); go(spot(a.hash.slice(1)));
});
track.addEventListener('focusin', e => {               // Tab не должен уводить фокус за край экрана
  if (!e.target.matches(':focus-visible')) return;
  const r = e.target.getBoundingClientRect();
  if (r.left < 0 || r.right > vw) go(left[e.target.closest('section').id]);
});
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') scrollBy({ top: (e.key === 'ArrowRight' ? .5 : -.5) * vw, behavior: calm ? 'auto' : 'smooth' });
});
$('open').onclick = () => go(spot('parts'));
$('back').onclick = () => go(0);

/* ───────── цвет фона ───────── */
const Z = [[[255, 255, 255], [229, 227, 221]], [[38, 84, 255], [12, 30, 165]], [[236, 20, 74], [120, 0, 40]]];
function paint() {
  const a = smooth((s - left.beat + vw * .75) / (vw * .5)), b = smooth((s - left.end + vw * .8) / (vw * .6));
  const c = i => Z[0][i].map((v, k) => Math.round(mix(mix(v, Z[1][i][k], a), Z[2][i][k], b)));
  stage.style.setProperty('--a', `rgb(${c(0)})`); stage.style.setProperty('--b', `rgb(${c(1)})`);
  document.body.classList.toggle('night', a > .42);
  return [a, b];
}

/* ───────── ход: частота, замедление, звук ───────── */
let vph = 18000, slow = true, phase = 0, sound = null, lastBeat = 0;
const say = { 18000: 'Пять', 21600: 'Шесть', 28800: 'Восемь' };
$('rates').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  vph = +b.dataset.v; $('rate').textContent = say[vph] + ' ударов в секунду';
  for (const x of $('rates').children) x.setAttribute('aria-pressed', x === b);
};
$('slow').onclick = () => $('slow').setAttribute('aria-pressed', slow = !slow);
$('snd').onclick = () => {
  if (sound) { sound.close(); sound = null; }
  else { try { sound = new AudioContext(); sound.resume().catch(() => {}); } catch { sound = null; } }
  $('snd').setAttribute('aria-pressed', !!sound);
};
function tick(hi) {
  if (!sound) return;
  const n = sound.sampleRate * .05 | 0, buf = sound.createBuffer(1, n, sound.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 14);
  const src = sound.createBufferSource(), f = sound.createBiquadFilter(), g = sound.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = hi ? 4200 : 3300; f.Q.value = 3; g.gain.value = .9;
  src.connect(f).connect(g).connect(sound.destination); src.start();
}

/* ───────── указатель ───────── */
const ptr = { x: 0, y: 0, in: false, grab: false };
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.in = e.pointerType === 'mouse' || ptr.grab; });
document.documentElement.addEventListener('pointerleave', () => ptr.in = false);
const endSlot = document.querySelector('[data-o=end]');
endSlot.addEventListener('pointerdown', e => { ptr.grab = ptr.in = true; ptr.x = e.clientX; ptr.y = e.clientY; endSlot.setPointerCapture(e.pointerId); });
for (const t of ['pointerup', 'pointercancel']) endSlot.addEventListener(t, e => { ptr.grab = false; if (e.pointerType !== 'mouse') ptr.in = false; });

/* ───────── 3D ───────── */
measure(); paint();
const T = await import('three').catch(() => null);
const world = T && (() => { try { return build(T); } catch (e) { console.error(e); return null; } })();
if (document.fonts) { await Promise.race([document.fonts.load('80px Oranienbaum', 'XII'), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); measure(); world?.dial(); }
world?.fit();
new ResizeObserver(() => { measure(); world?.fit(); }).observe(stage);

let then = performance.now(), born = then;
s = goal = scrollY;
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - then) / 1000); then = now;
  goal = clamp(scrollY, 0, max);
  s = calm ? goal : mix(s, goal, 1 - Math.exp(-dt * 7)); if (Math.abs(goal - s) < .05) s = goal;
  track.style.transform = words.style.transform = `translate3d(${-s}px,0,0)`;
  bar.style.transform = `scaleX(${s / max})`;
  const z = paint(), mid = s + vw / 2;
  for (const a of links) {
    const id = a.hash.slice(1), i = secs.findIndex(x => x.id === id), on = mid >= left[id] && (i === secs.length - 1 || mid < left[secs[i + 1].id]);
    on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }
  phase += dt * vph / 3600 * (slow ? .1 : 1) * (calm ? .3 : 1);
  if (Math.floor(phase + .5) !== lastBeat) { lastBeat = Math.floor(phase + .5); if (s > left.beat - vw * .6 && s < left.work) tick(lastBeat % 2); }
  world?.draw(dt, (now - born) / 1000, z);
});

function build(T) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
  const ren = new T.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: true, powerPreference: 'high-performance' });
  ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .5, 90), D = 24;
  const H = 2 * D * Math.tan(T.MathUtils.degToRad(14));
  let u = 1; // мировых единиц в одном пикселе

  /* студийный свет: тёмная комната с длинными софтбоксами, из неё и берётся блеск металла */
  {
    const room = new T.Scene(), pm = new T.PMREMGenerator(ren);
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x3d414b, side: T.BackSide })));
    const box = (x, y, z, w, h, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    box(0, 13, 4, 16, 5, 9); box(-13, 3, 6, 3, 14, 7); box(12, 5, 5, 2.4, 12, 8); box(5, -12, 7, 12, 2, 2.5); box(-5, 5, 14, 9, 5, 2.6); box(6, -3, 15, 6, 6, 1.1); box(13, -5, -4, 5, 5, 3, 0xffc9d4); box(-10, -6, 8, 2, 6, 3, 0xc9d8ff);
    scene.environment = pm.fromScene(room, .025).texture; pm.dispose();
  }
  const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(-4, 9, 10); scene.add(sun, sun.target);
  const rim = new T.PointLight(0xff2e63, 110, 40, 1.8); scene.add(rim);

  /* материалы */
  const perl = (() => { // перлаж: шлифовка платины кружками
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#888'; g.fillRect(0, 0, 256, 256);
    for (let y = -1; y < 6; y++) for (let x = -1; x < 6; x++) { const q = g.createRadialGradient(x * 51.2 + 26, y * 51.2 + 26, 2, x * 51.2 + 26, y * 51.2 + 26, 36); q.addColorStop(0, '#eee'); q.addColorStop(.9, '#555'); q.addColorStop(1, '#5550'); g.fillStyle = q; g.beginPath(); g.arc(x * 51.2 + 26, y * 51.2 + 26, 36, 0, TAU); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3.4, 3.4); return t;
  })();
  const metal = (color, roughness, o) => new T.MeshStandardMaterial({ color, metalness: 1, roughness, ...o });
  const M = {
    steel: metal(0xe4e8ef, .14), satin: metal(0xbfc5cf, .34), dark: metal(0x555b68, .2), plate: metal(0xaeb4bf, .4, { bumpMap: perl, bumpScale: .5 }),
    gold: metal(0xf0b35c, .2), blue: metal(0x1d4dff, .18), chain: metal(0xaab0bc, .16),
    ruby: new T.MeshPhysicalMaterial({ color: 0xc4002f, roughness: .08, metalness: .25, clearcoat: 1, emissive: 0x8c0018, emissiveIntensity: .3 }),
  };

  /* заготовки */
  const ext = (shape, d, bevel = .012, seg = 20) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -d / 2); return g; };
  const poly = (pts, S = T.Shape) => new S(pts.map(p => new T.Vector2(p[0], p[1])));
  const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  const disc = (S, x, y, r) => { const p = new S(); p.absarc(x, y, r, 0, TAU, false); return p; };
  function spokes(shape, n, r0, r1, w) { // окна между спицами
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, p = [], k0 = w / r0 / 2, k1 = w / r1 / 2;
      for (let j = 0; j <= 14; j++) p.push(at(r1, mix(a + k1, b - k1, j / 14)));
      for (let j = 14; j >= 0; j--) p.push(at(r0, mix(a + k0, b - k0, j / 14)));
      shape.holes.push(poly(p, T.Path));
    }
  }
  function gear(r, n, h, d, k = 5) {
    const p = [];
    for (let i = 0; i < n; i++) for (const [f, q] of [[0, 0], [.18, 0], [.3, .75], [.42, 1], [.58, 1], [.7, .75], [.82, 0]]) p.push(at(r - h + h * q, (i + f) / n * TAU));
    const sh = poly(p); if (k) spokes(sh, k, r * .24, (r - h) * .84, r * .11); return ext(sh, d, Math.min(.01, h * .2));
  }
  function escape(r, d) { // 15 зубьев с наклоном, как у настоящего анкерного колеса
    const p = [], n = 15, q = TAU / n;
    for (let i = 0; i < n; i++) { const a = i * q; p.push(at(r * .74, a - q * .62), at(r * .76, a - q * .3), at(r * .985, a - q * .1), at(r, a), at(r * .95, a + q * .03), at(r * .78, a + q * .02), at(r * .735, a + q * .1)); }
    const sh = poly(p); spokes(sh, 5, r * .2, r * .62, r * .09); return ext(sh, d, r * .008);
  }
  function ribbon(r0, r1, turns, w, d) {
    const a = [], b = [], n = turns * 40 | 0;
    for (let i = 0; i <= n; i++) { const t = i / n, r = mix(r0, r1, t), f = t * turns * TAU; a.push(at(r + w / 2, f)); b.unshift(at(r - w / 2, f)); }
    return ext(poly([...a, ...b]), d, 0);
  }
  const lathe = (pts, n = 72) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n); g.rotateX(Math.PI / 2); return g; };
  const tube = (r0, r1, z0, z1, b = .02) => lathe([[r0, z0 + b], [r0 + b, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0 + b, z1], [r0, z1 - b], [r0, z0 + b]], 96);
  const jewelG = lathe([[.012, -.02], [.05, -.03], [.06, -.015], [.06, .02], [.05, .032], [.03, .03], [.012, .012], [.012, -.02]], 28);
  const screwG = (() => { const sh = disc(T.Shape, 0, 0, .05); sh.holes.push(poly([[-.042, -.007], [.042, -.007], [.042, .007], [-.042, .007]], T.Path)); return ext(sh, .03, .006); })();
  const ring = (r, t, n = 64) => new T.TorusGeometry(r, t, 12, n);

  /* механизм: шесть узлов. part() кладёт деталь в узел так, чтобы она могла лететь и крутиться отдельно */
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const flyers = [];
  const G = [[0, .1, 1.2], [-.4, .36, .42], [.28, .3, .46], [.36, -.4, .27], [-.2, -.42, .46], [0, 0, .92]].map(([x, y, r]) => { const o = new T.Group(), inner = new T.Group(); o.add(inner); inner.position.set(-x, -y, 0); scene.add(o); return { o, inner, c: V(x, y), r }; });
  function part(i, geo, mat, x = 0, y = 0, z = 0) {
    const f = new T.Group(), m = new T.Mesh(geo, mat); f.position.set(x, y, z); f.add(m); G[i].inner.add(f);
    const a = rnd() * TAU, r = 2.6 + rnd() * 2.6;
    flyers.push({ f, base: f.position.clone(), dir: V(Math.cos(a) * r, Math.sin(a) * r, (rnd() - .4) * 6), rot: V(rnd() * 7 - 3.5, rnd() * 7 - 3.5, rnd() * 7 - 3.5), d: rnd() * .7, z });
    return m;
  }
  // 0 корпус и платина
  part(0, tube(.95, 1.1, -.17, .17, .05), M.steel); part(0, tube(.9, .96, -.1, .1), M.gold);
  { const pl = disc(T.Shape, 0, 0, .91); for (const [x, y, r] of [[-.4, .36, .2], [.43, -.33, .1], [-.2, -.42, .27], [.28, .3, .08], [.62, .1, .1], [-.68, -.12, .09]]) pl.holes.push(disc(T.Path, x, y, r)); part(0, ext(pl, .05, .012, 48), M.plate, 0, 0, -.13); }
  { const g = gear(.13, 22, .018, .17, 0); g.rotateX(Math.PI / 2); part(0, g, M.gold, 0, 1.22, 0); part(0, new T.CylinderGeometry(.06, .07, .12, 24), M.steel, 0, 1.11, 0); part(0, new T.TorusGeometry(.2, .034, 12, 48), M.steel, 0, 1.38, 0); }
  // 1 барабан с пружиной
  const barrel = part(1, gear(.4, 64, .03, .05, 0), M.gold, -.4, .36, -.03);
  part(1, tube(.31, .345, 0, .1, .012), M.gold, -.4, .36, 0);
  const spring = part(1, ribbon(.07, .3, 8, .012, .075), M.blue, -.4, .36, .05); part(1, new T.CylinderGeometry(.065, .065, .15, 24).rotateX(Math.PI / 2), M.steel, -.4, .36, .05);
  // 2 колёса
  const train = [part(2, gear(.33, 60, .026, .03), M.gold, .1, .14, .03), part(2, gear(.24, 48, .024, .03), M.gold, .5, .32, .0), part(2, gear(.17, 36, .022, .03, 4), M.steel, .28, .56, .05)];
  for (const [x, y] of [[.1, .14], [.5, .32], [.28, .56]]) { part(2, gear(.055, 10, .016, .09, 0), M.steel, x, y, .08); part(2, new T.CylinderGeometry(.016, .016, .3, 12).rotateX(Math.PI / 2), M.steel, x, y, .05); }
  // ход: колесо, вилка, баланс; в часах и в большом разрезе одна и та же механика
  const HY = 1.1547, BY = 2.18;
  function forkShape() {
    const body = poly([[-.1, -.06], [-.3, -.1], [-.56, -.2], [-.63, -.33], [-.53, -.38], [-.44, -.27], [-.2, -.17], [0, -.15], [.2, -.17], [.44, -.27], [.53, -.38], [.63, -.33], [.56, -.2], [.3, -.1], [.1, -.06], [.055, .12], [.045, .62], [.14, .74], [.15, .9], [.085, .93], [.05, .8], [-.05, .8], [-.085, .93], [-.15, .9], [-.14, .74], [-.045, .62], [-.055, .12]]);
    body.holes.push(disc(T.Path, 0, 0, .05)); return body;
  }
  function stones(par) { for (const k of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(.13, .24, .15), M.ruby); b.position.set(k * .525, -.3, .0); b.rotation.z = -k * Math.PI / 6; par.add(b); } }
  const e0 = new T.Group(), k0 = .2; // маленький ход внутри часов
  const wheelS = part(3, escape(.2, .03), M.steel, .43, -.4, .04);
  const forkS = part(3, ext(forkShape(), .12, .012), M.gold, .43, -.4, .05); forkS.scale.setScalar(.2); stones(forkS);
  const ang = Math.atan2(-.42 + .4, -.2 - .43) - Math.PI / 2; forkS.parent.rotation.z = ang; { const f = flyers.at(-1), v = at(HY * .2, ang + Math.PI / 2); f.base.x += v[0]; f.base.y += v[1]; f.r0 = ang; }
  wheelS.parent.rotation.z = ang; flyers.at(-2).r0 = ang;
  part(3, new T.CylinderGeometry(.014, .014, .28, 12).rotateX(Math.PI / 2), M.steel, .43, -.4, .05);
  // 4 баланс
  function balance(r, d, screws) {
    const g = new T.Group(), sh = disc(T.Shape, 0, 0, r); spokes(sh, 3, r * .13, r * .86, r * .1); g.add(new T.Mesh(ext(sh, d, r * .02, 56), M.gold));
    for (let i = 0; i < screws; i++) { const a = (i + .5) / screws * TAU, c = new T.Mesh(new T.CylinderGeometry(r * .038, r * .038, r * .1, 12), i % 3 ? M.gold : M.blue); c.position.set(...at(r * 1.05, a), 0); c.rotation.z = a - Math.PI / 2; g.add(c); }
    return g;
  }
  const bal = part(4, new T.CylinderGeometry(.016, .016, .34, 12).rotateX(Math.PI / 2), M.steel, -.2, -.42, .12); const balG = balance(.37, .035, 12); bal.add(balG);
  const hair = part(4, ribbon(.05, .22, 9, .006, .02), M.blue, -.2, -.42, .18);
  // 5 мосты и камни
  function bridge(a, b, w, r) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), f = Math.atan2(dy, dx), p = [], q = Math.asin(w / r);
    for (let j = 0; j <= 20; j++) { const t = mix(q, TAU - q, j / 20); p.push(at(r, t)); }
    for (let j = 0; j <= 20; j++) { const t = mix(Math.PI + q, 3 * Math.PI - q, j / 20), v = at(r, t); p.push([v[0] + L, v[1]]); }
    const sh = poly(p); sh.holes.push(disc(T.Path, 0, 0, .05), disc(T.Path, L, 0, .05));
    const g = ext(sh, .045, .014); g.rotateZ(f); part(5, g, M.satin, a[0], a[1], .26);
    for (const c of [a, b]) part(5, jewelG, M.ruby, c[0], c[1], .28);
  }
  bridge([-.4, .36], [.28, .56], .035, .105); bridge([.1, .14], [.5, .32], .035, .1); bridge([-.2, -.42], [.43, -.4], .035, .11);
  for (const [x, y] of [[-.76, .3], [.78, .2], [-.72, -.42], [.72, -.5], [.06, .82], [.1, -.8], [-.6, .68], [-.02, -.08]]) { part(5, screwG, M.blue, x, y, -.03).rotation.z = rnd() * 3; }

  /* большой анкерный ход */
  const big = new T.Group(), bigIn = new T.Group(); scene.add(big); big.add(bigIn); bigIn.position.set(0, -1.05, 0);
  const wheelB = new T.Mesh(escape(1, .12), M.steel), forkB = new T.Group(), balB = balance(.98, .09, 14), hairB = new T.Mesh(ribbon(.14, .56, 9, .014, .06), M.blue), pinB = new T.Mesh(new T.CylinderGeometry(.045, .045, .2, 20).rotateX(Math.PI / 2), M.ruby);
  forkB.add(new T.Mesh(ext(forkShape(), .09, .018), M.gold)); stones(forkB); forkB.position.set(0, HY, .0);
  balB.position.set(0, BY, -.34); hairB.position.set(0, BY, -.52); pinB.position.set(0, -.19, .34); balB.add(pinB);
  { const roller = new T.Mesh(ext(disc(T.Shape, 0, 0, .26), .05, .012, 40), M.steel); roller.position.z = .2; balB.add(roller); }
  for (const [y, z, l] of [[0, 0, .5], [HY, 0, .4], [BY, -.3, .9]]) { const c = new T.Mesh(new T.CylinderGeometry(.045, .045, l, 20).rotateX(Math.PI / 2), M.steel); c.position.set(0, y, z); const j = new T.Mesh(jewelG, M.ruby); j.scale.setScalar(1.9); j.position.set(0, y, z + l / 2); bigIn.add(c, j); }
  bigIn.add(wheelB, forkB, balB, hairB);

  /* финальные часы с живым временем */
  const fin = new T.Group(); scene.add(fin); const body = new T.Group(); fin.add(body); body.position.y = -1.56;
  const dialC = document.createElement('canvas'); dialC.width = dialC.height = 1024; const dialT = new T.CanvasTexture(dialC); dialT.colorSpace = T.SRGBColorSpace; dialT.anisotropy = 8;
  function dial() {
    const g = dialC.getContext('2d'), R = 512; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 1024, 1024); g.translate(R, R); g.fillStyle = g.strokeStyle = '#11131a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; for (const r of [476, 446]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * TAU / 60); i % 5 ? g.fillRect(-1.5, -476, 3, 30) : g.fillRect(-6, -476, 12, 30); g.restore(); }
    g.font = '118px Oranienbaum, serif'; ['XII', 'I', 'II', 'III', 'IV', 'V', '', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { g.save(); g.rotate(i * TAU / 12); g.translate(0, -366); g.fillText(t, 0, 6); g.restore(); });
    g.font = '64px Oranienbaum, serif'; g.fillText('Анкер', 0, -170);
    g.beginPath(); g.arc(0, 268, 128, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.translate(0, 268); g.rotate(i * TAU / 12); g.fillRect(-2, -128, 4, i % 3 ? 14 : 26); g.restore(); }
    dialT.needsUpdate = true;
  }
  dial();
  const add = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); body.add(o); return o; };
  add(tube(.93, 1.1, -.2, .2, .07), M.steel); add(tube(.9, .96, -.02, .15, .015), M.gold); add(new T.CircleGeometry(.95, 72), new T.MeshStandardMaterial({ map: dialT, roughness: .35, metalness: 0, envMapIntensity: .55 }), 0, 0, .04);
  add(new T.SphereGeometry(2.2, 48, 16, 0, TAU, 0, .497).rotateX(-Math.PI / 2), M.steel, 0, 0, 1.75); // задняя крышка
  { const g = gear(.14, 24, .02, .18, 0); g.rotateX(Math.PI / 2); add(g, M.gold, 0, 1.23, 0); add(new T.CylinderGeometry(.07, .08, .12, 24), M.steel, 0, 1.11, 0); add(new T.TorusGeometry(.2, .036, 12, 48), M.steel, 0, 1.4, 0); }
  const hand = (l, w, z, m = M.blue) => { const sh = poly([[-w, -.12], [w, -.12], [w * .7, l * .6], [w * 2, l * .7], [0, l], [-w * 2, l * .7], [-w * .7, l * .6]]); const o = new T.Mesh(ext(sh, .012, .004), m); o.position.z = z; body.add(o); return o; };
  const hh = hand(.52, .026, .075), mh = hand(.8, .018, .1), sh = hand(.2, .008, .065, M.ruby); sh.position.y = -.497; add(new T.CylinderGeometry(.045, .045, .09, 24).rotateX(Math.PI / 2), M.gold, 0, 0, .09);
  const glass = add(new T.SphereGeometry(2.1, 48, 20, 0, TAU, 0, .46).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .1, roughness: .02, metalness: 0, envMapIntensity: 1.3, depthWrite: false }), 0, 0, -1.72);

  /* цепи: верле, звенья одним InstancedMesh */
  const PITCH = .4, WIRE = .1;
  const linkG = (() => {
    const L = PITCH + WIRE, W = .25, r = W / 2, h = L / 2 - r;
    class C extends T.Curve { getPoint(t, o = V()) { const q = Math.PI * r, P = 2 * q + 4 * h; let d = t * P; if (d < 2 * h) return o.set(-h + d, -r, 0); d -= 2 * h; if (d < q) return o.set(h + Math.sin(d / r) * r, -Math.cos(d / r) * r, 0); d -= q; if (d < 2 * h) return o.set(h - d, r, 0); d -= 2 * h; return o.set(-h - Math.sin(d / r) * r, Math.cos(d / r) * r, 0); } }
    return new T.TubeGeometry(new C(), 30, WIRE / 2, 8, true);
  })();
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), X = V(1), m4 = new T.Matrix4(), one = V(1, 1, 1), A = V(), B = V(), Cc = V();
  class Rope {
    constructor(n) { this.n = n; this.p = []; this.o = []; this.w = []; for (let i = 0; i <= n; i++) { this.p.push(V()); this.o.push(V()); this.w.push(1); } this.mesh = new T.InstancedMesh(linkG, M.chain, n); this.mesh.frustumCulled = false; scene.add(this.mesh); }
    step(g, hit) {
      const { p, o, w, n } = this;
      for (let i = 0; i <= n; i++) if (w[i]) { A.copy(p[i]).sub(o[i]).multiplyScalar(this.drag ?? .985); o[i].copy(p[i]); p[i].add(A); p[i].y -= g; if (hit) hit(p[i]); }
      for (let k = 0; k < 18; k++) for (let j = 0; j < n; j++) { const i = k & 1 ? n - 1 - j : j, a = p[i], b = p[i + 1]; A.copy(b).sub(a); const l = A.length() || 1e-4, W = w[i] + w[i + 1]; if (!W) continue; A.multiplyScalar((l - PITCH) / l / W); a.addScaledVector(A, w[i]); b.addScaledVector(A, -w[i + 1]); }
    }
    show() { const { p, n, mesh } = this; for (let i = 0; i < n; i++) { A.copy(p[i + 1]).sub(p[i]).normalize(); q1.setFromUnitVectors(X, A); q2.setFromAxisAngle(X, i % 2 ? .45 : .45 + Math.PI / 2); q1.multiply(q2); B.copy(p[i]).add(p[i + 1]).multiplyScalar(.5); m4.compose(B, q1, one); mesh.setMatrixAt(i, m4); } mesh.instanceMatrix.needsUpdate = true; }
    free() { scene.remove(this.mesh); this.mesh.dispose(); }
  }
  let rope, tail, pins = [], nails = [];
  const wx = px => (px - vw / 2) * u, wy = py => (vh / 2 - py) * u;
  const slotAt = (k, v) => v.set(wx(slots[k].x), wy(slots[k].y), 0);

  /* винты и камни, парящие в глубине */
  const dust = new T.InstancedMesh(screwG, M.blue, 12), dustR = new T.InstancedMesh(jewelG, M.ruby, 8), motes = []; dust.frustumCulled = dustR.frustumCulled = false; scene.add(dust, dustR);
  for (let i = 0; i < 20; i++) motes.push({ x: (i * 7 % 20 + rnd() * .7) / 20, y: (i % 2 ? 1 : -1) * mix(.31, .46, rnd()), z: -4 - rnd() * 16, a: rnd() * TAU, b: rnd() * TAU, k: .5 + rnd() * .8, s: 2 + rnd() * 3.5 });

  let sz = {}, P0 = V(), W0 = 0, L0 = 0, nailG = screwG;
  const Wq = new T.Quaternion(), eul = new T.Euler(), bow = V();
  function fit() {
    ren.setPixelRatio(Math.min(devicePixelRatio, vw < 760 ? 2 : 1.75)); ren.setSize(vw, vh, false);
    cam.aspect = vw / vh; cam.updateProjectionMatrix(); u = H / vh;
    const key = vw + 'x' + vh; if (sz.key === key) return; 
    const S = Math.min(slots.watch.w, slots.watch.h) * u; W0 = S / 2.75; slotAt('watch', P0); P0.y -= W0 * .16;
    sz = { key, beat: Math.min(slots.beat.w * u / 4.5, slots.beat.h * u / 2.5), end: Math.min(slots.end.h * u / 2.5, slots.end.w * u / 2.35) };
    // гвозди, на которых висит цепь: между узлами, попеременно сверху и снизу
    nails.forEach(n => scene.remove(n)); nails = []; pins = [];
    const pin = (px, py, z) => pins.push(V(wx(px), wy(py), z));
    const mob = vw < 760;
    pin(vw * 1.02, vh * (mob ? .2 : .37), -1.6);
    for (let i = 0; i < 5; i++) pin((slots['p' + i].x + slots['p' + (i + 1)].x) / 2, vh * (i % 2 ? .24 : .34), -2.2);
    pin(left.beat - vw * .03, vh * .13, -2.2); pin(left.beat + vw * .5, vh * .1, -2.6); pin(left.work - vw * .06, vh * .1, -2.2); pin(left.work + vw * .5, vh * .09, -2.6); pin(left.end - vw * .06, vh * .11, -2.2); pin(left.end + vw * .4, -vh * .2, -2);
    for (const v of pins.slice(0, -1)) { const n = new T.Group(), c = new T.Mesh(nailG, M.blue); c.scale.setScalar(5); c.position.z = .25; n.add(c); n.position.copy(v); n.rotation.z = rnd() * 3; scene.add(n); nails.push(n); }
    rope?.free(); tail?.free();
    bow.set(P0.x, P0.y + W0 * 1.55, 0);
    const pts = [bow.clone(), ...pins], cnt = pts.slice(1).map((b, i) => Math.ceil(pts[i].distanceTo(b) * (!i ? 1.16 : i < 7 ? 1.09 : 1.012) / PITCH)), n = cnt.reduce((a, b) => a + b);
    rope = new Rope(n); let k = 0; cnt.forEach((c, i) => { for (let j = 0; j <= c; j++) { rope.p[k + j].lerpVectors(pts[i], pts[i + 1], j / c); rope.p[k + j].y -= Math.sin(j / c * Math.PI) * 1.2; } k += c; rope.w[k] = 0; rope.pinAt ??= []; rope.pinAt.push([k, pts[i + 1]]); }); rope.w[0] = 0;
    rope.p.forEach((v, i) => rope.o[i].copy(v)); for (let i = 0; i < 160; i++) rope.step(.0028);
    // подвес финальных часов
    const E = slotAt('end', V()), top = H / 2 + 1.2, attach = E.y + sz.end * 1.42; E.y = attach; const m = Math.max(5, Math.round((top - attach) / PITCH));
    tail = new Rope(m); tail.drag = .994; tail.home = E; for (let i = 0; i <= m; i++) { tail.p[i].set(E.x, attach + (m - i) * PITCH, 0); tail.o[i].copy(tail.p[i]); } tail.w[0] = 0; tail.w[m] = .04;
  }
  let hover = 0, twist = 0, twistV = 0, acc = 0, px = 0, py = 0, kick = 0; $('swing').onclick = () => kick = 1;
  const mouse = V(), mouse0 = V(), mv = V(), from = V(), to = V(), qa = new T.Quaternion(), qb = new T.Quaternion();

  function draw(dt, t, [za, zb]) {
    cam.position.set(s * u, 0, D); cam.updateMatrixWorld();
    sun.position.set(s * u - 4, 9, 10); sun.target.position.set(s * u, 0, 0); sun.target.updateMatrixWorld();
    rim.intensity = mix(110, 18, zb); rim.position.set(s * u + 7, -3, 5); rim.color.setRGB(1, mix(.1, .45, za * (1 - zb)), mix(.28, 1, za * (1 - zb)));
    mouse0.copy(mouse); mouse.set(wx(ptr.x + s), wy(ptr.y), 0); mv.copy(mouse).sub(mouse0); const mvl = mv.length(); if (mvl > .8) mv.multiplyScalar(.8 / mvl);
    px += ((ptr.in ? ptr.x / vw - .5 : 0) - px) * (1 - Math.exp(-dt * 5)); py += ((ptr.in ? ptr.y / vh - .5 : 0) - py) * (1 - Math.exp(-dt * 5));
    const live = calm ? 0 : t, VW = vw * u, X0 = s * u;

    // ход
    const n = Math.floor(phase + .5), f = phase + .5 - n, sw = .5 + Math.sign(f - .5) * .5; // 0..1 внутри удара
    const flip = smooth(f / .16), side = n % 2 ? 1 : -1, lean = mix(-side, side, flip) * .15, turn = -(n - 1 + flip) * Math.PI / 15, bt = Math.sin(phase * Math.PI) * 4.2;
    wheelB.rotation.z = turn + Math.PI / 30 * 3; forkB.rotation.z = lean; balB.rotation.z = bt; hairB.rotation.z = bt * .1; hairB.scale.setScalar(1 - bt * .022);
    wheelS.rotation.z = turn; forkS.rotation.z = lean; bal.rotation.z = bt; hair.scale.set(1 - bt * .02, 1 - bt * .02, 1);
    barrel.rotation.z = live * .05; spring.rotation.z = live * .05; train[0].rotation.z = -live * .12; train[1].rotation.z = live * .3; train[2].rotation.z = -live * .7;

    // полёт деталей к сборке и раздвигание под курсором
    const near = ptr.in && !ptr.grab && Math.hypot(mouse.x - P0.x, mouse.y - P0.y) < W0 * 1.15 && s < vw * .5; hover += ((near ? 1 : 0) - hover) * (1 - Math.exp(-dt * 4));
    for (const p of flyers) { const k = calm ? 1 : 1 - Math.pow(1 - clamp((t - .1 - p.d) / 1.9), 4), o = 1 - k; p.f.position.copy(p.base).addScaledVector(p.dir, o * 1.5); p.f.position.z += p.z * hover * 2.4; p.f.rotation.set(p.rot.x * o, p.rot.y * o, (p.r0 || 0) + p.rot.z * o); }
    eul.set(-.32 + py * .7, -.42 + px * 1.1 + Math.sin(live * .5) * .06, .1); Wq.setFromEuler(eul);

    // разборка по узлам
    G.forEach((g, i) => {
      const k = 'p' + i, S = Math.min(slots[k].w, slots[k].h) * u / 2;
      const q = smooth((s - vw * .06) / (slots[k].x - vw * .7 - vw * .06));
      from.copy(g.c).multiplyScalar(W0).applyQuaternion(Wq).add(P0); slotAt(k, to); if (!i) to.y -= S * .1;
      g.o.position.lerpVectors(from, to, q); g.o.position.z -= Math.sin(q * Math.PI) * (8 + i * 2); g.o.position.y += Math.sin(q * Math.PI) * (vw < 760 ? 1 + i * .55 : i % 2 ? 1.6 : -1.2);
      const ph = (X0 - to.x) / VW; eul.set(-.34 + py * .6, -.62 + ph * .9 + px * .8 + Math.sin(live * .6 + i) * .12, .12); qb.setFromEuler(eul); g.o.quaternion.slerpQuaternions(Wq, qb, q);
      if (!calm) { eul.set(Math.sin(q * Math.PI) * 1.2, Math.sin(q * Math.PI) * 2.4, 0); g.o.quaternion.multiply(qa.setFromEuler(eul)); }
      g.o.scale.setScalar(mix(W0, S / g.r * .96, q)); g.o.visible = Math.abs(g.o.position.x - X0) < VW * 1.3;
    });

    // большой ход
    slotAt('beat', big.position); big.scale.setScalar(sz.beat); big.rotation.set(-.3 + py * .5, -.28 + px * .8 + (X0 - big.position.x) / VW * .5, -Math.PI / 2 + .1); big.visible = Math.abs(big.position.x - X0) < VW * 1.3;

    // цепи
    const c0 = G[0]; bow.set(0, 1.38 - c0.c.y + .1, 0).applyQuaternion(c0.o.quaternion).multiplyScalar(c0.o.scale.x).add(c0.o.position);
    const R = vw < 760 ? 0 : 1.1, hit = ptr.in && !ptr.grab && mvl > .002 ? p => { const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy); if (d < R) { const k = (1 - d / R) * .55; p.x += mv.x * k; p.y += mv.y * k; p.z += k * .05; } } : null;
    acc = Math.min(acc + dt, .05);
    while (acc >= 1 / 90) {
      acc -= 1 / 90;
      if (!(calm && t > 1)) { rope.p[0].lerp(bow, .5); rope.step(.0028, hit); }
      const e = tail.p[tail.n], eo = tail.o[tail.n], bx = e.x;
      if (ptr.grab) { const reach = (tail.n) * PITCH * .985; Cc.set(mouse.x, mouse.y + sz.end * 1.3, 0).sub(tail.p[0]); if (Cc.length() > reach) Cc.setLength(reach); Cc.y = Math.min(Cc.y, -reach * .35); e.lerp(Cc.add(tail.p[0]), .16); }
      if (kick) { eo.x += kick * .24; twistV += 3.4; kick = 0; }
      tail.step(.0042);
      twistV += (e.x - bx) * .5 - twist * .02; twistV *= .985; twist += twistV / 90 * 6;
    }
    rope.show(); tail.show();
    const e = tail.p[tail.n], pr = tail.p[Math.max(0, tail.n - 3)];
    fin.position.set(e.x, e.y + PITCH * .2, 0); fin.scale.setScalar(sz.end); fin.rotation.set(-.08 + py * .25, clamp(twist, -1.1, 1.1) - .16 + px * .4, Math.atan2(e.x - pr.x, pr.y - e.y)); fin.visible = Math.abs(e.x - X0) < VW * 1.3; tail.mesh.visible = fin.visible;
    const d = new Date(), sec = d.getSeconds() + Math.floor(d.getMilliseconds() / 200) / 5, min = d.getMinutes() + sec / 60; hh.rotation.z = -(d.getHours() % 12 + min / 60) / 12 * TAU; mh.rotation.z = -min / 60 * TAU; sh.rotation.z = -sec / 60 * TAU;

    // винты в глубине: бесконечная полоса вокруг камеры
    motes.forEach((m, i) => { const w = VW * 1.9 + 6, x = (((m.x * w - X0) % w) + w) % w - w / 2 + X0; eul.set(m.a + live * .2 * m.k, m.b + live * .3 * m.k, 0); B.set(x, m.y * H * 1.7 + Math.sin(live * .4 * m.k + m.a) * .3, m.z); m4.compose(B, q1.setFromEuler(eul), A.setScalar(m.s * smooth(t - .2) * (vw < 760 ? .55 : 1))); i < 12 ? dust.setMatrixAt(i, m4) : dustR.setMatrixAt(i - 12, m4); });
    dust.instanceMatrix.needsUpdate = dustR.instanceMatrix.needsUpdate = true;
    ren.render(scene, cam);
  }
  return { fit, draw, dial };
}
