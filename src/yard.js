// Декорация «двор зимой»: пятиэтажки, ели, фонари, снеговик, машины в снегу. От сумерек до новогодней ночи.
import { THREE, mat, glow, metal, box, cyl, cylX, cylZ, sph, tor, grp, at, sign, canvasTex, rnd, lerp, clamp } from './kit.js';
import { firGeo, facadeTex } from './world.js';
import { bakeInPlace } from './motion.js';

export function makeYard(scene, renderer) {
  const W = {}, snowM = mat('#eaf2ff', { roughness: 0.95 }), still = (o) => { bakeInPlace(o, new Set()); return o; };
  const grad = (st) => canvasTex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); st.forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const dusk = grad([[0, '#16246a'], [0.25, '#3452b8'], [0.4, '#7a83e0'], [0.48, '#ffa9b0'], [0.52, '#ffd6a6'], [1, '#ffd6a6']]);
  const night = canvasTex(1024, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, '#070b2c'], [0.3, '#101a55'], [0.47, '#2b3a94'], [0.53, '#3b4aa8'], [1, '#3b4aa8']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.globalAlpha = 0.3 + 0.7 * rnd(i + 11); g.fillStyle = i % 4 ? '#ffffff' : '#ffe6b0'; g.beginPath(); g.arc(rnd(i + 3) * w, rnd(i + 7) * h * 0.47, 0.5 + rnd(i + 2) ** 5 * 1.3, 0, 7); g.fill(); } });
  const dome = (map, r, o) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false, ...o })); scene.add(m); return m; };
  W.sky = dome(dusk, 95, {}); W.sky.renderOrder = -3; W.nightSky = dome(night, 94, { transparent: true, opacity: 0 }); W.nightSky.renderOrder = -2;
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ map: dusk, side: THREE.BackSide }))); const fl = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 5) })); fl.position.set(-3, 6, 4); es.add(fl);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(es, 0.03).texture; scene.environmentIntensity = 0.55; scene.fog = new THREE.Fog('#8f96e0', 30, 85);
  W.hemi = new THREE.HemisphereLight('#a9bdff', '#cfd3f7', 1.05); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight('#ffe0c4', 2.4); W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -0.0004; W.sun.shadow.normalBias = 0.03; W.sun.shadow.radius = 3; scene.add(W.sun, W.sun.target);
  W.aimSun = (x, y, z, s) => { W.sun.target.position.set(x, y, z); W.sun.position.set(x - 8, y + 15, z + 11); const c = W.sun.shadow.camera; if (c.right !== s) { c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 50; c.updateProjectionMatrix(); } };

  // земля: снег с тропинками
  const gt = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#e6eeff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.globalAlpha = 0.5; g.fillStyle = ['#d5e1fb', '#f6f9ff', '#dbe5fc'][i % 3]; g.beginPath(); g.ellipse(rnd(i) * w, rnd(i + 5) * h, 6 + rnd(i + 2) * 34, 3 + rnd(i + 3) * 12, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    const P = (pts, d) => { g.strokeStyle = '#b9c7ee'; g.lineCap = 'round'; g.lineWidth = d; g.beginPath(); g.moveTo(...pts[0]); g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); g.stroke(); g.strokeStyle = '#c6d2f3'; g.lineWidth = d * 0.72; g.stroke(); };
    P([[0, 610], [250, 560], [380, 650], [512, 560]], 62); P([[1024, 580], [800, 640], [640, 520], [512, 560]], 62); P([[300, 240], [330, 380], [420, 420], [512, 540]], 40); P([[730, 240], [700, 380], [600, 420], [512, 540]], 40);
    g.fillStyle = '#c6d2f3'; g.beginPath(); g.ellipse(512, 556, 150, 82, 0, 0, 7); g.fill(); for (let i = 0; i < 260; i++) { const a = rnd(i) * 6.28, r = rnd(i + 4) ** 0.5; g.fillStyle = i % 2 ? '#b3c2ec' : '#d8e2fb'; g.beginPath(); g.ellipse(512 + Math.cos(a) * r * 150, 556 + Math.sin(a) * r * 80, 4, 2.4, a, 0, 7); g.fill(); }
  });
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 })); gp.rotation.x = -Math.PI / 2; gp.position.z = -1.2; gp.receiveShadow = true; scene.add(gp);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), snowM); far.rotation.x = -Math.PI / 2; far.position.y = -0.03; far.receiveShadow = true; scene.add(far);

  // пятиэтажки буквой «П»
  const walls = ['#e39a78', '#8fa6d8', '#d9b27a', '#a48fd0', '#7fb3b8'], tex = walls.map((c, i) => facadeTex(i + 3, c));
  const house = (n, seed) => { const g = grp(), w = 7.6; for (let i = 0; i < n; i++) { const [m, e] = tex[(i + seed) % 5], x = (i - (n - 1) / 2) * w, fm = new THREE.MeshStandardMaterial({ map: m, emissiveMap: e, emissive: '#ffffff', emissiveIntensity: 0.7, roughness: 0.9 }), wm = mat(walls[(i + seed) % 5], { roughness: 0.9 }); (W.win ||= []).push(fm);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 10, 5), [wm, wm, snowM, snowM, fm, wm]); b.position.set(x, 5, -2.5); b.receiveShadow = b.castShadow = true; g.add(b); const d = grp(box(w + 0.16, 0.42, 5.5, snowM, x, 9.95, -2.5, 0.18), box(0.22, 10, 0.12, '#f6eadb', x - w / 2, 0, 0.02, 0.02));
    [[1, 1], [-1, 2], [1, 3], [-1, 3]].forEach(([s, r]) => { const y = 2.02 + (r - 1) * 1.914 + 0.35; d.add(box(1.75, 0.62, 0.6, ['#fff3dc', '#7fc4d8', '#f08a6a'][(i + r) % 3], x + s * 1.83, y, 0.3, 0.03), box(1.8, 0.1, 0.66, snowM, x + s * 1.83, y + 0.6, 0.3, 0.05)); });
    d.add(box(1.05, 1.9, 0.12, '#7a4630', x, 0, 0.03, 0.02), box(1.6, 0.13, 1.1, '#cfd8f3', x, 2.05, 0.5, 0.03), box(1.66, 0.13, 1.16, snowM, x, 2.17, 0.5, 0.06), cyl(0.04, 0.04, 2.05, '#5b6aa0', x - 0.7, 0, 0.95), cyl(0.04, 0.04, 2.05, '#5b6aa0', x + 0.7, 0, 0.95), at(sign(`№ ${i + 1 + seed}`, 0.62, 0.24, { bg: '#2f5fd0', glowK: 0.7 }), x, 1.92, 0.12)); for (let k = 0; k < 3; k++) d.add(sph(0.075, glow(['#ffcf5a', '#ff6a5a', '#7dff9a'][k], 3), x - 0.45 + k * 0.45, 2.02, 1.07)); g.add(still(d)); } return g; };
  scene.add(at(house(5, 0), 0, 0, -11), at(house(3, 2), -20.5, 0, 1.0, Math.PI / 2), at(house(3, 4), 20.5, 0, 1.0, -Math.PI / 2));

  const inst = (geo, m, list, sh = true) => { const I = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, s, ry = 0, sy = s], i) => { o.position.set(x, y, z); o.scale.set(s, sy, s); o.rotation.y = ry; o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.castShadow = sh; I.receiveShadow = true; I.frustumCulled = false; scene.add(I); return I; };
  const dr = []; for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283, r = 1 + rnd(i) * 0.16, x = Math.cos(a) * 14.6 * r, z = -1 + Math.sin(a) * 7.6 * r; if (z < 5) dr.push([x, -0.1, z, 0.6 + rnd(i + 2) * 0.7, 0, 0.25 + rnd(i + 8) * 0.28]); } inst(new THREE.SphereGeometry(1, 18, 12), snowM, dr);
  const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), t1 = [], t2 = []; [[-14.5, -7.6], [-11.4, -7.2], [-7.6, -7.9], [-3.6, -7.7], [3.9, -7.8], [7.4, -7.4], [11.2, -7.7], [14.3, -7.0], [-15.6, -3.2], [15.8, -3.4], [-15.4, 3.8], [15.6, 3.6]].forEach(([x, z], i) => (i % 2 ? t1 : t2).push([x, -0.05, z, 0.72 + rnd(i + 3) * 0.35, i])); inst(firGeo(1), vm, t1); inst(firGeo(4), vm, t2);
  // фонари по кругу двора, на них потом повиснут гирлянды
  const lm = metal('#2b3357'); W.posts = [[-9.4, -5.6], [0.0, -6.3], [9.4, -5.6], [-11.2, 1.6], [11.2, 1.6]]; W.posts.forEach(([x, z]) => scene.add(still(grp(cyl(0.06, 0.1, 5.0, lm, x, 0, z), sph(0.26, glow('#ffd58a', 3.2), x, 5.12, z, 1, 0.8, 1), sph(0.3, snowM, x, 5.33, z, 1.1, 0.35, 1.1)))));
  W.lamps = [[-6, 4.2, -4.2], [6, 4.2, -4.2]].map(([x, y, z]) => { const l = new THREE.PointLight('#ffb765', 12, 16, 1.8); l.position.set(x, y, z); scene.add(l); return l; });
  // снеговик, лавочка, машины под снегом, качели
  const sm = grp(sph(0.5, snowM, 0, 0.42, 0), sph(0.37, snowM, 0, 1.08, 0), sph(0.27, snowM, 0, 1.58, 0), cyl(0.2, 0.24, 0.3, '#2f6fe0', 0, 1.76, 0), cyl(0.33, 0.33, 0.04, '#2f6fe0', 0, 1.76, 0), sph(0.035, '#16131c', 0.09, 1.64, 0.245), sph(0.035, '#16131c', -0.09, 1.64, 0.245), sph(0.04, '#16131c', 0, 1.16, 0.36), sph(0.04, '#16131c', 0, 0.98, 0.36)); const no = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 12).rotateX(Math.PI / 2), mat('#ff8a2a')); no.position.set(0, 1.56, 0.4); const sc = tor(0.25, 0.07, mat('#e8492c'), 0, 1.36, 0); sc.rotation.x = Math.PI / 2; sm.add(no, sc); scene.add(at(still(sm), -8.0, 0, -3.8, 0.4));
  const car = (c) => still(grp(box(2.9, 0.55, 1.35, c, 0, 0.28, 0, 0.16), box(1.6, 0.55, 1.2, c, -0.1, 0.78, 0, 0.18), box(1.64, 0.36, 1.1, '#22305e', -0.1, 0.86, 0, 0.1), box(1.7, 0.22, 1.25, snowM, -0.1, 1.27, 0, 0.1), box(0.8, 0.16, 1.2, snowM, 1.05, 0.79, 0, 0.07), sph(0.1, glow('#fff0c0', 1.5), 1.42, 0.58, 0.45), sph(0.1, glow('#fff0c0', 1.5), 1.42, 0.58, -0.45), ...[[-0.9, 0.62], [0.9, 0.62], [-0.9, -0.62], [0.9, -0.62]].map(([x, z]) => cylZ(0.3, 0.2, '#1c1d28', x, 0.3, z))));
  scene.add(at(car('#ff5a4a'), 9.8, 0, -7.6 + 0.4, 0.12), at(car('#38b6ff'), 13.0, 0, -5.2, 0.9), at(car('#ffd34a'), -12.6, 0, -4.9, -0.8));
  const sw = grp(...[-1.1, 1.1].flatMap((x) => [[-0.5, 0.22], [0.5, -0.22]].map(([z, r]) => { const l = cyl(0.05, 0.05, 2.3, '#ffd34a', x, 0, z * 0.9); l.rotation.x = -r * 0.9; return l; })), cylX(0.05, 2.4, '#e8492c', 0, 2.22, 0), ...[-0.25, 0.25].map((x) => cyl(0.014, 0.014, 1.5, '#5b6aa0', x, 0.7, 0)), box(0.7, 0.06, 0.32, '#38b6ff', 0, 0.68, 0), box(0.7, 0.07, 0.32, snowM, 0, 0.73, 0)); scene.add(at(still(sw), 7.6, 0, -4.4, -0.35));

  const N = 700, pos = new Float32Array(N * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flake = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  W.snow = new THREE.Points(pg, new THREE.PointsMaterial({ map: flake, size: 0.115, transparent: true, depthWrite: false })); W.snow.frustumCulled = false; scene.add(W.snow);
  W.updateSnow = (t, wind = 0.5) => { const mod = (a, b) => ((a % b) + b) % b; for (let i = 0; i < N; i++) { const v = 0.8 + rnd(i) * 0.8; pos[i * 3] = -14 + mod(rnd(i + 1) * 28 + t * wind * (1 + rnd(i + 8)) + Math.sin(t + i) * 0.3, 28); pos[i * 3 + 1] = mod(rnd(i + 2) * 11 - t * v, 11); pos[i * 3 + 2] = -8 + rnd(i + 3) * 17; } pg.attributes.position.needsUpdate = true; };
  // k: 0 сумерки .. 1 ночь
  const c0 = new THREE.Color(), L3 = (o, a, b, k) => o.set(a).lerp(c0.set(b), k);
  W.setNight = (k) => { W.nightSky.material.opacity = clamp(k); W.nightSky.visible = k > 0.002; L3(scene.fog.color, '#8f96e0', '#2f3d92', k); L3(W.hemi.color, '#a9bdff', '#7f93f5', k); L3(W.hemi.groundColor, '#cfd3f7', '#8a96e6', k); W.hemi.intensity = lerp(1.05, 0.62, k); L3(W.sun.color, '#ffe0c4', '#c3d2ff', k); W.sun.intensity = lerp(2.4, 0.95, k); W.lamps.forEach((l) => { l.intensity = lerp(8, 30, k); }); W.win.forEach((m) => { m.emissiveIntensity = lerp(0.55, 1.15, k); }); };
  return W;
}
