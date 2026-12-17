// Test pickItem: przez szkło widać, przez ściany nie; setItemPose przesuwa obrys wyboru. node tools/picktest.mjs <port>
import { chromium } from 'playwright';
const port = process.argv[2] || '8765';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 240000 });
const res = await p.evaluate(() => {
  const B = window.biuro, out = [], t = (n, ok, i) => out.push({ n, ok, i });
  const R = (o, tg) => { const Vec = B.camera.position.constructor; const origin = new Vec(o[0], o[1], -o[2]); const dir = new Vec(tg[0], tg[1], -tg[2]).sub(origin).normalize(); return B.makeRay(origin, dir); };
  const c = id => { const bx = B.ITEMS.get(id).box, v = bx.getCenter(new B.camera.position.constructor()); return [v.x, v.y, -v.z]; };
  const pick = (from, id) => B.pickItem(R(from, c(id)));
  let r = pick([-5.9, 1.6, -18], 'recepcja_lada'); t('przez szybę frontu widać recepcję', r && r.id === 'recepcja_lada', r);
  r = pick([-3, 1.6, 20], 'wc_01'); t('wc_01 za ścianami z innej strony: nie wybierane', !r || r.id !== 'wc_01', r);
  r = pick([-4, 1.6, 7.7], 'wc_01'); t('wc_01 z korytarza za ścianą kabiny: nie wybierane', !r || r.id !== 'wc_01', r);
  r = pick([1.0, 1.6, -4], 'tz_trader_11'); t('biurko z alei (bez ścian): wybierane', r && r.id === 'tz_trader_11', r);
  const it = B.ITEMS.get('tz_trader_11'), before = it.box.clone(), d0 = { x: it.data.x, z: it.data.z };
  B.setItemPose('tz_trader_11', { x: d0.x + 1, z: d0.z + 2 });
  const dx = it.box.min.x - before.min.x, dz = it.box.min.z - before.min.z; t('setItemPose przesuwa obrys o (+1, +2 w z projektu)', Math.abs(dx - 1) < 1e-6 && Math.abs(dz + 2) < 1e-6, { dx, dz });
  B.setItemPose('tz_trader_11', d0);
  return out;
});
for (const r of res) console.log(r.ok ? 'OK  ' : 'FAIL', r.n, JSON.stringify(r.i));
console.log('błędy JS:', errs.join('|') || 'brak'); await b.close(); process.exit(res.every(r => r.ok) ? 0 : 1);
