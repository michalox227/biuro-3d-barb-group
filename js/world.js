// V25: „interaktywny świat” – ustawienia sterowania FPS, celownik, wybór przedmiotów promieniem ze środka ekranu,
// podświetlenie, podpowiedź, otwieranie paneli oraz notatki na tablicy korkowej generowane z rejestru modułów.
import * as THREE from 'three';
import { boardModules, moduleForObject, onModulesChange, openModule, openPanel, setPanelHooks, isPanelOpen, closePanel } from './modules.js';
import { CORK } from './models.js';

// ------------------------------------------------------------------ ustawienia (zapisywane lokalnie)
const LS = 'barb-world:settings';
const DEFAULTS = { walk: 4.0, run: 6.5, sens: 1.0, range: 3.0 };
const LIMITS = { walk: [1, 8, 0.1, 'Prędkość chodzenia', 'm/s'], run: [2, 12, 0.1, 'Prędkość biegu (Shift)', 'm/s'], sens: [0.3, 3, 0.05, 'Czułość myszy', '×'], range: [1.5, 6, 0.5, 'Zasięg interakcji', 'm'] };
export const settings = (() => { try { const o = JSON.parse(localStorage.getItem(LS) || '{}'); const s = { ...DEFAULTS }; for (const k of Object.keys(DEFAULTS)) if (Number.isFinite(o[k])) s[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], o[k])); return s; } catch (_) { return { ...DEFAULTS }; } })();
const saveSettings = () => { try { localStorage.setItem(LS, JSON.stringify(settings)); } catch (_) {} };

export const world = { uiOpen: false, target: null, interact: () => false };

const CSS = `
#cross{width:4px;height:4px;margin:-2px 0 0 -2px;border:0;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.45)}
body[data-mode=walk] #cross{display:block}
body.v25-panel #cross,body.v25-panel #v25-prompt,body.v25-panel #v25-hint{display:none!important}
#v25-prompt{position:fixed;left:50%;top:calc(50% + 24px);transform:translateX(-50%);display:none;text-align:center;pointer-events:none;color:#fff;text-shadow:0 1px 4px #000,0 0 2px #000;font-family:system-ui,sans-serif;z-index:20}
#v25-prompt b{display:block;font-size:15px;font-weight:600}
#v25-prompt span{display:block;font-size:12.5px;color:#ffd98a;margin-top:2px}
#v25-hint{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:none;color:#c9c3b6;font:12.5px system-ui,sans-serif;background:rgba(18,18,20,.72);border:1px solid #2c2a25;border-radius:8px;padding:5px 12px;pointer-events:none;z-index:15;white-space:nowrap}
body[data-mode=walk]:not(.locked) #v25-hint{display:block}
.v25set label{display:block;margin:14px 0 4px;color:#c9c3b6;font-size:13px}.v25set input[type=range]{width:100%;accent-color:#e9b949}
.v25set output{float:right;color:#ffd98a;font-variant-numeric:tabular-nums}.v25set button{background:#22211e;color:#e8e6e1;border:1px solid #3a372f;border-radius:8px;padding:6px 12px;cursor:pointer;margin-top:16px}
.v25set p{color:#9a948a;font-size:12.5px;line-height:1.5}
`;

