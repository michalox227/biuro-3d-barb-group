import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { initWorld, world, settings } from './world.js';
import { initDebtModule } from './debt_panel.js';
import { HALL, MEZZ, STAIRS, GROUND_BLOCK, ROOMS, SLEEP, CAPSULES, START_VIEW, DOOR_PLAN, BAL_PLAN } from './layout.js';
import { FURNITURE } from './furniture.js';
import { openPlan } from './plan.js';
import { buildModel, setContext, tickScreens } from './models.js';

// Współrzędne projektu (x prawo, y góra, z w głąb hali) -> świat three.js (z odwrócone).
const W = (x, y, z) => new THREE.Vector3(x, y, -z);
const room = id => ROOMS.find(r => r.id === id);
const deg = THREE.MathUtils.degToRad;

// ---------------------------------------------------------------- renderer
const host = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); // AA robi MSAA w composerze
// jakość adaptacyjna: w ruchu niższa rozdzielczość (płynność), po zatrzymaniu pełna ostrość + AO
const QUALITY = { hi: Math.min(Math.max(devicePixelRatio, 1.5), 2), lo: 0 };
QUALITY.lo = Math.max(0.75, QUALITY.hi * 0.55);
renderer.setPixelRatio(QUALITY.hi);
renderer.setSize(host.clientWidth, host.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.035; // +15% jaśniej (było 0.9)
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // scena jest statyczna: cienie liczymy tylko przy zmianach
renderer.shadowMap.needsUpdate = true;
host.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(host.clientWidth, host.clientHeight);
labelRenderer.domElement.className = 'labels';
host.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
{ // niebo: gradient (mapowanie sferyczne)
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#5f86ad'); gr.addColorStop(0.42, '#a9c1d3'); gr.addColorStop(0.5, '#dfe6ea'); gr.addColorStop(0.52, '#8d8f86'); gr.addColorStop(1, '#5d5f58');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(START_VIEW.fov, host.clientWidth / host.clientHeight, 0.05, 400);
camera.rotation.order = 'YXZ';

// Struktura sceny: budynek / pomieszczenia / wyposażenie
const G = {};
const grp = (name, parent = scene) => { const g = new THREE.Group(); g.name = name; parent.add(g); return g; };
G.building = grp('budynek');
G.structure = grp('konstrukcja', G.building);
G.roof = grp('dach', G.building);
G.mezz = grp('antresola', G.building);
G.exterior = grp('otoczenie');
G.rooms = grp('pomieszczenia');
G.ceilings = grp('stropy_parteru');
G.furniture = grp('wyposazenie');
G.labels = grp('podpisy');
G.tech = grp('techniczne'); G.tech.visible = /tech/.test(location.hash);
const roomGroups = {};
for (const r of ROOMS) { const g = grp(r.id, G.rooms); g.userData.room = r; roomGroups[r.id] = g; }
for (const c of CAPSULES) { const g = grp(c.id, roomGroups.strefa_snu); g.userData.capsule = c; roomGroups[c.id] = g; }
const upperCeilings = [];

// ---------------------------------------------------------------- tekstury
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function tex(size, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// mapy wysokości i chropowatości: osobne dane (linear, nie sRGB), nie kopie tekstury koloru
const texL = (size, draw) => tex(size, draw, false);
const grey = v => `rgb(${v},${v},${v})`;
function noiseH(g, s, r, base, amp, n) { g.fillStyle = grey(base); g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(255, base + (r() - 0.5) * amp)); g.fillStyle = grey(v | 0); g.fillRect(r() * s, r() * s, 1 + r() * 1.6, 1 + r() * 1.6); } }
function blobs(g, s, r, n, light, dark, rmin, rmax) {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, rad = rmin + r() * (rmax - rmin);
    const col = r() < 0.5 ? light : dark;
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, `rgba(${col},${0.04 + r() * 0.07})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
}
function specks(g, s, r, n, a) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '35,32,30' : '255,255,255'},${r() * a})`; g.fillRect(r() * s, r() * s, 1 + r() * 1.6, 1 + r() * 1.6); }
}
const T = {
  concrete: tex(512, (g, s) => { const r = rng(3); g.fillStyle = '#373736'; g.fillRect(0, 0, s, s); blobs(g, s, r, 80, '105,104,100', '12,11,10', 20, 120); specks(g, s, r, 9000, 0.16);
    g.strokeStyle = 'rgba(14,13,12,.7)'; g.lineWidth = 2; g.strokeRect(1, 1, s - 2, s - 2); g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
    g.fillStyle = 'rgba(10,9,8,.85)'; for (const [px, py] of [[.17, .25], [.5, .25], [.83, .25], [.17, .75], [.5, .75], [.83, .75]]) { g.beginPath(); g.arc(px * s, py * s, 3.5, 0, 7); g.fill(); } }),
  floor: tex(1024, (g, s) => { const r = rng(7); g.fillStyle = '#4e4d4b'; g.fillRect(0, 0, s, s); blobs(g, s, r, 40, '255,255,255', '90,84,78', 60, 260); specks(g, s, r, 16000, 0.08);
    g.strokeStyle = 'rgba(25,24,22,.6)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); }),
  concreteH: texL(512, (g, s) => { const r = rng(31); noiseH(g, s, r, 140, 70, 14000); blobs(g, s, r, 50, '210,210,210', '60,60,60', 10, 60);
    g.strokeStyle = 'rgb(40,40,40)'; g.lineWidth = 3; g.strokeRect(1, 1, s - 2, s - 2); g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
    g.fillStyle = 'rgb(25,25,25)'; for (const [px, py] of [[.17, .25], [.5, .25], [.83, .25], [.17, .75], [.5, .75], [.83, .75]]) { g.beginPath(); g.arc(px * s, py * s, 4, 0, 7); g.fill(); } }),
  floorH: texL(512, (g, s) => { const r = rng(37); noiseH(g, s, r, 150, 40, 22000); blobs(g, s, r, 30, '200,200,200', '90,90,90', 30, 120);
    g.fillStyle = 'rgb(60,60,60)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(r() * s, r() * s, 0.6 + r() * 1.4, 0, 7); g.fill(); } }),
  floorR: texL(512, (g, s) => { const r = rng(41); g.fillStyle = grey(92); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, rad = 30 + r() * 140, v = r() < 0.5 ? 72 : 118; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, `rgba(${v},${v},${v},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); } }
    g.strokeStyle = grey(140); g.lineWidth = 3; g.strokeRect(0, 0, s, s); }),
  woodH: texL(512, (g, s) => { const r = rng(43); const n = 10, w = s / n; g.fillStyle = grey(140); g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 22; k++) { g.strokeStyle = grey(110 + (r() * 60 | 0)); g.lineWidth = 1 + r() * 1.5; const x = i * w + r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 6 - 3, s * .3, x + r() * 6 - 3, s * .7, x, s); g.stroke(); } g.fillStyle = 'rgb(30,30,30)'; g.fillRect(i * w, 0, 3, s); } }),
  oakH: texL(512, (g, s) => { const r = rng(47); const pw = s / 12; g.fillStyle = grey(140); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) { let y = -r() * s; while (y < s) { const L = s * (0.35 + r() * 0.4); for (let k = 0; k < 10; k++) { g.strokeStyle = grey(115 + (r() * 55 | 0)); g.beginPath(); const x = i * pw + r() * pw; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y + L); g.stroke(); } g.fillStyle = 'rgb(30,30,30)'; g.fillRect(i * pw, y, pw, 2); y += L; } g.fillStyle = 'rgb(30,30,30)'; g.fillRect(i * pw, 0, 2, s); } }),
  corr: tex(256, (g, s) => { for (let x = 0; x < s; x++) { const p = (x % (s / 5)) / (s / 5); const v = p < 0.3 ? 70 : p < 0.42 ? 70 - (p - 0.3) / 0.12 * 26 : p < 0.88 ? 44 : 44 + (p - 0.88) / 0.12 * 26; g.fillStyle = `rgb(${v},${v + 3},${v + 7})`; g.fillRect(x, 0, 1, s); } const r = rng(9); specks(g, s, r, 1500, 0.05); }),
  corrRoof: tex(256, (g, s) => { for (let y = 0; y < s; y++) { const p = (y % (s / 5)) / (s / 5); const v = p < 0.3 ? 66 : p < 0.42 ? 66 - (p - 0.3) / 0.12 * 24 : p < 0.88 ? 42 : 42 + (p - 0.88) / 0.12 * 24; g.fillStyle = `rgb(${v},${v + 2},${v + 5})`; g.fillRect(0, y, s, 1); } }),
  wood: tex(512, (g, s) => { const r = rng(11); const n = 10, w = s / n; for (let i = 0; i < n; i++) { const h = 20 + r() * 7, l = 22 + r() * 8; g.fillStyle = `hsl(${h},34%,${l}%)`; g.fillRect(i * w, 0, w, s);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(25,12,4,${0.12 + r() * 0.18})`; g.lineWidth = 1 + r(); const x = i * w + r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 6 - 3, s * .3, x + r() * 6 - 3, s * .7, x, s); g.stroke(); }
      g.fillStyle = 'rgba(8,5,3,.85)'; g.fillRect(i * w, 0, 3, s); } }),
  oak: tex(512, (g, s) => { const r = rng(29); const pw = s / 12; for (let i = 0; i < 12; i++) { let y = -r() * s; while (y < s) { const L = s * (0.35 + r() * 0.4), l = 14 + r() * 8; g.fillStyle = `hsl(${24 + r() * 6},${22 + r() * 8}%,${l}%)`; g.fillRect(i * pw, y, pw, L); for (let k = 0; k < 8; k++) { g.strokeStyle = `rgba(0,0,0,${0.1 + r() * 0.15})`; g.beginPath(); const x = i * pw + r() * pw; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y + L); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(i * pw, y, pw, 2); y += L; } g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(i * pw, 0, 2, s); } }),
  felt: tex(256, (g, s) => { const r = rng(13); g.fillStyle = '#302e2b'; g.fillRect(0, 0, s, s); specks(g, s, r, 6000, 0.12); g.fillStyle = 'rgba(30,28,25,.35)'; g.fillRect(0, 0, 3, s); }),
  mesh: tex(128, (g, s) => { g.clearRect(0, 0, s, s); g.strokeStyle = 'rgba(28,29,31,1)'; g.lineWidth = 3; const k = s / 4; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k + s, s); g.stroke(); g.beginPath(); g.moveTo(i * k + s, 0); g.lineTo(i * k, s); g.stroke(); } }),
  plate: tex(128, (g, s) => { g.fillStyle = '#4a4d51'; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(150,155,160,.5)'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate((x + .5) * s / 4, (y + .5) * s / 4); g.rotate((x + y) % 2 ? .78 : -.78); g.fillRect(-9, -2, 18, 4); g.restore(); } }),
  grass: tex(256, (g, s) => { const r = rng(17); g.fillStyle = '#6d7a55'; g.fillRect(0, 0, s, s); blobs(g, s, r, 40, '160,170,110', '40,50,30', 10, 60); specks(g, s, r, 8000, 0.2); }),
  asphalt: tex(256, (g, s) => { const r = rng(19); g.fillStyle = '#626465'; g.fillRect(0, 0, s, s); specks(g, s, r, 12000, 0.22); }),
};

function std(o) { const { tile, ...rest } = o; const m = new THREE.MeshStandardMaterial(rest); m.userData.tile = tile; return m; }
const M = {
  concrete: std({ map: T.concrete, bumpMap: T.concreteH, bumpScale: 0.9, roughness: 0.84, tile: 2.4 }),
  floor: std({ map: T.floor, bumpMap: T.floorH, bumpScale: 0.35, roughness: 1, roughnessMap: T.floorR, metalness: 0.0, envMapIntensity: 1.0, tile: 6 }),
  metal: std({ map: T.corr, bumpMap: T.corr, bumpScale: 1.5, roughness: 0.55, metalness: 0.45, tile: 1 }),
  roof: std({ map: T.corrRoof, bumpMap: T.corrRoof, bumpScale: 1.5, roughness: 0.6, metalness: 0.4, tile: 1, side: THREE.DoubleSide }),
  steel: std({ color: 0x1b1c1e, roughness: 0.46, metalness: 0.7 }),
  galv: std({ color: 0x9aa0a4, roughness: 0.36, metalness: 0.9 }),
  gasket: std({ color: 0x0c0d0e, roughness: 0.9 }),
  wood: std({ map: T.wood, bumpMap: T.woodH, bumpScale: 0.45, roughness: 0.58, tile: 1.2 }),
  oak: std({ map: T.oak, bumpMap: T.oakH, bumpScale: 0.35, roughness: 0.38, envMapIntensity: 1.0, tile: 2.4 }),
  felt: std({ map: T.felt, roughness: 1, tile: 1.2 }),
  door: std({ color: 0x151618, roughness: 0.45, metalness: 0.3 }),
  hpl: std({ color: 0x2a2c2f, roughness: 0.45 }),
  mirror: std({ color: 0xdfe6ea, roughness: 0.02, metalness: 1 }),
  plate: std({ map: T.plate, roughness: 0.45, metalness: 0.65, tile: 0.45 }),
  mesh: std({ map: T.mesh, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5, tile: 0.22 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xb8d0d4, transparent: true, opacity: 0.13, roughness: 0.03, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
  skyGlass: new THREE.MeshStandardMaterial({ color: 0xdfeff5, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffdcb0, emissiveIntensity: 2.6 }),
  pendant: new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 0.9, emissive: 0xffd9a8, emissiveIntensity: 0.45 }),
  led: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc98a, emissiveIntensity: 1.6 }),
  grass: std({ map: T.grass, roughness: 1, tile: 6 }),
  asphalt: std({ map: T.asphalt, roughness: 0.95, tile: 4 }),
  mark: new THREE.LineDashedMaterial({ color: 0x8a6a3c, dashSize: 0.18, gapSize: 0.12 }),
};

