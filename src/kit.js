// Базовые кирпичики: материалы, примитивы, изинги, таблички.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };

export const PAL = {
  coral: '#e8492c', coralD: '#b8321c', cream: '#fff1d6', navy: '#14224d', snow: '#eaf2ff', wood: '#b5682f', woodD: '#7a3f1c',
  metal: '#8d99ae', dark: '#1d2230', yellow: '#ffbf1f', teal: '#12a594', green: '#1fa05a', skin: '#f3b58a', plum: '#7b2d8b',
};

const mats = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o }));
  return mats.get(k);
}
export const glow = (color, k = 2) => mat(color, { emissive: color, emissiveIntensity: k });
export const metal = (color = PAL.metal) => mat(color, { metalness: 0.75, roughness: 0.35 });
export const glassMat = new THREE.MeshStandardMaterial({ color: '#9fd4ff', transparent: true, opacity: 0.055, roughness: 0.35, metalness: 0, depthWrite: false, envMapIntensity: 0.6 });

function mesh(geo, m, x, y, z) {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z);
  o.castShadow = !o.material.transparent; o.receiveShadow = true;
  return o;
}
// y у box/cyl это НИЗ объекта, у сферы центр
export function box(w, h, d, m, x = 0, y = 0, z = 0, r = 0.03) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const g = r > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  return mesh(g, m, x, y + h / 2, z);
}
export const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 22) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y + h / 2, z);
export const cylX = (r, len, m, x = 0, y = 0, z = 0) => { const o = mesh(new THREE.CylinderGeometry(r, r, len, 24), m, x, y, z); o.rotation.z = Math.PI / 2; return o; };
export const cylZ = (r, len, m, x = 0, y = 0, z = 0, seg = 24) => { const o = mesh(new THREE.CylinderGeometry(r, r, len, seg), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };
export function sph(r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const o = mesh(new THREE.SphereGeometry(r, 24, 16), m, x, y, z); o.scale.set(sx, sy, sz); return o; }
export const cap = (r, len, m, x = 0, y = 0, z = 0) => mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m, x, y, z);
export const tor = (R, r, m, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 10, 28, arc), m, x, y, z);
export function grp(...ch) { const g = new THREE.Group(); ch.flat().forEach((c) => c && g.add(c)); return g; }
export function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Табличка с текстом (плоскость на подложке)
export function sign(text, w, h, { bg = PAL.navy, fg = '#ffffff', glowK = 0.55, size = 0.62, d = 0.06, weight = 800 } = {}) {
  const W = 512, H = Math.round((512 * h) / w);
  const tex = canvasTex(W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = H * size; g.font = `${weight} ${s}px Montserrat`;
    const lines = text.split('\n'); s /= lines.length ** 0.75;
    g.font = `${weight} ${s}px Montserrat`;
    const mw = Math.max(...lines.map((l) => g.measureText(l).width)); if (mw > W * 0.88) { s *= (W * 0.88) / mw; g.font = `${weight} ${s}px Montserrat`; }
    lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * s * 1.12 + s * 0.04));
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.97, h * 0.92), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: glowK, roughness: 0.6 }));
  p.position.set(0, h / 2, d / 2 + 0.004);
  return grp(box(w, h, d, bg, 0, 0, 0, 0.02), p);
}

// ---- время ----
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ss = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const outCubic = (k) => 1 - (1 - clamp(k)) ** 3;
export const inOut = (k) => { k = clamp(k); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
export const pop = (t, t0, d = 0.42) => { const k = clamp((t - t0) / d); if (k <= 0) return 0; if (k >= 1) return 1; return 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
export function bounce(k) { // 0..1, падение с отскоком
  k = clamp(k); const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375;
}
export const dropY = (t, t0, h = 4, d = 0.55) => h * (1 - bounce((t - t0) / d));
export const pulse = (t, t0, d = 0.3) => { const k = (t - t0) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
export function show(o, s) { o.visible = s > 0.002; if (o.visible) o.scale.setScalar(s); }
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
