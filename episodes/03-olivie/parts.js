// Детали выпуска 3. Начало координат: середина двора, там стоит ванна.
import { THREE, mat, glow, metal, box, cyl, cylX, cylZ, sph, cap, tor, grp, at, sign, canvasTex, rnd, clamp, PAL } from '/src/kit.js';
import { colored, firGeo } from '/src/world.js';
const P = PAL, M = metal('#d5dcea'), D = mat(P.dark), RED = mat('#e8382c', { roughness: 0.45 }), WHITE = mat('#ffffff', { roughness: 0.25 });
export const MAYO = '#fff3cd', FOOD = ['#ffe79a', '#ff8f98', '#ff8a2a', '#fffaf0', '#5fae3f', '#ffe79a', '#ff8f98', '#ffd9a0'];

// ---------- ванна ----------
export function tub() {
  const shape = (r, m, side) => { const g = new THREE.SphereGeometry(1, 56, 20, 0, 6.2832, Math.PI / 2, Math.PI / 2), p = g.attributes.position, e = (v, q) => Math.sign(v) * Math.abs(v) ** q; for (let i = 0; i < p.count; i++) { const y = -p.getY(i), h = Math.sqrt(Math.max(0, 1 - y * y)) ** 0.42, a = Math.atan2(p.getZ(i), p.getX(i)), c = e(Math.cos(a), 0.8), s = e(Math.sin(a), 0.8); p.setXYZ(i, c * h * r[0], -y * r[1], s * h * r[2]); } g.computeVertexNormals(); const o = new THREE.Mesh(g, mat(m, { roughness: 0.2, side })); o.castShadow = o.receiveShadow = true; return o; };
  const g = grp(), b = grp(shape([1.32, 0.7, 0.68], '#2fa8ff', THREE.FrontSide), shape([1.25, 0.62, 0.61], '#ffffff', THREE.BackSide)); const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832, e = (v) => Math.sign(v) * Math.abs(v) ** 0.8; pts.push(new THREE.Vector3(e(Math.cos(a)) * 1.3, 0, e(Math.sin(a)) * 0.66)); }
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 90, 0.065, 12, true), WHITE); rim.castShadow = true; b.add(rim); b.position.y = 0.86; g.add(b);
  [[-0.85, 0.4], [0.85, 0.4], [-0.85, -0.4], [0.85, -0.4]].forEach(([x, z]) => g.add(sph(0.1, mat('#ffc62e', { metalness: 0.6, roughness: 0.3 }), x, 0.1, z), cyl(0.09, 0.05, 0.2, mat('#ffc62e', { metalness: 0.6, roughness: 0.3 }), x, 0.12, z)));
  g.add(cyl(0.04, 0.04, 0.36, M, 1.36, 0.86, 0), cylX(0.035, 0.3, M, 1.23, 1.22, 0), sph(0.05, '#e8382c', 1.36, 1.26, 0.1), sph(0.05, '#2f6bff', 1.36, 1.26, -0.1)); return g;
}
export const TUBY = 0.86;

// ---------- салат: россыпь кубиков и горошин ----------
export function salad(n, peas) { // кубики и горох одной кучей, координаты задаёт сцена
  const cube = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.55 }), n), pea = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshStandardMaterial({ color: '#63cf2e', roughness: 0.35 }), peas);
  for (let i = 0; i < n; i++) cube.setColorAt(i, new THREE.Color(FOOD[i % 8])); [cube, pea].forEach((I) => { I.frustumCulled = false; I.castShadow = I.receiveShadow = true; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }); return { cube, pea };
}
export const creamM = (c = MAYO, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, ...o });