// ---------------------------------------------------------------- pomocnicze bryły
const colliders = []; // {x0,x1,z0,z1,y0,y1} w układzie projektu
function scaleUV(geo, sx, sy, sz, tile, ox, oy, oz) {
  const uv = geo.attributes.uv;
  const d = [[sz, sy, oz, oy], [sz, sy, oz, oy], [sx, sz, ox, oz], [sx, sz, ox, oz], [sx, sy, ox, oy], [sx, sy, ox, oy]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, (uv.getX(k) * d[f][0] + d[f][2]) / tile, (uv.getY(k) * d[f][1] + d[f][3]) / tile); }
}
// rbox: surowe współrzędne lokalne three.js (min..max)
function rbox(parent, x0, x1, y0, y1, z0, z1, mat, o = {}) {
  const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  if (mat.userData && mat.userData.tile) scaleUV(geo, sx, sy, sz, mat.userData.tile, x0, y0, z0);
  const m = new THREE.Mesh(geo, mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = o.cast ?? !mat.transparent; m.receiveShadow = o.receive ?? true;
  if (o.name) m.name = o.name;
  parent.add(m); return m;
}
// box: współrzędne projektu (z w głąb hali); collide = przeszkoda w trybie spaceru
function box(parent, x0, x1, y0, y1, z0, z1, mat, o = {}) {
  const m = rbox(parent, x0, x1, y0, y1, -z1, -z0, mat, o);
  if (o.collide) colliders.push({ x0, x1, z0, z1, y0, y1 });
  return m;
}
function collider(x0, x1, z0, z1, y0, y1) { colliders.push({ x0, x1, z0, z1, y0, y1 }); }
function beam(parent, a, b, w, h, mat) { // a, b: wektory świata; belka w płaszczyźnie pionowej
  const d = b.clone().sub(a); const len = d.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// ściana z otworami prostokątnymi; axis 'x' = biegnie wzdłuż x (stałe z c0..c1), 'z' = wzdłuż z (stałe x c0..c1)
function panel(parent, axis, c0, c1, a0, a1, y0, y1, holes, mat, o = {}) {
  const hs = holes.map(h => ({ a0: Math.max(h.a0, a0), a1: Math.min(h.a1, a1), y0: Math.max(h.y0, y0), y1: Math.min(h.y1, y1) })).filter(h => h.a1 > h.a0 + 1e-6 && h.y1 > h.y0 + 1e-6);
  const xs = [a0, a1, ...hs.flatMap(h => [h.a0, h.a1])].sort((p, q) => p - q).filter((v, i, arr) => i === 0 || v - arr[i - 1] > 1e-6);
  const put = (s0, s1, ya, yb) => axis === 'z' ? box(parent, c0, c1, ya, yb, s0, s1, mat, o) : box(parent, s0, s1, ya, yb, c0, c1, mat, o);
  for (let i = 0; i < xs.length - 1; i++) {
    const s0 = xs[i], s1 = xs[i + 1], mid = (s0 + s1) / 2;
    const cover = hs.filter(h => h.a0 <= mid && h.a1 >= mid).sort((p, q) => p.y0 - q.y0);
    let yy = y0;
    for (const h of cover) { if (h.y0 > yy + 1e-6) put(s0, s1, yy, h.y0); yy = Math.max(yy, h.y1); }
    if (yy < y1 - 1e-6) put(s0, s1, yy, y1);
  }
}
// przemysłowe okno w stalowej ramie z podziałami
function steelWindow(parent, axis, c, a0, a1, y0, y1, cell = 0.62) {
  const t = 0.07, f = 0.06, b = 0.035;
  const B = (p0, p1, q0, q1, mat, o) => axis === 'z' ? box(parent, c - t / 2, c + t / 2, q0, q1, p0, p1, mat, o) : box(parent, p0, p1, q0, q1, c - t / 2, c + t / 2, mat, o);
  const G2 = (p0, p1, q0, q1) => axis === 'z' ? box(parent, c - 0.01, c + 0.01, q0, q1, p0, p1, M.glass, { cast: false }) : box(parent, p0, p1, q0, q1, c - 0.01, c + 0.01, M.glass, { cast: false });
  G2(a0, a1, y0, y1);
  B(a0, a1, y0, y0 + f, M.steel); B(a0, a1, y1 - f, y1, M.steel); B(a0, a0 + f, y0, y1, M.steel); B(a1 - f, a1, y0, y1, M.steel);
  const nc = Math.max(1, Math.round((a1 - a0) / cell)), nr = Math.max(1, Math.round((y1 - y0) / cell));
  for (let i = 1; i < nc; i++) { const p = a0 + (a1 - a0) * i / nc; B(p - b / 2, p + b / 2, y0, y1, M.steel); }
  for (let i = 1; i < nr; i++) { const q = y0 + (y1 - y0) * i / nr; B(a0, a1, q - b / 2, q + b / 2, M.steel); }
}

// ---------------------------------------------------------------- drzwi (otwierają się automatycznie przy podejściu)
const doors = [];
function addDoor(parent, { axis, c, a, b, y0 = 0, h = 2.2, kind = 'solid', swing = 1, double = false, t = 0.05 }) {
  DOOR_PLAN.push({ axis, c, a, b, level: y0 > 3 ? 1 : 0, double, kind, swing });
  const leaves = double ? [[a, (a + b) / 2, 'a'], [(a + b) / 2, b, 'b']] : [[a, b, 'a']];
  for (const [la, lb, hinge] of leaves) {
    const w = lb - la, pivot = new THREE.Group(); pivot.userData.noMerge = true; // ruchome — nie scalać
    const hx = hinge === 'a' ? la : lb;
    if (axis === 'x') pivot.position.copy(W(hx, y0, c)); else pivot.position.copy(W(c, y0, hx));
    const leaf = new THREE.Group(); pivot.add(leaf);
    // skrzydło budujemy wzdłuż lokalnej osi X (od zawiasu), potem obracamy
    const dir = hinge === 'a' ? 1 : -1;
    const lx0 = dir > 0 ? 0.01 : -w + 0.01, lx1 = dir > 0 ? w - 0.01 : -0.01;
    if (kind === 'glass') {
      rbox(leaf, lx0, lx1, 0, h, -0.012, 0.012, M.glass, { cast: false });
      const fr = 0.05;
      rbox(leaf, lx0, lx1, 0, fr, -t / 2, t / 2, M.steel); rbox(leaf, lx0, lx1, h - fr, h, -t / 2, t / 2, M.steel);
      rbox(leaf, lx0, lx0 + fr, 0, h, -t / 2, t / 2, M.steel); rbox(leaf, lx1 - fr, lx1, 0, h, -t / 2, t / 2, M.steel);
    } else {
      rbox(leaf, lx0, lx1, 0, h, -t / 2, t / 2, kind === 'hpl' ? M.hpl : M.door);
    }
    const hxl = dir > 0 ? lx1 - 0.09 : lx0 + 0.09; // klamka / uchwyt po stronie przeciwnej do zawiasu
    rbox(leaf, hxl - 0.015, hxl + 0.015, h * 0.42, h * 0.42 + (kind === 'glass' ? 0.6 : 0.03), -t / 2 - 0.05, t / 2 + 0.05, M.steel);
    const hxp = dir > 0 ? lx0 : lx1; // zawiasy (3 szt.) po stronie obrotu + zamykacz w skrzydłach pełnych
    for (const hy of [h * 0.1, h * 0.5, h * 0.9]) rbox(leaf, hxp - 0.013, hxp + 0.013, hy - 0.05, hy + 0.05, -t / 2 - 0.012, t / 2 + 0.012, M.steel);
    if (kind !== 'glass') rbox(leaf, (lx0 + lx1) / 2 - 0.15, (lx0 + lx1) / 2 + 0.15, h - 0.1, h - 0.045, t / 2, t / 2 + 0.04, M.steel);
    if (axis === 'z') leaf.rotation.y = Math.PI / 2; // lokalne X -> wzdłuż z projektu (kierunek zapisany w geometrii)
    // kąt otwarcia: swing +1 = w stronę rosnącego z (axis x) lub rosnącego x (axis z)
    const open = axis === 'x' ? dir * swing * Math.PI / 2 * 0.92 : -dir * swing * Math.PI / 2 * 0.92;
    parent.add(pivot);
    if (la === a) { if (axis === 'x') box(parent, a, b, 0, 0.012, c - 0.05, c + 0.05, M.steel, { cast: false }); else box(parent, c - 0.05, c + 0.05, 0, 0.012, a, b, M.steel, { cast: false }); } // próg
    const center = axis === 'x' ? { x: (a + b) / 2, z: c } : { x: c, z: (a + b) / 2 };
    doors.push({ pivot, open, angle: 0, center, y0 });
  }
}
// przeszklenie w czarnych ramach z drzwiami; axis jak w panel(); doors: [{a,b,h,double,swing}]
function glazing(parent, axis, c, a0, a1, y0, y1, { mull = 1.25, doorList = [], transom = null, collide = true, fascia = null } = {}) {
  const t = 0.075, f = 0.06, gk = 0.012;
  const B = (p0, p1, q0, q1, mat, o = {}) => axis === 'z' ? box(parent, c - t / 2, c + t / 2, q0, q1, p0, p1, mat, o) : box(parent, p0, p1, q0, q1, c - t / 2, c + t / 2, mat, o);
  const Gk = (p0, p1, q0, q1) => axis === 'z' ? box(parent, c - 0.017, c + 0.017, q0, q1, p0, p1, M.gasket, { cast: false }) : box(parent, p0, p1, q0, q1, c - 0.017, c + 0.017, M.gasket, { cast: false });
  const Gl = (p0, p1, q0, q1, col) => {
    // uszczelka EPDM po obwodzie tafli (cztery cienkie listwy), potem szkło
    Gk(p0, p1, q0, q0 + gk); Gk(p0, p1, q1 - gk, q1); Gk(p0, p0 + gk, q0, q1); Gk(p1 - gk, p1, q0, q1);
    return axis === 'z' ? box(parent, c - 0.01, c + 0.01, q0, q1, p0, p1, M.glass, { cast: false, collide: col }) : box(parent, p0, p1, q0, q1, c - 0.01, c + 0.01, M.glass, { cast: false, collide: col });
  };
  const ds = [...doorList].sort((p, q) => p.a - q.a);
  const segs = []; let cur = a0;
  for (const d of ds) { if (d.a > cur) segs.push([cur, d.a]); cur = d.b; }
  if (cur < a1) segs.push([cur, a1]);
  for (const [s0, s1] of segs) {
    Gl(s0, s1, y0, y1, collide);
    const n = Math.max(1, Math.round((s1 - s0) / mull));
    for (let i = 0; i <= n; i++) { const p = s0 + (s1 - s0) * i / n; B(p - f / 2, p + f / 2, y0, y1, M.steel, { collide }); }
  }
  for (const d of ds) {
    const dh = y0 + (d.h ?? 2.2);
    if (dh < y1) Gl(d.a, d.b, dh, y1, false);
    B(d.a - f, d.a, y0, y1, M.steel); B(d.b, d.b + f, y0, y1, M.steel); B(d.a, d.b, dh, dh + f, M.steel);
    addDoor(parent, { axis, c, a: d.a, b: d.b, y0, h: (d.h ?? 2.2) - 0.02, kind: d.kind ?? 'glass', swing: d.swing ?? -1, double: d.double });
  }
  B(a0, a1, y0, y0 + f, M.steel); B(a0, a1, y1 - f, y1, M.steel);
  if (transom) B(a0, a1, y0 + transom - f / 2, y0 + transom + f / 2, M.steel);
  if (fascia) B(a0, a1, y1, fascia, M.steel);
}

// ---------------------------------------------------------------- oświetlenie
const hemi = new THREE.HemisphereLight(0xe3ecf3, 0x6c6358, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.3);
sun.position.copy(W(34, 26, -6)); sun.target.position.copy(W(0, 0, 13));
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// temperatura barwowa światła wg pomieszczenia (K), wartości orientacyjne, dobrane na podstawie renderów
const KELVIN = { gabinet_prezesa: 3200, recepcja: 3200, poczekalnia: 3000, sala_konferencyjna: 3500, kuchnia_jadalnia: 3800, lazienka: 4000, strefa_snu: 2500, strefa_rozrywki: 3000, relaks: 3000, administracja_hr: 3800, zaplecze: 4000, dzialy_wspolne: 3800 };
function kelvinColor(k) { // przybliżenie Tannera Hellmana
  const t = k / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = v => Math.max(0, Math.min(255, v)) | 0; return (c(r) << 16) | (c(g) << 8) | c(b);
}
function kelvinAt(x, y, z) { // temperatura barwowa wg pomieszczenia, w którym leży źródło (po współrzędnych, nie po nazwie grupy)
  const lvl = y > 3.4 ? 1 : 0, r = ROOMS.find(r => r.id !== 'open_space' && r.level === lvl && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  return (r && KELVIN[r.id]) || 3800;
}
function warmLight(x, y, z, intensity = 14, dist = 9, parent = scene) {
  const l = new THREE.PointLight(kelvinColor(kelvinAt(x, y, z)), intensity, dist, 2); l.position.copy(W(x, y, z)); parent.add(l); return l;
}
function downlight(parent, x, y, z, r = 0.06) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 20), M.lamp); m.position.copy(W(x, y, z)); parent.add(m);
}

