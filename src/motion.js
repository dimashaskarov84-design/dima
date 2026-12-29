// Движение: пружины для персонажей, походка по пройденному пути, взгляд, сборка предметов по деталям, камера.
import { THREE, mergeGeometries, clamp, lerp, rnd } from './kit.js';

export const outBack = (k, s = 1.9) => { k = clamp(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
export const outExpo = (k) => (k >= 1 ? 1 : 1 - 2 ** (-9 * clamp(k)));
export const hop = (t, t0, d, h) => { const k = (t - t0) / d; return k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0; };
export const wob = (t, t0, f = 4, dec = 6) => (t < t0 ? 0 : Math.exp(-dec * (t - t0)) * Math.sin((t - t0) * f * 6.283));
// падение: разгон до t0, удар, два отскока
export const fall = (t, t0, h, pre = 0.38) => { if (t < t0) return h * (1 - clamp((t - t0 + pre) / pre) ** 2); const u = t - t0; return u < 0.26 ? 4 * h * 0.075 * (u / 0.26) * (1 - u / 0.26) : u < 0.42 ? 4 * h * 0.02 * ((u - 0.26) / 0.16) * (1 - (u - 0.26) / 0.16) : 0; };
export const noise = (t, s = 0) => Math.sin(t * 1.0 + s * 1.7) * 0.5 + Math.sin(t * 2.3 + s * 3.1) * 0.3 + Math.sin(t * 4.1 + s * 5.3) * 0.2;

// ---------- склейка неподвижных мешей по материалу (в разы меньше вызовов отрисовки) ----------
export function bake(root, keep = new Set()) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
  root.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return; for (let p = o; p && p !== root; p = p.parent) if (keep.has(p)) return; const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); gone.push(o); });
  const g = new THREE.Group();
  for (const list of by.values()) {
    const geos = list.map((o) => { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); q.applyMatrix4(m); if (m.determinant() < 0) { const p = q.attributes; for (const a of Object.values(p)) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const x = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, x); } } return q; });
    const m = new THREE.Mesh(mergeGeometries(geos), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; g.add(m);
  }
  return { solid: g, gone };
}
export function bakeInPlace(root, keep) { const { solid, gone } = bake(root, keep); gone.forEach((o) => o.removeFromParent()); [...solid.children].forEach((m) => root.add(m)); }

// ---------- сборка предмета из деталей: летят, крутятся, защёлкиваются с перелётом ----------
export function assembler(g, { skip = [], spread = 2.6, from = null, each = 0.4, seed = 0 } = {}) {
  const loose = new THREE.Group(); [...g.children].filter((c) => !skip.includes(c)).forEach((c) => loose.add(c));
  g.add(loose); const { solid } = bake(loose); g.add(solid); solid.visible = false;
  const b = new THREE.Box3(), c = new THREE.Vector3();
  const parts = loose.children.map((o, i) => { b.setFromObject(o).getCenter(c); const a = rnd(i + seed) * 6.28, d = from ? new THREE.Vector3(...from).multiplyScalar(0.7 + rnd(i + 3 + seed) * 0.6) : new THREE.Vector3(Math.cos(a) * spread, spread * (0.5 + rnd(i + 9 + seed)), Math.abs(Math.sin(a)) * spread); return { o, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone(), d, w: [rnd(i + 1) - 0.5, rnd(i + 2) - 0.5, rnd(i + 5) - 0.5], h: c.y + 0.25 * rnd(i + 7) }; }).sort((x, y) => x.h - y.h);
  return (t, t0, dur) => {
    g.visible = t > t0; if (!g.visible) return; const done = t > t0 + dur + each + 0.05; loose.visible = !done; solid.visible = done; if (done) return;
    parts.forEach((q, i) => { const k = clamp((t - t0 - (dur * i) / parts.length) / each), e = 1 - outBack(k, 1.5), f = (1 - k) ** 2; q.o.visible = k > 0; q.o.position.set(q.p.x + q.d.x * e, q.p.y + q.d.y * e, q.p.z + q.d.z * e); q.o.rotation.set(q.r.x + q.w[0] * 5 * f, q.r.y + q.w[1] * 5 * f, q.r.z + q.w[2] * 5 * f); q.o.scale.copy(q.s).multiplyScalar(Math.min(1, 0.25 + k * 2)); });
  };
}