// ---------- стол нарезки ----------
export function table() {
  const g = grp(box(1.5, 0.08, 0.75, '#fff1d6', 0, 0.72, 0, 0.02), box(1.0, 0.05, 0.5, '#c98b52', 0.1, 0.8, 0.02, 0.02)); [[-0.65, 0.28], [0.65, 0.28], [-0.65, -0.28], [0.65, -0.28]].forEach(([x, z]) => g.add(cyl(0.04, 0.04, 0.72, '#e8492c', x, 0, z)));
  for (let i = 0; i < 6; i++) { g.add(box(0.255, 0.14, 0.01, i % 2 ? '#ffffff' : '#e8492c', -0.625 + i * 0.25, 0.6, 0.375, 0)); } g.add(at(sausage(0.75), -0.1, 0.93, -0.14, 0.15), sph(0.12, '#d9a860', 0.42, 0.95, -0.08, 1.25, 0.9, 1), sph(0.11, '#d9a860', 0.52, 0.93, 0.12, 1.2, 0.9, 1), at(carrot(), -0.55, 0.84, 0.12, 0.4)); return g;
}
export function sausage(L = 1.0) { const m = mat('#f0707c', { roughness: 0.4 }); const g = grp(cylX(0.13, L, m), sph(0.13, m, L / 2, 0, 0, 0.6, 1, 1), sph(0.13, m, -L / 2, 0, 0, 0.6, 1, 1), sph(0.045, '#ffffff', L / 2 + 0.09, 0, 0), sph(0.045, '#ffffff', -L / 2 - 0.09, 0, 0)); return g; }
export function carrot() { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 14).rotateZ(-Math.PI / 2), mat('#ff8a2a', { roughness: 0.6 })); c.castShadow = true; return grp(c, ...[0, 1, 2].map((i) => { const q = cap(0.018, 0.14, '#4fae3a', -0.28, 0, (i - 1) * 0.04); q.rotation.z = 1.5 + (i - 1) * 0.3; return q; })); }
export function knife() { return grp(box(0.035, 0.05, 0.16, '#22222c', 0, 0, 0.0, 0.015), box(0.012, 0.11, 0.34, metal('#f2f6ff'), 0, -0.04, 0.24, 0.004)); }
export function spoon(c = '#d5dcea') { const m = metal(c); return grp(cyl(0.02, 0.026, 0.7, m, 0, -0.05, 0), sph(0.13, m, 0, 0.74, 0.02, 0.85, 1.2, 0.35)); }
export function basin() { // эмалированный таз бабушки
  const o = new THREE.Mesh(new THREE.LatheGeometry([[0.0001, 0], [0.42, 0], [0.62, 0.34], [0.68, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)), 40), mat('#ffffff', { roughness: 0.2, side: THREE.DoubleSide })); o.castShadow = true; const r = tor(0.67, 0.03, mat('#2f6bff'), 0, 0.36, 0); r.rotation.x = Math.PI / 2; return grp(o, r, ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047 + 0.3; return sph(0.06, ['#e8382c', '#ffb52e'][i % 2], Math.cos(a) * 0.55, 0.19, Math.sin(a) * 0.55, 1, 1, 1); })); }