// ================================================================ BUDYNEK
const { width: WID, length: LEN, eave: EAVE, ridge: RIDGE, wall: WT, front: Z0 } = HALL;
const HX = WID / 2;

// posadzka i otoczenie
box(G.structure, -HX - WT, HX + WT, -0.3, 0, Z0 - WT, LEN + WT, M.floor, { cast: false });
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), M.grass); g.rotation.x = -Math.PI / 2; g.position.y = -0.03; g.receiveShadow = true;
  g.geometry.attributes.uv.array.forEach((v, i, a) => a[i] = v * 260 / 6); G.exterior.add(g);
  box(G.exterior, -16, 16, -0.03, -0.005, Z0 - 14, Z0 - WT, M.asphalt, { cast: false });
  box(G.exterior, -HX - WT - 2, HX + WT + 2, -0.03, -0.004, Z0 - WT, LEN + WT + 2, M.asphalt, { cast: false });
  const r = rng(23), trunk = std({ color: 0x4a3b2e, roughness: 1 }), crown = std({ color: 0x6f6a4c, roughness: 1 });
  const spots = [[-22, -19], [-27, 4], [-24, 18], [-28, 30], [24, -21], [27, 2], [23, 9], [29, 20], [24, 33], [-8, 40], [8, 42], [-16, -31], [14, -33]];
  for (const [x, z] of spots) {
    const h = 6 + r() * 4;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h * 0.55, 8), trunk); tr.position.copy(W(x, h * 0.27, z)); tr.castShadow = true; G.exterior.add(tr);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + r() * 1.2, 1), crown); cr.position.copy(W(x, h * 0.7, z)); cr.scale.y = 1.4; cr.castShadow = true; G.exterior.add(cr);
  }
}

// ściany zewnętrzne: beton do 4.2 m, wyżej ciemna blacha trapezowa
const CONC_H = 4.2;
const leftHoles = [
  { a0: -7.4, a1: -3.4, y0: 1.0, y1: 6.2 }, { a0: -2.2, a1: -0.6, y0: 4.6, y1: 6.35 }, { a0: 1.4, a1: 5.4, y0: 4.6, y1: 6.35 }, { a0: 7.2, a1: 11.2, y0: 4.6, y1: 6.35 }, { a0: 12.6, a1: 16.2, y0: 4.6, y1: 6.35 },
  { a0: 19.6, a1: 24.6, y0: 4.35, y1: 6.15 }, // okno gabinetu prezesa
];
const rightHoles = [
  { a0: -7.4, a1: -3.4, y0: 1.0, y1: 6.2 }, { a0: -2.2, a1: -0.6, y0: 1.0, y1: 6.2 }, { a0: 1.2, a1: 5.4, y0: 1.0, y1: 6.2 }, // okno z 6.6–10.8 zastąpione ekranem LED (led_wall)
 
  { a0: 19.6, a1: 24.6, y0: 4.35, y1: 6.15 }, // okno sali konferencyjnej
];
for (const [side, holes] of [[-1, leftHoles], [1, rightHoles]]) {
  const c0 = side < 0 ? -HX - WT : HX, c1 = side < 0 ? -HX : HX + WT;
  panel(G.structure, 'z', c0, c1, Z0 - WT, LEN + WT, 0, CONC_H, holes, M.concrete);
  panel(G.structure, 'z', c0, c1, Z0 - WT, LEN + WT, CONC_H, EAVE, holes, M.metal);
  for (const h of holes) steelWindow(G.structure, 'z', side * (HX + WT / 2), h.a0, h.a1, h.y0, h.y1);
  collider(c0, c1, Z0 - WT, LEN + WT, -1, 12);
}
// tylna ściana + szczyt
panel(G.structure, 'x', LEN, LEN + WT, -HX - WT, HX + WT, 0, CONC_H, [], M.concrete);
panel(G.structure, 'x', LEN, LEN + WT, -HX - WT, HX + WT, CONC_H, EAVE, [], M.metal);
collider(-HX - WT, HX + WT, LEN, LEN + WT, -1, 12);
function gableShape(inset = 0) {
  const s = new THREE.Shape(); s.moveTo(-HX - WT + inset, EAVE); s.lineTo(HX + WT - inset, EAVE); s.lineTo(0, RIDGE + 0.05 - inset * 0.2); s.closePath(); return s;
}
{
  const geo = new THREE.ExtrudeGeometry(gableShape(), { depth: WT, bevelEnabled: false });
  geo.attributes.uv.array.forEach((v, i, a) => a[i] = v / 1);
  const back = new THREE.Mesh(geo, M.metal); back.position.z = -(LEN + WT); back.castShadow = back.receiveShadow = true; G.structure.add(back);
}
// szklany front z wejściem głównym (podwójne drzwi szklane x -1..1)
const ENTR = { a: -1.0, b: 1.0, h: 2.6 };
{
  const z = Z0 - 0.06, t = 0.12, f = 0.08;
  const B = (x0, x1, y0, y1) => box(G.structure, x0, x1, y0, y1, z - t / 2, z + t / 2, M.steel);
  // szkło
  for (const [a, b] of [[-HX, ENTR.a], [ENTR.b, HX]]) box(G.structure, a, b, 0, EAVE, z - 0.01, z + 0.01, M.glass, { cast: false, collide: true });
  box(G.structure, ENTR.a, ENTR.b, ENTR.h, EAVE, z - 0.01, z + 0.01, M.glass, { cast: false });
  for (const x of [-HX - WT, -7.5, -5, -2.5, ENTR.a - f, ENTR.b, 2.5, 5, 7.5, HX]) B(x, x + (x === -HX - WT ? WT : x === HX ? WT : f), 0, EAVE);
  for (const y of [0, 2.6, 4.7, EAVE - f]) B(-HX - WT, HX + WT, y, y + f);
  collider(-HX - WT, ENTR.a, Z0 - 0.2, Z0 + 0.02, -1, 12); collider(ENTR.b, HX + WT, Z0 - 0.2, Z0 + 0.02, -1, 12);
  addDoor(G.structure, { axis: 'x', c: z, a: ENTR.a, b: ENTR.b, h: ENTR.h - 0.02, kind: 'glass', swing: 1, double: true, t: 0.06 });
  // przeszklony szczyt frontowy
  const geo = new THREE.ShapeGeometry(gableShape(0.02));
  const gl = new THREE.Mesh(geo, M.glass); gl.position.z = -z; G.structure.add(gl);
  const roofY = x => EAVE + (RIDGE - EAVE) * (1 - Math.abs(x) / (HX + WT));
  for (const x of [-7.5, -5, -2.5, 0, 2.5, 5, 7.5]) B(x - f / 2, x + f / 2, EAVE, roofY(x));
  for (const s of [-1, 1]) beam(G.structure, W(s * (HX + WT), EAVE, z), W(0, RIDGE, z), t, 0.16, M.steel);
}

// V24: detale elewacji — obróbka blacharska na styku beton/blacha, rynna okapowa, listwy łączące arkusze blachy trapezowej, narożniki
for (const [side, holes] of [[-1, leftHoles], [1, rightHoles]]) {
  const o0 = side < 0 ? -HX - WT : HX + WT, o1 = side < 0 ? o0 - 0.04 : o0 + 0.04; // zewnętrzna płaszczyzna
  const lo = Math.min(o0, o1), hi = Math.max(o0, o1);
  box(G.structure, lo - 0.01, hi + 0.01, CONC_H - 0.03, CONC_H + 0.04, Z0 - WT, LEN + WT, M.steel, { cast: false });
  box(G.structure, lo - 0.05, hi + 0.01, EAVE - 0.14, EAVE + 0.02, Z0 - WT, LEN + WT, M.steel, { cast: false }); // rynna
  for (let z = Z0 - WT + 1.2; z < LEN + WT - 0.3; z += 1.2) { // łączenia arkuszy
    if (holes.some(h => z > h.a0 - 0.05 && z < h.a1 + 0.05 && h.y1 > CONC_H && h.y0 < EAVE)) continue;
    box(G.structure, lo - 0.012, hi + 0.012, CONC_H + 0.04, EAVE - 0.14, z - 0.015, z + 0.015, M.steel, { cast: false });
  }
  for (const zc of [Z0 - WT, LEN + WT]) box(G.structure, lo - 0.02, hi + 0.02, 0, EAVE, zc - 0.03, zc + 0.03, M.steel, { cast: false }); // narożniki
}

// ---------------------------------------------------------------- dach dwuspadowy ze świetlikami
const SLOPE_A = Math.atan2(RIDGE - EAVE, HX + WT + 0.1);
const SLOPE_L = Math.hypot(RIDGE - EAVE, HX + WT + 0.1);
const SKY_BAYS = [[-7.9, -4.9], [-3.6, -0.6], [0.75, 3.9], [5.0, 8.0], [9.35, 12.35], [13.7, 16.7]];
const SKY_S = [4.4, 6.7]; // położenie pasma świetlików na połaci (m od okapu)
for (const side of [-1, 1]) {
  const holder = new THREE.Group(); holder.scale.x = side; G.roof.add(holder);
  const slope = new THREE.Group(); slope.position.set(-(HX + WT + 0.1), EAVE, 0); slope.rotation.z = SLOPE_A; holder.add(slope);
  const zr = [-(LEN + WT + 0.4), -Z0 + WT + 0.4]; // surowe z (świat)
  const th = 0.12;
  rbox(slope, 0, SKY_S[0], 0, th, zr[0], zr[1], M.roof);
  rbox(slope, SKY_S[1], SLOPE_L + 0.02, 0, th, zr[0], zr[1], M.roof);
  // pas świetlików
  let cur = zr[0];
  const bays = SKY_BAYS.map(([a, b]) => [-b, -a]).sort((p, q) => p[0] - q[0]);
  for (const [a, b] of bays) {
    rbox(slope, SKY_S[0], SKY_S[1], 0, th, cur, a, M.roof); cur = b;
    rbox(slope, SKY_S[0], SKY_S[1], th * 0.5, th * 0.5 + 0.02, a, b, M.skyGlass, { cast: false });
    for (let k = 0; k <= 5; k++) { const zz = a + (b - a) * k / 5; rbox(slope, SKY_S[0], SKY_S[1], th * 0.5 - 0.06, th * 0.5 + 0.03, zz - 0.03, zz + 0.03, M.steel); }
    for (const s of [SKY_S[0], (SKY_S[0] + SKY_S[1]) / 2, SKY_S[1]]) rbox(slope, s - 0.03, s + 0.03, th * 0.5 - 0.06, th * 0.5 + 0.03, a, b, M.steel);
  }
  rbox(slope, SKY_S[0], SKY_S[1], 0, th, cur, zr[1], M.roof);
  // V24: kalenica, rynna okapowa oraz obróbki i kołnierze świetlików
  rbox(slope, SLOPE_L - 0.12, SLOPE_L + 0.06, th, th + 0.05, zr[0], zr[1], M.steel);
  rbox(slope, -0.05, 0.1, -0.06, th + 0.03, zr[0], zr[1], M.steel);
  for (const [a, b2] of bays) for (const zz of [a, b2]) rbox(slope, SKY_S[0], SKY_S[1], th, th + 0.07, zz - 0.025, zz + 0.025, M.steel);
  rbox(slope, SKY_S[0] - 0.05, SKY_S[0] + 0.02, th, th + 0.04, zr[0], zr[1], M.steel); rbox(slope, SKY_S[1] - 0.02, SKY_S[1] + 0.05, th, th + 0.04, zr[0], zr[1], M.steel);
  // płatwie
  for (const s of [0.6, 2.4, SKY_S[0] - 0.08, SKY_S[1] + 0.08, 8.6, SLOPE_L - 0.25]) rbox(slope, s - 0.08, s + 0.08, -0.22, 0, zr[0], zr[1], M.steel);
}
// kratownice stalowe
const roofUnder = x => EAVE - 0.05 + (RIDGE - 0.25 - EAVE) * (1 - Math.abs(x) / HX);
for (const zt of HALL.trusses) {
  const z = zt, w = 0.14;
  const B = (x1, y1, x2, y2, s = 0.16) => beam(G.roof, W(x1, y1, z), W(x2, y2, z), w, s, M.steel);
  const yb = EAVE - 0.2;
  B(-HX, yb, HX, yb, 0.2);
  B(-HX, roofUnder(-HX), 0, roofUnder(0), 0.22); B(0, roofUnder(0), HX, roofUnder(HX), 0.22);
  const xs = [-HX, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, HX];
  for (const x of xs) B(x, yb, x, roofUnder(x), 0.1);
  for (let i = 0; i < xs.length - 1; i++) { const [xa, xb] = [xs[i], xs[i + 1]]; if (xa < 0) B(xa, yb, xb, roofUnder(xb), 0.09); else B(xa, roofUnder(xa), xb, yb, 0.09); }
  // blachy węzłowe z łbami śrub (obie strony kratownicy)
  for (const x of xs) for (const y of [yb, roofUnder(x)]) for (const sd of [-1, 1]) {
    const zi = z + sd * w / 2; box(G.roof, x - 0.13, x + 0.13, y - 0.13, y + 0.13, Math.min(zi, zi + sd * 0.012), Math.max(zi, zi + sd * 0.012), M.steel, { cast: false });
    for (const k of [-1, 1]) box(G.roof, x + k * 0.07 - 0.012, x + k * 0.07 + 0.012, y + k * 0.07 - 0.012, y + k * 0.07 + 0.012, Math.min(zi + sd * 0.012, zi + sd * 0.02), Math.max(zi + sd * 0.012, zi + sd * 0.02), M.steel, { cast: false });
  }
  // słupy przy ścianach
  for (const s of [-1, 1]) box(G.structure, s * HX - 0.17, s * HX + 0.17, 0, EAVE, z - 0.15, z + 0.15, M.steel, { collide: true });
}
// stężenie kalenicowe i tężnik
beam(G.roof, W(0, roofUnder(0), HALL.trusses[0]), W(0, roofUnder(0), HALL.trusses.at(-1)), 0.12, 0.12, M.steel);
beam(G.roof, W(0, EAVE - 0.2, HALL.trusses[0]), W(0, EAVE - 0.2, HALL.trusses.at(-1)), 0.08, 0.08, M.steel);

