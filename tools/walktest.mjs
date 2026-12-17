// Test kolizji i chodzenia (headless): node tools/walktest.mjs <port>   Wymaga playwright + google-chrome + serwera statycznego.
import { chromium } from 'playwright';
const port = process.argv[2] || '8765';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://localhost:${port}/site/index.html`);
await p.waitForFunction(() => window.biuro && document.body.classList.contains('ready'), null, { timeout: 240000 });
const res = await p.evaluate(() => {
  const B = window.biuro, P = B.player, out = [];
  const run = (name, x, z, feet, yaw, n, fwd = 1, side = 0) => { P.x = x; P.z = z; P.feet = feet; P.yaw = yaw; for (let i = 0; i < n; i++) B.step(0.016, fwd, side, false); return { x: P.x, z: P.z, feet: P.feet }; };
  const t = (name, ok, info) => out.push({ name, ok, info });
  let r = run('schody w górę', 9.4, 11.0, 0, 0, 900); t('schody w górę: dojście na antresolę (feet≈3.3)', Math.abs(r.feet - 3.3) < 0.05 && r.z > 17, r);
  r = run('schody w dół', 9.4, 17.6, 3.3, Math.PI, 900); t('schody w dół: powrót na parter (feet≈0)', Math.abs(r.feet) < 0.05 && r.z < 12.2, r);
  r = run('balustrada', 0, 17.9, 3.3, Math.PI, 600); t('balustrada krawędzi antresoli zatrzymuje (z≥16.9, feet=3.3)', r.z >= 16.9 && Math.abs(r.feet - 3.3) < 0.01, r);
  // ściany: marsz w stronę ściany z wolnego punktu; sprawdzamy, że gracz nie przeszedł przez ścianę i nie utknął w kolizji
  r = run('ściana prawa', 0.9, -10.5, 0, -Math.PI / 2, 900); t('prawa ściana: x ≤ 9.9, poza kolizją', r.x <= 9.9 && r.x > 0.95 && !B.blocked(r.x, r.z, r.feet), r);
  r = run('ściana lewa', 0.9, 12.0, 0, Math.PI / 2, 900); t('lewa ściana/pomieszczenia: x ≥ -9.9, poza kolizją', r.x >= -9.9 && !B.blocked(r.x, r.z, r.feet), r);
  r = run('front (szyba, poza wejściem)', 4.0, -11.5, 0, 0, 600, -1); t('front poza drzwiami: z ≥ -12.67', r.z >= -12.68, r);
  // fuzz: losowe marsze nie mogą wylądować w kolizji ani poza halą; feet zawsze 0 lub w zakresie schodów
  let bad = 0, bBlk = 0, bX = 0, bZ = 0, bF = 0, first = null, n = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 40; k++) { P.x = 0.6 + rnd() * 1.2; P.z = -11 + rnd() * 3; P.feet = 0; P.yaw = rnd() * 6.28;
    let out1 = false; for (let i = 0; i < 700; i++) { if (i % 60 === 0) P.yaw += (rnd() - 0.5) * 2; B.step(0.016, 1, rnd() < 0.2 ? 1 : 0, rnd() < 0.3); n++; if (P.z < -12.67) out1 = true;
      const c1 = B.blocked(P.x, P.z, P.feet), c2 = !out1 && Math.abs(P.x) > 10 && P.z > -12.6, c3 = P.z > 26, c4 = P.feet < -0.01 || P.feet > 3.31; if (c1 || c2 || c3 || c4) { bad++; bBlk += c1; bX += c2; bZ += c3; bF += c4; first ??= { x: P.x, z: P.z, feet: P.feet, k }; } } }
  t(`fuzz ${n} kroków: brak wejść w kolizję/poza halę`, bad === 0, { bad, kolizja: bBlk, poza_x: bX, poza_z: bZ, feet: bF, pierwszy: first });
  // V25: bieg (Shift) i duże kroki czasu (dt 0,05 s ≈ 20 FPS) – podkroki ≤ 8 cm muszą zachować kolizje
  { let bad2 = 0, n2 = 0, seed2 = 11; const rnd2 = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 40; k++) { P.x = 0.6 + rnd2() * 1.2; P.z = -11 + rnd2() * 3; P.feet = 0; P.yaw = rnd2() * 6.28; let out2 = false;
      for (let i = 0; i < 300; i++) { if (i % 30 === 0) P.yaw += (rnd2() - 0.5) * 2; B.step(0.05, 1, rnd2() < 0.2 ? 1 : 0, true); n2++; if (P.z < -12.67) out2 = true;
        if (B.blocked(P.x, P.z, P.feet) || (!out2 && Math.abs(P.x) > 10 && P.z > -12.6) || P.z > 26) bad2++; } }
    t(`bieg + dt 0,05 (V25): ${n2} kroków bez wejścia w kolizję`, bad2 === 0, { bad2 }); }
  return out;
});
for (const r of res) console.log(r.ok ? 'OK  ' : 'FAIL', r.name, JSON.stringify(r.info));
console.log('błędy JS:', errs.length ? errs.join('|') : 'brak');
await b.close(); process.exit(res.every(r => r.ok) ? 0 : 1);
