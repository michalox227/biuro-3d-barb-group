// Zrzut z bliska każdej instancji wyposażenia: node tools/instance_shots.mjs <port> <katalog_wyjscia> [filtr_id_regex]
// Kamera: 4 kierunki (front, boki, tył) + z góry; wybierany pierwszy, z którego pickItem() trafia w obiekt (nie jest zasłonięty).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
const [port = '8765', out = 'shots/inst', filt] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 240000 });
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT' && !el.querySelector('canvas')) el.style.display = 'none'; });
const ids = await p.evaluate(() => [...window.biuro.ITEMS.keys()]);
const report = [];
for (const id of ids) {
  if (filt && !new RegExp(filt).test(id)) continue;
  if (existsSync(`${out}/${id}.png`)) continue;
  const r = await p.evaluate((id) => {
    const B = window.biuro, it = B.ITEMS.get(id), Vec = B.camera.position.constructor;
    B.VIEWS.top(); const roof = document.getElementById('roof'); if (roof.getAttribute('aria-pressed') === 'true') roof.click(); B.G.ceilings.visible = false; B.G.rooms.visible = true;
    const ms = document.getElementById('mezz'); if (it.level === 1 && ms.getAttribute('aria-pressed') !== 'true') ms.click();
    const c = it.box.getCenter(new Vec()), s = it.box.getSize(new Vec()), rot = (it.data.rot ?? 0) * Math.PI / 180;
    const fx = Math.sin(rot), fz = -Math.cos(rot); // front w układzie projektu (x, z)
    const big = Math.max(s.x, s.y, s.z), dist = Math.max(1.3, big * 1.5);
    const tries = [[0, 0.5], [Math.PI / 2, 0.5], [-Math.PI / 2, 0.5], [Math.PI, 0.5], [0, 1.6], [Math.PI / 4, 1.2]];
    for (const [da, up] of tries) {
      const a = Math.atan2(fz, fx) + da, px = c.x + Math.cos(a) * dist, pz = -c.z + (-Math.sin(a)) * dist * -1; // c.z jest w układzie three (−z projektu)
      const cam = new Vec(c.x + Math.cos(a) * dist, c.y + Math.max(0.3, s.y * 0.3) + up * dist * 0.35, c.z - Math.sin(a) * dist); // three: z = −z projektu
      const dir = c.clone().sub(cam).normalize();
      const pk = B.pickItem(B.makeRay(cam, dir));
      if (pk && pk.id === id) { B.camera.position.copy(cam); B.orbit.target.copy(c); B.orbit.update(); return { ok: true, angle: da, dist }; }
    }
    B.G.rooms.visible = false; const cam = new Vec(c.x, c.y + dist * 1.6 + 1, c.z + 0.01); B.camera.position.copy(cam); B.orbit.target.copy(c); B.orbit.update(); return { ok: false, angle: null, dist };
  }, id);
  await p.waitForTimeout(1800);
  await p.screenshot({ path: `${out}/${id}.png`, timeout: 120000 });
  report.push({ id, ...r });
}
writeFileSync(`${out}/_widok.json`, JSON.stringify(report, null, 1));
console.log('zrobiono', report.length, 'bez widoku niezasłoniętego:', report.filter(r => !r.ok).length, 'błędy JS:', errs.join('|') || 'brak');
await b.close();
