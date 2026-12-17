// ============================================================================
//  RZUT ARCHITEKTONICZNY — nakładka SVG z opisami stref
// ============================================================================
import { HALL, MEZZ, STAIRS, ROOMS, SLEEP, CAPSULES, DOOR_PLAN, BAL_PLAN } from './layout.js';
import { FURNITURE } from './furniture.js';

const PAD = 2;
const SCALE = 18;   // px per metre
const xMin = -10 - PAD, xMax = 10 + PAD;
const zMin = HALL.front - PAD, zMax = HALL.length + PAD;
const W = (xMax - xMin) * SCALE;
const H = (zMax - zMin) * SCALE;

function tx(x) { return (x - xMin) * SCALE; }
function tz(z) { return (zMax - z) * SCALE; }  // flip z so entrance is at bottom

const COLORS = {
  TZ:       { fill: '#1a3a5c', stroke: '#2a6fad', text: '#7ec8f0' },
  GOS:      { fill: '#3a2a1a', stroke: '#c89040', text: '#f0c860' },
  wspólne:  { fill: '#2a2a2a', stroke: '#888', text: '#ccc' },
  rozrywka: { fill: '#2a1a3a', stroke: '#9060c0', text: '#c8a0f0' },
  usługi:   { fill: '#1a2a2a', stroke: '#50a080', text: '#80d0b0' },
  default:  { fill: '#222', stroke: '#666', text: '#aaa' },
};

function roomColor(r) {
  if (r.id === 'strefa_rozrywki') return COLORS.rozrywka;
  if (['relaks', 'lazienka', 'strefa_snu', 'kuchnia_jadalnia', 'zaplecze'].includes(r.id)) return COLORS.usługi;
  if (r.id === 'dzialy_wspolne') return COLORS.wspólne;
  if (r.id === 'open_space') return COLORS.default;
  if (['gabinet_prezesa', 'administracja_hr', 'sala_konferencyjna', 'balkon'].includes(r.id)) return COLORS.wspólne;
  if (r.id.startsWith('boks_')) return COLORS.wspólne;
  return COLORS.default;
}

function area(r) {
  return Math.abs((r.x1 - r.x0) * (r.z1 - r.z0));
}

function furnitureCount(roomId, type) {
  return FURNITURE.filter(f => f.room === roomId && f.type === type).length;
}

function roomDesc(r) {
  const desks = furnitureCount(r.id, 'workstation') + furnitureCount(r.id, 'desk_exec');
  const sofas = furnitureCount(r.id, 'sofa');
  const tables = furnitureCount(r.id, 'table');
  const parts = [];
  if (desks) parts.push(`${desks} biur${desks === 1 ? 'ko' : desks < 5 ? 'ka' : 'ek'}`);
  if (sofas) parts.push(`${sofas} kanap${sofas === 1 ? 'a' : sofas < 5 ? 'y' : ''}`);
  if (tables) parts.push(`${tables} ${tables === 1 ? 'stół' : 'stoły'}`);
  return parts.join(', ');
}

function companyTag(r) {
  const tz = FURNITURE.filter(f => f.room === r.id && f.company === 'TZ').length;
  const gos = FURNITURE.filter(f => f.room === r.id && f.company === 'GOS').length;
  if (tz && !gos) return 'TZ';
  if (gos && !tz) return 'GOS';
  if (tz && gos) return 'TZ + GOS';
  return '';
}

