// Pomiary z kilku stałych widoków: node tools/perf.mjs <port>
// UWAGA: w środowisku bez GPU (SwiftShader) liczby FPS są względne (do porównania wersji), nie opisują prawdziwej karty graficznej.
import { chromium } from 'playwright';
const port = process.argv[2] || '8765';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const t0 = Date.now();
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 240000 });
const load = (Date.now() - t0) / 1000;
const out = await p.evaluate(async () => {
  const B = window.biuro, r = B.renderer, i = r.info, sleep = ms => new Promise(res => setTimeout(res, ms)), res = {};
  let n = 0; const oc = B.composer.render.bind(B.composer); B.composer.render = (...a) => { n++; return oc(...a); };
  const views = { wejscie: () => B.VIEWS.entrance(), aleja_do_tylu: [1.0, 1.7, -6, 1.0, 1.4, 17], aleja_do_wejscia: [1.0, 1.7, 12, 1.0, 1.4, -12], boki: [-3, 1.7, 2, -9, 1.2, 2], z_gory: () => B.VIEWS.top() };
  for (const [k, v] of Object.entries(views)) {
    if (typeof v === 'function') v(); else { B.VIEWS.top(); B.camera.position.set(v[0], v[1], -v[2]); B.orbit.target.set(v[3], v[4], -v[5]); B.orbit.update(); }
    await sleep(3500); n = 0; r.info.autoReset = false; r.info.reset(); const t = performance.now(); await sleep(4000);
    const f = Math.max(1, n); res[k] = { draw_calls: Math.round(i.render.calls / f), trojkaty: Math.round(i.render.triangles / f), klatki: n };
  }
  return { ...res, geometrie: i.memory.geometries, tekstury: i.memory.textures };
});
console.log(JSON.stringify({ port, czas_ladowania_s: +load.toFixed(1), ...out }));
await b.close();
