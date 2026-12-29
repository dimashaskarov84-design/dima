#!/usr/bin/env node
// Кадры 2D-выпусков (03, 04). node tools/render2d.mjs <папка выпуска> [--at 1,5,9] [--scale 1] [--fps 60] [--out папка]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const pw = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, here = path.resolve(process.argv[2]);
const outDir = path.resolve(arg('out', path.join(here, 'build/frames'))), FPS = +arg('fps', 60); fs.mkdirSync(outDir, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u.startsWith('/frame/')) { const c = []; q.on('data', (d) => c.push(d)); q.on('end', () => { fs.writeFileSync(path.join(outDir, String(+u.slice(7)).padStart(5, '0') + '.jpg'), Buffer.concat(c)); r.end('ok'); }); return; }
  const f = path.join(root, u); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/${path.relative(root, here)}/index.html?scale=${arg('scale', 1)}&fps=${FPS}`;
const D = JSON.parse(fs.readFileSync(path.join(here, 'build/timing.json'))).duration, total = Math.round(D * FPS), at = arg('at', null), list = at ? at.split(',').map((x) => Math.min(total - 1, Math.round(+x * FPS))) : Array.from({ length: total }, (_, i) => i);
let next = 0, done = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(4, list.length) }, async (_, w) => {
  const b = await pw.chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.error('страница:', e.message));
  await p.goto(url); await p.waitForFunction(() => window.READY || window.FAIL, null, { timeout: 90000 }); const fail = await p.evaluate(() => window.FAIL); if (fail) throw new Error(fail);
  if (!w) fs.writeFileSync(path.join(here, 'build/meta.json'), JSON.stringify(await p.evaluate(() => window.META)));
  while (next < list.length) { const c = list.slice(next, (next += 6)); await p.evaluate(async (c) => { for (const f of c) await window.renderFrame(f); }, c); done += c.length; if (done % 300 < 6) console.log(`${done}/${list.length}, ${((Date.now() - t0) / 1000) | 0} c`); }
  await b.close();
}));
console.log(`готово: ${done} кадров за ${((Date.now() - t0) / 1000) | 0} c`); srv.close();
