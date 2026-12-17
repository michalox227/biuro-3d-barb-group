// V24: ponowne kadry dla instancji oznaczonych w V23 jako niereprezentatywne / bez niezasłoniętego widoku.
// Użycie: node tools/instance_shots_v24.mjs <port> <katalog_wyjscia> <plik_z_listą_id | id1,id2,...>
// Kamera: widok 3/4 z góry (elewacja 32°), pokoje i sufity ukryte (nic nie zasłania), pierwszy z 8 azymutów, z którego pickItem trafia w obiekt;
// 3 ekspozycje (0.45×, 1×, 2.2×), żeby małe ciemne lub prześwietlone obiekty były czytelne. Wynik: <id>_e{0,1,2}.png + _widok_v24.json
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
const [port = '8768', out = 'shots/v24', src] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const ids = existsSync(src) ? readFileSync(src, 'utf8').split(/[\s,]+/).filter(Boolean) : src.split(',');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 240000 });
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT' && !el.querySelector('canvas')) el.style.display = 'none'; });
const report = [];
for (const id of ids) {
  const r = await p.evaluate((id) => {
    const B = window.biuro, it = B.ITEMS.get(id); if (!it) return { ok: false, err: 'brak w rejestrze' };
    const Vec = B.camera.position.constructor;
    B.VIEWS.top(); const roof = document.getElementById('roof'); if (roof.getAttribute('aria-pressed') === 'true') roof.click();
    const ms = document.getElementById('mezz'), mv = ms.getAttribute('aria-pressed') === 'true'; if ((it.level === 1) !== mv) ms.click(); // antresola widoczna tylko dla obiektów na piętrze
    B.orbit.minDistance = 0.05; B.G.ceilings.visible = false; B.G.rooms.visible = false; // minDistance: małe obiekty wymagają bliskiej kamery
    const c = it.box.getCenter(new Vec()), s = it.box.getSize(new Vec());
    const big = Math.max(s.x, s.y, s.z), dist = big < 0.5 ? Math.max(0.45, big * 2.8) : Math.min(14, Math.max(0.9, big * 2.2)), el = 32 * Math.PI / 180; // małe obiekty: bliżej; wielkie: ograniczony dystans
    const rot = (it.data.rot ?? 0) * Math.PI / 180, a0 = Math.atan2(-Math.cos(rot), Math.sin(rot));
    const flat0 = s.y < 0.1 && Math.max(s.x, s.z) > 3;
    for (let k = 0; k < (flat0 ? 0 : 8); k++) {
      const a = a0 + k * Math.PI / 4;
      const cam = new Vec(c.x + Math.cos(a) * Math.cos(el) * dist, c.y + Math.sin(el) * dist, c.z - Math.sin(a) * Math.cos(el) * dist);
      const pk = B.pickItem(B.makeRay(cam, c.clone().sub(cam).normalize()));
      if (pk && pk.id === id) { B.camera.position.copy(cam); B.orbit.target.copy(c); B.orbit.update(); return { ok: true, az: k * 45, dist: +dist.toFixed(2) }; }
    }
    // brak trafienia pickItem (mały/płaski obiekt): kadr wymuszony
    const flatBig = s.y < 0.1 && Math.max(s.x, s.z) > 3;
    let cam;
    if (flatBig) cam = new Vec(c.x, c.y + Math.max(s.x, s.z) * 1.15, c.z + 0.01); // z góry, cały dywan w kadrze
    else { const f = new Vec(Math.sin(rot), 0, Math.cos(rot)); cam = new Vec(c.x + f.x * dist * 0.8, c.y + dist * 0.25, c.z + f.z * dist * 0.8); } // z przodu, lekko z góry
    B.camera.position.copy(cam); B.orbit.target.copy(c); B.orbit.update();
    return { ok: false, az: flatBig ? 'top' : 'front', dist: +dist.toFixed(2), forced: true };
  }, id);
  const ex = [0.45, 1, 2.2];
  for (let i = 0; i < 3; i++) {
    await p.evaluate(e => { const B = window.biuro; B.renderer.toneMappingExposure = (window.__e0 ??= B.renderer.toneMappingExposure) * e; }, ex[i]);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/${id}_e${i}.png`, timeout: 120000 });
  }
  await p.evaluate(() => { window.biuro.renderer.toneMappingExposure = window.__e0; });
  report.push({ id, ...r });
}
writeFileSync(`${out}/_widok_v24.json`, JSON.stringify(report, null, 1));
console.log('zrobiono', report.length, 'bez trafienia pickItem:', report.filter(r => !r.ok).map(r => r.id).join(',') || 'brak', 'błędy JS:', errs.join('|') || 'brak');
await b.close();
