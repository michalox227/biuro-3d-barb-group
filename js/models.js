// ============================================================================
//  BIBLIOTEKA MEBLI (proceduralne modele). Każdy model: początek = środek rzutu na
//  wysokości spodu, front (strona użytkownika) w stronę +Z three.js = w stronę wejścia.
//  Typy: patrz BUILDERS na końcu pliku. Wymiary w metrach (w szer., d głęb., h wys.).
// ============================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let C = null; // kontekst: { rbox, M, tex, rng, std }
const cache = {};
const mat = (key, make) => cache[key] || (cache[key] = make());

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function R(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- materiały mebli
const MAT = {
  walnut: () => C.M.wood,
  oak: () => C.M.oak,
  steel: () => C.M.steel,
  black: () => mat('black', () => new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.45, metalness: 0.35 })),
  matte: () => mat('matte', () => new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.8 })),
  chrome: () => mat('chrome', () => new THREE.MeshStandardMaterial({ color: 0xd8dade, roughness: 0.18, metalness: 1 })),
  brass: () => mat('brass', () => new THREE.MeshStandardMaterial({ color: 0xb58d4f, roughness: 0.3, metalness: 1 })),
  mesh: () => mat('meshfab', () => new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9, transparent: true, opacity: 0.92 })),
  fabric: () => mat('fabric', () => new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 1 })),
  cognac: () => mat('cognac', () => new THREE.MeshStandardMaterial({ color: 0xc07030, roughness: 0.65, metalness: 0.05 })),
  stone: () => mat('stone', () => new THREE.MeshStandardMaterial({ color: 0x222325, roughness: 0.25, metalness: 0.1 })),
  ceramic: () => mat('ceramic', () => new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.15 })),
  linen: () => mat('linen', () => new THREE.MeshStandardMaterial({ color: 0xdedbd3, roughness: 0.95 })),
  blanket: () => mat('blanket', () => new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1 })),
  cloth: () => mat('cloth', () => new THREE.MeshStandardMaterial({ color: 0x1f4a35, roughness: 1 })),
  leaf: () => mat('leaf', () => new THREE.MeshStandardMaterial({ color: 0x1f3a1c, roughness: 0.75, flatShading: true })),
  leaf2: () => mat('leaf2', () => new THREE.MeshStandardMaterial({ color: 0x2a4a24, roughness: 0.75, flatShading: true })),
  soil: () => mat('soil', () => new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 })),
  glow: () => mat('glow', () => new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd6a0, emissiveIntensity: 2.4 })),
  led: () => mat('ledg', () => new THREE.MeshStandardMaterial({ color: 0x113311, emissive: 0x33ff88, emissiveIntensity: 1.5 })),
  leather: () => mat('leather', () => {
    const t = canvasTex(256, 256, (g, s) => {
      g.fillStyle = '#4a2616'; g.fillRect(0, 0, s, s);
      const r = R(5); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,8,4' : '140,80,50'},${r() * .12})`; g.fillRect(r() * s, r() * s, 2, 2); }
      g.strokeStyle = 'rgba(20,8,3,.55)'; g.lineWidth = 3; const k = s / 4;
      for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k + s, s); g.stroke(); g.beginPath(); g.moveTo(i * k + s, 0); g.lineTo(i * k, s); g.stroke(); }
      g.fillStyle = 'rgba(10,4,2,.9)'; for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) { g.beginPath(); g.arc(x * k, y * k, 5, 0, 7); g.fill(); }
    });
    t.repeat.set(3, 1.2);
    return new THREE.MeshPhysicalMaterial({ map: t, bumpMap: t, bumpScale: 3, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.45 });
  }),
  leatherPlain: () => mat('leatherPlain', () => new THREE.MeshPhysicalMaterial({ color: 0x3f2015, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5 })),
};

