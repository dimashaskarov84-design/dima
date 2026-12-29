// Общая декорация: зимняя вечерняя улица, снег, небо, свет.
import { THREE, mergeGeometries, mat, glow, metal, box, cyl, sph, cap, grp, canvasTex, rnd, lerp, PAL } from './kit.js';

export function colored(geo, hex) { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo.index ? geo.toNonIndexed() : geo; }
export function firGeo(seed) {
  const parts = [colored(new THREE.CylinderGeometry(0.12, 0.17, 0.8, 8).translate(0, 0.4, 0), '#6b4226')];
  for (let i = 0; i < 5; i++) {
    const r = 1.35 * (1 - i * 0.175), h = 1.15, y = 0.55 + i * 0.68;
    const jag = (g, k) => { const p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const a = Math.atan2(p.getZ(j), p.getX(j)), q = 1 + 0.16 * Math.cos(a * 9 + seed + i) * k; p.setX(j, p.getX(j) * q); p.setZ(j, p.getZ(j) * q); p.setY(j, p.getY(j) - 0.1 * Math.cos(a * 9 + seed + i)); } return g; };
    parts.push(colored(jag(new THREE.ConeGeometry(r, h, 36, 1), 1).translate(0, y + h / 2, 0), i % 2 ? '#1d5c4a' : '#184f44'));
    parts.push(colored(jag(new THREE.ConeGeometry(r * 0.8, h * 0.86, 36, 1), 1.6).translate(0.03, y + h / 2 + 0.16, 0.04), '#e9f2ff'));
  }
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
export function facadeTex(seed, wall) {
  const draw = (em) => (g, w, h) => {
    g.fillStyle = em ? '#000' : wall; g.fillRect(0, 0, w, h);
    if (!em) { g.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); }
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      const x = 22 + c * 82, y = 26 + r * 98, lit = rnd(seed * 31 + r * 7 + c * 3) > 0.6, col = ['#ffc861', '#ffdf9a', '#ff9d4d', '#ffd27a'][Math.floor(rnd(seed + r + c * 5) * 4)];
      if (!em) { g.fillStyle = '#f2e6d8'; g.fillRect(x - 5, y - 5, 58, 72); g.fillStyle = lit ? col : '#2a3a6b'; g.fillRect(x, y, 48, 62); g.fillStyle = '#f2e6d8'; g.fillRect(x + 22, y, 4, 62); g.fillRect(x, y + 20, 48, 4); g.fillStyle = '#eef4ff'; g.fillRect(x - 8, y + 66, 64, 8); }
      else if (lit) { g.fillStyle = col; g.fillRect(x, y, 48, 62); g.fillStyle = '#000'; g.fillRect(x + 22, y, 4, 62); g.fillRect(x, y + 20, 48, 4); }
    }
  };
  return [canvasTex(512, 512, draw(false)), canvasTex(512, 512, draw(true))];
}