// lampy wiszące (hala) i kinkiety
{
  const dome = new THREE.LatheGeometry([new THREE.Vector2(0.03, 0.34), new THREE.Vector2(0.09, 0.3), new THREE.Vector2(0.2, 0.17), new THREE.Vector2(0.29, 0.02), new THREE.Vector2(0.3, 0)], 28);
  const spots = [[-6, -4.33, 5.6], [0, -4.33, 5.2], [6, -4.33, 5.6], [-6, 0.0, 5.2], [6, 0.0, 5.2], [-3, -7.2, 6.0], [3, -7.2, 6.0], [-6, 4.33, 5.6], [0, 4.33, 5.2], [6, 4.33, 5.6], [-6, 8.67, 5.2], [0, 8.67, 5.8], [6, 8.67, 5.2], [-6, 13, 5.6], [0, 13, 5.0], [6, 13, 5.6], [-3, 2, 6.0], [3, 2, 6.0], [-4, -10.5, 6.0], [4, -10.5, 6.0], [0, -11, 5.8]];
  for (const [x, z, y] of spots) {
    const g = new THREE.Group(); g.position.copy(W(x, y, z)); G.roof.add(g);
    const d = new THREE.Mesh(dome, M.steel); d.castShadow = true; g.add(d);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), M.pendant); bulb.rotation.x = Math.PI / 2; bulb.position.y = 0.01; g.add(bulb);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, EAVE - 0.2 - y, 4), M.steel); cord.position.y = (EAVE - 0.2 - y) / 2 + 0.3; g.add(cord);
  }
  for (const z of [-4.33, 4.33, 8.67, 13, -10.5]) warmLight(0, 4.6, z, 24, 16, G.roof);
  for (const x of [-6, 6]) warmLight(x, 4.8, -4.33, 10, 11, G.roof);
  for (const z of [4.33, 13]) for (const x of [-6, 6]) warmLight(x, 4.8, z, 10, 11, G.roof);
  for (const s of [-1, 1]) for (const z of [-6.5, -2.2, 2.2, 6.5, 10.85, 15.2]) {
    if (s > 0 && (z < 11)) continue; // prawa ściana ma tam okna
    if (s < 0 && z > 6) continue;   // lewa ściana: tam jest skrzydło antresoli
    const x = s * (HX - 0.12);
    box(G.structure, x - 0.08, x + 0.08, 4.3, 4.6, z - 0.09, z + 0.09, M.steel);
    box(G.structure, x - 0.07, x + 0.07, 4.6, 4.62, z - 0.08, z + 0.08, M.lamp, { cast: false });
  }
}

// ================================================================ ANTRESOLA
const { zFront: ZF, slabBottom: SB, floorY: FY, balconyTo: ZB, roomTop: RT } = MEZZ;
box(G.mezz, -HX, HX, SB, FY - 0.03, ZF, LEN, M.steel);
box(G.mezz, -HX, HX, FY - 0.03, FY, ZB, LEN, M.floor, { cast: false });
box(G.mezz, -HX, HX, FY - 0.03, FY, ZF, ZB, M.plate, { cast: false });
box(G.mezz, -HX, HX, SB - 0.15, FY + 0.02, ZF - 0.04, ZF + 0.18, M.steel); // czoło stropu (belka)
for (const x of [-4.8, 1.2, 4.2, 7.2]) box(G.mezz, x - 0.11, x + 0.11, 0, SB - 0.15, ZF + 0.0, ZF + 0.22, M.steel, { collide: true });
// balustrady z siatki (axis 'x': wzdłuż x przy stałym z = c; 'z': wzdłuż z przy stałym x = c)
function balustrade(axis, c, a, b) {
  BAL_PLAN.push({ axis, c, a, b });
  const top = FY + MEZZ.railH, B = (p0, p1, y0, y1, q0, q1, m, o) => axis === 'x' ? box(G.mezz, p0, p1, y0, y1, q0, q1, m, o) : box(G.mezz, q0, q1, y0, y1, p0, p1, m, o);
  B(a, b, top - 0.05, top, c - 0.05, c + 0.05, M.steel);
  B(a, b, FY + 0.08, FY + 0.12, c - 0.03, c + 0.03, M.steel);
  B(a, b, FY + 0.12, top - 0.07, c - 0.005, c + 0.005, M.mesh, { cast: false });
  const n = Math.max(1, Math.round((b - a) / 1.25));
  for (let i = 0; i <= n; i++) { const p = a + (b - a) * i / n; B(p - 0.03, p + 0.03, FY, top, c - 0.03, c + 0.03, M.steel); B(p - 0.07, p + 0.07, FY, FY + 0.012, c - 0.07, c + 0.07, M.steel, { cast: false }); B(p - 0.04, p + 0.04, top, top + 0.015, c - 0.04, c + 0.04, M.steel, { cast: false }); }
  if (axis === 'x') collider(a, b, c - 0.07, c + 0.07, FY, FY + 1.6); else collider(c - 0.07, c + 0.07, a, b, FY, FY + 1.6);
}
const WING = MEZZ.wing;
balustrade('x', ZF + 0.05, WING.x1, STAIRS.x0);
// skrzydło antresoli nad łazienką i strefą snu (strefa rozrywki)
{
  const g = roomGroups.strefa_rozrywki;
  box(G.mezz, WING.x0, WING.x1 + 0.08, SB + 0.1, FY - 0.03, WING.z0 - 0.08, ZF, M.steel);
  box(G.mezz, WING.x0, WING.x1 + 0.08, FY - 0.03, FY, WING.z0 - 0.08, ZF, M.floor, { cast: false });
  box(G.mezz, WING.x1 - 0.02, WING.x1 + 0.16, SB - 0.05, FY + 0.02, WING.z0 - 0.1, ZF, M.steel);   // czoło od strony hali
  box(G.mezz, WING.x0, WING.x1 + 0.16, SB - 0.05, FY + 0.02, WING.z0 - 0.16, WING.z0 + 0.02, M.steel); // czoło od frontu
  balustrade('z', WING.x1 + 0.05, WING.z0, ZF + 0.05);
  balustrade('x', WING.z0 + 0.05, WING.x0, WING.x1);
  warmLight(-7.4, 5.6, 9.0, 22, 10, g); warmLight(-7.4, 5.6, 14.5, 22, 10, g);
}
// pomieszczenia na antresoli: pełne ściany działowe, przeszklony front w czarnych ramach
{
  const upper = ['gabinet_prezesa', 'administracja_hr', 'sala_konferencyjna'].map(room);
  // ściany działowe
  for (const x of [upper[0].x1, upper[1].x1]) box(G.mezz, x - 0.08, x + 0.08, FY, RT, ZB, LEN, M.concrete, { collide: true });
  // front
  glazing(G.mezz, 'x', ZB, -HX, HX, FY, RT - 0.1, {
    mull: 1.3, transom: 2.35, fascia: RT + 0.12,
    doorList: [
      { a: -5.25, b: -4.25, h: 2.3, swing: 1 },          // gabinet prezesa
      { a: 1.05, b: 2.05, h: 2.3, swing: 1 },            // administracja i HR
      { a: 3.15, b: 4.75, h: 2.3, swing: 1, double: true }, // sala konferencyjna
    ],
  });
  for (const r of upper) {
    const g = roomGroups[r.id];
    const ceil = box(g, r.x0 + (r.x0 === -HX ? 0 : 0.08), r.x1 - (r.x1 === HX ? 0 : 0.08), RT - 0.12, RT - 0.1, ZB + 0.05, LEN, M.wood, { cast: false });
    const ceilTop = box(g, r.x0, r.x1, RT - 0.1, RT + 0.12, ZB, LEN, M.steel);
    upperCeilings.push(ceil, ceilTop);
    const cx = (r.x0 + r.x1) / 2;
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.3, 0, 0.3]) downlight(g, cx + dx * (r.x1 - r.x0), RT - 0.135, (ZB + LEN) / 2 + dz * (LEN - ZB));
    warmLight(cx, RT - 0.8, (ZB + LEN) / 2, r.id === 'gabinet_prezesa' ? 50 : r.id === 'sala_konferencyjna' ? 34 : 28, 10, g);
  }
  // ciemna dębowa podłoga w pomieszczeniach antresoli
  for (const r of upper) box(roomGroups[r.id], r.x0 + 0.08, r.x1 - 0.08, FY, FY + 0.008, ZB + 0.05, LEN, M.oak, { cast: false });
  // podświetlany kaseton sufitowy (ciepła linia LED) w gabinecie i sali konferencyjnej
  for (const id of ['gabinet_prezesa', 'sala_konferencyjna']) {
    const r = room(id), g = roomGroups[id], x0 = r.x0 + 0.1, x1 = r.x1 - 0.1, z0 = ZB + 0.1, z1 = LEN - 0.08, bw = 0.7, y0 = RT - 0.45, y1 = RT - 0.12;
    const parts = [[x0, x1, z0, z0 + bw], [x0, x1, z1 - bw, z1], [x0, x0 + bw, z0 + bw, z1 - bw], [x1 - bw, x1, z0 + bw, z1 - bw]];
    for (const [a, b, c, d] of parts) { const m = box(g, a, b, y0, y1, c, d, M.wood, { cast: false }); upperCeilings.push(m); }
    const L = [[x0 + bw, x1 - bw, z0 + bw - 0.03, z0 + bw], [x0 + bw, x1 - bw, z1 - bw, z1 - bw + 0.03], [x0 + bw - 0.03, x0 + bw, z0 + bw, z1 - bw], [x1 - bw, x1 - bw + 0.03, z0 + bw, z1 - bw]];
    for (const [a, b, c, d] of L) upperCeilings.push(box(g, a, b, y0 + 0.02, y0 + 0.06, c, d, M.lamp, { cast: false }));
  }
  for (const r of [room('strefa_rozrywki')]) box(roomGroups[r.id], r.x0, r.x1, FY, FY + 0.008, r.z0, ZF, M.oak, { cast: false });
  // --- GABINET PREZESA: drewniane panele orzechowe na ścianach ---
  const gab = room('gabinet_prezesa'), gg = roomGroups.gabinet_prezesa;
  // tylna ściana (z = LEN)
  box(gg, gab.x0, gab.x1, FY, RT - 0.12, LEN - 0.06, LEN, M.oak);
  // lewa ściana (x = -HX)
  box(gg, gab.x0, gab.x0 + 0.06, FY, RT - 0.12, ZB + 0.05, LEN, M.oak);
  // ścianka działowa (x = gab.x1) — panel poniżej przeszklenia
  box(gg, gab.x1 - 0.06, gab.x1, FY, FY + 1.0, ZB + 0.05, LEN, M.oak);
  // duży ekran giełdowy 85" na panelu orzechowym (tylna ściana, nad komodą)
  box(gg, -8.6, -5.8, FY + 1.0, FY + 3.6, LEN - 0.08, LEN - 0.01, M.oak);

  // sufitowe belki orzechowe w gabinecie
  for (const z of [19.8, 21.2, 22.6, 24.0, 25.4]) {
    box(gg, gab.x0 + 0.1, gab.x1 - 0.1, RT - 0.35, RT - 0.12, z - 0.08, z + 0.08, M.oak, { cast: true });
    upperCeilings.push(box(gg, gab.x0 + 0.1, gab.x1 - 0.1, RT - 0.35, RT - 0.12, z - 0.08, z + 0.08, M.oak, { cast: false }));
  }

  // drewniane okładziny sali konferencyjnej
  const sk = room('sala_konferencyjna');
  box(roomGroups.sala_konferencyjna, sk.x0 + 0.08, HX, FY, RT - 0.12, LEN - 0.06, LEN, M.wood);
  box(roomGroups.sala_konferencyjna, sk.x0 + 0.08, sk.x0 + 0.13, FY, RT - 0.12, ZB + 0.1, LEN - 0.06, M.wood);
}
// schody stalowe przy prawej ścianie
{
  const { x0, x1, z0, z1, steps } = STAIRS;
  const rise = FY / steps, run = (z1 - z0) / steps;
  const g = grp('schody', G.structure);
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise; const za = z0 + i * run;
    box(g, x0 + 0.06, x1 - 0.06, top - 0.04, top, za, za + run + 0.03, M.plate);
    box(g, x0 + 0.06, x1 - 0.06, top - 0.012, top + 0.004, za + run - 0.04, za + run + 0.03, M.gasket, { cast: false }); // antypoślizgowa krawędź
    for (const sx of [x0 + 0.06, x1 - 0.1]) box(g, sx, sx + 0.04, top - 0.09, top - 0.04, za + 0.04, za + run - 0.04, M.steel, { cast: false }); // kątownik mocujący do belki
    for (const bx of [x0 + 0.11, x1 - 0.11]) for (const bz of [za + 0.05, za + run - 0.06]) box(g, bx - 0.012, bx + 0.012, top, top + 0.004, bz - 0.012, bz + 0.012, M.steel, { cast: false }); // śruby
  }
  const ang = Math.atan2(FY, z1 - z0), len = Math.hypot(FY, z1 - z0);
  for (const x of [x0 + 0.03, x1 - 0.03]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, len), M.steel);
    s.position.copy(W(x, FY / 2 - 0.12, (z0 + z1) / 2)); s.rotation.x = ang; s.castShadow = true; g.add(s);
  }
  // balustrada po stronie hali + pochwyt przyścienny
  const rail = (x, hgt, thick) => { const r = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, len + 0.3), M.steel); r.position.copy(W(x, FY / 2 + hgt, (z0 + z1) / 2)); r.rotation.x = ang; g.add(r); };
  rail(x0, MEZZ.railH, 0.05); rail(x0, 0.5, 0.03); rail(x1 + 0.02, 0.9, 0.04);
  const yAt = z => Math.max(0, Math.min(FY, (z - z0) / (z1 - z0) * FY));
  for (let i = 0; i <= 4; i++) { const z = z0 + 0.1 + (z1 - z0 - 0.2) * i / 4; box(g, x0 - 0.03, x0 + 0.03, yAt(z), yAt(z) + MEZZ.railH, z - 0.03, z + 0.03, M.steel); box(g, x0 - 0.05, x0 + 0.05, yAt(z), yAt(z) + 0.012, z - 0.05, z + 0.05, M.steel, { cast: false }); box(g, x0 - 0.04, x0 + 0.04, yAt(z) + MEZZ.railH, yAt(z) + MEZZ.railH + 0.015, z - 0.04, z + 0.04, M.steel, { cast: false }); }
  // siatka (równoległobok)
  const q = new THREE.BufferGeometry();
  const P = [W(x0, 0.1, z0), W(x0, FY + 0.1, z1), W(x0, FY + MEZZ.railH - 0.06, z1), W(x0, MEZZ.railH - 0.06, z0)];
  q.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => [p.x, p.y, p.z]), 3));
  q.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [-p.z / 0.22, p.y / 0.22]), 2));
  q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals();
  g.add(new THREE.Mesh(q, M.mesh));
  // kolizja: boczna balustrada (blokuje też wejście pod bieg schodów)
  collider(x0 - 0.06, x0 + 0.04, z0, z1 + 0.05, -1, FY + 1.6);
}