function buildSVG(level) {
  const rooms = ROOMS.filter(r => r.level === level);
  let svg = '';

  // hall outline
  const hw = HALL.width, hf = HALL.front, hl = HALL.length;
  svg += `<rect x="${tx(-hw/2)}" y="${tz(hl)}" width="${hw * SCALE}" height="${(hl - hf) * SCALE}" fill="none" stroke="#555" stroke-width="2" stroke-dasharray="6 3"/>`;

  // rooms
  for (const r of rooms) {
    if (r.id === 'open_space') continue;
    const c = roomColor(r);
    const rw = (r.x1 - r.x0) * SCALE;
    const rh = (r.z1 - r.z0) * SCALE;
    const rx = tx(r.x0);
    const ry = tz(r.z1);
    const a = area(r).toFixed(0);
    svg += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${c.fill}" fill-opacity="0.5" stroke="${c.stroke}" stroke-width="1.5" rx="2"/>`;

    const cx = rx + rw / 2;
    const cy = ry + rh / 2;
    const fontSize = rw < 50 ? 7 : rw < 80 ? 8 : 10;
    svg += `<text x="${cx}" y="${cy - fontSize * 0.5}" text-anchor="middle" fill="${c.text}" font-size="${fontSize}" font-weight="600">${r.name}</text>`;
    svg += `<text x="${cx}" y="${cy + fontSize * 0.6}" text-anchor="middle" fill="${c.text}" font-size="${fontSize - 1}" opacity="0.7">${a} m²</text>`;

    const desc = roomDesc(r);
    if (desc) {
      svg += `<text x="${cx}" y="${cy + fontSize * 1.6}" text-anchor="middle" fill="${c.text}" font-size="${fontSize - 2}" opacity="0.5">${desc}</text>`;
    }
    const tag = companyTag(r);
    if (tag) {
      svg += `<text x="${cx}" y="${ry + fontSize}" text-anchor="middle" fill="${tag.includes('TZ') ? COLORS.TZ.text : COLORS.GOS.text}" font-size="${fontSize - 2}" font-weight="bold">${tag}</text>`;
    }
  }

  // Open space company zones (level 0 only)
  if (level === 0) {
    // TZ zone indicator
    svg += `<text x="${tx(5)}" y="${tz(12)}" text-anchor="middle" fill="${COLORS.TZ.text}" font-size="11" font-weight="bold" opacity="0.4">TRADER'S ZONE</text>`;
    // GOS zone indicator
    svg += `<text x="${tx(-2)}" y="${tz(12)}" text-anchor="middle" fill="${COLORS.GOS.text}" font-size="11" font-weight="bold" opacity="0.4">GO ON [OFF] SHORE</text>`;

    svg += footprints(0) + architecture(0);

    // entrance marker
    svg += `<polygon points="${tx(-1.5)},${tz(HALL.front - 0.5)} ${tx(0)},${tz(HALL.front - 1.8)} ${tx(1.5)},${tz(HALL.front - 0.5)}" fill="none" stroke="#ffd84a" stroke-width="1.5"/>`;
    svg += `<text x="${tx(0)}" y="${tz(HALL.front - 2.2)}" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="bold">WEJŚCIE GŁÓWNE</text>`;
  }

  if (level === 1) svg += footprints(1) + architecture(1);

  // dimension lines
  const dimY = level === 0 ? tz(HALL.front) + 18 : tz(17) + 18;
  svg += `<line x1="${tx(-10)}" y1="${dimY}" x2="${tx(10)}" y2="${dimY}" stroke="#888" stroke-width="0.8" marker-start="url(#arr)" marker-end="url(#arr)"/>`;
  svg += `<text x="${tx(0)}" y="${dimY - 3}" text-anchor="middle" fill="#aaa" font-size="8">20.0 m</text>`;

  const dimX = tx(10) + 14;
  const z0 = level === 0 ? HALL.front : 17;
  const z1 = HALL.length;
  svg += `<line x1="${dimX}" y1="${tz(z0)}" x2="${dimX}" y2="${tz(z1)}" stroke="#888" stroke-width="0.8" marker-start="url(#arr)" marker-end="url(#arr)"/>`;
  svg += `<text x="${dimX + 4}" y="${(tz(z0) + tz(z1)) / 2}" text-anchor="start" fill="#aaa" font-size="8" transform="rotate(-90, ${dimX + 4}, ${(tz(z0) + tz(z1)) / 2})">${(z1 - z0).toFixed(1)} m</text>`;

  // scale bar
  const sbY = tz(HALL.front) + 32;
  const sbX = tx(-10);
  const sbW = 5 * SCALE;
  svg += `<line x1="${sbX}" y1="${sbY}" x2="${sbX + sbW}" y2="${sbY}" stroke="#ccc" stroke-width="1.5"/>`;
  svg += `<line x1="${sbX}" y1="${sbY - 3}" x2="${sbX}" y2="${sbY + 3}" stroke="#ccc" stroke-width="1"/>`;
  svg += `<line x1="${sbX + sbW}" y1="${sbY - 3}" x2="${sbX + sbW}" y2="${sbY + 3}" stroke="#ccc" stroke-width="1"/>`;
  svg += `<text x="${sbX + sbW / 2}" y="${sbY - 5}" text-anchor="middle" fill="#ccc" font-size="8">5 m</text>`;

  // brak strzałki północy: orientacja geograficzna hali nie jest zdefiniowana w modelu

  return svg;
}