// ---------------------------------------------------------------- ekrany (tekstury)
const SCREENS = {};
function screenMat(kind, seed = 1) {
  const key = kind + seed;
  if (SCREENS[key]) return SCREENS[key];
  const t = canvasTex(320, 180, (g, w, h) => {
    const r = R(seed * 31 + kind.length);
    g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h);
    if (kind === 'chart') {
      g.strokeStyle = 'rgba(90,110,130,.25)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      let p = h * (0.4 + r() * 0.2);
      for (let x = 6; x < w - 40; x += 7) {
        const o = p; p += (r() - 0.5) * 14; p = Math.max(20, Math.min(h - 25, p));
        const up = p < o; g.fillStyle = g.strokeStyle = up ? '#2fd07a' : '#ff4d5a';
        g.beginPath(); g.moveTo(x + 2, Math.min(o, p) - r() * 8); g.lineTo(x + 2, Math.max(o, p) + r() * 8); g.stroke();
        g.fillRect(x, Math.min(o, p), 5, Math.max(2, Math.abs(p - o)));
      }
      g.fillStyle = '#16202b'; g.fillRect(w - 36, 0, 36, h);
      for (let y = 6; y < h; y += 9) { g.fillStyle = r() < .5 ? '#2fd07a' : '#ff4d5a'; g.fillRect(w - 32, y, 10 + r() * 18, 4); }
      g.fillStyle = '#e9b949'; g.fillRect(0, 0, w, 3);
    } else if (kind === 'table') {
      for (let y = 4; y < h; y += 11) for (let x = 4; x < w; x += 64) { g.fillStyle = ['#8fa3b8', '#2fd07a', '#ff4d5a', '#d6dde4'][Math.floor(r() * 4)]; g.fillRect(x, y, 20 + r() * 34, 5); }
    } else if (kind === 'dash') {
      g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#12355b'; g.fillRect(0, 0, 54, h); g.fillStyle = '#e8792b'; g.fillRect(0, 0, w, 18);
      for (let i = 0; i < 3; i++) { g.fillStyle = '#ffffff'; g.fillRect(64 + i * 84, 28, 76, 44); g.fillStyle = '#12355b'; g.fillRect(70 + i * 84, 52, 30 + r() * 30, 8); }
      for (let i = 0; i < 6; i++) { g.fillStyle = '#d9d4cc'; g.fillRect(64, 84 + i * 15, w - 74, 10); g.fillStyle = '#e8792b'; g.fillRect(64, 84 + i * 15, 8, 10); }
    } else if (kind === 'code') {
      for (let y = 6; y < h; y += 9) { let x = 6 + Math.floor(r() * 4) * 12; while (x < w - 20 && r() < 0.85) { const l = 10 + r() * 40; g.fillStyle = ['#7aa2f7', '#9ece6a', '#e0af68', '#c0caf5', '#bb9af7'][Math.floor(r() * 5)]; g.fillRect(x, y, l, 4); x += l + 6; } }
    } else if (kind === 'video') {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d3557'); gr.addColorStop(.5, '#2a6f97'); gr.addColorStop(1, '#e09f3e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h * 0.72, w, h * 0.28); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText('LIVE', 14, h - 18);
    } else if (kind === 'game') {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1c2e'); gr.addColorStop(1, '#3b1f4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5a7d3a'; g.fillRect(0, h * 0.7, w, h * 0.3); g.fillStyle = '#e9e2d0'; g.beginPath(); g.arc(w * 0.75, h * 0.3, 18, 0, 7); g.fill();
    } else if (kind === 'off') { g.fillStyle = '#060708'; g.fillRect(0, 0, w, h); }
  });
  return (SCREENS[key] = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: kind === 'off' ? 0 : 0.9, roughness: 0.25, metalness: 0.1 }));
}
function signMat(text, sub, accent, o = {}) {
  const key = 'sign' + text + (sub || '');
  return mat(key, () => {
    const t = canvasTex(1024, 160, (g, w, h) => {
      g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h);
      const cx = o.icon ? w / 2 + 110 : w / 2;
      g.fillStyle = accent; g.font = `800 ${o.size ?? 88}px Manrope, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.spacing) g.letterSpacing = o.spacing;
      g.fillText(text, cx, sub ? h * (o.subSize ? 0.36 : 0.42) : h / 2); g.letterSpacing = '0px';
      if (sub) { g.fillStyle = o.subColor ?? '#b9b2a6'; g.font = `700 ${o.subSize ?? 26}px Manrope, Arial, sans-serif`; g.fillText(sub, cx, h * (o.subSize ? 0.8 : 0.84)); }
      if (o.icon === 'helmet') { const x = 95, y = h * 0.62; g.fillStyle = '#f2c200'; g.beginPath(); g.arc(x, y, 52, Math.PI, 0); g.fill(); g.fillRect(x - 74, y - 4, 148, 14); g.fillStyle = '#0d0e10'; g.fillRect(x - 6, y - 52, 12, 46); }
    });
    return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.0, roughness: 0.4 });
  });
}
function rugMat(seed, tone) {
  return mat('rug' + seed + tone, () => {
    const t = canvasTex(512, 512, (g, s) => {
      const r = R(seed);
      const pal = tone === 'warm' ? ['#5b4537', '#6d5444', '#46342a', '#8a6f58'] : ['#2f3236', '#3b3e42', '#25272a', '#55575a'];
      g.fillStyle = pal[0]; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 9000; i++) { g.fillStyle = pal[Math.floor(r() * 4)]; g.globalAlpha = 0.25; g.fillRect(r() * s, r() * s, 3, 2); }
      g.globalAlpha = 0.6; g.strokeStyle = pal[3]; g.lineWidth = 10; g.strokeRect(22, 22, s - 44, s - 44); g.lineWidth = 3; g.strokeRect(46, 46, s - 92, s - 92);
      g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.22, s * 0.16, 0, 0, 7); g.stroke();
      g.globalAlpha = 0.35; for (let i = 0; i < 40; i++) { g.fillStyle = pal[3]; g.beginPath(); g.arc(s / 2 + (r() - .5) * s * .35, s / 2 + (r() - .5) * s * .25, 4 + r() * 8, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  });
}

// ---------------------------------------------------------------- prymitywy
const B = (g, x0, x1, y0, y1, z0, z1, m) => C.rbox(g, x0, x1, y0, y1, z0, z1, m);
// zaokrąglony prostopadłościan (bardziej realistyczne krawędzie tapicerki, blatów)
// segmenty dobrane do promienia zaokrąglenia: małe promienie (≤2 cm) nie wymagają gładkich narożników (3 seg = 588 trójkątów, 1 seg = 108)
const RB_CACHE = new Map();
function RB_GEO(w, h, d, r) { const seg = r <= 0.02 ? 1 : r <= 0.05 ? 2 : 3, k = [w, h, d, r].map(v => v.toFixed(4)).join('_'); if (!RB_CACHE.has(k)) RB_CACHE.set(k, new RoundedBoxGeometry(w, h, d, seg, r)); return RB_CACHE.get(k); }
function RB(g, x0, x1, y0, y1, z0, z1, m, r = 0.03) {
  const o = new THREE.Mesh(RB_GEO(x1 - x0, y1 - y0, z1 - z0, r), m);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
function cyl(g, r0, r1, h, x, y, z, m, seg = 16, rotX = 0, rotZ = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); o.rotation.x = rotX; o.rotation.z = rotZ; o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
function screen(g, w, h, x, y, z, kind, seed, rotY = 0) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = rotY; g.add(s);
  B(s, -w / 2, w / 2, -h / 2, h / 2, -0.025, 0, MAT.black());
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), screenMat(kind, seed)); p.position.z = 0.002; s.add(p);
  return s;
}

// ---------------------------------------------------------------- meble
function desk(g, w, d, h, top = MAT.walnut()) {
  RB(g, -w / 2, w / 2, h - 0.035, h, -d / 2, d / 2, top, 0.012);
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.08);
    B(g, x - 0.025, x + 0.025, 0, h - 0.035, -d / 2 + 0.05, -d / 2 + 0.1, MAT.black());
    B(g, x - 0.025, x + 0.025, 0, h - 0.035, d / 2 - 0.1, d / 2 - 0.05, MAT.black());
    B(g, x - 0.025, x + 0.025, 0, 0.04, -d / 2 + 0.05, d / 2 - 0.05, MAT.black());
    B(g, x - 0.025, x + 0.025, h - 0.09, h - 0.035, -d / 2 + 0.05, d / 2 - 0.05, MAT.black());
  }
  B(g, -w / 2 + 0.1, w / 2 - 0.1, h - 0.35, h - 0.05, -d / 2 + 0.04, -d / 2 + 0.06, MAT.black());
  B(g, -w / 2 + 0.25, w / 2 - 0.25, h - 0.115, h - 0.095, -d / 2 + 0.08, -d / 2 + 0.2, MAT.mesh()); // kanał kablowy pod blatem (siatka)
  cyl(g, 0.03, 0.03, 0.004, w / 2 - 0.14, h + 0.002, -d / 2 + 0.09, MAT.black(), 10); // przelotka kablowa w blacie
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.016, 0.016, 0.012, sx * (w / 2 - 0.08), 0.006, sz * (d / 2 - 0.075), MAT.matte(), 6); // stopki poziomujące
}
function officeChair(g, x, z, rotY, exec = false) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rotY; g.add(c);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; const leg = B(c, 0, 0.3, 0.06, 0.09, -0.02, 0.02, MAT.chrome()); leg.geometry.translate(0.15, 0, 0); leg.position.set(0, 0.075, 0); leg.rotation.y = a; cyl(c, 0.025, 0.025, 0.04, Math.cos(a) * 0.3, 0.03, -Math.sin(a) * 0.3, MAT.black(), 8, Math.PI / 2); }
  cyl(c, 0.025, 0.03, 0.36, 0, 0.27, 0, MAT.chrome());
  const seatM = exec ? MAT.leatherPlain() : MAT.cognac();
  RB(c, -0.26, 0.26, 0.43, 0.52, -0.24, 0.27, seatM, 0.04);
  B(c, -0.1, 0.1, 0.4, 0.43, -0.12, 0.1, MAT.black()); cyl(c, 0.006, 0.006, 0.14, 0.14, 0.41, 0.0, MAT.black(), 5, 0, Math.PI / 2); // mechanizm kołyski + dźwignia
  B(c, -0.003, 0.003, 0.62, exec ? 1.2 : 1.08, -0.245, -0.238, MAT.black()); // szew oparcia
  RB(c, -0.24, 0.24, exec ? 0.58 : 0.6, exec ? 1.25 : 1.12, -0.31, -0.24, exec ? MAT.leatherPlain() : MAT.mesh(), exec ? 0.05 : 0.03);
  B(c, -0.25, 0.25, exec ? 0.55 : 0.58, exec ? 1.27 : 1.14, -0.31, -0.29, MAT.black());
  for (const sx of [-1, 1]) { B(c, sx * 0.27 - 0.02, sx * 0.27 + 0.02, 0.52, 0.7, -0.15, 0.1, MAT.black()); B(c, sx * 0.27 - 0.035, sx * 0.27 + 0.035, 0.7, 0.72, -0.18, 0.15, MAT.black()); }
}
function diningChair(g, x, z, rotY) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rotY; g.add(c);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(c, sx * 0.2 - 0.015, sx * 0.2 + 0.015, 0, 0.45, sz * 0.2 - 0.015, sz * 0.2 + 0.015, MAT.black());
  for (const sz of [-1, 1]) B(c, -0.2, 0.2, 0.18, 0.2, sz * 0.2 - 0.008, sz * 0.2 + 0.008, MAT.black()); // poprzeczki
  RB(c, -0.23, 0.23, 0.43, 0.5, -0.23, 0.23, MAT.leatherPlain(), 0.025);
  RB(c, -0.22, 0.22, 0.55, 0.86, -0.245, -0.195, MAT.leatherPlain(), 0.02);
  for (const sx of [-1, 1]) B(c, sx * 0.2 - 0.012, sx * 0.2 + 0.012, 0.45, 0.86, -0.23, -0.2, MAT.black());
}
const KEYS_MAT = () => mat('keys', () => { const t = canvasTex(256, 80, (c, w, h) => { c.fillStyle = '#0c0d0f'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2c30'; const rows = [14, 14, 13, 12, 6]; rows.forEach((n, j) => { const kw = (w - 8) / n; for (let i = 0; i < n; i++) { let x = 4 + i * kw, ww = kw - 2; if (j === 4) { if (i === 2) ww = kw * 3.2; else if (i > 2) x += kw * 2.2; } c.fillRect(x, 4 + j * 14.4, ww, 12); } }); }); t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); });
function monitors(g, cols, rows, deskD, deskH, size = 0.62, seed = 1, kinds = ['chart', 'table', 'chart', 'chart', 'table', 'chart']) {
  const hgt = size * 0.58, z = -deskD / 2 + 0.2;
  cyl(g, 0.12, 0.14, 0.02, 0, deskH + 0.01, z, MAT.black());
  const poleH = 0.18 + rows * (hgt + 0.02);
  cyl(g, 0.02, 0.02, poleH, 0, deskH + poleH / 2, z - 0.05, MAT.black());
  let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const off = c - (cols - 1) / 2, ang = cols > 2 ? -off * 0.28 : -off * 0.12;
    const x = Math.sin(-ang) * 0 + off * (size + 0.01) * Math.cos(ang * 0.5), zz = z + Math.abs(off) * size * Math.sin(Math.abs(ang)) * 0.6;
    screen(g, size, hgt, x, deskH + 0.2 + hgt / 2 + r * (hgt + 0.02), zz, kinds[k % kinds.length], seed * 7 + k, ang); k++;
  }
}
function chesterfield(g, w, d, h = 0.78) {
  const L = MAT.leather(), arm = 0.2, seatH = 0.44;
  B(g, -w / 2 + 0.03, w / 2 - 0.03, 0.06, seatH - 0.12, -d / 2 + 0.05, d / 2 - 0.02, L);
  const nc = Math.max(1, Math.round((w - 2 * arm) / 0.75));
  for (let i = 0; i < nc; i++) { const a = -w / 2 + arm + (w - 2 * arm) * i / nc, b = -w / 2 + arm + (w - 2 * arm) * (i + 1) / nc; RB(g, a + 0.005, b - 0.005, seatH - 0.13, seatH + 0.02, -d / 2 + 0.24, d / 2 - 0.02, MAT.leatherPlain(), 0.06); }
  RB(g, -w / 2 + 0.05, w / 2 - 0.05, seatH - 0.12, h, -d / 2, -d / 2 + 0.25, L, 0.06);
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - arm / 2);
    RB(g, x - arm / 2, x + arm / 2, 0.06, h - 0.1, -d / 2, d / 2, L, 0.05);
    cyl(g, 0.11, 0.11, d, x, h - 0.12, 0, MAT.leatherPlain(), 16, Math.PI / 2);
  }
  cyl(g, 0.11, 0.11, w - 0.1, 0, h - 0.04, -d / 2 + 0.12, MAT.leatherPlain(), 16, 0, Math.PI / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.025, 0.02, 0.06, sx * (w / 2 - 0.08), 0.03, sz * (d / 2 - 0.08), MAT.walnut(), 8);
  tufting(g, -w / 2 + arm + 0.08, w / 2 - arm - 0.08, seatH + 0.02, h - 0.1, -d / 2 + 0.255);
}
function tufting(g, x0, x1, y0, y1, z) { // pikowanie oparcia: guziki w układzie rombowym + zagłębienia (ciemne pierścienie)
  const nx = Math.max(2, Math.round((x1 - x0) / 0.16)), rows = Math.max(2, Math.round((y1 - y0) / 0.13));
  const bm = MAT.brass();
  for (let j = 0; j < rows; j++) for (let i = 0; i < nx + (j % 2 ? -1 : 0); i++) {
    const x = x0 + (x1 - x0) * (i + (j % 2 ? 0.5 : 0) + (j % 2 ? 0 : 0)) / Math.max(1, nx - 1), y = y0 + (y1 - y0) * (j + 0.5) / rows;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), bm); b.position.set(x, y, z); b.userData.detail = true; g.add(b);
  }
  for (let j = 1; j < rows; j++) { const y = y0 + (y1 - y0) * j / rows; const l = B(g, x0, x1, y - 0.003, y + 0.003, z - 0.006, z - 0.002, MAT.black()); l.castShadow = false; }
}
function armchairModel(g, w, d, h = 0.84) { // fotel klubowy: jedna poduszka, wysokie skrzydła oparcia, niższe i szersze podłokietniki
  const L = MAT.leather(), LP = MAT.leatherPlain(), seatH = 0.44, arm = 0.17;
  RB(g, -w / 2 + 0.04, w / 2 - 0.04, 0.1, seatH - 0.1, -d / 2 + 0.06, d / 2 - 0.02, L, 0.05);
  RB(g, -w / 2 + arm + 0.01, w / 2 - arm - 0.01, seatH - 0.1, seatH + 0.03, -d / 2 + 0.2, d / 2 - 0.02, LP, 0.07);
  RB(g, -w / 2 + 0.06, w / 2 - 0.06, seatH - 0.1, h, -d / 2, -d / 2 + 0.22, L, 0.08);
  for (const sx of [-1, 1]) { const x = sx * (w / 2 - arm / 2); RB(g, x - arm / 2, x + arm / 2, 0.1, h - 0.22, -d / 2 + 0.04, d / 2, L, 0.06); cyl(g, 0.085, 0.085, d - 0.1, x, h - 0.2, 0.0, LP, 16, Math.PI / 2); RB(g, x - arm / 2 * 0.9, x + arm / 2 * 0.9, h - 0.3, h + 0.02, -d / 2 + 0.01, -d / 2 + 0.2, L, 0.06); }
  tufting(g, -w / 2 + arm + 0.08, w / 2 - arm - 0.08, seatH + 0.06, h - 0.1, -d / 2 + 0.225);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.028, 0.018, 0.1, sx * (w / 2 - 0.09), 0.05, sz * (d / 2 - 0.09), MAT.walnut(), 8);
}
function tableWithChairs(g, f) {
  const { w, d, h = 0.75 } = f, round = f.round;
  if (round) { cyl(g, w / 2, w / 2, 0.04, 0, h - 0.02, 0, MAT.walnut(), 32); cyl(g, 0.05, 0.05, h - 0.04, 0, (h - 0.04) / 2, 0, MAT.black()); cyl(g, 0.28, 0.3, 0.03, 0, 0.015, 0, MAT.black(), 24); }
  else {
    B(g, -w / 2, w / 2, h - 0.04, h, -d / 2, d / 2, f.top === 'stone' ? MAT.stone() : MAT.walnut());
    const inset = Math.min(0.5, w * 0.15);
    for (const sx of [-1, 1]) { B(g, sx * (w / 2 - inset) - 0.04, sx * (w / 2 - inset) + 0.04, 0, h - 0.04, -d / 2 + 0.12, d / 2 - 0.12, MAT.black()); }
    B(g, -w / 2 + inset, w / 2 - inset, h - 0.12, h - 0.04, -0.03, 0.03, MAT.black());
  }
  const seat = f.chair === 'office' ? officeChair : diningChair;
  const long = f.seats ?? 0, ends = f.ends ?? 0;
  const alongX = w >= d;
  const L = alongX ? w : d, S = alongX ? d : w;
  for (let i = 0; i < long; i++) {
    const p = -L / 2 + L * (i + 0.5) / long;
    for (const side of [-1, 1]) {
      const off = side * (S / 2 + 0.32);
      if (alongX) seat(g, p, off, side > 0 ? 0 : Math.PI); else seat(g, off, p, side > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
  }
  for (let e = 0; e < ends; e++) {
    const side = e === 0 ? 1 : -1, off = side * (L / 2 + 0.32);
    if (alongX) seat(g, off, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2); else seat(g, 0, off, side > 0 ? 0 : Math.PI);
  }
  if (round && f.chairsAround) for (let i = 0; i < f.chairsAround; i++) { const a = i * Math.PI * 2 / f.chairsAround; seat(g, Math.sin(a) * (w / 2 + 0.3), Math.cos(a) * (w / 2 + 0.3), a); }
}
const LEAF_GEOS = {};
function leafGeo(len, wid, bend = 0.25) { // liść z krzywej Béziera, lekko wygięty wzdłuż osi (cache wg wymiarów)
  const k = `${len.toFixed(3)}_${wid.toFixed(3)}_${bend}`; if (LEAF_GEOS[k]) return LEAF_GEOS[k];
  const sh = new THREE.Shape(); sh.moveTo(0, 0);
  sh.bezierCurveTo(wid * 0.95, len * 0.22, wid * 0.7, len * 0.72, 0, len); sh.bezierCurveTo(-wid * 0.7, len * 0.72, -wid * 0.95, len * 0.22, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 3), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / len; p.setZ(i, bend * len * y * y - Math.abs(p.getX(i)) * 0.25); }
  geo.computeVertexNormals(); return (LEAF_GEOS[k] = geo);
}
const LEAFM = [0x1f4a22, 0x2a5a2a, 0x18381b, 0x3a6a2c].map((c, i) => () => mat('plantleaf' + i, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, side: THREE.DoubleSide })));
function leaf(g, geo, mi, x, y, z, rx, ry, rz) { const m = new THREE.Mesh(geo, LEAFM[mi]()); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); m.castShadow = true; g.add(m); return m; }
function stem(g, pts, r0, r1, mt) { // gałązka jako rurka po krzywej
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 1, 5), mt); // promień skalowany niżej
  const pos = m.geometry.attributes.position, nrm = m.geometry.attributes.normal;
  for (let i = 0; i < pos.count; i++) { const u = Math.floor(i / 6) / 8; const c = curve.getPoint(Math.min(1, u)); const rr = r0 + (r1 - r0) * u; pos.setXYZ(i, c.x + nrm.getX(i) * rr, c.y + nrm.getY(i) * rr, c.z + nrm.getZ(i) * rr); }
  m.geometry.computeVertexNormals(); m.castShadow = true; g.add(m); return curve;
}
function plant(g, w, h, seed = 1) {
  const r = R(seed * 13), kind = Math.abs(Math.floor(seed)) % 3;
  const pr = w / 2 * 0.75, ph = Math.min(0.55, h * 0.3);
  cyl(g, pr, pr * 0.8, ph, 0, ph / 2, 0, MAT.matte(), 24);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(pr, 0.012, 6, 28), MAT.matte()); rim.rotation.x = Math.PI / 2; rim.position.y = ph; g.add(rim);
  cyl(g, pr * 0.93, pr * 0.93, 0.02, 0, ph - 0.03, 0, MAT.soil(), 24);
  const top = h - ph, wood = MAT.soil();
  if (kind === 0) { // figowiec: pień, rozgałęzienia, szerokie liście
    const lean = (r() - 0.5) * 0.1;
    stem(g, [[0, ph, 0], [lean, ph + top * 0.35, 0], [lean * 1.6, ph + top * 0.7, 0]], 0.03, 0.015, wood);
    const nb = 5;
    for (let b = 0; b < nb; b++) {
      const a = b / nb * Math.PI * 2 + r(), y0 = ph + top * (0.45 + 0.1 * b / nb), reach = w * (0.28 + r() * 0.2);
      stem(g, [[lean, y0, 0], [Math.cos(a) * reach * 0.6, y0 + top * 0.12, Math.sin(a) * reach * 0.6], [Math.cos(a) * reach, y0 + top * 0.2, Math.sin(a) * reach]], 0.012, 0.006, wood);
      for (let k = 0; k < 7; k++) { const t = 0.3 + k * 0.1, aa = a + (r() - 0.5) * 1.6; const L = 0.16 + r() * 0.09;
        leaf(g, leafGeo(L, L * 0.45), (b + k) % 4, Math.cos(a) * reach * t, y0 + top * 0.2 * t, Math.sin(a) * reach * t, -0.5 - r() * 0.6, -aa + Math.PI / 2, 0); }
    }
    for (let k = 0; k < 6; k++) { const aa = r() * 6.28, L = 0.2; leaf(g, leafGeo(L, L * 0.45), k % 4, lean * 1.6 + Math.cos(aa) * 0.04, ph + top * 0.72, Math.sin(aa) * 0.04, -0.9, -aa + Math.PI / 2, 0); }
  } else if (kind === 1) { // sansewieria / strelicja: sztywne pionowe liście z pierwszego planu
    const n = 12 + Math.floor(top * 6);
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rad = pr * 0.55 * Math.sqrt(r()), L = top * (0.55 + r() * 0.45);
      leaf(g, leafGeo(L, 0.045 + r() * 0.025, 0.18), i % 4 === 3 ? 1 : (i % 2 ? 0 : 2), Math.cos(a) * rad, ph - 0.02, Math.sin(a) * rad, -(0.06 + r() * 0.22), -a + Math.PI / 2, 0); }
  } else { // areka: łukowate ogonki z listkami po obu stronach
    const n = 7;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * 0.4, len = top * (0.8 + r() * 0.25), out = w * (0.32 + r() * 0.15);
      const pts = [[0, ph, 0], [Math.cos(a) * out * 0.35, ph + len * 0.55, Math.sin(a) * out * 0.35], [Math.cos(a) * out * 0.85, ph + len * 0.88, Math.sin(a) * out * 0.85], [Math.cos(a) * out * 1.15, ph + len * 0.86, Math.sin(a) * out * 1.15]];
      const cv = stem(g, pts, 0.009, 0.004, MAT.leaf2());
      for (let k = 0; k < 9; k++) { const t = 0.35 + k * 0.07, p = cv.getPoint(Math.min(1, t)); for (const sd of [-1, 1]) leaf(g, leafGeo(0.2 - k * 0.008, 0.028, 0.1), (i + k) % 4, p.x, p.y, p.z, -0.2, -a + Math.PI / 2 + sd * 1.15, sd * 0.5); }
    }
  }
}
function shelfUnit(g, w, d, h, books = true, seed = 3) {
  const r = R(seed), n = Math.max(3, Math.round(h / 0.38));
  for (const sx of [-1, 1]) B(g, sx * w / 2 - 0.02 * sx - 0.02, sx * w / 2 - 0.02 * sx + 0.02, 0, h, -d / 2, d / 2, MAT.black());
  for (let i = 0; i <= n; i++) {
    const y = i * (h - 0.03) / n; B(g, -w / 2, w / 2, y, y + 0.03, -d / 2, d / 2, MAT.walnut());
    if (books && i < n) { let x = -w / 2 + 0.06; while (x < w / 2 - 0.12) { const bw = 0.025 + r() * 0.04, bh = 0.2 + r() * 0.12; if (r() < 0.8) B(g, x, x + bw, y + 0.03, y + 0.03 + bh, -d / 2 + 0.04, d / 2 - 0.06, mat('book' + Math.floor(r() * 5), () => new THREE.MeshStandardMaterial({ color: [0x2b2723, 0x4a3a2b, 0x1f2a33, 0x6a5a45, 0x3a1f1a][Math.floor(Math.random() * 5)], roughness: .8 }))); x += bw + (r() < 0.1 ? 0.2 : 0.004); } }
  }
}
function cabinet(g, w, d, h, doors = 2) {
  B(g, -w / 2, w / 2, 0.06, h, -d / 2, d / 2, MAT.walnut());
  B(g, -w / 2 + 0.03, w / 2 - 0.03, 0, 0.06, -d / 2 + 0.03, d / 2 - 0.05, MAT.black());
  for (let i = 1; i < doors; i++) { const x = -w / 2 + w * i / doors; B(g, x - 0.003, x + 0.003, 0.08, h - 0.02, d / 2, d / 2 + 0.002, MAT.black()); }
  for (let i = 0; i < doors; i++) { const x = -w / 2 + w * (i + 0.5) / doors; B(g, x - 0.1, x + 0.1, h - 0.08, h - 0.065, d / 2, d / 2 + 0.02, MAT.brass()); }
}
function kitchen(g, w, d, h) {
  const tall = 0.65;
  // słupek lodówki + piekarnika po prawej
  B(g, w / 2 - tall, w / 2, 0, 2.25, -d / 2, d / 2, MAT.walnut());
  B(g, w / 2 - tall + 0.01, w / 2 - 0.01, 1.05, 1.07, d / 2, d / 2 + 0.005, MAT.black());
  B(g, w / 2 - tall + 0.05, w / 2 - 0.05, 0.75, 0.98, d / 2, d / 2 + 0.01, MAT.black());
  // szafki dolne
  B(g, -w / 2, w / 2 - tall, 0.1, h - 0.04, -d / 2, d / 2 - 0.02, MAT.walnut());
  B(g, -w / 2, w / 2 - tall, 0, 0.1, -d / 2, d / 2 - 0.08, MAT.black());
  B(g, -w / 2, w / 2 - tall, h - 0.04, h, -d / 2, d / 2, MAT.stone());
  const n = Math.round((w - tall) / 0.6);
  for (let i = 1; i < n; i++) { const x = -w / 2 + (w - tall) * i / n; B(g, x - 0.003, x + 0.003, 0.12, h - 0.06, d / 2 - 0.02, d / 2 - 0.015, MAT.black()); }
  B(g, -w / 2 + 0.35, -w / 2 + 0.95, h - 0.002, h + 0.002, -0.2, 0.2, MAT.black()); // zlew
  cyl(g, 0.012, 0.012, 0.3, -w / 2 + 0.65, h + 0.15, -d / 2 + 0.1, MAT.chrome());
  B(g, 0.1, 0.7, h, h + 0.006, -0.25, 0.25, MAT.black()); // płyta
  // półki górne + listwa LED
  B(g, -w / 2, w / 2 - tall, 1.45, 1.48, -d / 2, -d / 2 + 0.3, MAT.walnut());
  B(g, -w / 2, w / 2 - tall, 1.85, 1.88, -d / 2, -d / 2 + 0.3, MAT.walnut());
  B(g, -w / 2, w / 2 - tall, 1.435, 1.45, -d / 2 + 0.25, -d / 2 + 0.27, MAT.glow());
}
function billiard(g, w, d, h = 0.8) {
  const rail = 0.13;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, sx * (w / 2 - 0.25) - 0.07, sx * (w / 2 - 0.25) + 0.07, 0, h - 0.18, sz * (d / 2 - 0.2) - 0.07, sz * (d / 2 - 0.2) + 0.07, MAT.walnut());
  B(g, -w / 2 + 0.05, w / 2 - 0.05, h - 0.2, h - 0.06, -d / 2 + 0.05, d / 2 - 0.05, MAT.walnut());
  B(g, -w / 2 + rail, w / 2 - rail, h - 0.06, h - 0.04, -d / 2 + rail, d / 2 - rail, MAT.cloth());
  B(g, -w / 2, w / 2, h - 0.06, h, -d / 2, -d / 2 + rail, MAT.walnut()); B(g, -w / 2, w / 2, h - 0.06, h, d / 2 - rail, d / 2, MAT.walnut());
  B(g, -w / 2, -w / 2 + rail, h - 0.06, h, -d / 2, d / 2, MAT.walnut()); B(g, w / 2 - rail, w / 2, h - 0.06, h, -d / 2, d / 2, MAT.walnut());
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) cyl(g, 0.05, 0.05, 0.005, sx * (w / 2 - rail), h + 0.001, sz * (d / 2 - rail), MAT.black(), 12);
  const ball = (x, z, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), mat('ball' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.2 }))); m.position.set(x, h - 0.012, z); m.castShadow = true; g.add(m); };
  const cols = [0xd4a017, 0x1f3f9a, 0xb3202a, 0x5b2a86, 0xe2711d, 0x1f6b3a, 0x7a1b1b, 0x111111, 0xd4a017, 0x1f3f9a];
  let k = 0; for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) ball(w * 0.22 + row * 0.05, (i - row / 2) * 0.058, cols[k++ % cols.length]);
  ball(-w * 0.25, 0, 0xf5f2ea);
}
function pendant(g, f) {
  const top = f.ceiling ?? 3.0, y = f.hang ?? 2.0; // ceiling i hang mierzone od posadzki obiektu
  const n = f.count ?? 1, w = f.w ?? 0.4;
  for (let i = 0; i < n; i++) {
    const x = n > 1 ? -w / 2 + w * (i + 0.5) / n : 0;
    cyl(g, 0.004, 0.004, top - y, x, (top + y) / 2, 0, MAT.black(), 4);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.2, 24, 1, true), f.material === 'brass' ? MAT.brass() : MAT.black()); shade.position.set(x, y + 0.1, 0); shade.material.side = THREE.DoubleSide; g.add(shade);
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), MAT.glow()); b.rotation.x = Math.PI / 2; b.position.set(x, y + 0.01, 0); g.add(b);
  }
  if (f.bar) B(g, -w / 2, w / 2, y + 0.2, y + 0.24, -0.03, 0.03, MAT.black());
}


// ---------------------------------------------------------------- akcesoria na biurkach
const YELLOW = () => mat('hardhat', () => new THREE.MeshPhysicalMaterial({ color: 0xf2c200, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
function hardHat(g, d, x, y, z, rotY = 0) {
  const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = rotY; g.add(h);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(d / 2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), YELLOW()); dome.scale.set(1, 0.85, 1.18); dome.position.y = d * 0.04; dome.castShadow = true; h.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.56, d * 0.58, d * 0.035, 32), YELLOW()); brim.scale.z = 1.25; brim.position.set(0, d * 0.04, d * 0.08); brim.castShadow = true; h.add(brim);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(d * 0.12, d * 0.08, d * 1.0), YELLOW()); ridge.position.y = d * 0.43; h.add(ridge);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(d * 0.22, d * 0.14, d * 0.01), MAT.black()); plate.position.set(0, d * 0.22, d * 0.56); plate.rotation.x = -0.25; h.add(plate);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.5, d * 0.5, d * 0.05, 32, 1, true), MAT.black()); band.scale.z = 1.18; band.position.y = d * 0.08; h.add(band);
  return h;
}
function accessories(g, f, h) {
  const r = R((f.seed ?? 1) * 97 + 3), dz = f.d / 2;
  RB(g, 0.3, 0.37, h, h + 0.035, dz - 0.27, dz - 0.16, MAT.black(), 0.015);                  // mysz
  if (r() < 0.75) cyl(g, 0.042, 0.04, 0.1, -0.42 - r() * 0.15, h + 0.05, dz - 0.2, r() < .5 ? MAT.ceramic() : MAT.black(), 16); // kubek
  if (r() < 0.6) RB(g, -f.w / 2 + 0.08, -f.w / 2 + 0.3, h, h + 0.018, -0.05, 0.25, mat('notes', () => new THREE.MeshStandardMaterial({ color: 0x2c3a4a, roughness: .7 })), 0.006); // notes
  if (r() < 0.5) RB(g, f.w / 2 - 0.22, f.w / 2 - 0.14, h, h + 0.01, dz - 0.35, dz - 0.2, MAT.black(), 0.004); // telefon
  if (f.headset) { const hs = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 20, Math.PI), MAT.black()); hs.position.set(f.w / 2 - 0.25, h + 0.012, -0.05); hs.rotation.x = -Math.PI / 2; g.add(hs); }
  if (f.lamp) { cyl(g, 0.07, 0.07, 0.015, f.w / 2 - 0.15, h + 0.008, -dz + 0.15, MAT.brass(), 20); cyl(g, 0.008, 0.008, 0.4, f.w / 2 - 0.15, h + 0.2, -dz + 0.15, MAT.brass(), 6); const sh = cyl(g, 0.05, 0.09, 0.12, f.w / 2 - 0.15, h + 0.42, -dz + 0.23, MAT.brass(), 20, -0.5); sh.geometry = new THREE.CylinderGeometry(0.05, 0.09, 0.12, 20, 1, true); sh.material.side = THREE.DoubleSide; }
  if (f.gadget === 'helmet') { // figurka: mały kask (ok. 9 cm) na czarnej podstawce
    const fx = -f.w / 2 + 0.16, fz = -dz + 0.14;
    B(g, fx - 0.045, fx + 0.045, h, h + 0.018, fz - 0.045, fz + 0.045, MAT.black());
    hardHat(g, 0.085, fx, h + 0.018, fz, 0.6);
  }
}

// ---------------------------------------------------------------- dane rynkowe (dekoracyjne, losowy spacer cen)
const ANIM = [];
export function tickScreens(t) { for (const a of ANIM) a(t); }
const QUOTES = [['S&P 500', 5120], ['NASDAQ', 17950], ['DJIA', 38900], ['DAX', 18200], ['WIG20', 2450], ['FTSE 100', 8100], ['N225', 39500], ['EUR/USD', 1.085],
  ['GBP/USD', 1.27], ['USD/PLN', 3.95], ['BRENT', 82.4], ['WTI', 78.1], ['GOLD', 2350], ['BTC/USD', 68000], ['ETH/USD', 3500], ['VIX', 14.2]].map(([n, v]) => ({ n, base: v, v, ch: 0 }));
const HIST = Array.from({ length: 120 }, (_, i) => 5120 + Math.sin(i / 9) * 18 + i * 0.4);
let lastQ = 0;
function stepQuotes(t) {
  if (t - lastQ < 0.6) return; lastQ = t;
  for (const q of QUOTES) { q.v *= 1 + (Math.random() - 0.5) * 0.0012; q.ch = (q.v / q.base - 1) * 100; }
  HIST.push(QUOTES[0].v); HIST.shift();
}
const fmtQ = q => q.v < 10 ? q.v.toFixed(4) : q.v < 1000 ? q.v.toFixed(2) : Math.round(q.v).toLocaleString('en-US');
function animTex(w, h, draw, fps = 4) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  let last = -1; draw(g, w, h, 0);
  ANIM.push(time => { if (time - last < 1 / fps) return; last = time; stepQuotes(time); draw(g, w, h, time); t.needsUpdate = true; });
  return t;
}
const AMBER = '#ffb000', UP = '#35e07f', DN = '#ff4b55';
function ledBoard(brand) {
  return animTex(1600, 900, (g, w, h, t) => {
    g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1a1208'; g.fillRect(0, 0, w, 84);
    g.fillStyle = AMBER; g.font = 'bold 46px "Courier New", monospace'; g.textBaseline = 'middle';
    g.fillText(brand + '  ·  GLOBAL MARKETS', 30, 44);
    const now = new Date(); g.textAlign = 'right'; g.fillText(now.toLocaleTimeString('en-GB', { timeZone: 'America/New_York' }) + ' NY', w - 30, 44); g.textAlign = 'left';
    // tablica notowań
    g.font = 'bold 34px "Courier New", monospace';
    QUOTES.forEach((q, i) => {
      const col = i < 8 ? 0 : 1, row = i % 8, x = 30 + col * 470, y = 128 + row * 64;
      g.fillStyle = '#111'; g.fillRect(x - 10, y - 26, 450, 54);
      g.fillStyle = AMBER; g.fillText(q.n, x, y);
      g.textAlign = 'right'; g.fillStyle = '#f3e6c8'; g.fillText(fmtQ(q), x + 300, y);
      g.fillStyle = q.ch >= 0 ? UP : DN; g.fillText((q.ch >= 0 ? '▲' : '▼') + Math.abs(q.ch).toFixed(2) + '%', x + 432, y); g.textAlign = 'left';
    });
    // wykres
    const cx = 980, cy = 110, cw = 590, ch = 480; g.strokeStyle = '#2a2a2a'; g.lineWidth = 1;
    for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(cx, cy + ch * i / 6); g.lineTo(cx + cw, cy + ch * i / 6); g.stroke(); }
    const mn = Math.min(...HIST), mx = Math.max(...HIST);
    g.beginPath(); HIST.forEach((v, i) => { const x = cx + cw * i / (HIST.length - 1), y = cy + ch - (v - mn) / (mx - mn + 1e-6) * ch; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = UP; g.lineWidth = 4; g.stroke();
    g.lineTo(cx + cw, cy + ch); g.lineTo(cx, cy + ch); g.closePath(); g.fillStyle = 'rgba(53,224,127,.12)'; g.fill();
    g.fillStyle = AMBER; g.font = 'bold 36px "Courier New", monospace'; g.fillText('S&P 500  ' + fmtQ(QUOTES[0]), cx, cy - 2 + ch + 50);
    // pasek przewijany
    g.fillStyle = '#120c04'; g.fillRect(0, h - 120, w, 120);
    const line = QUOTES.map(q => `${q.n} ${fmtQ(q)} ${q.ch >= 0 ? '▲' : '▼'}${Math.abs(q.ch).toFixed(2)}%`).join('     ·     ');
    g.font = 'bold 56px "Courier New", monospace'; const tw = g.measureText(line + '     ·     ').width;
    const off = (t * 140) % tw;
    for (let k = 0; k < 3; k++) { let x = -off + k * tw; for (const q of QUOTES) { const s1 = `${q.n} ${fmtQ(q)} `, s2 = `${q.ch >= 0 ? '▲' : '▼'}${Math.abs(q.ch).toFixed(2)}%     ·     `; g.fillStyle = AMBER; g.fillText(s1, x, h - 60); x += g.measureText(s1).width; g.fillStyle = q.ch >= 0 ? UP : DN; g.fillText(s2, x, h - 60); x += g.measureText(s2).width; } }
  }, 5);
}
function tickerStrip() {
  return animTex(4096, 96, (g, w, h, t) => {
    g.fillStyle = '#060504'; g.fillRect(0, 0, w, h); g.font = 'bold 64px "Courier New", monospace'; g.textBaseline = 'middle';
    const parts = QUOTES.map(q => [`${q.n} ${fmtQ(q)} `, `${q.ch >= 0 ? '▲' : '▼'}${Math.abs(q.ch).toFixed(2)}%   ·   `, q.ch >= 0]);
    const tw = parts.reduce((a, [s1, s2]) => a + g.measureText(s1).width + g.measureText(s2).width, 0);
    const off = (t * 160) % tw;
    for (let k = 0; k < 3; k++) { let x = -off + k * tw; for (const [s1, s2, up] of parts) { g.fillStyle = AMBER; g.fillText(s1, x, h / 2); x += g.measureText(s1).width; g.fillStyle = up ? UP : DN; g.fillText(s2, x, h / 2); x += g.measureText(s2).width; } }
  }, 15);
}
function clockFace(tz, city) {
  return animTex(256, 320, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = 128, r = 112;
    g.fillStyle = '#f1ead9'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#b58d4f'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(cx + Math.sin(a) * 92 - 3, cy - Math.cos(a) * 92 - 3, 6, 6); }
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(new Date()).map(x => [x.type, +x.value]));
    const hand = (a, l, wd, c) => { g.strokeStyle = c; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); g.stroke(); };
    hand(((p.hour % 12) + p.minute / 60) * Math.PI / 6, 55, 9, '#1a1a1a'); hand((p.minute + p.second / 60) * Math.PI / 30, 85, 6, '#1a1a1a'); hand(p.second * Math.PI / 30, 92, 2, '#b3202a');
    g.fillStyle = '#e9b949'; g.font = 'bold 34px Manrope, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(city, cx, 292);
  }, 1);
}
// ------------------------------------------------ tablice informacyjne (rysowane na canvasie, przykładowe dane)
const TRADERS = ['A. KOWALCZYK', 'M. VELLA', 'J. NOWAK', 'K. BORG', 'P. WIŚNIEWSKI', 'L. CAMILLERI', 'T. ZIELIŃSKI', 'D. GRECH', 'R. MAZUR', 'S. FARRUGIA']
  .map((n, i) => ({ n, desk: `TZ-${String(i + 1).padStart(2, '0')}`, pnl: 18 - i * 1.7 + Math.sin(i * 2.3) * 2, win: 71 - i * 2.1, tr: 40 + ((i * 37) % 60), s: i * 1.7 }));
function leaderboardTex() {
  return animTex(1600, 700, (g, w, h, t) => {
    g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1a1208'; g.fillRect(0, 0, w, 84);
    g.textBaseline = 'middle'; g.font = 'bold 46px "Courier New", monospace'; g.fillStyle = AMBER;
    g.fillText("TRADER'S ZONE  ·  LEADERBOARD", 30, 44);
    g.font = 'bold 30px "Courier New", monospace'; g.textAlign = 'right'; g.fillText('P&L % MTD', w - 420, 44); g.fillText('WIN %', w - 250, 44); g.fillText('TRADES', w - 40, 44); g.textAlign = 'left';
    const rows = TRADERS.map(r => ({ ...r, live: r.pnl + Math.sin(t * 0.3 + r.s) * 0.6 })).sort((a, b) => b.live - a.live);
    g.font = 'bold 40px "Courier New", monospace';
    rows.forEach((r, i) => {
      const y = 128 + i * 57;
      g.fillStyle = i % 2 ? '#0c0c0c' : '#121212'; g.fillRect(16, y - 26, w - 32, 52);
      g.fillStyle = i < 3 ? ['#ffd34d', '#d9d9d9', '#d08a4a'][i] : '#8a7a5a'; g.fillText(String(i + 1).padStart(2, '0'), 34, y);
      g.fillStyle = '#f3e6c8'; g.fillText(r.n, 120, y); g.fillStyle = '#7d6a45'; g.fillText(r.desk, 560, y);
      // mini wykres
      g.beginPath(); for (let k = 0; k < 30; k++) { const x = 720 + k * 11, yy = y + 14 - (Math.sin(k * 0.45 + r.s) * 0.5 + k / 30 * (r.live / 18)) * 24; k ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.strokeStyle = r.live >= 0 ? UP : DN; g.lineWidth = 3; g.stroke();
      g.textAlign = 'right'; g.fillStyle = r.live >= 0 ? UP : DN; g.fillText((r.live >= 0 ? '+' : '') + r.live.toFixed(1), w - 420, y);
      g.fillStyle = '#f3e6c8'; g.fillText(r.win.toFixed(0), w - 250, y); g.fillText(String(r.tr), w - 40, y); g.textAlign = 'left';
    });
  }, 2);
}
// uproszczone kontury kontynentów (długość, szerokość geograficzna)
const LAND = [
  [[-168, 66], [-140, 70], [-95, 72], [-62, 66], [-55, 50], [-70, 44], [-81, 31], [-80, 25], [-97, 26], [-97, 18], [-87, 15], [-78, 8], [-90, 14], [-105, 20], [-117, 32], [-124, 40], [-124, 48], [-135, 58], [-152, 60], [-165, 61]],
  [[-78, 8], [-72, 12], [-60, 10], [-50, 0], [-35, -6], [-39, -15], [-48, -26], [-58, -38], [-68, -54], [-74, -50], [-71, -30], [-70, -18], [-81, -5], [-80, 2]],
  [[-10, 36], [-9, 43], [-2, 44], [-4, 48], [5, 51], [8, 54], [10, 58], [6, 62], [14, 67], [25, 71], [42, 68], [60, 70], [80, 73], [105, 77], [140, 72], [178, 69], [170, 60], [160, 58], [142, 47], [135, 35], [121, 31], [120, 22], [108, 20], [106, 10], [100, 3], [98, 15], [92, 22], [80, 15], [77, 8], [72, 20], [60, 25], [56, 26], [50, 30], [55, 18], [44, 12], [35, 28], [35, 33], [30, 31], [26, 38], [22, 37], [18, 40], [15, 38], [12, 44], [8, 44], [3, 42], [-6, 36]],
  [[-17, 21], [-12, 30], [-6, 35], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 11], [42, -2], [40, -15], [35, -25], [20, -35], [16, -29], [12, -15], [9, -2], [8, 4], [-8, 4], [-17, 14]],
  [[113, -22], [122, -18], [131, -12], [137, -12], [142, -11], [146, -19], [153, -26], [150, -37], [140, -38], [131, -31], [117, -35], [114, -28]],
  [[-50, 60], [-45, 70], [-30, 76], [-20, 82], [-40, 83], [-62, 80], [-70, 77], [-55, 67]],
  [[-8, 50], [-5, 58], [-2, 58], [1, 52]], [[130, 31], [135, 34], [141, 40], [141, 45], [138, 38]], [[44, -25], [50, -15], [49, -12], [43, -17]],
];
const PROJECTS = [['Morze Północne', 2, 57], ['Norwegia', 5, 61], ['Zatoka Meksykańska', -91, 27], ['Brazylia', -40, -22], ['Nigeria', 5, 5], ['Zatoka Perska', 51, 26], ['Singapur', 104, 1.3], ['Australia', 116, -21], ['Malta', 14.5, 35.9], ['Polska / Bałtyk', 18.6, 54.6], ['Kanada', -52, 47]];
function worldMapTex() {
  const base = document.createElement('canvas'); base.width = 1100; base.height = 620; const b = base.getContext('2d');
  const px = (lon, lat) => [(lon + 180) / 360 * 1100, (85 - lat) / 145 * 620];
  b.fillStyle = '#000'; b.fillRect(0, 0, 1100, 620); b.fillStyle = '#fff';
  for (const poly of LAND) { b.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = px(lo, la); i ? b.lineTo(x, y) : b.moveTo(x, y); }); b.closePath(); b.fill(); }
  const mask = b.getImageData(0, 0, 1100, 620).data;
  const STATS = [['UŻYTKOWNICY', 48213, 0.9], ['APLIKACJE DO PRACY', 126540, 3.1], ['OFERTY PRACY', 3812, 0.05], ['FIRMY', 642, 0.004], ['EKSPERCI', 9175, 0.12], ['AKTYWNE PROJEKTY', 37, 0]];
  return animTex(1600, 900, (g, w, h, t) => {
    g.fillStyle = '#06080b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0d1116'; g.fillRect(0, 0, w, 84);
    g.textBaseline = 'middle'; g.font = 'bold 44px Arial, sans-serif'; g.fillStyle = '#ffcc00'; g.fillText('GO ON [OFF] SHORE', 30, 44);
    g.fillStyle = '#c7cfd8'; g.font = '30px Arial, sans-serif'; g.fillText('·  global projects & platform stats', 470, 44);
    // mapa z kropek
    const ox = 20, oy = 110;
    for (let y = 4; y < 620; y += 11) for (let x = 4; x < 1100; x += 11) {
      if (mask[(y * 1100 + x) * 4] > 128) { g.fillStyle = '#2b3846'; g.fillRect(ox + x - 3, oy + y - 3, 6, 6); }
    }
    PROJECTS.forEach(([n, lo, la], i) => {
      const [x, y] = px(lo, la), X = ox + x, Y = oy + y, p = (t * 0.8 + i * 0.37) % 1;
      g.beginPath(); g.arc(X, Y, 8 + p * 26, 0, Math.PI * 2); g.strokeStyle = `rgba(255,204,0,${1 - p})`; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.arc(X, Y, 8, 0, Math.PI * 2); g.fillStyle = n === 'Malta' ? '#ff6a2b' : '#ffcc00'; g.fill();
      g.font = 'bold 20px Arial, sans-serif'; g.fillStyle = '#e8edf2'; g.fillText(n, X + 13, Y - 13);
    });
    // panel liczb
    const sx = 1150; g.fillStyle = '#0d1116'; g.fillRect(sx, 100, w - sx - 20, h - 120);
    STATS.forEach(([lab, v, rate], i) => {
      const y = 140 + i * 122; g.fillStyle = '#8b98a6'; g.font = 'bold 24px Arial, sans-serif'; g.fillText(lab, sx + 26, y);
      g.fillStyle = '#ffffff'; g.font = 'bold 60px Arial, sans-serif'; g.fillText(Math.floor(v + t * rate).toLocaleString('pl-PL'), sx + 26, y + 52);
      g.fillStyle = UP; g.font = 'bold 24px Arial, sans-serif'; g.textAlign = 'right'; g.fillText('▲ ' + (2 + (i * 1.7) % 9).toFixed(1) + '% m/m', w - 44, y + 52); g.textAlign = 'left';
    });
  }, 2);
}
function analyticsTex(seed = 1) {
  const SECT = ['TECH', 'ENERGY', 'FIN', 'HEALTH', 'INDUSTR', 'MATER', 'CONS', 'UTIL', 'REAL EST', 'COMM', 'STAPLES', 'CRYPTO'];
  return animTex(1280, 720, (g, w, h, t) => {
    g.fillStyle = '#07090c'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    g.fillStyle = AMBER; g.font = 'bold 34px "Courier New", monospace'; g.fillText('MARKET OVERVIEW  ·  ALL IN ONE', 24, 32);
    // heatmapa sektorów
    SECT.forEach((s, i) => {
      const c = i % 4, r = Math.floor(i / 4), v = Math.sin(t * 0.2 + i * 1.9 + seed) * 2.2;
      g.fillStyle = v >= 0 ? `rgba(30,${120 + v * 50},80,1)` : `rgba(${140 - v * 40},40,50,1)`; g.fillRect(24 + c * 150, 70 + r * 100, 144, 94);
      g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.fillText(s, 34 + c * 150, 100 + r * 100); g.font = 'bold 26px Arial'; g.fillText((v >= 0 ? '+' : '') + v.toFixed(2) + '%', 34 + c * 150, 138 + r * 100);
    });
    // świece
    const cx = 660, cy = 70, cw = 596, ch = 300; g.strokeStyle = '#1c232b'; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(cx, cy + ch * i / 5); g.lineTo(cx + cw, cy + ch * i / 5); g.stroke(); }
    let p = 150; const off = Math.floor(t * 0.5);
    for (let k = 0; k < 40; k++) { const r1 = Math.sin((k + off) * 12.9898 + seed) * 43758.5453, d = (r1 - Math.floor(r1) - 0.47) * 18, o = p, c2 = p + d; p = c2;
      const hi = Math.max(o, c2) + 5, lo = Math.min(o, c2) - 5, x = cx + 8 + k * 14.6, Y = v => cy + ch - ((v - 60) / 180) * ch;
      g.strokeStyle = g.fillStyle = c2 >= o ? UP : DN; g.beginPath(); g.moveTo(x + 4, Y(hi)); g.lineTo(x + 4, Y(lo)); g.stroke(); g.fillRect(x, Y(Math.max(o, c2)), 8, Math.max(2, Math.abs(Y(o) - Y(c2)))); }
    // wskaźnik nastrojów
    const gx = 160, gy = 600, fg = 50 + Math.sin(t * 0.1 + seed) * 30;
    g.lineWidth = 26; [['#ff4b55', 0, 0.33], ['#ffb000', 0.33, 0.66], ['#35e07f', 0.66, 1]].forEach(([c, a, b2]) => { g.strokeStyle = c; g.beginPath(); g.arc(gx, gy, 110, Math.PI + a * Math.PI, Math.PI + b2 * Math.PI); g.stroke(); });
    g.lineWidth = 1; const ang = Math.PI + fg / 100 * Math.PI; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.cos(ang) * 95, gy + Math.sin(ang) * 95); g.stroke(); g.lineWidth = 1;
    g.fillStyle = '#c7cfd8'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('FEAR & GREED  ' + fg.toFixed(0), gx, gy + 40); g.textAlign = 'left';
    // lista notowań
    g.font = 'bold 26px "Courier New", monospace';
    QUOTES.slice(0, 8).forEach((q, i) => { const x = 340 + (i % 2) * 460, y = 420 + Math.floor(i / 2) * 64; g.fillStyle = '#11151a'; g.fillRect(x - 8, y - 24, 440, 50); g.fillStyle = AMBER; g.fillText(q.n, x, y); g.textAlign = 'right'; g.fillStyle = '#f3e6c8'; g.fillText(fmtQ(q), x + 290, y); g.fillStyle = q.ch >= 0 ? UP : DN; g.fillText((q.ch >= 0 ? '▲' : '▼') + Math.abs(q.ch).toFixed(2) + '%', x + 425, y); g.textAlign = 'left'; });
  }, 3);
}
function blankTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const x = c.getContext('2d');
  x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, 512, 384);
  // faint chalk marks
  x.strokeStyle = 'rgba(200,200,200,0.08)'; x.lineWidth = 1;
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(40 + i * 80, 60); x.lineTo(60 + i * 80, 340); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const BOARD_TEX = { leaderboard: leaderboardTex, worldmap: worldMapTex, analytics: analyticsTex, blank: blankTex };
function emissive(t, k = 1) { return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k, roughness: 0.3 }); }
const BRONZE = () => mat('bronze', () => new THREE.MeshStandardMaterial({ color: 0x7c5a34, roughness: 0.38, metalness: 1 }));
function blob(g, r, sx, sy, sz, x, y, z, m) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }
function bull(g, f) { // byk z brązu: tułów, kłąb, szyja, głowa z kufą i uszami, rogi, nogi z kopytami, ogon z kitką
  const ph = f.pedestal ?? 0.55; RB(g, -f.w / 2, f.w / 2, 0, ph, -f.d / 2, f.d / 2, MAT.stone(), 0.02);
  const b = new THREE.Group(); const s = (f.w - 0.1) / 1.35; b.scale.setScalar(s); b.position.y = ph; g.add(b); const M = BRONZE();
  blob(b, 0.5, 1.0, 0.52, 0.45, -0.05, 0.68, 0, M); blob(b, 0.4, 0.8, 0.8, 0.58, 0.3, 0.8, 0, M);   // tułów + masywny kłąb
  blob(b, 0.3, 0.9, 0.7, 0.8, 0.5, 0.7, 0, M);                                                      // szyja
  blob(b, 0.2, 1.3, 0.9, 0.8, 0.78, 0.58, 0, M); blob(b, 0.12, 1.0, 0.8, 0.95, 0.94, 0.5, 0, M);     // czaszka + kufa
  blob(b, 0.045, 1, 0.8, 1.2, 1.03, 0.46, 0.05, M); blob(b, 0.045, 1, 0.8, 1.2, 1.03, 0.46, -0.05, M); // nozdrza
  for (const sz of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 8, 18, Math.PI * 0.7), M); h.position.set(0.72, 0.78, sz * 0.15); h.rotation.set(0, sz * 1.25, 0.5); b.add(h);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M); ear.scale.set(0.5, 1.2, 0.25); ear.position.set(0.66, 0.72, sz * 0.2); ear.rotation.z = 0.5; b.add(ear);
  }
  for (const [x, z, a, front] of [[0.4, 0.14, -0.2, 1], [0.4, -0.14, 0.12, 1], [-0.4, 0.14, 0.3, 0], [-0.4, -0.14, -0.15, 0]]) {
    const l = cyl(b, front ? 0.095 : 0.085, 0.05, 0.42, x + Math.sin(a) * 0.08, 0.27, z * 1.25, M, 12); l.rotation.z = a;
    cyl(b, 0.058, 0.065, 0.05, x + Math.sin(a) * 0.15, 0.03, z * 1.25, MAT.black(), 10);   // kopyto
    if (!front) blob(b, 0.13, 0.8, 1.1, 0.8, x - 0.03, 0.46, z * 1.25, M);               // udo
  }
  const tail = cyl(b, 0.02, 0.012, 0.45, -0.58, 0.72, 0, M, 8); tail.rotation.z = 0.25; blob(b, 0.05, 0.8, 1.6, 0.8, -0.66, 0.46, 0, M);
}
function tickerMachine(g, f) {
  cyl(g, 0.16, 0.2, 0.95, 0, 0.475, 0, MAT.black(), 24); cyl(g, 0.2, 0.2, 0.05, 0, 0.975, 0, MAT.brass(), 24);
  B(g, -0.08, 0.08, 1.0, 1.12, -0.06, 0.06, MAT.brass()); cyl(g, 0.05, 0.05, 0.03, 0, 1.135, 0, MAT.black(), 16);
  const tape = cyl(g, 0.012, 0.012, 0.16, 0.06, 1.06, 0.08, MAT.ceramic(), 8, Math.PI / 2); tape.scale.x = 4;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C.M.glass); dome.scale.y = 1.4; dome.position.y = 1.0; g.add(dome);
}
function lifebuoy(g, f) {
  const R0 = f.w / 2 - 0.06, r0 = 0.06, o = mat('buoy', () => new THREE.MeshStandardMaterial({ color: 0xe8561c, roughness: 0.5 })), w = MAT.ceramic();
  const ring = new THREE.Group(); ring.position.set(0, f.w / 2, 0.06); g.add(ring);
  for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R0, r0, 12, 12, Math.PI / 4), i % 2 ? o : w); t.rotation.z = i * Math.PI / 4; ring.add(t); }
  const rope = new THREE.Mesh(new THREE.TorusGeometry(R0 + r0 * 0.6, 0.01, 6, 48), mat('rope', () => new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 1 }))); ring.add(rope);
}

// ---------------------------------------------------------------- rejestr typów
const BUILDERS = {
  box: (g, f) => B(g, -f.w / 2, f.w / 2, 0, f.h, -f.d / 2, f.d / 2, f.color ? new THREE.MeshStandardMaterial({ color: new THREE.Color(f.color), roughness: 0.6 }) : MAT.walnut()),
  desk: (g, f) => desk(g, f.w, f.d, f.h ?? 0.75),
  // stanowisko: biurko + monitory + fotel; pracownik siedzi od strony frontu (+Z), monitory z tyłu
  workstation: (g, f) => {
    const h = f.h ?? 0.75; desk(g, f.w, f.d, h);
    const cols = f.monitors ?? 2, rows = f.rows ?? 1;
    if (cols > 0) monitors(g, cols, rows, f.d, h, f.monitorSize ?? (rows > 1 ? 0.56 : 0.6), f.seed ?? 1, f.screens);
    RB(g, -0.22, 0.22, h, h + 0.02, f.d / 2 - 0.3, f.d / 2 - 0.15, MAT.black(), 0.008); // klawiatura
    const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.125), KEYS_MAT()); kb.rotation.x = -Math.PI / 2; kb.position.set(0, h + 0.0215, f.d / 2 - 0.2225); kb.userData.detail = true; g.add(kb); // klawisze (tekstura)
    RB(g, 0.27, 0.32, h, h + 0.028, f.d / 2 - 0.25, f.d / 2 - 0.17, MAT.black(), 0.02); // mysz
    { const cp = new THREE.CatmullRomCurve3([new THREE.Vector3(0, h - 0.02, -f.d / 2 + 0.05), new THREE.Vector3(0.05, h - 0.3, -f.d / 2 + 0.06), new THREE.Vector3(0.08, 0.02, -f.d / 2 + 0.12), new THREE.Vector3(0.3, 0.01, -f.d / 2 + 0.3)]);
      const cb = new THREE.Mesh(new THREE.TubeGeometry(cp, 10, 0.012, 4), MAT.black()); cb.castShadow = false; cb.userData.detail = true; g.add(cb); } // wiązka kabli do podłogi
    accessories(g, f, h);
    if (f.chair !== false) officeChair(g, 0, f.d / 2 + 0.38, Math.PI, f.exec);
  },
  desk_exec: (g, f) => {
    const { w, d } = f, h = f.h ?? 0.76;
    B(g, -w / 2, w / 2, h - 0.05, h, -d / 2, d / 2, MAT.walnut());
    B(g, -w / 2, -w / 2 + 0.5, 0, h - 0.05, -d / 2, d / 2, MAT.walnut()); B(g, w / 2 - 0.5, w / 2, 0, h - 0.05, -d / 2, d / 2, MAT.walnut());
    B(g, -w / 2 + 0.5, w / 2 - 0.5, 0.15, h - 0.05, -d / 2, -d / 2 + 0.03, MAT.walnut());
    B(g, -w / 2 + 0.3, w / 2 - 0.3, h, h + 0.004, -0.1, 0.3, MAT.leatherPlain());
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) B(g, sx * (w / 2 - 0.25) - 0.08, sx * (w / 2 - 0.25) + 0.08, 0.15 + k * 0.2, 0.165 + k * 0.2, d / 2, d / 2 + 0.015, MAT.brass());
    monitors(g, f.monitors ?? 2, 1, d, h, 0.62, 5, ['chart', 'dash']);
    officeChair(g, 0, d / 2 + 0.42, Math.PI, true);
  },
  chair_office: (g, f) => officeChair(g, 0, 0, 0, f.exec),
  chair: (g) => diningChair(g, 0, 0, 0),
  table: tableWithChairs,
  sofa: (g, f) => chesterfield(g, f.w, f.d, f.h ?? 0.78),
  armchair: (g, f) => armchairModel(g, f.w, f.d, f.h ?? 0.84),
  coffee_table: (g, f) => { const h = f.h ?? 0.42; B(g, -f.w / 2, f.w / 2, h - 0.04, h, -f.d / 2, f.d / 2, MAT.walnut()); B(g, -f.w / 2 + 0.05, f.w / 2 - 0.05, 0.08, 0.1, -f.d / 2 + 0.05, f.d / 2 - 0.05, MAT.walnut()); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, sx * (f.w / 2 - 0.05) - 0.015, sx * (f.w / 2 - 0.05) + 0.015, 0, h - 0.04, sz * (f.d / 2 - 0.05) - 0.015, sz * (f.d / 2 - 0.05) + 0.015, MAT.brass()); },
  rug: (g, f) => { const m = B(g, -f.w / 2, f.w / 2, 0.002, 0.014, -f.d / 2, f.d / 2, rugMat(f.seed ?? 1, f.tone ?? 'warm')); m.castShadow = false; },
  plant: (g, f) => plant(g, f.w ?? 0.6, f.h ?? 1.6, f.seed ?? 1),
  floor_lamp: (g, f) => { const h = f.h ?? 1.6; cyl(g, 0.16, 0.16, 0.02, 0, 0.01, 0, MAT.brass(), 24); cyl(g, 0.012, 0.012, h, 0, h / 2, 0, MAT.brass(), 8); const s = cyl(g, 0.12, 0.2, 0.26, 0, h - 0.05, 0, MAT.black(), 24); s.geometry = new THREE.CylinderGeometry(0.12, 0.2, 0.26, 24, 1, true); s.material = MAT.black(); const b = cyl(g, 0.19, 0.19, 0.005, 0, h - 0.17, 0, MAT.glow(), 20); },
  tv: (g, f) => { // telewizor: rama 8 mm, panel, tylna obudowa z uchwytem (nóżka-kolumna lub wiszący), dioda stanu
    const z = -f.d / 2 + 0.03, bt = 0.008;
    screen(g, f.w, f.h, 0, f.h / 2, z, f.screen ?? 'video', f.seed ?? 3);
    B(g, -f.w / 2 - bt, f.w / 2 + bt, f.h / 2 - f.h / 2 - bt, f.h + bt, z - 0.045, z - 0.004, MAT.black()); // ramka + korpus
    B(g, -f.w * 0.3, f.w * 0.3, f.h * 0.15, f.h * 0.85, z - 0.07, z - 0.045, MAT.matte());                   // wypukłość tyłu
    B(g, -0.006, 0.006, -bt, 0.0, z + 0.002, z + 0.006, MAT.led());                                            // dioda
  },
  screen_proj: (g, f) => { B(g, -f.w / 2 - 0.05, f.w / 2 + 0.05, f.h, f.h + 0.08, -f.d / 2, f.d / 2, MAT.black()); const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h * 0.95), screenMat('game', 2)); p.position.set(0, f.h / 2, -f.d / 2 + 0.02); g.add(p); },
  videowall: (g, f) => {
    const n = f.count ?? 3, sw = (f.w - 0.04 * (n - 1)) / n, sh = sw * 0.5625, y0 = f.screenY ?? 1.1;
    for (const sx of [-1, 1]) { B(g, sx * f.w * 0.3 - 0.04, sx * f.w * 0.3 + 0.04, 0, y0 + sh, -0.05, 0.05, MAT.black()); B(g, sx * f.w * 0.3 - 0.05, sx * f.w * 0.3 + 0.05, 0, 0.03, -0.35, 0.35, MAT.black()); }
    B(g, -f.w / 2, f.w / 2, y0 - 0.06, y0 - 0.02, -0.06, 0.04, MAT.black());
    for (let i = 0; i < n; i++) screen(g, sw, sh, -f.w / 2 + sw / 2 + i * (sw + 0.04), y0 + sh / 2, 0.06, i === 1 ? 'video' : 'chart', 40 + i);
    if (f.back) { // tył ściany ekranów: osobne monitory skierowane w drugą stronę
      B(g, -f.w / 2, f.w / 2, y0 - 0.02, y0 + sh + 0.02, -0.1, -0.06, MAT.black());
      f.back.forEach((c, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(sw - 0.04, sh - 0.04), emissive(BOARD_TEX[c](i + 2), 0.9)); p.rotation.y = Math.PI; p.position.set(-f.w / 2 + sw / 2 + i * (sw + 0.04), y0 + sh / 2, -0.105); g.add(p); });
    }
    if (f.text) { const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.w * 0.16), signMat(f.text, f.sub, f.accent ?? '#e9b949', { size: f.textSize, subSize: f.subSize, spacing: f.spacing })); p.position.set(0, y0 + sh + 0.08 + f.w * 0.08, 0.02); g.add(p); B(g, -f.w / 2, f.w / 2, y0 + sh + 0.06, y0 + sh + 0.1 + f.w * 0.16, -0.03, 0.015, MAT.black()); }
  },
  board: (g, f) => { B(g, -f.w / 2 - 0.06, f.w / 2 + 0.06, -0.06, f.h + 0.06, -f.d / 2, f.d / 2 - 0.02, MAT.black()); const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), emissive(BOARD_TEX[f.content](f.seed ?? 1), 0.95)); p.position.set(0, f.h / 2, f.d / 2 - 0.015); g.add(p); },
  planter: (g, f) => { // donica-ścianka z żywopłotem (delikatne oddzielenie stref)
    const h = f.h ?? 0.85, along = f.d > f.w, L = along ? f.d : f.w, T = along ? f.w : f.d, r = R(f.seed ?? 5);
    RB(g, -f.w / 2, f.w / 2, 0, h, -f.d / 2, f.d / 2, MAT.walnut(), 0.02);
    B(g, -f.w / 2 + 0.04, f.w / 2 - 0.04, h - 0.03, h - 0.01, -f.d / 2 + 0.04, f.d / 2 - 0.04, MAT.soil());
    const hh = f.hedge ?? 0.45, n = Math.round(L / 0.15) * 9, G0 = leafGeo(0.13, 0.06, 0.2), G1 = leafGeo(0.09, 0.045, 0.15); // żywopłot z pojedynczych liści (zamiast brył)
    for (let i = 0; i < n; i++) {
      const u = -L / 2 + 0.06 + (L - 0.12) * r(), v = (r() - 0.5) * T * 0.85, y = h + 0.03 + hh * Math.pow(r(), 0.8), yaw = r() * 6.28;
      leaf(g, i % 3 ? G0 : G1, (((i + Math.floor(u * 5)) % 4) + 4) % 4, along ? v : u, y, along ? u : v, -0.2 - r() * 1.0, yaw, 0);
    }
  },
  rig_model: (g, f) => { // model platformy wiertniczej na postumencie (GO ON [OFF] SHORE)
    const ph = f.pedestal ?? 0.95, s = f.w;
    RB(g, -f.d / 2, f.d / 2, 0, ph, -f.d / 2, f.d / 2, MAT.stone(), 0.02);
    B(g, -f.d / 2 + 0.02, f.d / 2 - 0.02, ph, ph + 0.01, -f.d / 2 + 0.02, f.d / 2 - 0.02, MAT.brass());
    const y = ph + 0.01, water = new THREE.Mesh(new THREE.BoxGeometry(f.d - 0.06, 0.04, f.d - 0.06), mat('sea', () => new THREE.MeshStandardMaterial({ color: 0x163a52, roughness: 0.15, metalness: 0.2 }))); water.position.y = y + 0.02; g.add(water);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, s * 0.035, s * 0.035, s * 0.35, sx * s * 0.28, y + s * 0.175, sz * s * 0.28, YELLOW(), 10);
    B(g, -s * 0.38, s * 0.38, y + s * 0.35, y + s * 0.42, -s * 0.38, s * 0.38, MAT.matte());
    B(g, -s * 0.36, s * 0.1, y + s * 0.42, y + s * 0.56, -s * 0.36, s * 0.05, MAT.ceramic());
    const heli = cyl(g, s * 0.2, s * 0.2, s * 0.02, -s * 0.13, y + s * 0.57, -s * 0.15, mat('heli', () => new THREE.MeshStandardMaterial({ color: 0x2c6e3f, roughness: 0.7 })), 24);
    cyl(g, s * 0.012, s * 0.012, s * 0.3, -s * 0.33, y + s * 0.7, s * 0.3, mat('flare', () => new THREE.MeshStandardMaterial({ color: 0xff6a2b, emissive: 0xff6a2b, emissiveIntensity: 0.6 })), 6);
  },
  sign: (g, f) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), signMat(f.text, f.sub, f.accent ?? '#e9b949', { icon: f.icon, size: f.textSize, subSize: f.subSize })); p.position.set(0, f.h / 2, 0.012); g.add(p); B(g, -f.w / 2, f.w / 2, 0, f.h, -0.01, 0.01, MAT.black()); },
  shelf: (g, f) => shelfUnit(g, f.w, f.d, f.h, f.books !== false, f.seed ?? 3),
  cabinet: (g, f) => cabinet(g, f.w, f.d, f.h, f.doors ?? Math.max(1, Math.round(f.w / 0.6))),
  kitchen: (g, f) => kitchen(g, f.w, f.d, f.h ?? 0.9),
  pingpong: (g, f) => { // stół do tenisa stołowego 2.74 × 1.525 m (dłuższy bok wzdłuż w)
    const h = f.h ?? 0.76, top = mat('ttTop', () => new THREE.MeshStandardMaterial({ color: 0x1d3c6e, roughness: 0.55 })), white = MAT.ceramic();
    B(g, -f.w / 2, f.w / 2, h - 0.025, h, -f.d / 2, f.d / 2, top);
    const L = 0.02, y = h + 0.001;
    B(g, -f.w / 2, f.w / 2, y - 0.002, y, -f.d / 2, -f.d / 2 + L, white); B(g, -f.w / 2, f.w / 2, y - 0.002, y, f.d / 2 - L, f.d / 2, white);
    B(g, -f.w / 2, -f.w / 2 + L, y - 0.002, y, -f.d / 2, f.d / 2, white); B(g, f.w / 2 - L, f.w / 2, y - 0.002, y, -f.d / 2, f.d / 2, white);
    B(g, -f.w / 2, f.w / 2, y - 0.002, y, -0.0015, 0.0015, white);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(f.d + 0.3, 0.1525), mat('ttNet', () => new THREE.MeshStandardMaterial({ color: 0x111111, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 1 })));
    net.rotation.y = Math.PI / 2; net.position.set(0, h + 0.076, 0); g.add(net);
    B(g, -0.006, 0.006, h + 0.15, h + 0.155, -f.d / 2 - 0.15, f.d / 2 + 0.15, white);
    for (const sz of [-1, 1]) cyl(g, 0.012, 0.012, 0.17, 0, h + 0.07, sz * (f.d / 2 + 0.15), MAT.black(), 8);
    for (const sx of [-1, 1]) { const x = sx * f.w * 0.3; B(g, x - 0.03, x + 0.03, 0, h - 0.025, -f.d / 2 + 0.12, -f.d / 2 + 0.17, MAT.black()); B(g, x - 0.03, x + 0.03, 0, h - 0.025, f.d / 2 - 0.17, f.d / 2 - 0.12, MAT.black()); B(g, x - 0.03, x + 0.03, 0.1, 0.14, -f.d / 2 + 0.12, f.d / 2 - 0.12, MAT.black()); }
    // rakietki i piłeczka
    for (const [px, c] of [[-0.5, 0xb3262b], [0.55, 0x1b1b1b]]) { const r = cyl(g, 0.075, 0.075, 0.012, px, h + 0.007, 0.25, mat('pad' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })), 20); B(g, px - 0.015, px + 0.015, h, h + 0.014, 0.32, 0.42, MAT.walnut()); }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), MAT.ceramic()); ball.position.set(0.2, h + 0.02, -0.3); g.add(ball);
  },
  bar: (g, f) => { // barek przy ścianie: lada z kamiennym blatem, podświetlenie, półki z butelkami na ścianie
    const h = f.h ?? 1.05;
    RB(g, -f.w / 2, f.w / 2, 0, h - 0.04, -f.d / 2, f.d / 2 - 0.05, MAT.walnut(), 0.02);
    B(g, -f.w / 2 - 0.05, f.w / 2 + 0.05, h - 0.04, h, -f.d / 2, f.d / 2 + 0.12, MAT.stone());
    B(g, -f.w / 2 + 0.05, f.w / 2 - 0.05, 0.1, 0.12, f.d / 2 - 0.05, f.d / 2 - 0.03, MAT.brass());
    B(g, -f.w / 2 + 0.02, f.w / 2 - 0.02, h - 0.08, h - 0.05, f.d / 2 - 0.05, f.d / 2 - 0.04, MAT.glow());
    const r = R(f.seed ?? 31), cols = [0x5a2e12, 0x1d4a2a, 0xc9a24a, 0x7a1d1d, 0xdedad0, 0x3a2410];
    for (const y of [1.45, 1.85, 2.25]) {
      B(g, -f.w / 2, f.w / 2, y - 0.03, y, -f.d / 2, -f.d / 2 + 0.24, MAT.walnut());
      B(g, -f.w / 2 + 0.02, f.w / 2 - 0.02, y - 0.034, y - 0.03, -f.d / 2 + 0.02, -f.d / 2 + 0.22, MAT.glow());
      for (let x = -f.w / 2 + 0.1; x < f.w / 2 - 0.08; x += 0.09 + r() * 0.06) {
        const bh = 0.22 + r() * 0.12, m = mat('bottle' + (x * 100 | 0) % 6, () => new THREE.MeshPhysicalMaterial({ color: cols[Math.floor(r() * cols.length)], roughness: 0.1, transmission: 0.3, transparent: true, opacity: 0.85 }));
        cyl(g, 0.035, 0.035, bh * 0.7, x, y + bh * 0.35, -f.d / 2 + 0.12, m, 10); cyl(g, 0.012, 0.03, bh * 0.3, x, y + bh * 0.85, -f.d / 2 + 0.12, m, 8);
      }
    }
    for (const x of [-0.6, 0.0, 0.6]) { cyl(g, 0.03, 0.035, 0.12, x, h + 0.06, 0.12, mat('glass', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.4 })), 12); }
  },
  barstool: (g, f) => { const h = f.h ?? 0.75; cyl(g, 0.21, 0.19, 0.07, 0, h - 0.035, 0, MAT.leatherPlain(), 20); cyl(g, 0.025, 0.025, h - 0.07, 0, (h - 0.07) / 2, 0, MAT.black(), 8); cyl(g, 0.2, 0.22, 0.02, 0, 0.01, 0, MAT.black(), 20); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 24), MAT.brass()); ring.rotation.x = Math.PI / 2; ring.position.y = 0.28; g.add(ring); },
  hammock: (g, f) => { // wiszący fotel-hamak (kokon) na linie z sufitu
    const r = f.w / 2, cy = 0.95, top = f.ceiling ?? 3.2;
    const fab = mat('hammock', () => new THREE.MeshStandardMaterial({ color: 0xcdbb98, roughness: 0.95, side: THREE.DoubleSide }));
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18, Math.PI * 0.85, Math.PI * 1.3, Math.PI * 0.18, Math.PI * 0.72), fab);
    shell.scale.set(1, 1.15, 0.9); shell.position.y = cy; shell.castShadow = true; g.add(shell);
    const cush = new THREE.Mesh(new THREE.SphereGeometry(r * 0.78, 20, 10, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), mat('hamCush', () => new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.8 }))); cush.position.y = cy + 0.08; g.add(cush);
    const ringY = cy + r * 1.15 + 0.3, ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 20), MAT.brass()); ring.position.y = ringY; g.add(ring);
    cyl(g, 0.012, 0.012, top - ringY, 0, (top + ringY) / 2, 0, mat('rope', () => new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 1 })), 6);
    const pts = []; for (const a of [0.6, 1.6, 2.6, 3.6, 4.6, 5.6]) pts.push(new THREE.Vector3(0, ringY, 0), new THREE.Vector3(Math.cos(a) * r * 0.95, cy + r * 0.45, Math.sin(a) * r * 0.85));
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd8cfb8 })));
  },
  billiard: (g, f) => billiard(g, f.w, f.d, f.h ?? 0.8),
  pouf: (g, f) => { const hh = f.h ?? 0.42, mm = f.material === 'fabric' ? MAT.fabric() : MAT.leatherPlain(); RB(g, -f.w / 2, f.w / 2, 0.02, hh, -f.w / 2, f.w / 2, mm, 0.12); B(g, -f.w / 2 + 0.04, f.w / 2 - 0.04, 0, 0.02, -f.w / 2 + 0.04, f.w / 2 - 0.04, MAT.black()); const sm = B(g, -f.w / 2 - 0.002, f.w / 2 + 0.002, hh * 0.55, hh * 0.55 + 0.004, -f.w / 2 - 0.002, f.w / 2 + 0.002, MAT.black()); sm.castShadow = false; const bt = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), MAT.brass()); bt.position.set(0, hh + 0.004, 0); g.add(bt); },
  pendant: pendant,
  projector: (g, f) => { const y = f.hang ?? 2.4; B(g, -0.17, 0.17, y, y + 0.12, -0.15, 0.15, MAT.ceramic()); cyl(g, 0.04, 0.04, 0.03, 0, y + 0.06, 0.16, MAT.black(), 12, Math.PI / 2); cyl(g, 0.006, 0.006, (f.ceiling ?? 3) - y, 0, ((f.ceiling ?? 3) + y) / 2, 0, MAT.black(), 4); },
  console: (g, f) => { B(g, -f.w / 2, f.w / 2, 0, f.h, -f.d / 2, f.d / 2, MAT.ceramic()); B(g, -f.w / 2 + 0.02, f.w / 2 - 0.02, f.h * 0.45, f.h * 0.55, -f.d / 2 - 0.002, f.d / 2 + 0.002, MAT.black()); },
  wc: (g) => { // WC podwieszane: zbiornik w obudowie, miska (lathe) wydłużona, deska i klapa, przycisk spłuczki
    const C0 = MAT.ceramic();
    B(g, -0.2, 0.2, 0.0, 1.05, -0.4, -0.3, MAT.matte()); // stelaż/obudowa w ścianie
    const prof = [[0, 0], [0.13, 0.01], [0.17, 0.06], [0.19, 0.16], [0.2, 0.24], [0.185, 0.27], [0.17, 0.25], [0.15, 0.2], [0.12, 0.12], [0.0, 0.1]].map(p => new THREE.Vector2(p[0], p[1]));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), C0); bowl.scale.z = 1.55; bowl.position.set(0, 0.34, -0.02); bowl.castShadow = true; g.add(bowl);
    B(g, -0.19, 0.19, 0.34, 0.6, -0.31, -0.18, C0); // tył miski
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 28), MAT.matte()); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.55; seat.position.set(0, 0.615, -0.02); g.add(seat);
    RB(g, -0.17, 0.17, 0.62, 0.64, -0.3, 0.0, MAT.matte(), 0.01).rotation.x = -0.9; // klapa lekko uchylona
    RB(g, -0.2, 0.2, 0.5, 0.96, -0.31, -0.2, C0, 0.02); // zbiornik
    for (const sx of [-1, 1]) cyl(g, 0.028, 0.028, 0.012, sx * 0.05, 0.965, -0.255, MAT.chrome(), 16);
    B(g, -0.1, 0.1, 0.18, 0.2, -0.4, -0.3, MAT.chrome());
  },
  basin: (g) => { // umywalka nablatowa: misa (półkula) z rantem, bateria z wylewką, odpływ
    const C0 = MAT.ceramic();
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), C0); bowl.scale.set(1.15, 0.5, 0.95); bowl.position.y = 0.17; bowl.castShadow = true; g.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 8, 32), C0); rim.rotation.x = Math.PI / 2; rim.scale.set(1.15, 0.95, 1); rim.position.y = 0.17; g.add(rim);
    cyl(g, 0.022, 0.022, 0.006, 0, 0.065, 0, MAT.chrome(), 12);
    cyl(g, 0.016, 0.02, 0.26, 0, 0.13, -0.28, MAT.chrome(), 12); // korpus baterii
    const sp = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.009, 8, 16, Math.PI / 2), MAT.chrome()); sp.rotation.set(0, -Math.PI / 2, Math.PI / 2); sp.position.set(0, 0.26, -0.21); g.add(sp);
    B(g, -0.006, 0.006, 0.24, 0.3, -0.285, -0.265, MAT.chrome()); // dźwignia
  },
  mattress: (g, f) => { const ph = f.h ?? 0.16; RB(g, -f.w / 2, f.w / 2, 0, ph, -f.d / 2, f.d / 2, MAT.linen(), 0.05);
    RB(g, f.w / 2 - 0.5, f.w / 2 - 0.06, ph, ph + 0.11, -f.d / 2 + 0.1, f.d / 2 - 0.1, MAT.linen(), 0.05);               // poduszka
    RB(g, -f.w / 2 + 0.03, f.w / 2 * 0.2, ph, ph + 0.05, -f.d / 2 + 0.01, f.d / 2 - 0.01, MAT.blanket(), 0.025);            // koc
    RB(g, f.w / 2 * 0.2 - 0.02, f.w / 2 * 0.2 + 0.12, ph, ph + 0.07, -f.d / 2 + 0.01, f.d / 2 - 0.01, MAT.blanket(), 0.03); // zagięcie koca
  },
  lockers: (g, f) => { B(g, -f.w / 2, f.w / 2, 0, f.h, -f.d / 2, f.d / 2, MAT.black()); const n = Math.max(2, Math.round(f.w / 0.4)); for (let i = 0; i < n; i++) { const x = -f.w / 2 + f.w * (i + 0.5) / n; for (const y of [f.h * 0.25, f.h * 0.75]) { B(g, x - f.w / n / 2 + 0.01, x + f.w / n / 2 - 0.01, y - f.h * 0.24, y + f.h * 0.24, f.d / 2, f.d / 2 + 0.005, MAT.walnut()); B(g, x + f.w / n / 2 - 0.06, x + f.w / n / 2 - 0.04, y - 0.05, y + 0.05, f.d / 2, f.d / 2 + 0.02, MAT.brass()); for (let v = 0; v < 4; v++) B(g, x - 0.06, x + 0.06, y + f.h * 0.19 - v * 0.012, y + f.h * 0.19 - v * 0.012 + 0.004, f.d / 2 + 0.004, f.d / 2 + 0.008, MAT.black()); B(g, x - 0.02, x + 0.02, y + f.h * 0.14, y + f.h * 0.14 + 0.02, f.d / 2 + 0.004, f.d / 2 + 0.008, MAT.brass()); } } },
  led_wall: (g, f) => { B(g, -f.w / 2 - 0.06, f.w / 2 + 0.06, -0.06, f.h + 0.06, -f.d / 2, f.d / 2 - 0.02, MAT.black()); const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), emissive(ledBoard(f.text ?? 'BARB GROUP'), 1.0)); p.position.set(0, f.h / 2, f.d / 2 - 0.015); g.add(p); },
  ticker: (g, f) => { B(g, -f.w / 2, f.w / 2, 0, f.h, -f.d / 2, f.d / 2 - 0.01, MAT.black()); const t = tickerStrip(); t.repeat.set(1, 1); const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h * 0.8), emissive(t, 1.0)); p.position.set(0, f.h / 2, f.d / 2 - 0.005); g.add(p); },
  clocks: (g, f) => { const cities = f.cities ?? [['America/New_York', 'NEW YORK'], ['Europe/London', 'LONDON'], ['Europe/Warsaw', 'WARSZAWA'], ['Europe/Malta', 'VALLETTA'], ['Asia/Tokyo', 'TOKYO']]; const n = cities.length, cw = f.w / n; cities.forEach(([tz, c], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.8, cw * 0.8 * 1.25), emissive(clockFace(tz, c), 0.85)); p.position.set(-f.w / 2 + cw * (i + 0.5), f.h / 2, 0.02); g.add(p); }); },
  bull: bull,
  ticker_machine: tickerMachine,
  helmet: (g, f) => { const ph = f.pedestal ?? 0.9; RB(g, -f.d / 2, f.d / 2, 0, ph, -f.d / 2, f.d / 2, MAT.stone(), 0.02); B(g, -f.d / 2 + 0.02, f.d / 2 - 0.02, ph, ph + 0.01, -f.d / 2 + 0.02, f.d / 2 - 0.02, MAT.brass()); hardHat(g, f.w, 0, ph + 0.01, 0, 0.3); },
  lifebuoy: lifebuoy,
  reception: (g, f) => {
    const hw = f.w / 2, hd = f.d / 2, bz = -hd - (f.gap ?? 1.0);
    const grey = mat('rcpGrey', () => new THREE.MeshStandardMaterial({ color: 0xd0d0d0, roughness: 0.35, metalness: 0.05 }));
    // main body — light grey with wooden accent strip at bottom
    RB(g, -hw, hw, 0.18, f.h, -hd, hd, grey, 0.04);
    B(g, -hw, hw, 0, 0.18, -hd, hd, MAT.oak());
    // top surface
    B(g, -hw - 0.03, hw + 0.03, f.h, f.h + 0.025, -hd - 0.08, hd + 0.03, grey);
    // logo on front
    if (f.logo) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const x = c.getContext('2d'); x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 512, 128);
      x.fillStyle = '#333'; x.font = 'bold 48px sans-serif'; x.textAlign = 'center';
      x.fillText(f.logo, 256, 78);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(hw * 1.1, hw * 0.28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }));
      p.position.set(0, f.h * 0.6, hd + 0.01); g.add(p);
    }
    // 2 monitors on desk
    for (const sx of [-0.45, 0.45]) {
      const stand = MAT.black();
      B(g, sx - 0.01, sx + 0.01, f.h + 0.025, f.h + 0.18, -hd + 0.15, -hd + 0.17, stand);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32), emissive(blankTex(), 0.6));
      scr.rotation.y = Math.PI; scr.position.set(sx, f.h + 0.35, -hd + 0.15); g.add(scr);
    }
    // work surface behind
    B(g, -hw + 0.06, hw - 0.06, f.h - 0.12, f.h - 0.09, -hd, -hd + 0.45, MAT.oak());
    // green wall behind desk (vertical garden / moss)
    if (f.greenWall) {
      const gw = mat('mossWall', () => new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.95 }));
      B(g, -hw, 0.05, 0, 2.6, bz - 0.06, bz, gw);
      // moss texture patches
      for (let py = 0.3; py < 2.4; py += 0.35) {
        for (let px = -hw + 0.15; px < 0; px += 0.3) {
          const shade = 0x1a4d1a + ((py * 100 + px * 50) & 0x0f0f0f);
          const patch = new THREE.Mesh(
            new THREE.PlaneGeometry(0.22, 0.25),
            new THREE.MeshStandardMaterial({ color: shade, roughness: 1.0 })
          );
          patch.position.set(px, py, bz + 0.005); g.add(patch);
        }
      }
      // LED strip above green wall
      B(g, -hw, 0.05, 2.6, 2.63, bz - 0.06, bz, MAT.led());
    }
    // wooden panel behind desk (right half)
    if (f.greenWall) {
      B(g, 0.05, hw, 0, 2.6, bz - 0.06, bz, MAT.oak());
      // LED strip above wood panel
      B(g, 0.05, hw, 2.6, 2.63, bz - 0.06, bz, MAT.led());
    }
    // 2 pendant lamps above desk
    for (const sx of [-0.5, 0.5]) {
      const rod = MAT.steel();
      B(g, sx - 0.005, sx + 0.005, f.h + 1.2, f.h + 2.2, 0, 0.005, rod);
      // dark shade with metallic inside
      const shade = mat('rcpShade', () => new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5, metalness: 0.3 }));
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.22, 12), shade);
      cyl.position.set(sx, f.h + 1.2, 0); g.add(cyl);
      // warm light disc
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), MAT.led());
      disc.rotation.x = Math.PI / 2; disc.position.set(sx, f.h + 1.09, 0); g.add(disc);
    }
  },
  printer: (g, f) => {
    B(g, -0.3, 0.3, 0, 0.5, -0.27, 0.27, MAT.matte());
    B(g, -0.29, 0.29, 0.5, 0.95, -0.26, 0.26, mat('printerGrey', () => new THREE.MeshStandardMaterial({ color: 0xc9cbcd, roughness: 0.5 })));
    B(g, -0.3, 0.3, 0.95, 1.0, -0.27, 0.27, MAT.matte());
    B(g, -0.27, 0.27, 0.12, 0.42, 0.265, 0.275, MAT.black());
    for (const y of [0.2, 0.34]) B(g, -0.08, 0.08, y, y + 0.015, 0.275, 0.29, MAT.chrome());
    B(g, -0.22, 0.12, 0.7, 0.74, 0.1, 0.33, MAT.ceramic());
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), emissive(blankTex(), 0.8)); p.rotation.x = -0.9; p.position.set(0.17, 0.99, 0.2); g.add(p);
  },
  whiteboard: (g, f) => {
    B(g, -f.w / 2 - 0.02, f.w / 2 + 0.02, -0.02, f.h + 0.02, -0.03, 0, MAT.chrome());
    const t = canvasTex(512, 256, (x, w, h) => {
      x.fillStyle = '#f4f5f2'; x.fillRect(0, 0, w, h);
      const r = R(f.seed ?? 3); const cols = ['#1f3f8f', '#b2302a', '#1f6b3a', '#222'];
      x.lineWidth = 3; x.lineCap = 'round';
      for (let k = 0; k < 9; k++) { x.strokeStyle = cols[k % 4]; x.beginPath(); const y = 30 + k * 24; x.moveTo(30 + r() * 30, y); for (let i = 1; i < 8; i++) x.lineTo(30 + i * (25 + r() * 25), y + (r() - 0.5) * 6); x.stroke(); }
      x.strokeStyle = '#1f3f8f'; x.strokeRect(320, 40, 150, 90); x.beginPath(); x.moveTo(330, 120); x.lineTo(370, 80); x.lineTo(410, 100); x.lineTo(460, 50); x.stroke();
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 })); p.position.set(0, f.h / 2, 0.002); g.add(p);
    B(g, -f.w * 0.35, f.w * 0.35, -0.05, -0.02, 0, 0.07, MAT.chrome());
    ['#1f3f8f', '#b2302a', '#1f6b3a'].forEach((c, i) => cyl(g, 0.009, 0.009, 0.12, -0.2 + i * 0.1, -0.012, 0.04, new THREE.MeshStandardMaterial({ color: c }), 8, 0, Math.PI / 2));
  },
  fridge: (g, f) => {
    const st = mat('inox', () => new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.28, metalness: 0.9 }));
    RB(g, -f.w / 2, f.w / 2, 0.03, f.h, -f.d / 2, f.d / 2, st, 0.02);
    B(g, -f.w / 2 + 0.01, f.w / 2 - 0.01, 0.0, 0.05, -f.d / 2 + 0.05, f.d / 2 - 0.03, MAT.black());
    B(g, -0.003, 0.003, 0.05, f.h - 0.02, f.d / 2, f.d / 2 + 0.004, MAT.black());
    for (const sx of [-1, 1]) B(g, sx * 0.05 - 0.012, sx * 0.05 + 0.012, f.h * 0.45, f.h * 0.8, f.d / 2 + 0.01, f.d / 2 + 0.035, MAT.black());
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.24), MAT.black()); p.position.set(-0.17, f.h * 0.7, f.d / 2 + 0.006); g.add(p);
  },
  espresso: (g) => {
    B(g, -0.17, 0.17, 0, 0.06, -0.2, 0.2, MAT.black());
    B(g, -0.17, 0.17, 0.06, 0.42, -0.2, -0.02, MAT.chrome());
    B(g, -0.17, 0.17, 0.36, 0.42, -0.02, 0.15, MAT.chrome());
    cyl(g, 0.03, 0.03, 0.05, -0.06, 0.32, 0.08, MAT.black(), 12); cyl(g, 0.03, 0.03, 0.05, 0.06, 0.32, 0.08, MAT.black(), 12);
    cyl(g, 0.03, 0.025, 0.07, -0.06, 0.095, 0.08, MAT.ceramic(), 12); cyl(g, 0.03, 0.025, 0.07, 0.06, 0.095, 0.08, MAT.ceramic(), 12);
    B(g, -0.1, 0.1, 0.43, 0.44, -0.15, 0.1, MAT.black());
    for (let i = 0; i < 4; i++) cyl(g, 0.03, 0.025, 0.07, -0.075 + i * 0.05, 0.475, -0.03, MAT.ceramic(), 10);
    B(g, 0.1, 0.16, 0.25, 0.31, -0.02, -0.015, MAT.led());
  },
  microwave: (g) => { B(g, -0.25, 0.25, 0, 0.3, -0.19, 0.19, MAT.black()); B(g, -0.21, 0.09, 0.04, 0.26, 0.19, 0.195, MAT.mesh()); B(g, 0.12, 0.22, 0.2, 0.24, 0.19, 0.2, MAT.led()); },
  water_cooler: (g) => {
    B(g, -0.16, 0.16, 0, 0.95, -0.16, 0.16, MAT.ceramic());
    B(g, -0.06, 0.06, 0.7, 0.74, 0.16, 0.2, MAT.black());
    const w = mat('waterBlue', () => new THREE.MeshPhysicalMaterial({ color: 0x6fa8d6, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.7 }));
    cyl(g, 0.13, 0.13, 0.36, 0, 1.15, 0, w, 20); cyl(g, 0.05, 0.13, 0.06, 0, 0.98, 0, w, 20);
  },
  soap: (g) => { RB(g, -0.04, 0.04, 0, 0.18, -0.03, 0.03, MAT.chrome(), 0.01); cyl(g, 0.006, 0.006, 0.05, 0, 0.2, 0.01, MAT.chrome(), 6); },
  towel_disp: (g) => { RB(g, -0.15, 0.15, 0, 0.38, -0.06, 0.06, MAT.chrome(), 0.015); B(g, -0.1, 0.1, -0.005, 0.005, -0.02, 0.04, MAT.ceramic()); },
  bin: (g) => cyl(g, 0.15, 0.13, 0.5, 0, 0.25, 0, MAT.chrome(), 20),
  sconce: (g) => { B(g, -0.04, 0.04, -0.12, 0.12, -0.02, 0.0, MAT.brass()); cyl(g, 0.05, 0.05, 0.22, 0, 0, 0.06, MAT.glow(), 14); },
  speakerphone: (g) => { cyl(g, 0.12, 0.13, 0.03, 0, 0.015, 0, MAT.black(), 3); B(g, -0.015, 0.015, 0.03, 0.033, 0.03, 0.06, MAT.led()); },
  camera_bar: (g) => { RB(g, -0.45, 0.45, 0, 0.08, -0.04, 0.04, MAT.black(), 0.02); cyl(g, 0.03, 0.03, 0.01, 0, 0.04, 0.04, MAT.chrome(), 16, Math.PI / 2); },
  binders: (g, f) => { const r = R(f.seed ?? 7); const n = Math.floor((f.w ?? 1) / 0.065); const cols = [0x203a5c, 0x5a1f1f, 0x2c2c2c, 0x3d4a2a, 0x6b5a3a]; for (let i = 0; i < n; i++) { const x = -(f.w ?? 1) / 2 + i * 0.065 + 0.03; const h = 0.3 + r() * 0.02; B(g, x - 0.028, x + 0.028, 0, h, -0.14, 0.14, mat('bnd' + (i % 5), () => new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: 0.6 }))); B(g, x - 0.012, x + 0.012, h * 0.6, h * 0.85, 0.14, 0.145, MAT.ceramic()); } },
  server_rack: (g, f) => { B(g, -f.w / 2, f.w / 2, 0, f.h, -f.d / 2, f.d / 2, MAT.black()); for (let y = 0.2; y < f.h - 0.2; y += 0.09) { B(g, -f.w / 2 + 0.05, f.w / 2 - 0.05, y, y + 0.07, f.d / 2, f.d / 2 + 0.003, MAT.matte()); B(g, f.w / 2 - 0.12, f.w / 2 - 0.1, y + 0.03, y + 0.045, f.d / 2 + 0.003, f.d / 2 + 0.006, MAT.led()); } },
};

// ---------------------------------------------------------------- V23: dodatkowe detale istniejących typów (bez zmiany obrysów)
const more = (t, fn) => { const o = BUILDERS[t]; BUILDERS[t] = (g, f) => { o(g, f); fn(g, f); }; };
const RAILM = () => mat('railv23', () => new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.5, metalness: 0.7 }));
BUILDERS.server_rack = (g, f) => { // szafa rack 19": rama, drzwi perforowane, serwery 1U/2U z kieszeniami dysków, panel krosowy, listwa PDU, wiązki
  const { w, d, h } = f, hw = w / 2, hd = d / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, sx * (hw - 0.02) - 0.02, sx * (hw - 0.02) + 0.02, 0, h, sz * (hd - 0.02) - 0.02, sz * (hd - 0.02) + 0.02, MAT.black()); // słupki
  B(g, -hw, hw, h - 0.03, h, -hd, hd, MAT.black()); B(g, -hw, hw, 0.0, 0.08, -hd, hd, MAT.black()); // dach i cokół
  for (const sx of [-1, 1]) B(g, sx * hw - 0.005, sx * hw + 0.005, 0.08, h - 0.03, -hd, hd, MAT.matte()); B(g, -hw, hw, 0.08, h - 0.03, -hd - 0.0, -hd + 0.01, MAT.matte()); // boki i tył
  const units = Math.floor((h - 0.3) / 0.045); let u = 0;
  const slotM = mat('srvFace', () => new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.5, metalness: 0.5 }));
  while (u < units - 1) { const n = (u % 7 === 3) ? 2 : 1, y0 = 0.14 + u * 0.045, y1 = y0 + n * 0.045 - 0.004;
    B(g, -hw + 0.06, hw - 0.06, y0, y1, hd - 0.1, hd - 0.04, slotM);
    for (let k = 0; k < 4 * n; k++) B(g, -hw + 0.08 + k * 0.045, -hw + 0.1 + k * 0.045, y0 + 0.004, y1 - 0.004, hd - 0.04, hd - 0.036, MAT.matte()); // kieszenie dysków
    B(g, hw - 0.1, hw - 0.085, y0 + 0.01, y0 + 0.02, hd - 0.04, hd - 0.036, (u % 3) ? MAT.led() : MAT.glow());
    u += n; }
  B(g, hw - 0.075, hw - 0.055, 0.12, h - 0.1, -hd + 0.03, -hd + 0.07, MAT.black()); // listwa PDU
  const cb = new THREE.CatmullRomCurve3([new THREE.Vector3(hw - 0.1, h - 0.03, -hd + 0.1), new THREE.Vector3(hw - 0.12, h * 0.6, -hd + 0.08), new THREE.Vector3(hw - 0.1, 0.1, -hd + 0.1)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(cb, 8, 0.015, 5), mat('cableBlue', () => new THREE.MeshStandardMaterial({ color: 0x1b4a8c, roughness: 0.6 }))));
  // drzwi przednie: ramka + perforowana siatka (przezroczysta)
  const door = B(g, -hw + 0.03, hw - 0.03, 0.09, h - 0.04, hd - 0.012, hd - 0.004, MAT.mesh()); door.castShadow = false;
  B(g, hw - 0.05, hw - 0.04, h * 0.45, h * 0.55, hd - 0.004, hd + 0.01, MAT.chrome()); // uchwyt drzwi
};
more('rug', (g, f) => { // obszycie (pas kontrastowy 4 cm od krawędzi) + frędzle na krótszych bokach
  const m = MAT.black(), t = 0.012; const b = (x0, x1, z0, z1) => { const o = B(g, x0, x1, 0.0145, 0.0165, z0, z1, m); o.castShadow = false; };
  b(-f.w / 2 + 0.04, f.w / 2 - 0.04, -f.d / 2 + 0.04, -f.d / 2 + 0.04 + t); b(-f.w / 2 + 0.04, f.w / 2 - 0.04, f.d / 2 - 0.04 - t, f.d / 2 - 0.04);
  b(-f.w / 2 + 0.04, -f.w / 2 + 0.04 + t, -f.d / 2 + 0.04, f.d / 2 - 0.04); b(f.w / 2 - 0.04 - t, f.w / 2 - 0.04, -f.d / 2 + 0.04, f.d / 2 - 0.04);
  const fr = mat('fringe', () => new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 1 })); const sh = f.w >= f.d;
  for (const sg of [-1, 1]) { const o = sh ? B(g, -f.w / 2 + 0.03, f.w / 2 - 0.03, 0.001, 0.008, sg * (f.d / 2 + 0.012) - 0.012, sg * (f.d / 2 + 0.012) + 0.012, fr) : B(g, sg * (f.w / 2 + 0.012) - 0.012, sg * (f.w / 2 + 0.012) + 0.012, 0.001, 0.008, -f.d / 2 + 0.03, f.d / 2 - 0.03, fr); o.castShadow = false; }
});
more('floor_lamp', (g, f) => { const h = f.h ?? 1.6; const c = cyl(g, 0.004, 0.004, 0.9, 0.0, h * 0.25, 0.012, MAT.black(), 4); c.position.set(0.012, 0.45 + 0.02, 0); cyl(g, 0.012, 0.012, 0.04, 0.0, h * 0.62, 0.0, MAT.black(), 8); }); // przewód + włącznik
more('pendant', (g, f) => { const top = f.ceiling ?? 3.0, n = f.count ?? 1, w = f.w ?? 0.4;
  for (let i = 0; i < n; i++) { const x = n > 1 ? -w / 2 + w * (i + 0.5) / n : 0; cyl(g, 0.045, 0.045, 0.02, x, top - 0.01, 0, MAT.black(), 12); const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), MAT.glow()); b.position.set(x, (f.hang ?? 2.0) + 0.08, 0); g.add(b); } }); // rozeta sufitowa + żarówka
more('bin', (g) => { cyl(g, 0.155, 0.155, 0.02, 0, 0.505, 0, MAT.chrome(), 16); cyl(g, 0.01, 0.01, 0.12, 0, 0.03, 0.14, MAT.black(), 5, Math.PI / 2); B(g, -0.03, 0.03, 0.0, 0.015, 0.12, 0.2, MAT.black()); });
more('soap', (g) => { B(g, -0.045, 0.045, -0.005, 0.0, -0.035, 0.04, MAT.black()); });
more('sconce', (g) => { for (const sy of [-1, 1]) cyl(g, 0.006, 0.006, 0.006, 0, sy * 0.09, -0.003, MAT.chrome(), 6, Math.PI / 2); });
more('fridge', (g, f) => { for (const sx of [-1, 1]) B(g, sx * 0.05 - 0.004, sx * 0.05 + 0.004, f.h * 0.1, f.h * 0.35, f.d / 2 + 0.01, f.d / 2 + 0.03, MAT.chrome()); B(g, -f.w / 2 + 0.05, f.w / 2 - 0.05, f.h - 0.008, f.h, -f.d / 2 + 0.05, -f.d / 2 + 0.1, MAT.black()); });
more('microwave', (g) => { B(g, 0.1, 0.112, 0.06, 0.24, 0.19, 0.215, MAT.chrome()); for (const sx of [-1, 1]) cyl(g, 0.012, 0.012, 0.01, sx * 0.2, -0.003, 0.14, MAT.black(), 6); });
more('espresso', (g) => { B(g, -0.14, 0.14, 0.055, 0.062, -0.18, 0.18, MAT.chrome()); for (const sx of [-1, 1]) { cyl(g, 0.01, 0.01, 0.08, sx * 0.1, 0.34, 0.15, MAT.black(), 6, Math.PI / 2); } });
more('water_cooler', (g) => { cyl(g, 0.012, 0.012, 0.03, -0.04, 0.78, 0.18, mat('tapRed', () => new THREE.MeshStandardMaterial({ color: 0xc23030, roughness: 0.5 })), 8, Math.PI / 2); cyl(g, 0.012, 0.012, 0.03, 0.04, 0.78, 0.18, mat('tapBlue', () => new THREE.MeshStandardMaterial({ color: 0x2f6fc2, roughness: 0.5 })), 8, Math.PI / 2); B(g, -0.1, 0.1, 0.6, 0.62, 0.12, 0.2, MAT.chrome()); });
more('reception', (g, f) => { const hw = f.w / 2, hd = f.d / 2; cyl(g, 0.02, 0.02, f.w - 0.2, 0, 0.12, hd + 0.04, MAT.brass(), 8, 0, Math.PI / 2); for (const sx of [-1, 1]) B(g, sx * (hw - 0.2) - 0.01, sx * (hw - 0.2) + 0.01, 0.1, 0.14, hd - 0.01, hd + 0.04, MAT.brass()); });
more('bar', (g, f) => { cyl(g, 0.02, 0.02, f.w - 0.1, 0, 0.16, f.d / 2 + 0.07, MAT.brass(), 8, 0, Math.PI / 2); for (const sx of [-1, 1]) B(g, sx * (f.w / 2 - 0.15) - 0.01, sx * (f.w / 2 - 0.15) + 0.01, 0.14, 0.18, f.d / 2 - 0.01, f.d / 2 + 0.07, MAT.brass()); });
more('pingpong', (g, f) => { const h = f.h ?? 0.76; for (const sz of [-1, 1]) B(g, -0.02, 0.02, h + 0.1, h + 0.15, sz * (f.d / 2 + 0.01) - 0.02, sz * (f.d / 2 + 0.01) + 0.02, MAT.black()); // zaciski siatki
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.018, 0.018, 0.012, sx * f.w * 0.3, 0.006, sz * (f.d / 2 - 0.145), MAT.matte(), 6); });
more('hammock', (g, f) => { const r = f.w / 2, cy = 0.95; const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.012, 6, 28), mat('rope', () => new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 1 }))); t.rotation.x = Math.PI / 2 - 0.35; t.position.set(0, cy + r * 0.45, -r * 0.1); g.add(t); // obręcz makramy
  const sp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 16), MAT.brass()); sp.position.y = cy + r * 1.15 + 0.22; g.add(sp); });
more('lifebuoy', (g, f) => { B(g, -0.04, 0.04, 0.0, f.w, -0.002, 0.03, MAT.black()); for (const a of [0.8, 2.34, 3.9, 5.5]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 5, 12, Math.PI), mat('rope', () => new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 1 }))); l.position.set(Math.cos(a) * (f.w / 2 - 0.06), f.w / 2 + Math.sin(a) * (f.w / 2 - 0.06), 0.1); l.rotation.z = a - Math.PI / 2; g.add(l); } });
more('ticker_machine', (g) => { cyl(g, 0.24, 0.26, 0.04, 0, 0.02, 0, MAT.brass(), 20); const c = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.004, 5, 16, Math.PI * 1.4), MAT.ceramic()); c.position.set(0.06, 0.96, 0.1); c.rotation.set(0.4, 0.3, 0); g.add(c); });
for (const t of ['board', 'led_wall']) more(t, (g, f) => { const m = MAT.chrome(); B(g, -f.w / 2 - 0.065, f.w / 2 + 0.065, f.h + 0.058, f.h + 0.064, f.d / 2 - 0.05, f.d / 2 - 0.015, m); B(g, -f.w / 2 - 0.065, f.w / 2 + 0.065, -0.064, -0.058, f.d / 2 - 0.05, f.d / 2 - 0.015, m); for (const sx of [-1, 1]) B(g, sx * f.w * 0.3 - 0.03, sx * f.w * 0.3 + 0.03, f.h * 0.3, f.h * 0.7, -f.d / 2 - 0.03, -f.d / 2, MAT.matte()); });
more('rig_model', (g, f) => { const s = f.w, y = (f.pedestal ?? 0.95) + 0.01, m = mat('derrick2', () => new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.55 }));

// ---------------------------------------------------------------- V24: detale pozostałych 16 typów (tylko prostopadłościany/cylindry, bez tekstur)
more('videowall', (g, f) => { // cokół z mosiężnym wykończeniem i listwy boczne
  B(g, -f.w / 2, f.w / 2, 0, 0.05, -0.04, 0.05, MAT.black()); B(g, -f.w / 2, f.w / 2, 0.05, 0.056, 0.05, 0.062, MAT.brass());
  for (const sx of [-1, 1]) B(g, sx * f.w / 2 - 0.01, sx * f.w / 2 + 0.01, 0.05, (f.screenY ?? 1.1) + 1.7, -0.04, 0.05, MAT.brass());
});
more('ticker', (g, f) => { // mosiężne zakończenia i listwa dolna
  for (const sx of [-1, 1]) B(g, sx * f.w / 2 - 0.012, sx * f.w / 2 + 0.012, -0.005, f.h + 0.005, -f.d / 2 - 0.005, f.d / 2, MAT.brass());
  B(g, -f.w / 2, f.w / 2, -0.012, 0.0, -f.d / 2, f.d / 2, MAT.brass());
});
more('sign', (g, f) => { // mosiężna rama i 4 wkręty dystansowe
  const t = 0.012, z0 = 0.0, z1 = 0.02;
  B(g, -f.w / 2 - t, f.w / 2 + t, f.h, f.h + t, z0, z1, MAT.brass()); B(g, -f.w / 2 - t, f.w / 2 + t, -t, 0, z0, z1, MAT.brass());
  for (const sx of [-1, 1]) B(g, sx * f.w / 2 + (sx > 0 ? 0 : -t), sx * f.w / 2 + (sx > 0 ? t : 0), 0, f.h, z0, z1, MAT.brass());
  for (const sx of [-1, 1]) for (const sy of [0.15, 0.85]) cyl(g, 0.008, 0.008, 0.02, sx * (f.w / 2 - 0.05), f.h * sy, -0.02, MAT.chrome(), 6, Math.PI / 2);
});
more('coffee_table', (g, f) => { // mosiężna wstawka w blacie i fartuch
  const h = f.h ?? 0.42, i = 0.03;
  B(g, -f.w / 2 + i, f.w / 2 - i, h - 0.0005, h + 0.0015, -f.d / 2 + i, -f.d / 2 + i + 0.006, MAT.brass()); B(g, -f.w / 2 + i, f.w / 2 - i, h - 0.0005, h + 0.0015, f.d / 2 - i - 0.006, f.d / 2 - i, MAT.brass());
  B(g, -f.w / 2 + 0.03, f.w / 2 - 0.03, h - 0.085, h - 0.04, -f.d / 2 + 0.03, f.d / 2 - 0.03, MAT.walnut());
});
more('shelf', (g, f) => { // cokół i gzyms
  B(g, -f.w / 2, f.w / 2, 0, 0.06, -f.d / 2 + 0.02, f.d / 2 + 0.01, MAT.black()); B(g, -f.w / 2 - 0.01, f.w / 2 + 0.01, f.h, f.h + 0.025, -f.d / 2, f.d / 2 + 0.015, MAT.walnut());
});
more('table', (g, f) => { // ciemna krawędź blatu i skrzynka z przelotką na przewody
  B(g, -0.1, 0.1, 0.69, 0.725, -0.12, 0.12, MAT.black()); cyl(g, 0.035, 0.035, 0.004, 0, 0.7255, 0, MAT.chrome(), 14);
});
more('towel_disp', (g) => { // dźwignia, szczelina na ręcznik i zamek
  B(g, -0.06, 0.06, 0.06, 0.075, 0.06, 0.085, MAT.black()); B(g, -0.1, 0.1, 0.0, 0.012, 0.03, 0.062, MAT.black()); cyl(g, 0.008, 0.008, 0.008, 0.11, 0.3, 0.064, MAT.brass(), 8, Math.PI / 2);
});
more('kitchen', (g, f) => { // uchwyty szafek i cokół
  const w = f.w, d = f.d, h = f.h ?? 0.9, n = Math.round((w - 0.65) / 0.6);
  for (let i = 0; i < n; i++) { const x = -w / 2 + (w - 0.65) * (i + 0.5) / n; B(g, x - 0.1, x + 0.1, h - 0.1, h - 0.09, d / 2 - 0.02, d / 2 + 0.02, MAT.brass()); }
  B(g, -w / 2 + 0.01, w / 2 - 0.66, 0.0, 0.1, d / 2 - 0.08, d / 2 - 0.075, MAT.brass());
});
more('cabinet', (g, f) => { // gzyms, cokół mosiężny, wkładki zamków
  B(g, -f.w / 2 - 0.01, f.w / 2 + 0.01, f.h, f.h + 0.02, -f.d / 2 - 0.005, f.d / 2 + 0.01, MAT.walnut());
  B(g, -f.w / 2 + 0.03, f.w / 2 - 0.03, 0.055, 0.06, f.d / 2 - 0.05, f.d / 2 - 0.045, MAT.brass());
  for (let i = 0; i < (f.doors ?? Math.max(1, Math.round(f.w / 0.6))); i++) { const x = -f.w / 2 + f.w * (i + 0.5) / (f.doors ?? Math.max(1, Math.round(f.w / 0.6))); cyl(g, 0.008, 0.008, 0.004, x, f.h - 0.14, f.d / 2 + 0.002, MAT.chrome(), 8, Math.PI / 2); }
});
more('printer', (g) => { // panel przycisków, taca wyjściowa i dioda
  B(g, 0.1, 0.25, 0.975, 0.99, 0.14, 0.26, MAT.black()); for (let i = 0; i < 4; i++) B(g, 0.11 + i * 0.035, 0.135 + i * 0.035, 0.99, 0.994, 0.2, 0.225, MAT.ceramic());
  B(g, -0.24, 0.24, 0.46, 0.475, 0.27, 0.4, MAT.matte()); B(g, 0.2, 0.22, 0.99, 0.994, 0.17, 0.19, MAT.led());
});
more('whiteboard', (g, f) => { // półka na markery z 3 markerami i narożniki
  B(g, -0.3, 0.3, -0.03, -0.012, 0, 0.06, MAT.chrome());
  [0x1f3f8f, 0xb2302a, 0x1f6b3a].forEach((c, i) => B(g, -0.12 + i * 0.1, -0.12 + i * 0.1 + 0.09, -0.012, 0.0, 0.015, 0.03, mat('mk' + i, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }))));
});
more('binders', (g, f) => { // dwa podpórki
  for (const sx of [-1, 1]) B(g, sx * ((f.w ?? 1) / 2 + 0.005) - 0.004, sx * ((f.w ?? 1) / 2 + 0.005) + 0.004, 0, 0.26, -0.13, 0.13, MAT.black());
});
more('camera_bar', (g) => { // wspornik, soczewka i dioda
  B(g, -0.02, 0.02, 0.08, 0.2, -0.03, 0.0, MAT.black()); cyl(g, 0.012, 0.012, 0.006, 0, 0.04, 0.046, MAT.black(), 12, Math.PI / 2); B(g, 0.3, 0.32, 0.055, 0.065, 0.04, 0.043, MAT.led());
});
more('speakerphone', (g) => { // chromowany pierścień i trzy przyciski
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.004, 5, 24), MAT.chrome()); r.rotation.x = Math.PI / 2; r.position.y = 0.031; g.add(r);
  for (const a of [0, 2.094, 4.188]) cyl(g, 0.012, 0.012, 0.004, Math.cos(a) * 0.07, 0.032, Math.sin(a) * 0.07, MAT.chrome(), 8);
});
more('barstool', (g, f) => { // lamówka siedziska i trzy stopki
  const h = f.h ?? 0.75, p = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 5, 24), MAT.brass()); p.rotation.x = Math.PI / 2; p.position.y = h - 0.07; g.add(p);
});
more('console', (g, f) => { // podstawka, szczelina na dysk, dioda i żebra wentylacyjne
  B(g, -f.w / 2 - 0.03, f.w / 2 + 0.03, -0.0, 0.012, -f.d / 2 - 0.01, f.d / 2 + 0.01, MAT.black());
  B(g, -f.w / 2 + 0.01, f.w / 2 - 0.01, f.h * 0.7, f.h * 0.7 + 0.004, f.d / 2, f.d / 2 + 0.003, MAT.black()); B(g, -0.01, 0.01, f.h * 0.9, f.h * 0.9 + 0.012, f.d / 2, f.d / 2 + 0.003, MAT.led());
  for (let i = 0; i < 5; i++) B(g, f.w / 2, f.w / 2 + 0.003, 0.05 + i * 0.012, 0.055 + i * 0.012, -f.d / 2 + 0.03, f.d / 2 - 0.03, MAT.black());
});
  const bx = s * 0.2, bz = s * 0.18, base = s * 0.07, topw = s * 0.02, H = s * 0.6;
  const corner = (k, lv) => { const t = lv / 3, w = base + (topw - base) * t; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(bx + a * w, y + s * 0.42 + H * t, bz + b * w))[k]; };
  for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 4; k++) { const A = corner(k, lv), B2 = corner(k, lv + 1), A2 = corner((k + 1) % 4, lv), B3 = corner((k + 1) % 4, lv + 1);
    for (const [p, q] of [[A, B2], [B2, A2], [A, B3]]) { const d = q.clone().sub(p), c = cyl(g, 0.0035, 0.0035, d.length(), (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, m, 4); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } }
  const boom = cyl(g, 0.004, 0.004, s * 0.35, -s * 0.2, y + s * 0.62, s * 0.3, m, 4, 0, Math.PI / 2 - 0.5); }); // żuraw

export function setContext(ctx) { C = ctx; }
// ---------------------------------------------------------------- V25: tablica korkowa i laptop prezesa
export const CORK = { frame: 0.06, face: 0.013 }; // szerokość ramy i zagłębienie powierzchni korka od przodu (m)
BUILDERS.corkboard = (g, f) => { // tablica korkowa w ramie z ciemnego orzecha; notatki dodaje world.js (z rejestru modułów)
  const w = f.w ?? 1.6, h = f.h ?? 1.0, d = f.d ?? 0.05, fr = CORK.frame, zf = d / 2 - CORK.face;
  const frameM = mat('corkFrame', () => { const m = C.M.wood.clone(); m.color = new THREE.Color(0x5a3d2e); m.roughness = 0.5; return m; });
  const corkT = mat('corkTex', () => canvasTex(512, 320, (x, W, H) => {
    x.fillStyle = '#8f6a43'; x.fillRect(0, 0, W, H); const r = R(61);
    for (let i = 0; i < 5200; i++) { const a = r(); x.fillStyle = a < 0.5 ? `rgba(120,76,38,${0.18 + r() * 0.3})` : a < 0.8 ? `rgba(214,170,112,${0.18 + r() * 0.3})` : `rgba(82,50,26,${0.2 + r() * 0.3})`; const s = 1 + r() * 3.4; x.beginPath(); x.ellipse(r() * W, r() * H, s, s * (0.5 + r() * 0.7), r() * 3, 0, 6.3); x.fill(); }
    const gr = x.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,16,6,0.28)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  }));
  const corkM = mat('corkMat', () => new THREE.MeshStandardMaterial({ map: corkT, bumpMap: corkT, bumpScale: 1.6, color: 0xd8c4a8, roughness: 0.96, metalness: 0 }));
  B(g, -w / 2 + fr * 0.5, w / 2 - fr * 0.5, fr * 0.5, h - fr * 0.5, -d / 2, zf, mat('corkBack', () => new THREE.MeshStandardMaterial({ color: 0x1b1612, roughness: 0.9 })));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * fr, h - 2 * fr), corkM); face.position.set(0, h / 2, zf + 0.0005); face.receiveShadow = true; g.add(face);
  RB(g, -w / 2, w / 2, 0, fr, -d / 2, d / 2, frameM, 0.012); RB(g, -w / 2, w / 2, h - fr, h, -d / 2, d / 2, frameM, 0.012);
  RB(g, -w / 2, -w / 2 + fr, fr, h - fr, -d / 2, d / 2, frameM, 0.012); RB(g, w / 2 - fr, w / 2, fr, h - fr, -d / 2, d / 2, frameM, 0.012);
  const lip = mat('corkLip', () => new THREE.MeshStandardMaterial({ color: 0x2a1c13, roughness: 0.7 })); // wewnętrzna listwa tworzy cień przy krawędzi korka
  B(g, -w / 2 + fr, w / 2 - fr, fr, fr + 0.007, zf, d / 2 - 0.002, lip); B(g, -w / 2 + fr, w / 2 - fr, h - fr - 0.007, h - fr, zf, d / 2 - 0.002, lip);
  B(g, -w / 2 + fr, -w / 2 + fr + 0.007, fr, h - fr, zf, d / 2 - 0.002, lip); B(g, w / 2 - fr - 0.007, w / 2 - fr, fr, h - fr, zf, d / 2 - 0.002, lip);
  B(g, -0.1, 0.1, 0.016, 0.044, d / 2 - 0.001, d / 2 + 0.002, MAT.brass()); // mosiężna tabliczka na dolnej listwie
};
BUILDERS.laptop = (g, f) => { // otwarty laptop 14": aluminiowa obudowa, klawiatura, touchpad, zawiasy, ekran z podglądem modułu finansowego (bez danych)
  const w = f.w ?? 0.32, d = f.d ?? 0.225, hy = 0.0175, hz = -d / 2 + 0.005, al = Math.PI * -105 / 180, L = 0.215, t = 0.0055;
  const alu = mat('lapAlu', () => new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.36, metalness: 0.85 }));
  RB(g, -w / 2, w / 2, 0.003, 0.0165, -d / 2, d / 2, alu, 0.004);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.007, 0.007, 0.003, sx * (w / 2 - 0.02), 0.0015, sz * (d / 2 - 0.02), MAT.black(), 8);
  const keyT = mat('lapKeys', () => canvasTex(1024, 360, (x, W, H) => {
    x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, W, H); const rows = [[14, 0.62], [14, 1], [14, 1], [13, 1], [12, 1]]; const gap = 7;
    rows.forEach(([n, hh], r) => { const kh = (H - 6 * gap) / 5.6 * (r === 0 ? 0.62 : 1), y = gap + r * ((H - 6 * gap) / 5.6 + gap) - (r ? ((H - 6 * gap) / 5.6) * 0.38 : 0), kw = (W - (n + 1) * gap) / n; for (let i = 0; i < n; i++) { const xx = gap + i * (kw + gap); x.fillStyle = '#1d1f23'; x.beginPath(); x.roundRect(xx, y, kw, kh, 6); x.fill(); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(xx + 3, y + 2, kw - 6, 3); } });
  }));
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.272, 0.095), new THREE.MeshStandardMaterial({ map: keyT, roughness: 0.55 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0167, -0.03); kb.receiveShadow = true; g.add(kb);
  const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.112, 0.07), mat('lapPad', () => new THREE.MeshStandardMaterial({ color: 0x7f8288, roughness: 0.28, metalness: 0.7 }))); tp.rotation.x = -Math.PI / 2; tp.position.set(0, 0.0168, 0.056); g.add(tp);
  RB(g, -0.058, 0.058, 0.0166, 0.0171, 0.0195, 0.0215, MAT.black(), 0.0004); // obrys touchpada
  cyl(g, 0.0055, 0.0055, w * 0.62, 0, hy, hz, MAT.black(), 10, 0, Math.PI / 2); // zawias
  const place = (m, lx, ly, lz, extra = 0) => { m.rotation.x = al + extra; m.position.set(lx, hy + (ly * Math.cos(al) - lz * Math.sin(al)), hz + (ly * Math.sin(al) + lz * Math.cos(al))); m.castShadow = true; g.add(m); return m; };
  place(new THREE.Mesh(RB_GEO(w, t, L, 0.003), alu), 0, t / 2 + 0.0008, L / 2 + 0.003);
  place(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.012, L - 0.008), mat('lapBezel', () => new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.5 }))), 0, 0.0006, L / 2 + 0.003, Math.PI / 2);
  const scrT = mat('lapScreen', () => canvasTex(1024, 640, (x, W, H) => { // podgląd interfejsu: same kształty i zamaskowane wartości – żadnych prywatnych danych
    x.fillStyle = '#0d0f12'; x.fillRect(0, 0, W, H); x.fillStyle = '#16181c'; x.fillRect(0, 0, W, 54); x.fillStyle = '#e9b949'; x.font = '600 24px system-ui,sans-serif'; x.fillText('BARB GROUP  ·  Finanse', 26, 35);
    x.fillStyle = '#9a948a'; x.font = '20px system-ui,sans-serif'; x.fillText('Moje zobowiązania finansowe', W - 340, 35);
    for (let i = 0; i < 4; i++) { const cx = 26 + i * 246; x.fillStyle = '#17191d'; x.beginPath(); x.roundRect(cx, 76, 232, 92, 12); x.fill(); x.fillStyle = '#6f6a60'; x.fillRect(cx + 16, 96, 96 + i * 8, 8); x.fillStyle = '#d8d2c4'; x.font = '600 34px system-ui,sans-serif'; x.fillText('•••• ••', cx + 16, 148); }
    x.fillStyle = '#17191d'; x.beginPath(); x.roundRect(26, 190, 590, 270, 14); x.fill(); x.strokeStyle = '#2a2d33'; x.lineWidth = 1; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(50, 220 + i * 50); x.lineTo(592, 220 + i * 50); x.stroke(); }
    x.strokeStyle = '#e9b949'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 24; i++) { const px = 50 + i * 22.6, py = 240 + i * 7 + Math.sin(i * 0.9) * 9; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    x.fillStyle = '#17191d'; x.beginPath(); x.roundRect(640, 190, 358, 270, 14); x.fill(); x.lineWidth = 22; x.strokeStyle = '#26282d'; x.beginPath(); x.arc(819, 325, 78, 0, 6.3); x.stroke(); x.strokeStyle = '#e9b949'; x.beginPath(); x.arc(819, 325, 78, -1.57, 1.1); x.stroke();
    for (let i = 0; i < 3; i++) { x.fillStyle = '#17191d'; x.beginPath(); x.roundRect(26 + i * 330, 482, 316, 120, 12); x.fill(); x.fillStyle = '#26282d'; x.beginPath(); x.roundRect(46 + i * 330, 516, 276, 10, 5); x.fill(); x.fillStyle = '#b8862b'; x.beginPath(); x.roundRect(46 + i * 330, 516, 90 + i * 70, 10, 5); x.fill(); x.fillStyle = '#6f6a60'; x.fillRect(46 + i * 330, 498, 120, 8); }
  }));
  place(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.026, L - 0.02), emissive(scrT, 0.85)), 0, 0.0003, L / 2 + 0.003, Math.PI / 2);
  place(new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.0006, 8), MAT.led()), 0, 0.0003, L - 0.004 + 0.003, 0);
};

export function hasModel(type) { return !!BUILDERS[type]; }
export function buildModel(f) {
  const g = new THREE.Group();
  (BUILDERS[f.type] || BUILDERS.box)(g, f);
  g.traverse(o => { if (o.isMesh && o.castShadow === undefined) o.castShadow = true; });
  return g;
}