// ================================================================ PARTER — pas przy lewej ścianie
const BX0 = GROUND_BLOCK.x0, BX1 = GROUND_BLOCK.x1, BH = GROUND_BLOCK.h;
{
  // strefa odpoczynku: przeszklona od strony hali (kontakt wzrokowy), z szerokim otwartym przejściem
  const g = roomGroups.relaks, rel = room('relaks');
  const OPEN = [3.0, 4.6];
  glazing(g, 'x', 0.05, BX0, BX1, 0, BH, { mull: 1.3, transom: 2.4 }); // przód (od v10 hala ciągnie się dalej do przodu)
  glazing(g, 'z', BX1, 0.05, OPEN[0], 0, BH, { mull: 1.2, transom: 2.4 });
  glazing(g, 'z', BX1, OPEN[1], rel.z1, 0, BH, { mull: 1.2, transom: 2.4 });
  box(g, BX1 - 0.03, BX1 + 0.03, 2.4, BH, OPEN[0], OPEN[1], M.steel);
  box(g, BX1 - 0.01, BX1 + 0.01, 2.43, BH, OPEN[0], OPEN[1], M.glass, { cast: false });
  // ciepłe wnętrze: drewniana podłoga, sufit i ściana tylna
  box(g, BX0, BX1, 0.001, 0.012, 0, rel.z1, M.wood, { cast: false });
  box(G.ceilings, BX0, BX1 + 0.04, BH, BH + 0.08, 0, rel.z1, M.wood);
  box(g, BX0, BX1, 0.012, BH, rel.z1 - 0.1, rel.z1 - 0.06, M.wood);
  box(g, BX0, BX0 + 0.05, 0.012, BH, 0.2, rel.z1 - 0.06, M.wood);
  for (const z of [1.5, 3, 4.5]) for (const x of [-8.6, -6.2]) downlight(G.ceilings, x, BH - 0.015, z);
  warmLight(-7.4, 2.5, 3, 17, 7, g);
}
{
  // łazienka z wydzielonymi kabinami
  const g = roomGroups.lazienka, r = room('lazienka');
  box(g, BX0, BX1, 0, BH, r.z0 - 0.06, r.z0 + 0.06, M.concrete, { collide: true });
  panel(g, 'z', BX1 - 0.07, BX1 + 0.07, r.z0, r.z1, 0, BH, [{ a0: 6.55, a1: 7.5, y0: 0, y1: 2.2 }], M.concrete, { collide: true });
  addDoor(g, { axis: 'z', c: BX1, a: 6.55, b: 7.5, h: 2.18, kind: 'solid', swing: -1 });
  const n = 4, cw = 1.08, cz0 = r.z0 + 0.2, cx1 = -8.45;
  for (let i = 0; i <= n; i++) { const z = cz0 + i * cw; box(g, BX0, cx1, 0.15, 2.1, z - 0.015, z + 0.015, M.hpl, { collide: true }); }
  for (let i = 0; i < n; i++) {
    const za = cz0 + i * cw, zb = za + cw, da = za + 0.18, db = da + 0.7;
    box(g, cx1 - 0.015, cx1 + 0.015, 0.15, 2.1, za, da, M.hpl, { collide: true });
    box(g, cx1 - 0.015, cx1 + 0.015, 0.15, 2.1, db, zb, M.hpl, { collide: true });
    addDoor(g, { axis: 'z', c: cx1, a: da, b: db, y0: 0.15, h: 1.93, kind: 'hpl', swing: 1, t: 0.03 });
  }
  // blat umywalkowy z lustrem (stała zabudowa)
  box(g, -8.0, -5.4, 0.82, 0.88, r.z1 - 0.62, r.z1 - 0.06, M.concrete, { collide: true });
  box(g, -8.0, -5.4, 1.1, 2.0, r.z1 - 0.08, r.z1 - 0.065, M.mirror);
  const MLED = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd6a0, emissiveIntensity: 2.0 });
  box(g, -8.02, -5.38, 2.0, 2.02, r.z1 - 0.075, r.z1 - 0.06, MLED, { cast: false });
  box(g, -8.02, -5.38, 1.08, 1.1, r.z1 - 0.075, r.z1 - 0.06, MLED, { cast: false });
  box(G.ceilings, BX0, BX1 + 0.04, BH, BH + 0.1, r.z0, r.z1, M.concrete);
  for (const z of [7, 8.4, 9.8]) for (const x of [-9.2, -6.6]) downlight(G.ceilings, x, BH - 0.015, z);
  warmLight(-7.4, 2.6, 8.4, 40, 7, g);
}
{
  // strefa snu: przedsionek + ścianka prywatności + 8 kapsuł
  const g = roomGroups.strefa_snu, r = room('strefa_snu');
  box(g, BX0, BX1, 0, BH, r.z0 - 0.06, r.z0 + 0.06, M.concrete, { collide: true });
  box(g, BX0, BX1 + 0.07, 0, SB, r.z1 - 0.06, r.z1 + 0.06, M.concrete, { collide: true });
  const DOOR = [11.0, 11.95];
  panel(g, 'z', BX1 - 0.07, BX1 + 0.07, r.z0, r.z1, 0, BH, [{ a0: DOOR[0], a1: DOOR[1], y0: 0, y1: 2.2 }], M.concrete, { collide: true });
  addDoor(g, { axis: 'z', c: BX1, a: DOOR[0], b: DOOR[1], h: 2.18, kind: 'solid', swing: -1 });
  // ścianka prywatności z przejściem na osi korytarza (nie na wprost drzwi)
  panel(g, 'x', SLEEP.vestibuleTo - 0.05, SLEEP.vestibuleTo + 0.05, BX0, BX1, 0, BH, [{ a0: SLEEP.aisle[0], a1: SLEEP.aisle[1], y0: 0, y1: 2.2 }], M.felt, { collide: true });
  box(G.ceilings, BX0, BX1 + 0.04, BH, BH + 0.1, r.z0, r.z1, M.concrete);
  for (const z of [11.5, 13.2, 15.4]) downlight(G.ceilings, (SLEEP.aisle[0] + SLEEP.aisle[1]) / 2, BH - 0.015, z);
  warmLight(-7.4, 2.5, 14, 6, 7, g);
  // kapsuły
  const CURTAIN = new THREE.MeshStandardMaterial({ color: 0x2b2520, roughness: 1, side: THREE.DoubleSide });
  const NIGHT = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb066, emissiveIntensity: 2.2 });
  for (const c of CAPSULES) {
    const cg = roomGroups[c.id], H = SLEEP.capsuleH, t = 0.04, base = 0.45;
    const open = c.side === 'lewa' ? 1 : -1; // otwór w stronę korytarza (+x dla lewej)
    const xa = c.x0 + (c.side === 'prawa' ? 0 : 0), xb = c.x1;
    const front = open > 0 ? xb : xa, backX = open > 0 ? xa : xb;
    box(cg, xa, xb, 0, base, c.z0, c.z1, M.wood);                    // podest
    box(cg, xa, xb, H - t, H, c.z0, c.z1, M.wood);                   // strop
    box(cg, xa, xb, base, H - t, c.z0, c.z0 + t, M.wood);            // ścianki boczne
    box(cg, xa, xb, base, H - t, c.z1 - t, c.z1, M.wood);
    box(cg, Math.min(backX, backX - open * t), Math.max(backX, backX - open * t) + 0, base, H - t, c.z0, c.z1, M.wood);
    // front z otworem 0.9 × 0.95
    const fa = Math.min(front, front - open * t), fb = Math.max(front, front - open * t);
    const oz0 = c.z0 + (SLEEP.capsuleW - 0.9) / 2, oz1 = oz0 + 0.9;
    box(cg, fa, fb, H - t - 0.12, H - t, c.z0, c.z1, M.wood);
    box(cg, fa, fb, base, H - t - 0.12, c.z0, oz0, M.wood);
    box(cg, fa, fb, base, H - t - 0.12, oz1, c.z1, M.wood);
    // wnętrze z materiałem akustycznym
    const ia = Math.min(xa, xb) + 0.05, ib = Math.max(xa, xb) - 0.05;
    box(cg, ia, ib, H - t - 0.025, H - t, c.z0 + t, c.z1 - t, M.felt, { cast: false });
    box(cg, ia, ib, base, H - t - 0.03, c.z0 + t, c.z0 + t + 0.02, M.felt, { cast: false });
    box(cg, ia, ib, base, H - t - 0.03, c.z1 - t - 0.02, c.z1 - t, M.felt, { cast: false });
    const bi = open > 0 ? [backX + t, backX + t + 0.02] : [backX - t - 0.02, backX - t];
    box(cg, bi[0], bi[1], base, H - t - 0.03, c.z0 + t, c.z1 - t, M.felt, { cast: false });
    box(cg, front - open * 0.12 - 0.02, front - open * 0.12 + 0.02, H - t - 0.035, H - t - 0.025, c.z0 + 0.1, c.z1 - 0.1, M.led, { cast: false });
    // zasłona (do połowy zasunięta) i lampka nocna przy wezgłowiu
    const cx = front + open * 0.015, half = 0.28;
    box(cg, cx - 0.008, cx + 0.008, base + 0.02, H - t - 0.13, oz0, oz0 + half, CURTAIN, { cast: false });
    box(cg, cx - 0.01, cx + 0.01, H - t - 0.14, H - t - 0.12, oz0 - 0.02, oz1 + 0.02, M.steel, { cast: false });
    const lx = backX + open * (t + 0.06), lz = (c.z0 + c.z1) / 2 + 0.28;
    box(cg, lx - 0.05, lx + 0.05, base + 0.8, base + 0.9, lz - 0.05, lz + 0.05, NIGHT, { cast: false });
    box(cg, lx - 0.01, lx + 0.01, base + 0.9, H - t - 0.03, lz - 0.01, lz + 0.01, M.steel, { cast: false });
    collider(Math.min(xa, xb), Math.max(xa, xb), c.z0, c.z1, 0, H);
  }
}

