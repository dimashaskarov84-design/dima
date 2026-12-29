// Выпуск 2: «Дачный туалет, который улетел в космос». Всё состояние чистая функция времени t.
import { THREE, mat, glow, box, sph, grp, at, canvasTex, clamp, lerp, ss, inOut, outCubic, pulse, rnd } from '/src/kit.js';
import { makeSummer } from '/src/summer.js';
import { makeChar } from '/src/characters.js';
import { Cast, assembler, bakeInPlace, shotCamera, path, hop, wob, fall, outBack, outExpo, noise } from '/src/motion.js';
import { sofa as makeSofa, drill as makeDrill } from '../01-ostanovka/parts.js';
import * as X from './parts.js';
const { H, NC } = X;

export function build({ scene, renderer, cue: c, line, end, duration, fps }) {
  const W = makeSummer(scene, renderer), S = new THREE.Group(); scene.add(S);
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { S.add(at(o, x, y, z, ry)); return o; }, gnd = (o, x = 0, y = 0, z = 0, ry = 0) => { scene.add(at(o, x, y, z, ry)); return o; }, still = (o) => { bakeInPlace(o, new Set()); return o; };
  const T = {
    plug: c('wifi', 'провести') + 0.12, wifi: c('wifi', 'вайфай'), sit: c('wifi', 'сидеть') - 0.1, wow: line('t_wow').start, run: line('queue').start, soon: line('b_soon').start,
    lounge: line('lounge').start, awn: c('lounge', 'навес') + 0.1, sofa: c('lounge', 'диван') + 0.12, tv: c('lounge', 'телевизор') + 0.1, cozy: line('cozy').start, only: c('cozy', 'Только') - 0.05, cant: line('k_cant').start,
    tower: line('tower').start, roof: c('tower', 'поднимает'), c1: c('tower', 'сверху') + 0.1, cEnd: c('tower', 'одну') + 0.05, land: c('tower', 'другую') + 0.25, stairs: line('stairs').start, runUp: line('d_run').start,
    lift: c('lift', 'появляется') - 0.15, car: c('lift', 'скоростной') + 0.1, dish: c('lift', 'спутниковая') + 0.25, all: line('pit').start, pit: c('pit', 'яма') - 0.1, bulk: line('b_bulk').start,
    pump: c('pump', 'насос') + 0.1, pipes: c('pump', 'трубы') - 0.1, tank: c('pump', 'бак') + 0.1, press: line('press').start, needle: c('press', 'стрелка'), red: c('press', 'красную'), burst: c('press', 'срывает') + 0.1, norm: line('k_norm').start,
    fly: c('fly', 'взлетает'), hold: line('t_hold').start, fix: line('fix').start, tape: c('fix', 'заклеивает'), fins: c('fix', 'стабилизаторы') + 0.05, wings: c('fix', 'солнечные') + 0.05, orbit: line('orbit').start, garden: line('k_garden').start,
    zero: line('zero').start, flush: c('zero', 'смывать') + 0.1, lid: line('t_lid').start, yay: line('congrats').start, end: line('end').start, up: c('end', 'Вверх') - 0.1, shout: line('b_end').start,
  };
  T.pov = Math.min(T.garden + 0.75, end('k_garden') - 0.3); T.paper = end('b_end') + 0.75;
  const TC = [1, 2, 3, 4].map((i) => lerp(T.c1, T.cEnd, (i - 1) / 3));
  const say = (id, t) => { const l = line(id), i = Math.floor((t - l.start) * 60); return i >= 0 && i < l.lips.length ? l.lips[i] : 0; }, during = (id, t, a = 0.1, b = 0.2) => t > line(id).start - a && t < line(id).end + b;

  // ---------- реквизит ----------
  const cabins = X.COL.map((_, i) => { const g = grp(), b = still(X.cabin(i)), d = X.door(i); bakeInPlace(d, new Set()); d.position.set(-0.625, 0.2, 0.73); d.scale.y = 0.87; g.add(b, d); add(g, 0, i * H, 0); return { g, d }; });
  const roof = add(grp()); roof.add(still(X.roof())); const rt = X.router(); roof.add(at(rt, 0.0, 0.33, 0.86)); const dish = X.dish(); dish.position.set(0, 0.52, 0.1); roof.add(dish);
  const wv = X.waves(3); add(wv, 0, H + 0.95, 0.9); const wvD = X.waves(4, '#5dffb0'); add(wvD); const step = add(still(box(0.72, 0.13, 1.2, '#a9713f')), -1.18, 0, 0.3);
  const DX = -3.75, deck = add(still(X.deck()), DX, 0, 0.1), awn = add(still(X.awning()), DX, 0.13, 0.1), sofa = add(still(makeSofa('#ff4f7d', '#d43562')), DX + 0.75, 0.15, -0.4), tv = add(X.tv(), DX - 1.3, 0.15, 0.0, 0.72);
  const lad = add(still(X.rung()), -0.9, 0, 0.25, Math.PI / 2), SX = 1.42, shaftIn = X.shaft(), shaft = add(grp(shaftIn), SX, 0, 0), wheel = shaftIn.userData.wheel, asmS = assembler(shaftIn, { skip: [wheel], from: [3.4, 2.4, 1.2], each: 0.36 }), car = add(still(X.car()), SX, 0.05, 0);
  const noz = add(still(X.nozzle()), 0, 0.02, 0), fl = add(X.flame(), 0, -0.6, 0), noz2 = add(still(X.nozzle()), DX, 0.02, 0.1), fl2 = add(X.flame(), DX, -0.35, 0.1); noz2.scale.setScalar(0.6); fl2.scale.setScalar(0.6);
  const fins = [[0.72, 0.66, -0.785], [-0.72, 0.66, -2.356], [0.72, -0.66, 0.785], [-0.72, -0.66, 2.356]].map(([x, z, r]) => add(still(X.fin()), x, 0.5, z, r));
  const wings = [[-0.8, Math.PI], [SX + 0.5, 0]].map(([x, r]) => add(X.wing(), x, 4 * H + 1.25, -0.1, r));
  const tapes = [0, 1, 2, 3, 4].map((i) => add(still(X.tape()), 0, (i + 1) * H - 0.02, 0)), ports = [0, 1, 2, 3, 4].map((i) => add(X.port(), 0, i * H + 1.06, 0.74)), dome = add(X.shell(), DX, 0, 0.1);
  const hatch = gnd(still(X.hatch()), 0.35, 0.01, 2.0), pit = gnd(still(grp(box(0.01, 0.01, 0.01, '#000'), sph(0.5, mat('#1c120d', { roughness: 1 }), 0, 0, 0, 1, 0.04, 1))), 0.35, 0.012, 2.0);
  const PX = 3.7, TX = 7.0, pump = gnd(X.pump(), PX, 0, 1.4), tank = gnd(X.gasTank(), TX, 0, 0.3), pw = pump.userData.wheel; bakeInPlace(pump, new Set([pw]));
  const p1 = gnd(X.pipe([[0.95, 0.12, 2.0], [1.7, 0.12, 2.0], [1.7, 0.5, 1.75], [3.1, 0.5, 1.45]])), p2 = gnd(X.pipe([[4.3, 0.5, 1.4], [5.1, 0.5, 1.4], [5.1, 1.5, 0.6], [5.6, 1.5, 0.3]])), asm1 = assembler(p1, { spread: 2.2, each: 0.3 }), asm2 = assembler(p2, { spread: 2.2, each: 0.3, seed: 4 });
  const crat = gnd(still(X.crater()), 0.05, 0.01, 0.3), post = gnd(X.post(), 1.75, 0, -0.1), roll = gnd(X.paper());

  // участок земли под меткой «наш огород»: грядки, домик и дырка на месте туалета
  const plot = new THREE.Mesh(new THREE.RingGeometry(0.001, 7.5, 48, 10), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.9, fog: false, map: canvasTex(1024, 1024, (g) => {
    for (let i = 0; i < 520; i++) { const a = rnd(i) * 6.28, q = rnd(i + 5) ** 0.6 * (330 + 110 * Math.sin(a * 3 + 1) + 40 * Math.sin(a * 7)); g.fillStyle = ['#5cb94c', '#6fc857', '#4ea746', '#82d164'][i % 4]; g.beginPath(); g.ellipse(512 + Math.cos(a) * q, 512 + Math.sin(a) * q, 20 + rnd(i + 9) * 42, 16 + rnd(i + 3) * 30, a, 0, 7); g.fill(); }
    g.strokeStyle = '#e2c08a'; g.lineWidth = 20; g.beginPath(); g.moveTo(250, 640); g.bezierCurveTo(420, 590, 600, 690, 790, 610); g.stroke();
    for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) { g.fillStyle = '#7b4f2e'; g.beginPath(); g.roundRect(300 + k * 44 + (k > 2 ? 170 : 0), 330 + j * 58, 36, 48, 7); g.fill(); for (let d = 0; d < 6; d++) { g.fillStyle = ['#a6e36a', '#ff8a2a', '#ff4433'][k % 3]; g.beginPath(); g.arc(310 + k * 44 + (k > 2 ? 170 : 0) + (d % 2) * 16, 340 + j * 58 + Math.floor(d / 2) * 14, 5.5, 0, 7); g.fill(); } }
    g.fillStyle = '#e8492c'; g.fillRect(462, 350, 96, 42); g.fillStyle = '#c9371d'; g.fillRect(462, 392, 96, 42); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(286, 316, 452, 264); g.fillStyle = '#7b4f2e'; g.beginPath(); g.arc(512, 512, 26, 0, 7); g.fill(); g.fillStyle = '#1c120d'; g.beginPath(); g.arc(512, 512, 16, 0, 7); g.fill();
  }) })); { const d = new THREE.Vector3(3 - 14, -4 + 66, -5 + 46).normalize(); plot.position.copy(d).multiplyScalar(60.0); plot.lookAt(d.clone().multiplyScalar(200)); const g = plot.geometry.attributes.position; for (let i = 0; i < g.count; i++) g.setZ(i, 0.1 - (g.getX(i) ** 2 + g.getY(i) ** 2) / 120); g.needsUpdate = true; } W.earth.add(plot);

  // ---------- актёры ----------
  const cast = new Cast([scene, S]); let sd = 1; const mk = (o) => { const r = makeChar({ summer: true, boots: '#3a3f55', ...o }); scene.add(r.g); return cast.add(r, sd++); };
  const tolik = mk({ stache: true, coat: '#25b35f', coatD: '#1a7fd0', bib: '#2f6fe0', pants: '#2f6fe0', hat: 'panama', hatC: '#ffcc2e', hatD: '#ff7a2f', boots: '#ffcc2e' });
  const baba = mk({ hat: 'shawl', hatC: '#e0357f', coat: '#8a63e8', coatD: '#6d49c4', skirt: '#4f7fe0', apron: '#ffffff', hair: '#cfcfd6', glasses: '#c9a23a', scale: 0.93, boots: '#ff7a4a' });
  const kid = mk({ hat: 'cap', hatC: '#ff4a3a', hatD: '#c9301f', coat: '#ffcc2e', coatD: '#e0a526', stripe: '#ff8a3d', pants: '#3f8fe0', hair: '#b5682f', scale: 0.74, boots: '#ffffff' });
  const ded = mk({ hat: 'cap', hatC: '#7b8496', hatD: '#5c6476', coat: '#ffffff', coatD: '#c9d2e6', stripe: '#3b63c9', pants: '#5a4a3a', hair: '#c9c9d2', stache: true, beard: '#dcdce4' });
  const girl = mk({ hat: 'straw', hatC: '#ffe19a', hatD: '#ff5a8a', coat: '#ff6f9f', coatD: '#d94a7c', skirt: '#ff6f9f', hair: '#4a2a18', shades: true, scale: 0.97, boots: '#ffffff', pants: '#f3b58a' });
  const man = mk({ hat: 'bald', coat: '#ff8a3d', coatD: '#d96a1f', stripe: '#ffd34a', pants: '#2fae9e', hair: '#5a3a24', stache: true });
  const guy = mk({ hat: 'hair', coat: '#2fa8ff', coatD: '#1d7cc9', pants: '#27304f', hair: '#1d1512', skin: '#d99a6c' });
  const E = [['panama', '#ffffff', '#38b6ff', '#ff5a5a', '#8a5a34'], ['hair', 0, 0, '#5fd08a', '#d9661f', 1], ['cap', '#22b8a6', '#168f82', '#f4f4f4', '#3a2a20'], ['straw', '#f3d08a', '#e8492c', '#ffd34a', '#7a3f1c', 1], ['bald', 0, 0, '#9a7bff', '#8d8d96'], ['shawl', '#1fa05a', '#157247', '#ff9f43', '#cfcfd6'], ['hair', 0, 0, '#ff6a55', '#e9c23a', 1], ['cap', '#ffbf1f', '#e09a00', '#3f6fe0', '#1d1512'], ['panama', '#7bd66a', '#4f9e44', '#ff8fc0', '#4a2a18'], ['hair', 0, 0, '#24c0c9', '#6b3a1e']].map(([hat, a, b, coat, hair, long], i) => mk({ hat, hatC: a || '#fff', hatD: b || '#ccc', coat, coatD: '#ffffff', stripe: i % 3 === 2 ? '#ff6a55' : null, hair, long, pants: ['#3a4a7a', '#6b4a34', '#2f7f6a', '#7a3f6b'][i % 4], skin: ['#f3b58a', '#e6a272', '#d99a6c', '#f7c39c'][i % 4], scale: 0.9 + rnd(i + 3) * 0.16, boots: ['#ffffff', '#ff5a5a', '#3a3f55'][i % 3] }));
  const phones = [tolik, man, girl, guy, ded].map((a) => { const u = still(X.phone()); u.rotation.x = Math.PI / 2 + 0.35; u.position.set(0, 0.0, 0.1); u.scale.setScalar(1.25); a.rig.armR.grip.add(u); return u; });
  const drill = still(makeDrill()); drill.rotation.x = Math.PI / 2; drill.position.set(0, 0, 0.03); drill.scale.setScalar(1.3); tolik.rig.armR.grip.add(drill); const rh = X.router(); rh.rotation.x = Math.PI / 2; rh.position.set(-0.12, -0.05, 0.06); tolik.rig.armL.grip.add(rh);
  const horn = still(X.horn()); horn.position.set(0, -0.13, 0.3); horn.scale.setScalar(1.15); baba.rig.head.add(horn); const jar = X.jar(); jar.position.y = 0.1; tolik.rig.head.add(jar);

  // ---------- свет и частицы ----------
  const lamp = new THREE.PointLight('#ffb765', 0, 26, 1.4); scene.add(lamp); const cabL = [0, 2, 4].map((i) => { const l = new THREE.PointLight('#ffd9a0', 0, 7, 1.6); l.position.set(0, i * H + 1.6, 1.3); S.add(l); return l; });
  const M4 = new THREE.Object3D(), pool = (geo, m, n) => { const I = new THREE.InstancedMesh(geo, m, n); I.frustumCulled = false; I.castShadow = false; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(I); return I; };
  const setI = (I, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { M4.position.set(x, y, z); M4.scale.setScalar(Math.max(s, 0.0001)); M4.rotation.set(rx, ry, rz); M4.updateMatrix(); I.setMatrixAt(i, M4.matrix); };
  const SOFT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }, ball = new THREE.SphereGeometry(1, 14, 10);
  const dust = pool(ball, new THREE.MeshStandardMaterial({ color: '#f0d9ae', roughness: 1, emissive: '#d9b98a', emissiveIntensity: 0.25, opacity: 0.92, ...SOFT }), 520), smoke = pool(ball, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffd9b0', emissiveIntensity: 0.22, opacity: 0.9, ...SOFT }), 420), sparks = pool(ball, glow('#ffe27a', 7), 140), gas = pool(ball, new THREE.MeshStandardMaterial({ color: '#8fe04a', roughness: 0.25, emissive: '#6fd02a', emissiveIntensity: 0.5 }), 150), water = pool(ball, new THREE.MeshStandardMaterial({ color: '#4fc4ff', roughness: 0.06, metalness: 0.1, emissive: '#1f8fe8', emissiveIntensity: 0.45 }), 70);
  const conf = pool(new THREE.BoxGeometry(0.2, 0.012, 0.13), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: '#888888', emissiveIntensity: 0.4 }), 260); for (let i = 0; i < 260; i++) conf.setColorAt(i, new THREE.Color(['#ff4f6d', '#ffd34a', '#38b6ff', '#5fe08a', '#ffffff', '#b06bff'][i % 6]));
  const fw = ['#ffd34a', '#ff5a8a', '#5ad1ff', '#7dff9a'].map((k) => pool(ball, glow(k, 7), 80));
  const DUST = [[T.plug + 0.38, 0.4, 0.1, 1.5, 1.2, 12, 0.45], [T.sit + 0.3, 0, 0.3, 0.9, 1.0, 10, 0.4], [T.lounge + 0.55, DX, 0.1, 1.1, 2.4, 26, 0.6], [T.awn, DX, 0.3, 1.1, 2.4, 22, 0.55], [T.sofa, DX + 0.7, 0.3, 0.3, 1.8, 18, 0.55], [T.tv, DX - 1.3, 0.3, 0.5, 1.5, 16, 0.55], ...TC.map((q, i) => [q, 0, (i + 1) * H + 0.1, 0.8, 1.9, 18, 0.5]), [T.land, 0, 5 * H + 0.1, 0.8, 1.7, 16, 0.5], [T.lift + 0.7, SX, 0.1, 0.8, 1.6, 16, 0.55], [T.dish, 0, 5 * H + 0.6, 0.3, 1.3, 12, 0.5], [T.pump, PX, 0.1, 1.8, 1.7, 18, 0.55], [T.tank, TX, 0.2, 1.4, 3.0, 34, 0.7], [T.burst, 0.35, 0.2, 2.0, 2.6, 26, 0.6]];
  const SPARK = [[T.plug + 0.02, 0, H + 0.45, 1.0, 1.3, 16, 0.45], [T.lift + 0.75, SX, 3, 0.6, 1.5, 12, 0.4], [T.red + 0.1, TX + 0.55, 1.5, 1.4, 1.4, 14, 0.5], [T.burst, 0.35, 0.3, 2.0, 2.6, 24, 0.6]];

  // ---------- камера ----------
  const cut = (t, a, b, o = {}) => ({ t, a, b, ...o }), R = { rel: true };
  const shots = [
    cut(0, [[7.8, 3.2, 10.6], [-0.4, 1.3, 0], 38], [[1.9, 1.7, 6.4], [0, 1.65, 0.3], 36], { fast: 0.75 }),
    cut(T.wifi + 0.25, [[-2.2, 1.6, 5.6], [0.1, 1.7, 0.3], 36], [[-0.9, 1.7, 5.0], [0, 1.55, 0.2], 35]),
    cut(T.wow - 0.05, [[0.7, 1.6, 3.2], [0, 1.3, 0], 32], [[0.3, 1.5, 2.6], [0, 1.32, 0], 31]),
    cut(T.run - 0.05, [[5.4, 2.2, 8.8], [-2.6, 1.0, 1.0], 40], [[1.6, 2.0, 8.2], [-1.9, 1.05, 0.7], 39], { fast: 0.35 }),
    cut(T.soon - 0.06, [[1.7, 1.5, 4.9], [-0.42, 1.2, 0.5], 34], [[1.25, 1.45, 4.3], [-0.42, 1.22, 0.5], 33]),
    cut(T.lounge - 0.04, [[2.2, 1.4, 8.6], [-2.0, 1.2, 0], 40], [[-1.6, 2.4, 8.6], [-2.7, 1.25, 0], 39], { fast: 0.3 }),
    cut(T.sofa - 0.25, [[-6.6, 1.5, 5.8], [-3.2, 0.9, 0], 38], [[-3.4, 1.9, 6.4], [-3.6, 1.0, 0], 38], { fast: 0.4 }),
    cut(T.cozy - 0.02, [[-1.9, 1.5, 3.6], [-3.2, 0.95, -0.2], 38], [[-3.0, 1.35, 3.4], [-3.25, 0.98, -0.2], 38], { fast: 0.2 }),
    cut(T.only, [[-0.6, 2.4, 7.4], [-0.3, 1.2, 0.4], 38], [[3.6, 4.6, 12.8], [0.6, 1.0, 0.4], 38], { fast: 0.55 }),
    cut(T.cant - 0.06, [[0.8, 0.95, 4.6], [0.15, 0.85, 1.4], 32], [[0.45, 0.95, 4.0], [0.15, 0.85, 1.4], 31]),
    cut(T.tower - 0.04, [[3.9, 1.2, 8.8], [0.2, 1.9, 0.4], 38], [[3.4, 2.0, 10.0], [0, 2.6, 0], 40], { fast: 0.4 }),
    cut(T.c1 - 0.3, [[-5.0, 2.0, 11.0], [-0.2, 3.4, 0], 44], [[-3.6, 7.6, 15.6], [0, 6.0, 0], 45], { fast: 0.15 }),
    cut(T.stairs - 0.04, [[-4.8, 0.8, 5.2], [-0.8, 3.6, 0.1], 46], [[-4.2, 5.4, 6.4], [-0.7, 5.6, 0.1], 46], { fast: 0.2 }),
    cut(T.runUp - 0.05, [[-3.0, 4.5, 2.6], [-1.15, 4.15, 0.25], 33], [[-2.75, 4.5, 2.2], [-1.15, 4.15, 0.25], 32]),
    cut(T.lift - 0.35, [[6.8, 1.0, 10.6], [0.8, 4.4, 0], 46], [[5.4, 3.4, 13.4], [0.7, 5.4, 0], 46], { fast: 0.35 }),
    cut(T.car - 0.06, [[3.5, 1.7, 5.0], [1.15, 1.15, 0], 40], [[2.9, 2.1, 5.4], [1.0, 1.25, 0], 41], { fast: 0.3, rel: true }),
    cut(T.dish - 0.45, [[4.6, 13.0, 6.4], [0.1, 12.2, 0], 38], [[3.4, 13.8, 6.8], [0, 12.3, 0], 38]),
    cut(T.all - 0.03, [[3.6, 7.4, 17.0], [-0.6, 5.6, 0], 42], [[0.8, 5.0, 14.6], [-0.4, 5.2, 0], 43], { fast: 0.35 }),
    cut(T.pit - 0.05, [[2.4, 2.2, 6.6], [0.35, 0.5, 1.6], 38], [[1.3, 1.15, 4.7], [0.35, 0.2, 2.0], 36], { fast: 0.45 }),
    cut(T.bulk - 0.05, [[-0.9, 1.0, 5.0], [0.95, 0.75, 1.95], 33], [[-0.4, 1.0, 4.6], [0.95, 0.78, 1.95], 32]),
    cut(T.pump - 0.6, [[1.6, 1.4, 8.0], [3.0, 0.8, 1.2], 38], [[4.4, 1.8, 7.6], [3.2, 0.8, 1.2], 38], { fast: 0.4 }),
    cut(T.tank - 0.45, [[10.6, 2.2, 9.2], [5.6, 1.4, 0.6], 40], [[8.2, 2.8, 10.4], [4.9, 1.5, 0.6], 40], { fast: 0.5 }),
    cut(T.press - 0.04, [[5.6, 1.6, 6.6], [6.8, 1.45, 0.8], 34], [[6.9, 1.6, 4.4], [7.4, 1.5, 0.9], 34], { fast: 0.25 }),
    cut(T.burst - 0.3, [[2.9, 0.7, 6.9], [0.4, 1.3, 1.6], 42], [[3.4, 1.3, 8.6], [0.3, 2.9, 1.0], 46], { fast: 0.6 }),
    cut(T.norm - 0.06, [[1.1, H + 1.7, 3.7], [0, H + 1.25, 0.2], 33], [[0.7, H + 1.6, 3.2], [0, H + 1.25, 0.2], 32]),
    cut(line('fly').start - 0.04, [[-6.4, 1.0, 11.5], [-0.9, 3.0, 0], 46], [[-7.4, 1.4, 14.5], [-0.9, 9.5, 0], 50], { fast: 0.05 }),
    cut(T.hold - 0.06, [[-1.3, -0.5, 5.2], [-2.5, -0.35, 1.0], 38], [[-1.7, -0.35, 4.6], [-2.55, -0.3, 1.0], 37], R),
    cut(T.fix - 0.03, [[-7.6, -2.0, 12.6], [-1.0, 4.0, 0], 46], [[-3.8, 4.4, 14.6], [-0.9, 5.0, 0], 46], { rel: true, fast: 0.25 }),
    cut(T.tape + 0.5, [[4.4, 6.6, 8.4], [0.0, 5.8, 0], 42], [[3.0, 8.0, 7.4], [0, 7.2, 0], 42], { rel: true, fast: 0.3 }),
    cut(T.fins - 0.5, [[4.8, -1.4, 6.6], [0.2, 0.9, 0], 42], [[3.4, -0.6, 7.2], [0.1, 1.0, 0], 42], { rel: true, fast: 0.4 }),
    cut(T.wings - 0.35, [[3.2, 12.4, 9.8], [0.5, 9.9, 0], 48], [[1.4, 11.8, 13.2], [0.5, 9.4, 0], 50], { rel: true, fast: 0.45 }),
    cut(T.orbit - 0.04, [[-9.0, 9.4, 13.0], [-0.6, 5.6, 0], 46], [[-15.5, 10.6, 24.5], [-0.6, 3.4, 0], 47], { rel: true, fast: 0.4 }),
    cut(T.garden - 0.05, [[1.35, H + 1.6, 3.4], [0.42, H + 1.22, 0.2], 34], [[1.0, H + 1.5, 2.95], [0.42, H + 1.22, 0.2], 33], R),
    cut(T.pov, [[3, -4, -5], [4.9, -14.9, -12.3], 66], [[3.55, -7.1, -7.05], [4.9, -14.9, -12.3], 50], { rel: true, fast: 0.6 }),
    cut(T.zero - 0.03, [[-1.4, 2.0, 8.4], [-3.4, 1.3, 0], 40], [[0.2, 3.6, 8.2], [-0.9, 2.9, 0], 42], { rel: true, fast: 0.15 }),
    cut(T.flush - 0.35, [[1.2, 1.5, 4.7], [0.15, 1.15, 0], 36], [[0.75, 1.45, 4.0], [0.15, 1.15, 0], 36], R),
    cut(T.lid - 0.04, [[0.6, 1.45, 3.6], [0.16, 1.25, 0.2], 34], [[0.45, 1.4, 3.15], [0.16, 1.27, 0.2], 33], R),
    cut(T.yay - 0.04, [[9.0, 8.0, 15.0], [0.0, 6.0, 0], 46], [[17.0, 11.5, 24.0], [-0.2, 4.6, 0], 47], { rel: true, fast: 0.25 }),
    cut(T.end - 0.04, [[0.9, 1.25, 7.0], [0.0, 1.1, 0.3], 41], [[-0.3, 1.9, 9.4], [-0.7, 1.45, 0.3], 41], { fast: 0.4 }),
    cut(T.up - 0.03, [[-0.4, 1.3, 6.4], [-0.8, 5.0, -2], 50], [[-0.4, 1.3, 6.4], [-0.6, 9.4, -4], 52], { fast: 0.7 }),
    cut(T.shout - 0.05, [[1.0, 1.0, 4.5], [-1.35, 1.25, 1.0], 34], [[0.7, 1.05, 4.0], [-1.35, 1.2, 1.0], 34]),
  ];
  const camera = shotCamera(shots, [[T.plug, 0.05], [T.awn, 0.06], [T.sofa, 0.08], [T.tv, 0.07], ...TC.map((q) => [q, 0.1]), [T.land, 0.08], [T.lift + 0.7, 0.05], [T.dish, 0.07], [T.pump, 0.07], [T.tank, 0.16], [T.burst, 0.15], [T.fly, 0.14], [T.fly + 0.4, 0.1], ...[0, 1, 2, 3].map((i) => [T.fins + i * 0.1, 0.03]), [T.wings + 0.4, 0.05]]);

  // ---------- полёт: чистая функция ----------
  const Y1 = 26, VY = 13;
  function ship(t) {
    let x = 0, y = 0, z = 0, r = 0, w = 0; const shake = ss(t, T.burst, T.fly) * (1 - ss(t, T.fix, T.orbit));
    if (t > T.burst) { x = Math.sin(t * 61) * 0.022 * shake; r = Math.sin(t * 47) * 0.006 * shake; }
    if (t >= T.fly) { const u = t - T.fly; y = 2.6 * u * u; r += 0.03 * Math.sin(u * 3.2) * Math.min(1, u); }
    if (t >= T.fix - 0.03) { y = Y1 + (t - T.fix) * VY; r = 0.045 * Math.sin(t * 1.9) + Math.sin(t * 47) * 0.004 * shake; }
    if (t >= T.orbit - 0.04 && t < T.end - 0.04) { y = 400 + 0.12 * Math.sin(t * 0.9); r = -0.13 + 0.03 * Math.sin(t * 0.7); w = 0.05 * Math.sin(t * 0.55); if (t < T.garden - 0.05) { const u = (t - T.orbit) / (T.garden - T.orbit); x = lerp(-3, 0, outCubic(u)); y += lerp(-7, 0, outCubic(u)); } }
    if (t >= T.end - 0.04) { const u = t - T.up; x = lerp(-7, 4.5, clamp((u + 0.1) / 2.6)); y = 24; z = -16; r = -0.5; }
    return { x, y, z, r, w };
  }
  const kSpace = (t) => (t >= T.orbit - 0.04 && t < T.end - 0.04 ? 1 : t >= T.fix && t < T.orbit ? 0.92 * ss(t, T.fix + 0.4, T.orbit - 0.2) : 0);
  const CT = 4 * H + 0.05, carY = (t) => { if (t < T.car) return 0.05; const up = inOut(clamp((t - T.car - 0.12) / 0.75)); if (t < T.dish) return lerp(0.05, CT, up); if (t > T.burst) return 0.05; const q = (t - T.dish) * 0.55; return lerp(0.05, CT, 0.5 + 0.5 * Math.cos(q * Math.PI)); };

  // ---------- постановка ----------
  const UPARM = [-2.7, 0.35, 0.25], HUG = [-0.8, -0.5, 1.8], TEL = [-0.8, 0.3, 0.95], SOFA = [DX + 0.15, DX + 0.75, DX + 1.35], SY = 0.505;
  const line0 = [baba, kid, ded, girl, man, guy, E[0], E[1], E[2]], QX = (i) => -1.42 - i * 0.62;
  function people(t) {
    const s = ship(t), org = [[0, 0, 0], [s.x, s.y, s.z]], P = (a, o) => cast.put(a, o), wave = (n = 0) => [-2.6, 0.45 + 0.35 * Math.sin(t * 11 + n), 0.3 + 0.3 * Math.sin(t * 11 + n + 1)];
    const seat = (i, o = {}) => ({ space: 1, x: 0, y: i * H + 0.44, z: -0.3, sit: 1, ...o }), tel = (n) => ({ R: TEL, L: [-0.95, 0.05, 1.25 + 0.12 * Math.sin(t * 9 + n)], pitch: 0.28, look: undefined, happy: 1.2 }), space = t >= T.orbit - 0.04, inair = t > T.fly && !space;
    const flo = (i, n, o = {}) => ({ space: 1, x: 0.16 * Math.sin(t * 0.8 + n), y: i * H + 0.62 + 0.12 * Math.sin(t * 1.1 + n * 2), z: 0.02, sit: 0.35, roll: 0.42 * Math.sin(t * 0.7 + n * 1.7), lean: 0.12 * Math.sin(t * 0.9 + n), arms: [-0.9 + 0.35 * Math.sin(t * 1.3 + n), 0.95, 0.35], happy: 1.4, eye: 1.15, knees: 0.4 + 0.3 * Math.sin(t + n), look: undefined, ...o });

    // ----- ТОЛИК -----
    if (t < T.sit - 0.02) {
      const q = path(t, 0.05, [[3.4, 2.7], [0.55, 1.45]], 3.12 / Math.max(0.4, T.plug - 0.45)), j = hop(t, T.plug - 0.3, 0.62, 0.95), hit = t > T.plug - 0.34 && t < T.plug + 0.12;
      P(tolik, { x: lerp(q.x, 0.25, ss(t, T.plug - 0.3, T.plug)), y: j, z: q.z, ry: q.done ? Math.PI - 0.35 : q.ry, happy: 1.5, L: hit ? [-2.95, 0.1, 0.1] : q.done ? (t > T.plug ? [-2.6, 0.6, 0.2] : [-2.2, 0.2, 0.6]) : [-1.5, 0.35, 0.5], R: hit ? [-2.7, 0.3, 0.2] : t > T.plug ? [-2.6, 0.6, 0.2] : [0.3, 0.4, 0.8], look: q.done ? (t > T.plug + 0.25 ? [2.5, 1.5, 6] : [0, 2.9, 0.8]) : [0, 2.6, 0.6], squash: t > T.plug - 0.5 && t < T.plug - 0.3 ? 0.5 : 0, knees: t > T.plug - 0.5 && t < T.plug - 0.3 ? 0.8 : 0 });
    } else if (t < T.lounge - 0.02) {
      const u = (t - T.sit) / 0.46, soon = during('b_soon', t, 0.12, 0.3), wow = during('t_wow', t, 0.05, 0.15);
      if (u < 1) P(tolik, { x: lerp(0.25, 0, u), y: lerp(0, 0.44, u) + 4 * 0.42 * u * (1 - u), z: lerp(1.45, -0.3, u), ry: lerp(Math.PI - 0.35, Math.PI * 2, u), spin: 1, free: 1, sit: u > 0.65 ? 1 : 0, arms: [-2.6, 0.8, 0.2], happy: 1.5 });
      else P(tolik, seat(0, { ...tel(0), groove: wow ? 0 : 0.8, ...(wow ? { eye: 1.5, pitch: 0.1, L: [-2.5, 0.5, 0.4], brow: -0.8, talk: say('t_wow', t), y: 0.44 + hop(t, T.wow, 0.3, 0.12) } : {}), ...(t > T.run + 0.5 && !soon ? { look: [-4, 1.3, 2.5], eye: 1.3, happy: 0.4, brow: -0.9 } : {}), ...(soon ? { look: [-1.2, 1.4, 1.2], eye: 1.35, happy: 0.35, brow: -1, tilt: 0.12, y: 0.44 - 0.1 * ss(t, T.soon + 0.5, T.soon + 0.9) } : {}) }));
    } else if (t < T.tower - 0.04) { // выскочил и командует
      const u = (t - T.lounge) / 0.42, kx = 1.05, hits = [T.awn, T.sofa, T.tv]; let L = [-0.4, 0.4, 0.8], R = L; hits.forEach((h) => { if (t > h - 0.42 && t < h + 0.22) { L = t < h - 0.06 ? [-2.9, 0.3, 0.1] : [-1.3, 0.9, 0.1]; R = L; } });
      if (u < 1) P(tolik, { x: lerp(0, kx, u), y: lerp(0.44, 0, u) + 4 * 0.5 * u * (1 - u), z: lerp(-0.3, 1.9, u), ry: lerp(0, -0.9, u), free: 1, arms: [-2.4, 0.9, 0.2], happy: 1.3 });
      else P(tolik, { x: kx, z: 1.9, y: hits.reduce((a, h) => a + hop(t, h + 0.02, 0.28, 0.2), 0), ry: t < T.cozy ? -1.1 : t < T.only + 0.2 ? -0.5 : 0.9, L, R, look: t < T.cozy ? [DX, 1.2, 0] : t < T.only + 0.1 ? undefined : [6, 1.2, 1], happy: t < T.only ? 1.4 : 0, brow: t < T.only ? 0 : -1, eye: t > T.only ? 1.35 : 1, ...(t > T.cozy && t < T.only ? { arms: [0.3, 0.55, 1.4], groove: 0.8 } : t > T.only + 0.3 ? { L: [-2.4, -0.1, 1.8], R: [-0.2, 0.2, 0.5], roll: 0.06 } : {}) });
    } else if (t < T.lift - 0.36) {
      const g = t > T.roof - 0.05; let a = g ? [-2.85, 0.25, 0.1] : [-0.6, 0.25, 0.3]; TC.forEach((h) => { if (t > h - 0.16 && t < h + 0.1) a = [-1.6, 0.8, 0.1]; }); P(tolik, { x: 1.7, z: 2.9, y: TC.reduce((q, h) => q + hop(t, h, 0.2, 0.14), 0) + hop(t, T.land, 0.3, 0.3), ry: Math.PI + 0.35, arms: a, knees: g ? 0 : 1, lean: g ? -0.15 : 0.3, happy: 1.3, look: [0, clamp((t - T.roof) * 4, 2, 9), 0] });
    } else if (t < T.pit - 0.06) P(tolik, { x: 3.0, z: 2.6, ry: t < T.car ? -2.4 : 0.1, y: hop(t, T.lift + 0.68, 0.3, 0.25) + hop(t, T.dish, 0.3, 0.25), arms: t < T.lift + 0.6 ? [-2.7 + 0.5 * Math.sin(t * 13), 0.3, 0.3] : [0.35, 0.55, 1.45], happy: 1.5, look: t < T.all ? [0.6, 7, 0] : undefined, groove: t > T.all ? 1 : 0 });
    else if (t < T.burst - 0.02) { // насос
      const crank = t > T.pump + 0.5, q = path(t, T.bulk + 0.35, [[4.1, 3.3], [PX - 1.12, 2.15]], 4.0), a = t * 9.5, wind = t > T.pump - 0.45 && t < T.pump, big = t > T.tank - 0.5 && t < T.tank + 0.3; P(tolik, { x: q.x, z: q.z, y: hop(t, T.pump, 0.28, 0.2) + hop(t, T.tank, 0.34, 0.35), ry: q.done ? 1.95 : q.ry, happy: t < T.red ? 1.3 : 0.2, brow: t > T.press ? 0.8 : 0, eye: t > T.red ? 1.4 : 1, arms: wind ? [-2.8, 0.3, 0.1] : [-1.3, 0.2, 0.4], ...(crank && !big ? { L: [-1.45 + 0.42 * Math.sin(a), 0.1, 0.5 + 0.4 * Math.cos(a)], R: [-1.45 - 0.42 * Math.sin(a), 0.1, 0.5 - 0.4 * Math.cos(a)], lean: 0.22 + 0.12 * Math.sin(a), knees: 0.25 + 0.2 * Math.sin(a), shiver: t > T.red ? 0.6 : 0 } : big ? { arms: UPARM, look: [TX, 3, 0] } : {}), look: t < T.bulk + 0.4 ? [0.35, 0.2, 2] : t > T.needle ? [TX + 0.5, 1.5, 1.2] : [PX, 0.8, 1.4] });
    } else if (t < T.fly + 0.74) { const q = path(t, T.norm + 0.35, [[1.9, 3.1], [-2.6, 2.4], [-2.6, 1.6]], 6.4); P(tolik, { x: q.x, z: q.z, y: 0, ry: q.done ? Math.PI : t < T.norm + 0.35 ? -2.4 : q.ry, happy: 0, eye: 1.5, brow: -1, arms: t < T.norm + 0.35 ? [-2.6, 0.7, 0.3] : UPARM, look: [0.3, 3 + (t - T.burst) * 2, 1], shiver: 0.3 }); }
    else if (t < T.fix + 0.02) { const sw = Math.sin(t * 5.2); P(tolik, { space: 1, x: -2.6, y: -1.42 + 0.05 * Math.sin(t * 9), z: 1.3, ry: 0.3, free: 1, arms: [-2.95, 0.22, 0.1], roll: 0.24 * sw, lean: 0.12 * Math.sin(t * 6.1 + 1), kick: 0.9 * Math.sin(t * 12), knees: 0.35 + 0.35 * Math.sin(t * 12 + 1.5), happy: 0, eye: 1.6, brow: -1, talk: Math.max(0.25, say('t_hold', t)), yaw: 0.0, look: [s.x - 1.8, s.y - 0.2, s.z + 5] }); }
    else if (t < T.orbit - 0.04) {
      const wk = [-1.45 + 0.12 * Math.sin(t * 40), 0.05, 0.25]; if (t < T.fins - 0.5) { const k = ss(t, T.tape - 0.15, T.tape + 1.15); P(tolik, { space: 1, x: 0.95 * Math.sin(t * 3.4) * (1 - k * 0.4), y: lerp(0.6, 8.2, k), z: 1.35, ry: Math.PI + 0.3 * Math.sin(t * 3), free: 1, L: [-1.9, 0.5 + 0.4 * Math.sin(t * 14), 0.2], R: [-1.7, 0.5 - 0.4 * Math.sin(t * 14), 0.2], roll: 0.25 * Math.sin(t * 5), kick: 0.7 * Math.sin(t * 9), happy: 1.1, brow: 0.6 }); }
      else if (t < T.wings - 0.35) P(tolik, { space: 1, x: 1.55, y: -0.2 + 0.05 * Math.sin(t * 8), z: 2.1, ry: -2.45, free: 1, R: wk, L: [-1.6, 0.7, 0.3], roll: 0.18 * Math.sin(t * 4), kick: 0.5 * Math.sin(t * 8), knees: 0.4, happy: 1.2, brow: 0.7, look: [s.x + 0.7, s.y + 0.8, s.z + 0.7] });
      else P(tolik, { space: 1, x: SX, y: NC * H + 0.4 + hop(t, T.wings + 0.4, 0.34, 0.35), z: 0.2, ry: 0.15, arms: t < T.wings + 0.35 ? [-0.8, 0.6, 1.6] : UPARM, knees: t < T.wings + 0.35 ? 0.7 : 0, happy: 1.6, look: undefined });
    } else if (t < T.zero - 0.03) P(tolik, { space: 1, x: SX, y: NC * H + 0.4, z: 0.2, ry: -0.2, arms: wave(), happy: 1.6 });
    else if (t < T.yay - 0.04) { const lid = during('t_lid', t, 0.08, 0.2), pr = t > T.flush - 0.3 && t < T.flush; P(tolik, flo(0, 1, { y: 0.5 + 0.07 * Math.sin(t * 1.4), z: 0.12, roll: lid ? 0.16 * Math.sin(t * 9) : 0.18 * Math.sin(t), R: pr ? [-0.3, 1.5, 0.1] : lid ? [-2.3, 0.7 + 0.4 * Math.sin(t * 15), 0.3] : [-1.2, 0.9, 0.5], L: lid ? [-2.3, 0.7 - 0.4 * Math.sin(t * 15), 0.3] : [-0.8, 0.9, 0.5], talk: say('t_lid', t), happy: t < T.flush ? 1.4 : 0, eye: t > T.flush ? 1.6 : 1, brow: t > T.flush ? -1 : 0, look: t > T.flush && !lid ? [s.x + 0.2, s.y + 0.4, s.z + 0.9] : undefined })); }
    else P(tolik, { space: 1, x: SX, y: NC * H + 0.4 + 0.1 * Math.abs(Math.sin(t * 5)), z: 0.2, ry: 0.35, L: wave(), R: wave(2), happy: 1.7 });

    // ----- ДЕРЕВНЯ СЛЕВА -----
    if (t > T.run - 0.05 && t < T.tower - 0.04) line0.forEach((a, i) => {
      const t0 = T.run - 0.35 + i * 0.05, x1 = QX(i), arr = t0 + (9.5 - i * 0.2) / 7.6, q = path(t, t0, [[x1 - 9.5 + i * 0.2, 2.5 - (i % 2) * 0.5], [x1, 1.05]], 7.6 + rnd(i) * 0.6), up = 0.15 * ss(t, T.lounge + 0.35 + i * 0.03, T.lounge + 0.45 + i * 0.03), hp = hop(t, T.lounge + 0.3 + i * 0.03, 0.32, 0.34);
      let o = { space: up > 0.1 ? 1 : 0, x: q.x, y: up + hp, z: q.z, ry: q.done ? Math.PI / 2 - 0.25 : q.ry, happy: q.done ? 0.5 : 1.4, look: q.done ? [0, 1.4, 0.7] : [1, 1.4, 1], lean: q.done ? 0.04 : 0.12, arms: q.done ? [-0.2, 0.18, 0.5] : [0.4, 0.4, 1.2], tilt: q.done ? 0.1 * Math.sin(t * 1.7 + i) : 0, knees: q.done ? 0.08 + 0.08 * Math.sin(t * 6 + i * 1.3) : 0 };
      if (a === baba && t > T.soon - 0.45 && t < T.lounge) { const kn = Math.sin(t * 26); o = { ...o, x: -0.92, z: 1.12, ry: 1.5, R: [-1.45, -0.1, 0.35 + 0.35 * Math.max(0, kn)], L: [0.2, 0.7, 1.7], talk: say('b_soon', t), brow: 0.7, happy: 0.3, lean: 0.14, look: [0, 1.3, 0.1] }; }
      const sp = [baba, ded, E[0]].indexOf(a); // на диван
      if (sp >= 0 && t > T.sofa + 0.05) { const u = clamp((t - T.sofa - 0.05 - sp * 0.05) / 0.36); o = { ...o, space: 1, x: lerp(x1, SOFA[sp], u), y: lerp(0.15, SY, u) + 4 * 0.5 * u * (1 - u) + (u >= 1 ? hop(t, T.sofa + 0.41 + sp * 0.05, 0.22, 0.14) : 0), z: lerp(1.05, -0.13, u), ry: -0.12, sit: u > 0.5 ? 1 : 0, look: t > T.tv ? [DX - 1.3, 1.1, 0.2] : undefined, happy: 1.5, arms: u < 1 ? [-2.6, 0.8, 0.2] : [-0.7, -0.05, 0.9 + (Math.sin(t * 3 + sp * 2) > 0.3 ? 1.0 : 0)], groove: t > T.cozy ? 0.7 : 0, free: u < 1 ? 1 : 0 }; }
      else if (t > T.sofa + 0.05) { const xs = { 1: 0.12, 3: DX + 1.9, 4: 0, 5: DX - 0.1, 7: DX - 2.0, 8: DX - 0.75 }[i], zs = { 1: 1.45, 3: 0.75, 4: -0.3, 5: -0.72, 7: 0.85, 8: -0.75 }[i]; const u = ss(t, T.sofa + 0.1, T.sofa + 0.8); o = { ...o, space: i === 1 ? 0 : 1, x: lerp(x1, xs, u), z: lerp(1.05, zs, u), y: (i === 1 ? 0.15 * (1 - u) : 0.15) + 0, ry: i === 5 || i === 8 ? -0.3 : 0.2, look: t > T.tv ? [DX - 1.3, 1.1, 0.3] : undefined, happy: 1.3, groove: t > T.cozy ? 0.8 : 0, arms: [-0.3, 0.2, 1.1] }; if (a === man && u > 0.5) o = seat(0, { ...tel(4), space: 1 }); }
      if (a === kid && t > T.only - 0.2) { const w = during('k_cant', t, 0.08, 0.15), j = Math.abs(Math.sin(t * 13)); o = { x: 0.12 + 0.06 * Math.sin(t * 13), y: j * 0.07, z: 1.5, ry: 0.12, knees: 0.35 + 0.15 * j, roll: 0.16 * Math.sin(t * 13), lean: 0.12, arms: [-0.28, -0.42, 0.55], happy: 0, eye: w ? 1.5 : 1.25, brow: -1, talk: say('k_cant', t), shiver: 0.5, tilt: 0.12 * Math.sin(t * 6.5), ...(w ? { L: [-2.2, 0.6, 0.6 + 0.3 * Math.sin(t * 13)], look: undefined, pitch: -0.12 } : { look: [0, 1.6, 0] }) }; }
      P(a, o);
    });
    // хвост очереди справа
    if (t > T.cozy - 0.3 && t < T.lift - 0.36) for (let i = 3; i < 10; i++) { const k = i - 3; P(E[i], { x: 1.75 + k * 0.72, z: 0.75 + 0.18 * (k % 2), ry: -1.15 + 0.2 * Math.sin(k), y: t > T.c1 - 0.2 ? TC.reduce((q, h) => q + hop(t, h + 0.03 + k * 0.02, 0.24, 0.16), 0) : 0, happy: t < T.tower ? 0 : 1.2, brow: t < T.tower ? -0.6 : 0, eye: t > T.roof ? 1.3 : 1, arms: t > T.c1 ? [-2.4, 0.5, 0.4] : [[-0.2, 0.15, 0.4], HUG, [0.3, 0.5, 1.5]][k % 3], roll: 0.09 * Math.sin(t * 5 + k * 1.3), knees: 0.15 + 0.12 * Math.sin(t * 7 + k), look: t > T.roof ? [0, clamp((t - T.roof) * 4, 2, 9), 0] : [0, 1.4, 1] }); }

    // ----- БАШНЯ -----
    if (t >= T.tower - 0.04) {
      const scared = t > T.burst - 0.1 && t < T.orbit - 0.04, sc = (n) => ({ R: [-2.5, 0.5, 0.5], L: [-2.5, 0.5, 0.5], happy: 0, eye: 1.5, brow: -1, talk: inair ? 0.7 : 0.35, shiver: 0.5, pitch: 0, look: undefined }), clean = (o) => { Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]); return o; };
      const occ = (a, i, n) => { if (space) return P(a, flo(i, n, t >= T.yay - 0.04 ? { L: wave(n), happy: 1.7 } : {})); P(a, clean(seat(i, { ...tel(n), groove: 0.8, ...(scared ? sc(n) : {}) }))); };
      if (!space) occ(man, 0, 1); else P(man, { space: 1, x: DX + 1.3 + 0.2 * Math.sin(t * 0.7), y: 0.95 + 0.15 * Math.sin(t), z: 0.3, roll: 0.9 + 0.5 * Math.sin(t * 0.6), sit: 0.4, arms: [-1.2, 1.0, 0.3], happy: 1.5 });
      // малыш: вторая кабинка
      if (t > T.stairs - 0.05) { const w = during('k_norm', t, 0.3, 0.3), g = t > T.garden - 0.05 && t < T.zero; if (w) P(kid, { space: 1, x: 0, y: H + 0.4, z: 0.32, lean: 0.38, arms: [-1.15, 0.35, 0.8], happy: 0.2, eye: 1.45, brow: -0.8, talk: say('k_norm', t), look: [1.6, H + 0.5, 6], tilt: 0.14, shiver: 0.2 }); else if (g) P(kid, { space: 1, x: 0, y: H + 0.55 + 0.05 * Math.sin(t * 2), z: 0.34, ry: 0.1, arms: [-1.9, 0.75, 0.15], happy: 1.6, eye: 1.4, talk: say('k_garden', t), look: [s.x + 0.8, s.y - 2.5, s.z + 5], roll: 0.1 * Math.sin(t * 1.5) }); else if (space) P(kid, flo(1, 3, { y: H + 0.75 + 0.15 * Math.sin(t * 1.2), roll: 2.4 * Math.sin(t * 0.55), ...(t >= T.yay ? { L: wave(3) } : {}) })); else P(kid, clean({ space: 1, x: 0, y: H + 0.42, z: 0.1, L: wave(3), R: [-0.8, 0.35, 1.1], happy: 1.6, groove: 0.8, ...(scared ? sc(3) : {}) })); }
      // девушка и парень лезут по лестнице
      const clim = (a, t0, t1, i, n) => { const y1 = i * H + 0.12, k = clamp((t - t0) / (t1 - t0)), q = t * 13 + n; if (t < t0 - 0.3) return; if (k < 1) P(a, { space: 1, x: -1.24, y: lerp(0, y1, k), z: 0.25, ry: Math.PI / 2, free: 1, L: [-2.2 + 0.6 * Math.sin(q), 0.05, 0.5], R: [-2.2 - 0.6 * Math.sin(q), 0.05, 0.5], kick: 0.7 * Math.sin(q), knees: 0.4 + 0.3 * Math.sin(q), look: [0, y1 + 3, 0.3], happy: 1 }); else occ(a, i, n); };
      clim(girl, T.stairs - 0.2, T.stairs + 0.75, 2, 2); clim(guy, T.stairs + 0.05, T.stairs + 1.45, 3, 5);
      // дед
      if (t < T.lift - 0.36) { if (t > T.stairs - 0.1) { const w = during('d_run', t, 0.3, 0.4), k = clamp((t - T.stairs) / (T.runUp - T.stairs)), q = t * 6; P(ded, { space: 1, x: -1.24, y: lerp(0.3, 2.85, k), z: 0.25, ry: w ? -0.25 : Math.PI / 2, free: 1, L: w ? [-2.6, 0.5, 0.3] : [-2.2 + 0.5 * Math.sin(q), 0.05, 0.5], R: w ? [-1.5, -0.2, 0.6] : [-2.2 - 0.5 * Math.sin(q), 0.05, 0.5], kick: w ? 0 : 0.5 * Math.sin(q), knees: 0.4 + 0.2 * Math.sin(q), talk: w ? say('d_run', t) : 0.3 + 0.3 * Math.sin(t * 8), happy: 0, brow: -1, eye: w ? 1.4 : 0.9, lean: 0.05, look: w ? [-2.8, 4.5, 2.6] : [0, 11, 0] }); } }
      else if (t < T.dish - 0.45) { const y = carY(t) + 0.09, fast = t > T.car + 0.1 && t < T.car + 0.85; P(ded, { space: 1, x: SX, y, z: 0.02, ry: -0.1 + 0.2, free: 1, squash: fast ? 0.35 : t > T.car + 0.85 ? -0.3 * wob(t, T.car + 0.85, 4, 6) : 0, eye: fast ? 1.7 : 1.1, happy: fast ? 0.1 : 1.5, talk: fast ? 0.7 : 0, arms: fast ? [-0.6, 1.2, 0.2] : t > T.car + 0.85 ? UPARM : [-0.2, 0.2, 0.4], knees: fast ? 0.7 : 0 }); } else occ(ded, 4, 6);
      // диван и помост
      [E[0], E[1], E[2]].forEach((a, i) => { if (space) return P(a, { space: 1, x: SOFA[i] - 0.3 + 0.2 * Math.sin(t * 0.6 + i * 2), y: 0.75 + 0.35 * i * 0.5 + 0.15 * Math.sin(t * 0.9 + i), z: 0.05 + 0.2 * (i % 2), roll: [0.5, -0.9, 2.6][i] + 0.3 * Math.sin(t * 0.7 + i), sit: 0.5, arms: [-0.9 + 0.4 * Math.sin(t + i), 1.0, 0.3], happy: 1.5, L: t > T.yay ? wave(i) : undefined }); P(a, clean({ space: 1, x: SOFA[i], y: SY, z: -0.13, sit: 1, ry: -0.1, look: [DX - 1.3, 1.1, 0.2], happy: 1.4, groove: 0.8, arms: [-0.7, -0.05, 1.0], ...(scared ? { ...sc(i), y: SY + (inair ? 0.06 * Math.abs(Math.sin(t * 11 + i)) : 0), arms: UPARM } : {}) })); });
      // бабушка у люка и на земле
      if (t < T.end - 0.04 && !space) { if (t > T.pit - 0.4 && t < T.fix) { const w = during('b_bulk', t, 0.1, 0.25), fl0 = t > T.burst, f2 = t > T.fly; P(baba, { x: fl0 ? lerp(1.35, 2.6, ss(t, T.burst, T.burst + 0.35)) : 1.3, y: hop(t, T.burst, 0.38, 0.5), z: fl0 ? 2.2 : 1.95, ry: fl0 ? -1.2 : -1.0, lean: w ? 0.42 : fl0 ? -0.15 : 0.25, L: fl0 ? UPARM : [-0.5, 0.3, 1.0], R: w ? [-1.35, 0.15, 0.2] : fl0 ? UPARM : [-0.5, 0.3, 1.0], talk: say('b_bulk', t), happy: w || fl0 ? 0.1 : 0.6, eye: 1.35, brow: -0.9, look: fl0 ? [0, 2 + s.y, 0] : w ? undefined : [0.35, 0, 2], shiver: f2 ? 0.4 : 0 }); } else if (t < T.pit) P(baba, { x: 2.6, z: 1.5, ry: -0.7, look: [0, clamp((t - T.roof) * 4, 2, 9), 0], arms: [-0.4, -0.3, 1.5], happy: 1.2 }); }
      // остальные на земле
      if (t >= T.lift - 0.36 && t < T.fix) for (let i = 3; i < 10; i++) { const k = i - 3, up = t > T.fly ? 1 : 0; P(E[i], { x: 2.7 + k * 0.72, z: -1.35 + 0.3 * (k % 2), ry: -0.5, y: hop(t, T.tank + 0.02, 0.3, 0.3) + hop(t, T.burst, 0.3, 0.35), arms: up || t > T.burst ? [-2.5, 0.5 + 0.2 * Math.sin(t * 9 + k), 0.4] : [-0.3, 0.2, 0.8], happy: t > T.burst ? 0.1 : 1.1, eye: t > T.burst ? 1.45 : 1, groove: t < T.pit ? 0.7 : 0, look: t > T.fly ? [0, 3 + s.y, 0] : t > T.tank - 0.4 ? [TX, 2.4, 0.3] : [0.5, 3, 0] }); }
    }
    // ----- ФИНАЛ -----
    if (t >= T.end - 0.04) {
      const w = during('b_end', t, 0.25, 0.12), lookUp = t > T.up - 0.35, bonk = t > T.paper;
      [baba, E[3], E[4], E[5], E[6], E[7], E[8]].forEach((a, i) => { const x = -1.6 - i * 0.68, b = a === baba; P(a, { x, z: b ? 1.05 : 0.8 + 0.1 * (i % 2), ry: b ? 0.55 : 0.6, happy: 0.2, brow: -0.7, knees: 0.12 + 0.12 * Math.sin(t * 6 + i * 1.3), roll: 0.08 * Math.sin(t * 5 + i), arms: [HUG, [-0.2, 0.2, 0.5], [0.3, 0.5, 1.5]][i % 3], look: lookUp ? [-2 + (t - T.up) * 3, 14, 1] : i === 0 ? [2, 1.9, 0.6] : [0, 0.6, 0.4], pitch: lookUp ? -0.22 : 0, y: 0,
        ...(b ? { ...(w ? { R: [-1.75, 0.05, 1.0], L: [0.25, 0.6, 1.6], lean: -0.16, talk: say('b_end', t), eye: 1.1, brow: 0.6, pitch: -0.2 } : { R: [-0.6, 0.1, 1.0] }), ...(bonk ? { R: [-0.95, 0.2, 0.55], L: [-0.95, 0.2, 0.55], look: [x + 0.6, 0.95, 2.6], pitch: 0, eye: 1.6, happy: 1.6, brow: -1, squash: 0.5 * pulse(t, T.paper, 0.2), lean: 0, shiver: 0 } : t > T.paper - 0.5 ? { look: [x + 0.2, 6, 1.6], eye: 1.5, R: [-0.6, 0.2, 0.9] } : {}) } : bonk ? { look: [-1.5, 0.9, 1.6], pitch: 0, eye: 1.4, happy: 1.3 } : {}) }); });
    }
    return org;
  }
  const frames = Math.round(duration * fps); cast.record(frames, fps, people);

  // ---------- кадр ----------
  const prev = new THREE.PerspectiveCamera(), burst = (I, list, t, grav, size, n0 = 0) => { let n = n0; for (const [t0, x, y, z, pw_, cnt, d] of list) { const k = (t - t0) / d; if (k <= 0 || k >= 1) continue; const e = outCubic(k); for (let i = 0; i < cnt && n < I.count; i++, n++) { const a = rnd(i * 3 + t0) * 6.283, el = rnd(i * 5 + t0 + 1) * 1.3, r = e * pw_ * (0.45 + 0.75 * rnd(i + t0 * 7)); setI(I, n, x + Math.cos(a) * Math.cos(el) * r, y + Math.sin(el) * r * 0.9 - grav * (k * d) ** 2, z + Math.sin(a) * Math.cos(el) * r * 0.75, size * (0.5 + rnd(i + 2)) * (1 - k * k) * Math.min(1.4, 0.6 + pw_ * 0.25)); } } return n; };
  const fin = (I, n) => { I.count = Math.max(n, 0); I.visible = n > 0; I.instanceMatrix.needsUpdate = true; }, CAP = new Map([dust, sparks, smoke, gas, water, conf, ...fw].map((I) => [I, I.count])), V3 = new THREE.Vector3(), fog0 = new THREE.Color('#cfeaff');

  function update(t, f, cam) {
    CAP.forEach((n, I) => { I.count = n; });
    const s = ship(t), sp = kSpace(t), orbit = t >= T.orbit - 0.04 && t < T.end - 0.04, fin2 = t >= T.end - 0.04; S.position.set(s.x, s.y, s.z); S.rotation.set(0, s.w, s.r); S.scale.setScalar(fin2 ? 0.42 : 1); S.visible = !fin2 || (t > T.up - 0.1 && t < T.shout - 0.05);
    W.ground.visible = !orbit && s.y < 60 || fin2; W.nearClouds.visible = t > T.hold && t < T.orbit - 0.04; W.farClouds.visible = !orbit; W.earth.visible = orbit; W.earth.position.set(14, 400 - 66, -46); W.earthBall.rotation.set(0.35, (t - T.garden) * 0.012 + 2.2, 0.2); scene.fog.near = lerp(34, 400, sp); scene.fog.far = lerp(120, 900, sp);

    // кабинки, крыша, вайфай
    cabins.forEach(({ g, d }, i) => { const t0 = i ? TC[i - 1] : -9; g.visible = !i || t > t0 - 0.42; let sq = 0; TC.forEach((q, j) => { if (j + 1 >= i) sq += (0.11 / (1 + (j + 1 - i) * 0.7)) * wob(t, q, 4, 7); }); sq += 0.05 * wob(t, T.land, 4, 7); g.position.y = i * H + (i ? fall(t, t0, 5.2, 0.42) : 0); g.position.x = i ? 0.05 * wob(t, t0, 3, 5) * i : 0; g.rotation.z = i && t < t0 ? 0.16 * (i % 2 ? 1 : -1) : 0.012 * wob(t, t0, 3, 4) * (i % 2 ? 1 : -1); g.rotation.y = i ? (1 - clamp((t - t0 + 0.42) / 0.42)) * (i % 2 ? 2 : -2) : 0; g.scale.set(1 + sq * 0.4, 1 - sq, 1 + sq * 0.4);
      let a = 0.08 * wob(t, t0 + 0.05, 3, 4); if (!i) a = -1.75 * (1 - ss(t, T.sit + 0.32, T.sit + 0.5)) * ss(t, 0.0, 0.3) - 0.16 * wob(t, T.sit + 0.5, 3, 5) - 1.8 * pulse(t, T.lounge - 0.05, 0.6) - 1.6 * pulse(t, T.sofa + 0.2, 0.7) - (t > T.soon - 0.45 && t < T.lounge ? 0.05 * Math.max(0, Math.sin(t * 26)) : 0); if (t > T.fly && t < T.tape + 0.2) a -= 0.25 * Math.max(0, Math.sin(t * 13 + i)); d.rotation.y = a; });
    { const up = clamp((t - T.roof) / 0.7), top = (n) => n * H, hi = 5 * H + 1.6, yl = t < T.roof ? top(1) : t < T.land - 0.4 ? lerp(top(1), top(1) + 1.7, outBack(up, 1.1)) + (hi + 4) * ss(t, T.c1 - 0.72, T.c1 - 0.36) : lerp(hi + 6, top(5), clamp((t - T.land + 0.4) / 0.4) ** 1.6); let sq = 0.12 * wob(t, T.land, 4, 7); roof.position.y = yl + 0.02 * Math.sin(t * 5) * (t > T.roof && t < T.land ? 6 : 0); roof.rotation.z = t > T.roof && t < T.land ? 0.09 * Math.sin(t * 5.3) : 0.02 * wob(t, T.land, 3, 5); roof.scale.set(1 + sq * 0.3, 1 - sq, 1 + sq * 0.3); }
    rt.visible = t > T.plug; rh.visible = t <= T.plug; rt.scale.setScalar(1.15 * (1 + 0.35 * wob(t, T.plug, 5, 6))); rt.userData.leds.forEach((m, i) => { m.emissiveIntensity = t > T.wifi - 0.1 + i * 0.07 && Math.sin(t * (9 + i * 4)) > -0.5 ? 5 : 0.1; });
    dish.visible = t > T.dish - 0.4; dish.position.y = 0.52 + fall(t, T.dish, 4.5, 0.4); { const q = 0.25 * wob(t, T.dish, 4, 6); dish.scale.set(1 + q * 0.4, 1 - q, 1 + q * 0.4); dish.userData.head.rotation.y = 0.5 * Math.sin(t * 1.3) + (t < T.dish ? 2 : 0); }
    { const tall = t > T.c1 - 0.4; wv.visible = t > T.wifi - 0.05 && !fin2 && t < T.tower + 0.3; wv.position.set(0, H + 1.02, 0.95); wv.userData.m.forEach(([a, q], i) => { const k = (t * 1.5 - i * 0.28) % 1, on = outBack((t - T.wifi - i * 0.12) / 0.3); a.scale.setScalar(Math.max(0.01, on * (0.92 + 0.12 * Math.sin(t * 6 - i)))); q.opacity = on * (0.45 + 0.5 * Math.max(0, Math.sin(6.28 * k))); });
      wvD.visible = tall && t > T.dish && !fin2; wvD.position.set(0, 5 * H + 2.75, 0.3); wvD.userData.m.forEach(([a, q], i) => { const k = (t * 1.1 + i / 4) % 1; a.scale.setScalar((0.6 + 2.8 * k) / (0.26 + i * 0.22) * 0.42); q.opacity = Math.sin(Math.PI * k) * 0.8; }); }
    // помост, навес, диван, телевизор
    { const k = outBack((t - T.lounge - 0.05) / 0.5, 0.7); deck.visible = step.visible = t > T.lounge; deck.position.x = lerp(DX - 14, DX, k); step.scale.setScalar(Math.max(0.01, outBack((t - T.lounge - 0.5) / 0.25))); awn.visible = t > T.awn - 0.42; const q = 0.12 * wob(t, T.awn, 4, 6); awn.position.y = 0.13 + fall(t, T.awn, 5, 0.42); awn.scale.set(1 + q * 0.3, 1 - q, 1 + q * 0.3); awn.rotation.z = t < T.awn ? 0.12 : 0; }
    { sofa.visible = t > T.sofa - 0.42; sofa.position.y = 0.15 + fall(t, T.sofa, 4.6, 0.42); const q = 0.3 * wob(t, T.sofa, 3.6, 6.5) + 0.16 * wob(t, T.sofa + 0.44, 3.8, 7); sofa.scale.set(1 + q * 0.45, 1 - q, 1 + q * 0.45); sofa.rotation.z = t < T.sofa ? 0.12 : 0; tv.visible = t > T.tv - 0.42; tv.position.y = 0.15 + fall(t, T.tv, 4.6, 0.42); const w = 0.2 * wob(t, T.tv, 4, 6); tv.scale.set(1 + w * 0.4, 1 - w, 1 + w * 0.4); tv.rotation.z = t < T.tv ? -0.14 : 0.03 * wob(t, T.tv, 3, 4); if (tv.visible && !fin2) tv.userData.draw(t); }
    // лестница и лифт
    { const k = clamp((t - T.stairs + 0.3) / 0.45), off = t > T.tape + 0.5; lad.visible = k > 0 && !off; lad.rotation.set(0, Math.PI / 2, 0); lad.rotation.z = 0; lad.position.set(-0.9 - 7 * (1 - outBack(k, 1.1)), 0, 0.25); }
    asmS(t, T.lift, 0.5); wheel.visible = t > T.lift + 0.5; const cy = carY(t); wheel.rotation.z = -cy * 3.6; car.visible = t > T.lift + 0.45; car.position.y = cy; car.scale.setScalar(Math.max(0.01, outBack((t - T.lift - 0.45) / 0.25)));
    // яма, насос, бак
    const boil = ss(t, T.pit, T.bulk) * (t < T.burst ? 1 : 0), hot = ss(t, T.needle, T.burst); hatch.visible = !fin2 && t < T.fix; { const u = t - T.burst; if (u < 0) { const j = boil * (0.5 + 0.5 * hot); hatch.position.set(0.35 + 0.02 * j * Math.sin(t * 43), 0.01 + 0.09 * j * Math.max(0, Math.sin(t * 17) * Math.sin(t * 5.3)), 2.0); hatch.rotation.set(0.12 * j * Math.sin(t * 19), 0, 0.12 * j * Math.sin(t * 23)); } else { hatch.position.set(0.35 + 1.6 * u, 17 * u - 7 * u * u, 2 + 0.7 * u); hatch.rotation.set(u * 11, 0, u * 7); } } pit.visible = hatch.visible;
    pump.visible = t > T.pump - 0.42 && t < T.fix; pump.position.y = fall(t, T.pump, 5, 0.42); { const q = 0.2 * wob(t, T.pump, 4, 6) + (t > T.pump + 0.5 ? 0.025 * Math.sin(t * 30) : 0); pump.scale.set(1 + q * 0.4, 1 - q, 1 + q * 0.4); pw.rotation.z = -Math.max(0, t - T.pump - 0.5) * 9.5; } if (t < T.fix) { asm1(t, T.pipes, 0.25); asm2(t, T.pipes + 0.2, 0.25); } else p1.visible = p2.visible = false;
    tank.visible = t > T.tank - 0.45 && t < T.fix; tank.position.y = fall(t, T.tank, 6, 0.45); { const u = tank.userData, q = 0.16 * wob(t, T.tank, 3.4, 5), sw = hot * (0.1 + 0.05 * Math.sin(t * 22)) * (t > T.burst ? 0.4 : 1); u.body.scale.set(1 + q * 0.3 + sw, 1 - q + sw * 1.3, 1 + q * 0.3 + sw); u.body.position.y = -sw * 1.2; tank.position.x = TX + hot * 0.02 * Math.sin(t * 71); const n = t < T.needle ? 0.18 * ss(t, T.press, T.needle) : lerp(0.18, 0.95, inOut(clamp((t - T.needle) / (T.red - T.needle + 0.25)))); u.needle.rotation.z = 2.356 - 4.712 * (n + (t > T.needle ? 0.012 * Math.sin(t * 60) : 0)); u.gauge.scale.setScalar(1 + 0.1 * hot * Math.abs(Math.sin(t * 10))); u.gauge.position.z = 1.14 + sw * 1.2; }
    // двигатель, скотч, стёкла, стабилизаторы, панели
    const thr = t < T.fly - 0.12 || fin2 ? 0 : t < T.orbit - 0.04 ? ss(t, T.fly - 0.12, T.fly + 0.1) : 1 - ss(t, T.orbit + 0.1, T.orbit + 0.9); noz.visible = noz2.visible = t > T.fly - 0.15; [fl, fl2].forEach((o, i) => { o.visible = thr > 0.02; const a = (i ? 0.6 : 1) * (0.25 + 0.75 * thr); o.scale.set(a * (1 + 0.1 * Math.sin(t * 47 + i)), a * thr * (1 + 0.22 * Math.sin(t * 61 + i) + 0.12 * Math.sin(t * 37)), a * (1 + 0.1 * Math.cos(t * 43))); });
    lamp.position.set(s.x - 0.6, s.y - 3.2, s.z + 2.6); lamp.intensity = 30 * thr * (0.85 + 0.15 * Math.sin(t * 50)); cabL.forEach((l) => { l.intensity = 1.1 * sp; });
    tapes.forEach((o, i) => { const k = clamp((t - T.tape - 0.05 - i * 0.2) / 0.22); o.visible = k > 0; o.scale.set(lerp(1.9, 1, outBack(k, 2)), 1, lerp(1.9, 1, outBack(k, 2))); o.rotation.y = (1 - k) * 2.2; const p = clamp((t - T.tape - 0.12 - i * 0.2) / 0.24), q = ports[i]; q.visible = p > 0; q.position.z = 0.74 + 2.6 * (1 - outBack(p, 1.4)); q.rotation.x = (1 - p) * 1.4; }); { const k = clamp((t - T.tape - 0.7) / 0.35); dome.visible = k > 0; dome.scale.set(1, Math.max(0.01, outBack(k, 1.4)), 1); }
    fins.forEach((o, i) => { const k = clamp((t - T.fins + 0.2 - i * 0.1) / 0.3), e = 1 - outBack(k, 1.7), a = o.rotation.y; o.visible = k > 0; o.position.set((i % 2 ? -0.72 : 0.72) + Math.cos(a) * 3.4 * e, 0.5 - 1.2 * e, (i < 2 ? 0.66 : -0.66) - Math.sin(a) * 3.4 * e); });
    wings.forEach((o, j) => { const u = t - T.wings; o.visible = u > -0.15; o.userData.seg.forEach((q, i) => { const k = outBack((u - i * 0.16 + 0.1) / 0.36, 1.3); q.rotation.y = (i % 2 ? -1 : 1) * (1 - k) * (i ? 2.9 : 1.45); }); o.rotation.x = orbit ? -0.35 + 0.05 * Math.sin(t * 0.6) : -0.12; });
    crat.visible = post.visible = fin2; crat.scale.setScalar(0.72); post.rotation.z = 0.02 * Math.sin(t * 2.4); horn.visible = t > T.shout - 0.25 && t < T.paper - 0.25; jar.visible = t > T.fix && t < T.end; drill.visible = t > T.fins - 0.5 && t < T.wings - 0.35;
    { const u = t - T.paper, a = u < 0 ? -0.62 * u * 9 : 0; roll.visible = t > T.paper - 0.7; roll.position.set(-1.3, 0.7 + a + (u > 0 ? 0.05 * wob(t, T.paper, 4, 6) : 0), 1.5); roll.rotation.set(u < 0 ? 0 : 0.15 * wob(t, T.paper, 3, 4), 0.5, u < 0 ? Math.sin(t * 9) * 0.3 : 0); roll.scale.setScalar(1.35); roll.userData.tail.scale.y = u < 0 ? 1 : Math.max(0.12, 1 - u * 2.4); }

    cast.apply(Math.min(f, frames - 1), t); phones.forEach((q, i) => { q.visible = i ? t > [0, T.sofa + 0.6, T.stairs + 0.7, T.stairs + 1.4, T.dish - 0.4][i] && t < T.burst - 0.1 : t > T.sit + 0.4 && t < T.lounge; });

    // --- частицы ---
    let n = burst(dust, DUST.map((q) => [...q.slice(0, 5), Math.round(q[5] * 1.8), q[6]]), t, 1.3, 0.085); if (t > T.run - 0.1 && t < T.run + 1.6) for (let i = 0; i < 80 && n < 520; i++, n++) { const j = i % 9, t0 = T.run - 0.35 + j * 0.05 + Math.floor(i / 9) * 0.14, k = (t - t0) / 0.6, x = QX(j) - 9.5 + (t0 - T.run + 0.35 - j * 0.05) * 7.8; setI(dust, n, x, 0.08 + 0.5 * k, 2.2 + (rnd(i) - 0.5) * 0.8, k > 0 && k < 1 && x < QX(j) ? 0.14 * Math.sin(Math.PI * k) * (0.6 + rnd(i)) : 0); } fin(dust, n);
    fin(sparks, burst(sparks, SPARK, t, 4.2, 0.036));
    // дым старта: клубы по земле и хвост
    n = 0; if (t > T.fly - 0.3 && t < T.hold) for (; n < 230; n++) { const t0 = T.fly - 0.3 + rnd(n) * 1.5, k = (t - t0) / (1.1 + rnd(n + 1)), a = rnd(n + 2) * 6.283, r = 0.6 + 7.5 * outCubic(k) * (0.5 + 0.5 * rnd(n + 3)); setI(smoke, n, Math.cos(a) * r + (n % 3 ? 0 : DX), 0.2 + 1.7 * k * (0.4 + rnd(n + 5)), Math.sin(a) * r * 0.75 + 0.3, k > 0 && k < 1 ? (0.35 + 0.85 * rnd(n + 7)) * Math.sin(Math.PI * Math.sqrt(k)) : 0); }
    if (t > T.fly && t < T.orbit - 0.04) for (let i = 0; i < 150 && n < 420; i++, n++) { const k = (t * 1.5 + i / 150) % 1, q = i % 4 ? 0 : 1, sy = s.y - 2.2 - k * 15; if (t < T.fix && sy < -0.2) { setI(smoke, n, 0, -9, 0, 0); continue; } setI(smoke, n, s.x + (q ? DX : 0) + noise(t * 2 + i, i) * (0.25 + k * 1.1), sy, s.z + noise(t * 2 + i, i + 9) * (0.25 + k), (0.22 + 0.75 * k) * (q ? 0.6 : 1) * (1 - k * k) * (1 - 0.75 * sp)); } fin(smoke, n);
    // пузыри и гейзер из ямы
    n = 0; if (boil > 0.05) for (; n < 46; n++) { const k = (t * (0.7 + rnd(n) * 0.6) + rnd(n + 1)) % 1, a = rnd(n + 2) * 6.28; setI(gas, n, 0.35 + Math.cos(a) * (0.35 + 0.4 * k), 0.05 + (0.5 + 1.0 * hot) * k, 2 + Math.sin(a) * (0.35 + 0.35 * k), boil * (0.045 + 0.075 * rnd(n + 4)) * (k > 0.93 ? (1 - k) * 14 : Math.min(1, k * 5))); } if (t > T.burst && t < T.fix) for (; n < 150; n++) { const k = ((t - T.burst) * 1.25 + rnd(n)) % 1, a = rnd(n + 2) * 6.28, r = 0.15 + 1.25 * k * rnd(n + 3), g = 1 - 0.6 * ss(t, T.fly, T.hold); if ((t - T.burst) * 1.25 < k) { setI(gas, n, 0, -9, 0, 0); continue; } setI(gas, n, 0.35 + Math.cos(a) * r, 4.4 * g * (k * 2.1 - k * k * 1.7), 2 + Math.sin(a) * r, 0.06 + 0.13 * rnd(n + 5) * (1 - k * 0.6)); } fin(gas, n);
    // вода в невесомости
    n = 0; if (t > T.flush && t < T.yay - 0.04) for (; n < 46; n++) { const u = t - T.flush - rnd(n) * 0.9; if (u < 0) { setI(water, n, 0, -999, 0, 0); continue; } const a = rnd(n + 2) * 6.28, e = outCubic(u / 1.3), r = 0.62 * rnd(n + 3) * e, b = 0.035 + 0.1 * rnd(n + 4) ** 2; V3.set(clamp(Math.cos(a) * r + 0.06 * Math.sin(t * 1.3 + n), -0.62, 0.62), 0.62 + 1.25 * e * (0.15 + 0.85 * rnd(n + 5)) + 0.05 * Math.sin(t * 1.7 + n), -0.33 + e * (0.15 + 0.8 * rnd(n + 6))).applyEuler(S.rotation).add(S.position); M4.position.copy(V3); const j = 0.16 * Math.sin(t * 8 + n); M4.scale.set(b * (1 + j), b * (1 - j), b); M4.rotation.set(0, 0, n); M4.updateMatrix(); water.setMatrixAt(n, M4.matrix); } fin(water, n);
    n = 0; if (t > T.yay && t < T.end - 0.04) for (; n < 260; n++) { const q = t - T.yay - (n % 3) * 0.5, k = outCubic(q / 0.9); setI(conf, n, s.x + (n % 2 ? 6 : -6) + (rnd(n) - 0.5) * 13 * k, s.y + 4 + (rnd(n + 5) - 0.3) * 11 * k, s.z + 1 + rnd(n + 3) * 6 * k + 0.3 * q, q > 0 ? 1.1 : 0, t * (1 + rnd(n) * 3), n, t * 2); } fin(conf, n);
    fw.forEach((I, q) => { const t0 = T.yay + 0.45 + q * 0.7, k = (t - t0) / 1.2; n = 0; if (k > 0 && k < 1 && t < T.end - 0.04) for (; n < 80; n++) { const a = n * 2.399, y = 1 - (2 * (n + 0.5)) / 80, r = Math.sqrt(1 - y * y), R2 = (n % 2 ? 4.8 : 3.3) * outCubic(k); setI(I, n, s.x + [-8, 6, -3, 9][q] + Math.cos(a) * r * R2, s.y + [11, 13, 15, 6][q] + y * R2, s.z - 7 + Math.sin(a) * r * R2, 0.13 * (1 - k * k) * (0.6 + 0.6 * rnd(n))); } fin(I, n); });

    // --- камера: сейчас и полкадра назад (для смаза) ---
    const ps = ship(t - 1 / fps), same = Math.abs(ps.y - s.y) + Math.abs(ps.x - s.x) < 1.5, inCar = t >= T.car - 0.06 && t < T.dish - 0.45, O = (q, a = t) => (inCar ? [0, carY(a), 0] : [q.x, q.y, q.z]); camera(t - 1 / fps, prev, same ? O(ps, t - 1 / fps) : O(s), t); prev.aspect = cam.aspect; prev.near = cam.near; prev.far = cam.far; prev.updateProjectionMatrix(); const l = camera(t, cam, O(s), t);
    W.setSpace(sp, cam); const tall = t > T.c1 - 0.3 && !fin2, hi = tall && s.y > 0.5; W.aimSun(fin2 ? -1.5 : hi ? s.x : t > T.pump - 0.6 && tall ? 3 : -0.6, hi ? s.y + 5 : tall ? 4.5 : 1.2, hi ? s.z : 0.4, tall ? 11.5 : 7.5);
    return { prev, own: S.visible && t > T.fly && !fin2 ? { x: s.x, y: s.y, z: s.z, vx: same ? s.x - ps.x : 0, vy: same ? s.y - ps.y : 0, box: [[-7.5, -2.6, -3], [7.5, 15, 3]] } : null };
  }

  // ---------- плашки ----------
  function overlay(g, t, toScreen) {
    const card = (x, y, w, h, k, draw, bg = 'rgba(13,20,48,.92)', br = '#ffbf1f') => { if (k < 0.01) return; g.save(); g.translate(x, y); g.rotate((1 - k) * -0.25); g.scale(k, k); g.shadowColor = 'rgba(0,0,20,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 8; g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 30); g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.strokeStyle = br; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(); g.restore(); };
    const win = (a, b) => outBack((t - a) / 0.32) * (t > a ? 1 : 0) * (1 - ss(t, b - 0.12, b)), F = (s, w = 800) => { g.font = `${w} ${s}px Montserrat`; }, txt = (s, x, y, f, col = '#fff') => { F(f); g.fillStyle = col; g.fillText(s, x, y); };
    card(810, 150, 400, 150, win(T.wifi, T.run), () => { txt('WI-FI', -92, 4, 62); for (let i = 0; i < 5; i++) { const on = t > T.wow - 0.25 + i * 0.13 || (i < 2 && t > T.wifi + 0.3), h = 26 + i * 17; g.fillStyle = on ? '#5dff8a' : '#33406e'; g.beginPath(); g.roundRect(26 + i * 30, 48 - h, 21, h, 6); g.fill(); } });
    const nq = Math.round(lerp(9, 20, clamp((t - T.only - 0.35) / Math.max(0.5, line('cozy').end - T.only - 0.6)))); card(540, 135, 600, 130, win(T.only + 0.15, T.cant - 0.05), () => { txt('В ОЧЕРЕДИ', -92, 4, 54); txt(String(nq), 205, 4, 86, '#ffd34a'); });
    const fk = clamp((t - T.car - 0.12) / 0.75), fN = 1 + Math.round(4 * inOut(fk)); card(230, 150, 300, 150, win(T.car - 0.05, T.dish - 0.45), () => { txt('ЭТАЖ', -52, 4, 50); txt(String(fN), 88, 4, 100, '#ffd34a'); });
    const hot = ss(t, T.needle, T.red + 0.2); card(540, 140, 640, 140, win(T.press + 0.05, T.burst - 0.02), () => { txt('ДАВЛЕНИЕ', 0, -30, 44, hot > 0.7 && Math.sin(t * 24) > 0 ? '#ff5a4a' : '#fff'); g.fillStyle = '#26335f'; g.beginPath(); g.roundRect(-270, 10, 540, 38, 19); g.fill(); const q = lerp(0.14, 1, lerp(0.15 * ss(t, T.press, T.needle), 1, hot)); g.fillStyle = q < 0.5 ? '#3ccf5a' : q < 0.8 ? '#ffc62e' : '#ff3b30'; g.beginPath(); g.roundRect(-270, 10, 540 * q, 38, 19); g.fill(); }, undefined, hot > 0.7 ? '#ff4a3d' : '#ffbf1f');
    const km = t < T.orbit ? Math.round(lerp(1, 390, ss(t, T.fix, T.orbit) ** 1.6)) : 400; card(262, 145, 420, 140, win(T.fix + 0.1, T.garden - 0.1), () => { txt('ВЫСОТА', 0, -32, 38, '#9fc4ff'); txt(`${km} км`, 0, 24, 72, km >= 400 ? '#5dff8a' : '#fff'); });
    { const k = win(T.pov + 0.12, T.zero - 0.03); if (k > 0.01) { const x = 540, y = 560 - 260 * (1 - clamp((t - T.pov - 0.1) / 0.22)) ** 2; g.save(); g.translate(x, y); g.scale(k, k); g.shadowColor = 'rgba(0,0,20,.5)'; g.shadowBlur = 24; g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(0, -120, 74, Math.PI * 0.86, Math.PI * 0.14); g.lineTo(0, 24); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -120, 32, 0, 7); g.fill(); g.restore(); card(540, 700, 640, 120, k, () => txt('НАШ ОГОРОД', 0, 4, 68), '#ff3b30', '#ffffff'); } }
    card(300, 140, 500, 140, win(T.zero + 0.35, T.flush - 0.35), () => { txt('ГРАВИТАЦИЯ', 0, -30, 42, '#9fc4ff'); txt('0', 0, 26, 74, '#5dff8a'); });
    if (t > T.yay && t < T.end - 0.05) card(540, 135, 700, 130, win(T.yay + 0.15, T.end - 0.05), () => { txt('КОСМИЧЕСКАЯ СТАНЦИЯ', 0, 4, 45, '#ffd34a'); });
  }

  // ---------- звук ----------
  const sfx = [
    ['steps', 0.05, Math.max(0.4, T.plug - 0.5)], ['whoosh', T.plug - 0.3], ['clank', T.plug], ...[0, 1, 2].map((i) => ['blip', T.wifi + i * 0.12]), ['whoosh', T.sit], ['boing', T.sit + 0.44], ['clank', T.sit + 0.5], ...[0, 1, 2, 3, 4].map((i) => ['blip', T.wow - 0.3 + i * 0.1]), ['ding', T.wow - 0.05],
    ['steps', T.run - 0.1, 1.5], ['skid', T.run + 0.9, 0.5], ...[0, 0.13, 0.26].map((q) => ['knock', T.soon - 0.42 + q]), ['whoosh', T.lounge], ['clank', T.lounge + 0.5], ['whoosh', T.awn - 0.4], ['thud', T.awn], ['whoosh', T.sofa - 0.4], ['thud', T.sofa], ['boing', T.sofa + 0.02], ['boing', T.sofa + 0.43], ['whoosh', T.tv - 0.4], ['thud', T.tv], ['on', T.tv + 0.15],
    ['down', T.only], ...Array.from({ length: 6 }, (_, i) => ['blip', T.only + 0.35 + i * 0.16]), ['squeak', T.cant - 0.1], ['whoosh', T.roof], ['squeak', T.roof], ...TC.flatMap((q) => [['whoosh', q - 0.38], ['thud', q], ['clank', q]]), ['thud', T.land], ['ding', T.land + 0.05], ['ladder', T.stairs - 0.2], ['steps', T.stairs, 1.6],
    ['build', T.lift, 0.7], ['jack', T.car + 0.05, 0.85], ['ding', T.car + 0.95], ['whoosh', T.dish - 0.4], ['thud', T.dish], ...[0, 1, 2, 3].map((i) => ['blip', T.dish + 0.3 + i * 0.1]), ['yay', T.all], ['bubble', T.pit, T.bulk - T.pit + 1.2],
    ['whoosh', T.pump - 0.4], ['thud', T.pump], ['build', T.pipes, 0.5], ['clank', T.pipes + 0.5], ['whoosh', T.tank - 0.45], ['thud', T.tank], ['clank', T.tank + 0.02], ['jack', T.press, T.burst - T.press], ['tick', T.needle, T.burst - T.needle], ['bubble', T.press, T.burst - T.press], ['siren', T.red - 0.1, T.burst - T.red + 0.1], ['firework', T.burst], ['clank', T.burst], ['splash', T.burst + 0.05],
    ['rocket', T.burst + 0.2, T.orbit + 0.9 - T.burst], ['firework', T.fly], ['wind', T.hold - 0.1, T.orbit - T.hold], ...[0, 1, 2, 3, 4].map((i) => ['rip', T.tape + i * 0.2]), ['glass', T.tape + 0.35], ['glass', T.tape + 0.9], ...[0, 1, 2, 3].flatMap((i) => [['drill', T.fins + i * 0.1 - 0.05, 0.1], ['clank', T.fins + i * 0.1]]), ...[0, 1, 2].map((i) => ['clank', T.wings + 0.1 + i * 0.16]), ['on', T.wings + 0.55],
    ['shine', T.orbit], ['whoosh', T.pov - 0.05], ['ding', T.pov + 0.3], ['shine', T.zero], ['flush', T.flush - 0.05], ['bubble', T.flush + 0.2, T.yay - T.flush - 0.3], ['fanfare', T.yay], ...fw.map((_, i) => ['firework', T.yay + 0.45 + i * 0.7]), ['down', T.end - 0.05], ['whoosh', T.up - 0.1], ['shine', T.up + 0.1], ['fall', T.paper - 0.65, 0.62], ['pop', T.paper], ['yay', T.paper + 0.12],
  ];
  return { update, overlay, sfx, T };
}