// ---------- персонажи: цели -> пружины -> дорожка на весь ролик ----------
const F = { //   частота, затухание, по умолчанию
  x: [26, 1, 0], y: [60, 1, 0], z: [26, 1, 0], ry: [13, 0.72, 0], sit: [16, 0.7, 0], lean: [11, 0.45, 0], twist: [10, 0.55, 0], roll: [10, 0.4, 0], squash: [26, 0.28, 0],
  lx: [15, 0.48, 0], lz: [14, 0.5, 0.12], lb: [17, 0.42, 0.3], rx: [15, 0.48, 0], rz: [14, 0.5, 0.12], rb: [17, 0.42, 0.3], kick: [30, 0.6, 0], knees: [16, 0.6, 0],
  yaw: [12, 0.62, 0], pitch: [13, 0.55, 0], tilt: [9, 0.45, 0], brow: [22, 0.7, 0], happy: [20, 1, 1], eye: [28, 0.6, 1], ex: [30, 0.8, 0], shiver: [12, 1, 0], groove: [6, 1, 0], dark: [20, 1, 0], talk: [60, 1, 0], reach: [22, 1, 1],
};
const K = Object.keys(F), I = Object.fromEntries(K.map((k, i) => [k, i])), EX = ['walk', 'phase', 'tuck', 'space', 'on'], NP = K.length + EX.length;