// ================================================================ PARTER — pod antresolą
{
  // boksy wyciszające
  const BOOTH_H = SB - 0.02;
  for (const r of ROOMS.filter(r => r.booth)) {
    const g = roomGroups[r.id], t = 0.08, zf = r.z0 + 0.22, zb = r.z1;
    box(g, r.x0, r.x0 + t, 0, BOOTH_H, zf, zb, M.concrete, { collide: true });
    box(g, r.x1 - t, r.x1, 0, BOOTH_H, zf, zb, M.concrete, { collide: true });
    box(g, r.x0, r.x1, 0, BOOTH_H, zb - t, zb, M.concrete, { collide: true });
    // front szklany w czarnych ramach z drzwiami
    const cx = (r.x0 + r.x1) / 2;
    const door = r.booth === 1 ? { a: r.x0 + t + 0.12, b: r.x0 + t + 0.12 + 0.82, h: 2.25, swing: -1 } : { a: cx - 0.75, b: cx + 0.75, h: 2.25, swing: -1, double: true };
    glazing(g, 'x', zf, r.x0 + t, r.x1 - t, 0, 2.6, { mull: r.booth === 1 ? 2 : 1.0, doorList: [door], fascia: BOOTH_H });
    box(g, r.x0, r.x1, 2.6, BOOTH_H, zf - 0.05, zf + 0.05, M.steel);
    // wnętrze: panele akustyczne
    box(g, r.x0 + t, r.x0 + t + 0.04, 0.05, 2.5, zf + 0.06, zb - t, M.felt);
    box(g, r.x1 - t - 0.04, r.x1 - t, 0.05, 2.5, zf + 0.06, zb - t, M.felt);
    box(g, r.x0 + t, r.x1 - t, 0.05, 2.5, zb - t - 0.04, zb - t, M.felt);
    box(G.ceilings, r.x0 + t, r.x1 - t, 2.5, 2.56, zf + 0.06, zb - t, M.felt, { cast: false });
    box(g, r.x0 + t, r.x1 - t, 0.001, 0.008, zf + 0.06, zb - t, M.felt, { cast: false });
    downlight(G.ceilings, cx, 2.49, (zf + zb) / 2, 0.07);
    if (r.booth === 4) for (const dx of [-0.8, 0.8]) downlight(G.ceilings, cx + dx, 2.49, (zf + zb) / 2, 0.06);
  }
  for (const r of ROOMS.filter(r => r.booth)) warmLight((r.x0 + r.x1) / 2, 2.3, 18.6, r.booth === 4 ? 12 : 9, r.booth === 4 ? 6.5 : 5, roomGroups[r.id]); // każdy boks ma własne źródło w osi (V22 pomijał nr 1 i 4)

  // kuchnia z jadalnią — otwarta wnęka z drewnem
  const k = room('kuchnia_jadalnia'), g = roomGroups.kuchnia_jadalnia;
  panel(g, 'z', k.x0 - 0.06, k.x0 + 0.06, 20.2, LEN, 0, SB, [{ a0: 23.0, a1: 23.95, y0: 0, y1: 2.2 }], M.concrete, { collide: true });
  addDoor(g, { axis: 'z', c: k.x0, a: 23.0, b: 23.95, h: 2.18, kind: 'solid', swing: 1 });
  box(g, k.x0 + 0.06, HX, 0.012, SB, LEN - 0.06, LEN, M.wood);
  box(g, k.x0 + 0.06, k.x0 + 0.1, 0.012, SB, k.z0 + 0.22, 23.0, M.wood);
  box(g, k.x0 + 0.06, k.x0 + 0.1, 0.012, SB, 23.95, LEN - 0.06, M.wood);
  box(g, HX - 0.05, HX, 0.012, SB, k.z0 + 0.3, LEN - 0.06, M.wood);
  box(G.ceilings, k.x0, HX, SB - 0.06, SB, k.z0 + 0.2, LEN, M.wood, { cast: false });
  for (const z of [19, 21.3, 23.6]) for (const x of [7.9, 9.3]) downlight(G.ceilings, x, SB - 0.07, z);
  warmLight(8.6, 2.5, 21.5, 16, 9, g);
  // obrysy miejsc na przyszłą zabudowę kuchenną i stół (linie przerywane na posadzce)
  const outline = (x0, x1, z0, z1) => {
    const pts = [W(x0, 0.006, z0), W(x1, 0.006, z0), W(x1, 0.006, z1), W(x0, 0.006, z1), W(x0, 0.006, z0)];
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), M.mark); l.computeLineDistances(); G.tech.add(l);
  };
  outline(7.3, 9.9, LEN - 0.7, LEN - 0.08);    // zabudowa kuchenna 2.6 × 0.6 m
  outline(8.1, 9.1, 20.6, 23.0);               // stół 1.0 × 2.4 m

  // zaplecze (rezerwa: magazyn / technika), wejście z kuchni
  box(roomGroups.zaplecze, -10, -4.8, 0, SB, 17.06, 17.14, M.concrete);
  box(G.ceilings, BX0, k.x0, SB - 0.02, SB, 17.1, LEN, M.concrete, { cast: false });
  warmLight(-3, 2.4, 22.5, 6, 10, roomGroups.zaplecze);
}

// ================================================================ PODPISY
const labelEls = [];
function label(text, x, y, z, cls = '') {
  const el = document.createElement('div'); el.className = 'lbl ' + cls; el.textContent = text;
  const o = new CSS2DObject(el); o.position.copy(W(x, y, z)); G.labels.add(o); labelEls.push({ o, y }); return o;
}
for (const r of ROOMS) {
  const y = r.level ? FY + 2.2 : (r.booth ? 2.0 : r.id === 'open_space' ? 1.2 : 2.2);
  const z = r.id === 'zaplecze' ? 23 : r.id === 'balkon' ? 17.75 : (r.z0 + r.z1) / 2;
  const x = r.id === 'zaplecze' ? -4.5 : r.id === 'balkon' ? -1 : (r.x0 + r.x1) / 2;
  const text = r.booth ? (r.booth === 1 ? '1-os. ' : '4-os. ') + r.id.slice(-1) : r.name;
  const o = label(text, x, r.id === 'strefa_snu' ? 2.4 : y, r.id === 'strefa_snu' ? 11.55 : z, r.level ? 'up' : r.booth ? 'small' : '');
  o.userData.level = r.level; o.userData.under = !r.level && (r.z0 >= MEZZ.zFront || (r.x1 <= MEZZ.wing.x1 && r.z0 >= MEZZ.wing.z0)); o.element.title = r.id;
}
for (const c of CAPSULES) { const o = label(c.id.replace('kapsula_', 'K'), (c.x0 + c.x1) / 2, 1.85, (c.z0 + c.z1) / 2, 'small'); o.userData.level = 0; o.userData.under = true; }

// ================================================================ WYPOSAŻENIE (z furniture.js)
const gltf = new GLTFLoader();
setContext({ rbox, M });
const NO_COLLIDE = new Set(['rug', 'pendant', 'projector', 'sign', 'chair', 'chair_office', 'pouf', 'tv', 'screen_proj', 'floor_lamp', 'ticker', 'clocks', 'led_wall', 'lifebuoy', 'board', 'barstool']);
function addFurniture(f) {
  const r = room(f.room);
  const y = f.y ?? (r ? (r.level ? FY : 0) : 0);
  const g = new THREE.Group(); g.name = f.id; g.userData = { ...f, level: r ? r.level : (y > 2 ? 1 : 0) };
  g.position.copy(W(f.x, y, f.z)); g.rotation.y = deg(f.rot || 0);
  if (f.type === 'glb' && f.url) {
    const ph = buildModel({ ...f, type: 'box', color: '#c98a4a' }); g.add(ph);
    gltf.load(f.url, res => {
      const o = res.scene; const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3());
      if (f.fit !== false && f.w && f.d && f.h) o.scale.set(f.w / sz.x, f.h / sz.y, f.d / sz.z);
      const bb2 = new THREE.Box3().setFromObject(o), c = bb2.getCenter(new THREE.Vector3());
      o.position.sub(new THREE.Vector3(c.x, bb2.min.y, c.z));
      o.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; } });
      g.remove(ph); g.add(o);
    }, undefined, err => console.warn('Nie udało się wczytać', f.url, err));
  } else g.add(buildModel(f));
  G.furniture.add(g);
  if (f.collide ?? !NO_COLLIDE.has(f.type)) if (f.w && f.d) {
    const a = deg(f.rot || 0), hw = (Math.abs(Math.cos(a)) * f.w + Math.abs(Math.sin(a)) * f.d) / 2, hd = (Math.abs(Math.sin(a)) * f.w + Math.abs(Math.cos(a)) * f.d) / 2;
    collider(f.x - hw, f.x + hw, f.z - hd, f.z + hd, y, y + (f.h || 1) + (f.type === 'workstation' || f.type === 'desk_exec' ? 0.6 : 0));
  }
  return g;
}
// ================================================================ SUFIT OPEN SPACE: kratownica z pnączami + rury wentylacyjne
{
  const gridY = HALL.eave - 1.0, gridH = 0.08;
  const VINE_GREENS = [0x2d5a27, 0x3b6b2e, 0x244a20, 0x4b7d36, 0x1f3f1c, 0x5d8a3c];
  const VINE_STEM = new THREE.MeshStandardMaterial({ color: 0x3a3a22, roughness: 0.9 });
  const VINE_LEAF = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, side: THREE.DoubleSide });
  const LEAF_GEO = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.55, 0.12, 0.62, 0.78, 0, 1.15); sh.bezierCurveTo(-0.62, 0.78, -0.55, 0.12, 0, 0); const g = new THREE.ShapeGeometry(sh, 3); g.rotateX(0); return g; })();
  const grids = [
    { cx: -2, cz: 4, lx: 7, lz: 5 },
    { cx: 3,  cz: 10, lx: 8, lz: 4.5 },
    { cx: -3, cz: -3, lx: 6, lz: 4 },
  ];
  for (const { cx, cz, lx, lz } of grids) {
    const gg = grp('ceiling_grid', G.structure);
    const x0 = cx - lx / 2, x1 = cx + lx / 2, z0 = cz - lz / 2, z1 = cz + lz / 2;
    for (const [a, b, c, d] of [[x0, x1, z0, z0 + gridH], [x0, x1, z1 - gridH, z1], [x0, x0 + gridH, z0, z1], [x1 - gridH, x1, z0, z1]])
      box(gg, a, b, gridY, gridY + gridH, c, d, M.steel, { cast: false });
    const nx = Math.floor(lx / 0.8);
    for (let i = 1; i < nx; i++) { const xx = x0 + lx * i / nx; box(gg, xx - 0.02, xx + 0.02, gridY, gridY + gridH, z0, z1, M.steel, { cast: false }); }
    const nz = Math.floor(lz / 0.8);
    for (let i = 1; i < nz; i++) { const zz = z0 + lz * i / nz; box(gg, x0, x1, gridY, gridY + gridH, zz - 0.02, zz + 0.02, M.steel, { cast: false }); }
    for (const dz of [-lz * 0.25, lz * 0.25]) box(gg, x0 + 0.3, x1 - 0.3, gridY - 0.03, gridY, cz + dz - 0.025, cz + dz + 0.025, M.led, { cast: false });
    const hangY = HALL.eave - 0.15;
    for (const [hx, hz] of [[x0 + 0.2, z0 + 0.2], [x1 - 0.2, z0 + 0.2], [x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2]])
      box(gg, hx - 0.015, hx + 0.015, gridY + gridH, hangY, hz - 0.015, hz + 0.015, M.steel, { cast: false });
    // pnącza: nieregularne łodygi (krzywe Catmulla-Rooma) i liście o naturalnym kształcie, instancjonowane
    const seed = Math.abs(cx * 7 + cz * 13) | 0, rv = rng(seed + 101);
    const stems = [], leafData = [];
    const nv = 11 + (seed % 3);
    for (let v = 0; v < nv; v++) {
      const vx = x0 + 0.35 + rv() * (lx - 0.7), vz = z0 + 0.3 + rv() * (lz - 0.6);
      const len = 0.35 + Math.pow(rv(), 1.4) * 1.35;
      const pts = []; let px = vx, pz = vz;
      for (let k = 0; k <= 5; k++) { pts.push(new THREE.Vector3(px, gridY - len * k / 5, -pz)); px += (rv() - 0.5) * 0.05; pz += (rv() - 0.5) * 0.05; }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 10, 0.006 + rv() * 0.004, 5, false); tube.deleteAttribute('uv'); stems.push(tube);
      const nl = 3 + Math.floor(len * 9);
      for (let l = 0; l < nl; l++) {
        const tt = (l + 0.5 + (rv() - 0.5) * 0.6) / nl, p = curve.getPoint(Math.min(0.98, tt));
        leafData.push({ p, sc: 0.07 + rv() * 0.09, yaw: rv() * Math.PI * 2, tilt: 0.35 + rv() * 0.9, col: Math.floor(rv() * VINE_GREENS.length) });
      }
    }
    const stemMesh = new THREE.Mesh(mergeGeometries(stems), VINE_STEM); stemMesh.castShadow = false; gg.add(stemMesh);
    const inst = new THREE.InstancedMesh(LEAF_GEO, VINE_LEAF, leafData.length); inst.castShadow = false;
    const dm = new THREE.Object3D(), cc = new THREE.Color();
    leafData.forEach((L, i) => { dm.position.copy(L.p); dm.rotation.set(Math.PI - L.tilt, L.yaw, 0, 'YXZ'); dm.scale.setScalar(L.sc); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix); inst.setColorAt(i, cc.setHex(VINE_GREENS[L.col])); });
    gg.add(inst);
  }
  // kanały wentylacyjne: odcinki z kołnierzami, obejmy i wieszaki do konstrukcji dachu
  for (const dx of [-3, 5]) {
    const dg = grp('wentylacja', G.structure), R = 0.22, SEG = 2.5, z0d = -8, nseg = 13, y = HALL.eave - 0.4;
    for (let i = 0; i < nseg; i++) {
      const zc = z0d + SEG * (i + 0.5);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(R, R, SEG - 0.05, 24), M.galv); seg.rotation.x = Math.PI / 2; seg.position.copy(W(dx, y, zc)); seg.castShadow = false; dg.add(seg);
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.018, R + 0.018, 0.05, 24), M.galv); fl.rotation.x = Math.PI / 2; fl.position.copy(W(dx, y, z0d + SEG * (i + 1))); fl.castShadow = false; dg.add(fl);
      if (i % 2 === 1) { // wieszak: dwie cięgna + obejma
        for (const sx of [-1, 1]) box(dg, dx + sx * (R + 0.03) - 0.006, dx + sx * (R + 0.03) + 0.006, y, HALL.eave + 0.1, zc - 0.006, zc + 0.006, M.steel, { cast: false });
        const band = new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.008, 6, 24), M.steel); band.position.copy(W(dx, y, zc)); dg.add(band);
      }
    }
  }
}

