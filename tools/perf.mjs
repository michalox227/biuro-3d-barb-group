// Pomiary wydajności z jednego, stałego widoku: node tools/perf.mjs <port>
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
  const B = window.biuro, r = B.renderer, i = r.info; B.VIEWS.entrance();
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  await sleep(6000);
  let n = 0; const oc = B.composer.render.bind(B.composer); B.composer.render = (...a) => { n++; return oc(...a); };
  r.info.autoReset = false; r.info.reset(); const t = performance.now(); await sleep(5000); const secs = (performance.now() - t) / 1000;
  const frames = Math.max(1, n);
  return { draw_calls_na_klatke: Math.round(i.render.calls / frames), trojkaty_na_klatke: Math.round(i.render.triangles / frames), geometrie: i.memory.geometries, tekstury: i.memory.textures, pixelRatio: r.getPixelRatio(), klatek_w_pomiarze: n, fps_bezczynnie: +(n / secs).toFixed(1) };
});
console.log(JSON.stringify({ wersja_serwera: port, czas_ladowania_s: +load.toFixed(1), ...out }));
await b.close();
