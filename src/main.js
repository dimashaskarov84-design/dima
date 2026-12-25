// Сборка кадра 1080x1920: сверху 3D (1080x1152), снизу шарики (1080x768), на стыке субтитр.
import { THREE, pop, ss } from './kit.js';
import { makePost } from './post.js';
import { drawBalls } from './balls.js';

const q = new URLSearchParams(location.search), ep = q.get('ep'), scale = +(q.get('scale') || 1), FPS = +(q.get('fps') || 60);
const out = document.getElementById('out'), g = out.getContext('2d'); out.width = 1080 * scale; out.height = 1920 * scale;
const GS = scale * +(q.get('gl') || 1), TW = Math.round(1080 * GS), TH = Math.round(1152 * GS);

(async () => {
  await Promise.all([700, 800, 900].flatMap((w) => ['Привет', 'Hello 0123×°₽'].map((s) => document.fonts.load(`${w} 40px Montserrat`, s))));
  const timing = await (await fetch(`/${ep}/build/timing.json`)).json();
  const cue = (id, w) => { const l = timing.lines.find((x) => x.id === id), k = l?.words.find((x) => x.w === w); if (!k) throw new Error(`нет слова «${w}» в строке ${id}`); return k.s; };
  const line = (id) => { const l = timing.lines.find((x) => x.id === id); if (!l) throw new Error(`нет строки ${id}`); return l; };
  const end = (id) => timing.lines.find((x) => x.id === id).end;
  const hb = await (await fetch(`/${ep}/build/balls.head`)).arrayBuffer(), db = await (await fetch(`/${ep}/build/balls.data`)).arrayBuffer(), sim = { head: new Int32Array(hb), data: new Int16Array(db) };
  const gl = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(TW, TH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1080 / 1152, 0.3, 160);
  const { build } = await import(`/${ep}/scene.js`), show = build({ scene, renderer, cue, line, end, duration: timing.duration, fps: FPS }), post = makePost(renderer, TW, TH, +(q.get('msaa') || 4));
  const TINT = { толик: '#ffd23f', бабушка: '#ff9fd0', девушка: '#ffd23f', дед: '#7ff0dc', малыш: '#8fd8ff', водитель: '#9fc4ff', прохожий: '#b9c6ff' };
  const words = timing.lines.flatMap((l) => l.words.map((w) => ({ ...w, c: TINT[l.who] || '#fff', who: l.who })));
  const v = new THREE.Vector3(), toScreen = (p) => { v.set(...p).project(cam); return [(v.x * 0.5 + 0.5) * 1080, (0.5 - v.y * 0.5) * 1152]; };

  function caption(t) {
    let i = -1; for (let k = 0; k < words.length; k++) if (words[k].s <= t + 0.03) i = k; if (i < 0) return;
    const w = words[i], nx = words[i + 1]; const hide = Math.min(nx ? nx.s : 1e9, w.e + 0.35); if (t > hide) return;
    const own = w.who !== 'диктор', k = (0.82 + 0.18 * pop(t + 0.04, w.s, 0.16)) * (own ? 1.1 : 1); let s = 92; g.save(); g.translate(540, 1152); g.scale(k, k); if (own) g.rotate(-0.035); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${s}px Montserrat`;
    const m = g.measureText(w.w).width; if (m > 960) { s *= 960 / m; g.font = `800 ${s}px Montserrat`; }
    g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 22; g.shadowOffsetY = 5; g.lineWidth = 15; g.strokeStyle = '#0a0d1c'; g.strokeText(w.w, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = w.c; g.fillText(w.w, 0, 0); g.restore();
  }
  window.META = { duration: timing.duration, fps: FPS, frames: Math.round(timing.duration * FPS), sfx: show.sfx, shots: show.T };
  window.renderFrame = async (f, quality = 0.97) => {
    const t = f / FPS; g.setTransform(scale, 0, 0, scale, 0, 0);
    const { prev, own } = show.update(t, f, cam); post.render(scene, cam, prev, own);
    g.save(); g.translate(0, 1152); g.beginPath(); g.rect(0, 0, 1080, 768); g.clip(); drawBalls(g, sim, f, FPS, timing.duration); g.restore();
    g.imageSmoothingQuality = 'high'; g.drawImage(gl, 0, 0, 1080, 1152); show.overlay(g, t, toScreen);
    const l = g.createLinearGradient(0, 1090, 0, 1152); l.addColorStop(0, 'rgba(5,6,13,0)'); l.addColorStop(1, 'rgba(5,6,13,.55)'); g.fillStyle = l; g.fillRect(0, 1090, 1080, 62);
    caption(t);
    const b = await new Promise((r) => out.toBlob(r, 'image/jpeg', quality)); await fetch(`/frame/${f}`, { method: 'POST', body: b });
  };
  window.READY = true;
})().catch((e) => { window.FAIL = String(e?.stack || e); console.error(e); });
