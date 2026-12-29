// Персонажи: большеголовые человечки с простым ригом. Лицом смотрят в +Z.
import { THREE, mat, box, cyl, sph, cap, tor, grp, canvasTex, PAL } from './kit.js';
import { bakeInPlace } from './motion.js';

function ribbedHat(color, rimColor) {
  const g = new THREE.SphereGeometry(0.325, 64, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.018 * Math.cos(a * 18);
    p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, p.getY(i) * 1.02);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, { roughness: 0.95 })); m.castShadow = true;
  const rim = tor(0.305, 0.055, mat(rimColor, { roughness: 0.95 }), 0, 0.03, 0); rim.rotation.x = Math.PI / 2; rim.scale.z = 1.5;
  return grp(m, rim);
}

// ---------- цельные руки и ноги: трубка вдоль плавно согнутой линии, пересчитывается каждый кадр ----------
const RAD = 18, UP = 5;
class Limb {
  constructor(sh, L1, L2) { this.sh = sh; this.L1 = L1; this.L2 = L2; this.parts = []; this.key = ''; }
  part(material, s0, s1, rad, { n = 14, capA = false, hem = false, flat = 1 } = {}) { // s0..s1 доля длины, rad(k) радиус вдоль куска
    const rows = (capA ? UP : 0) + n + (hem ? 2 : 0), g = new THREE.BufferGeometry(), N = rows * (RAD + 1), ix = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2));
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < RAD; j++) { const q = i * (RAD + 1) + j, w = q + RAD + 1; ix.push(q, w, q + 1, q + 1, w, w + 1); } g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.4);
    const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; this.sh.add(m); this.parts.push({ g, s0, s1, rad, n, capA, hem, flat }); return this;
  }
  update(th, k = 1) {
    const key = th.toFixed(4) + k.toFixed(3); if (key === this.key) return; this.key = key;
    const L1 = this.L1 * k, L2 = this.L2 * k, dy = -Math.cos(th), dz = -Math.sin(th), b = Math.min(L1, L2) * 0.62, P = []; // линия в плоскости YZ, сгиб скруглён
    P.push([0.0, 0]); for (let i = 0; i <= 16; i++) { const u = i / 16, a = (1 - u) ** 2, m = 2 * u * (1 - u), c = u * u; P.push([a * -(L1 - b) + m * -L1 + c * (-L1 + dy * b), c * dz * b]); } P.push([-L1 + dy * L2, dz * L2]);
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = D[D.length - 1];
    const at = (q) => { const d = Math.max(0, Math.min(1, q)) * T; let i = 1; while (i < P.length - 1 && D[i] < d) i++; const f = (d - D[i - 1]) / (D[i] - D[i - 1] || 1), y = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f; return [y, z]; };
    for (const p of this.parts) {
      const A = p.g.attributes.position.array, B = p.g.attributes.normal.array; let row = 0;
      const ring = (y, z, ty, tz, r, nt) => { const nr = Math.sqrt(Math.max(0, 1 - nt * nt)); for (let j = 0; j <= RAD; j++) { const a = (j / RAD) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a) , i = (row * (RAD + 1) + j) * 3; A[i] = r * ca; A[i + 1] = y - tz * sa * r * p.flat; A[i + 2] = z + ty * sa * r * p.flat; B[i] = ca * nr; B[i + 1] = -tz * sa * nr + ty * nt; B[i + 2] = ty * sa * nr + tz * nt; } row++; };
      const sample = (k) => { const q = p.s0 + (p.s1 - p.s0) * k, [y, z] = at(q), [y0, z0] = at(q - 0.03), [y1, z1] = at(q + 0.03), l = Math.hypot(y1 - y0, z1 - z0) || 1; return [y, z, (y1 - y0) / l, (z1 - z0) / l]; };
      if (p.capA) { const [y, z, ty, tz] = sample(0), r = p.rad(0); for (let i = 0; i < UP; i++) { const a = (1 - i / UP) * Math.PI * 0.5; ring(y - ty * r * Math.sin(a) * 0.9, z - tz * r * Math.sin(a) * 0.9, ty, tz, r * Math.cos(a), -Math.sin(a)); } }
      for (let i = 0; i < p.n; i++) { const k = i / (p.n - 1), q = sample(k); ring(...q, p.rad(k), 0); }
      if (p.hem) { const q = sample(1), r = p.rad(1); ring(...q, r, 0.98); ring(...q, r * 0.45, 1); }
      p.g.attributes.position.needsUpdate = p.g.attributes.normal.needsUpdate = true;
    }
  }
}
// кисть: ладонь, четыре пальца в две фаланги и большой; ладонь смотрит внутрь
function hand(m, s) {
  const g = grp(sph(0.05, m, 0, -0.03, 0, 0.66, 1.05, 0.98), sph(0.036, m, 0, 0.0, 0, 0.85, 1, 0.9));
  [-0.034, -0.0115, 0.0115, 0.034].forEach((z, i) => { const L = [0.021, 0.027, 0.029, 0.024][i], f = new THREE.Group(); f.position.set(0, -0.066, z); f.rotation.set(-z * 3.2, 0, -0.28 * s); const a = cap(0.0135, L, m, 0, -L * 0.5, 0), k = new THREE.Group(); k.position.y = -L - 0.004; k.rotation.z = -0.62 * s; k.add(cap(0.0128, L * 0.75, m, 0, -L * 0.42, 0)); f.add(a, k); g.add(f); });
  const t = new THREE.Group(); t.position.set(-0.012 * s, -0.018, 0.04); t.rotation.set(-0.75, 0, -0.35 * s); t.add(cap(0.0155, 0.036, m, 0, -0.026, 0)); g.add(t); g.scale.setScalar(1.22); return g;
}
function shoe(m, sole = '#ffffff') { const g = grp(box(0.148, 0.095, 0.2, m, 0, -0.232, 0.005, 0.046), sph(0.076, m, 0, -0.194, 0.092, 1.0, 0.66, 1.05), box(0.152, 0.034, 0.262, sole, 0, -0.25, 0.032, 0.016)); [0.03, 0.058].forEach((z, i) => g.add(box(0.075, 0.01, 0.014, sole, 0, -0.147 - i * 0.004, z, 0.004))); return g; }
const spline = (pts) => (y) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i], k = (y - a) / (b - a), e = k * k * (3 - 2 * k); return p + (q - p) * (0.5 * k + 0.5 * e); } return pts[pts.length - 1][1]; };
function lathe(f, y0, y1, m, { n = 18, off = 0, a0 = 0, al = Math.PI * 2, sz = 0.82 } = {}) { const g = new THREE.LatheGeometry(Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return new THREE.Vector2(Math.max(0.0001, f(y) + off), y); }), Math.max(8, Math.round((44 * al) / 6.283)), a0, al); const o = new THREE.Mesh(g, m.isMaterial ? m : mat(m, { side: al < 6 ? THREE.DoubleSide : THREE.FrontSide })); o.scale.z = sz; o.castShadow = o.receiveShadow = true; return o; }
// голова: чуть квадратнее шара, как у пластилиновой игрушки
function headGeo(r) { const g = new THREE.SphereGeometry(r, 72, 52), p = g.attributes.position, e = (v) => Math.sign(v) * Math.abs(v) ** 0.87; for (let i = 0; i < p.count; i++) { const x = e(p.getX(i) / r), y = e(p.getY(i) / r), z = e(p.getZ(i) / r), j = y < 0 ? 1 + 0.05 * y : 1; p.setXYZ(i, x * r * j, y * r, z * r * j); } g.computeVertexNormals(); return g; }
const skull = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = sph(r, m, x, y, z, sx, sy, sz); o.geometry = headGeo(r); return o; };
const visor = (m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.3, 0.026, 40, 1, false, -1.05, 2.1), m); o.position.set(0, 0.232, 0.09); o.rotation.x = 0.13; o.castShadow = true; return o; };
// гладкая сфера: на крупных планах граница волос и кожи не рвётся
const fine = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = sph(r, m, x, y, z, sx, sy, sz); o.geometry = new THREE.SphereGeometry(r, 64, 44); return o; };
export function makeChar(o = {}) {
  const c = { skin: PAL.skin, coat: '#1f9e63', coatD: '#157247', pants: '#27304f', boots: '#6b3a1e', hair: '#d9661f', glove: null, hat: 'beanie', hatC: '#ffbf1f', hatD: '#e09a00', scale: 1, ...o };
  const skin = mat(c.skin, { roughness: 0.6 }), coat = mat(c.coat, { roughness: 0.6 }), coatD = mat(c.coatD), pants = mat(c.pants), boots = mat(c.boots), black = mat('#120d10', { roughness: 0.25 });
  const hand_ = c.glove ? mat(c.glove) : skin;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);

  // туловище: летом майка и комбинезон, зимой пуховик из «колец»
  const torso = grp();
  if (c.summer) {
    const top = spline([[-0.085, 0.243], [0.05, 0.236], [0.2, 0.236], [0.31, 0.226], [0.39, 0.196], [0.45, 0.14], [0.5, 0.086]]), hips = spline([[-0.19, 0.02], [-0.165, 0.13], [-0.11, 0.2], [-0.04, 0.218], [0.04, 0.216]]), st = c.stripe && mat(c.stripe, { roughness: 0.7 }), low = c.bib ? mat(c.bib, { roughness: 0.75 }) : pants;
    torso.add(lathe(hips, -0.19, 0.04, low)); const y0 = c.bib ? -0.02 : -0.085;
    if (st) for (let i = 0; i < 10; i++) { const h = (0.5 - y0) / 10; torso.add(lathe(top, y0 + i * h, y0 + (i + 1) * h, i % 2 ? st : coat, { n: 5 })); } else torso.add(lathe(top, y0, 0.5, coat, { n: 26 }));
    const cr = tor(0.09, 0.0165, mat(c.collar || c.coatD), 0, 0.492, 0); cr.rotation.x = Math.PI / 2; cr.scale.y = 0.86; torso.add(cr, cyl(0.074, 0.08, 0.14, skin, 0, 0.45, 0, 24));
    if (!c.bib && !c.skirt) { const h = tor(0.243, 0.0085, c.stripe ? coat : mat(c.coat), 0, -0.083, 0); h.rotation.x = Math.PI / 2; h.scale.y = 0.82; torso.add(h); }
    if (c.bib) { const o = (a, w, ya, yb, off, m = low) => lathe(top, ya, yb, m, { n: 8, off, a0: a - w / 2, al: w }), hd = mat(c.bib, { roughness: 0.75, side: THREE.DoubleSide }), pk = mat(c.coatD, { side: THREE.DoubleSide }); torso.add(o(0, 6.283, -0.03, 0.045, 0.006, hd), o(0, 1.45, 0.03, 0.29, 0.011, hd), o(0, 0.72, 0.1, 0.205, 0.017, pk)); [0.5, -0.5, Math.PI + 0.36, Math.PI - 0.36].forEach((a, i) => torso.add(o(a, 0.2, i < 2 ? 0.25 : 0.04, 0.44, 0.012, hd))); [1, -1].forEach((q) => torso.add(sph(0.021, mat('#ffd34a', { metalness: 0.5, roughness: 0.3 }), 0.118 * q, 0.268, 0.182, 1, 1, 0.6))); }
  } else {
    [[0.2, 0.07, 1], [0.235, 0.19, 1], [0.235, 0.31, 1], [0.2, 0.42, 0.95]].forEach(([r, y]) => torso.add(sph(r, coat, 0, y, 0, 1, 0.48, 0.86)));
    torso.add(box(0.025, 0.4, 0.02, coatD, 0, 0.06, 0.195, 0.008));
  }
  if (c.scarf) { const s = tor(0.15, 0.065, mat(c.scarf, { roughness: 0.95 }), 0, 0.5, 0.01); s.rotation.x = Math.PI / 2; torso.add(s, box(0.1, 0.24, 0.05, mat(c.scarf, { roughness: 0.95 }), 0.1, 0.25, 0.2, 0.02)); }
  const skirt = spline([[-0.3, 0.325], [-0.16, 0.288], [0.0, 0.236], [0.05, 0.232]]); if (c.skirt) torso.add(c.summer ? lathe(skirt, -0.3, 0.05, mat(c.skirt, { roughness: 0.75, side: THREE.DoubleSide }), { sz: 0.86 }) : cyl(0.2, 0.3, 0.3, mat(c.skirt), 0, -0.24, 0));
  if (c.apron && c.summer) { const m = mat(c.apron, { roughness: 0.8, side: THREE.DoubleSide }), f = (y) => (y < 0.05 ? skirt(y) : 0.236), t = mat(c.hatC, { side: THREE.DoubleSide }); torso.add(lathe(f, -0.25, 0.05, m, { off: 0.02, a0: -0.72, al: 1.44, sz: 0.87 }), lathe(() => 0.236, 0.04, 0.27, m, { off: 0.012, a0: -0.52, al: 1.04, sz: 0.84 }), lathe(() => 0.238, 0.025, 0.07, t, { off: 0.013, sz: 0.86, n: 3 }), lathe(f, -0.16, -0.05, t, { off: 0.028, a0: -0.28, al: 0.56, sz: 0.87, n: 5 })); }
  else if (c.apron) torso.add(box(0.3, 0.42, 0.03, mat(c.apron), 0, -0.02, 0.2, 0.01));
  if (c.tie) torso.add(box(0.07, 0.25, 0.02, mat(c.tie), 0, 0.18, 0.21, 0.01));
  if (c.pack) torso.add(box(0.3, 0.36, 0.18, mat(c.pack), 0, 0.1, -0.26, 0.07));
  body.add(torso);

  // руки
  const limbs = [], arm = (s) => {
    const sh = new THREE.Group(); sh.position.set((c.summer ? 0.205 : 0.225) * s, c.summer ? 0.4 : 0.42, 0); const el = new THREE.Group(); el.position.y = -0.2; sh.add(el);
    const hd = new THREE.Group(); hd.position.y = -0.155; el.add(hd); hd.add(hand(hand_, s)); const grip = new THREE.Group(); grip.position.y = -0.065; hd.add(grip); body.add(sh);
    const l = new Limb(sh, 0.2, 0.17);
    if (c.summer) l.part(skin, 0.3, 1.02, (k) => 0.064 - 0.021 * k + 0.006 * Math.sin(k * 3.1), { n: 18 }).part(coat, 0, 0.42, (k) => 0.083 + 0.007 * k, { n: 9, capA: true, hem: true }).part(mat(c.collar || c.coatD), 0.4, 0.435, () => 0.0925, { n: 3, hem: true });
    else l.part(coat, 0, 0.93, (k) => 0.094 - 0.022 * k + 0.0065 * Math.abs(Math.sin(k * Math.PI * 4.5)), { n: 46, capA: true, hem: true }).part(coatD, 0.9, 1.02, () => 0.06, { n: 4, hem: true }).part(hand_, 0.95, 1.06, () => 0.04, { n: 3 });
    limbs.push(l); return { sh, el, grip, hd, limb: l };
  };
  const armL = arm(1), armR = arm(-1);
  // ноги
  const leg = (s) => {
    const hip = new THREE.Group(); hip.position.set(0.105 * s, 0.02, 0); const kn = new THREE.Group(); kn.position.y = -0.2; hip.add(kn); kn.add(shoe(boots, c.sole)); body.add(hip);
    const l = new Limb(hip, 0.2, 0.17), bare = c.pants === c.skin; l.part(pants, 0, 1, (k) => (bare ? 0.068 - 0.018 * k : 0.1 - 0.02 * k + 0.004 * Math.sin(k * 9)), { n: 22, capA: true, hem: !bare }); if (c.bib) l.part(mat('#8fb6ff'), 0.88, 1.0, () => 0.087, { n: 4, hem: true });
    limbs.push(l); return { hip, kn, limb: l };
  };
  const legL = leg(1), legR = leg(-1);

  // голова
  const head = new THREE.Group(); head.position.y = 0.78; body.add(head);
  head.add(skull(0.3, skin, 0, 0, 0, 1.0, 0.95, 0.96));
  head.add(sph(0.06, skin, 0.3, -0.03, 0, 0.6, 1, 0.8), sph(0.06, skin, -0.3, -0.03, 0, 0.6, 1, 0.8));
  head.add(sph(0.042, mat(c.nose || '#e79a72', { roughness: 0.5 }), 0, -0.035, 0.3));
  const blush = mat('#ee7f6d', { roughness: 0.8, transparent: true, opacity: 0.55, depthWrite: false });
  [1, -1].forEach((s) => { const b = sph(0.05, blush, 0.17 * s, -0.07, 0.232, 1, 0.65, 0.3); b.rotation.y = 0.6 * s; b.castShadow = false; head.add(b); });
  const eyeM = new THREE.MeshStandardMaterial({ color: '#120d10', roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0 });
  const eyes = [1, -1].map((s) => { const e = grp(sph(0.036, eyeM, 0, 0, 0, 1, 1.55, 0.6), sph(0.011, mat('#fff', { emissive: '#fff', emissiveIntensity: 0.6 }), 0.012, 0.025, 0.02)); e.position.set(0.105 * s, 0.03, 0.276); e.rotation.y = 0.33 * s; e.userData.x = e.position.x; head.add(e); return e; });
  const brows = [1, -1].map((s) => { const b = cap(0.0185, 0.078, mat(c.brow || c.hair), 0.108 * s, 0.128, 0.268); b.rotation.set(0, 0.35 * s, Math.PI / 2); head.add(b); return b; });
  const mouth = sph(0.034, mat('#4a1212', { roughness: 0.5 }), 0, c.beard ? -0.15 : -0.125, c.beard ? 0.316 : 0.262, 1, 0.6, 0.5); /* у бородатых рот поверх бороды */ head.add(mouth);
  const smile = tor(0.05, 0.011, black, 0, -0.1, 0.275, Math.PI); smile.rotation.z = Math.PI; head.add(smile);
  if (c.stache) [1, -1].forEach((s) => { const m = sph(0.06, mat(c.hair, { roughness: 0.9 }), 0.052 * s, -0.082, 0.285, 1.15, 0.5, 0.6); m.rotation.z = -0.35 * s; head.add(m); });
  if (c.glasses) [1, -1].forEach((s) => { const t = tor(0.068, 0.01, mat(c.glasses, { metalness: 0.5, roughness: 0.3 }), 0.108 * s, 0.03, 0.3); t.rotation.y = 0.25 * s; head.add(t); });

  const hairM = mat(c.hair, { roughness: 0.9 }); let pom = null;
  if (c.hat === 'beanie') { head.add(sph(0.312, hairM, 0, 0.0, -0.035, 1.0, 0.92, 0.94)); const h = ribbedHat(c.hatC, c.hatD); h.position.y = 0.1; h.rotation.x = -0.12; pom = sph(0.085, mat('#fff8ec', { roughness: 1 }), 0, 0.37, 0); h.add(pom); head.add(h); }
  if (c.hat === 'shawl') {
    const tex = canvasTex(256, 256, (x) => { x.fillStyle = c.hatC; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 46; i++) { const px = (i * 73) % 256, py = (i * 131) % 256; x.fillStyle = ['#ffe08a', '#ffffff', '#7be0b0'][i % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + 7 * Math.cos(k * 1.256), py + 7 * Math.sin(k * 1.256), 5, 0, 7); x.fill(); } x.fillStyle = '#d63a3a'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); } });
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }); const s = sph(0.345, m, 0, 0.025, -0.075, 1.03, 1, 0.97); head.add(s, sph(0.2, m, 0, -0.255, -0.02, 1, 0.4, 0.95), sph(0.034, mat(c.hatC), 0, -0.285, 0.165), ...[1, -1].map((q) => { const e = sph(0.06, m, 0.045 * q, -0.335, 0.17, 0.55, 1.15, 0.35); e.rotation.z = 0.5 * q; return e; }));
    head.add(sph(0.2, mat('#d8d8de'), 0, 0.14, 0.12, 1, 0.5, 0.75));
  }
  if (c.hat === 'ushanka') { head.add(sph(0.31, hairM, 0, 0, -0.03, 1, 0.92, 0.94), cyl(0.29, 0.31, 0.2, mat(c.hatC), 0, 0.12, -0.01), box(0.5, 0.15, 0.1, mat(c.hatD, { roughness: 1 }), 0, 0.12, 0.27, 0.05)); [1, -1].forEach((s) => head.add(box(0.1, 0.34, 0.24, mat(c.hatD, { roughness: 1 }), 0.315 * s, -0.16, 0, 0.05))); }
  if (c.hat === 'beret') { head.add(sph(0.33, hairM, 0, 0.0, -0.05, 1.05, 0.98, 0.95), sph(0.15, hairM, 0.25, -0.22, -0.04, 0.75, 1.4, 0.8), sph(0.15, hairM, -0.25, -0.22, -0.04, 0.75, 1.4, 0.8)); const b = grp(sph(0.33, mat(c.hatC, { roughness: 0.95 }), 0, 0, 0, 1.08, 0.38, 1.05), cyl(0.012, 0.02, 0.07, mat(c.hatD), 0, 0.12, 0)); b.position.set(0.04, 0.26, -0.02); b.rotation.z = -0.22; head.add(b); }
  if (c.hat === 'cap') { head.add((c.summer ? skull(0.322, hairM, 0, 0.012, -0.062, 1.0, 0.95, 0.93) : sph(0.312, hairM, 0, 0.0, -0.035, 1.0, 0.95, 0.95)), (c.summer ? fine(0.33, mat(c.hatC), 0, 0.225, -0.045, 1.02, 0.6, 0.99) : sph(0.315, mat(c.hatC), 0, 0.15, -0.03, 1.02, 0.7, 1.0)), visor(mat(c.hatD))); }
  if (c.hat === 'ears') { head.add(sph(0.32, mat(c.hatC, { roughness: 1 }), 0, 0.05, -0.05, 1.05, 1, 1)); [1, -1].forEach((s) => head.add(sph(0.1, mat(c.hatD, { roughness: 1 }), 0.21 * s, 0.33, -0.02, 1, 1, 0.6))); }

  if (c.hat === 'panama' || c.hat === 'straw') { const r = c.hat === 'straw' ? 0.52 : 0.43, hm = mat(c.hatC, { roughness: 0.95 }); head.add(skull(0.322, hairM, 0, 0.012, -0.062, 1.0, 0.95, 0.93)); const h = grp(cyl(0.245, 0.315, 0.2, hm, 0, 0.0, 0, 30), sph(0.245, hm, 0, 0.2, 0, 1, 0.38, 1), cyl(0.319, 0.322, 0.06, mat(c.hatD), 0, 0.015, 0, 30), cyl(0.31, r, 0.055, hm, 0, -0.035, 0, 34)); h.position.set(0, 0.15, -0.01); h.rotation.x = -0.1; head.add(h); }
  if (c.hat === 'hair') { // причёска прядями: чёлка набок, макушка, виски
    head.add(skull(0.334, hairM, 0, 0.045, -0.062, 1.0, 0.95, 0.95)); [[-0.17, 0.215, 0.2, 0.95], [-0.075, 0.245, 0.225, 0.75], [0.03, 0.25, 0.225, 0.55], [0.13, 0.225, 0.205, 0.35]].forEach(([x, y, z, a]) => { const q = fine(0.1, hairM, x, y, z, 0.62, 1.12, 0.5); q.rotation.set(-0.5, 0, a); head.add(q); }); [1, -1].forEach((q) => head.add(fine(0.075, hairM, 0.285 * q, 0.02, 0.06, 0.45, 1.25, 0.9))); const t = fine(0.1, hairM, 0.03, 0.35, -0.04, 1.15, 0.6, 1.2); t.rotation.z = -0.25; head.add(t);
    if (c.long) [1, -1].forEach((q) => { const l = fine(0.15, hairM, 0.255 * q, -0.2, -0.06, 0.68, 1.75, 0.9); l.rotation.z = 0.1 * q; head.add(l); }); }
  if (c.hat === 'bald') { head.add(fine(0.33, hairM, 0, -0.06, -0.085, 1.03, 0.56, 0.9)); }
  if (c.beard) { const m = mat(c.beard, { roughness: 1 }), o = fine(0.25, m, 0, -0.165, 0.075, 1.12, 1.12, 0.98), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, -y / 0.25), w = 1 + 0.02 * Math.sin(p.getX(i) * 70 + y * 20); p.setXYZ(i, p.getX(i) * (1 - 0.42 * t) * w, Math.min(y, 0.055 + 0.32 * Math.abs(p.getX(i))), p.getZ(i) * (1 - 0.2 * t) * w); } o.geometry.computeVertexNormals(); head.add(o); }
  if (c.shades) { const m = mat('#14141c', { roughness: 0.12, metalness: 0.3 }); [1, -1].forEach((q) => { const l = sph(0.082, m, 0.108 * q, 0.03, 0.29, 1, 0.8, 0.35); l.rotation.y = 0.3 * q; head.add(l); }); head.add(box(0.1, 0.02, 0.02, m, 0, 0.035, 0.31, 0.005)); }

  bakeInPlace(torso, new Set()); bakeInPlace(head, new Set([...eyes, ...brows, mouth, smile, pom]));
  [armL, armR].forEach((a) => bakeInPlace(a.hd, new Set([a.grip]))); [legL, legR].forEach((l) => bakeInPlace(l.kn, new Set())); limbs.forEach((l) => l.update(0));
  body.position.y = 0.42; g.scale.setScalar(c.scale);
  return { browY: c.hat === 'cap' && c.summer ? 0.11 : 0.128, browMax: !c.summer ? 1 : c.hat === 'cap' ? 0.13 : /panama|straw/.test(c.hat) ? 0.134 : 1, g, body, torso, head, armL, armR, legL, legR, eyes, eyeM, brows, mouth, smile, pom, c };
}

