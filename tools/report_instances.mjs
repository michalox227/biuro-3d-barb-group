// Generuje docs/V23_audyt_instancji.md z /tmp/audit.json (node tools/audit.mjs --json /tmp/audit.json),
// js/model_status.js oraz docs/V23_widok_instancji.json (wynik tools/instance_shots.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import { MODEL_STATUS } from '../js/model_status.js';
const a = JSON.parse(readFileSync(process.argv[2] || '/tmp/audit.json'));
const w = Object.fromEntries(JSON.parse(readFileSync(new URL('../docs/V23_widok_instancji.json', import.meta.url))).map(r => [r.id, r]));
const bad = new Set((process.argv[3] || '').split(',').filter(Boolean));
const issueIds = new Set(a.issues.filter(i => i.sev !== 'info').map(i => i.id));
let n22 = 0, n23 = 0, n0 = 0, seen = 0;
const rows = a.registry.map(r => {
  const m = MODEL_STATUS[r.type];
  if (!m) n0++; else if (m.ver === 22) n22++; else n23++;
  const v = w[r.id]; if (v?.ok) seen++;
  const model = m ? (/^V\d\d:/.test(m.note) ? m.note : `V${m.ver}: ${m.note}`) : 'bez zmian (V21)';
  const wid = !v ? 'brak zrzutu' : !v.ok ? 'brak niezasłoniętego widoku' : bad.has(r.id) ? 'zrzut jest, kadr niereprezentatywny' : 'zrzut obejrzany';
  const fp = r.fp ? `${(r.fp.x1 - r.fp.x0).toFixed(2)}×${(r.fp.z1 - r.fp.z0).toFixed(2)}` : '-';
  return `| ${r.id} | ${r.type} | ${r.room} | ${r.level ?? 0} | ${r.company ?? '-'} | ${fp} | ${r.x.toFixed(2)}, ${r.z.toFixed(2)} | ${r.rot ?? 0} | ${issueIds.has(r.id) ? 'UWAGA' : 'OK'} | ${model} | ${wid} |`;
});
const head = `# V23 — audyt instancji (${a.registry.length})

Generowany przez \`tools/report_instances.mjs\`. „dane” = kontrola automatyczna (\`tools/audit.mjs\`). „model” = wersja ostatniego ulepszenia typu wg \`js/model_status.js\` (jedno źródło prawdy dla raportu i rejestru). „widok” = wynik zrzutów zbliżeń \`tools/instance_shots.mjs\` (jeden na instancję) i ręcznego przeglądu arkuszy; „kadr niereprezentatywny” = zrzut istnieje, ale kamera/oświetlenie nie pokazuje obiektu dobrze, więc **to nie jest potwierdzenie jakości tej instancji**.

Podsumowanie: ulepszone w V22 — ${n22} instancji, w V23 — ${n23}, bez zmian — ${n0}. Zrzut z widocznym obiektem: ${seen}/${a.registry.length}.

| id | typ | pomieszczenie | piętro | firma | w×d [m] | x, z | rot | dane | model | widok |
|---|---|---|---|---|---|---|---|---|---|---|
`;
writeFileSync(new URL('../docs/V23_audyt_instancji.md', import.meta.url), head + rows.join('\n') + '\n');
console.log({ n22, n23, n0, seen });
