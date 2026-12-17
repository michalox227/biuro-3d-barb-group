// Generuje docs/V24_audyt_instancji.md.
// Wejście: /tmp/audit.json (node tools/audit.mjs --json /tmp/audit.json), js/model_status.js,
// docs/V23_widok_instancji.json (tools/instance_shots.mjs) i docs/V24_widok_instancji.json (przegląd V24; nadpisuje V23).
import { readFileSync, writeFileSync } from 'node:fs';
import { MODEL_STATUS } from '../js/model_status.js';
const rd = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const a = JSON.parse(readFileSync(process.argv[2] || '/tmp/audit.json'));
const v23 = Object.fromEntries(rd('../docs/V23_widok_instancji.json').map(r => [r.id, r]));
const v24 = rd('../docs/V24_widok_instancji.json');
const issueIds = new Set(a.issues.filter(i => i.sev !== 'info').map(i => i.id));
const byVer = {}, wid = {};
const rows = a.registry.map(r => {
  const m = MODEL_STATUS[r.type], ver = m ? m.ver : 21;
  byVer[ver] = (byVer[ver] || 0) + 1;
  const model = m ? (/^V\d\d:/.test(m.note) ? m.note : `V${m.ver}: ${m.note}`) : 'bez zmian (V21)';
  const s = v24[r.id] ? `${v24[r.id].status} [V24]` : v23[r.id]?.ok ? 'zrzut obejrzany [V23]' : 'brak zrzutu';
  wid[s.startsWith('niezweryfikowane') ? 'niezweryfikowane' : s.includes('częściowo') ? 'częściowo' : 'obejrzany'] = (wid[s.startsWith('niezweryfikowane') ? 'niezweryfikowane' : s.includes('częściowo') ? 'częściowo' : 'obejrzany'] || 0) + 1;
  const fp = r.fp ? `${(r.fp.x1 - r.fp.x0).toFixed(2)}×${(r.fp.z1 - r.fp.z0).toFixed(2)}` : '-';
  return `| ${r.id} | ${r.type} | ${r.room} | ${r.level ?? 0} | ${r.company ?? '-'} | ${fp} | ${r.x.toFixed(2)}, ${r.z.toFixed(2)} | ${r.rot ?? 0} | ${issueIds.has(r.id) ? 'UWAGA' : 'OK'} | ${model} | ${s} |`;
});
const head = `# V24 — audyt instancji (${a.registry.length})

Generowany przez \`tools/report_instances.mjs\`. „dane” = kontrola automatyczna (\`tools/audit.mjs\`). „model” = wersja ostatniego ulepszenia typu wg \`js/model_status.js\` (jedno źródło prawdy; audyt wymaga wpisu dla każdego używanego typu). „widok” = zrzuty zbliżeń: [V24] = ponowny przegląd instancji, które w V23 były niereprezentatywne albo bez widoku (30), oraz po jednej instancji z każdego z 16 typów V24; [V23] = zrzut z przeglądu V23.

Instancje wg wersji modelu: ${Object.entries(byVer).sort().map(([k, v]) => `V${k} — ${v}`).join(', ')}. Przegląd wizualny: ${Object.entries(wid).map(([k, v]) => `${k} — ${v}`).join(', ')}.

| id | typ | pomieszczenie | piętro | firma | w×d [m] | x, z | rot | dane | model | widok |
|---|---|---|---|---|---|---|---|---|---|---|
`;
writeFileSync(new URL('../docs/V24_audyt_instancji.md', import.meta.url), head + rows.join('\n') + '\n');
console.log(byVer, wid);