FURNITURE.forEach(addFurniture);

// ================================================================ PŁYNNOŚĆ: scalanie statycznych brył
// Tysiące drobnych elementów (książki, liście, butelki, krzesła…) łączymy w kilka dużych siatek na materiał.
// Grupy, które da się przełączać (dach, antresola, pomieszczenia, meble wg poziomu), scalane są osobno,
// więc przyciski dalej działają. Drzwi i elementy przełączane pojedynczo zostają nietknięte.
function mergeStatic() {
  scene.updateMatrixWorld(true);
  const units = new Set([...Object.values(G), ...Object.values(roomGroups)]);
  const skip = new Set(upperCeilings);
  const furnLvl = [0, 1].map(l => { const g = new THREE.Group(); g.name = 'meble_scalone_' + l; g.userData = { level: l, merged: true }; return g; });
  const buckets = new Map();
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || skip.has(o) || !o.visible) return;
    let unit = null, item = null, ok = true;
    for (let p = o.parent; p; p = p.parent) {
      if (p.userData?.noMerge || p.userData?.type === 'glb' || !p.visible) { ok = false; break; }
      if (p.parent === G.furniture) item = p;
      if (units.has(p)) { unit = p; break; }
    }
    if (!ok || !unit || unit === G.labels) return;
    if (unit === G.furniture) { if (!item) return; unit = furnLvl[item.userData.level ? 1 : 0]; }
    const key = unit.uuid + '|' + o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow;
    if (!buckets.has(key)) buckets.set(key, { unit, mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] });
    buckets.get(key).list.push(o);
  });
  for (const g of furnLvl) { G.furniture.add(g); g.updateMatrixWorld(true); }
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4();
  let before = 0, after = 0;
  for (const b of buckets.values()) {
    before += b.list.length;
    if (b.list.length < 2) { after++; continue; }
    inv.copy(b.unit.matrixWorld).invert();
    const geos = [];
    for (const o of b.list) {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.clearGroups(); g.morphAttributes = {};
      g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) { after += b.list.length; continue; }
    const mesh = new THREE.Mesh(merged, b.mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.name = 'scalone';
    b.unit.add(mesh); after++;
    for (const o of b.list) o.removeFromParent();
  }
  console.info(`Scalono siatki: ${before} → ${after}`);
}
// rejestr wyposażenia: tożsamość obiektów zostaje po scaleniu siatek (przyszłe klikanie/raycast po obrysach)
const ITEMS = new Map();
function buildItemRegistry() {
  scene.updateMatrixWorld(true);
  for (const g of G.furniture.children) {
    const d = g.userData; if (!d || !d.id) continue;
    ITEMS.set(d.id, { id: d.id, type: d.type, room: d.room, company: d.company ?? null, level: d.level, group: g, box: new THREE.Box3().setFromObject(g), data: d });
  }
}
// Wybór obiektu promieniem: najpierw obrysy (Box3) meble, potem sprawdzenie zasłonięcia przez nieprzezroczystą architekturę
// (ściany, stropy, konstrukcja) – szyby (materiały transparent) nie zasłaniają. Niewidoczne grupy są pomijane.
const occRay = new THREE.Raycaster();
let occKey = '', occList = [];
function occluderMeshes() {
  const key = Object.values(G).map(g => (g && g.visible ? 1 : 0)).join('') + (ui.mezz.checked ? 'm' : 'n'); // lista odświeżana tylko po zmianie widoczności grup
  if (key === occKey) return occList;
  const out = [];
  for (const g of [G.building, G.rooms, G.ceilings]) {
    if (!g) continue;
    g.traverse(o => { if (o.isMesh && o.visible && !o.isInstancedMesh && o.material && !o.material.transparent && o.material.opacity >= 1) { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) { v = false; break; } if (v) out.push(o); } });
  }
  occKey = key; occList = out; return out;
}
// czy między początkiem promienia a odległością dist stoi nieprzezroczysta architektura
function rayBlocked(ray, dist) { const occ = occluderMeshes(); if (!occ.length) return false; occRay.set(ray.origin, ray.direction); occRay.near = 0; occRay.far = Math.max(0, dist - 0.02); return occRay.intersectObjects(occ, false).length > 0; }

function pickItem(ray, opts = {}) { // opts.ids: tylko te id (Set); opts.maxDist: maksymalny zasięg
  const cand = [], hit = new THREE.Vector3();
  for (const it of ITEMS.values()) {
    if (!it.group.visible || !G.furniture.visible) continue;
    if (opts.ids && !opts.ids.has(it.id)) continue;
    if (ray.intersectBox(it.box, hit)) { const d = hit.distanceTo(ray.origin); if (opts.maxDist == null || d <= opts.maxDist) cand.push([d, it]); }
  }
  if (!cand.length) return null;
  cand.sort((a, b) => a[0] - b[0]);
  const occ = occluderMeshes(); occRay.set(ray.origin, ray.direction); occRay.near = 0;
  for (const [d, it] of cand) {
    occRay.far = d - 0.02; const blocked = occ.length && occRay.intersectObjects(occ, false).length > 0;
    if (!blocked) return { id: it.id, type: it.type, room: it.room, company: it.company, distance: d };
  }
  return null;
}
// Zmiana pozycji w rejestrze: aktualizuje dane i obrys wyboru. UWAGA: siatki po mergeStatic() są scalone,
// więc sam model 3D się nie przesuwa – zmianę pozycji w widoku robi się w furniture.js i przeładowaniem.
// UWAGA (V24): to NIE jest edytor. Aktualizuje tylko dane i obrys wyboru (pickItem); scalony mesh nie przesuwa się (it.stale = true).
// Pełne przesuwanie wymagałoby wyłączenia obiektu ze scalania i jest odłożone na etap funkcjonalny.
let warnedPose = false;
function setItemPose(id, { x, z, rot } = {}) {
  if (!warnedPose) { warnedPose = true; console.warn('setItemPose: przesuwa dane i obrys wyboru, ale nie scalony model (stale).'); }
  const it = ITEMS.get(id); if (!it) return false;
  const c = it.box.getCenter(new THREE.Vector3()), sz = it.box.getSize(new THREE.Vector3()), d = it.data;
  const nx = Number.isFinite(x) ? x : d.x, nz = Number.isFinite(z) ? z : d.z, nr = Number.isFinite(rot) ? rot : (d.rot ?? 0);
  const dq = (((nr - (d.rot ?? 0)) % 180) + 180) % 180 === 90;
  const cx = c.x + (nx - d.x), cz = c.z - (nz - d.z), w = dq ? sz.z : sz.x, dd = dq ? sz.x : sz.z;
  it.box.set(new THREE.Vector3(cx - w / 2, it.box.min.y, cz - dd / 2), new THREE.Vector3(cx + w / 2, it.box.max.y, cz + dd / 2));
  d.x = nx; d.z = nz; d.rot = nr; it.stale = true; return true;
}
buildItemRegistry();
if (!/nomerge/.test(location.hash)) mergeStatic(); // #nomerge: diagnostyka (profil trójkątów per typ)

// ================================================================ STEROWANIE
const player = { x: START_VIEW.x, z: START_VIEW.z, feet: 0, yaw: 0, pitch: 0 };
const EYE = START_VIEW.eye, RAD = 0.25;
const keys = new Set();
let mode = 'walk';
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true; orbit.enabled = false; orbit.maxPolarAngle = Math.PI * 0.495; orbit.minDistance = 3; orbit.maxDistance = 140;

function floorAt(x, z, feet) {
  const s = STAIRS;
  if (x > s.x0 - 0.05 && x < s.x1 + 0.05 && z > s.z0 - 0.3 && z < s.z1) {
    const ramp = Math.max(0, Math.min(FY, (z - s.z0) / (s.z1 - s.z0) * FY));
    if (Math.abs(feet - ramp) < 0.7) return ramp;
  }
  if (feet > FY * 0.6 && ((z >= ZF - 0.05) || (x >= MEZZ.wing.x0 && x <= MEZZ.wing.x1 + 0.1 && z >= MEZZ.wing.z0 - 0.1))) return FY;
  return 0;
}
function blocked(x, z, feet) {
  const y0 = feet + 0.35, y1 = feet + 1.8;
  for (const c of colliders) {
    if (c.y1 <= y0 || c.y0 >= y1) continue;
    const nx = Math.max(c.x0, Math.min(x, c.x1)), nz = Math.max(c.z0, Math.min(z, c.z1));
    if ((x - nx) ** 2 + (z - nz) ** 2 < RAD * RAD) return true;
  }
  return false;
}
function step(dt, fwd, side, run = false) {
  const total = (run ? settings.run : settings.walk) * dt; // prędkości z ustawień (domyślnie 4 / 6,5 m/s)
  const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
  // świat: przód = (-sin, -cos) w (X, Zświata) -> projekt: (x, z) = (-sin, +cos)
  let dx = (-sy * fwd + cy * side), dz = (cy * fwd + sy * side);
  const l = Math.hypot(dx, dz); if (l < 1e-6) return; dx /= l; dz /= l;
  const tryMove = (nx, nz) => {
    const nf = floorAt(nx, nz, player.feet);
    if (Math.abs(nf - player.feet) > 0.45) return false;
    if (blocked(nx, nz, nf)) return false;
    player.x = nx; player.z = nz; player.feet = nf; return true;
  };
  const n = Math.max(1, Math.ceil(total / 0.08)), sp = total / n; // podkroki ≤ 8 cm: kolizje działają także przy dużej prędkości i dużym dt
  for (let k = 0; k < n; k++) {
    const mx = dx * sp, mz = dz * sp;
    if (!tryMove(player.x + mx, player.z + mz)) { const a = tryMove(player.x + mx, player.z), b = tryMove(player.x, player.z + mz); if (!a && !b) break; }
  }
}
function applyWalkCamera() {
  camera.position.copy(W(player.x, player.feet + EYE, player.z));
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
}
function lookAtProject(tx, ty, tz) {
  const from = W(player.x, player.feet + EYE, player.z), to = W(tx, ty, tz), d = to.sub(from);
  player.yaw = Math.atan2(-d.x, -d.z); player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
}

