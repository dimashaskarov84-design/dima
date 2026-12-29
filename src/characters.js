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

const i9 = (a, b) => b || a;
// гладкая сфера: на крупных планах граница волос и кожи не рвётся
const fine = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = sph(r, m, x, y, z, sx, sy, sz); o.geometry = new THREE.SphereGeometry(r, 64, 44); return o; };
export function makeChar(o = {}) {
  const c = { skin: PAL.skin, coat: '#1f9e63', coatD: '#157247', pants: '#27304f', boots: '#6b3a1e', hair: '#d9661f', glove: null, hat: 'beanie', hatC: '#ffbf1f', hatD: '#e09a00', scale: 1, ...o };
  const skin = mat(c.skin, { roughness: 0.6 }), coat = mat(c.coat, { roughness: 0.6 }), coatD = mat(c.coatD), pants = mat(c.pants), boots = mat(c.boots), black = mat('#120d10', { roughness: 0.25 });
  const hand = c.glove ? mat(c.glove) : skin;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);

  // туловище: летом майка и комбинезон, зимой пуховик из «колец»
  const torso = grp();
  if (c.summer) {
    const prof = (y) => 0.215 + 0.045 * Math.sin(Math.min(1, (y + 0.06) / 0.4) * 2.6) - Math.max(0, y - 0.32) * 0.55, n = c.stripe ? 9 : 1, st = c.stripe && mat(c.stripe, { roughness: 0.7 });
    for (let i = 0; i < n; i++) { const y0 = -0.06 + (i * 0.52) / n, h = 0.52 / n; const k = c.stripe ? 4 : 22, q = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: k + 1 }, (_, j) => new THREE.Vector2(prof(y0 + (h * j) / k), y0 + (h * j) / k)), 40), i % 2 && st ? st : coat); q.castShadow = q.receiveShadow = true; q.scale.z = 0.84; torso.add(q); }
    torso.add(sph(prof(0.46), i9(coat, st), 0, 0.455, 0, 1, 0.45, 0.84), fine(0.238, c.bib ? mat(c.bib) : pants, 0, -0.045, 0, 1.02, 0.46, 0.9), cyl(0.09, 0.1, 0.1, skin, 0, 0.46, 0));
    if (c.bib) { const b = mat(c.bib, { roughness: 0.7 }); torso.add(box(0.3, 0.27, 0.05, b, 0, 0.06, 0.2, 0.02), box(0.13, 0.1, 0.03, mat(c.coatD), 0, 0.14, 0.225, 0.01)); [1, -1].forEach((k) => { const q = box(0.05, 0.3, 0.03, b, 0.115 * k, 0.24, 0.185, 0.01); q.rotation.x = -0.22; torso.add(q, sph(0.022, mat('#ffd34a', { metalness: 0.5, roughness: 0.3 }), 0.115 * k, 0.3, 0.215)); }); }
  } else {
    [[0.2, 0.07, 1], [0.235, 0.19, 1], [0.235, 0.31, 1], [0.2, 0.42, 0.95]].forEach(([r, y]) => torso.add(sph(r, coat, 0, y, 0, 1, 0.48, 0.86)));
    torso.add(box(0.025, 0.4, 0.02, coatD, 0, 0.06, 0.195, 0.008));
  }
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
    const low = c.summer ? skin : coat, k = c.summer ? 0.8 : 1; el.add(sph(0.088 * k, low, 0, 0, 0), sph(0.082 * k, low, 0, -0.1, 0, 1, c.summer ? 1.25 : 0.85, 1), sph(0.066, hand, 0, -0.2, 0, 1, 1.1, 1), sph(0.028, hand, -0.05 * s, -0.18, 0.03, 1, 1.4, 1));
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
  head.add((c.summer ? fine : sph)(0.3, skin, 0, 0, 0, 1.02, 0.95, 0.97));
  head.add(sph(0.06, skin, 0.3, -0.03, 0, 0.6, 1, 0.8), sph(0.06, skin, -0.3, -0.03, 0, 0.6, 1, 0.8));
  head.add(sph(0.042, mat(c.nose || '#e79a72', { roughness: 0.5 }), 0, -0.035, 0.3));
  const blush = mat('#ee7f6d', { roughness: 0.8, transparent: true, opacity: 0.55, depthWrite: false });
  [1, -1].forEach((s) => { const b = sph(0.05, blush, 0.17 * s, -0.07, 0.232, 1, 0.65, 0.3); b.rotation.y = 0.6 * s; b.castShadow = false; head.add(b); });
  const eyeM = new THREE.MeshStandardMaterial({ color: '#120d10', roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0 });
  const eyes = [1, -1].map((s) => { const e = grp(sph(0.036, eyeM, 0, 0, 0, 1, 1.55, 0.6), sph(0.011, mat('#fff', { emissive: '#fff', emissiveIntensity: 0.6 }), 0.012, 0.025, 0.02)); e.position.set(0.105 * s, 0.03, 0.276); e.rotation.y = 0.33 * s; e.userData.x = e.position.x; head.add(e); return e; });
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
  if (c.hat === 'cap') { head.add((c.summer ? fine(0.322, hairM, 0, 0.01, -0.062, 1.02, 0.96, 0.94) : sph(0.312, hairM, 0, 0.0, -0.035, 1.0, 0.95, 0.95)), (c.summer ? fine(0.33, mat(c.hatC), 0, 0.155, -0.03, 1.03, 0.7, 1.02) : sph(0.315, mat(c.hatC), 0, 0.15, -0.03, 1.02, 0.7, 1.0)), box(0.36, 0.035, 0.2, mat(c.hatD), 0, 0.185, 0.3, 0.015)); }
  if (c.hat === 'ears') { head.add(sph(0.32, mat(c.hatC, { roughness: 1 }), 0, 0.05, -0.05, 1.05, 1, 1)); [1, -1].forEach((s) => head.add(sph(0.1, mat(c.hatD, { roughness: 1 }), 0.21 * s, 0.33, -0.02, 1, 1, 0.6))); }

  if (c.hat === 'panama' || c.hat === 'straw') { const r = c.hat === 'straw' ? 0.52 : 0.43, hm = mat(c.hatC, { roughness: 0.95 }); head.add(fine(0.322, hairM, 0, 0.01, -0.062, 1.02, 0.97, 0.94)); const h = grp(cyl(0.245, 0.315, 0.2, hm, 0, 0.0, 0, 30), sph(0.245, hm, 0, 0.2, 0, 1, 0.38, 1), cyl(0.319, 0.322, 0.06, mat(c.hatD), 0, 0.015, 0, 30), cyl(0.31, r, 0.055, hm, 0, -0.035, 0, 34)); h.position.set(0, 0.15, -0.01); h.rotation.x = -0.1; head.add(h); }
  if (c.hat === 'hair') { head.add(fine(0.335, hairM, 0, 0.05, -0.066, 1.04, 0.98, 0.97)); for (let i = 0; i < 5; i++) head.add(sph(0.1, hairM, -0.18 + i * 0.09, 0.25 + 0.02 * (i % 2), 0.17, 1, 0.75, 0.8)); if (c.long) [1, -1].forEach((q) => head.add(sph(0.14, hairM, 0.26 * q, -0.2, -0.05, 0.75, 1.7, 0.85))); }
  if (c.hat === 'bald') { head.add(fine(0.33, hairM, 0, -0.06, -0.085, 1.03, 0.56, 0.9)); }
  if (c.beard) { head.add(sph(0.2, mat(c.beard, { roughness: 1 }), 0, -0.24, 0.13, 1.05, 0.95, 0.75), sph(0.1, mat(c.beard, { roughness: 1 }), 0.19, -0.14, 0.14, 0.8, 1.3, 0.8), sph(0.1, mat(c.beard, { roughness: 1 }), -0.19, -0.14, 0.14, 0.8, 1.3, 0.8)); }
  if (c.shades) { const m = mat('#14141c', { roughness: 0.12, metalness: 0.3 }); [1, -1].forEach((q) => { const l = sph(0.082, m, 0.108 * q, 0.03, 0.29, 1, 0.8, 0.35); l.rotation.y = 0.3 * q; head.add(l); }); head.add(box(0.1, 0.02, 0.02, m, 0, 0.035, 0.31, 0.005)); }

  bakeInPlace(torso, new Set()); bakeInPlace(head, new Set([...eyes, ...brows, mouth, smile, pom]));
  [armL, armR].forEach((a) => { bakeInPlace(a.el, new Set([a.grip])); bakeInPlace(a.sh, new Set([a.el])); }); [legL, legR].forEach((l) => { bakeInPlace(l.kn, new Set()); bakeInPlace(l.hip, new Set([l.kn])); });
  body.position.y = 0.42; g.scale.setScalar(c.scale);
  return { g, body, torso, head, armL, armR, legL, legR, eyes, eyeM, brows, mouth, smile, pom, c };
}

