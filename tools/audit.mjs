// Test integralności danych: node tools/audit.mjs [--json out.json]
import { writeFileSync, readFileSync } from 'node:fs';
import { HALL, MEZZ, ROOMS, CAPSULES, STAIRS } from '../js/layout.js';
import { FURNITURE } from '../js/furniture.js';
import { MODEL_STATUS } from '../js/model_status.js';

const issues = [];
const warn = (id, msg, sev = 'warn') => issues.push({ id, sev, msg });
const roomById = new Map(ROOMS.map(r => [r.id, r]));
for (const c of CAPSULES) roomById.set(c.id, { ...c, level: 0, id: c.id });

const FLOORY = (f, r) => f.y ?? (r ? (r.level ? MEZZ.floorY : 0) : 0);
const FLAT = new Set(['rug']);
const WALL = new Set(['sign', 'tv', 'board', 'led_wall', 'ticker', 'whiteboard', 'sconce', 'camera_bar', 'clocks', 'towel_disp', 'videowall', 'screen_proj', 'pendant', 'projector']);
const footprint = f => {
  if (!(Number.isFinite(f.w) && Number.isFinite(f.d))) return null;
  const q = ((f.rot ?? 0) % 180 + 180) % 180 === 90;
  const hw = (q ? f.d : f.w) / 2, hd = (q ? f.w : f.d) / 2;
  return { x0: f.x - hw, x1: f.x + hw, z0: f.z - hd, z1: f.z + hd };
};

const ids = new Map();
const registry = FURNITURE.map(f => {
  if (ids.has(f.id)) warn(f.id, 'zduplikowane ID', 'error'); ids.set(f.id, true);
  const r = roomById.get(f.room);
  if (!r) warn(f.id, `nieznane pomieszczenie "${f.room}"`, 'error');
  for (const k of ['x', 'z']) if (!Number.isFinite(f[k])) warn(f.id, `brak liczbowej wartości ${k}`, 'error');
  const fp = footprint(f), y = FLOORY(f, r);
  if (r && fp) {
    const tol = 0.05;
    if (fp.x0 < r.x0 - tol || fp.x1 > r.x1 + tol || fp.z0 < r.z0 - tol || fp.z1 > r.z1 + tol)
      warn(f.id, `obrys poza prostokątem pomieszczenia ${f.room}`);
  }
  if (r && Number.isFinite(f.x) && (f.x < r.x0 || f.x > r.x1 || f.z < r.z0 || f.z > r.z1)) warn(f.id, `środek poza pomieszczeniem ${f.room}`);
  if (fp && (fp.x0 < -HALL.width / 2 || fp.x1 > HALL.width / 2 || fp.z1 > HALL.length || fp.z0 < HALL.front)) warn(f.id, 'obrys poza halą', 'error');
  return { id: f.id, type: f.type, room: f.room, level: r ? r.level : null, company: f.company ?? null, w: f.w ?? null, d: f.d ?? null, h: f.h ?? null, x: f.x, z: f.z, y, rot: f.rot ?? 0, collide: f.collide ?? null, fp };
});

// zgodność rejestru ulepszonych modeli z faktycznie używanymi typami
{ const used = new Set(FURNITURE.map(f => f.type));
  for (const t of Object.keys(MODEL_STATUS)) if (!used.has(t)) warn(`model_status:${t}`, 'typ oznaczony jako ulepszony, ale bez instancji w FURNITURE (info)', 'info'); }
// V24: każdy używany typ musi mieć wpis w MODEL_STATUS; typy V23/V24 muszą mieć w js/models.js nadpisanie lub dodatek (more()/BUILDERS.typ =)
{ const src = readFileSync(new URL('../js/models.js', import.meta.url), 'utf8'), used = new Set(FURNITURE.map(f => f.type));
  for (const t of used) if (!MODEL_STATUS[t]) warn(`model_status:${t}`, 'używany typ nie ma wpisu w js/model_status.js', 'error');
  for (const [t, m] of Object.entries(MODEL_STATUS)) if (m.ver >= 23 && used.has(t)) {
    const re = new RegExp(`more\\(\\s*'${t}'|BUILDERS\\.${t}\\s*=|of \\[[^\\]]*'${t}'[^\\]]*\\]\\)?\\s*more`);
    const re2 = new RegExp(`(more\\(\\s*|BUILDERS\\.|\\[[^\\]]*)['\\s]?${t}\\b`);
    if (m.via) { if (!new RegExp(`function ${m.via}\\b`).test(src)) warn(`model_status:${t}`, `via=${m.via}: brak funkcji w models.js`, 'error'); continue; }
    if (!re.test(src) && !re2.test(src)) warn(`model_status:${t}`, `status V${m.ver}, ale w models.js nie znaleziono nadpisania/dodatku`, 'error');
  } }

// nakładanie się prostokątów pomieszczeń na tym samym poziomie (open_space to pomieszczenie-tło całej hali, pomijane)
{ const rs = ROOMS.filter(r => r.id !== 'open_space');
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j]; if (a.level !== b.level) continue;
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
    if (ox > 0.01 && oz > 0.01) warn(`${a.id} × ${b.id}`, `prostokąty pomieszczeń nakładają się (${ox.toFixed(2)} × ${oz.toFixed(2)} m)`); } }

// przenikanie obrysów (tylko duże bryły stojące na posadzce tego samego poziomu)
const solid = registry.filter(r => r.fp && !FLAT.has(r.type) && !WALL.has(r.type) && r.y < 0.3 + (r.level ? MEZZ.floorY : 0) && !['plant', 'chair', 'chair_office', 'barstool'].includes(r.type));
for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
  const a = solid[i], b = solid[j];
  if (a.level !== b.level) continue;
  const ox = Math.min(a.fp.x1, b.fp.x1) - Math.max(a.fp.x0, b.fp.x0), oz = Math.min(a.fp.z1, b.fp.z1) - Math.max(a.fp.z0, b.fp.z0);
  if (ox > 0.04 && oz > 0.04) warn(`${a.id} × ${b.id}`, `obrysy nakładają się (${ox.toFixed(2)} × ${oz.toFixed(2)} m)`);
}

const byType = {}; for (const r of registry) byType[r.type] = (byType[r.type] || 0) + 1;
const out = { instances: registry.length, types: Object.keys(byType).length, rooms: ROOMS.length, byType, issues, registry };
if (process.argv.includes('--json')) writeFileSync(process.argv[process.argv.indexOf('--json') + 1], JSON.stringify(out, null, 1));
console.log(`instancje: ${out.instances}, typy: ${out.types}, pomieszczenia/strefy: ${out.rooms}`);
for (const i of issues) console.log(`${i.sev.toUpperCase().padEnd(5)} ${i.id}: ${i.msg}`);
console.log(`problemy: ${issues.filter(i => i.sev === 'error').length} błędów, ${issues.filter(i => i.sev === 'warn').length} ostrzeżeń`);
process.exit(issues.some(i => i.sev === 'error') ? 1 : 0);