export class Cast {
  constructor(spaces) { this.spaces = spaces; this.list = []; this.now = 0; }
  add(rig, seed) { const a = { rig, seed, tgt: null }; this.list.push(a); return a; }
  // glide: 1 едет или плывёт, ногами не перебирает
  // записать желаемую позу в текущий момент. space: 0 мир, 1 остановка, 2 автобус
  put(a, o) { a.tgt = o; }
  record(frames, fps, people) {
    const dt = 1 / fps, SUB = 2;
    this.list.forEach((a) => { a.track = new Float32Array(frames * NP); a.s = null; });
    for (let f = 0; f < frames; f++) {
      const t = f * dt; this.list.forEach((a) => (a.tgt = null)); const org = people(t);
      for (const a of this.list) {
        const o = a.tgt, row = f * NP; if (!o) { a.s = null; continue; }
        const v = K.map((k) => (o[k] === undefined ? F[k][2] : o[k])), sp = o.space || 0;
        if (o.arms) { [v[I.lx], v[I.lz], v[I.lb]] = o.arms; [v[I.rx], v[I.rz], v[I.rb]] = o.arms; } if (o.L) [v[I.lx], v[I.lz], v[I.lb]] = o.L; if (o.R) [v[I.rx], v[I.rz], v[I.rb]] = o.R;
        if (o.look) { const p = org[sp], dx = o.look[0] - p[0] - v[0], dy = o.look[1] - p[1] - v[1] - 1.2, dz = o.look[2] - p[2] - v[2]; let y = Math.atan2(dx, dz) - v[I.ry]; y = Math.atan2(Math.sin(y), Math.cos(y)); v[I.yaw] += clamp(y, -1.05, 1.05); v[I.twist] += clamp(y, -1.2, 1.2) * 0.25; v[I.pitch] += clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.75, 0.5); }
        else { const n = Math.floor(t / 1.15 + a.seed * 0.37); v[I.yaw] += (rnd(n + a.seed * 13) - 0.5) * 0.55; v[I.pitch] += (rnd(n + a.seed * 7) - 0.5) * 0.14; v[I.ex] += (rnd(n * 3 + a.seed) - 0.5) * 0.6; }
        v[I.tilt] += noise(t * 0.8, a.seed) * 0.05; v[I.roll] += noise(t * 0.7, a.seed + 4) * 0.02;
        let s = a.s; const jump = s && Math.hypot(v[0] - s.v[0], v[1] - s.v[1], v[2] - s.v[2]) > (o.free ? 9 : 1.3);
        if (!s || s.sp !== sp || jump || o.cut) { s = a.s = { v: [...v], d: v.map(() => 0), sp, ph: s ? s.ph : a.seed, walk: 0, tuck: 0, pvx: 0, pvz: 0, py: v[1], vy: 0 }; }
        else {
          const ryT = s.v[I.ry] + Math.atan2(Math.sin(v[I.ry] - s.v[I.ry]), Math.cos(v[I.ry] - s.v[I.ry])); if (!o.spin) v[I.ry] = ryT;
          const vx = (v[0] - s.tx) / dt, vz = (v[2] - s.tz) / dt, vy = (v[1] - s.ty) / dt, sp2 = o.glide ? 0 : Math.min(9, Math.hypot(vx, vz)), sn = Math.sin(s.v[I.ry]), cs = Math.cos(s.v[I.ry]);
          const ax = clamp((vx - s.pvx) / dt, -60, 60), az = clamp((vz - s.pvz) / dt, -60, 60), fwd = ax * sn + az * cs, side = ax * cs - az * sn;
          s.d[I.lean] += clamp(fwd, -40, 40) * 0.02 * dt * 9; s.d[I.roll] -= clamp(side, -40, 40) * 0.02 * dt * 9; const gr = Math.abs(vy) < 0.6;
          if (s.vy < -1.6 && vy > s.vy * 0.4) s.d[I.squash] += Math.min(9, -s.vy * 1.6); // приземление
          v[I.squash] -= clamp(Math.abs(vy) * 0.035, 0, 0.3); v[I.lean] += Math.min(0.2, sp2 * 0.035) * (1 - v[I.sit]);
          s.walk += (clamp(sp2 / 2.2) * (1 - v[I.sit]) * (gr ? 1 : 0.25) - s.walk) * Math.min(1, dt * 16); s.ph += (sp2 * dt * Math.PI) / (0.5 + sp2 * 0.075); s.tuck += (clamp(Math.abs(vy) / 4) * (1 - v[I.sit]) - s.tuck) * Math.min(1, dt * 18);
          s.pvx = vx; s.pvz = vz; s.vy = vy;
          for (let q = 0; q < SUB; q++) for (let i = 0; i < K.length; i++) { const [w, z] = F[K[i]], h = dt / SUB; s.d[i] += (w * w * (v[i] - s.v[i]) - 2 * z * w * s.d[i]) * h; s.v[i] += s.d[i] * h; }
          if (o.free) { s.v[0] = v[0]; s.v[1] = v[1]; s.v[2] = v[2]; }
        }
        s.tx = v[0]; s.ty = v[1]; s.tz = v[2];
        for (let i = 0; i < K.length; i++) a.track[row + i] = s.v[i];
        a.track[row + K.length] = s.walk; a.track[row + K.length + 1] = s.ph; a.track[row + K.length + 2] = s.tuck; a.track[row + K.length + 3] = sp; a.track[row + K.length + 4] = 1;
      }
    }
  }
  apply(f, t) {
    for (const a of this.list) { const r = a.rig, o = f * NP, g = (k) => a.track[o + I[k]], x = (i) => a.track[o + K.length + i]; r.g.visible = x(4) > 0.5; if (!r.g.visible) continue; const sp = this.spaces[x(3)]; if (r.g.parent !== sp) sp.add(r.g); drawPose(r, t, a.seed, g, x(0), x(1), x(2)); }
  }
}