export function makeWorld(scene, renderer) {
  const W = {};
  // небо
  const skyTex = canvasTex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, '#0f1a4f'], [0.28, '#28409a'], [0.42, '#6474d6'], [0.485, '#f0a3b4'], [0.52, '#ffd2a8'], [1, '#ffd2a8']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 24), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })); scene.add(W.sky);
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));
  const fl = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 5) })); fl.position.set(-3, 6, 4); es.add(fl);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog('#8f96e0', 30, 85);

  W.hemi = new THREE.HemisphereLight('#9fb6ff', '#c7cdf5', 1.0); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight('#ffe0c4', 2.3); W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -0.0004; W.sun.shadow.normalBias = 0.03; W.sun.shadow.radius = 3; scene.add(W.sun, W.sun.target);
  W.aimSun = (x, y, z, s) => { W.sun.target.position.set(x, y, z); W.sun.position.set(x - 7, y + 13, z + 11); const c = W.sun.shadow.camera; if (c.right !== s) { c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 45; c.updateProjectionMatrix(); } };

  // земля, дорога
  const snowM = mat(PAL.snow, { roughness: 0.95 });
  const L = 190;
  const g0 = box(L, 0.4, 40, snowM, 0, -0.4, -18.4, 0); g0.castShadow = false; scene.add(g0);
  const g1 = box(L, 0.4, 20, snowM, 0, -0.4, 18.6, 0); scene.add(g1);
  const road = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#4d5a8f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(235,243,255,${0.05 + rnd(i) * 0.13})`; g.fillRect(rnd(i + 9) * w, rnd(i + 77) * h, 20 + rnd(i + 5) * 130, 2 + rnd(i + 3) * 5); }
    [[0, 34], [h - 34, 34], [h / 2 - 40, 80]].forEach(([y, d]) => { g.fillStyle = 'rgba(233,242,255,.55)'; for (let x = 0; x < w; x += 8) g.fillRect(x, y - 5 + 6 * Math.sin(x * 0.0123 * 2) + 5 * rnd(x), 8, d); });
    g.fillStyle = '#ffd34a'; for (let x = 40; x < w; x += 256) g.fillRect(x, h / 2 - 7, 130, 14);
  });
  road.wrapS = THREE.RepeatWrapping; road.repeat.set(L / 14, 1);
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(L, 7), new THREE.MeshStandardMaterial({ map: road, roughness: 0.55 })); rd.rotation.x = -Math.PI / 2; rd.position.set(0, -0.12, 5.1); rd.receiveShadow = true; scene.add(rd);
  const tiles = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#c9d2ee'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ['#bcc7ea', '#cfd8f3', '#c3cdec'][(x * 5 + y * 3) % 3]; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } });
  tiles.wrapS = THREE.RepeatWrapping; tiles.repeat.set(L / 5, 1);
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.6), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.9 })); sw.rotation.x = -Math.PI / 2; sw.position.set(0, 0.006, 0.3); sw.receiveShadow = true; scene.add(sw);
  scene.add(box(L, 0.14, 0.16, '#aeb9de', 0, -0.13, 1.6, 0));

  // сугробы, ели, дома
  const inst = (geo, m, list) => { const I = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, s, ry = 0, sy = s], i) => { o.position.set(x, y, z); o.scale.set(s, sy, s); o.rotation.y = ry; o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; scene.add(I); return I; };
  const drifts = []; for (let i = 0; i < 130; i++) { const x = -90 + i * 1.4 + rnd(i) * 0.8; drifts.push([x, -0.1, -1.9 - rnd(i + 4) * 1.6, 0.6 + rnd(i + 2) * 0.7, 0, 0.28 + rnd(i + 8) * 0.3]); if (i % 2) drifts.push([x, -0.15, 9.2 + rnd(i + 14) * 1.3, 0.7 + rnd(i + 22) * 0.6, 0, 0.35]); }
  inst(new THREE.SphereGeometry(1, 18, 12), snowM, drifts);
  const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const t1 = [], t2 = []; for (let i = 0; i < 64; i++) (i % 2 ? t1 : t2).push([-88 + i * 2.8 + rnd(i) * 1.7, -0.1, -5.2 - rnd(i + 50) * 2.6, 0.72 + rnd(i + 30) * 0.5, rnd(i) * 6]);
  inst(firGeo(1), vm, t1); inst(firGeo(4), vm, t2);
  const walls = ['#6a70b8', '#5b7fb5', '#7d6fb8', '#4f7fa3', '#8a6aa8'];
  const facades = walls.map((c, i) => facadeTex(i + 1, c));
  for (let i = 0; i < 15; i++) {
    const [m, e] = facades[i % 5], w = 9 + rnd(i) * 2, h = 8 + rnd(i + 3) * 5, x = -88 + i * 12.4;
    const fm = new THREE.MeshStandardMaterial({ map: m, emissiveMap: e, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.9 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5), [mat(walls[i % 5]), mat(walls[i % 5]), snowM, snowM, fm, fm]); b.position.set(x, h / 2, -13); b.receiveShadow = true; scene.add(b);
    scene.add(box(w + 0.6, 0.6, 5.6, snowM, x, h, -13, 0.25), box(0.9, 1.3, 0.9, '#8a4a3a', x + 2, h + 0.4, -13));
  }
  // фонари
  const lampP = []; for (let x = -84; x < 90; x += 12) lampP.push(x);
  const lm = metal('#2b3357');
  lampP.forEach((x) => { const X = x + 0.6; scene.add(cyl(0.055, 0.09, 4.2, lm, X, 0, -2.0), box(0.09, 0.08, 1.1, lm, X, 4.15, -1.55), sph(0.2, glow('#ffd58a', 3.2), X, 4.08, -1.05, 1, 0.7, 1), sph(0.26, snowM, X, 4.27, -1.1, 1.1, 0.35, 1.2)); });
  // гирлянды между фонарями
  const gl = []; lampP.forEach((x) => { for (let k = 1; k < 16; k++) { const q = k / 16; gl.push([x + 0.6 + q * 12, 4.1 - 1.1 * 4 * q * (1 - q), -2.0, 0.055]); } });
  const gI = inst(new THREE.SphereGeometry(1, 8, 6), glow('#ffcf70', 4), gl); gI.castShadow = false;
  W.lamp = new THREE.PointLight('#ffb765', 14, 14, 1.8); W.lamp.position.set(-11.4, 3.8, -0.6); scene.add(W.lamp);

  // снегопад: положение чистая функция времени
  const N = 700, pos = new Float32Array(N * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flake = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  W.snow = new THREE.Points(pg, new THREE.PointsMaterial({ map: flake, size: 0.115, transparent: true, depthWrite: false, color: '#ffffff' })); W.snow.frustumCulled = false; scene.add(W.snow);
  W.updateSnow = (t, cx, cz, wind = 0.5, vx = 0) => {
    const mod = (a, b) => ((a % b) + b) % b;
    for (let i = 0; i < N; i++) { const v = 0.9 + rnd(i) * 0.9; pos[i * 3] = cx - 11 + mod(rnd(i + 1) * 22 + t * wind * (1 + rnd(i + 8)) + Math.sin(t + i) * 0.3 - cx - vx, 22); pos[i * 3 + 1] = mod(rnd(i + 2) * 9 - t * v, 9); pos[i * 3 + 2] = cz - 10 + rnd(i + 3) * 16; }
    pg.attributes.position.needsUpdate = true;
  };
  return W;
}
