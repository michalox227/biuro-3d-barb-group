// Rozszerzalny rejestr modułów interaktywnych + jeden menedżer paneli.
// Moduł = jedno miejsce prawdy (id, nazwa, opis, kategoria, powiązane obiekty 3D, pomieszczenie, ikona, otwieranie panelu, dane, data aktualizacji).
// Wiele przedmiotów (i notatek na tablicy korkowej) może prowadzić do TEGO SAMEGO modułu – panel i dane nie są duplikowane.
// Podłączenie funkcji do dowolnego istniejącego przedmiotu: registerModule({... objectIds: ['id_przedmiotu']}) albo linkObject(moduleId, objectId).

const mods = new Map();
const listeners = new Set();
const emit = () => { for (const f of listeners) try { f(); } catch (e) { console.error(e); } };

const REQUIRED = ['id', 'name', 'description', 'category', 'room', 'icon'];
export function registerModule(def) {
  for (const k of REQUIRED) if (typeof def[k] !== 'string' || !def[k]) throw new Error(`moduł: brak pola ${k}`);
  if (!Array.isArray(def.objectIds)) throw new Error('moduł: objectIds musi być tablicą id obiektów 3D');
  if (typeof def.open !== 'function') throw new Error('moduł: brak funkcji open(container, api)');
  if (mods.has(def.id)) throw new Error(`moduł o id ${def.id} już istnieje`);
  const m = { getData: () => null, getUpdatedAt: () => null, board: { enabled: false, title: def.name }, ...def, objectIds: [...def.objectIds] };
  mods.set(m.id, m); emit(); return m;
}
export const getModule = id => mods.get(id) || null;
export const listModules = () => [...mods.values()];
export const moduleForObject = objectId => listModules().find(m => m.objectIds.includes(objectId)) || null;
export function linkObject(moduleId, objectId) { const m = mods.get(moduleId); if (!m) return false; if (!m.objectIds.includes(objectId)) { m.objectIds.push(objectId); emit(); } return true; }
export const onModulesChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const boardModules = () => listModules().filter(m => m.board && m.board.enabled);
export const notifyModuleChanged = () => emit();

// ------------------------------------------------------------------ menedżer paneli (jeden panel naraz)
const hooks = { onOpen: () => {}, onClose: () => {} };
export const setPanelHooks = h => Object.assign(hooks, h);
let rootEl = null, cur = null;
const CSS = `
#v25-panel-root{position:fixed;inset:0;z-index:900;display:none;align-items:center;justify-content:center;background:rgba(6,6,8,.72);backdrop-filter:blur(3px);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#e8e6e1}
#v25-panel-root.open{display:flex}
#v25-panel{width:min(1180px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#141416;border:1px solid #3a3326;border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,.65),inset 0 0 0 1px rgba(233,185,73,.08)}
#v25-panel>header{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid #2c2a25;background:linear-gradient(#1b1a18,#141416);border-radius:14px 14px 0 0}
#v25-panel>header .ic{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:#2a2417;color:#e9b949}
#v25-panel>header h2{margin:0;font-size:17px;font-weight:650;letter-spacing:.2px}
#v25-panel>header small{display:block;color:#9a948a;font-size:12px;margin-top:2px}
#v25-panel>header .sp{flex:1}
#v25-panel>header button{background:#22211e;color:#e8e6e1;border:1px solid #3a372f;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:13px}
#v25-panel>header button:hover{border-color:#e9b949}
#v25-body{overflow:auto;padding:16px 18px;min-height:120px}
`;
function ensureRoot() {
  if (rootEl) return rootEl;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  rootEl = document.createElement('div'); rootEl.id = 'v25-panel-root';
  rootEl.innerHTML = '<div id="v25-panel" role="dialog" aria-modal="true"><header><span class="ic"></span><div><h2></h2><small></small></div><span class="sp"></span><button type="button" data-close>Zamknij (Esc)</button></header><div id="v25-body"></div></div>';
  rootEl.addEventListener('pointerdown', e => { if (e.target === rootEl) closePanel(); });
  rootEl.querySelector('[data-close]').addEventListener('click', () => closePanel());
  document.body.appendChild(rootEl);
  // Esc zamyka panel (przechwytujemy przed pozostałą obsługą klawiszy)
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { e.preventDefault(); e.stopPropagation(); closePanel(); } }, true);
  return rootEl;
}
export const isPanelOpen = () => !!cur;
export const currentPanelId = () => cur?.id ?? null;

// Otwiera panel. build(container, api) wypełnia treść; zwraca opcjonalną funkcję sprzątającą.
export function openPanel({ id, title, subtitle = '', icon = '', build }) {
  ensureRoot();
  if (cur && cur.id === id) return cur; // ten sam panel (np. laptop i notatka) – bez duplikatu
  if (cur) closePanel(true);
  rootEl.dataset.panel = id; rootEl.querySelector('h2').textContent = title; rootEl.querySelector('small').textContent = subtitle; rootEl.querySelector('.ic').innerHTML = icon;
  const body = rootEl.querySelector('#v25-body'); body.innerHTML = '';
  cur = { id, cleanup: null };
  cur.cleanup = build(body, { close: () => closePanel() }) || null;
  rootEl.classList.add('open');
  hooks.onOpen(id);
  return cur;
}
export function closePanel(silent = false) {
  if (!cur) return false;
  const c = cur; cur = null;
  try { c.cleanup?.(); } catch (e) { console.error(e); }
  rootEl.classList.remove('open'); rootEl.querySelector('#v25-body').innerHTML = ''; delete rootEl.dataset.panel;
  if (!silent) hooks.onClose(c.id);
  return true;
}

// Otwarcie modułu z dowolnego miejsca (przedmiot, notatka, przycisk, konsola) – zawsze ten sam panel.
export function openModule(id) {
  const m = mods.get(id); if (!m) return false;
  openPanel({ id: `module:${m.id}`, title: m.name, subtitle: m.category, icon: m.icon, build: (c, api) => m.open(c, api) });
  return true;
}