// Drzwi (skrzydło + łuk otwarcia), schody (stopnie + strzałka) i balustrady – z tych samych danych, z których buduje się model.
function architecture(level) {
  let o = '';
  for (const d of DOOR_PLAN) {
    if (d.level !== level) continue;
    const n = d.double ? 2 : 1, w = (d.b - d.a) / n, sg = d.swing >= 0 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const hinge = d.a + (d.double && k === 1 ? 2 * w : 0) + (d.double && k === 1 ? -w : 0), la = d.a + k * w, lb = la + w, hx = d.double && k === 1 ? lb : la, ex = d.double && k === 1 ? la : lb;
      const P = (u, v) => d.axis === 'x' ? [tx(u), tz(d.c + v)] : [tx(d.c + v), tz(u)]; // u wzdłuż drzwi, v w głąb (stronę otwarcia)
      const [x0, y0] = P(hx, 0), [x1, y1] = P(hx, sg * w), [x2, y2] = P(ex, 0);
      o += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} A${(w * SCALE).toFixed(1)} ${(w * SCALE).toFixed(1)} 0 0 ${(d.axis === 'x' ? (hx === la ? (sg > 0 ? 0 : 1) : (sg > 0 ? 1 : 0)) : (hx === la ? (sg > 0 ? 1 : 0) : (sg > 0 ? 0 : 1)))} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#d9d3c3" stroke-width="0.7" opacity="0.75"/>`;
    }
  }
  if (level === 0) { // schody: obrys, linie stopni, strzałka w górę
    const { x0, x1, z0, z1, steps } = STAIRS;
    o += `<rect x="${tx(x0)}" y="${tz(z1)}" width="${(x1 - x0) * SCALE}" height="${(z1 - z0) * SCALE}" fill="#3a3a3a" fill-opacity="0.5" stroke="#d9d3c3" stroke-width="0.8"/>`;
    for (let i = 1; i < steps; i++) { const z = z0 + (z1 - z0) * i / steps; o += `<line x1="${tx(x0)}" y1="${tz(z)}" x2="${tx(x1)}" y2="${tz(z)}" stroke="#d9d3c3" stroke-width="0.4" opacity="0.7"/>`; }
    const cx = tx((x0 + x1) / 2); o += `<line x1="${cx}" y1="${tz(z0 + 0.3)}" x2="${cx}" y2="${tz(z1 - 0.4)}" stroke="#ffd84a" stroke-width="1" marker-end="url(#arr)"/><text x="${cx}" y="${tz(z0) + 11}" text-anchor="middle" fill="#ffd84a" font-size="8">W GÓRĘ</text>`;
  }
  if (level === 1) for (const b of BAL_PLAN) { // balustrady krawędzi antresoli
    const [xa, za, xb, zb] = b.axis === 'x' ? [b.a, b.c, b.b, b.c] : [b.c, b.a, b.c, b.b];
    o += `<line x1="${tx(xa)}" y1="${tz(za)}" x2="${tx(xb)}" y2="${tz(zb)}" stroke="#e9b949" stroke-width="2" stroke-dasharray="5 2"/>`;
  }
  return o;
}

