// Выпуск 1: «Остановка, которой не нужен автобус». Всё состояние чистая функция времени t.
import { THREE, mat, glow, box, sph, grp, at, sign, show, clamp, lerp, ss, pop, inOut, outCubic, dropY, pulse, rnd, PAL } from '/src/kit.js';
import { makeWorld } from '/src/world.js';
import { makeChar, pose } from '/src/characters.js';
import * as X from './parts.js';

export function build({ scene, renderer, cue, end }) {
  const W = makeWorld(scene, renderer), S = new THREE.Group(); scene.add(S);
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { S.add(at(o, x, y, z, ry)); return o; };
  const c = cue;
  // ключевые моменты
  const T = {
    sofa: c('sofa', 'диван'), sit: c('sofa', 'ждать'), bury: c('snow', 'диван'), buried: c('snow', 'Вместе'),
    out: c('walls', 'Поэтому'), w1: c('walls', 'стеклянные'), w2: c('walls', 'стены'), door: c('walls', 'дверь'), heat: c('walls', 'обогреватель'),
    crowd: c('crowd', 'Теперь'), come: c('crowd', 'Только') - 0.5, full: c('crowd', 'негде'),
    roof: c('floor2', 'поднимает'), slab: c('floor2', 'второй'), fl2: c('floor2', 'этаж'), stairs: c('floor2', 'лестницей'), chairs: c('floor2', 'креслами'),
    up: c('wants', 'Но'), down: c('wants', 'а'), cafe: c('modules', 'появляется'), cafeSign: c('modules', 'кофейня'), wc: c('modules', 'слева'), tank: c('modules', 'баком'),
    load: c('dark', 'От'), spark: c('dark', 'пробки'), solar: c('power', 'солнечные'), wind: c('power', 'ветряк'), plug: c('power', 'подключает'), bat: c('power', 'аккумуляторы'),
    cozy: c('bus', 'Теперь'), bus: c('bus', 'он'), busEnd: end('bus'),
    work: c('wheels', 'Но'), jack: c('wheels', 'Поэтому'), lift: c('wheels', 'поднимает'), frame: c('wheels', 'раму'), wheels: c('wheels', 'шесть'), diesel: c('wheels', 'дизель'), cab: c('wheels', 'кабину'), driver: c('wheels', 'водителя'),
    drive: c('drive', 'Остановка'), go: c('drive', 'трогается') - 0.25, road: c('drive', 'через'), over: c('drive', 'обгоняет'), yay: c('congrats', 'Поздравляем'), end: c('end', 'Только'), arrive: c('end', 'приедет'),
  };
  const lit = T.bat + 0.25;

  // ---------- реквизит ----------
  const body = add(new THREE.Group()); body.add(X.base());
  const bench = add(X.bench(), -0.35, 0.145, -0.35), sofa = add(X.sofa(), -0.45, 0.145, -0.42), mound = add(X.mound(), -0.45, 0.13, -0.28);
  const roof = add(X.roof()), gar = X.garland(4.5, 18); gar.position.set(0, 0, 1.33); roof.add(gar);
  const wl = X.walls(); Object.values(wl).forEach((o) => S.add(o)); const door = add(X.door(), -0.53, 0.14, 0.99);
  const heater = add(X.heater(), 1.5, 0.145, -0.72, -0.25);
  const f2 = X.floor2(); add(f2.slab, 0, 2.35, 0); add(f2.walls, 0, 2.35, 0); const st = X.stairs(); add(st.g);
  const chairs = [['#ff8a3d', '#d96a1f', -1.45], ['#12a594', '#0b7f72', -0.55], ['#ff5a7a', '#d63a5c', 0.35]].map(([a, b, x]) => add(X.armchair(a, b), x, 2.515, -0.1));
  const cafe = add(X.cafe()), wc = add(X.wc()), tank = add(X.tank());
  const solar = [-1.45, 0, 1.45].map((x) => { const p = X.solar(); p.position.set(x, 0.24, -0.35); roof.add(p); return p; });
  const turb = add(X.turbine(), 3.5, 2.55, -0.6), bat = add(X.battery(), 4.95, 0, 0);
  const chassis = add(X.chassis(), 0, -0.3, 0), eng = add(X.engine(), 6.45, -0.05, 0), cab = add(X.cab(), 6.4, -0.05, 0);
  const wheels = []; [-3.1, -1.95, 6.4].forEach((x) => [0.98, -0.98].forEach((z) => wheels.push(add(X.wheel(0.5), x, -0.5, z))));
  const jacks = [[-3.7, 1.0], [4.6, 1.0], [-3.7, -1.0], [4.6, -1.0]].map(([x, z]) => { const j = X.jack(); j.position.set(x, 0, z); scene.add(j); return j; });
  const bus = X.cityBus(); scene.add(bus);
  const pole = X.endPole(); pole.position.set(1.3, 0, -0.55); scene.add(pole);
  const patch = box(4.4, 0.03, 2.2, '#a4b0da', 0, 0, 0, 0.01); scene.add(patch);

  // ---------- люди ----------
  const mk = (o) => { const p = makeChar(o); S.add(p.g); return p; };
  const tolik = mk({ stache: true, scarf: '#ff7a2f' });
  const baba = mk({ hat: 'shawl', hatC: '#d92f7c', coat: '#7d55c7', coatD: '#5b3a9c', skirt: '#4a3a7a', hair: '#cfcfd6', glasses: '#c9a23a', scale: 0.93 });
  const man = mk({ hat: 'ushanka', hatC: '#6b4a34', hatD: '#8d6547', coat: '#3f5f9e', coatD: '#2b4374', tie: '#e23b3b', hair: '#3a2a20' });
  const girl = mk({ hat: 'beret', hatC: '#ff4f6d', hatD: '#c42f4b', coat: '#ffc93d', coatD: '#d99c12', hair: '#4a2a18', scarf: '#ffffff', glasses: '#22222a', pants: '#3a3f6b', scale: 0.96 });
  const kid = mk({ hat: 'ears', hatC: '#38b6ff', hatD: '#ffffff', coat: '#ff7a2f', coatD: '#c9531a', glove: '#38b6ff', scale: 0.74 });
  const bar = mk({ hat: 'cap', hatC: '#7a3f1c', hatD: '#5a2c12', coat: '#f7efe2', coatD: '#d9c9ae', apron: '#7a3f1c', hair: '#1d1512', skin: '#d99a6c' });
  const exA = mk({ hat: 'beanie', hatC: '#2f7fd1', hatD: '#1d5da3', coat: '#c0392b', coatD: '#8f241a', hair: '#2a1a12', scarf: '#f4f4f4' });
  const exB = mk({ hat: 'ushanka', hatC: '#565c6b', hatD: '#7d8496', coat: '#17897c', coatD: '#0f6359', hair: '#8a8a92', stache: true });
  const exC = mk({ hat: 'beret', hatC: '#7dd36f', hatD: '#4f9e44', coat: '#e85fa0', coatD: '#b83d78', hair: '#c9822f', scarf: '#ffe08a' });
  const crew = [tolik, baba, man, girl, kid, bar, exA, exB, exC];
  const cups = [tolik, baba, man, girl, kid, exA, exB].map((p) => { const u = X.cup(); u.rotation.x = Math.PI / 2 - 0.2; u.position.set(0, -0.02, 0.08); u.scale.setScalar(1.25); p.armR.grip.add(u); return u; });
  const drill = X.drill(); drill.rotation.x = Math.PI / 2; drill.position.set(0, 0.0, 0.03); drill.scale.setScalar(1.25); tolik.armR.grip.add(drill);

  // ---------- свет и частицы ----------
  const pl = [[0.2, 2.0, 0.95], [-0.2, 4.3, 0.95], [3.3, 1.95, 0.45], [-3.0, 1.95, 0.4]].map(([x, y, z]) => { const l = new THREE.PointLight('#ffb765', 0, 8, 1.7); l.position.set(x, y, z); S.add(l); return l; });
  pl[3].color.set('#d8f4ff');
  const emis = new Set(); S.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && m.emissiveIntensity > 0 && m.emissive.getHex() && m !== heater.userData.rods) emis.add(m); }); crew.forEach((p) => emis.delete(p.eyeM));
  const emBase = [...emis].map((m) => [m, m.emissiveIntensity]);
  const puffEv = [[T.sofa + 0.3, -0.45, 0.2, 0.2], [T.out + 0.1, -0.45, 1.0, 0], [T.slab + 0.3, 0, 2.4, 1], [T.cafe + 0.45, 3.3, 0.1, 1.1], [T.wc + 0.6, -3.1, 0.1, 1.1], [T.tank + 0.35, -3.1, 2.6, 0.6], [T.jack + 0.2, 0, 0.1, 1.4], [T.wheels, -3.1, 0.2, 1.3], [T.wheels + 0.2, 6.4, 0.2, 1.3], [T.cab + 0.35, 6.4, 1, 1.2], [c('sofa', 'поставить') + 0.05, -0.35, 0.7, 0]];
  const pmat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.9 });
  const puffs = puffEv.map(() => { const g = grp(); for (let i = 0; i < 12; i++) { const s = sph(0.16, pmat); s.castShadow = false; g.add(s); } scene.add(g); return g; });
  const smoke = grp(); for (let i = 0; i < 9; i++) { const s = sph(0.2, new THREE.MeshStandardMaterial({ color: '#cfd6ea', roughness: 1, transparent: true, opacity: 0.6, depthWrite: false })); s.castShadow = false; smoke.add(s); } scene.add(smoke);
  const sparks = grp(); for (let i = 0; i < 26; i++) { const s = sph(0.035, glow('#ffe27a', 7)); s.castShadow = false; sparks.add(s); } scene.add(sparks);
  const conf = grp(); for (let i = 0; i < 200; i++) { const s = box(0.2, 0.01, 0.13, mat(['#ff4f6d', '#ffd34a', '#38b6ff', '#5fe08a', '#ffffff', '#b06bff'][i % 6], { emissive: ['#ff4f6d', '#ffd34a', '#38b6ff', '#5fe08a', '#ffffff', '#b06bff'][i % 6], emissiveIntensity: 0.8 }), 0, 0, 0, 0); s.castShadow = false; conf.add(s); } scene.add(conf);

  // ---------- камера: [начало, позиция, цель, fov, позиция2, цель2, длительность движения] ----------
  const cutUp = c('floor2', 'Толик') - 0.1, HW = T.road - 0.05;
  const shots = [
    [0, [2.3, 1.75, 6.6], [-0.1, 1.15, 0], 34, [1.0, 1.55, 5.4], [-0.25, 1.05, 0], T.sit - 0.1],
    [T.sit + 0.05, [0.9, 1.35, 4.0], [-0.4, 1.0, -0.2], 33, [0.1, 1.3, 3.5], [-0.42, 1.05, -0.2], T.bury - T.sit],
    [T.bury - 0.15, [-1.7, 1.5, 4.4], [-0.45, 0.95, -0.2], 33, [-0.9, 1.4, 3.6], [-0.45, 1.05, -0.2], T.out - T.bury],
    [T.out, [-2.6, 2.1, 8.0], [-0.95, 1.25, 0.3], 35, [-1.5, 1.9, 7.8], [-1.05, 1.25, 0.2], T.heat - T.out + 0.2],
    [T.crowd - 0.05, [2.2, 1.9, 7.2], [0, 1.15, 0], 36, [0.4, 1.7, 6.2], [0, 1.15, 0], T.full - T.crowd - 0.1],
    [T.full - 0.12, [0.2, 1.45, 4.3], [-0.2, 1.0, 0], 38, [0.0, 1.4, 3.9], [-0.15, 1.0, 0], 0.9],
    [cutUp, [3.9, 2.4, 9.2], [0, 1.9, 0], 36, [1.4, 3.3, 9.8], [0, 2.45, 0], T.chairs - cutUp],
    [T.up - 0.1, [0.6, 3.75, 5.2], [-0.5, 3.25, 0], 36, [0.1, 3.6, 4.8], [-0.5, 3.2, 0], T.down - T.up],
    [T.down - 0.03, [0.1, 3.4, 4.8], [-0.4, 3.0, 0], 36, [0.6, 1.5, 4.9], [-0.1, 1.05, 0], 0.55],
    [T.cafe - 0.75, [1.2, 2.4, 10.4], [0.9, 1.9, 0], 36, [2.4, 2.1, 8.6], [2.3, 1.55, 0], T.wc - T.cafe + 0.5],
    [T.wc - 0.12, [0.4, 2.3, 9.4], [-0.6, 1.7, 0], 36, [-1.9, 2.3, 8.4], [-2.1, 1.65, 0], T.load - T.wc - 0.2],
    [T.load - 0.08, [0.9, 2.9, 12.4], [0.1, 2.4, 0], 36, [0.3, 2.6, 10.6], [0.1, 2.2, 0], 3.4],
    [T.solar - 1.05, [4.4, 7.6, 7.2], [0.2, 4.9, -0.2], 36, [1.4, 6.9, 9.6], [1.9, 5.2, -0.3], T.plug - T.solar + 0.9],
    [T.plug - 0.05, [8.6, 1.9, 5.4], [5.1, 1.0, 0.5], 36, [7.9, 1.8, 5.0], [5.1, 1.05, 0.5], T.bat - T.plug + 0.1],
    [T.bat + 0.13, [2.0, 3.2, 12.8], [0.4, 2.6, 0], 36, [1.2, 3.0, 12.2], [0.4, 2.6, 0], 0.9],
    [T.cozy + 0.1, [1.9, 1.7, 6.2], [0.6, 1.4, 0], 38, [-0.5, 2.6, 7.4], [-0.3, 2.3, 0], T.bus - T.cozy - 0.3],
    [T.bus - 0.2, [0.3, 2.7, 12.2], [0.2, 2.35, 0], 37, [0.1, 2.6, 11.7], [0.1, 2.3, 0], T.busEnd - T.bus + 0.4],
    [T.work - 0.12, [0.7, 1.7, 5.6], [-0.2, 1.35, 0], 36, [0.3, 1.6, 5.1], [-0.2, 1.3, 0], T.jack - T.work],
    [T.jack - 0.05, [-6.6, 1.4, 14.6], [0.0, 2.0, 0], 39, [-3.4, 2.1, 15.6], [0.7, 2.3, 0], T.wheels - T.jack],
    [T.wheels - 0.12, [0.8, 1.6, 17.4], [1.5, 1.75, 0], 41, [2.0, 1.6, 16.4], [1.6, 1.7, 0], T.diesel - T.wheels],
    [T.diesel - 0.25, [9.8, 1.9, 7.0], [6.1, 1.2, 0], 37, [9.4, 2.2, 7.4], [6.0, 1.75, 0], T.drive - T.diesel],
  ];

  function camAt(t, cam) {
    let p, l, f;
    const lp = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
    if (t >= T.drive - 0.1 && t < HW) { const k = ss(t, T.drive - 0.1, HW); p = lp([11.5, 1.5, 11.5], [12.8, 1.9, 11.5], k); l = lp([2.6, 2.2, 0], [3.4, 2.4, 0], k); f = 38; }
    else if (t >= HW && t < T.yay - 0.1) { const k = (t - HW) / (T.yay - HW), x = S.position.x; p = lp([x + 13.5, 7.4, 21], [x + 12.0, 6.4, 20.5], k); l = lp([x + 4.2, 2.1, 4.4], [x + 1.4, 2.1, 4.4], k); f = 36; }
    else if (t >= T.yay - 0.1 && t < T.end - 0.1) { const k = inOut((t - T.yay + 0.1) / (T.end - T.yay)), x = S.position.x; p = lp([x + 14, 2.2, 14], [x + 4.6, 5.2, 27.5], k); l = lp([x + 4.4, 2.3, 5.2], [x + 1.6, 2.9, 5.2], k); f = lerp(34, 33, k); }
    else if (t >= T.arrive - 0.12) { const k = outCubic((t - T.arrive + 0.12) / 2); p = lp([5.2, 2.2, 14.6], [4.4, 2.5, 13.8], k); l = lp([-1.6, 1.8, 1.5], [-1.9, 1.9, 1.5], k); f = 37; }
    else if (t >= T.end - 0.1) { const k = inOut((t - T.end + 0.1) / 2.6); p = lp([-1.8, 1.4, 6.6], [0.9, 1.6, 6.0], k); l = lp([-0.1, 1.45, 0], [-0.15, 1.4, 0], k); f = 34; }
    else { let s = shots[0]; for (const q of shots) if (t >= q[0]) s = q; const k = inOut((t - s[0]) / Math.max(0.3, s[6])) * 0.9 + 0.1 * clamp((t - s[0]) / 4); p = lp(s[1], s[4], k); l = lp(s[2], s[5], k); f = s[3]; }
    const sh = (pulse(t, T.sofa + 0.2, 0.35) + pulse(t, T.cafe + 0.45, 0.3) + pulse(t, T.wc + 0.6, 0.3) + pulse(t, T.cab + 0.3, 0.35) + pulse(t, T.spark, 0.5)) * 0.05 + (t > T.go && t < T.end - 0.1 ? 0.012 : 0);
    cam.position.set(p[0] + Math.sin(t * 0.9) * 0.04 + Math.sin(t * 61) * sh, p[1] + Math.sin(t * 1.3) * 0.03 + Math.cos(t * 53) * sh, p[2]); cam.fov = f; cam.lookAt(l[0], l[1], l[2]); cam.updateProjectionMatrix();
    return l;
  }

  // ходьба по точкам: [[x,z],...], скорость, старт -> {x,z,ry,moving}
  function path(t, t0, pts, v) {
    let d = Math.max(0, (t - t0) * v);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (d <= L) { const k = L ? d / L : 1; return { x: lerp(ax, bx, k), z: lerp(az, bz, k), ry: Math.atan2(bx - ax, bz - az), walk: t > t0 ? 1 : 0 }; } d -= L; }
    const [x, z] = pts[pts.length - 1]; return { x, z, done: true, walk: 0, ry: 0 };
  }
  const HUG = { armL: [-0.75, -0.55, 1.75], armR: [-0.75, -0.55, 1.75] }, CUP = { armR: [-0.75, 0.05, 1.35 ] }, FL = 0.145, SEAT = 0.5, UP = 2.87;

  function update(t, cam) {
    // --- питание, ночь ---
    const flick = t > T.load + 0.5 && t < T.spark ? (Math.sin(t * 47) * Math.sin(t * 23) > 0.1 ? 0.35 : 1) : 1;
    const pw = t < T.heat ? 0 : t < T.spark + 0.1 ? ss(t, T.heat, T.heat + 0.4) * flick : t < lit ? 0 : ss(t, lit, lit + 0.12);
    const off = t >= T.spark + 0.1 && t < lit ? 1 : 0;
    const night = t >= T.end - 0.1 ? 0 : clamp(ss(t, T.roof, T.cafe) * 0.5 + (t > T.spark + 0.1 ? 0.12 : 0));
    const dk = off ? ss(t, T.spark + 0.1, T.spark + 0.25) * (t > T.solar - 1.05 ? 0.45 : 1) : 0;
    W.hemi.intensity = lerp(1.0, 0.62, night) * (1 - 0.68 * dk); W.sun.intensity = lerp(2.3, 1.15, night) * (1 - 0.8 * dk); W.sun.color.set('#ffe0c4').lerp(new THREE.Color('#a9bcff'), night); scene.environmentIntensity = lerp(0.55, 0.38, night) * (1 - 0.6 * dk);
    W.sky.material.color.setRGB(lerp(1, 0.52, night) * (1 - 0.4 * dk), lerp(1, 0.55, night) * (1 - 0.4 * dk), lerp(1, 0.86, night) * (1 - 0.3 * dk)); scene.fog.color.set('#8f96e0').lerp(new THREE.Color('#3f4fa8'), clamp(night + dk * 0.4));
    const hasF2 = t > T.fl2, hasC = t > T.cafe + 0.3, hasW = t > T.wc + 0.4;
    pl[0].intensity = 5.5 * pw; pl[1].intensity = hasF2 ? 5.5 * pw : 0; pl[2].intensity = hasC ? 8 * pw : 0; pl[3].intensity = hasW ? 5 * pw : 0;
    emBase.forEach(([m, b]) => { m.emissiveIntensity = b * (off ? 0.02 : flick); });
    heater.userData.rods.emissiveIntensity = 5 * pw;

    // --- положение остановки ---
    const lift = inOut((t - T.lift) / (c('wheels', 'домкратами') - T.lift + 0.35)); let sx = 0, sy = lift, sz = 0; const V = 13;
    if (t >= T.go) { sy = 1 + Math.sin(t * 31) * 0.012; sx = 1.7 * (t - T.go) ** 2 * 2; }
    if (t >= HW) { sx = -62 + (t - HW) * V; sz = 3.3; }
    if (t >= T.yay - 0.1) { sx = -24 + (t - T.yay) * V; sz = 5.2; }
    if (t >= T.end - 0.1) { sx = lerp(-30, -9.8, outCubic((t - T.arrive + 0.12) / 1.5)); sz = 3.6; }
    S.position.set(sx, sy, sz); S.visible = t < T.end - 0.1 || t > T.arrive - 0.12; S.rotation.z = t > T.go && t < T.go + 0.6 ? pulse(t, T.go, 0.6) * 0.02 : 0;
    const dist = t < HW ? sx : (t - HW) * V;

    // --- стройка ---
    const tb = c('sofa', 'поставить') + 0.05; show(bench, 1 - ss(t, tb, tb + 0.18)); bench.rotation.y = ss(t, tb, tb + 0.2) * 2;
    sofa.visible = t > T.sofa - 0.05; sofa.position.y = 0.145 + dropY(t, T.sofa - 0.05, 3.2, 0.6); sofa.scale.y = 1 - 0.18 * pulse(t, T.sofa + 0.17, 0.25);
    const mk1 = ss(t, T.bury - 0.1, T.buried + 0.15), melt = ss(t, T.heat + 0.1, T.crowd + 0.75); mound.visible = mk1 > 0.01 && melt < 0.99; mound.scale.set(lerp(0.75, 1, mk1) * (1 - 0.3 * melt), Math.max(0.01, mk1 * 1.13 * (1 - melt) * (t > T.out ? 0.62 : 1)), lerp(0.7, 1, mk1) * (1 - 0.3 * melt));
    const ry = lerp(2.4, 4.72, inOut((t - T.roof) / 0.85)); roof.position.y = ry + 0.12 * pulse(t, T.roof + 0.8, 0.25);
    gar.visible = t > T.heat;
    const up1 = (o, t0) => { const k = pop(t, t0, 0.45); o.visible = k > 0.01; o.scale.set(1, Math.max(0.01, k), 1); };
    up1(wl.left, T.w1); up1(wl.right, T.w1 + 0.12); up1(wl.f1, T.w2); up1(wl.f2, T.w2 + 0.12); up1(door, T.door);
    door.rotation.y = -1.75 * (ss(t, T.come, T.come + 0.3) * (1 - ss(t, T.full - 0.5, T.full - 0.2))) + 0.5 * pulse(t, T.door + 0.4, 0.35) * -1;
    show(heater, pop(t, T.heat - 0.05)); 
    f2.slab.visible = t > T.slab - 0.1; f2.slab.position.x = lerp(10, 0, outCubic((t - T.slab + 0.1) / 0.4)); up1(f2.walls, T.fl2);
    st.st.forEach((s, i) => { const k = pop(t, T.stairs + i * 0.045, 0.3); s.visible = k > 0.01; s.scale.setScalar(Math.max(k, 0.01)); });
    chairs.forEach((o, i) => show(o, pop(t, T.chairs - 0.05 + i * 0.13, 0.35)));
    cafe.visible = t > T.cafe - 0.05; cafe.position.set(lerp(15, 3.28, outCubic((t - T.cafe + 0.05) / 0.55)), 0, 0); wc.visible = t > T.wc - 0.05; wc.position.set(lerp(-15, -3.12, outCubic((t - T.wc + 0.05) / 0.6)), 0, 0);
    wc.userData.door.position.x = lerp(-0.4, 0.52, ss(t, T.wc + 0.35, T.wc + 0.65) * (1 - ss(t, T.load - 0.2, T.load + 0.2)));
    tank.visible = t > T.tank - 0.1; tank.position.set(-3.12, 2.47 + dropY(t, T.tank - 0.1, 5, 0.5), 0);
    solar.forEach((p, i) => { const k = pop(t, T.solar + i * 0.16, 0.4); p.visible = k > 0.01; p.scale.setScalar(Math.max(k, 0.01)); p.rotation.x = (1 - k) * -1.6; });
    up1(turb, T.wind - 0.05); turb.userData.rotor.rotation.z = -(Math.max(0, t - T.wind) ** 1.3) * 5;
    show(bat, pop(t, T.wind + 0.25, 0.3)); bat.userData.bars.forEach((m, i) => { m.emissiveIntensity = t > T.bat - 0.15 + i * 0.12 ? 2.6 : 0; m.color.set(t > T.bat - 0.15 + i * 0.12 ? '#4dff88' : '#26304a'); });
    jacks.forEach((j, i) => { const k = pop(t, T.jack + 0.1 + i * 0.07, 0.3) * (1 - ss(t, T.wheels + 0.75, T.wheels + 1.0)); j.visible = k > 0.01 && t < T.go; j.scale.set(k || 0.01, 1, k || 0.01); const h = Math.max(0.02, sy - 0.18 + (t > T.frame ? -0.0 : 0)); j.userData.rod.scale.y = h; j.userData.rod.position.y = 0.1 + h / 2; j.userData.top.position.y = 0.1 + h; });
    chassis.visible = t > T.frame - 0.15; chassis.position.x = lerp(-22, 0, outCubic((t - T.frame + 0.15) / 0.55));
    wheels.forEach((w, i) => { const k = pop(t, T.wheels - 0.05 + Math.floor(i / 2) * 0.16 + (i % 2) * 0.05, 0.35); w.visible = k > 0.01; w.scale.setScalar(Math.max(k, 0.01)); w.position.z = (i % 2 ? -1 : 1) * lerp(2.6, 0.98, k); w.rotation.z = -dist / 0.5; });
    eng.visible = t > T.diesel - 0.1 && t < T.cab + 0.32; eng.position.y = -0.05 + dropY(t, T.diesel - 0.1, 4, 0.45) + (t > T.diesel + 0.35 ? Math.sin(t * 90) * 0.012 : 0); eng.userData.fan.rotation.x = Math.max(0, t - T.diesel - 0.2) * 24;
    cab.visible = t > T.cab - 0.1; cab.position.y = -0.05 + dropY(t, T.cab - 0.1, 5, 0.55);

    // --- автобус ---
    bus.visible = (t > T.bus - 0.3 && t < T.work) || (t >= HW && t < T.yay - 0.1); if (t < T.work) bus.position.set(lerp(-17, 21, (t - T.bus + 0.1) / (T.busEnd - T.bus + 0.25)), Math.abs(Math.sin(t * 9)) * 0.02, 4.4); else bus.position.set(S.position.x + lerp(10.5, -10, inOut((t - HW) / (T.yay - HW)) * 0.5 + 0.5 * (t - HW) / (T.yay - HW)), Math.abs(Math.sin(t * 9)) * 0.02, 6.7);

    // --- люди ---
    crew.forEach((p) => { p.g.visible = false; if (p.g.parent !== S) S.add(p.g); });
    const put = (r, seed, o) => { r.g.visible = true; pose(r, t, { seed, ...o }); };
    const outW = (r) => scene.add(r.g);
    const seat = (x) => ({ x, y: SEAT + 0.0, z: -0.24, sit: 1 }), upSeat = (x) => ({ x, y: UP + 0.0, z: -0.02, sit: 1 });
    const cupsOn = t > T.cozy - 0.2 && t < T.yay + 9; cups.forEach((u) => { u.visible = cupsOn && t < T.jack; });
    const calm = t > T.cozy;
    drill.visible = (t > T.out + 0.15 && t < T.crowd) || (t > cutUp && t < T.up) || (t > T.cafe - 0.8 && t < T.load) || (t > T.solar - 1.1 && t < T.cozy - 0.1) || (t > T.jack - 0.06 && t < T.cab);
    // Толик
    if (t < T.sit) { const j = c('sofa', 'поставить'), ch = ss(t, j, j + 0.2); put(tolik, 1, { x: lerp(-0.45, -1.0, ch), y: FL, z: lerp(0.35, 0.55, ch), ry: lerp(0.25, 0.7, ch), shiver: 1 - ch, happy: ch, brow: 1 - ch, armL: [lerp(-0.75, -2.7, ch), lerp(-0.55, 0.35, ch), lerp(1.75, 0.3, ch)], armR: [lerp(-0.75, -2.7, ch), lerp(-0.55, 0.35, ch), lerp(1.75, 0.3, ch)], bob: pulse(t, T.sofa + 0.15, 0.35) * 0.25 }); }
    else if (t < T.out) { const k = ss(t, T.sit, T.sit + 0.28), sh = ss(t, T.bury, T.bury + 0.5); put(tolik, 1, { x: lerp(-1.0, -0.45, k), y: lerp(FL, SEAT, k) + Math.sin(k * Math.PI) * 0.5, z: lerp(0.55, -0.24, k), ry: 0.7 * (1 - k), sit: k, shiver: sh, happy: 1 - sh, brow: sh, armL: sh > 0.3 ? HUG.armL : [-0.25, 0.85, 0.5], armR: sh > 0.3 ? HUG.armR : [-0.25, 0.85, 0.5], roll: 0.08 * Math.sin(t * 4) * (1 - sh) }); }
    else if (t < T.come + 0.0) {
      const k = ss(t, T.out, T.out + 0.45), a = clamp((t - T.heat - 0.5) / 0.001); if (t < T.crowd - 0.05) put(tolik, 1, { x: lerp(-0.45, -2.6, k), y: lerp(SEAT, 0, k) + Math.sin(k * Math.PI) * 1.0, z: lerp(-0.24, 1.7, k), ry: lerp(0, 1.05, k), sit: 1 - k, happy: 1, armR: [-1.35 + 0.12 * Math.sin(t * 30), 0.0, 0.25], armL: [-0.3, 0.3, 0.5], talk: 0 });
      else put(tolik, 1, { ...seat(-0.45), happy: 1, armL: [-0.2, 1.0, 0.4], armR: [-0.2, 1.0, 0.4], roll: 0.1 * Math.sin(t * 5) });
    } else if (t < cutUp) put(tolik, 1, { ...seat(-0.45), happy: t < T.full - 0.6 ? 1 : 0, brow: t < T.full - 0.6 ? 0 : 1, squash: -0.55 * ss(t, T.full - 0.7, T.full - 0.4), yaw: 0.5 * Math.sin(t * 5) * (t > T.come ? 1 : 0), armL: [-0.6, -0.2, 0.8], armR: [-0.6, -0.2, 0.8] });
    else if (t < T.up) { outW(tolik); const r = clamp((t - T.roof) / 0.85); put(tolik, 1, { x: -1.6, z: 2.35, ry: 2.7, y: 0, armR: [-2.6 * (0.4 + 0.6 * r), 0.15, 0.15], armL: [-2.6 * (0.2 + 0.8 * r), 0.15, 0.15], bob: 0.05 * Math.abs(Math.sin(t * 8)) }); }
    else if (t < T.load - 0.08) { outW(tolik); const l = t > T.wc - 0.25; if (t > T.cafe - 0.76) put(tolik, 1, { x: 0.0, z: 2.3, y: 0, ry: l ? -0.35 : 0.35, armL: l ? [-0.2, 0.2, 0.4] : [-0.2, 1.55, 0.1], armR: l ? [-0.2, 1.55, 0.1] : [-0.2, 0.2, 0.4], bob: 0.05 * Math.abs(Math.sin(t * 8)), yaw: l ? -0.4 : 0.4 }); }
    else if (t < T.solar - 1.05) { outW(tolik); put(tolik, 1, { x: 0.0, z: 2.4, y: 0, ry: off ? 0.3 * Math.sin(t * 3) : 2.8, dark: dk, happy: 0, brow: -1, armL: [-0.3, 0.5, 0.9], armR: [-0.3, 0.5, 0.9] }); }
    else if (t < T.plug - 0.05) put(tolik, 1, { x: 0.75, y: ry + 0.31, z: 0.78, ry: lerp(2.6, 1.7, ss(t, T.wind - 0.3, T.wind)), armR: [-1.4 + 0.1 * Math.sin(t * 34), 0, 0.2], armL: [-2.2, 0.5, 0.3], bob: 0.06 * Math.abs(Math.sin(t * 9)) });
    else if (t < T.cozy + 0.1) { outW(tolik); put(tolik, 1, { x: 6.25, y: 0, z: 1.15, ry: -1.45, armR: [-1.45, -0.1, 0.1], armL: [-1.45, -0.1, 0.1], lean: 0.12, happy: 1, bob: pulse(t, T.bat + 0.1, 0.4) * 0.3 }); }
    else if (t < T.jack - 0.05) put(tolik, 1, { ...seat(-0.45), armR: [-0.95 - 0.35 * Math.abs(Math.sin(t * 1.6)), -0.2, 1.4], happy: t > T.work ? 0 : 1, brow: t > T.work ? -1 : 0, roll: 0.05 * Math.sin(t * 3), yaw: t > T.bus + 0.9 && t < T.work ? 0.0 : 0 });
    else if (t < T.driver - 0.1) { outW(tolik); const a = t < T.wheels - 0.12; put(tolik, 1, a ? { x: -5.0, y: 0, z: 1.9, ry: 1.3, armR: [-1.4 + 0.1 * Math.sin(t * 34), 0, 0.2], armL: [-2.4 * lift, 0.3, 0.3] } : { x: t < T.diesel - 0.25 ? 2.2 : 4.6, y: 0, z: 2.3, ry: 2.2, armR: [-1.4 + 0.1 * Math.sin(t * 34), 0, 0.2], armL: [-2.2, 0.5, 0.2], bob: 0.05 * Math.abs(Math.sin(t * 9)) }); }
    else { const wv = t > T.yay - 0.1; put(tolik, 1, { x: 6.02, y: 0.36 + dropY(t, T.driver - 0.1, 0, 1), z: 0.35, ry: Math.PI / 2 - (wv ? 0.75 : 0.25), sit: 1, armL: [-1.25 + 0.15 * Math.sin(t * 6), 0, 0.3], armR: wv ? [-2.7, 0.35 + 0.35 * Math.sin(t * 11), 0.2] : [-1.25 - 0.15 * Math.sin(t * 6), 0, 0.3], happy: 1 }); }
    // толпа
    const inside = t >= cutUp;
    if (t > T.come - 0.2 && t < cutUp) {
      const door1 = [0, 1.9], thru = [0, 0.55], v = 6.2;
      const go = (r, sd, t0, from, dst, fin) => { const q = path(t, t0, [from, door1, thru, dst], v); if (!q.done) put(r, sd, { x: q.x, y: q.z < 1.05 ? FL : 0, z: q.z, ry: q.ry, walk: 1, shiver: 0.6 }); else put(r, sd, fin); };
      const sq = 0.6 * ss(t, T.full - 0.7, T.full - 0.4), sway = { roll: 0.06 * Math.sin(t * 6) };
      go(baba, 2, T.come, [-6.5, 2.4], [-1.05, 0.25], { ...seat(-1.02), ...sway, armL: [-0.7, -0.2, 0.9], armR: [-0.7, -0.2, 0.9], talk: 1, squash: -sq * 0.5 });
      go(man, 3, T.come + 0.12, [6.5, 2.4], [0.15, 0.25], { ...seat(0.13), ...sway, armL: [-1.2, -0.1, 0.9], armR: [-1.2, -0.1, 0.9], squash: -sq * 0.5 });
      go(girl, 4, T.come + 0.35, [-6.8, 2.7], [1.25, 0.1], { x: 1.2, y: FL, z: 0.2, ry: -0.35, armL: [-1.5, -0.3, 0.3], armR: [-1.5, -0.3, 0.3], ...sway });
      go(kid, 5, T.come + 0.5, [7.4, 2.6], [0.62, 0.62], { x: 0.68, y: FL, z: 0.58, ry: -0.1, dance: 0.7, armL: [-2.6, 0.3, 0.2], armR: [-2.6, 0.3, 0.2] });
      go(exB, 7, T.come + 0.72, [7.8, 2.4], [-1.2, 0.4], { x: -1.62, y: FL, z: 0.36, ry: 0.35, armL: [-0.8, 0, 1.2], armR: [-0.8, 0, 1.2], ...sway });
      const q = path(t, T.come + 0.75, [[-7.5, 2.4], [-1.55, 1.75], [-1.45, 1.42]], v); put(exA, 6, q.done ? { x: -1.6, y: 0, z: 1.42, ry: Math.PI - 0.3, armL: [-2.6, 0.4, 0.3], armR: [-2.6, 0.4, 0.3], bob: 0.06 * Math.abs(Math.sin(t * 9)) } : { ...q, y: 0, shiver: 0.6 });
      const q2 = path(t, T.come + 0.8, [[7.5, 2.5], [1.55, 1.8], [1.5, 1.42]], v); put(exC, 8, q2.done ? { x: 1.55, y: 0, z: 1.42, ry: Math.PI + 0.3, armL: [-2.6, 0.4, 0.3], armR: [-2.6, 0.4, 0.3], bob: 0.06 * Math.abs(Math.sin(t * 9 + 1)) } : { ...q2, y: 0, shiver: 0.6 });
    }
    if (inside && t < T.end - 0.1 || t > T.arrive - 0.12) {
      const dkp = { dark: dk, ...(dk > 0.3 ? { happy: 0, brow: -1 } : {}) }, upOK = t > T.chairs + 0.15;
      const party = t > T.yay - 0.1, wave = party ? { armL: [-2.6, 0.35 + 0.3 * Math.sin(t * 10), 0.2], dance: 0.6 } : {}, cz = calm && t < T.jack ? { armR: [-0.95 - 0.3 * Math.abs(Math.sin(t * 1.5)), -0.15, 1.35] } : {};
      const late = t > T.work - 0.12 && t < T.jack ? { happy: 0, brow: -1, talk: 1 } : {};
      const wantC = t > T.up - 0.1 && t < T.down, wantW = t >= T.down - 0.1 && t < T.wc;
      if (upOK) { put(girl, 4, { ...upSeat(-1.45), ry: 0.15, talk: wantC ? 1 : 0, armL: wantC ? [-2.5, 0.2, 0.3] : [-0.7, 0, 0.7], armR: [-0.7, 0, 0.7], ...cz, ...wave, ...dkp }); put(kid, 5, { ...upSeat(-0.55), y: UP + 0.02, talk: wantC ? 1 : 0, armL: wantC ? [-2.5, 0.2 + 0.2 * Math.sin(t * 12), 0.3] : [-0.6, 0.1, 0.6], armR: wantC ? [-2.5, 0.2 + 0.2 * Math.sin(t * 12), 0.3] : [-0.6, 0.1, 0.6], ...cz, ...wave, ...dkp }); put(man, 3, { ...upSeat(0.35), ry: -0.2, talk: wantC ? 1 : 0, armL: [-0.7, 0, 0.7], armR: wantC ? [-2.4, 0.2, 0.3] : [-0.7, 0, 0.7], ...cz, ...wave, ...dkp }); }
      else { put(girl, 4, { x: 1.2, y: FL, z: 0.2, ry: -0.35 }); put(man, 3, { ...seat(0.13) }); put(kid, 5, { x: 0.68, y: FL, z: 0.58 }); }
      const fid = wantW ? { roll: 0.2 * Math.sin(t * 16), brow: -1, happy: 0, armL: [-0.55, -0.35, 0.95], armR: [-0.55, -0.35, 0.95] } : {};
      const gone = t > T.wc + 1.1 && t < T.load; // бабушка первая в очереди
      if (gone) { outW(baba); const q = path(t, T.wc + 1.1, [[-1.4, 1.75], [-2.7, 1.75], [-2.75, 0.3]], 3.2); put(baba, 2, { ...q, y: q.z < 1.06 ? 0.145 : 0, ry: q.done ? 0.2 : q.ry, happy: 1 }); } else put(baba, 2, { ...seat(-1.05), armL: [-0.7, -0.1, 0.8], armR: [-0.7, -0.1, 0.8], ...fid, ...cz, ...late, ...wave, ...dkp, talk: wantW || (late.talk ? 1 : 0) });
      put(exA, 6, { ...seat(0.13), armL: [-0.7, 0, 0.8], armR: [-0.7, 0, 0.8], ...fid, ...cz, ...late, ...wave, ...dkp });
      put(exB, 7, { x: 1.0, y: FL, z: 0.35, ry: -0.3, armL: [-0.3, 0.1, 0.5], armR: [-0.3, 0.1, 0.5], ...fid, ...(wantW ? { dance: 1 } : {}), ...cz, ...late, ...wave, ...dkp });
      if (t > T.cafe + 0.1 && t < T.end + 9) { bar.g.visible = true; put(bar, 9, { x: cafe.position.x - 0.35, y: FL, z: -0.05, armL: party ? [-2.6, 0.4, 0.2] : [-1.1, 0.05, 0.7], armR: party ? [-2.6, 0.4 + 0.3 * Math.sin(t * 9), 0.2] : [-1.1 + 0.2 * Math.sin(t * 5), 0.05, 0.7], ...dkp }); }
    }
    // финал: новые люди мёрзнут
    if (t >= T.end - 0.1 && t < T.arrive - 0.2) S.position.x = -60;
    if (t >= T.end - 0.1) { const see = ss(t, T.arrive, T.arrive + 0.35); [[exA, 6, -1.4, 0.2], [exC, 8, -0.5, 0.45], [exB, 7, 0.4, 0.2]].forEach(([r, sd, x, z], i) => { outW(r); put(r, sd, { x, y: 0.03, z, ry: lerp(0.15 - i * 0.12, -0.75, see), shiver: 1 - see, happy: see, brow: 1 - see, ...(see > 0.5 ? { armL: [-2.7, 0.3, 0.2], armR: [-2.7, 0.3 + 0.2 * Math.sin(t * 12), 0.2], bob: 0.1 * Math.abs(Math.sin(t * 8)) } : HUG) }); }); }
    pole.visible = patch.visible = t >= T.end - 0.1;

    // --- частицы ---
    puffs.forEach((g, n) => { const [t0, x, y, z] = puffEv[n], k = (t - t0) / 0.6; g.visible = k > 0 && k < 1; if (g.visible) g.children.forEach((s, i) => { const a = i * 0.524 + n, r = outCubic(k) * (0.9 + rnd(i + n) * 0.9); s.position.set(x + Math.cos(a) * r, y + Math.sin(k * 3) * 0.35 * rnd(i) + 0.05, z + Math.sin(a) * r * 0.6); s.scale.setScalar(Math.max(0.01, (1 - k) * (0.7 + rnd(i * 3)))); }); });
    const eon = t > T.cab + 0.5 && t < T.end - 0.1; smoke.visible = eon; if (eon) smoke.children.forEach((s, i) => { const k = (t * 1.3 + i / 9) % 1, mv = t > T.go ? 1 : 0; s.position.set(S.position.x + 5.38 - k * k * 4 * mv - k * 0.2, sy + 2.5 + k * 1.6, S.position.z - 0.75); s.scale.setScalar(0.45 + k * 1.7); s.material.opacity = 0.55 * (1 - k); });
    const sk = (t - T.spark) / 0.75; sparks.visible = sk > 0 && sk < 1; if (sparks.visible) sparks.children.forEach((s, i) => { const a = rnd(i) * 6.28, v = 1.5 + rnd(i + 7) * 3; s.position.set(2.1 + Math.cos(a) * v * sk, 2.5 + Math.sin(a) * v * sk + 1.2 * sk - 4.5 * sk * sk, 1.35 + rnd(i + 2) * sk); s.scale.setScalar(1.3 - sk); });
    conf.visible = t > T.yay && t < T.end - 0.1; if (conf.visible) conf.children.forEach((s, i) => { const q = t - T.yay, k = outCubic(q / 0.7); s.position.set(S.position.x - 5 + rnd(i) * 14, 1.5 + (4 + rnd(i + 5) * 6) * k - q * (1.0 + rnd(i + 9)), S.position.z + 0.5 + rnd(i + 3) * 6); s.rotation.set(t * (3 + rnd(i) * 5), i, t * 4); });
    const l = camAt(t, cam); W.updateSnow(t, l[0], l[2], t > T.bury - 0.4 && t < T.out ? 4 : t > HW && t < T.end - 0.1 ? -6 : 0.5);
    const big = t > T.jack - 0.05 && t < T.end - 0.1; W.aimSun(big ? S.position.x + 1.5 : t > T.cafe - 0.8 && t < T.jack ? 0.8 : 0, 1.5, S.position.z, big ? 11 : t > cutUp && t < T.jack ? 8 : 5);
    return { night, dk };
  }

  // ---------- плашки поверх картинки ----------
  function overlay(g, t, toScreen) {
    const card = (x, y, w, h, k, draw, bg = 'rgba(13,20,48,.92)', br = '#ffbf1f') => { if (k < 0.01) return; g.save(); g.translate(x, y); g.scale(k, k); g.shadowColor = 'rgba(0,0,20,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 8; g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 30); g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.strokeStyle = br; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(); g.restore(); };
    const win = (a, b) => pop(t, a, 0.3) * (1 - ss(t, b - 0.12, b)); const F = (s, w = 800) => { g.font = `${w} ${s}px Montserrat`; };
    // температура
    const cold = win(T.bury - 0.05, T.out - 0.05), warm = win(T.heat - 0.15, T.come + 0.45);
    [[cold, lerp(-15, -27, ss(t, T.bury, T.buried + 0.4))], [warm, lerp(-20, 24, ss(t, T.heat, T.crowd + 0.6))]].forEach(([k, v]) => card(820, 150, 330, 130, k, () => { const h = clamp((v + 27) / 51); g.fillStyle = '#26335f'; g.beginPath(); g.roundRect(-135, -42, 26, 84, 13); g.fill(); g.fillStyle = v < 0 ? '#5ad1ff' : '#ff6a3d'; const q = 14 + 66 * h; g.beginPath(); g.roundRect(-135, 42 - q, 26, q, 13); g.fill(); g.beginPath(); g.arc(-122, 36, 20, 0, 7); g.fill(); F(62); g.fillStyle = '#fff'; g.fillText(`${v < 0 ? '−' : '+'}${Math.abs(Math.round(v))}°`, 30, 4); }));
    // пузыри желаний
    const bub = (p, k, draw) => { if (k < 0.01) return; const [x, y] = toScreen(p); g.save(); g.translate(clamp(x, 130, 950), y); g.scale(k, k); g.shadowColor = 'rgba(0,0,20,.4)'; g.shadowBlur = 20; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-88, -170, 176, 130, 38); g.moveTo(-22, -44); g.lineTo(0, -8); g.lineTo(24, -44); g.fill(); g.shadowColor = 'transparent'; g.translate(0, -105); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(); g.restore(); };
    const cupI = () => { g.fillStyle = '#7a3f1c'; g.beginPath(); g.roundRect(-36, -18, 58, 52, [4, 4, 20, 20]); g.fill(); g.lineWidth = 9; g.strokeStyle = '#7a3f1c'; g.beginPath(); g.arc(24, 4, 14, -1.4, 1.4); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#c9a58a'; [-22, -4, 12].forEach((x, i) => { g.beginPath(); g.moveTo(x, -26); g.quadraticCurveTo(x + 7 * Math.sin(t * 6 + i), -36, x, -46); g.stroke(); }); };
    const a = c('wants', 'просят') - 0.35; bub([-1.45, 4.25, 0], win(a, T.down - 0.03), cupI); bub([0.35, 4.3, 0], win(a + 0.15, T.down - 0.03), cupI);
    const b = c('wants', 'снизу') - 0.05, wcI = () => { F(58, 900); g.fillStyle = '#14224d'; g.fillText('WC', 0, 4); }; bub([-1.05, 1.85, 0], win(b, T.cafe - 0.76), wcI); bub([1.0, 2.0, 0.35], win(b + 0.2, T.cafe - 0.76), wcI);
    // нагрузка сети
    const lk = win(T.load, T.solar - 1.1); card(540, 135, 640, 150, lk, () => { const v = clamp((t - T.load) / (T.spark - T.load)), dead = t > T.spark; F(34); g.fillStyle = dead ? '#ff6a5a' : '#cfe0ff'; g.fillText(dead ? 'ПИТАНИЕ ОТКЛЮЧЕНО' : 'НАГРУЗКА НА СЕТЬ', 0, -34); g.fillStyle = '#26335f'; g.beginPath(); g.roundRect(-270, 5, 540, 38, 19); g.fill(); if (!dead) { g.fillStyle = v < 0.5 ? '#4dff88' : v < 0.8 ? '#ffd34a' : '#ff4a3a'; g.beginPath(); g.roundRect(-270, 5, Math.max(38, 540 * v), 38, 19); g.fill(); } }, undefined, t > T.spark ? '#ff4a3a' : '#ffbf1f');
    // часы
    card(540, 140, 470, 150, win(T.work + 0.1, T.jack - 0.05), () => { F(32, 700); g.fillStyle = '#cfe0ff'; g.fillText('НАЧАЛО РАБОТЫ 09:00', 0, -38); F(74, 900); g.fillStyle = Math.sin(t * 14) > 0 ? '#ff5a4a' : '#ffb0a8'; g.fillText('08:52', 0, 26); }, undefined, '#ff4a3a');
    // колёса
    const n = clamp(Math.floor((t - T.wheels) / 0.16) * 2 + 2, 0, 6); card(860, 140, 270, 130, win(T.wheels, T.diesel - 0.26), () => { F(66, 900); g.fillStyle = '#fff'; g.fillText(`${n}/6`, 0, 4); });
    // скорость
    card(850, 150, 340, 150, win(T.road + 0.1, T.yay - 0.12), () => { F(76, 900); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(Math.round(lerp(40, 94, ss(t, T.road, T.over + 0.6))), 18, 4); F(34, 700); g.textAlign = 'left'; g.fillStyle = '#ffbf1f'; g.fillText('км/ч', 34, 16); });
  }

  const sfx = [
    ['pop', c('sofa', 'поставить') + 0.05], ['thud', T.sofa + 0.2], ['boing', T.sit + 0.05], ['wind', T.bury - 0.3, T.out - T.bury + 0.2], ['pop', T.out + 0.08], ['glass', T.w1 + 0.1], ['glass', T.w1 + 0.24], ['glass', T.w2 + 0.1], ['glass', T.w2 + 0.24], ['pop', T.door + 0.05], ['on', T.heat + 0.05],
    ['steps', T.come, 1.6], ['squeak', T.full - 0.5], ['whoosh', T.roof], ['thud', T.roof + 0.8], ['whoosh', T.slab - 0.1], ['thud', T.slab + 0.25], ['ladder', T.stairs], ['pop', T.chairs], ['pop', T.chairs + 0.13], ['pop', T.chairs + 0.26],
    ['pop', c('wants', 'просят') - 0.35], ['pop', c('wants', 'снизу')], ['whoosh', T.cafe - 0.05], ['thud', T.cafe + 0.42], ['ding', T.cafeSign + 0.1], ['whoosh', T.wc - 0.05], ['thud', T.wc + 0.5], ['thud', T.tank + 0.2], ['splash', T.tank + 0.3],
    ['zap', T.load + 0.6, 0.25], ['zap', T.spark - 0.05, 0.6], ['down', T.spark + 0.08], ['pop', T.solar], ['pop', T.solar + 0.16], ['pop', T.solar + 0.32], ['whoosh', T.wind], ['click', T.plug + 0.1], ['blip', T.bat - 0.15], ['blip', T.bat - 0.03], ['blip', T.bat + 0.09], ['blip', T.bat + 0.21], ['on', lit],
    ['bus', T.bus - 0.1, T.busEnd - T.bus + 0.4], ['tick', T.work + 0.1, 1.5], ['drill', T.jack + 0.05, 0.5], ['jack', T.lift, 1.2], ['whoosh', T.frame - 0.15], ['clank', T.frame + 0.3], ['drill', T.wheels - 0.02, 0.18], ['clank', T.wheels + 0.1], ['drill', T.wheels + 0.2, 0.18], ['clank', T.wheels + 0.3], ['thud', T.diesel + 0.15], ['thud', T.cab + 0.2], ['engine', T.diesel + 0.35, T.end - 0.15 - T.diesel - 0.35], ['horn', T.driver + 0.35], ['whoosh', T.over], ['fanfare', T.yay], ['wind', T.end - 0.1, 2.6], ['horn', T.arrive + 0.45], ['yay', T.arrive + 0.6],
  ];
  return { update, overlay, sfx, T };
}
