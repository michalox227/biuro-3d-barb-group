// Zrzuty testowe z identycznych pozycji kamery: node tools/shots.mjs <etykieta> <katalog_serwera> [port]
// Wymaga: playwright, google-chrome, serwera statycznego na podanym porcie (domyślnie 8765).
import { chromium } from 'playwright';
import { mkdirSync, existsSync } from 'node:fs';
const [label = 'x', , port = '8765'] = process.argv.slice(2);
const dir = `shots/${label}`; mkdirSync(dir, { recursive: true });
// [nazwa, poz. kamery x,y,z, cel x,y,z] we współrzędnych projektu; albo [nazwa, 'view', nazwaWidoku]
const S = [
  ['01-hala-z-zewnatrz', 'view', 'outside'], ['02-front-hali', 4, 2, -23, 0, 2, -12.67], ['03-po-wejsciu', 'view', 'entrance'],
  ['04-recepcja', 1.5, 1.7, -10.5, -5.9, 1.1, -10.95], ['05-poczekalnia', -4.3, 1.7, -9.2, -9, 0.8, -10.5],
  ['06-open-space', 0.5, 1.7, -7.5, 0.5, 1.4, 10], ['07-traders-zone', 1, 2.0, -8, 6.5, 1, 3], ['08-stanowisko-tradera', 5, 1.5, -3.6, 5, 0.9, -5.6],
  ['09-sciana-led', 3, 1.8, 8.7, 9.76, 2, 8.7], ['10-go-on-offshore', -1.5, 1.9, -8, -1.5, 1, 6], ['11-stanowisko-offshore', -1.6, 1.5, 0.0, -1.6, 0.9, 2.6],
  ['12-makieta-platformy', -2.4, 1.4, -6.4, -3.9, 0.9, -7.95], ['13-marketing-it', -4.9, 1.7, -6.5, -7.6, 1, -4.2], ['14-strefa-rozmow', 0.3, 1.7, 1.9, -2.25, 0.6, 1.9],
  ['15-coworking', 0.2, 1.7, 11.5, -1.9, 0.8, 14.3], ['16-strefa-odpoczynku', -3.5, 1.7, 3, -9.5, 0.7, 3], ['17-lazienka', -6.6, 1.6, 7.4, -6.6, 1.2, 10.5],
  ['18-strefa-snu', -7.4, 1.4, 12.6, -8.6, 0.9, 14.3], ['19-kapsula', -7.0, 1.25, 13.0, -10, 1.1, 13.1], ['20-boks-1os', -3.0, 1.6, 15.5, -3.05, 1.0, 19.6],
  ['21-boks-4os', 2.7, 1.6, 15.5, 2.7, 1.0, 19.5], ['22-kuchnia', 7.6, 1.8, 18.0, 9.3, 0.9, 24.5], ['23-zaplecze-serwery', -7.5, 1.6, 22, -8.7, 1.2, 25.4],
  ['24-schody', 6.5, 2.0, 11, 9.4, 2.0, 15], ['25-balkon', 6.8, 5.0, 17.75, 0, 4.3, 22], ['26-gabinet-prezesa', -4.6, 5.0, 19.0, -8, 4.0, 24],
  ['27-biurko-prezesa', -7.2, 4.6, 21.4, -7.2, 4.1, 23.3], ['28-administracja-hr', 1.8, 5.0, 19.0, -1, 4.0, 23], ['29-sala-konferencyjna', 3.0, 5.0, 19.0, 7, 4.0, 23],
  ['30-strefa-rozrywki', -5.4, 5.1, 16, -8.5, 4.0, 10], ['31-barek', -6.5, 4.9, 13, -9.55, 4.3, 10.8], ['32-antresola-z-parteru', 0.2, 1.7, 5, 0.2, 4.5, 22],
  ['33-parter-z-antresoli', 'view', 'upper'], ['34-hala-z-gory', 'view', 'top'], ['35-plan-parteru', 'plan', 0], ['36-plan-antresoli', 'plan', 1],
];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const t0 = Date.now();
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 180000 });
console.log('czas ładowania [s]:', ((Date.now() - t0) / 1000).toFixed(1));
for (const [name, a, ...r] of S) {
  if (process.env.SKIP_EXISTING && existsSync(`${dir}/${name}.png`)) continue;
  if (a === 'plan') {
    await p.evaluate(() => { document.querySelector('#plan-overlay, .plan-overlay')?.remove(); }); await p.evaluate(() => document.getElementById('plan-btn').click()); await p.waitForSelector('.plan-tab[data-level="0"]', { timeout: 180000 }); await p.waitForTimeout(500);
    await p.evaluate(l => document.querySelector(`.plan-tab[data-level="${l}"]`).click(), r[0]); await p.waitForTimeout(800);
  } else {
    await p.evaluate(() => document.querySelector('#plan-overlay, .plan-overlay')?.remove());
    if (a === 'view') await p.evaluate(v => window.biuro.VIEWS[v](), r[0]);
    else await p.evaluate(([x, y, z, tx, ty, tz]) => { const b = window.biuro; b.VIEWS.top(); const roof = document.getElementById('roof'); if (roof.getAttribute('aria-pressed') !== 'true') roof.click(); b.camera.position.set(x, y, -z); b.orbit.target.set(tx, ty, -tz); b.orbit.update(); }, [a, ...r]);
  }
  await p.waitForTimeout(3500);
  await p.screenshot({ path: `${dir}/${name}.png`, timeout: 180000 });
}
const m = await p.evaluate(() => { const i = window.biuro.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures }; });
console.log('renderer.info (ostatni kadr):', JSON.stringify(m));
console.log('błędy JS:', errs.length ? errs.join(' | ') : 'brak');
await b.close();
