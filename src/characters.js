// Персонажи: большеголовые человечки с простым ригом. Лицом смотрят в +Z.
import { THREE, mat, box, cyl, sph, cap, tor, grp, canvasTex, clamp, lerp, PAL } from './kit.js';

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

export function makeChar(o = {}) {
  const c = { skin: PAL.skin, coat: '#1f9e63', coatD: '#157247', pants: '#27304f', boots: '#6b3a1e', hair: '#d9661f', glove: null, hat: 'beanie', hatC: '#ffbf1f', hatD: '#e09a00', scale: 1, ...o };
  const skin = mat(c.skin, { roughness: 0.6 }), coat = mat(c.coat, { roughness: 0.6 }), coatD = mat(c.coatD), pants = mat(c.pants), boots = mat(c.boots), black = mat('#120d10', { roughness: 0.25 });
  const hand = c.glove ? mat(c.glove) : skin;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);

  // туловище: пуховик из «колец»
  const torso = grp();
  [[0.2, 0.07, 1], [0.235, 0.19, 1], [0.235, 0.31, 1], [0.2, 0.42, 0.95]].forEach(([r, y]) => torso.add(sph(r, coat, 0, y, 0, 1, 0.48, 0.86)));
  torso.add(box(0.025, 0.4, 0.02, coatD, 0, 0.06, 0.195, 0.008));
  if (c.scarf) { const s = tor(0.15, 0.065, mat(c.scarf, { roughness: 0.95 }), 0, 0.5, 0.01); s.rotation.x = Math.PI / 2; torso.add(s, box(0.1, 0.24, 0.05, mat(c.scarf, { roughness: 0.95 }), 0.1, 0.25, 0.2, 0.02)); }
  if (c.skirt) torso.add(cyl(0.2, 0.3, 0.3, mat(c.skirt), 0, -0.24, 0));
  if (c.apron) torso.add(box(0.3, 0.42, 0.03, mat(c.apron), 0, -0.02, 0.2, 0.01));
  if (c.tie) torso.add(box(0.07, 0.25, 0.02, mat(c.tie), 0, 0.18, 0.21, 0.01));
  if (c.pack) torso.add(box(0.3, 0.36, 0.18, mat(c.pack), 0, 0.1, -0.26, 0.07));
  body.add(torso);

  // руки
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(0.225 * s, 0.42, 0);
    sh.add(sph(0.095, coat, 0, -0.02, 0), sph(0.092, coat, 0, -0.12, 0, 1, 0.85, 1));
    const el = new THREE.Group(); el.position.y = -0.2; sh.add(el);
    el.add(sph(0.088, coat, 0, 0, 0), sph(0.082, coat, 0, -0.1, 0, 1, 0.85, 1), sph(0.066, hand, 0, -0.2, 0, 1, 1.1, 1), sph(0.028, hand, -0.05 * s, -0.18, 0.03, 1, 1.4, 1));
    const grip = new THREE.Group(); grip.position.y = -0.22; el.add(grip);
    body.add(sh); return { sh, el, grip };
  };
  const armL = arm(1), armR = arm(-1);
  // ноги
  const leg = (s) => {
    const hip = new THREE.Group(); hip.position.set(0.105 * s, 0.02, 0); hip.add(cap(0.088, 0.12, pants, 0, -0.1, 0));
    const kn = new THREE.Group(); kn.position.y = -0.2; hip.add(kn);
    kn.add(cap(0.08, 0.1, pants, 0, -0.08, 0), box(0.17, 0.12, 0.27, boots, 0, -0.25, 0.04, 0.055));
    body.add(hip); return { hip, kn };
  };
  const legL = leg(1), legR = leg(-1);

  // голова
  const head = new THREE.Group(); head.position.y = 0.78; body.add(head);
  head.add(sph(0.3, skin, 0, 0, 0, 1.02, 0.95, 0.97));
  head.add(sph(0.06, skin, 0.3, -0.03, 0, 0.6, 1, 0.8), sph(0.06, skin, -0.3, -0.03, 0, 0.6, 1, 0.8));
  head.add(sph(0.042, mat(c.nose || '#e79a72', { roughness: 0.5 }), 0, -0.035, 0.3));
  const blush = mat('#ee7f6d', { roughness: 0.8, transparent: true, opacity: 0.55, depthWrite: false });
  [1, -1].forEach((s) => { const b = sph(0.05, blush, 0.17 * s, -0.07, 0.232, 1, 0.65, 0.3); b.rotation.y = 0.6 * s; b.castShadow = false; head.add(b); });
  const eyeM = new THREE.MeshStandardMaterial({ color: '#120d10', roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0 });
  const eyes = [1, -1].map((s) => { const e = grp(sph(0.036, eyeM, 0, 0, 0, 1, 1.55, 0.6), sph(0.011, mat('#fff', { emissive: '#fff', emissiveIntensity: 0.6 }), 0.012, 0.025, 0.02)); e.position.set(0.105 * s, 0.03, 0.276); e.rotation.y = 0.33 * s; head.add(e); return e; });
  const brows = [1, -1].map((s) => { const b = cap(0.015, 0.075, mat(c.hair), 0.108 * s, 0.128, 0.268); b.rotation.set(0, 0.35 * s, Math.PI / 2); head.add(b); return b; });
  const mouth = sph(0.034, mat('#4a1212', { roughness: 0.5 }), 0, -0.125, 0.262, 1, 0.6, 0.5); head.add(mouth);
  const smile = tor(0.05, 0.011, black, 0, -0.1, 0.275, Math.PI); smile.rotation.z = Math.PI; head.add(smile);
  if (c.stache) [1, -1].forEach((s) => { const m = sph(0.06, mat(c.hair, { roughness: 0.9 }), 0.052 * s, -0.082, 0.285, 1.15, 0.5, 0.6); m.rotation.z = -0.35 * s; head.add(m); });
  if (c.glasses) [1, -1].forEach((s) => { const t = tor(0.068, 0.01, mat(c.glasses, { metalness: 0.5, roughness: 0.3 }), 0.108 * s, 0.03, 0.3); t.rotation.y = 0.25 * s; head.add(t); });

  const hairM = mat(c.hair, { roughness: 0.9 }); let pom = null;
  if (c.hat === 'beanie') { head.add(sph(0.312, hairM, 0, 0.0, -0.035, 1.0, 0.92, 0.94)); const h = ribbedHat(c.hatC, c.hatD); h.position.y = 0.1; h.rotation.x = -0.12; pom = sph(0.085, mat('#fff8ec', { roughness: 1 }), 0, 0.37, 0); h.add(pom); head.add(h); }
  if (c.hat === 'shawl') {
    const tex = canvasTex(256, 256, (x) => { x.fillStyle = c.hatC; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 46; i++) { const px = (i * 73) % 256, py = (i * 131) % 256; x.fillStyle = ['#ffe08a', '#ffffff', '#7be0b0'][i % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + 7 * Math.cos(k * 1.256), py + 7 * Math.sin(k * 1.256), 5, 0, 7); x.fill(); } x.fillStyle = '#d63a3a'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); } });
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }); const s = sph(0.345, m, 0, 0.025, -0.075, 1.03, 1, 0.97); head.add(s, sph(0.25, m, 0, -0.27, -0.02, 1, 0.45, 0.9), sph(0.055, mat(c.hatC), 0, -0.27, 0.2));
    head.add(sph(0.2, mat('#d8d8de'), 0, 0.14, 0.12, 1, 0.5, 0.75));
  }
  if (c.hat === 'ushanka') { head.add(sph(0.31, hairM, 0, 0, -0.03, 1, 0.92, 0.94), cyl(0.29, 0.31, 0.2, mat(c.hatC), 0, 0.12, -0.01), box(0.5, 0.15, 0.1, mat(c.hatD, { roughness: 1 }), 0, 0.12, 0.27, 0.05)); [1, -1].forEach((s) => head.add(box(0.1, 0.34, 0.24, mat(c.hatD, { roughness: 1 }), 0.315 * s, -0.16, 0, 0.05))); }
  if (c.hat === 'beret') { head.add(sph(0.33, hairM, 0, 0.0, -0.05, 1.05, 0.98, 0.95), sph(0.15, hairM, 0.25, -0.22, -0.04, 0.75, 1.4, 0.8), sph(0.15, hairM, -0.25, -0.22, -0.04, 0.75, 1.4, 0.8)); const b = grp(sph(0.33, mat(c.hatC, { roughness: 0.95 }), 0, 0, 0, 1.08, 0.38, 1.05), cyl(0.012, 0.02, 0.07, mat(c.hatD), 0, 0.12, 0)); b.position.set(0.04, 0.26, -0.02); b.rotation.z = -0.22; head.add(b); }
  if (c.hat === 'cap') { head.add(sph(0.312, hairM, 0, 0.0, -0.035, 1.0, 0.95, 0.95), sph(0.315, mat(c.hatC), 0, 0.15, -0.03, 1.02, 0.7, 1.0), box(0.36, 0.035, 0.2, mat(c.hatD), 0, 0.185, 0.3, 0.015)); }
  if (c.hat === 'ears') { head.add(sph(0.32, mat(c.hatC, { roughness: 1 }), 0, 0.05, -0.05, 1.05, 1, 1)); [1, -1].forEach((s) => head.add(sph(0.1, mat(c.hatD, { roughness: 1 }), 0.21 * s, 0.33, -0.02, 1, 1, 0.6))); }

  body.position.y = 0.42; g.scale.setScalar(c.scale);
  return { g, body, torso, head, armL, armR, legL, legR, eyes, eyeM, brows, mouth, smile, pom, c };
}

