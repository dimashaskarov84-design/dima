#!/usr/bin/env node
// Рендер кадров. node tools/render.mjs <папка выпуска> [--at 1.2,5,9] [--from 0 --to 10] [--workers 4] [--scale 1] [--out папка]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { simulate } from '../src/balls.js';
const require = createRequire(import.meta.url); const pw = require('playwright');
const root = path.resolve(import.meta.dirname, '..'), ep = path.relative(root, path.resolve(process.argv[2])), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const build = path.join(root, ep, 'build'), outDir = path.resolve(arg('out', path.join(build, 'frames'))); fs.mkdirSync(outDir, { recursive: true });
const FPS = +arg('fps', 60), timing = JSON.parse(fs.readFileSync(path.join(build, 'timing.json')));
const sj = path.join(build, 'balls.json'), sig = `${FPS}:${timing.duration}:${fs.statSync(path.join(root, 'src/balls.js')).mtimeMs}`;
if (!fs.existsSync(sj) || JSON.parse(fs.readFileSync(sj)).sig !== sig) { console.time('шарики'); const s = simulate(timing.duration, FPS); fs.writeFileSync(path.join(build, 'balls.head'), Buffer.from(s.head.buffer)); fs.writeFileSync(path.join(build, 'balls.data'), Buffer.from(s.data.buffer)); fs.writeFileSync(sj, JSON.stringify({ sig, events: s.events })); console.timeEnd('шарики'); }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u.startsWith('/frame/')) { const c = []; q.on('data', (d) => c.push(d)); q.on('end', () => { fs.writeFileSync(path.join(outDir, String(+u.slice(7)).padStart(5, '0') + '.jpg'), Buffer.concat(c)); r.end('ok'); }); return; } const f = path.join(root, u); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/src/index.html?ep=${ep}&scale=${arg('scale', 1)}&msaa=${arg('msaa', 4)}&gl=${arg('gl', 1)}&fps=${FPS}`;
const total = Math.round(timing.duration * FPS), at = arg('at', null);
let list = at ? at.split(',').map((x) => Math.min(total - 1, Math.round(+x * FPS))) : Array.from({ length: total }, (_, i) => i).slice(Math.round(+arg('from', 0) * FPS), arg('to', null) ? Math.round(+arg('to') * FPS) : undefined);
if (process.argv.includes('--resume')) list = list.filter((f) => !fs.existsSync(path.join(outDir, String(f).padStart(5, '0') + '.jpg')));
const N = Math.min(+arg('workers', 4), list.length || 1), t0 = Date.now(); let done = 0, next = 0;
const launch = () => pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(Array.from({ length: N }, async (_, w) => {
  const browser = await launch(), p = await browser.newPage(); // отдельный процесс на поток: программный рендер лучше грузит ядра
  p.on('pageerror', (e) => console.error('страница:', e.message)); p.on('console', (m) => { if (m.type() === 'error' || process.env.DEBUG) console.error('консоль:', m.text().slice(0, 900)); });
  await p.goto(url); await p.waitForFunction(() => window.READY || window.FAIL, null, { timeout: 90000 }); const fail = await p.evaluate(() => window.FAIL); if (fail) throw new Error(fail);
  if (!w) fs.writeFileSync(path.join(build, 'meta.json'), JSON.stringify(await p.evaluate(() => window.META)));
  while (next < list.length) { const chunk = list.slice(next, (next += 6)); await p.evaluate(async (c) => { for (const f of c) await window.renderFrame(f); }, chunk); done += chunk.length; if (done % 60 < 6) console.log(`${done}/${list.length} кадров, ${((Date.now() - t0) / 1000).toFixed(0)} c`); }
  await browser.close();
}));
console.log(`готово: ${done} кадров за ${((Date.now() - t0) / 1000).toFixed(1)} c`); srv.close();
