// Выпуск 1: «Остановка, которой не нужен автобус». Всё состояние чистая функция времени t.
import { THREE, mat, glow, box, sph, grp, at, show, clamp, lerp, ss, pop, inOut, outCubic, pulse, rnd } from '/src/kit.js';
import { makeWorld } from '/src/world.js';
import { makeChar } from '/src/characters.js';
import { Cast, assembler, bake, bakeInPlace, shotCamera, path, hop, wob, fall, outBack, outExpo, noise } from '/src/motion.js';
import * as X from './parts.js';

export function build({ scene, renderer, cue: c, line, end, duration, fps }) {
  const W = makeWorld(scene, renderer), S = new THREE.Group(), BUS = new THREE.Group(); scene.add(S, BUS);
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { S.add(at(o, x, y, z, ry)); return o; };
  const T = {
    kick: c('sofa', 'поставить') - 0.05, sofa: c('sofa', 'диван') + 0.05, sit: c('sofa', 'ждать') - 0.1, life: line('t_life').start, bury: c('snow', 'диван') - 0.1, buried: c('snow', 'Вместе') + 0.1, boom: line('t_achoo').start + 0.2,
    w1: c('walls', 'стеклянные') + 0.1, w2: c('walls', 'стены') + 0.1, door: c('walls', 'дверь'), heat: c('walls', 'обогреватель') + 0.15, crowd: c('crowd', 'Теперь'), come: c('crowd', 'Только') - 0.35, full: c('crowd', 'негде'), push: line('b_move').start,
    f2: c('floor2', 'Толик'), roof: c('floor2', 'поднимает') + 0.1, slab: c('floor2', 'второй') + 0.1, wall2: c('floor2', 'этаж') - 0.1, stairs: c('floor2', 'лестницей') - 0.05, chairs: c('floor2', 'креслами'),
    up: line('up').start, coffee: line('g_coffee').start, down: line('down').start, wcCry: line('d_wc').start, cafe: c('modules', 'появляется') - 0.25, cafe2: c('modules', 'кофейня'), wc: c('modules', 'слева') - 0.05, wc2: c('modules', 'санузел'), tank: c('modules', 'баком') + 0.1,
    load: line('dark').start, spark: c('dark', 'пробки') + 0.1, kidDark: line('k_dark').start, power: line('power').start, solar: c('power', 'солнечные'), wind: c('power', 'ветряк') - 0.1, plug: c('power', 'подключает') + 0.25, lit: c('power', 'аккумуляторы') + 0.35,
    cozy: line('bus').start, bus: c('bus', 'И'), hey: line('v_hey').start, work: line('work').start, jack: line('wheels').start, lift: c('wheels', 'поднимает'), frame: c('wheels', 'раму') + 0.05, wheels: c('wheels', 'шесть') - 0.3, diesel: c('wheels', 'дизель') + 0.1, cab: c('wheels', 'кабину') - 0.25, driver: c('wheels', 'водителя') + 0.1,
    go: line('t_go').start, drive: line('drive').start, road: c('drive', 'через') - 0.1, over: c('drive', 'обгоняет'), bye: line('k_bye').start, yay: line('congrats').start, end: line('end').start, where: line('d_where').start,
  };
  T.arrive = T.where + 0.85; const WS = 0.28; T.liftEnd = c('wheels', 'домкратами') + 0.45;
  const say = (id, t) => { const l = line(id), i = Math.floor((t - l.start) * 60); return i >= 0 && i < l.lips.length ? l.lips[i] : 0; }, during = (id, t, a = 0.1, b = 0.2) => t > line(id).start - a && t < line(id).end + b;

  // ---------- реквизит ----------
  const body = add(X.base()); bakeInPlace(body, new Set());
  const bench = add(X.bench(), -0.35, 0.145, -0.35); bakeInPlace(bench, new Set()); const sofa = add(X.sofa(), -0.45, 0.145, -0.42); bakeInPlace(sofa, new Set()); const mound = add(X.mound(), -0.45, 0.13, -0.28);
  const roof = add(grp()), roofIn = X.roof(); roof.add(roofIn); bakeInPlace(roofIn, new Set()); const gar = X.garland(4.5, 18); gar.position.set(0, 0, 1.33); roof.add(gar); bakeInPlace(gar, new Set());
  const wl = X.walls(), panes = [[wl.left, T.w1, [-2.4, 3.6, -1.2]], [wl.f1, T.w1 + 0.14, [-2.5, 3, 3]], [wl.f2, T.w2, [2.5, 3, 3]], [wl.right, T.w2 + 0.14, [4, 1.5, 2]]].map(([o, t0, d]) => { S.add(o); return { o, t0, d, p: o.position.clone(), r: o.rotation.clone() }; });
  const door = add(X.door(), -0.53, 0.14, 0.99), heater = add(X.heater(), 1.5, 0.145, -0.72, -0.25);
  const f2 = X.floor2(); add(f2.slab, 0, 2.35, 0); bakeInPlace(f2.slab, new Set()); add(f2.walls, 0, 2.35, 0); const asmF2 = assembler(f2.walls, { from: [0, 3.2, 1.2], each: 0.36 }); const st = X.stairs(); add(st.g);
  const chairs = [['#ff8a3d', '#d96a1f', -1.45], ['#12a594', '#0b7f72', -0.55], ['#ff5a7a', '#d63a5c', 0.35]].map(([a, b, x]) => { const o = add(X.armchair(a, b), x, 2.515, -0.1); bakeInPlace(o, new Set()); return o; });
  const cafe = add(X.cafe(), 3.28, 0, 0), asmC = assembler(cafe, { spread: 3.4, each: 0.42 }), wc = add(X.wc(), -3.12, 0, 0), wcDoor = wc.userData.door, asmW = assembler(wc, { skip: [wcDoor], spread: 3.4, each: 0.42, seed: 5 }), tank = add(X.tank()); bakeInPlace(tank, new Set());
  const solar = [-1.45, 0, 1.45].map((x) => { const p = X.solar(); p.position.set(x, 0.24, -0.35); roof.add(p); bakeInPlace(p, new Set()); return p; });
  const turb = add(X.turbine(), 3.5, 2.55, -0.6), bat = add(X.battery(), 4.95, 0, 0), chassis = add(X.chassis(), 0, -0.3, 0); bakeInPlace(chassis, new Set());
  const eng = add(X.engine(), 6.45, -0.05, 0), cab = add(X.cab(), 6.4, -0.05, 0), asmCab = assembler(cab, { spread: 3, each: 0.36, seed: 2 });
  const wheels = []; [-3.1, -1.95, 6.4].forEach((x) => [0.98, -0.98].forEach((z) => { const w = X.wheel(0.5); bakeInPlace(w, new Set()); wheels.push(add(w, x, -0.5, z)); }));
  const jacks = [[-3.7, 1.0], [4.6, 1.0], [-3.7, -1.0], [4.6, -1.0]].map(([x, z]) => { const j = X.jack(); j.position.set(x, 0, z); scene.add(j); return j; });
  const busM = X.cityBus(); bakeInPlace(busM, new Set()); BUS.add(busM);
  const pole = X.endPole(); pole.position.set(1.3, 0, -0.55); scene.add(pole); const patch = box(4.4, 0.03, 2.2, '#a4b0da', 0, 0, 0, 0.01); scene.add(patch);

  // ---------- актёры ----------
  const cast = new Cast([scene, S, BUS]); let sd = 1; const mk = (o) => { const r = makeChar(o); scene.add(r.g); return cast.add(r, sd++); };
  const tolik = mk({ stache: true, scarf: '#ff7a2f' });
  const baba = mk({ hat: 'shawl', hatC: '#d92f7c', coat: '#7d55c7', coatD: '#5b3a9c', skirt: '#4a3a7a', hair: '#cfcfd6', glasses: '#c9a23a', scale: 0.93 });
  const man = mk({ hat: 'ushanka', hatC: '#6b4a34', hatD: '#8d6547', coat: '#3f5f9e', coatD: '#2b4374', tie: '#e23b3b', hair: '#3a2a20' });
  const girl = mk({ hat: 'beret', hatC: '#ff4f6d', hatD: '#c42f4b', coat: '#ffc93d', coatD: '#d99c12', hair: '#4a2a18', scarf: '#ffffff', glasses: '#22222a', pants: '#3a3f6b', scale: 0.96 });
  const kid = mk({ hat: 'ears', hatC: '#38b6ff', hatD: '#ffffff', coat: '#ff7a2f', coatD: '#c9531a', glove: '#38b6ff', scale: 0.74 });
  const bar = mk({ hat: 'cap', hatC: '#7a3f1c', hatD: '#5a2c12', coat: '#f7efe2', coatD: '#d9c9ae', apron: '#7a3f1c', hair: '#1d1512', skin: '#d99a6c' });
  const guy = mk({ hat: 'beanie', hatC: '#2f7fd1', hatD: '#1d5da3', coat: '#c0392b', coatD: '#8f241a', hair: '#2a1a12', scarf: '#f4f4f4' });
  const ded = mk({ hat: 'ushanka', hatC: '#565c6b', hatD: '#7d8496', coat: '#17897c', coatD: '#0f6359', hair: '#a5a5ae', stache: true });
  const drv = mk({ hat: 'cap', hatC: '#22386b', hatD: '#14224d', coat: '#2f4f9e', coatD: '#22386b', hair: '#3a2a20', stache: true, tie: '#e23b3b' });
  const e1 = mk({ hat: 'beanie', hatC: '#a04fd6', hatD: '#7a35a8', coat: '#e0a526', coatD: '#b3801a', hair: '#1d1512' }), e2 = mk({ hat: 'beret', hatC: '#7dd36f', hatD: '#4f9e44', coat: '#e85fa0', coatD: '#b83d78', hair: '#c9822f', scarf: '#ffe08a' }), e3 = mk({ hat: 'ushanka', hatC: '#3d4a3a', hatD: '#66785f', coat: '#5a6fd0', coatD: '#3f52a8', hair: '#4a3a2a', stache: true, scale: 1.06 });
  const mug = (a) => { const u = X.cup(); bakeInPlace(u, new Set()); u.rotation.x = Math.PI / 2 - 0.2; u.position.set(0, -0.02, 0.08); u.scale.setScalar(1.25); a.rig.armR.grip.add(u); return u; }, cups = [tolik, baba, man, girl, kid, guy, ded].map(mug);
  const drill = X.drill(); bakeInPlace(drill, new Set()); drill.rotation.x = Math.PI / 2; drill.position.set(0, 0, 0.03); drill.scale.setScalar(1.25); tolik.rig.armR.grip.add(drill);

  // ---------- свет ----------
  const pl = [[0.2, 2.0, 0.95], [-0.2, 4.3, 0.95], [3.3, 1.95, 0.45], [-3.0, 1.95, 0.4]].map(([x, y, z]) => { const l = new THREE.PointLight('#ffb765', 0, 8, 1.7); l.position.set(x, y, z); S.add(l); return l; }); pl[3].color.set('#d8f4ff');
  const own = new Set(cast.list.map((a) => a.rig.eyeM)), emis = new Set(); S.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && m.emissiveIntensity > 0 && m.emissive.getHex() && m !== heater.userData.rods && !own.has(m)) emis.add(m); }); const emBase = [...emis].map((m) => [m, m.emissiveIntensity]);

  // ---------- частицы ----------
  const M4 = new THREE.Object3D(), pool = (geo, m, n) => { const I = new THREE.InstancedMesh(geo, m, n); I.frustumCulled = false; I.castShadow = false; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(I); return I; };
  const setI = (I, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { M4.position.set(x, y, z); M4.scale.setScalar(Math.max(s, 0.0001)); M4.rotation.set(rx, ry, rz); M4.updateMatrix(); I.setMatrixAt(i, M4.matrix); };
  // мягкие частицы гасят альфу кадра, чтобы постобработка не рисовала поверх них контуры того, что сзади
  const SOFT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const ball = new THREE.SphereGeometry(1, 12, 9), dust = pool(ball, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#aebbe8', emissiveIntensity: 0.25, opacity: 0.94, ...SOFT }), 420), gale = pool(ball, new THREE.MeshBasicMaterial({ color: '#ffffff', opacity: 0.8, ...SOFT }), 150), sparks = pool(ball, glow('#ffe27a', 7), 120), smoke = pool(ball, new THREE.MeshStandardMaterial({ color: '#cfd6ea', roughness: 1, opacity: 0.5, ...SOFT }), 14);
  const conf = pool(new THREE.BoxGeometry(0.2, 0.012, 0.13), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: '#888888', emissiveIntensity: 0.4 }), 260); for (let i = 0; i < 260; i++) conf.setColorAt(i, new THREE.Color(['#ff4f6d', '#ffd34a', '#38b6ff', '#5fe08a', '#ffffff', '#b06bff'][i % 6]));
  const fw = ['#ffd34a', '#ff5a8a', '#5ad1ff', '#7dff9a'].map((k) => pool(ball, glow(k, 7), 80));
  // [время, x, y, z, сила, сколько, длительность]
  const DUST = [[T.kick + 0.17, -0.35, 0.6, 0.1, 1.0, 12, 0.5], [T.sofa, -0.45, 0.2, 0.2, 1.7, 22, 0.6], [T.sit + 0.52, -0.45, 0.7, 0, 0.8, 10, 0.45], [T.boom, -0.45, 1.0, 0.1, 4.6, 60, 1.0], [T.slab + 0.05, 0, 2.4, 1, 2.4, 20, 0.6], [T.push + 0.42, -0.2, 0.7, 0.4, 0.9, 10, 0.4], [T.cafe + 0.95, 3.3, 0.1, 1.1, 1.7, 16, 0.6], [T.wc + 0.9, -3.1, 0.1, 1.1, 1.7, 16, 0.6], [T.tank, -3.1, 2.6, 0.6, 1.8, 20, 0.6], [T.frame + 0.35, 1, 0.3, 1.2, 2.2, 18, 0.6], ...[0, 1, 2].map((i) => [T.wheels + 0.3 + i * WS, [-3.1, -1.95, 6.4][i], 0.15, 1.2, 1.2, 10, 0.5]), [T.diesel, 6.4, 0.9, 0.5, 1.5, 14, 0.5], [T.cab + 0.75, 6.4, 0.9, 1.1, 1.8, 16, 0.6], ...chairs.map((_, i) => [T.chairs + i * 0.13, -1.45 + i * 0.9, 2.55, 0.2, 0.7, 7, 0.4])];
  const SPARK = [...panes.map(({ t0, p }) => [t0 + 0.3, p.x, 1.9, p.z + 0.1, 1.2, 10, 0.4]), [T.spark, 2.1, 2.45, 1.3, 3.4, 34, 0.9], [T.spark + 0.22, -1.6, 4.4, 1.2, 2.4, 20, 0.7], [T.plug, 4.95, 0.9, 0.8, 1.3, 14, 0.45], ...[0, 1, 2].map((i) => [T.wheels + 0.32 + i * WS, [-3.1, -1.95, 6.4][i], 0.5, 1.3, 1.1, 8, 0.35])];

  // ---------- камера ----------
  const cut = (t, a, b, o = {}) => ({ t, a, b, ...o });
  const shots = [
    cut(0, [[4.6, 2.9, 8.8], [0, 1.3, 0], 34], [[1.7, 1.5, 5.6], [-0.35, 1.05, 0], 33], { fast: 0.6 }),
    cut(T.kick - 0.25, [[-2.6, 1.0, 5.6], [-0.4, 0.95, 0], 36], [[-1.4, 1.2, 5.9], [-0.1, 1.2, 0], 37], { fast: 0.7 }),
    cut(T.sit - 0.05, [[1.6, 1.0, 5.4], [-0.6, 1.3, 0], 38], [[0.2, 1.3, 3.7], [-0.45, 1.0, -0.2], 34]),
    cut(T.life - 0.05, [[0.7, 1.2, 2.9], [-0.45, 1.2, -0.2], 32], [[0.25, 1.25, 2.6], [-0.45, 1.2, -0.2], 31]),
    cut(T.bury - 0.45, [[-3.0, 2.2, 5.6], [-0.4, 0.95, -0.2], 34], [[-0.7, 1.35, 3.9], [-0.45, 1.05, -0.2], 32], { fast: 0.35 }),
    cut(T.boom - 0.02, [[-0.3, 1.5, 4.2], [-0.5, 1.2, 0], 38], [[-1.2, 2.2, 8.2], [-0.9, 1.35, 0.3], 37], { fast: 0.85 }),
    cut(T.w1 - 0.2, [[-4.4, 1.5, 6.2], [-0.8, 1.2, 0.3], 36], [[1.9, 1.9, 7.4], [0.05, 1.2, 0.2], 36], { fast: 0.2 }),
    cut(T.heat - 0.4, [[-0.6, 1.0, 4.3], [0.9, 0.9, -0.2], 36], [[0.1, 1.2, 4.6], [0.7, 1.0, -0.2], 35]),
    cut(T.crowd + 0.35, [[0.8, 3.4, 9.6], [0, 1.0, 0], 36], [[0.2, 1.7, 7.0], [0, 1.1, 0], 36]),
    cut(T.full - 0.5, [[0.9, 1.6, 5.4], [-0.2, 1.05, 0], 38], [[0.0, 1.45, 4.3], [-0.35, 1.12, 0], 38]),
    cut(T.f2 - 0.05, [[-4.6, 1.0, 7.8], [0, 2.2, 0], 40], [[3.2, 3.6, 11.0], [0, 2.8, 0], 38], { fast: 0.25 }),
    cut(T.chairs - 0.15, [[2.2, 5.2, 6.4], [-0.4, 3.0, 0], 37], [[0.6, 3.9, 5.4], [-0.5, 3.15, 0], 36]),
    cut(T.coffee - 0.06, [[-1.0, 3.7, 3.4], [-1.4, 3.65, 0], 33], [[-1.25, 3.7, 2.9], [-1.4, 3.65, 0], 32]),
    cut(T.down - 0.04, [[0.4, 3.9, 5.0], [-0.2, 3.2, 0], 37], [[0.5, 1.4, 4.9], [0, 1.05, 0], 36], { fast: 0.9 }),
    cut(T.wcCry - 0.04, [[1.3, 1.5, 3.1], [1.0, 1.3, 0.3], 34], [[1.15, 1.45, 2.4], [1.0, 1.3, 0.3], 33]),
    cut(T.cafe - 0.5, [[-1.6, 1.3, 9.4], [0.6, 1.8, 0], 37], [[4.6, 2.3, 8.2], [2.6, 1.6, 0], 36], { fast: 0.45 }),
    cut(T.wc - 0.12, [[3.4, 2.0, 9.0], [0.6, 1.7, 0], 37], [[-4.6, 2.5, 8.6], [-2.4, 1.75, 0], 36], { fast: 0.6 }),
    cut(T.load - 0.05, [[2.6, 3.6, 14.2], [0.2, 2.5, 0], 35], [[0.3, 2.5, 10.4], [0.1, 2.2, 0], 36], { fast: 0.4 }),
    cut(T.spark + 0.7, [[-0.9, 1.5, 6.4], [0, 1.6, 0], 38], [[0.4, 1.7, 5.4], [0, 1.5, 0], 38], { fast: 0.2 }),
    cut(T.kidDark - 0.06, [[-0.2, 3.7, 3.2], [-0.55, 3.45, 0], 33], [[-0.4, 3.65, 2.6], [-0.55, 3.45, 0], 32]),
    cut(T.power - 0.05, [[-4.8, 6.2, 6.6], [-0.8, 5.2, 0], 37], [[3.6, 6.9, 9.0], [1.4, 5.2, -0.2], 38], { fast: 0.25 }),
    cut(T.plug - 0.5, [[9.0, 1.2, 4.2], [5.2, 1.0, 0.5], 37], [[8.2, 1.7, 5.2], [5.1, 1.05, 0.5], 36]),
    cut(T.lit - 0.12, [[1.4, 2.6, 10.4], [0.5, 2.4, 0], 36], [[2.6, 3.4, 14.0], [0.6, 2.7, 0], 36], { fast: 0.75 }),
    cut(T.cozy + 0.15, [[2.6, 1.4, 5.2], [0.4, 1.2, 0], 38], [[-1.6, 2.9, 7.2], [-0.3, 2.4, 0], 38], { fast: 0.2 }),
    cut(T.bus - 0.05, [[2.4, 1.6, 13.4], [0.2, 2.2, 0], 37], [[-0.4, 2.9, 13.0], [0.2, 2.4, 0], 37], { fast: 0.3 }),
    cut(T.hey - 0.05, [[8.6, 1.9, 9.8], [5.6, 1.9, 4.4], 37], [[7.6, 2.0, 8.9], [5.3, 1.95, 4.4], 36]),
    cut(T.work - 0.04, [[-0.5, 1.4, 6.0], [0, 1.4, 0], 36], [[0.2, 1.4, 4.7], [-0.15, 1.25, 0], 35]),
    cut(T.jack - 0.04, [[-7.6, 1.0, 7.0], [-2.6, 1.3, 0.8], 38], [[-5.6, 1.5, 12.4], [-0.6, 2.2, 0], 40], { fast: 0.25 }),
    cut(T.frame - 0.35, [[-6.8, 0.45, 6.4], [-0.6, 0.9, 0], 43], [[-5.6, 0.6, 7.8], [0.6, 1.2, 0], 43], { fast: 0.5 }),
    cut(T.wheels - 0.12, [[-4.6, 0.6, 6.2], [-2.7, 0.75, 0.6], 40], [[7.0, 0.9, 6.9], [5.4, 0.95, 0.5], 40], { fast: 0.05, hold: 0.42 }),
    cut(T.diesel - 0.35, [[11.6, 1.0, 6.0], [6.2, 1.3, 0], 38], [[9.6, 2.2, 7.4], [6.1, 1.7, 0], 37]),
    cut(T.go - 0.08, [[9.9, 1.9, 3.6], [6.5, 1.95, 0.3], 33], [[9.2, 2.0, 3.2], [6.5, 1.95, 0.3], 32]),
    cut(T.drive - 0.02, [[14.6, 0.7, 8.4], [4.4, 1.9, 0], 40], [[12.8, 1.8, 12.6], [3.4, 2.5, 0], 38], { fast: 0.35 }),
    cut(T.road, [[17.5, 3.0, 16.5], [4.6, 2.2, 1.2], 36], [[9.0, 7.4, 17.5], [1.0, 2.0, 1.2], 37], { rel: true, fast: 0.15 }),
    cut(T.bye - 0.06, [[-3.9, 5.0, 4.6], [-0.5, 4.3, 0], 37], [[-3.2, 4.9, 3.7], [-0.6, 4.3, 0], 36], { rel: true }),
    cut(T.yay - 0.04, [[15.0, 1.2, 7.0], [4.4, 2.4, 0], 37], [[2.6, 5.0, 23.0], [1.7, 3.4, 0], 34], { rel: true, fast: 0.3 }),
    cut(T.end - 0.05, [[-3.4, 2.6, 8.6], [-0.2, 1.5, 0], 35], [[1.0, 1.3, 5.2], [-0.35, 1.3, 0], 34], { fast: 0.3 }),
    cut(T.where - 0.04, [[0.9, 1.5, 3.6], [0.35, 1.45, 0.2], 34], [[0.75, 1.5, 3.1], [0.38, 1.45, 0.2], 33]),
    cut(T.arrive + 0.3, [[8.6, 1.6, 8.4], [-2.1, 2.0, 1.7], 40], [[9.5, 3.0, 10.0], [-2.0, 2.5, 1.9], 39], { fast: 0.45 }),
  ];
  const camera = shotCamera(shots, [[T.sofa, 0.1], [T.boom, 0.16], [T.slab + 0.05, 0.08], [T.cafe + 0.9, 0.05], [T.wc + 0.85, 0.05], [T.tank, 0.09], [T.spark, 0.14], [T.spark + 0.22, 0.08], [T.lit, 0.05], [T.frame + 0.35, 0.07], [T.diesel, 0.08], [T.cab + 0.7, 0.08], [T.go + 0.45, 0.05], [T.arrive + 1.1, 0.06], ...[0, 1, 2].map((i) => [T.wheels + 0.3 + i * WS, 0.04])]);

  // ---------- положение машин: чистые функции ----------
  const V = 13;
  const pump = (t) => { const u = clamp((t - T.lift) / (T.liftEnd - T.lift)) * 4, i = Math.floor(u), f = u - i; return clamp((i + outBack(clamp(f * 2.2), 1.2)) / 4); };
  function stop(t) {
    let x = 0, y = t < T.lift ? 0 : pump(t), z = 0, p = 0, r = 0; y -= 0.07 * wob(t, T.frame + 0.35, 3, 6) + 0.05 * wob(t, T.diesel, 3.4, 5) + 0.05 * wob(t, T.cab + 0.7, 3.4, 5);
    if (t >= T.diesel + 0.1) { y += Math.sin(t * 44) * 0.007; r = Math.sin(t * 39) * 0.0014; }
    if (t >= T.drive) { const u = Math.max(0, t - T.drive - 0.35); x = 2.6 * u * u; p = 0.055 * pulse(t, T.drive + 0.3, 0.9) - 0.03 * wob(t, T.drive + 1.0, 1.6, 3) - 0.02 * pulse(t, T.drive, 0.4); }
    if (t >= T.road) { x = -66 + (t - T.road) * V; z = 3.3 + 0.12 * Math.sin(t * 1.7); p = 0.012 * Math.sin(t * 5.1) + 0.006 * Math.sin(t * 11); y = 1 + 0.03 * Math.sin(t * 6.3) + 0.018 * Math.sin(t * 13); r = 0.012 * Math.sin(t * 2.9); }
    if (t >= T.yay - 0.04) { x = -34 + (t - T.yay) * V; z = 5.2; }
    if (t >= T.end - 0.05) { const k = clamp((t - T.arrive - 0.05) / 1.05); x = lerp(-36, -7.3, 1 - (1 - k) ** 2.2); y = 1; z = 3.6; p = -0.045 * ss(k, 0.3, 0.9) * (1 - ss(t, T.arrive + 1.05, T.arrive + 1.2)) + 0.04 * wob(t, T.arrive + 1.1, 1.9, 4); r = 0; }
    return { x, y, z, p, r };
  }
  function busAt(t, s) {
    if (t < T.hey - 0.05) { const k = (t - T.bus) / (T.hey - T.bus); return { x: lerp(-15, 15, k), z: 4.6, on: t > T.bus - 0.1 && k < 1 }; }
    if (t < T.work - 0.045) return { x: 3.0 + 6 * Math.max(0, t - line('v_hey').end - 0.02) ** 2, z: 4.4, on: true, idle: 1 };
    if (t >= T.road && t < T.yay - 0.04) { const k = (t - T.road) / (T.yay - T.road); return { x: s.x + lerp(11.5, -11, inOut(k) * 0.45 + 0.55 * k), z: 6.8, on: true }; }
    return { x: 0, z: 0, on: false };
  }

  // ---------- постановка ----------
  const FL = 0.145, SEAT = 0.5, UP = 2.87, HUG = [-0.8, -0.5, 1.8], REST = [-0.62, 0.02, 0.75], UPARM = [-2.7, 0.35, 0.25];
  const lift = (t, a, b) => ss(t, a, b);
  function people(t) {
    const s = stop(t), bs = busAt(t, s), org = [[0, 0, 0], [s.x, s.y, s.z], [bs.x, 0, bs.z]], P = (a, o) => cast.put(a, o), wave = (n = 0) => [-2.6, 0.45 + 0.35 * Math.sin(t * 11 + n), 0.3 + 0.3 * Math.sin(t * 11 + n + 1)];
    const seat = (x) => ({ space: 1, x, y: SEAT, z: -0.24, sit: 1 }), upS = (x) => ({ space: 1, x, y: UP, z: -0.02, sit: 1 });
    // ----- ТОЛИК -----
    if (t < T.sit) {
      const u = t - T.kick, away = ss(t, T.kick + 0.3, T.kick + 0.6), look = t < c('sofa', 'вместо') ? [Math.sin(t * 2) * 5, 1.4, 6] : t < T.kick + 0.35 ? [-0.2, 0.4, -0.2] : [-0.45, 0.6 + fall(t, T.sofa, 4), -0.3];
      const o = { space: 1, x: lerp(-1.15, -1.55, away), y: FL + hop(t, T.sofa + 0.02, 0.34, 0.42), z: lerp(0.45, 0.6, away), ry: t < T.kick - 0.25 ? 0.35 : 1.45, look, shiver: t < T.kick - 0.3 ? 1 : 0, happy: t < T.kick ? 0 : 1, brow: t < T.kick ? 0.9 : -0.3, arms: t < T.kick - 0.3 ? HUG : [-0.4, 0.7, 0.9] };
      if (u > -0.32 && u < 0.3) { o.kick = u < 0 ? -0.9 : 1.7; o.lean = u < 0 ? 0.18 : -0.3; o.L = u < 0 ? [-1.1, 0.4, 0.9] : [0.8, 0.8, 0.3]; o.R = u < 0 ? [0.9, 0.4, 0.4] : [-1.2, 0.6, 0.8]; }
      if (t > T.sofa - 0.42) { o.arms = t < T.sofa ? [-2.5, 0.5, 0.5] : [-2.7, 0.7, 0.2]; o.eye = 1.35; o.knees = t < T.sofa ? 0.35 : 0; }
      P(tolik, o);
    } else if (t < T.boom) {
      const u = (t - T.sit) / 0.52, air = u < 1, cold = ss(t, T.bury + 0.1, T.bury + 0.6), life = during('t_life', t);
      if (u < 0.2) P(tolik, { space: 1, x: -1.55, y: FL, z: 0.6, ry: 1.3, knees: 0.9, squash: 0.5, arms: [0.9, 0.4, 0.3], look: [-0.45, 0.7, -0.2] });
      else if (air) { const k = (u - 0.2) / 0.8; P(tolik, { space: 1, x: lerp(-1.55, -0.45, k), y: lerp(FL, SEAT, k) + 4 * 0.5 * k * (1 - k), z: lerp(0.6, -0.24, k), ry: lerp(1.3, 0, k), sit: k > 0.6 ? 1 : 0, arms: [-2.8, 0.9, 0.2], happy: 1, eye: 1.2, free: 1 }); }
      else P(tolik, { ...seat(-0.45), y: SEAT + hop(t, T.sit + 0.52, 0.3, 0.26) + hop(t, T.sit + 0.82, 0.2, 0.09), happy: cold > 0.4 ? 0 : 1.4, brow: cold > 0.4 ? -1 : 0, eye: life ? 0.55 : cold > 0.4 ? 1.2 : 1, shiver: cold, groove: 1 - cold, talk: say('t_life', t), arms: cold > 0.3 ? HUG : t > T.sit + 1.15 && t < T.life - 0.1 ? [-2.75, 0.62, 2.1] : [-0.15, 1.15, 0.5], ...(t > T.sit + 1.15 && t < T.life - 0.1 ? { lean: -0.2, pitch: -0.12, eye: 0.35, tilt: 0.12 * Math.sin(t * 4) } : {}), ...(life ? { R: [-1.9, 0.7, 0.8 + 0.5 * Math.sin(t * 9)], pitch: -0.2 } : {}), ...(cold > 0.4 ? { look: [Math.sin(t * 2.2) * 3, 1.5 + (t > T.buried ? 0.4 : 0), 4] } : {}), ...(t > T.boom - 0.5 ? { pitch: -0.45 * ss(t, T.boom - 0.5, T.boom - 0.1), eye: 0.2, brow: -1 } : {}) });
    } else if (t < T.crowd + 0.3) {
      const u = (t - T.boom) / 0.75, pts = [[-2.35, 1.85], [-1.2, 1.85], [1.5, 1.85], [0, 1.75], [0, 0.6], [0.95, 0.05]];
      if (u < 1) P(tolik, { space: 0, x: lerp(-0.45, -2.35, u), y: lerp(SEAT, 0, u) + 4 * 0.32 * u * (1 - u), z: lerp(-0.24, 1.85, outCubic(u * 0.8) * 1.008), ry: lerp(0, 7.1, u), spin: 1, free: 1, pitch: u < 0.25 ? 0.7 : 0, arms: [-1.6, 1.3, 0.3], talk: say('t_achoo', t), eye: u < 0.3 ? 0.1 : 1.3, happy: 0.4 });
      else {
        const q = t < T.w1 + 0.2 ? { x: -2.35, z: 1.85, ry: 0.9, done: true } : t < T.w2 + 0.25 ? path(t, T.w1 + 0.2, [[-2.35, 1.85], [1.55, 1.95]], 6.5) : path(t, T.w2 + 0.3, [[1.55, 1.95], [0, 1.75], [0, 0.6], [0.95, 0.1]], 5.6), work = [-1.45 + 0.1 * Math.sin(t * 40), 0.05, 0.2];
        const kickH = t > T.heat - 0.2 && t < T.heat + 0.15; P(tolik, { space: 0, x: q.x, y: q.z < 1.05 && t > T.w2 + 0.3 ? FL : 0, z: q.z, ry: q.done ? (t < T.w1 + 0.2 ? 1.1 : t < T.w2 + 0.3 ? 2.6 : 2.5) : q.ry, R: q.done && t < T.w2 + 0.3 ? work : [-0.3, 0.2, 0.7], happy: t > T.heat ? 1.4 : 1, look: t > T.w2 + 0.3 ? [1.5, 0.6, -0.7] : t > T.w1 + 0.4 ? [1.3, 1.4, 1] : [-1.3, 1.6, 1], ...(kickH ? { kick: t < T.heat - 0.02 ? -0.8 : 1.5, lean: t < T.heat ? 0.1 : -0.25, arms: [-0.3, 0.9, 0.6] } : {}), ...(t > T.heat + 0.3 ? { x: 1.22, z: -0.02, ry: 0.05, arms: [0.75, 0.25, 0.5], lean: 0.16, knees: 0.45, happy: 1.5, eye: 0.3, groove: 1, look: [0.3, 1.5, 5] } : {}) });
      }
    } else if (t < T.f2 - 0.05) { // греется, потом его теснят
      const sh = ss(t, T.push + 0.3, T.push + 0.45), k = clamp((t - T.crowd - 0.3) / 0.35); P(tolik, { space: 1, x: lerp(lerp(0.95, -0.45, k), -0.85, sh), y: lerp(FL, SEAT, k) + 4 * 0.45 * k * (1 - k) + 0.24 * sh, z: lerp(0.1, -0.24, k) + 0.04 * sh, roll: 0.16 * sh, sit: k > 0.5 ? 1 : 0, happy: t < T.full - 0.5 ? 1.4 : 0, brow: t < T.full - 0.5 ? 0 : -0.8, arms: t < T.come + 0.5 ? [-0.2, 1.1, 0.4] : sh > 0.3 ? [-2.5, 0.5, 0.4] : [-0.75, -0.15, 1.1], squash: -0.45 * ss(t, T.full - 0.6, T.full - 0.3) - 0.25 * sh + 0.3 * pulse(t, T.push + 0.32, 0.2), groove: t < T.come ? 0.8 : 0, eye: t > T.full - 0.4 ? 1.3 : 1, ...(t > T.come + 0.3 ? { look: t < T.push ? [Math.sin(t * 5) * 3, 1.2, 1.4] : [0.6, 1.3, 1] } : {}) }); }
    else if (t < T.up - 0.05) { // дирижирует стройкой
      const g = t < T.roof ? 0 : 1, sl = t > T.slab - 0.35 && t < T.slab + 0.25, ch = t > T.chairs - 0.35; P(tolik, { space: 0, x: -1.7, y: hop(t, T.slab + 0.05, 0.28, 0.2), z: 2.5, ry: 2.75, knees: g ? 0 : 1, arms: ch ? [-2.7 + 0.5 * Math.sin(t * 13), 0.3, 0.3] : sl ? [-1.5, 0.9, 0.2] : g ? [-2.85, 0.2, 0.1] : [-0.5, 0.25, 0.3], lean: g ? -0.12 : 0.3, look: ch ? [-0.5, 3.4, 0] : sl ? [1.5, 2.6, 0.6] : [0, 3 + 2 * lift(t, T.roof, T.roof + 0.7), 0], twist: sl ? -0.4 : 0 });
    } else if (t > T.cafe - 0.52 && t < T.power - 0.05) {
      const l = t > T.wc - 0.15, off = t > T.spark, st0 = hop(t, T.spark + 0.02, 0.34, 0.45), pt = [-0.35, 1.5, 0.1], rl = [-0.35, 0.3, 0.9];
      if (t < T.load - 0.05) { const sw = l ? T.wc : T.cafe; P(tolik, { space: 0, x: 0, z: 2.5, y: hop(t, sw - 0.08, 0.3, 0.22), ry: l ? -0.5 : 0.5, twist: l ? -0.35 : 0.35, L: l ? rl : [-0.5, 1.5 + 0.12 * Math.sin(t * 14), 0.1], R: l ? [-0.5, 1.5 + 0.12 * Math.sin(t * 14), 0.1] : rl, look: l ? [-3.1, 1.5 + (t > T.tank - 0.5 ? 1.6 : 0), 0.5] : [3.3, 1.5, 0.5], happy: 1.3, groove: 0.6 }); }
      else P(tolik, { space: 0, x: 0, z: 2.5, y: st0, ry: off ? 0.2 * Math.sin(t * 1.7) : 2.7, dark: off ? 1 : 0, happy: off ? 0 : 1, brow: -0.9, eye: off ? 1.35 : 1, ex: off ? 1.3 * Math.sign(Math.sin(t * 5)) : 0, arms: off ? (t < T.spark + 0.5 ? [-2.6, 0.7, 0.3] : [-0.75, 0.6, 1.0 + 0.2 * Math.sin(t * 5)]) : [-0.2, 0.3, 0.8 + 0.6 * ss(t, T.load + 0.5, T.spark)], shiver: off && t < T.spark + 0.45 ? 1 : 0, look: off ? undefined : [0, 3 + Math.sin(t * 6), 0] });
    } else if (t >= T.power - 0.05 && t < T.plug - 0.5) { // бежит по крыше, панели встают за ним
      const q = path(t, T.solar - 0.55, [[-2.0, 0.75], [1.5, 0.75]], 3.6), wnd = t > T.wind - 0.25; P(tolik, { space: 1, x: q.x, y: 5.03 + hop(t, T.wind + 0.1, 0.3, 0.3), z: 0.75, ry: t < T.solar - 0.55 ? 0.9 : q.done ? 1.1 : q.ry, look: wnd ? [3.6, 6.2, -0.4] : q.done ? [3, 5.8, 3] : [q.x + 1.6, 6.2, 5], arms: wnd ? UPARM : q.done ? [-0.9, 0.5, 0.7] : [0.9, 1.0, 0.3], happy: 1.3, dark: 0.5 });
    } else if (t < T.cozy + 0.15 && t >= T.plug - 0.5) { const u = t - T.plug; P(tolik, { space: 0, x: 6.3 - 0.22 * ss(u, -0.08, 0.02), y: hop(t, T.lit, 0.32, 0.38) + hop(t, T.lit + 0.4, 0.32, 0.38), z: 1.1, ry: -1.4, arms: u < -0.1 ? [-1.0, 0.1, 1.5] : t > T.lit - 0.1 ? UPARM : [-1.6, 0.05, 0.05], lean: u < -0.1 ? -0.28 : t > T.lit - 0.1 ? -0.05 : 0.38, knees: u < -0.1 ? 0.5 : 0.1, happy: 1.2, look: t > T.lit - 0.1 ? [1, 3.4, 0] : [4.95, 1, 0.7] }); }
    else if (t >= T.cozy && t < T.jack - 0.04) { const w = t > T.work - 0.04, sip = !w && Math.sin(t * 1.9) > 0.55; P(tolik, { ...seat(-0.45), y: SEAT + (w ? hop(t, T.work + 0.1, 0.28, 0.3) : 0), groove: w ? 0 : 1, happy: w ? 0 : 1.4, eye: w ? 1.4 : sip ? 0.3 : 0.9, brow: w ? -1 : 0, R: w ? [-1.5, 0.3, 1.2] : sip ? [-1.35, -0.25, 1.75] : [-0.85, -0.05, 1.2], L: w ? [-2.5, 0.4, 0.8] : [-0.3, 1.0, 0.6], pitch: sip ? -0.22 : 0, look: w ? [Math.sin(t * 6) * 2, 1.5, 3] : undefined }); }
    else if (t < T.driver - 0.42 && t >= T.jack - 0.04) {
      const a = t < T.frame - 0.35, ph = ((t - T.lift) / (T.liftEnd - T.lift)) * 4, dn = ph > 0 && ph < 4 ? (ph % 1 < 0.42 ? 1 : 0) : 0;
      if (a) P(tolik, { space: 0, x: -4.55, z: 1.55, ry: 1.35, arms: dn ? [-0.75, 0.05, 0.25] : [-2.3, 0.1, 0.25], lean: dn ? 0.5 : -0.05, knees: dn ? 0.85 : 0, squash: dn ? 0.15 : -0.1, brow: 0.7, happy: 1, look: [-3.6, 1.2, 0.9] });
      else { const q = path(t, T.wheels + 0.3, [[-3.9, 2.4], [4.4, 2.5]], 8.5); P(tolik, { space: 0, x: q.x, z: q.z, y: hop(t, T.diesel + 0.02, 0.3, 0.28), ry: t < T.wheels + 0.3 ? 1.9 : q.done ? 1.9 : q.ry, look: t > T.diesel - 0.4 ? [6.4, 1.5 + fall(t, T.diesel, 3), 0] : undefined, arms: q.done ? UPARM : t < T.wheels + 0.3 ? [-1.5, 0.35, 0.2] : [-0.3, 0.3, 0.9], happy: 1.3 }); }
    } else if (t >= T.driver - 0.42 && t < T.end - 0.05) {
      const u = (t - T.driver + 0.42) / 0.42, inn = { space: 1, x: 6.02, y: 0.36, z: 0.35, sit: 1 };
      if (u < 1) P(tolik, { space: 1, x: lerp(4.9, 6.02, u), y: lerp(-1, 0.36, u) + 4 * 1.3 * u * (1 - u), z: lerp(2.5, 0.35, u), ry: 1.6, arms: UPARM, happy: 1.4, eye: 1.3, free: 1, sit: u > 0.6 ? 1 : 0 });
      else { const go = during('t_go', t, 0.05, 0.05), yay = t > T.yay, wh = Math.sin(t * 5) * 0.18; P(tolik, { ...inn, y: 0.36 + hop(t, T.driver, 0.25, 0.2) + Math.abs(Math.sin(t * 17)) * 0.012, ry: go ? 0.95 : yay ? 0.7 : 1.25, L: [-1.3 + wh, 0.05, 0.3], R: go ? [-2.6, 0.5, 0.25] : yay ? wave(3) : [-1.3 - wh, 0.05, 0.3], talk: say('t_go', t), happy: 1.5, eye: go ? 1.25 : 1, lean: go ? 0.15 : 0.04, groove: yay ? 0.6 : 0.2, brow: go ? 0.7 : 0 }); }
    } else if (t > T.arrive - 0.05) P(tolik, { space: 1, x: 6.02, y: 0.36, z: 0.35, sit: 1, ry: 0.9, L: [-1.3, 0.05, 0.3], R: wave(), happy: 1.5 });

    // ----- ТОЛПА: забегают -----
    if (t > T.come - 0.1 && t < T.f2 - 0.05) {
      const door1 = [0, 1.9], thru = [0, 0.6], v = 6.6, sq = 0.5 * ss(t, T.full - 0.6, T.full - 0.3), sh = ss(t, T.push + 0.3, T.push + 0.45), jig = { squash: -sq * 0.7 + 0.35 * pulse(t, T.push + 0.32, 0.22) };
      const go = (a, t0, pts, fin) => { const q = path(t, t0, pts, v); if (!q.done) P(a, { space: 1, x: q.x, y: q.z < 1.05 ? FL : 0, z: q.z, ry: q.ry, shiver: 0.4, happy: 0, arms: [-0.2, 0.25, 0.9], look: [0, 1.3, 0] }); else P(a, { ...fin, ...jig }); };
      go(guy, T.come, [[-6.5, 2.4], door1, thru, [-0.95, 0.2]], { ...seat(-1.0 - 0.27 * sh), arms: REST, happy: 1 }); go(man, T.come + 0.14, [[6.5, 2.4], door1, thru, [0.15, 0.2]], { ...seat(0.13 - 0.5 * sh), arms: [-1.2, -0.1, 0.9], happy: sh ? 0 : 1, eye: 1 + 0.35 * sh });
      go(girl, T.come + 0.4, [[-7.0, 2.7], door1, thru, [1.2, 0.15]], { space: 1, x: 1.2, y: FL, z: 0.12, ry: -0.35, arms: [-1.35, -0.2, 0.5], happy: 1 }); go(kid, T.come + 0.58, [[7.6, 2.6], door1, thru, [0.72, 0.6]], { space: 1, x: 0.72, y: FL + Math.abs(Math.sin(t * 9)) * 0.12, z: 0.58, ry: -0.1, arms: [-2.6, 0.4, 0.3], happy: 1.4 });
      go(ded, T.come + 0.82, [[8.0, 2.4], door1, thru, [-1.55, 0.45]], { space: 1, x: -1.62, y: FL, z: 0.36, ry: 0.4, arms: [-0.8, 0, 1.2], happy: 1 });
      if (t > T.push - 0.55) { const q = path(t, T.push - 0.55, [[-5.4, 2.4], [0, 1.9], [0.25, 0.4]], 8.4), l = clamp((t - T.push - 0.12) / 0.24); if (!q.done || l <= 0) P(baba, { space: 1, x: q.x, y: q.z < 1.05 ? FL : 0, z: q.z, ry: q.done ? 0 : q.ry, talk: say('b_move', t), happy: 1, arms: [-1.2, 0.6, 0.5] }); else P(baba, { space: 1, x: lerp(0.25, 0.22, l), y: lerp(FL, SEAT, l) + 4 * 0.5 * l * (1 - l), z: lerp(0.4, -0.24, l), sit: l > 0.5 ? 1 : 0, talk: say('b_move', t), happy: 1.4, arms: [-0.7, 0.9, 0.7], squash: 0.3 * pulse(t, T.push + 0.34, 0.25), look: [-0.6, 1.2, 1.2] }); }
    }
    // ----- ЖИТЕЛИ после второго этажа -----
    if ((t >= T.f2 - 0.05 && t < T.end - 0.05) || t > T.arrive - 0.05) {
      const dk = t > T.spark && t < T.lit ? 1 : 0, scare = dk && t < T.spark + 0.5, party = (t > T.yay - 0.04 && t < T.end) || t > T.arrive, cozy = t > T.cozy - 0.1 && t < T.work - 0.04, late = t >= T.work - 0.04 && t < T.jack, ride = t > T.drive && t < T.yay, onLit = t > T.lit && t < T.cozy, duck = t > T.slab - 0.15 && t < T.slab + 0.3;
      const base = (a, home, i, o = {}) => {
        const h = { ...home, happy: 1.1, arms: REST, ...o };
        if (duck) { h.squash = 0.5; h.eye = 1.4; h.happy = 0; h.look = [0, 4, 0]; }
        if (dk) { h.dark = 1; h.happy = 0; h.brow = -0.8; h.eye = 1.3; h.ex = 1.2 * Math.sign(Math.sin(t * 4.3 + i * 1.9)); h.arms = scare ? [-2.5, 0.8, 0.4] : [-0.8, -0.2, 1.4]; h.shiver = scare ? 1 : 0.15; h.y += hop(t, T.spark + 0.03 + i * 0.03, 0.32, 0.3); h.look = undefined; h.talk = 0; }
        if (onLit || party) { h.arms = undefined; h.L = wave(i); h.R = wave(i + 2); h.y += Math.abs(Math.sin(t * 7.3 + i)) * 0.09; h.happy = 1.5; h.groove = 1; if (t > T.arrive) h.look = [9, 3, 10]; }
        if (cozy) { const sip = Math.sin(t * 1.7 + i * 1.3) > 0.5; h.groove = 1; h.happy = 1.4; h.eye = sip ? 0.3 : 1; h.arms = undefined; h.R = sip ? [-1.35, -0.25, 1.75] : [-0.85, -0.05, 1.2]; h.L = i % 2 ? [-0.3, 0.6, 0.5] : [-0.7, 0, 0.8]; h.pitch = sip ? -0.2 : 0; }
        if (late) { h.happy = 0; h.brow = -1; h.eye = 1.35; h.talk = Math.abs(Math.sin(t * 9 + i)) * 0.8; h.L = [-2.3 + 0.4 * Math.sin(t * 10 + i), 0.5, 0.6]; h.R = [-0.9, 0.3, 1.2]; h.yaw = 0.7 * Math.sin(t * 6 + i * 2); h.y += hop(t, T.work + 0.05 + i * 0.05, 0.28, 0.18); }
        if (t > T.jack && t < T.drive) { h.y += 0; h.groove = 0.4; h.squash = 0.5 * wob(t, T.diesel, 4, 7) + 0.4 * wob(t, T.frame + 0.35, 4, 7); if (t > T.lift && t < T.liftEnd) { h.eye = 1.3; h.L = [-0.4, 1.0, 0.5]; h.R = [-0.4, 1.0, 0.5]; } }
        if (ride) { const u = t - T.drive - 0.35; h.roll = u > 0 && u < 0.7 ? 0.42 : 0.07 * Math.sin(t * 5 + i); h.L = wave(i); h.happy = 1.5; h.y += Math.abs(Math.sin(t * 8 + i)) * 0.04; if (t > T.road) h.look = [bs.x + 2, 1.6, bs.z]; if (during('k_bye', t, 0.1, 0.1) && a === kid) { h.talk = say('k_bye', t); h.eye = 1.2; h.y += Math.abs(Math.sin(t * 11)) * 0.12; h.R = wave(5); } }
        P(a, h);
      };
      // наверх запрыгивают с лестницы
      const upJ = (x, i, z0) => { const t0 = T.chairs - 0.05 + i * 0.13, u = (t - t0) / 0.5; if (t < t0) return null; return u < 1 ? { space: 1, x: lerp(1.15, x, u), y: lerp(1.3, UP, u) + 4 * 0.95 * u * (1 - u), z: lerp(-0.5, -0.02, u), sit: u > 0.7 ? 1 : 0, arms: UPARM, happy: 1.4, free: 1 } : upS(x); };
      const want = t > T.up - 0.1 && t < T.down, gC = during('g_coffee', t, 0.05, 0.1), below = t < T.chairs;
      const g1 = below ? { space: 1, x: 1.2, y: FL, z: 0.12, ry: -0.35 } : upJ(-1.45, 0), k1 = below ? { space: 1, x: 0.72, y: FL, z: 0.55 } : upJ(-0.55, 1), m1 = below ? { ...seat(-0.35) } : upJ(0.35, 2);
      if (g1) base(girl, g1, 0, want ? { L: [-2.6, 0.25 + 0.15 * Math.sin(t * 12), 0.2], R: REST, talk: say('g_coffee', t), eye: gC ? 1.25 : 1, lean: gC ? 0.18 : 0, happy: 1.2, arms: undefined } : {}); if (k1) base(kid, k1, 1, want ? { arms: [-2.5 + 0.4 * Math.sin(t * 14), 0.4, 0.3], y: k1.y + Math.abs(Math.sin(t * 11)) * 0.1 } : {}); if (m1) base(man, m1, 2, want ? { R: [-2.4, 0.3, 0.3], L: REST, arms: undefined, look: [-1.4, 3.8, 0.6] } : {});
      if (dk && during('k_dark', t, 0.1, 0.1)) P(kid, { ...upS(-0.55), dark: 1, talk: say('k_dark', t), happy: 0, eye: 1.45, brow: -1, L: [-1.3, 0.7, 0.9], R: [-1.3, 0.7, 0.9], lean: 0.15, tilt: 0.2, look: [-0.4, 3.9, 3] });
      const wantW = t > T.down - 0.1 && t < T.wc + 0.6, fid = { arms: [-0.55, -0.4, 1.1], happy: 0, brow: -1, roll: 0.16 * Math.sin(t * 15), twist: 0.25 * Math.sin(t * 13), eye: 1.2 };
      base(baba, { ...seat(0.13), x: t < T.up ? 0.22 : 0.1 }, 3, wantW ? { ...fid } : {}); base(guy, { ...seat(-1.05) }, 4, wantW ? { ...fid, roll: -0.16 * Math.sin(t * 14) } : {});
      // дед бежит в санузел первым
      const run0 = T.wc2 + 0.15, inWC = t > run0 && t < T.load - 0.05; if (inWC) { const q = path(t, run0, [[0, 0.6], [0, 1.75], [-2.55, 1.8], [-2.72, 0.35]], 6.4); P(ded, { space: 1, x: q.x, y: q.z < 1.06 ? FL : 0, z: q.z, ry: q.done ? 0.2 : q.ry, arms: [-1.3, 0.3, 0.6], happy: q.done ? 1.5 : 0, eye: 1.25, lean: 0.1 }); }
      else base(ded, { space: 1, x: 1.0, y: FL, z: 0.35, ry: -0.3 }, 5, wantW ? { ...fid, y: FL + Math.abs(Math.sin(t * 14)) * 0.08, knees: 0.3, talk: say('d_wc', t), ...(during('d_wc', t, 0.08, 0.1) ? { eye: 1.5, lean: 0.22, arms: [-0.9, 0.7, 1.3], roll: 0 } : {}) } : { arms: [-0.35, 0.12, 0.6] });
      if (t > T.cafe2 - 0.1) base(bar, { space: 1, x: 2.93, y: FL + (t < T.cafe2 + 0.3 ? -0.9 * (1 - outBack((t - T.cafe2 + 0.1) / 0.35)) : 0), z: -0.05 }, 6, { arms: t < T.load ? (t < T.cafe2 + 0.6 ? UPARM : [-1.15 + 0.3 * Math.sin(t * 7), 0.05, 0.6]) : [-1.15 + 0.3 * Math.sin(t * 7), 0.05, 0.6], happy: 1.4, ...(cozy ? {} : {}) });
      if (cozy) P(bar, { space: 1, x: 2.93, y: FL, z: -0.05, arms: [-1.2 + 0.35 * Math.sin(t * 7), 0.05, 0.6], groove: 1, happy: 1.4 });
    }
    // водитель автобуса
    if (bs.on && (bs.idle || t >= T.road)) { const h = bs.idle; P(drv, { space: 2, x: 2.95, y: 0.62, z: h ? 0.95 : 0.9, ry: h ? 0.3 : 0, talk: say('v_hey', t), happy: 0, brow: h ? 0.8 : -1, eye: h ? 1.15 : 1.5, lean: h ? 0.32 : 0.1, L: h ? [-1.6 + 0.5 * Math.sin(t * 9), 0.7, 0.6 + 0.5 * Math.sin(t * 9 + 1)] : [-1.2, 0.6, 1.1], R: h ? [-1.5 + 0.5 * Math.sin(t * 9 + 2), 0.9, 0.5] : [-1.2, 0.6, 1.1], look: h ? [7.6 + (t > T.hey + 0.55 ? 0 : 1.2), 2.1, 9.2] : [s.x + 1, 3, s.z], twist: h ? 0.2 * Math.sin(t * 4.5) : 0 }); }
    // финал: новые люди мёрзнут
    if (t >= T.end - 0.05) {
      const see = t > T.arrive + 0.35, w = during('d_where', t, 0.1, 0.1), u = t - T.end, tap = Math.sin(t * 9), blow = Math.sin(t * 2.6) > 0, watch = u > 1.5 && u < 3.0;
      const acts = [
        { x: -1.4, z: 0.2, arms: HUG, y: 0.03 + Math.abs(tap) * 0.13, roll: 0.13 * Math.sign(tap) * Math.abs(tap), knees: 0.2, look: [Math.sin(t * 1.4) * 4, 1.4, 5] }, // пританцовывает
        { x: -0.5, z: 0.45, L: [-1.55, -0.3, 1.75], R: [-1.55, -0.3, 1.75 + 0.12 * Math.sin(t * 22)], y: 0.03, lean: blow ? 0.22 : 0.05, pitch: blow ? 0.2 : 0, talk: blow ? 0.5 : 0, knees: 0.25, look: undefined }, // дышит на руки
        { x: 0.4, z: 0.2, L: watch ? [-1.5, -0.35, 1.5] : [-0.8, -0.5, 1.8], R: watch ? [-0.4, 0.2, 0.7] : [-0.8, -0.5, 1.8], y: 0.03, pitch: watch ? 0.35 : 0, brow: watch ? 0.9 : -0.6, twist: 0.12 * Math.sin(t * 3), look: watch ? undefined : [u > 3 ? -9 : 7, 1.6, 4] }, // часы, потом высматривает
      ];
      [e1, e2, e3].forEach((a, i) => { const q = acts[i], o = { space: 0, ry: 0.15 - i * 0.12, shiver: 0.8, happy: 0, brow: -0.7, ...q };
        if (i === 2 && w) Object.assign(o, { shiver: 0.15, brow: 0.9, talk: say('d_where', t), L: [-0.9, 1.0, 1.0 + 0.4 * Math.sin(t * 8)], R: [-0.9, 1.0, 1.0 + 0.4 * Math.sin(t * 8)], lean: 0.12, pitch: 0, look: t > T.arrive + 0.05 ? [-9, 1.6, 4] : [1.5, 1.5, 6] });
        else if (t > T.arrive - 0.1 && !see) Object.assign(o, { look: [-9, 1.6, 4], eye: 1.35, pitch: 0 });
        if (see) Object.assign(o, { shiver: 0, happy: 1.6, brow: 0, eye: 1.25, ry: 0.15, roll: 0, knees: 0, lean: 0, pitch: 0, talk: 0.5 + 0.4 * Math.sin(t * 9 + i), y: 0.03 + Math.abs(Math.sin(t * 7.4 + i * 0.9)) * 0.42, L: wave(i), R: wave(i + 2), arms: undefined, look: [s.x + 8, 2.4, 6] });
        P(a, o); });
    }
    return org;
  }
  const frames = Math.round(duration * fps); cast.record(frames, fps, people);

  // ---------- кадр ----------
  const prev = new THREE.PerspectiveCamera(), burst = (I, list, t, grav, size, n0 = 0) => { let n = n0; for (const [t0, x, y, z, pw, cnt, d] of list) { const k = (t - t0) / d; if (k <= 0 || k >= 1) continue; const e = outCubic(k); for (let i = 0; i < cnt && n < I.count; i++, n++) { const a = rnd(i * 3 + t0) * 6.283, el = rnd(i * 5 + t0 + 1) * 1.3, r = e * pw * (0.45 + 0.75 * rnd(i + t0 * 7)); setI(I, n, x + Math.cos(a) * Math.cos(el) * r, y + Math.sin(el) * r * 0.9 - grav * (k * d) ** 2, z + Math.sin(a) * Math.cos(el) * r * 0.75, size * (0.5 + rnd(i + 2)) * (1 - k * k) * Math.min(1.4, 0.6 + pw * 0.25)); } } return n; };
  const fin = (I, n) => { I.count = Math.max(n, 0); I.visible = n > 0; I.instanceMatrix.needsUpdate = true; }, CAP = new Map([dust, sparks, smoke, conf, gale, ...fw].map((I) => [I, I.count]));

  function update(t, f, cam) {
    CAP.forEach((n, I) => { I.count = n; });
    const flick = t > T.load + 0.5 && t < T.spark && Math.sin(t * 47) * Math.sin(t * 23) > 0.1 ? 0.3 : 1, off = t >= T.spark && t < T.lit ? 1 : 0, re = t >= T.lit && t < T.lit + 0.35 && Math.sin(t * 70) > 0.2 ? 0.4 : 1;
    const pw = t < T.heat ? 0 : t < T.spark ? ss(t, T.heat, T.heat + 0.3) * flick : off ? 0 : ss(t, T.lit, T.lit + 0.08) * re;
    const night = t >= T.end - 0.05 ? 0 : clamp(ss(t, T.roof, T.cafe) * 0.5 + (t > T.spark ? 0.12 : 0)), dk = off * (t > T.power - 0.05 ? 0.42 : t < T.spark + 0.12 ? 0.5 : 1);
    W.hemi.intensity = lerp(1.0, 0.62, night) * (1 - 0.68 * dk); W.sun.intensity = lerp(2.3, 1.15, night) * (1 - 0.8 * dk); W.sun.color.set('#ffe0c4').lerp(new THREE.Color('#a9bcff'), night); scene.environmentIntensity = lerp(0.55, 0.38, night) * (1 - 0.6 * dk);
    W.sky.material.color.setRGB(lerp(1, 0.52, night) * (1 - 0.4 * dk), lerp(1, 0.55, night) * (1 - 0.4 * dk), lerp(1, 0.86, night) * (1 - 0.3 * dk)); scene.fog.color.set('#8f96e0').lerp(new THREE.Color('#3f4fa8'), clamp(night + dk * 0.4));
    pl[0].intensity = 5.5 * pw; pl[1].intensity = t > T.wall2 ? 5.5 * pw : 0; pl[2].intensity = t > T.cafe + 0.5 ? 8 * pw : 0; pl[3].intensity = t > T.wc + 0.5 ? 5 * pw : 0; emBase.forEach(([m, b]) => { m.emissiveIntensity = b * (off ? 0.02 : flick * re); }); heater.userData.rods.emissiveIntensity = 5 * pw;

    const s = stop(t), bs = busAt(t, s); S.position.set(s.x, s.y, s.z); S.rotation.set(s.r, 0, s.p); S.visible = t < T.end - 0.05 || t > T.arrive - 0.05; const roll = (t < T.road ? s.x : t * V) / 0.5;
    BUS.visible = bs.on; BUS.position.set(bs.x, Math.abs(Math.sin(t * 9)) * 0.025, bs.z); BUS.rotation.z = Math.sin(t * 6) * 0.004; BUS.rotation.x = bs.idle ? Math.sin(t * 9) * 0.012 : 0;

    // лавочка улетает от пинка
    const u = t - T.kick - 0.02; bench.visible = u < 0.9; if (u > 0) { bench.position.set(-0.35 + 9 * u, 0.145 + 4.6 * u - 5.2 * u * u, -0.35 + 1.5 * u); bench.rotation.set(u * 3, u * 4, -u * 9); } else { bench.position.set(-0.35, 0.145, -0.35); bench.rotation.set(0, 0, 0); }
    sofa.visible = t > T.sofa - 0.42; sofa.position.y = 0.145 + fall(t, T.sofa, 4.6, 0.42); const sq = 0.3 * wob(t, T.sofa, 3.6, 6.5) + 0.2 * wob(t, T.sit + 0.52, 3.8, 7) + 0.14 * wob(t, T.push + 0.34, 4, 7), str = t < T.sofa ? -0.16 : 0; sofa.scale.set(1 + sq * 0.45 + str * 0.4, 1 - sq - str, 1 + sq * 0.45 + str * 0.4); sofa.rotation.z = t < T.sofa ? 0.12 : 0.05 * wob(t, T.sofa, 4, 6);
    const g3 = (a, b) => outBack((t - a) / b, 1.2), gust = (T.buried - T.bury) / 3, mk1 = (0.34 * g3(T.bury, 0.35) + 0.33 * g3(T.bury + gust, 0.35) + 0.33 * g3(T.bury + 2 * gust, 0.35)), melt = ss(t, T.heat + 0.1, T.crowd + 0.5), left = t > T.boom ? 0.24 * (1 - melt) : 1; mound.visible = t > T.bury && left > 0.01; const shk = t > T.boom - 0.4 && t < T.boom ? Math.sin(t * 70) * 0.03 : 0; mound.scale.set(lerp(0.75, 1, mk1) + shk, Math.max(0.01, mk1 * 1.13 * left + shk), lerp(0.7, 1, mk1));
    const rk = clamp((t - T.roof) / 0.75), ry = lerp(2.4, 4.72, outBack(rk, 1.3)) - (t > T.f2 && t < T.roof ? 0.06 * ss(t, T.f2, T.roof) : 0); roof.position.y = ry; roof.rotation.z = 0.05 * Math.sin(rk * 9) * (1 - rk) + 0.012 * wob(t, T.roof + 0.7, 3, 5); gar.visible = t > T.heat; gar.rotation.x = 0.25 * wob(t, T.roof + 0.5, 1.6, 2) + 0.05 * Math.sin(t * 2.2);
    panes.forEach(({ o, t0, d, p, r }, i) => { const k = clamp((t - t0 + 0.12) / 0.42), e = 1 - outBack(k, 1.4), w = wob(t, t0 + 0.3, 7, 9) * 0.05; o.visible = k > 0; o.position.set(p.x + d[0] * e, p.y + d[1] * e, p.z + d[2] * e); o.rotation.set(r.x + (1 - k) ** 2 * 1.4 + w, r.y + (1 - k) ** 2 * (i % 2 ? 2 : -2), (1 - k) ** 2 * 1.2); });
    { const k = clamp((t - T.door + 0.1) / 0.4); door.visible = k > 0; door.position.y = 0.14 + 3.2 * (1 - outBack(k, 1.3)); const open = ss(t, T.come - 0.1, T.come + 0.1) * (1 - ss(t, T.push + 0.25, T.push + 0.4)); door.rotation.y = -1.9 * open + 0.25 * wob(t, T.come + 0.05, 2.2, 3) - 0.3 * wob(t, T.push + 0.4, 4, 6) - 0.5 * pulse(t, T.door + 0.45, 0.45); }
    { const k = clamp((t - T.heat + 0.75) / 0.35); heater.visible = k > 0; heater.position.y = 0.145 + 2.6 * (1 - outBack(k, 1.4)); heater.rotation.set(0, -0.25, 0.22 * wob(t, T.heat, 5, 6)); heater.scale.setScalar(1 + 0.12 * wob(t, T.heat, 5, 6)); }
    { const k = clamp((t - T.slab + 0.4) / 0.45); f2.slab.visible = k > 0; f2.slab.position.set(lerp(9, 0, outExpo(k)), 2.35 + 1.1 * (1 - k) ** 2 + 0.05 * wob(t, T.slab, 5, 8), 0); f2.slab.rotation.z = -0.3 * (1 - k) ** 2 + 0.02 * wob(t, T.slab, 5, 7); } asmF2(t, T.wall2, 0.5);
    st.st.forEach((q, i) => { const k = clamp((t - T.stairs - i * 0.045) / 0.3); q.visible = k > 0; q.scale.setScalar(Math.max(0.01, outBack(k, 2.4))); q.rotation.x = (1 - k) * -2; });
    chairs.forEach((o, i) => { const t0 = T.chairs + i * 0.13, q = 0.35 * wob(t, t0, 4, 7) + 0.22 * wob(t, t0 + 0.42, 4, 7); o.visible = t > t0 - 0.34; o.position.y = 2.515 + fall(t, t0, 3.4, 0.34); o.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); });
    asmC(t, T.cafe, 0.62); asmW(t, T.wc, 0.55); { const k = clamp((t - T.wc2) / 0.3); wcDoor.visible = k > 0; wcDoor.scale.setScalar(Math.max(0.01, outBack(k))); const shut = ss(t, T.load - 0.28, T.load - 0.12); wcDoor.position.x = lerp(0.52, -0.4, shut * 1); wcDoor.rotation.z = 0.03 * wob(t, T.load - 0.12, 6, 7); }
    tank.visible = t > T.tank - 0.42; { const q = 0.25 * wob(t, T.tank, 4, 5.5); tank.position.set(-3.12, 2.47 + fall(t, T.tank, 4.5, 0.42), 0); tank.scale.set(1 + q * 0.4, 1 - q, 1 + q * 0.4); tank.rotation.z = t < T.tank ? 0.2 : 0.05 * wob(t, T.tank, 3, 4); }
    solar.forEach((p, i) => { const t0 = T.solar - 0.35 + i * 0.36, k = clamp((t - t0) / 0.42); p.visible = k > 0; p.scale.setScalar(Math.max(0.01, Math.min(1, k * 3))); p.rotation.x = -1.9 * (1 - outBack(k, 2.2)); });
    { const k = clamp((t - T.wind + 0.15) / 0.5); turb.visible = k > 0; turb.rotation.z = -1.5 * (1 - outBack(k, 1.5)) + 0.03 * wob(t, T.wind + 0.3, 2.4, 3); turb.userData.rotor.rotation.z = -(Math.max(0, t - T.wind - 0.1) ** 1.4) * 5; }
    { const t0 = T.wind + 0.35, q = 0.2 * wob(t, T.plug, 5, 7); bat.visible = t > t0; bat.position.y = fall(t, t0 + 0.2, 2.5, 0.2); bat.scale.set(1 + q, 1 - q, 1 + q); bat.userData.bars.forEach((m, i) => { const on = t > T.plug + 0.08 + i * 0.13; m.emissiveIntensity = on ? 2.6 : 0; m.color.set(on ? '#4dff88' : '#26304a'); }); }
    jacks.forEach((j, i) => { const k = outBack((t - T.jack - 0.02 - i * 0.05) / 0.3) * (1 - ss(t, T.wheels + 0.85, T.wheels + 1.05)); j.visible = t > T.jack && k > 0.01 && t < T.go; j.scale.set(Math.max(k, 0.01), 1, Math.max(k, 0.01)); const h = Math.max(0.02, s.y - 0.18); j.userData.rod.scale.y = h; j.userData.rod.position.y = 0.1 + h / 2; j.userData.top.position.y = 0.1 + h; });
    chassis.visible = t > T.frame - 0.3; chassis.position.x = lerp(-24, 0, outBack((t - T.frame + 0.3) / 0.65, 0.5));
    wheels.forEach((w, i) => { const a = Math.floor(i / 2), t0 = T.wheels + a * WS, k = clamp((t - t0) / 0.32), side = i % 2 ? -1 : 1, e = 1 - outBack(k, 1.6); w.visible = k > 0; w.position.set([-3.1, -1.95, 6.4][a] + (a < 2 ? -6 : 6) * (1 - k) ** 2, -0.5, side * (0.98 + 1.6 * e)); w.rotation.z = (a < 2 ? 12 : -12) * (1 - k) - roll; });
    eng.visible = t > T.diesel - 0.36 && t < T.cab + 0.75; { const q = 0.28 * wob(t, T.diesel, 4, 6); eng.position.set(6.45, -0.05 + fall(t, T.diesel, 3.6, 0.36), 0); eng.scale.set(1 + q * 0.4, 1 - q, 1 + q * 0.4); if (t > T.diesel + 0.2) { eng.position.y += Math.sin(t * 90) * 0.014; eng.rotation.z = Math.sin(t * 77) * 0.012; } eng.userData.fan.rotation.x = Math.max(0, t - T.diesel) * 26; } asmCab(t, T.cab, 0.4);
    pole.visible = patch.visible = t >= T.end - 0.05; pole.rotation.z = 0.012 * Math.sin(t * 3.1);

    cast.apply(Math.min(f, frames - 1), t); cups.forEach((q) => { q.visible = t > T.cozy - 0.05 && t < T.work + 0.05; }); drill.visible = (t > T.boom + 0.8 && t < T.heat - 0.6) || (t > T.frame - 0.35 && t < T.diesel - 0.4);

    // --- частицы ---
    let n = burst(dust, DUST.map((q) => [...q.slice(0, 5), Math.round(q[5] * 1.9), q[6]]), t, 1.4, 0.082); if (t > T.drive + 0.35 && t < T.end - 0.05) for (let i = 0; i < 46 && n < 420; i++, n++) { const k = (t * 1.9 + i / 46) % 1, wx = [-3.1, -1.95, 6.4][i % 3], a = rnd(i * 3 + Math.floor(t * 1.9 + i / 46)); setI(dust, n, s.x + wx - 0.4 - k * (2.2 + a * 1.6), 0.08 + 1.1 * k * (1 - k) * (1 + a), s.z + (i % 2 ? 1.1 : -1.1) + (a - 0.5) * k * 1.6, 0.13 * (1 - k) * (0.6 + a)); } fin(dust, n);
    n = 0; const gk = t > T.end ? 0.45 * (1 - ss(t, T.arrive, T.arrive + 0.4)) : ss(t, T.bury - 0.55, T.bury - 0.2) * (1 - ss(t, T.boom - 0.1, T.boom)); if (gk > 0.02) for (; n < 150; n++) { const sp = 11 + rnd(n) * 9, x = ((rnd(n + 1) * 18 + t * sp) % 18) - 9, z = rnd(n + 7) * 2.6 - 0.7; M4.position.set(x, 0.1 + rnd(n + 3) * 3.6 + 0.25 * Math.sin(t * 5 + n), z); M4.rotation.set(0, 0, 0.12 * Math.cos(t * 5 + n)); M4.scale.set((0.09 + 0.1 * rnd(n + 5)) * gk, 0.016, 0.016); M4.updateMatrix(); gale.setMatrixAt(n, M4.matrix); } fin(gale, n);
    fin(sparks, burst(sparks, SPARK, t, 4.2, 0.032));
    n = 0; if (t > T.cab + 0.7 && t < T.end - 0.05) for (; n < 14; n++) { const k = (t * 1.5 + n / 14) % 1, mv = t > T.drive + 0.5 ? 1 : 0; setI(smoke, n, s.x + 5.38 - k * k * 4.5 * mv - k * 0.2, s.y + 2.5 + k * 1.7, s.z - 0.75 + noise(t, n) * 0.2 * k, 0.09 + 0.36 * Math.sin(Math.PI * k ** 0.7)); } if (t > T.end && t < T.where) for (; n < 12; n++) { const a = n % 3, i = Math.floor(n / 3), per = 1.3, q = t - T.end + a * 0.45 - i * 0.07, k = ((q % per) + per) % per / 0.8; setI(smoke, n, [-1.4, -0.5, 0.4][a] + 0.05 + k * 0.28, 1.13 + k * 0.1, [0.2, 0.45, 0.2][a] + 0.42 + k * 0.35, k < 1 && q > 0 ? 0.015 + 0.055 * Math.sin(Math.PI * k) : 0); } fin(smoke, n);
    n = 0; if (t > T.yay && t < T.end - 0.05) for (; n < 260; n++) { const q = t - T.yay - (n % 3) * 0.55, k = outCubic(q / 0.75); setI(conf, n, s.x + (n % 2 ? 7 : -4) + (rnd(n) - 0.5) * 11 * k, 1.0 + (3.5 + rnd(n + 5) * 6) * k - Math.max(0, q - 0.3) * (1.2 + rnd(n + 9) * 1.2), s.z + 0.5 + rnd(n + 3) * 6 * k + Math.sin(t * 3 + n) * 0.2, q > 0 ? 1 : 0, t * (3 + rnd(n) * 7), n, t * 5); } fin(conf, n);
    fw.forEach((I, q) => { const t0 = T.yay + 0.5 + q * 0.75, k = (t - t0) / 1.15; n = 0; if (k > 0 && k < 1 && t < T.end - 0.05) for (; n < 80; n++) { const a = n * 2.399, y = 1 - (2 * (n + 0.5)) / 80, r = Math.sqrt(1 - y * y), R = (n % 2 ? 4.6 : 3.2) * outCubic(k); setI(I, n, s.x + [-5, 7, 1.5, 11][q] + Math.cos(a) * r * R, 10.2 + (q % 2) * 1.2 + y * R - 1.8 * k * k, -6 + Math.sin(a) * r * R * 0.6, 0.13 * (1 - k * k) * (0.6 + 0.6 * rnd(n))); } fin(I, n); });

    // --- камера: сейчас и полкадра назад (для смаза) ---
    const o3 = [s.x, 0, s.z], ps = stop(t - 1 / fps), same = Math.abs(ps.x - s.x) < 1.5; camera(t - 1 / fps, prev, same ? [ps.x, 0, ps.z] : o3, t); prev.aspect = cam.aspect; prev.near = cam.near; prev.far = cam.far; prev.updateProjectionMatrix(); const l = camera(t, cam, o3, t);
    W.updateSnow(t, l[0], l[2], t > T.bury - 0.6 && t < T.boom ? 7 : t > T.road && t < T.end ? -9 : t > T.end ? 3 : 0.6);
    const big = t > T.jack - 0.04 && t < T.end - 0.05; W.aimSun(big || t > T.arrive ? s.x + 1.5 : t > T.cafe - 0.6 && t < T.jack ? 0.8 : 0, 1.5, t > T.arrive ? 1.5 : s.z, big || t > T.arrive ? 11 : t > T.f2 && t < T.jack ? 8 : 5.5);
    return { prev, own: S.visible ? { x: s.x, y: s.y, z: s.z, vx: same ? s.x - ps.x : 0 } : null };
  }

  // ---------- плашки ----------
  function overlay(g, t, toScreen) {
    const card = (x, y, w, h, k, draw, bg = 'rgba(13,20,48,.92)', br = '#ffbf1f') => { if (k < 0.01) return; g.save(); g.translate(x, y); g.rotate((1 - k) * -0.25); g.scale(k, k); g.shadowColor = 'rgba(0,0,20,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 8; g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 30); g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.strokeStyle = br; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(); g.restore(); };
    const win = (a, b) => outBack((t - a) / 0.32) * (t > a ? 1 : 0) * (1 - ss(t, b - 0.12, b)), F = (s, w = 800) => { g.font = `${w} ${s}px Montserrat`; };
    const cold = win(T.bury - 0.05, T.boom - 0.05), warm = win(T.heat - 0.05, T.come + 0.35);
    [[cold, lerp(-15, -27, ss(t, T.bury, T.buried + 0.4))], [warm, lerp(-20, 24, ss(t, T.heat + 0.1, T.crowd + 0.7))]].forEach(([k, v]) => card(820, 150, 330, 130, k, () => { const h = clamp((v + 27) / 51); g.fillStyle = '#26335f'; g.beginPath(); g.roundRect(-135, -42, 26, 84, 13); g.fill(); g.fillStyle = v < 0 ? '#5ad1ff' : '#ff6a3d'; const q = 14 + 66 * h; g.beginPath(); g.roundRect(-135, 42 - q, 26, q, 13); g.fill(); g.beginPath(); g.arc(-122, 36, 20, 0, 7); g.fill(); F(62); g.fillStyle = '#fff'; g.fillText(`${Math.round(v) < 0 ? '−' : Math.round(v) > 0 ? '+' : ''}${Math.abs(Math.round(v))}°`, 30, 4); }));
    const bub = (p, k, draw) => { if (k < 0.01) return; const [x, y] = toScreen(p); g.save(); g.translate(clamp(x, 130, 950), Math.max(190, y)); g.rotate(0.05 * Math.sin(t * 7 + p[0])); g.scale(k, k); g.shadowColor = 'rgba(0,0,20,.4)'; g.shadowBlur = 20; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-88, -170, 176, 130, 38); g.moveTo(-22, -44); g.lineTo(0, -8); g.lineTo(24, -44); g.fill(); g.shadowColor = 'transparent'; g.translate(0, -105); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(); g.restore(); };
    const cupI = () => { g.fillStyle = '#7a3f1c'; g.beginPath(); g.roundRect(-36, -18, 58, 52, [4, 4, 20, 20]); g.fill(); g.lineWidth = 9; g.strokeStyle = '#7a3f1c'; g.beginPath(); g.arc(24, 4, 14, -1.4, 1.4); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#c9a58a'; [-22, -4, 12].forEach((x, i) => { g.beginPath(); g.moveTo(x, -26); g.quadraticCurveTo(x + 7 * Math.sin(t * 6 + i), -36, x, -46); g.stroke(); }); };
    const a = c('up', 'просят') - 0.3; bub([-1.45, 4.35, 0], win(a, T.coffee - 0.06), cupI); bub([0.35, 4.4, 0], win(a + 0.12, T.coffee - 0.06), cupI); bub([-0.55, 4.05, 0], win(a + 0.24, T.coffee - 0.06), cupI);
    const b = c('down', 'снизу') + 0.05, wcI = () => { F(58, 900); g.fillStyle = '#14224d'; g.fillText('WC', 0, 4); }; bub([-1.05, 1.9, 0], win(b, T.wcCry - 0.04), wcI); bub([0.1, 1.9, 0], win(b + 0.12, T.wcCry - 0.04), wcI); bub([1.0, 2.05, 0.35], win(b + 0.24, T.wcCry - 0.04), wcI);
    card(540, 135, 640, 150, win(T.load + 0.05, T.spark + 1.6), () => { const v = clamp((t - T.load) / (T.spark - T.load)), dead = t > T.spark, sh = v > 0.6 && !dead ? Math.sin(t * 60) * 4 * v : 0; g.translate(sh, 0); F(34); g.fillStyle = dead ? '#ff6a5a' : '#cfe0ff'; g.fillText(dead ? 'ПИТАНИЕ ОТКЛЮЧЕНО' : 'НАГРУЗКА НА СЕТЬ', 0, -34); g.fillStyle = '#26335f'; g.beginPath(); g.roundRect(-270, 5, 540, 38, 19); g.fill(); if (!dead) { g.fillStyle = v < 0.5 ? '#4dff88' : v < 0.8 ? '#ffd34a' : '#ff4a3a'; g.beginPath(); g.roundRect(-270, 5, Math.max(38, 540 * v), 38, 19); g.fill(); } }, undefined, t > T.spark ? '#ff4a3a' : '#ffbf1f');
    card(540, 140, 470, 150, win(T.work + 0.05, T.jack - 0.05), () => { F(32, 700); g.fillStyle = '#cfe0ff'; g.fillText('НАЧАЛО РАБОТЫ 09:00', 0, -38); F(74, 900); g.fillStyle = Math.sin(t * 14) > 0 ? '#ff5a4a' : '#ffb0a8'; g.fillText('08:52', 0, 26); }, undefined, '#ff4a3a');
    const n = clamp(Math.floor((t - T.wheels - 0.2) / WS) * 2 + 2, 0, 6); card(860, 140, 270, 130, win(T.wheels + 0.1, T.diesel - 0.36), () => { F(66, 900); g.fillStyle = '#fff'; g.fillText(`${n}/6`, 0, 4); });
    card(850, 150, 340, 150, win(T.road + 0.1, T.bye - 0.07), () => { F(76, 900); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(Math.round(lerp(40, 94, ss(t, T.road, T.over + 0.8))), 18, 4); F(34, 700); g.textAlign = 'left'; g.fillStyle = '#ffbf1f'; g.fillText('км/ч', 34, 16); });
  }

  const sfx = [
    ['whoosh', T.kick - 0.15], ['clank', T.kick], ['whoosh', T.sofa - 0.4], ['thud', T.sofa], ['boing', T.sofa + 0.02], ['whoosh', T.sit + 0.05], ['boing', T.sit + 0.52], ['boing', T.sit + 0.82], ['wind', T.bury - 0.4, T.boom - T.bury + 0.3], ['thud', T.boom], ['splash', T.boom], ['whoosh', T.boom + 0.05],
    ...panes.flatMap(({ t0 }) => [['whoosh', t0 - 0.12], ['glass', t0 + 0.18]]), ['clank', T.door + 0.15], ['thud', T.heat - 0.45], ['clank', T.heat], ['on', T.heat + 0.05], ['steps', T.w1 + 0.2, 0.6], ['steps', T.come, 2.0], ['squeak', T.full - 0.5], ['steps', T.push - 0.5, 0.6], ['boing', T.push + 0.34], ['squeak', T.push + 0.4],
    ['whoosh', T.roof], ['whoosh', T.slab - 0.4], ['thud', T.slab], ['build', T.wall2, 0.5], ['ladder', T.stairs], ...chairs.flatMap((_, i) => [['thud', T.chairs + i * 0.13], ['boing', T.chairs + 0.45 + i * 0.13]]), ...[0, 0.12, 0.24].map((q) => ['pop', c('up', 'просят') - 0.3 + q]), ...[0, 0.12, 0.24].map((q) => ['pop', c('down', 'снизу') + 0.05 + q]),
    ['build', T.cafe, 0.85], ['ding', T.cafe2 + 0.15], ['build', T.wc, 0.8], ['steps', T.wc2 + 0.15, 0.9], ['whoosh', T.tank - 0.42], ['thud', T.tank], ['splash', T.tank + 0.05], ['clank', T.load - 0.12],
    ['zap', T.load + 0.6, 0.25], ['zap', T.spark - 0.02, 0.7], ['down', T.spark + 0.05], ['steps', T.solar - 0.55, 1.0], ...[0, 1, 2].map((i) => ['clank', T.solar - 0.2 + i * 0.36]), ['whoosh', T.wind - 0.1], ['thud', T.wind + 0.55], ['zap', T.plug, 0.2], ['clank', T.plug], ...[0, 1, 2, 3].map((i) => ['blip', T.plug + 0.08 + i * 0.13]), ['on', T.lit], ['yay', T.lit + 0.1],
    ['bus', T.bus - 0.1, T.hey - T.bus + 0.2], ['horn', T.hey - 0.25], ['tick', T.work + 0.05, 1.4], ...[0, 1, 2, 3].map((i) => ['jack', T.lift + (i * (T.liftEnd - T.lift)) / 4, 0.3]), ['whoosh', T.frame - 0.3], ['clank', T.frame + 0.3], ['thud', T.frame + 0.35], ...[0, 1, 2].flatMap((i) => [['drill', T.wheels + 0.18 + i * WS, 0.12], ['clank', T.wheels + 0.3 + i * WS]]), ['whoosh', T.diesel - 0.36], ['thud', T.diesel], ['build', T.cab, 0.65], ['thud', T.cab + 0.7], ['engine', T.diesel + 0.1, T.end - 0.1 - T.diesel - 0.1], ['boing', T.driver], ['horn', T.go + 0.42], ['skid', T.drive + 0.3, 0.7], ['whoosh', T.over], ['whoosh', T.over + 0.5], ['fanfare', T.yay], ...fw.map((_, i) => ['firework', T.yay + 0.5 + i * 0.75]),
    ['wind', T.end - 0.1, T.arrive - T.end + 0.2], ['bus', T.arrive - 0.1, 1.2], ['skid', T.arrive + 0.5, 0.6], ['horn', T.arrive + 1.0], ['yay', T.arrive + 1.15],
  ];
  return { update, overlay, sfx, T };
}
