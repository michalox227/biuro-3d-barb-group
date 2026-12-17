// Lokalna trwałość modułu zadłużenia: IndexedDB (rekord 'debt'), a gdy niedostępne – localStorage.
// Dane NIGDY nie opuszczają przeglądarki i nie są częścią repozytorium. Eksport JSON to ręczna kopia zapasowa.
import { emptyState } from './debt_core.js';
const DB = 'barb-world', STORE = 'kv', KEY = 'debt', LS = 'barb-world:debt';
let backend = 'brak';

function idb() {
  return new Promise((res, rej) => {
    if (!globalThis.indexedDB) return rej(new Error('brak IndexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('IndexedDB zablokowana'));
  });
}
const tx = (db, mode, fn) => new Promise((res, rej) => { const t = db.transaction(STORE, mode), q = fn(t.objectStore(STORE)); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });

export async function loadState() {
  try {
    const db = await idb(); const v = await tx(db, 'readonly', s => s.get(KEY)); db.close(); backend = 'IndexedDB';
    if (v) return v;
    const ls = localStorage.getItem(LS); if (ls) { const o = JSON.parse(ls); await saveState(o); localStorage.removeItem(LS); return o; } // migracja z zapasowego magazynu
    return emptyState();
  } catch (e) {
    try { backend = 'localStorage'; const ls = localStorage.getItem(LS); return ls ? JSON.parse(ls) : emptyState(); } catch (_) { backend = 'brak (dane tylko w pamięci)'; return emptyState(); }
  }
}
export async function saveState(state) {
  try { const db = await idb(); await tx(db, 'readwrite', s => s.put(JSON.parse(JSON.stringify(state)), KEY)); db.close(); backend = 'IndexedDB'; return true; }
  catch (e) { try { localStorage.setItem(LS, JSON.stringify(state)); backend = 'localStorage'; return true; } catch (_) { backend = 'brak (dane tylko w pamięci)'; return false; } }
}
export async function clearState() { try { const db = await idb(); await tx(db, 'readwrite', s => s.delete(KEY)); db.close(); } catch (_) {} try { localStorage.removeItem(LS); } catch (_) {} }
export const storageBackend = () => backend;
export function requestPersistence() { try { navigator.storage?.persist?.(); } catch (_) {} }