function drawPose(r, t, seed, g, walk, ph, tuck) {
  const sh = g('shiver'), j = (n) => Math.sin(t * 62 + seed + n) * sh, sit = g('sit'), sq = g('squash'), gv = g('groove'), beat = t * (116 / 60) * Math.PI, bt = Math.abs(Math.sin(beat));
  r.g.position.set(g('x') + j(0) * 0.012, g('y'), g('z')); r.g.rotation.set(0, g('ry'), 0);
  const bob = Math.abs(Math.sin(ph)) * 0.07 * walk, kn = g('knees'), br = Math.sin(t * 2.6 + seed);
  r.body.position.set(Math.sin(beat) * 0.035 * gv, lerp(0.42, 0.1, sit) + bob - kn * 0.17 * (1 - sit) + bt * 0.05 * gv - 0.025 * walk, 0);
  r.body.rotation.set(g('lean') + bt * 0.05 * gv, -Math.cos(ph) * 0.2 * walk, g('roll') + Math.sin(beat) * 0.09 * gv);
  r.body.scale.set(1 + sq * 0.32, 1 - sq * 0.36, 1 + sq * 0.32);
  r.torso.rotation.y = g('twist'); r.torso.scale.set(1 + br * 0.008, 1 + br * 0.016, 1 + br * 0.014);
  const leg = (L, p, s) => { const sw = -Math.cos(p) * 0.85 * walk, bend = Math.max(0, -Math.sin(p)) * 1.35 * walk; const st = sw - tuck * 0.7 - kn * 0.75 - (s < 0 ? g('kick') : 0); L.hip.rotation.x = lerp(st, -Math.PI / 2 + 0.12 + Math.sin(t * 3.1 + seed + s) * 0.05, sit); L.kn.rotation.x = lerp(bend + tuck * 1.3 + kn * 1.45 + (s < 0 ? Math.max(0, -g('kick')) * 0.9 : 0), Math.PI / 2 - 0.2 + Math.sin(t * 4.3 + seed + s * 1.4) * 0.28, sit); L.hip.rotation.z = s * (0.05 + tuck * 0.15); L.limb.update(L.kn.rotation.x); };
  leg(r.legL, ph, 1); leg(r.legR, ph + Math.PI, -1);
  const arm = (A, x, z, b, s, p) => { const w = walk * (Math.abs(x) > 1.0 ? 0.15 : 1); A.sh.rotation.set(x + Math.cos(p) * 0.95 * w + j(s) * 0.07 + br * 0.02 + Math.sin(beat + s) * 0.1 * gv, 0, (z + tuck * 0.5) * s + j(s + 2) * 0.03); const e = -(b + 0.95 * w + Math.max(0, Math.cos(p)) * 0.3 * w), k = g('reach'); A.el.rotation.set(e, 0, 0); A.el.position.y = -0.2 * k; A.hd.position.y = -0.155 * k; A.limb.update(e, k); };
  arm(r.armL, g('lx'), g('lz'), g('lb'), 1, ph); arm(r.armR, g('rx'), g('rz'), g('rb'), -1, ph + Math.PI);
  const tk = g('talk'); r.head.rotation.set(g('pitch') - g('lean') * 0.55 + j(5) * 0.04 - tk * 0.07 + bt * 0.05 * gv, g('yaw') - g('twist') * 0.6 + Math.cos(ph) * 0.14 * walk, g('tilt') - g('roll') * 0.5 + Math.sin(beat) * 0.07 * gv); r.head.position.y = 0.8 - sq * 0.04 + tk * 0.012;
  r.head.scale.set(1 + sq * 0.12, 1 - sq * 0.12, 1 + sq * 0.12);
  const dk = g('dark'), bl = (t * 0.83 + seed * 0.37) % 2.3 < 0.1 ? 0.1 : 1, happy = g('happy'), ey = Math.max(0.05, g('eye')) * bl * (1 + dk * 0.3), ex = g('ex') * 0.03;
  r.eyes.forEach((e, i) => { e.scale.set(0.75 + 0.25 * Math.max(g('eye'), 0.6) + dk * 0.35, ey, 1); e.position.x = e.userData.x + ex; });
  r.eyeM.emissiveIntensity = dk * 1.7; const bw = g('brow');
  r.brows.forEach((b, i) => { const s = i ? -1 : 1; b.rotation.z = Math.PI / 2 + bw * 0.5 * s; b.position.y = Math.min(r.browMax || 1, (r.browY || 0.128) + Math.max(0, g('eye') - 1) * 0.07 - bw * 0.012 + tk * 0.012); });
  const open = Math.max(tk, sh * 0.35 * (0.6 + 0.4 * Math.sin(t * 40)), clamp(0.5 - happy), clamp(g('eye') - 1.15) * 1.6);
  r.mouth.visible = open > 0.07; r.mouth.scale.set(1.15 - open * 0.25 + sh * 0.4, 0.3 + open * 1.5, 0.5); r.smile.visible = !r.mouth.visible; r.smile.scale.setScalar(0.85 + 0.35 * clamp(happy - 0.5));
  if (r.pom) { r.pom.position.set(-g('roll') * 0.12 - Math.sin(ph) * 0.03 * walk + Math.sin(beat) * 0.02 * gv, 0.37 - sq * 0.05, -g('lean') * 0.1); }
}

