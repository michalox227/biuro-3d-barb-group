// Jasność i barwa wnętrza każdego pomieszczenia: node tools/room_lum.mjs <port> <katalog> ; luminancję liczy tools/lum.py
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const [port = '8765', out = 'shots/rooms'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 240000 });
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT' && !el.querySelector('canvas')) el.style.display = 'none'; });
const rooms = await p.evaluate(() => window.biuro.ROOMS.map(r => ({ id: r.id, level: r.level, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 })));
for (const r of rooms.sort((a, b) => a.level - b.level)) {
  if (r.id === 'open_space' || (process.env.ONLY && !new RegExp(process.env.ONLY).test(r.id))) continue;
  await p.evaluate((r) => { const B = window.biuro, V = B.camera.position.constructor; B.VIEWS.top();
    
    const ms = document.getElementById('mezz'); if (r.level === 1 && ms.getAttribute('aria-pressed') !== 'true') ms.click();
    const y = r.level ? 3.3 : 0, w = r.x1 - r.x0, d = r.z1 - r.z0;
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, longZ = d >= w;
    const from = longZ ? [cx, r.z0 + 0.35] : [r.x0 + 0.35, cz], to = longZ ? [cx, r.z1] : [r.x1, cz];
    B.camera.position.set(from[0], y + 1.6, -from[1]); B.orbit.target.set(to[0], y + 1.2, -to[1]); B.orbit.update(); }, r);
  await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/${r.id}.png`, timeout: 120000 });
}
writeFileSync(`${out}/_rooms.json`, JSON.stringify(rooms)); console.log('ok', rooms.length); await b.close();