// Obrysy mebli (pozycja, wymiary, obrót, typ, pomieszczenie) zamiast kropek; front zaznaczony kreską.
const FP_DEFAULT = { plant: [0.5, 0.5], planter: [1, 0.5], chair_office: [0.55, 0.55], chair: [0.45, 0.45], barstool: [0.4, 0.4], floor_lamp: [0.3, 0.3], bin: [0.3, 0.3], wc: [0.4, 0.6], basin: [0.5, 0.45], hammock: [0.9, 0.9], pouf: [0.6, 0.6] };
function footprints(level) {
  let out = '';
  for (const f of FURNITURE) {
    if (f.type === 'pendant' || f.type === 'sconce' || f.type === 'projector' || f.type === 'sign' || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
    const room = ROOMS.find(rm => rm.id === f.room);
    if (!room || room.level !== level) continue;
    const dflt = FP_DEFAULT[f.type] || [0.4, 0.4];
    const w = Number.isFinite(f.w) ? f.w : dflt[0], d = Number.isFinite(f.d) ? f.d : dflt[1];
    const col = level === 1 ? '#9060c0' : f.company === 'TZ' ? '#2a6fad' : f.company === 'GOS' ? '#c89040' : '#7a7a7a';
    const rot = Number.isFinite(f.rot) ? f.rot : 0, pw = w * SCALE, pd = d * SCALE;
    // front mebla = lokalne +z => na planie (z w górę) po obrocie 0 front jest skierowany w dół (do wejścia)
    out += `<g transform="translate(${tx(f.x).toFixed(1)} ${tz(f.z).toFixed(1)}) rotate(${-rot})"><title>${f.id} · ${f.type} · ${room.name} · ${w.toFixed(2)}×${d.toFixed(2)} m · obrót ${rot}°</title>` +
      `<rect x="${(-pw / 2).toFixed(1)}" y="${(-pd / 2).toFixed(1)}" width="${pw.toFixed(1)}" height="${pd.toFixed(1)}" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="0.7"/>` +
      `<line x1="${(-pw * 0.25).toFixed(1)}" y1="${(pd / 2).toFixed(1)}" x2="${(pw * 0.25).toFixed(1)}" y2="${(pd / 2).toFixed(1)}" stroke="#fff" stroke-width="1.2" opacity="0.8"/></g>`;
  }
  return out;
}

function buildLegend(level) {
  const rooms = ROOMS.filter(r => r.level === level && r.id !== 'open_space');
  let html = '<table>';
  for (const r of rooms) {
    const c = roomColor(r);
    const a = area(r).toFixed(0);
    const desc = roomDesc(r);
    const tag = companyTag(r);
    html += `<tr>
      <td><span class="dot" style="background:${c.stroke}"></span></td>
      <td class="ln">${r.name}</td>
      <td class="la">${a} m²</td>
      <td class="ld">${[tag, desc].filter(Boolean).join(' · ')}</td>
    </tr>`;
  }
  html += '</table><p class="plan-note" style="font-size:11px;opacity:.65;margin-top:8px">Powierzchnie są orientacyjne (geometria prostokątów w modelu), nie są certyfikowane. Obrysy mebli: prostokąt = wymiary w ×d, biała kreska = front. Drzwi: skrzydło i łuk otwarcia (schematycznie), schody ze strzałką, żółta przerywana linia = balustrada. Kierunki świata nie są zdefiniowane.</p>';
  return html;
}

export function openPlan() {
  if (document.getElementById('plan-overlay')) {
    document.getElementById('plan-overlay').remove();
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'plan-overlay';
  overlay.innerHTML = `
    <div class="plan-header">
      <h2>BARB GROUP — Rzut architektoniczny</h2>
      <div class="plan-tabs">
        <button class="plan-tab active" data-level="0">Parter</button>
        <button class="plan-tab" data-level="1">Antresola</button>
      </div>
      <button class="plan-close" aria-label="Zamknij">✕</button>
    </div>
    <div class="plan-body">
      <div class="plan-svg-wrap">
        <svg id="plan-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
          <defs>
            <marker id="arr" markerWidth="6" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0,0 L6,2 L0,4" fill="#888"/></marker>
          </defs>
          <rect width="${W}" height="${H}" fill="#111"/>
          ${buildSVG(0)}
        </svg>
      </div>
      <div class="plan-legend" id="plan-legend">
        <h3>Legenda — Parter</h3>
        ${buildLegend(0)}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('.plan-close').onclick = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  for (const btn of overlay.querySelectorAll('.plan-tab')) {
    btn.onclick = () => {
      for (const b of overlay.querySelectorAll('.plan-tab')) b.classList.remove('active');
      btn.classList.add('active');
      const lvl = +btn.dataset.level;
      const svg = overlay.querySelector('#plan-svg');
      svg.innerHTML = `
        <defs><marker id="arr" markerWidth="6" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0,0 L6,2 L0,4" fill="#888"/></marker></defs>
        <rect width="${W}" height="${H}" fill="#111"/>
        ${buildSVG(lvl)}
      `;
      const legend = overlay.querySelector('#plan-legend');
      legend.innerHTML = `<h3>Legenda — ${lvl === 0 ? 'Parter' : 'Antresola'}</h3>${buildLegend(lvl)}`;
    };
  }
}