// точный захват: куда поставить кисть (в координатах персонажа от его ступней), side 1 левая, -1 правая -> [вперёд, вбок, локоть]
export function grab(side, x, y, z, reach = 1, sit = 0) {
  const L1 = 0.2 * reach, L2 = 0.22 * reach; let px = x - 0.205 * side, py = y - lerp(0.82, 0.5, sit), pz = z; const d0 = Math.hypot(px, py, pz), d = clamp(d0, 0.08, (L1 + L2) * 0.995); px *= d / d0; py *= d / d0; pz *= d / d0;
  const cb = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), b = Math.acos(cb), y0 = -(L1 + L2 * cb), z0 = L2 * Math.sin(b), f = Math.asin(clamp(-px / y0, -1, 1)); let a = Math.atan2(pz, py) - Math.atan2(z0, y0 * Math.cos(f)); a = Math.atan2(Math.sin(a), Math.cos(a)); if (a > 1.6) a -= Math.PI * 2; return [a, f * side, b];
}

// бег по точкам
export function path(t, t0, pts, v) {
  let d = Math.max(0, (t - t0) * v);
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (d <= L) { const k = L ? d / L : 1; return { x: lerp(ax, bx, k), z: lerp(az, bz, k), ry: Math.atan2(bx - ax, bz - az), done: false }; } d -= L; }
  const [x, z] = pts[pts.length - 1]; return { x, z, done: true };
}

// ---------- камера ----------
export function shotCamera(shots, hits) { // shots: {t, a:[pos,look,fov], b:[...], fast, rel}
  return (t, cam, org, lockTo = t) => {
    let i = 0; shots.forEach((s, k) => { if (lockTo >= s.t) i = k; }); const s = shots[i], end = shots[i + 1]?.t ?? s.t + 4, u = Math.max(0, t - s.t - (s.hold || 0)), D = Math.max(0.4, end - s.t - (s.hold || 0));
    const fast = s.fast ?? 0.55, m = fast * outExpo(u / 0.75) + (1 - fast) * (0.5 - 0.5 * Math.cos(Math.PI * clamp(u / D))), o = s.rel ? org : [0, 0, 0], L = (n) => s.a[n].map((v, q) => lerp(v, s.b[n][q], m) + o[q]);
    const p = L(0), l = L(1); let sh = 0; hits.forEach(([h, a]) => { const q = t - h; if (q > 0 && q < 1.2) sh += a * Math.exp(-6.5 * q); });
    cam.position.set(p[0] + noise(t * 0.9, 1) * 0.05 + Math.sin(t * 57) * sh * 0.6, p[1] + noise(t * 0.8, 2) * 0.04 + Math.sin(t * 71 + 1) * sh, p[2]); cam.fov = lerp(s.a[2], s.b[2], m) - sh * 6; cam.up.set(Math.sin(noise(t * 0.7, 3) * 0.012 + Math.sin(t * 63) * sh * 0.12), 1, 0).normalize(); cam.lookAt(l[0] + noise(t, 5) * 0.02, l[1], l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return l;
  };
}