// ---------- бетономешалка: барабан сзади (к ванне), кабина справа ----------
export function mixer() {
  const g = grp(), or = mat('#ff8a1f', { roughness: 0.4 }), fr = mat('#2b3357', { metalness: 0.4, roughness: 0.5 }); g.add(box(7.0, 0.26, 1.1, fr, 0.1, 0.72, 0, 0.04), box(7.0, 0.07, 1.16, P.yellow, 0.1, 0.95, 0, 0.02));
  g.add(box(1.7, 1.75, 2.0, or, 3.1, 0.78, 0, 0.18), box(1.74, 0.13, 2.04, '#fff1d6', 3.1, 1.35, 0, 0.04), box(1.2, 0.68, 2.03, mat('#9fd8ff', { roughness: 0.1, metalness: 0.2 }), 3.2, 1.62, 0, 0.06), box(0.05, 0.7, 1.7, mat('#9fd8ff', { roughness: 0.1 }), 3.94, 1.62, 0, 0.02), box(1.55, 0.14, 1.85, mat('#eaf2ff'), 3.05, 2.5, 0, 0.07), box(0.2, 0.24, 2.05, M, 3.98, 0.62, 0, 0.05)); [0.7, -0.7].forEach((z) => g.add(cylX(0.14, 0.1, glow('#fff0c0', 4), 3.96, 1.12, z)));
  g.add(at(sign('САЛАТОВОЗ', 1.45, 0.3, { bg: '#ff8a1f', fg: '#ffffff', glowK: 0.5, size: 0.7 }), 3.1, 0.98, 1.0)); const beac = [0.45, -0.45].map((z) => { const m = new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ff9a1f', emissiveIntensity: 3 }); g.add(sph(0.12, m, 3.3, 2.72, z)); return m; });
  const wheels = [-2.6, -1.65, 2.75].flatMap((x) => [0.86, -0.86].map((z) => { const w = grp(cylZ(0.5, 0.36, mat('#191a22', { roughness: 0.95 }), 0, 0, 0, 30), cylZ(0.27, 0.38, M, 0, 0, 0)); for (let i = 0; i < 5; i++) w.add(cylZ(0.04, 0.42, D, Math.cos(i * 1.257) * 0.18, Math.sin(i * 1.257) * 0.18, 0, 8)); w.position.set(x, 0.5, z); g.add(w); return w; }));
  const st = canvasTex(512, 256, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#e8382c'; for (let k = -3; k < 7; k++) { c.beginPath(); c.moveTo(k * 128, 0); c.lineTo(k * 128 + 64, 0); c.lineTo(k * 128 + 320, 256); c.lineTo(k * 128 + 256, 256); c.closePath(); c.fill(); } }); st.wrapS = THREE.RepeatWrapping;
  const prof = [[0.5, -2.2], [0.62, -1.9], [1.05, -0.9], [1.28, 0.1], [1.22, 1.0], [0.85, 1.75], [0.2, 1.95]].map(([r, y]) => new THREE.Vector2(r, y)), dr = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(30), 48), new THREE.MeshStandardMaterial({ map: st, roughness: 0.35, side: THREE.DoubleSide })); dr.castShadow = true;
  const spin = grp(dr), mouth = tor(0.52, 0.06, M, 0, -2.2, 0); mouth.rotation.x = Math.PI / 2; spin.add(mouth); const lay = grp(spin); lay.rotation.z = -Math.PI / 2; const tilt = grp(lay); tilt.rotation.z = -0.27; tilt.position.set(-0.35, 2.32, 0); g.add(tilt);
  g.add(box(0.16, 1.7, 1.3, fr, -2.35, 0.9, 0, 0.03), box(0.16, 0.8, 1.2, fr, 1.45, 0.9, 0, 0.03)); const hop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.34, 0.6, 26, 1, true), mat('#ffbf1f', { side: THREE.DoubleSide, roughness: 0.4 })); hop.position.set(-2.75, 3.65, 0); hop.castShadow = true; g.add(hop, tor(0.72, 0.04, M, -2.75, 3.95, 0).rotateX(Math.PI / 2));
  const ch = grp(box(1.9, 0.05, 0.6, '#ffbf1f', -0.95, 0, 0, 0.01), box(1.9, 0.26, 0.05, '#ffbf1f', -0.95, 0, 0.3, 0.01), box(1.9, 0.26, 0.05, '#ffbf1f', -0.95, 0, -0.3, 0.01)); ch.position.set(-2.55, 2.4, 0); ch.rotation.z = 0.5; g.add(ch); g.userData = { spin, wheels, beac }; return g;
}
export function bucket() { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.7, 28, 1, true), mat('#38b6ff', { side: THREE.DoubleSide, roughness: 0.3 })); o.castShadow = true; const g = grp(o, cyl(0.3, 0.3, 0.03, '#38b6ff', 0, -0.35, 0), tor(0.42, 0.03, M, 0, 0.35, 0).rotateX(Math.PI / 2), at(sign('ГОРОШЕК', 0.5, 0.17, { bg: '#ffffff', fg: '#2f9e3a', size: 0.7 }), 0, -0.12, 0.37)); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.36 * Math.sqrt(i / 40); g.add(sph(0.075, mat('#63cf2e', { roughness: 0.35 }), Math.cos(a) * r, 0.36 + 0.09 * (1 - r / 0.36), Math.sin(a) * r)); } return g; }