// przyciski-przełączniki zachowują się jak pola wyboru (.checked + zdarzenie change)
for (const el of document.querySelectorAll('button.tg')) {
  Object.defineProperty(el, 'checked', { get: () => el.getAttribute('aria-pressed') === 'true', set: v => el.setAttribute('aria-pressed', String(!!v)) });
  el.addEventListener('click', () => { el.checked = !el.checked; el.dispatchEvent(new Event('change')); });
}
const ui = {
  hud: document.getElementById('hud'),
  roof: document.getElementById('roof'), mezz: document.getElementById('mezz'), labels: document.getElementById('labels'), furn: document.getElementById('furn'),
};
function setVisibility() {
  G.roof.visible = ui.roof.checked;
  for (const u of upperCeilings) u.visible = ui.roof.checked;
  const mz = ui.mezz.checked;
  G.mezz.visible = mz; G.ceilings.visible = mz;
  for (const id of ['gabinet_prezesa', 'administracja_hr', 'sala_konferencyjna', 'balkon', 'strefa_rozrywki']) roomGroups[id].visible = mz;
  for (const { o } of labelEls) o.visible = ui.labels.checked && (mz || !o.userData.level) && !(mz && mode !== 'walk' && o.userData.under);
  labelRenderer.domElement.style.display = ui.labels.checked ? '' : 'none';
  G.furniture.visible = ui.furn.checked;
  for (const o of G.furniture.children) o.visible = mz || !o.userData.level;
  renderer.shadowMap.needsUpdate = true;
}
for (const k of ['roof', 'mezz', 'labels', 'furn']) ui[k].addEventListener('change', setVisibility);

function setMode(m) {
  mode = m; orbit.enabled = m !== 'walk';
  document.body.dataset.mode = m; setVisibility();
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === m || (m === 'walk' && b.dataset.view === 'walk')));
  if (m !== 'walk' && document.pointerLockElement) document.exitPointerLock?.();
}
const VIEWS = {
  entrance() {
    Object.assign(player, { x: START_VIEW.x, z: START_VIEW.z, feet: 0 });
    lookAtProject(START_VIEW.lookAt.x, START_VIEW.lookAt.y, START_VIEW.lookAt.z);
    camera.fov = START_VIEW.fov; camera.updateProjectionMatrix();
    ui.roof.checked = true; ui.mezz.checked = true; setVisibility();
    setMode('walk'); applyWalkCamera(); markView('entrance');
  },
  walk() { setMode('walk'); applyWalkCamera(); markView('walk'); },
  upper() { // od razu na antresoli: balkon przy szczycie schodów, widok na halę
    Object.assign(player, { x: 6.8, z: 17.75, feet: MEZZ.floorY });
    lookAtProject(0, 2.2, 4); camera.fov = START_VIEW.fov; camera.updateProjectionMatrix();
    ui.roof.checked = true; ui.mezz.checked = true; setVisibility();
    setMode('walk'); applyWalkCamera(); markView('upper');
  },
  outside() {
    camera.fov = 45; camera.updateProjectionMatrix(); ui.roof.checked = true; ui.mezz.checked = true; setVisibility();
    camera.position.copy(W(32, 18, -30)); orbit.target.copy(W(0, 3.5, 6)); setMode('orbit'); orbit.update(); markView('outside');
  },
  top() {
    camera.fov = 45; camera.updateProjectionMatrix(); ui.roof.checked = false; setVisibility();
    camera.position.copy(W(0, 55, 6.5)); orbit.target.copy(W(0, 0, 6.5)); setMode('orbit'); orbit.update(); markView('top');
  },
};
// przybliżanie / oddalanie: w spacerze zmiana ogniskowej, w widokach z zewnątrz i z góry zbliżenie do celu
function zoom(f) {
  if (mode === 'walk') { camera.fov = Math.max(18, Math.min(90, camera.fov * f)); camera.updateProjectionMatrix(); }
  else { const off = camera.position.clone().sub(orbit.target).multiplyScalar(f); if (off.length() > orbit.minDistance && off.length() < orbit.maxDistance) camera.position.copy(orbit.target).add(off); orbit.update(); }
}
document.getElementById('zin').addEventListener('click', () => zoom(0.85));
document.getElementById('plan-btn').addEventListener('click', openPlan);
document.getElementById('zout').addEventListener('click', () => zoom(1 / 0.85));
renderer.domElement.addEventListener('wheel', e => { if (mode !== 'walk') return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08); }, { passive: false });
addEventListener('keydown', e => { if (e.key === '+' || e.key === '=') zoom(0.85); if (e.key === '-') zoom(1 / 0.85); });
function markView(v) { for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === v)); }
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => VIEWS[b.dataset.view]());

// mysz: blokada wskaźnika (klik w widok) albo przeciąganie, gdy blokada niedostępna
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => {
  if (mode !== 'walk' || world.uiOpen) return;
  if (document.pointerLockElement === renderer.domElement && e.button === 0) { world.interact(); return; } // LPM przy zablokowanym kursorze = interakcja z celownikiem
  drag = { x: e.clientX, y: e.clientY, moved: false };
});
addEventListener('pointerup', e => {
  if (mode === 'walk' && drag && !drag.moved && e.pointerType === 'mouse' && !document.pointerLockElement && !world.uiOpen) {
    const r = renderer.domElement.getBoundingClientRect();
    if (world.target && Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 36) { world.interact(); drag = null; return; } // klik w celownik bez blokady kursora
    try { const p = renderer.domElement.requestPointerLock?.(); p?.catch?.(() => {}); } catch (_) {}
  }
  drag = null;
});
addEventListener('pointermove', e => {
  if (mode !== 'walk' || world.uiOpen) return;
  let mx = 0, my = 0;
  if (document.pointerLockElement === renderer.domElement) { mx = e.movementX; my = e.movementY; }
  else if (drag) { mx = e.clientX - drag.x; my = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.abs(mx) + Math.abs(my) > 1) drag.moved = true; }
  else return;
  const cl = v => Math.max(-250, Math.min(250, v)), k = 0.0025 * settings.sens; // obcięcie skoków movementX (płynne rozglądanie) i czułość z ustawień
  player.yaw -= cl(mx) * k; player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - cl(my) * k));
});
document.addEventListener('pointerlockchange', () => document.body.classList.toggle('locked', !!document.pointerLockElement));
addEventListener('keydown', e => {
  if (world.uiOpen) return; // panel otwarty: klawisze należą do panelu (Esc obsługuje menedżer paneli)
  if (e.target.closest && e.target.closest('input,button,textarea,select') && e.key === ' ') return;
  if (e.code === 'KeyF' && !e.repeat && mode === 'walk') { world.interact(); return; }
  keys.add(e.code);
  if (e.code === 'KeyT' && !e.repeat) { G.tech.visible = !G.tech.visible; perf.dirty = true; }
  if (mode !== 'walk' && /^(Key[WASD]|Arrow)/.test(e.code)) VIEWS.walk();
  if (/^Arrow/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
// przyciski dotykowe (telefon / tablet)
for (const b of document.querySelectorAll('[data-move]')) {
  const code = b.dataset.move;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys.add(code); if (mode !== 'walk') VIEWS.walk(); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => keys.delete(code));
}

function roomAt(x, z, level) {
  for (const c of CAPSULES) if (level === 0 && x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) return c.id;
  const r = ROOMS.find(r => r.level === level && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  if (!r) return (z < 0 ? 'na zewnątrz' : (level ? 'antresola' : 'hala'));
  return r.id;
}
const fmt = v => (Math.round(v * 100) / 100).toFixed(2);

// ================================================================ PĘTLA
let last = performance.now();
const tmp = new THREE.Vector3();
function frame() {
  if (document.hidden) { last = performance.now(); requestAnimationFrame(frame); return; } // karta w tle: nie renderujemy
  const now = performance.now(), dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (mode === 'walk') {
    if (!world.uiOpen) world.update?.(dt);
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    let s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    if (keys.has('ArrowRight')) player.yaw -= 1.8 * dt;
    if (keys.has('ArrowLeft')) player.yaw += 1.8 * dt;
    if (keys.has('KeyQ')) player.yaw += 1.8 * dt;
    if (keys.has('KeyE')) player.yaw -= 1.8 * dt;
    if ((f || s) && !world.uiOpen) step(dt, f, s, keys.has('ShiftLeft') || keys.has('ShiftRight'));
    applyWalkCamera();
    const lvl = player.feet > 1.6 ? 1 : 0;
    ui.hud.textContent = `x ${fmt(player.x)} m · z ${fmt(player.z)} m · ${lvl ? 'antresola (y 3.30)' : 'parter'} · ${roomAt(player.x, player.z, lvl)}`;
  } else {
    orbit.update();
    ui.hud.textContent = 'Obracanie: lewy przycisk · przesuwanie: prawy · przybliżanie: kółko';
  }
  // drzwi: otwierają się, gdy kamera jest blisko
  let doorsMoving = false;
  camera.getWorldPosition(tmp);
  const cx = tmp.x, cz = -tmp.z, cy = tmp.y;
  for (const d of doors) {
    const near = Math.hypot(cx - d.center.x, cz - d.center.z) < 2.3 && cy > d.y0 && cy < d.y0 + 3.2;
    const target = near ? d.open : 0;
    const da = (target - d.angle) * Math.min(1, dt * 6); d.angle += da;
    if (Math.abs(da) > 1e-3) { renderer.shadowMap.needsUpdate = true; doorsMoving = true; } // cień drzwi podczas ruchu
    d.pivot.rotation.y = d.angle;
  }
  tickScreens(now / 1000);
  // ruch = zmiana kamery, wciśnięte klawisze, ruch drzwi lub przeciąganie myszą
  camera.updateMatrixWorld();
  const camMoved = !camera.matrixWorld.equals(perf.lastCam); perf.lastCam.copy(camera.matrixWorld);
  const moving = camMoved || keys.size > 0 || perf.pointer || doorsMoving;
  if (moving) {
    perf.lastMove = now;
    if (perf.state !== 'lo') setQuality('lo');
    // w ruchu pilnujemy płynności: jeśli klatki są wolne, obniżamy rozdzielczość jeszcze trochę
    perf.t += dt; perf.n++;
    if (perf.n >= 30) { const avg = perf.t / perf.n; if (avg > 0.024 && QUALITY.lo > 0.6) { QUALITY.lo = Math.max(0.6, QUALITY.lo * 0.85); setQuality('lo', true); } perf.t = 0; perf.n = 0; }
  } else if (perf.state !== 'hi' && now - perf.lastMove > 250) setQuality('hi');
  // bez ruchu nie ma sensu liczyć 60 kl./s: odświeżamy tylko animowane ekrany (~8 kl./s)
  if (moving || perf.dirty || now - perf.lastRender > 125) {
    composer.render(dt);
    labelRenderer.render(scene, camera);
    perf.lastRender = now; perf.dirty = false;
  }
  requestAnimationFrame(frame);
}
function setQuality(q, force) {
  if (perf.state === q && !force) return;
  perf.state = q; perf.dirty = true;
  const pr = q === 'hi' ? QUALITY.hi : QUALITY.lo;
  renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  gtao.enabled = q === 'hi';
  const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h); composer.setSize(w, h);
}
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h); composer.setSize(w, h); labelRenderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (typeof perf !== 'undefined') perf.dirty = true;
}
new ResizeObserver(resize).observe(host);

// ---------------------------------------------------------------- postprodukcja: AO, poświata lamp, odbicia z wnętrza
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(host.clientWidth, host.clientHeight);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, host.clientWidth, host.clientHeight);
gtao.blendIntensity = 0.85;
gtao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
{ // szkło nie bierze udziału w liczeniu AO
  const see = []; scene.traverse(o => { if (o.isMesh && o.material && o.material.transparent && !o.material.alphaTest) see.push(o); });
  const orig = gtao.render.bind(gtao);
  gtao.render = (...a) => { const vis = see.map(o => o.visible); see.forEach(o => o.visible = false); const lv = G.labels.visible; orig(...a); see.forEach((o, i) => o.visible = vis[i]); G.labels.visible = lv; };
}
composer.addPass(gtao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(host.clientWidth, host.clientHeight), 0.22, 0.45, 1.2));
composer.addPass(new OutputPass());
const perf = { t: 0, n: 0, state: 'hi', lastMove: 0, lastRender: 0, dirty: true, pointer: false, lastCam: new THREE.Matrix4() };
host.addEventListener('pointerdown', () => { perf.pointer = true; });
addEventListener('pointerup', () => { perf.pointer = false; perf.dirty = true; });
host.addEventListener('wheel', () => { perf.lastMove = performance.now(); perf.dirty = true; }, { passive: true });
// odbicia: jednorazowe ujęcie wnętrza hali jako mapa otoczenia (posadzka i szkło odbijają lampy i ściany)
{
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cc = new THREE.CubeCamera(0.1, 200, rt); cc.position.copy(W(0, 2.2, 10)); scene.add(cc);
  cc.update(renderer, scene);
  scene.environment = pmrem.fromCubemap(rt.texture).texture; scene.environmentIntensity = 0.7;
}

initDebtModule(); // V25: moduł zadłużenia (rejestr startuje pusty, dane tylko w przeglądarce)
initWorld({ camera, renderer, scene, ITEMS, G, keys, getMode: () => mode, pickItem, rayBlocked, markDirty: () => { perf.dirty = true; } });
VIEWS.entrance();
document.body.classList.add('ready');
requestAnimationFrame(frame);

// API do konsoli i testów
window.biuro = { world, settings, rayBlocked, ITEMS, pickItem, setItemPose, makeRay: (origin, direction) => new THREE.Ray(origin, direction), G, orbit, gtao, composer, scene, camera, ROOMS, CAPSULES, colliders, player, step, floorAt, blocked, addFurniture, VIEWS, setVisibility, renderer, doors };