// Универсальная поза. Все параметры необязательны.
export function pose(r, t, p = {}) {
  const { x = 0, y = 0, z = 0, ry = 0, walk = 0, sit = 0, shiver = 0, talk = 0, armL = [0, 0.12, 0.25], armR = [0, 0.12, 0.25], yaw = 0, pitch = 0, roll = 0, brow = 0, happy = 1, bob = 0, squash = 0, dance = 0, dark = 0, seed = 0, lean = 0 } = p;
  const s1 = Math.sin(t * 60 + seed) * shiver * 0.012, br = Math.sin(t * 2.4 + seed) * 0.01;
  r.g.position.set(x + s1, y, z); r.g.rotation.set(0, ry, 0);
  const wp = t * 11 + seed, sw = Math.sin(wp) * walk;
  const hipY = lerp(0.42, 0.1, sit);
  r.body.position.set(0, hipY + Math.abs(Math.cos(wp)) * 0.05 * walk + bob + Math.abs(Math.sin(t * 7 + seed)) * 0.06 * dance, 0);
  r.body.rotation.set(lean + 0.08 * walk, 0, Math.sin(t * 7 + seed) * 0.07 * dance + roll * 0.3);
  r.body.scale.set(1 + squash * 0.35, 1 - squash * 0.3, 1 + squash * 0.35);
  r.torso.scale.y = 1 + br;
  const L = (leg, k) => { leg.hip.rotation.x = lerp(-k * 0.75, -Math.PI / 2 + 0.12, sit); leg.kn.rotation.x = lerp(Math.max(0, -k) * 0.9, Math.PI / 2 - 0.15 + Math.sin(t * 4 + seed + leg.hip.position.x * 9) * 0.12, sit); };
  L(r.legL, sw); L(r.legR, -sw);
  const A = (a, v, s, k) => { a.sh.rotation.set(v[0] + k * 0.8 + s1 * 6, 0, v[1] * s); a.el.rotation.set(-v[2], 0, 0); };
  A(r.armL, armL, 1, sw); A(r.armR, armR, -1, -sw);
  r.head.rotation.set(pitch + s1 * 3, yaw, roll + Math.sin(t * 1.7 + seed) * 0.025);
  const bl = (t * 0.9 + seed * 0.37) % 2.6 < 0.11 ? 0.12 : 1;
  r.eyes.forEach((e) => { e.scale.set(1 + dark * 0.35, bl * (1 + dark * 0.25), 1); });
  r.eyeM.emissiveIntensity = dark * 1.6;
  r.brows.forEach((b, i) => { const s = i ? -1 : 1; b.rotation.z = Math.PI / 2 + brow * 0.45 * s; b.position.y = 0.128 + (happy > 0.5 ? 0.012 : 0) - brow * 0.012; });
  const o = talk ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + seed) * Math.sin(t * 7.3)) : 0;
  const open = Math.max(o, shiver * 0.5, happy < 0.5 ? 0.5 : 0);
  r.mouth.visible = open > 0.05; r.mouth.scale.set(1 + (shiver ? 0.5 : 0), 0.35 + open * 1.1, 0.5);
  r.smile.visible = !r.mouth.visible;
  if (r.pom) r.pom.position.x = Math.sin(t * 9 + seed) * 0.012 * (1 + walk * 2 + dance * 2);
}