// ---------- башня с майонезом ----------
export const TW = { h: 2.7, H: 2.35, R: 1.2 };
export function tower() {
  const g = grp(), leg = mat('#ff5a3c', { roughness: 0.5 }), { h, H, R } = TW; [[-0.85, 0.85], [0.85, 0.85], [-0.85, -0.85], [0.85, -0.85]].forEach(([x, z]) => g.add(cyl(0.09, 0.11, h, leg, x, 0, z))); [0.9, 1.8].forEach((y) => { [-0.85, 0.85].forEach((z) => g.add(box(1.7, 0.08, 0.06, leg, 0, y, z, 0.01))); [-0.85, 0.85].forEach((x) => g.add(box(0.06, 0.08, 1.7, leg, x, y, 0, 0.01))); });
  g.add(cyl(1.3, 1.3, 0.14, leg, 0, h - 0.1, 0, 40), cyl(R, R, H, mat(MAYO, { roughness: 0.25 }), 0, h, 0, 48), cyl(R + 0.03, R + 0.03, 0.16, '#2f6bff', 0, h + 0.12, 0, 48), cyl(R + 0.03, R + 0.03, 0.16, '#2f6bff', 0, h + H - 0.3, 0, 48), cyl(0.5, R + 0.02, 0.42, '#2f6bff', 0, h + H, 0, 48), cyl(0.3, 0.3, 0.2, '#e8382c', 0, h + H + 0.42, 0, 28));
  const lab = canvasTex(1024, 384, (c, w, H2) => { c.fillStyle = MAYO; c.fillRect(0, 0, w, H2); c.fillStyle = '#2f6bff'; c.beginPath(); c.ellipse(512, 192, 420, 165, 0, 0, 7); c.fill(); c.strokeStyle = '#ffd34a'; c.lineWidth = 12; c.stroke(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 122px Montserrat'; c.fillText('МАЙОНЕЗ', 512, 165); c.fillStyle = '#ffd34a'; c.font = '800 54px Montserrat'; c.fillText('10 ТОНН', 512, 268); });
  const ar = 2.15, l = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 1.42, 40, 1, true, -ar / 2, ar), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.4, emissive: '#ffffff', emissiveMap: lab, emissiveIntensity: 0.3 })); l.position.y = h + H / 2 - 0.02; l.rotation.y = 0.22; g.add(l); return g;
}
export function pipes() { // от бака вниз и к ванне; координаты от основания башни
  const m = mat('#3f7dff', { roughness: 0.3, metalness: 0.2 }), g = grp(cyl(0.13, 0.13, 1.05, m, 0.0, 1.75, 0.55), sph(0.15, m, 0, 1.75, 0.55), cylX(0.13, 3.0, m, 1.5, 1.75, 0.55)); [0.02, 1.2, 2.4].forEach((x) => g.add(cylX(0.18, 0.08, M, x + 0.2, 1.75, 0.55))); g.add(sph(0.15, m, 3.0, 1.75, 0.55), cyl(0.13, 0.13, 0.14, m, 3.0, 1.6, 0.55), cyl(0.18, 0.18, 0.06, M, 3.0, 1.56, 0.55), cylZ(0.09, 0.3, M, 0.75, 1.75, 0.75)); return g;
}
export function valve() { const g = grp(tor(0.3, 0.05, RED), cylZ(0.07, 0.12, D)); for (let i = 0; i < 3; i++) { const h = grp(box(0.05, 0.56, 0.04, RED, 0, -0.28, 0, 0.01)); h.rotation.z = (i * Math.PI) / 3; g.add(h); } return g; }

// ---------- бассейн, он же каток ----------
export const POOL = { a: 6.3, b: 3.5, r: 1.7, L: 0.98 };
export function rim(s) { // точка бортика по доле периметра: x, z, угол наружу
  const { a, b, r } = POOL, A = 2 * (a - r), B = 2 * (b - r), q = (Math.PI * r) / 2, T = 2 * (A + B) + 4 * q; let d = (((s % 1) + 1) % 1) * T; const cx = a - r, cz = b - r;
  const seg = [[A, (k) => [-cx + k * A, b, 0]], [q, (k) => { const u = (k * Math.PI) / 2; return [cx + r * Math.sin(u), cz + r * Math.cos(u), u]; }], [B, (k) => [a, cz - k * B, Math.PI / 2]], [q, (k) => { const u = (k * Math.PI) / 2; return [cx + r * Math.cos(u), -cz - r * Math.sin(u), Math.PI / 2 + u]; }], [A, (k) => [cx - k * A, -b, Math.PI]], [q, (k) => { const u = (k * Math.PI) / 2; return [-cx - r * Math.sin(u), -cz - r * Math.cos(u), Math.PI + u]; }], [B, (k) => [-a, -cz + k * B, Math.PI * 1.5]], [q, (k) => { const u = (k * Math.PI) / 2; return [-cx - r * Math.cos(u), cz + r * Math.sin(u), Math.PI * 1.5 + u]; }]];
  for (const [len, f] of seg) { if (d <= len) return f(d / len); d -= len; } return seg[0][1](0);
}
export const NB = 36;
export function boards() { const { a, b, r } = POOL, T = 4 * (a - r + b - r) + 2 * Math.PI * r, w = T / NB + 0.015; return Array.from({ length: NB }, (_, i) => { const [x, z, u] = rim((i + 0.5) / NB), g = grp(box(w, 1.1, 0.13, '#ffffff', 0, 0, 0.05, 0.02), box(w, 0.16, 0.15, '#ffd34a', 0, 0.02, 0.05, 0.01), box(w, 0.1, 0.15, '#e8382c', 0, 0.62, 0.05, 0.01), box(w + 0.01, 0.1, 0.26, '#2f6bff', 0, 1.08, 0.05, 0.03)); return at(g, x, 0, z, u); }); }
export function surface(m) { // решётка, вписанная в скруглённый прямоугольник
  const { a, b, r } = POOL, g = new THREE.PlaneGeometry(2 * a, 2 * b, 64, 36).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), dx = Math.abs(x) - (a - r), dz = Math.abs(z) - (b - r); if (dx > 0 && dz > 0) { const d = Math.hypot(dx, dz); if (d > r) { p.setX(i, Math.sign(x) * (a - r + (dx / d) * r)); p.setZ(i, Math.sign(z) * (b - r + (dz / d) * r)); } } } const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}