export function initWorld(env) {
  const { camera, renderer, ITEMS, G, keys, getMode, rayBlocked, markDirty } = env;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const prompt = document.createElement('div'); prompt.id = 'v25-prompt'; prompt.innerHTML = '<b></b><span>Kliknij, aby otworzyć</span>'; document.body.appendChild(prompt);
  const hint = document.createElement('div'); hint.id = 'v25-hint'; hint.textContent = 'Kliknij w widok, aby sterować myszą · WASD ruch · Shift bieg · LPM lub F: interakcja · Esc: zwolnij kursor'; document.body.appendChild(hint);

  // ---------------------------------------------------------------- panele: zatrzymanie sterowania i zwolnienie kursora
  setPanelHooks({
    onOpen: () => { world.uiOpen = true; keys.clear(); document.body.classList.add('v25-panel'); try { document.exitPointerLock?.(); } catch (_) {} setTarget(null); markDirty(); },
    onClose: () => { world.uiOpen = false; keys.clear(); document.body.classList.remove('v25-panel'); try { const p = renderer.domElement.requestPointerLock?.(); p?.catch?.(() => {}); } catch (_) {} markDirty(); },
  });

  // ---------------------------------------------------------------- ustawienia sterowania (panel)
  function openSettings() {
    openPanel({ id: 'settings', title: 'Ustawienia sterowania', subtitle: 'Zapisywane w tej przeglądarce', icon: '⚙', build: c => {
      c.classList.add('v25set');
      const rows = Object.keys(LIMITS).map(k => { const [mn, mx, step, name, unit] = LIMITS[k]; return `<label>${name} <output data-o="${k}">${settings[k]} ${unit}</output></label><input type="range" data-k="${k}" min="${mn}" max="${mx}" step="${step}" value="${settings[k]}">`; }).join('');
      c.innerHTML = `${rows}<p>WASD – ruch · Shift – bieg · mysz – rozglądanie (po kliknięciu w widok włącza się blokada kursora) · LPM lub F – interakcja z przedmiotem na celowniku · Esc – zamknięcie panelu lub zwolnienie kursora.</p><button type="button" data-reset>Przywróć domyślne</button>`;
      c.oninput = e => { const k = e.target.dataset.k; if (!k) return; settings[k] = parseFloat(e.target.value); c.querySelector(`[data-o=${k}]`).textContent = `${settings[k]} ${LIMITS[k][4]}`; saveSettings(); };
      c.onclick = e => { if (e.target.dataset.reset === undefined) return; Object.assign(settings, DEFAULTS); saveSettings(); openSettingsRefresh(c); };
    } });
  }
  const openSettingsRefresh = c => { closePanel(true); openSettings(); };
  const navRow = document.querySelector('#panel .row:last-child');
  if (navRow) { const b = document.createElement('button'); b.id = 'v25-settings-btn'; b.type = 'button'; b.textContent = 'Ustawienia'; b.setAttribute('aria-label', 'Ustawienia sterowania'); b.onclick = openSettings; navRow.appendChild(b); }

  // ---------------------------------------------------------------- notatki na tablicy korkowej (z rejestru modułów)
  const noteMeshes = []; let notesRoot = null, shadowTex = null;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function getShadowTex() {
    if (shadowTex) return shadowTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(7px)'; x.fillStyle = '#000'; x.fillRect(22, 22, 84, 84); shadowTex = new THREE.CanvasTexture(c); return shadowTex;
  }
  function paperTex(m, r) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 400; const x = c.getContext('2d'), pal = ['#f4eab4', '#f8f3e4', '#e9f0c9', '#f3d9c4'], col = pal[hash(m.id) % pal.length];
    x.fillStyle = col; x.fillRect(0, 0, 512, 400);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,100,60,${r() * 0.05})`; x.fillRect(r() * 512, r() * 400, 2 + r() * 8, 1 + r() * 2); }
    const g = x.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(90,70,30,.14)'); x.fillStyle = g; x.fillRect(0, 0, 512, 400);
    x.fillStyle = '#2b2a45'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 62px "Segoe Print","Bradley Hand","Comic Sans MS","Marker Felt",cursive';
    const words = String(m.board.title || m.name).toUpperCase().split(/\s+/), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 440 && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    let fs = 62; while (fs > 26 && lines.some(l => (x.font = `700 ${fs}px "Segoe Print","Bradley Hand","Comic Sans MS","Marker Felt",cursive`, x.measureText(l).width > 450))) fs -= 4;
    lines.slice(0, 3).forEach((l, i, a) => x.fillText(l, 256, 190 + (i - (a.length - 1) / 2) * (fs + 8) - 10));
    x.strokeStyle = 'rgba(43,42,69,.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(110, 320); x.quadraticCurveTo(256, 336, 402, 318); x.stroke();
    const up = m.getUpdatedAt?.(); x.font = '22px system-ui,sans-serif'; x.fillStyle = 'rgba(43,42,69,.6)'; x.fillText(up ? 'akt. ' + new Date(up).toLocaleDateString('pl-PL') : 'nowa notatka', 256, 366);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function rebuildNotes() {
    const item = ITEMS.get('prezes_tablica_korkowa'); if (!item) return;
    if (!notesRoot) { notesRoot = new THREE.Group(); notesRoot.name = 'notatki_tablicy'; notesRoot.userData = { level: 1 }; notesRoot.position.copy(item.group.position); notesRoot.rotation.y = item.group.rotation.y; G.furniture.add(notesRoot); }
    for (const o of [...notesRoot.children]) { notesRoot.remove(o); o.traverse(n => { for (const m of [].concat(n.material || [])) { m.map?.dispose?.(); if (m !== shadowMat && !n.userData.sharedMat) m.dispose?.(); } n.geometry?.dispose?.(); }); }
    noteMeshes.length = 0;
    const d = item.data, w = d.w ?? 1.6, h = d.h ?? 1.0, fr = CORK.frame, zf = (d.d ?? 0.05) / 2 - CORK.face + 0.001;
    const cols = 4, rows = 3, cw = (w - 2 * fr) / cols, ch = (h - 2 * fr) / rows, mods = boardModules().slice(0, cols * rows);
    mods.forEach((m, i) => {
      const r = rnd(hash(m.id)), col = i % cols, row = Math.floor(i / cols), pw = 0.25, ph = 0.195;
      const cx = -w / 2 + fr + cw * (col + 0.5) + (r() - 0.5) * 0.045, cy = h - fr - ch * (row + 0.5) + (r() - 0.5) * 0.04, rot = (r() - 0.5) * 0.17, z = zf + 0.0012 + i * 0.0006;
      const grp = new THREE.Group(); grp.position.set(cx, cy, z); grp.rotation.z = rot; grp.userData.moduleId = m.id;
      const paper = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.0016), [0, 1, 2, 3, 4, 5].map(f => f === 4 ? new THREE.MeshStandardMaterial({ map: paperTex(m, r), roughness: 0.92 }) : new THREE.MeshStandardMaterial({ color: 0xe9e0c0, roughness: 0.95 })));
      paper.receiveShadow = true; paper.userData.moduleId = m.id; grp.add(paper); noteMeshes.push(paper);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(pw * 1.3, ph * 1.3), shadowMat ??= new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, opacity: 0.5, depthWrite: false, color: 0x000000 }));
      sh.position.set(0.012, -0.014, -0.0009); sh.userData.sharedMat = true; grp.add(sh);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.03, ph + 0.03), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0, depthWrite: false })); glow.position.z = -0.0005; grp.add(glow); paper.userData.glow = glow;
      const pinCol = [0xb02a2a, 0x2a5fb0, 0xc9a24a, 0x2a8a55][hash(m.id + 'p') % 4], pin = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 10), new THREE.MeshStandardMaterial({ color: pinCol, roughness: 0.25, metalness: 0.5 }));
      pin.position.set((r() - 0.5) * 0.02, ph / 2 - 0.022, 0.0095); pin.scale.z = 0.7; pin.castShadow = true; grp.add(pin);
      const pinSh = new THREE.Mesh(new THREE.CircleGeometry(0.011, 12), shadowMat); pinSh.position.set(pin.position.x + 0.004, pin.position.y - 0.005, 0.0006); pinSh.userData.sharedMat = true; grp.add(pinSh);
      notesRoot.add(grp);
    });
    notesRoot.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; markDirty();
  }
  let shadowMat = null;
  onModulesChange(() => { try { rebuildNotes(); } catch (e) { console.error(e); } });
  rebuildNotes();

  // ---------------------------------------------------------------- celowanie
  const ray = new THREE.Ray(), rc = new THREE.Raycaster(), tmpO = new THREE.Vector3(), tmpD = new THREE.Vector3(), hit = new THREE.Vector3();
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.85, depthTest: false })); outline.visible = false; outline.renderOrder = 999; outline.frustumCulled = false; env.scene.add(outline);
  let target = null, lastGlow = null, acc = 0;
  function setTarget(t) {
    const same = (t?.key ?? null) === (target?.key ?? null); target = t; world.target = t ? { kind: t.kind, id: t.id, moduleId: t.module.id, name: t.module.name, distance: t.dist } : null;
    if (same) return;
    if (lastGlow) { lastGlow.material.opacity = 0; lastGlow.parent.scale.setScalar(1); lastGlow = null; }
    outline.visible = false;
    if (t) {
      prompt.firstChild.textContent = t.kind === 'note' ? `${t.module.board.title} → ${t.module.name}` : t.module.name; prompt.style.display = 'block';
      if (t.kind === 'item') { const b = t.box, s = b.getSize(new THREE.Vector3()).addScalar(0.03), c = b.getCenter(new THREE.Vector3()); outline.scale.copy(s); outline.position.copy(c); outline.visible = true; }
      else { lastGlow = t.mesh.userData.glow; lastGlow.material.opacity = 0.55; lastGlow.parent.scale.setScalar(1.07); }
    } else prompt.style.display = 'none';
    markDirty();
  }
  const interactiveIds = () => { const s = new Set(); for (const [id] of ITEMS) if (moduleForObject(id)) s.add(id); return s; };
  // pomijamy płaskie przedmioty (dywany) i ten, który zawiera cel (biurko pod laptopem)
  function furnitureBlocks(r, dist, targetBox) { // przedmiot stojący na drodze (poza tym, który zawiera cel, np. biurko pod laptopem)
    for (const it of ITEMS.values()) { if (!it.group.visible || it.box === targetBox || it.box.max.y - it.box.min.y < 0.15) continue; const p = r.intersectBox(it.box, hit); if (!p) continue; const d = hit.distanceTo(r.origin); if (d < dist - 0.03 && !it.box.containsBox(targetBox)) return true; }
    return false;
  }
  function updateTarget() {
    if (getMode() !== 'walk' || world.uiOpen || !G.furniture.visible) return setTarget(null);
    camera.getWorldPosition(tmpO); camera.getWorldDirection(tmpD); ray.set(tmpO.clone(), tmpD.clone());
    let best = null;
    const pk = env.pickItem(ray, { ids: interactiveIds(), maxDist: settings.range });
    if (pk) { const it = ITEMS.get(pk.id); if (!furnitureBlocks(ray, pk.distance, it.box)) best = { kind: 'item', key: 'i:' + pk.id, id: pk.id, module: moduleForObject(pk.id), dist: pk.distance, box: it.box }; }
    if (notesRoot && notesRoot.visible && G.furniture.visible) {
      rc.set(ray.origin, ray.direction); rc.far = settings.range; const hs = rc.intersectObjects(noteMeshes, false);
      if (hs.length && (!best || hs[0].distance < best.dist) && !rayBlocked(ray, hs[0].distance)) { const m = boardModules().find(x => x.id === hs[0].object.userData.moduleId); if (m) best = { kind: 'note', key: 'n:' + m.id, id: m.id, module: m, dist: hs[0].distance, mesh: hs[0].object }; }
    }
    setTarget(best);
  }
  world.update = dt => { acc += dt; if (acc < 0.07) return; acc = 0; updateTarget(); };
  world.interact = () => { if (world.uiOpen || !target) return false; return openModule(target.module.id); };
  world.refresh = () => { acc = 1; updateTarget(); };
  return world;
}