export const SLIDE = new THREE.CatmullRomCurve3([[7.7, 3.75, -3.3], [6.4, 3.45, -3.4], [4.9, 2.75, -2.7], [4.5, 2.1, -1.3], [3.6, 1.6, -0.2], [2.3, 1.28, 0.2]].map((q) => new THREE.Vector3(...q)));
export function slide() {
  const n = 60, k = 14, R = 0.52, v = [], ix = [], g = grp(); for (let i = 0; i <= n; i++) { const c = SLIDE.getPointAt(i / n), t = SLIDE.getTangentAt(i / n), s = new THREE.Vector3(-t.z, 0, t.x).normalize(), up = new THREE.Vector3().crossVectors(s, t).normalize(); if (up.y < 0) up.negate(); for (let j = 0; j <= k; j++) { const a = Math.PI * (j / k), x = -Math.cos(a) * R, y = -Math.sin(a) * R * 0.8 + 0.12; v.push(c.x + s.x * x + up.x * y, c.y + s.y * x + up.y * y, c.z + s.z * x + up.z * y); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = i * (k + 1) + j, w = q + k + 1; ix.push(q, w, q + 1, q + 1, w, w + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(ix); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); const o = new THREE.Mesh(geo, mat('#ff4f8b', { side: THREE.DoubleSide, roughness: 0.3 })); o.castShadow = o.receiveShadow = true; g.add(o);
  const b = mat('#ffd34a', { roughness: 0.4 }); [[7.4, -2.85], [8.6, -2.85], [7.4, -3.95], [8.6, -3.95]].forEach(([x, z]) => g.add(cyl(0.07, 0.07, 4.6, b, x, 0, z))); g.add(box(1.4, 0.1, 1.3, b, 8.0, 3.45, -3.4, 0.03), box(1.5, 0.12, 1.4, RED, 8.0, 4.6, -3.4, 0.05)); for (let y = 0.3; y < 3.4; y += 0.36) g.add(box(0.05, 0.05, 0.9, M, 8.62, y, -3.4, 0.01)); [[0.45, 0], [0.72, 0]].forEach(([u]) => { const c = SLIDE.getPointAt(u); g.add(cyl(0.05, 0.05, c.y - 0.4, b, c.x, 0, c.z)); }); return g;
}
export function board5() { return grp(box(2.1, 0.09, 0.62, '#38b6ff', 1.05, 0, 0, 0.03), box(0.5, 0.012, 0.6, '#ffffff', 1.8, 0.088, 0, 0), box(0.5, 0.35, 0.7, RED, 0.1, -0.3, 0, 0.04)); }
export function ring(i) { const g = grp(); for (let k = 0; k < 8; k++) { const t = tor(0.36, 0.115, mat(k % 2 ? '#ffffff' : ['#ff4f6d', '#2fa8ff', '#ffbf1f', '#5fd08a', '#b06bff'][i % 5], { roughness: 0.35 }), 0, 0, 0, Math.PI / 4 + 0.02); t.rotation.z = (k * Math.PI) / 4; g.add(t); } const h = grp(g); g.rotation.x = Math.PI / 2; return h; }
export function slice() { const g = grp(cylZ(0.34, 0.1, mat('#ff9aa4', { roughness: 0.4 }), 0, 0, 0, 34), tor(0.34, 0.035, mat('#d9434f'))); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.09 * Math.sqrt(i); g.add(cylZ(0.035, 0.108, '#fff0ee', Math.cos(a) * r, Math.sin(a) * r, 0, 12)); } return g; }
export function skate() { return grp(box(0.024, 0.05, 0.31, metal('#f2f6ff'), 0, -0.325, 0.03, 0.006), box(0.022, 0.06, 0.03, D, 0, -0.29, 0.1, 0), box(0.022, 0.06, 0.03, D, 0, -0.29, -0.05, 0)); }

// ---------- ёлка, гирлянды, вывеска ----------
export function tree() {
  const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), S = 1.45, g = grp(), f = new THREE.Mesh(firGeo(2), vm); f.scale.setScalar(S); f.castShadow = f.receiveShadow = true; g.add(f); const cols = ['#ff3b4f', '#ffd34a', '#38b6ff', '#ff7ad0', '#ffffff'], glows = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2, roughness: 0.3 }));
  for (let i = 0; i < 70; i++) { const q = i / 70, l = Math.min(4, Math.floor(q * 5)), y = (0.62 + l * 0.68 + (q * 5 - l) * 0.35) * S, r = 1.35 * (1 - l * 0.175) * (1 - (q * 5 - l) * 0.26) * S * 0.97, a = i * 2.39996; g.add(sph(i % 3 ? 0.075 : 0.125, glows[i % 5], Math.cos(a) * r, y, Math.sin(a) * r)); }
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.19 : 0.46; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const sm = new THREE.MeshStandardMaterial({ color: '#ffcf3a', emissive: '#ffb52e', emissiveIntensity: 0.3 }), st = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), sm); st.position.set(0, 4.5 * S + 0.25, -0.06); st.castShadow = true; g.add(st); g.userData = { glows, star: sm, starO: st, fir: f }; return g;
}
export const TREEH = 6.7;
export function garland(from, to, n, sag) { const pts = []; for (let i = 1; i < n; i++) { const k = i / n; pts.push([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - sag * 4 * k * (1 - k), from[2] + (to[2] - from[2]) * k]); } return pts; }
export function arch() { const s = sign('КАТОК «ОЛИВЬЕ»', 6.2, 1.0, { bg: '#14224d', fg: '#ffd34a', glowK: 1.9, size: 0.7 }), g = grp(cyl(0.1, 0.1, 5.0, RED, -3.3, 0, -0.05), cyl(0.1, 0.1, 5.0, RED, 3.3, 0, -0.05), at(s, 0, 3.75, 0)); for (let i = 0; i < 26; i++) g.add(sph(0.06, glow(['#ff5a5a', '#ffffff', '#5dff8a'][i % 3], 4), -3.05 + i * 0.244, i % 2 ? 4.8 : 3.72, 0.06)); return g; }
export function herring() { // селёдка под шубой на блюде
  const g = grp(cyl(0.66, 0.5, 0.06, WHITE, 0, 0, 0, 44), tor(0.65, 0.025, mat('#ffc62e', { metalness: 0.5, roughness: 0.3 }), 0, 0.06, 0).rotateX(Math.PI / 2)); [['#c9b18a', 0.54], ['#ffe79a', 0.53], ['#ff8a2a', 0.515], ['#fff6dc', 0.5], ['#c2185b', 0.49]].forEach(([c, r], i) => g.add(cyl(r - 0.015, r, 0.075, mat(c, { roughness: 0.6 }), 0, 0.06 + i * 0.075, 0, 40))); g.add(sph(0.478, mat('#b0134f', { roughness: 0.45 }), 0, 0.43, 0, 1, 0.3, 1)); const m = mat('#fffaf0', { roughness: 0.3 }); for (let q = -2; q < 3; q++) for (let i = 0; i < 13; i++) { const x = -0.4 + i * 0.066, z = q * 0.15 + (i % 2 ? 0.035 : -0.035), d = Math.hypot(x, z); if (d < 0.42) g.add(sph(0.026, m, x, 0.43 + 0.143 * Math.sqrt(1 - (d / 0.478) ** 2), z)); } [[0, 0], [0.12, 0.05], [-0.1, 0.06]].forEach(([x, z]) => g.add(sph(0.07, '#3f9c3a', x, 0.59, z, 1.2, 0.6, 0.8))); return g;
}
export function bench() { const g = grp(); for (let i = 0; i < 3; i++) g.add(box(7.4, 0.06, 0.17, '#d98a45', 0, 0.38, -0.2 + i * 0.2, 0.02)); [-3.3, -1.1, 1.1, 3.3].forEach((x) => g.add(box(0.12, 0.38, 0.55, '#2b3357', x, 0, 0, 0.02))); return g; }
export function crate() { const g = grp(box(0.95, 0.5, 0.75, '#c98b52', 0, 0, 0, 0.03)); [0.04, 0.2, 0.36].forEach((y) => g.add(box(0.99, 0.11, 0.79, '#dba266', 0, y, 0, 0.015))); return g; }
