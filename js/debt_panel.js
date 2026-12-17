// Panel modułu „Moje zobowiązania finansowe” (ciemny interfejs BARB GROUP). Logika w debt_core.js, trwałość w debt_store.js.
// Rejestr startuje PUSTY; dane wpisuje użytkownik i zostają wyłącznie w jego przeglądarce.
import * as D from './debt_core.js';
import { loadState, saveState, storageBackend, requestPersistence } from './debt_store.js';
import { registerModule, notifyModuleChanged } from './modules.js';

const ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/></svg>';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (x, cur) => { try { return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: cur || 'PLN' }).format(x); } catch (_) { return `${x.toFixed(2)} ${cur}`; } };
const dpl = iso => iso ? iso.split('-').reverse().join('.') : '—';
const CSS = `
.dbt{--g:#e9b949;--line:#2c2a25;--mut:#9a948a;--card:#1a1917;font-size:14px}
.dbt *{box-sizing:border-box}
.dbt .sum{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px}
.dbt .card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.dbt .card b{display:block;font-size:19px;margin-top:3px;font-variant-numeric:tabular-nums}
.dbt .card span{color:var(--mut);font-size:11.5px;text-transform:uppercase;letter-spacing:.5px}
.dbt .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
.dbt button,.dbt select,.dbt input,.dbt textarea{font:inherit;color:#e8e6e1;background:#201f1c;border:1px solid #3a372f;border-radius:8px;padding:6px 10px}
.dbt button{cursor:pointer}.dbt button:hover{border-color:var(--g)}
.dbt button.pri{background:#3a2d12;border-color:#7a5f22;color:#ffd98a}
.dbt button.sm{padding:3px 8px;font-size:12.5px}
.dbt button:disabled{opacity:.5;cursor:default}
.dbt .tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin:8px 0 12px}
.dbt .tabs button{border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--mut)}
.dbt .tabs button[aria-selected=true]{color:var(--g);border-bottom-color:var(--g)}
.dbt .row{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin-bottom:8px}
.dbt .row h4{margin:0;font-size:15px}
.dbt .row .meta{color:var(--mut);font-size:12.5px;margin-top:3px;display:flex;flex-wrap:wrap;gap:4px 14px}
.dbt .pill{display:inline-block;padding:1px 8px;border-radius:99px;font-size:11.5px;border:1px solid #3a372f;color:#c9c3b6;margin-left:6px}
.dbt .pill.wysoki{border-color:#8a3b34;color:#f0a59d}.dbt .pill.spłacone{border-color:#2e6b45;color:#8fd6a8}
.dbt .pg{height:8px;background:#26241f;border-radius:99px;overflow:hidden;margin:8px 0 4px}
.dbt .pg i{display:block;height:100%;background:linear-gradient(90deg,#b8862b,#e9b949)}
.dbt .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.dbt table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.dbt th,.dbt td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;font-size:13px}
.dbt th{color:var(--mut);font-weight:500}
.dbt .empty{padding:28px;text-align:center;color:var(--mut);border:1px dashed #3a372f;border-radius:10px}
.dbt .charts{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}
.dbt .note{color:var(--mut);font-size:12px;margin-top:8px}
.dbt .warn{color:#f0c46b}
.dbt .toast{position:sticky;bottom:0;margin-top:8px;padding:8px 12px;border-radius:8px;background:#2b1a18;border:1px solid #8a3b34;color:#f3b1a9}
.dbt .toast.ok{background:#16261c;border-color:#2e6b45;color:#9fdcb4}
.dbt .modal{position:absolute;inset:0;background:rgba(6,6,8,.78);display:flex;align-items:center;justify-content:center;z-index:5;border-radius:14px}
.dbt .modal form,.dbt .modal .box{width:min(560px,92%);max-height:88%;overflow:auto;background:#17160f;border:1px solid #4a3f24;border-radius:12px;padding:16px}
.dbt label{display:block;font-size:12px;color:var(--mut);margin:8px 0 3px}
.dbt .fg{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
.dbt input,.dbt select,.dbt textarea{width:100%}
.dbt .bar select,.dbt .bar input{width:auto}
@media(max-width:760px){.dbt .sum{grid-template-columns:repeat(2,1fr)}.dbt .charts{grid-template-columns:1fr}.dbt .fg{grid-template-columns:1fr}}
`;
let styled = false;
let state = D.emptyState(), ready = null, view = null;
const ui = { tab: 'rejestr', status: 'aktywne', category: '', q: '', sort: 'termin', toast: null };

export function initDebtModule() {
  ready = loadState().then(s => { state = s; requestPersistence(); notifyModuleChanged(); });
  return registerModule({
    id: 'debt', name: 'Moje zobowiązania finansowe', category: 'Finanse', room: 'gabinet_prezesa', icon: ICON,
    description: 'Prywatny rejestr zobowiązań: salda, spłaty, harmonogram i wykresy. Dane zapisują się tylko w tej przeglądarce.',
    objectIds: ['prezes_laptop'], board: { enabled: true, title: 'MOJE ZADŁUŻENIE', color: '#f2e7a8' },
    getData: () => ({ count: state.liabilities.length, active: state.liabilities.filter(l => l.status === 'aktywne').length, storage: storageBackend() }),
    getUpdatedAt: () => state.updatedAt,
    open: (container, api) => { openView(container, api); return () => { view = null; }; },
  });
}
export const debtApi = { get state() { return state; }, get ready() { return ready; } };

async function commit(res, okMsg) {
  if (!res.ok) { ui.toast = { err: true, msg: res.error }; render(); return false; }
  state = res.state; const saved = await saveState(state); notifyModuleChanged();
  ui.toast = saved ? (okMsg ? { msg: okMsg } : null) : { err: true, msg: 'Nie udało się zapisać w przeglądarce – dane są tylko w pamięci. Wyeksportuj kopię JSON.' };
  render(); return true;
}

function openView(container, api) {
  if (!styled) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); styled = true; }
  container.style.position = 'relative'; container.classList.add('dbt');
  view = { el: container, api }; container.innerHTML = '<div class="empty">Wczytywanie danych z przeglądarki…</div>';
  (ready || Promise.resolve()).then(() => { if (view && view.el === container) render(); });
  container.onclick = onClick;
}

function render() {
  if (!view) return; const c = view.el, today = D.isoDate(new Date()), sm = D.summary(state, today), cur = sm.baseCurrency;
  const card = (l, v) => `<div class="card"><span>${l}</span><b>${v}</b></div>`;
  const near = sm.nearest ? `${dpl(sm.nearest.date)} · ${esc(sm.nearest.creditor)}<br><small style="color:#9a948a;font-weight:400">${money(sm.nearest.amount, sm.nearest.currency)}</small>` : '—';
  const cats = [...new Set([...D.CATEGORIES, ...state.liabilities.map(l => l.category)])];
  const keep = c.querySelector('.modal'); // modalne okna pozostają przy odświeżaniu
  c.innerHTML = `
  <div class="sum">
    ${card('Zadłużenie początkowe', money(sm.initial, cur))}${card('Aktualne zadłużenie', money(sm.current, cur))}
    ${card('Suma spłat', money(sm.paid, cur))}${card('Spłacono', sm.percent.toFixed(1).replace('.', ',') + ' %')}
    ${card('Do zapłaty w tym miesiącu', money(sm.monthDue, cur))}${card('Najbliższy termin', near)}
    ${card('Aktywne zobowiązania', sm.active)}${card('Całkowicie spłacone', sm.settled)}
  </div>
  ${sm.excludedCurrencies.length ? `<div class="note warn">Nie wliczono walut bez kursu: ${sm.excludedCurrencies.join(', ')} (ustaw kurs w „Waluty”). </div>` : ''}
  <div class="bar">
    <button class="pri" data-a="add">+ Dodaj zobowiązanie</button>
    <select data-f="status" aria-label="Status"><option value="">wszystkie (bez archiwum)</option>${['aktywne', 'spłacone', 'zarchiwizowane'].map(s => `<option ${ui.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <select data-f="category" aria-label="Kategoria"><option value="">wszystkie kategorie</option>${cats.map(k => `<option ${ui.category === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
    <input data-f="q" placeholder="Szukaj wierzyciela / notatek" value="${esc(ui.q)}" style="width:190px">
    <select data-f="sort" aria-label="Sortowanie">${[['termin', 'termin płatności'], ['saldo', 'saldo malejąco'], ['priorytet', 'priorytet'], ['nazwa', 'nazwa'], ['postep', 'postęp spłaty']].map(([v, t]) => `<option value="${v}" ${ui.sort === v ? 'selected' : ''}>sortuj: ${t}</option>`).join('')}</select>
    <span style="flex:1"></span>
    <button data-a="currencies">Waluty</button><button data-a="export">Eksport JSON</button><button data-a="import">Import JSON</button><input type="file" accept="application/json,.json" data-f="file" hidden>
  </div>
  <div class="tabs" role="tablist">${[['rejestr', 'Rejestr'], ['wykresy', 'Wykresy'], ['harmonogram', 'Harmonogram'], ['historia', 'Historia płatności']].map(([k, t]) => `<button role="tab" data-a="tab" data-k="${k}" aria-selected="${ui.tab === k}">${t}</button>`).join('')}</div>
  <div data-tab>${ui.tab === 'rejestr' ? registry() : ui.tab === 'wykresy' ? charts() : ui.tab === 'harmonogram' ? scheduleTab() : history()}</div>
  <div class="note">Zapis: ${esc(storageBackend())}. Dane są tylko w tej przeglądarce (nie w kodzie ani repozytorium) – rób kopie przez „Eksport JSON”. Ostatnia zmiana: ${state.updatedAt ? new Date(state.updatedAt).toLocaleString('pl-PL') : '—'}.</div>
  ${ui.toast ? `<div class="toast ${ui.toast.err ? '' : 'ok'}" role="alert">${esc(ui.toast.msg)}</div>` : ''}`;
  if (keep) c.appendChild(keep);
  for (const el of c.querySelectorAll('[data-f]')) { if (el.dataset.f === 'file') el.onchange = onImportFile; else el.onchange = el.oninput = e => { ui[el.dataset.f] = el.value; if (el.dataset.f === 'q') { clearTimeout(render.t); render.t = setTimeout(() => { render(); const q = c.querySelector('[data-f=q]'); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); }, 250); } else render(); }; }
}

function filtered() {
  let L = state.liabilities.map(l => D.liabilityView(state, l));
  L = L.filter(l => ui.status ? l.status === ui.status : l.status !== 'zarchiwizowane');
  if (ui.category) L = L.filter(l => l.category === ui.category);
  if (ui.q) { const q = ui.q.toLowerCase(); L = L.filter(l => (l.creditor + ' ' + l.notes).toLowerCase().includes(q)); }
  const pr = { wysoki: 0, średni: 1, niski: 2 };
  const cmp = { termin: (a, b) => (a.nextDue || '9999') < (b.nextDue || '9999') ? -1 : 1, saldo: (a, b) => b.balance - a.balance, priorytet: (a, b) => pr[a.priority] - pr[b.priority], nazwa: (a, b) => a.creditor.localeCompare(b.creditor, 'pl'), postep: (a, b) => b.percent - a.percent }[ui.sort];
  return L.sort(cmp);
}
function registry() {
  const L = filtered();
  if (!state.liabilities.length) return `<div class="empty">Rejestr jest pusty.<br>Dodaj pierwsze zobowiązanie przyciskiem „+ Dodaj zobowiązanie”. Nic nie jest wczytane z kodu ani z repozytorium.</div>`;
  if (!L.length) return '<div class="empty">Brak zobowiązań spełniających filtry.</div>';
  return L.map(l => `<div class="row" data-id="${esc(l.id)}">
    <h4>${esc(l.creditor)}<span class="pill">${esc(l.category)}</span><span class="pill ${esc(l.priority)}">priorytet: ${esc(l.priority)}</span><span class="pill ${esc(l.status)}">${esc(l.status)}</span></h4>
    <div class="pg" title="${l.percent}%"><i style="width:${Math.min(100, l.percent)}%"></i></div>
    <div class="meta"><span>Saldo: <b>${money(l.balance, l.currency)}</b> z ${money(l.initial, l.currency)} (${String(l.percent).replace('.', ',')} % spłacone)</span><span>Rata: ${l.installment ? money(l.installment, l.currency) : '—'}</span><span>Termin: ${dpl(l.nextDue)}</span><span>Oprocentowanie: ${l.interest == null ? '—' : String(l.interest).replace('.', ',') + ' %'}</span><span>ID: ${esc(l.id)}</span></div>
    ${l.notes ? `<div class="meta">${esc(l.notes)}</div>` : ''}
    <div class="acts">${l.status !== 'zarchiwizowane' && l.balance > 0 ? '<button class="sm pri" data-a="pay">Zarejestruj spłatę</button>' : ''}${l.status !== 'zarchiwizowane' ? '<button class="sm" data-a="adjust">Koryguj saldo</button><button class="sm" data-a="edit">Edytuj</button>' : ''}<button class="sm" data-a="hist">Historia</button>${l.status === 'aktywne' ? '<button class="sm" data-a="paid">Oznacz jako spłacone</button>' : ''}<button class="sm" data-a="${l.status === 'zarchiwizowane' ? 'unarchive' : 'archive'}">${l.status === 'zarchiwizowane' ? 'Przywróć z archiwum' : 'Archiwizuj'}</button><button class="sm" data-a="delete">Usuń</button></div></div>`).join('');
}
function charts() {
  const tl = D.timeline(state), cats = D.byCategory(state), cur = state.settings.baseCurrency;
  if (!tl.length) return '<div class="empty">Wykresy pojawią się po dodaniu zobowiązań.</div>';
  const W = 560, H = 220, pad = 36, max = Math.max(...tl.map(p => p.value), 1), t0 = Date.parse(tl[0].date), t1 = Math.max(Date.parse(tl.at(-1).date), t0 + 864e5);
  const X = d => pad + (Date.parse(d) - t0) / (t1 - t0) * (W - pad - 12), Y = v => H - 26 - v / max * (H - 48);
  let path = ''; tl.forEach((p, i) => { path += (i ? `L${X(p.date)},${Y(tl[i - 1].value)}L${X(p.date)},${Y(p.value)}` : `M${X(p.date)},${Y(p.value)}`); }); path += `L${W - 12},${Y(tl.at(-1).value)}`;
  const line = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Zmiana zadłużenia w czasie"><defs><linearGradient id="dg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e9b949" stop-opacity=".35"/><stop offset="1" stop-color="#e9b949" stop-opacity="0"/></linearGradient></defs>
    ${[0, .5, 1].map(f => `<line x1="${pad}" x2="${W - 12}" y1="${Y(max * f)}" y2="${Y(max * f)}" stroke="#2c2a25"/><text x="4" y="${Y(max * f) + 4}" fill="#9a948a" font-size="10">${Math.round(max * f).toLocaleString('pl-PL')}</text>`).join('')}
    <path d="${path}L${W - 12},${H - 26}L${X(tl[0].date)},${H - 26}Z" fill="url(#dg)"/><path d="${path}" fill="none" stroke="#e9b949" stroke-width="2"/>
    ${tl.map(p => `<circle cx="${X(p.date)}" cy="${Y(p.value)}" r="3" fill="#e9b949"><title>${dpl(p.date)}: ${money(p.value, cur)}</title></circle>`).join('')}
    <text x="${pad}" y="${H - 8}" fill="#9a948a" font-size="10">${dpl(tl[0].date)}</text><text x="${W - 12}" y="${H - 8}" fill="#9a948a" font-size="10" text-anchor="end">${dpl(tl.at(-1).date)}</text></svg>`;
  const tot = cats.reduce((s, c) => s + c.amount, 0) || 1, cols = ['#e9b949', '#c98a4a', '#8fd6a8', '#7aa7d9', '#d98aa1', '#b3a3e0', '#9a948a'];
  const bars = cats.length ? cats.map((c, i) => `<div style="margin:7px 0"><div style="display:flex;justify-content:space-between;font-size:12.5px"><span>${esc(c.category)}</span><span>${money(c.amount, cur)} · ${Math.round(c.amount / tot * 100)}%</span></div><div class="pg"><i style="width:${c.amount / tot * 100}%;background:${cols[i % cols.length]}"></i></div></div>`).join('') : '<div class="empty">Brak aktywnego zadłużenia.</div>';
  return `<div class="charts"><div class="card"><span>Zadłużenie w czasie (${cur})</span>${line}</div><div class="card"><span>Podział aktualnego zadłużenia wg kategorii</span>${bars}</div></div>
   <div class="card" style="margin-top:12px"><span>Postęp poszczególnych zobowiązań</span>${state.liabilities.filter(l => l.status !== 'zarchiwizowane').map(l => D.liabilityView(state, l)).map(l => `<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:12.5px"><span>${esc(l.creditor)}</span><span>${String(l.percent).replace('.', ',')} %</span></div><div class="pg"><i style="width:${Math.min(100, l.percent)}%"></i></div></div>`).join('') || '<div class="empty">—</div>'}</div>`;
}
function scheduleTab() {
  const s = D.schedule(state, 12);
  if (!s.length) return '<div class="empty">Brak zaplanowanych płatności (ustaw ratę i termin przy aktywnym zobowiązaniu).</div>';
  return `<table><thead><tr><th>Termin</th><th>Wierzyciel</th><th>Kwota</th><th>Saldo po płatności</th></tr></thead><tbody>${s.map(x => `<tr><td>${dpl(x.date)}</td><td>${esc(x.creditor)}</td><td>${money(x.amount, x.currency)}</td><td>${money(x.remainingAfter, x.currency)}</td></tr>`).join('')}</tbody></table><div class="note">Harmonogram orientacyjny na 12 miesięcy: rata stała, odsetki (jeśli podano oprocentowanie) naliczane miesięcznie; nie zastępuje umowy.</div>`;
}
function history() {
  const rows = [...state.ledger].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || '') > (a.createdAt || '') ? 1 : -1);
  if (!rows.length) return '<div class="empty">Brak zarejestrowanych spłat ani korekt.</div>';
  const nm = id => esc(state.liabilities.find(l => l.id === id)?.creditor ?? '(usunięte)'), cur = id => state.liabilities.find(l => l.id === id)?.currency ?? '';
  return `<table><thead><tr><th>Data</th><th>Wierzyciel</th><th>Typ</th><th>Kwota</th><th>Notatka</th><th></th></tr></thead><tbody>${rows.map(e => `<tr><td>${dpl(e.date)}</td><td>${nm(e.liabilityId)}</td><td>${e.type === 'payment' ? 'spłata' : 'korekta salda'}</td><td>${e.type === 'payment' ? '−' : e.amount > 0 ? '+' : '−'}${money(Math.abs(e.amount), cur(e.liabilityId))}</td><td>${esc(e.note)}</td><td><small style="color:#6f6a60">${esc(e.id.slice(0, 14))}</small></td></tr>`).join('')}</tbody></table>`;
}

// ------------------------------------------------------------------ okna formularzy
function modal(html, onSubmit, { submitText = 'Zapisz' } = {}) {
  const c = view.el; c.querySelector('.modal')?.remove();
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<form>${html}<div class="acts" style="justify-content:flex-end;margin-top:14px"><button type="button" data-a="cancel">Anuluj</button>${onSubmit ? `<button type="submit" class="pri">${submitText}</button>` : ''}</div><div class="toast" hidden role="alert"></div></form>`;
  const f = m.querySelector('form'), err = m.querySelector('.toast');
  m.onclick = e => { if (e.target.dataset.a === 'cancel' || e.target === m) m.remove(); };
  f.onsubmit = async e => { e.preventDefault(); const btn = f.querySelector('[type=submit]'); if (btn?.disabled) return; if (btn) btn.disabled = true; const r = await onSubmit(Object.fromEntries(new FormData(f))); if (r && r !== true) { err.textContent = r; err.hidden = false; if (btn) btn.disabled = false; } else m.remove(); };
  c.appendChild(m); (f.querySelector('input,select,textarea') || f).focus(); return m;
}
const opt = (arr, v) => arr.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
function liabilityForm(l) {
  const n = l ?? {}; const today = D.isoDate(new Date());
  modal(`<h3 style="margin:0 0 6px">${l ? 'Edytuj zobowiązanie' : 'Nowe zobowiązanie'}</h3>
   <label>Wierzyciel *</label><input name="creditor" required value="${esc(n.creditor)}">
   <div class="fg"><div><label>Kategoria</label><select name="category">${opt(D.CATEGORIES, n.category)}</select></div><div><label>Priorytet</label><select name="priority">${opt(D.PRIORITIES, n.priority || 'średni')}</select></div>
   <div><label>Kwota początkowa *</label><input name="initial" type="number" step="0.01" min="0" required value="${n.initial ?? ''}"></div><div><label>Waluta (kod)</label><input name="currency" maxlength="3" value="${esc(n.currency || state.settings.baseCurrency)}"></div>
   <div><label>Wysokość raty</label><input name="installment" type="number" step="0.01" min="0" value="${n.installment || ''}"></div><div><label>Termin płatności (kolejna rata)</label><input name="nextDue" type="date" value="${esc(n.nextDue || '')}"></div>
   <div><label>Oprocentowanie roczne % (opcjonalnie)</label><input name="interest" type="number" step="0.01" min="0" value="${n.interest ?? ''}"></div><div><label>Data początkowa (do wykresu)</label><input name="startDate" type="date" value="${esc(n.startDate || today)}"></div></div>
   <label><input type="checkbox" name="recurring" style="width:auto" ${n.recurring === false ? '' : 'checked'}> Po spłacie raty przesuń termin o miesiąc</label>
   <label>Notatki</label><textarea name="notes" rows="2">${esc(n.notes)}</textarea>`,
    async f => { const input = { ...f, recurring: !!f.recurring, initial: parseFloat(f.initial), installment: f.installment === '' ? 0 : parseFloat(f.installment), interest: f.interest === '' ? null : parseFloat(f.interest), nextDue: f.nextDue || null };
      const res = l ? D.editLiability(state, l.id, input) : D.addLiability(state, input); if (!res.ok) return res.error; await commit(res, l ? 'Zapisano zmiany.' : 'Dodano zobowiązanie.'); return true; });
}
function paymentForm(l, kind) {
  const v = D.liabilityView(state, l), draftId = D.newId(kind === 'pay' ? 'wpis' : 'kor'), today = D.isoDate(new Date());
  modal(`<h3 style="margin:0 0 6px">${kind === 'pay' ? 'Zarejestruj spłatę' : 'Korekta salda'} – ${esc(l.creditor)}</h3><div class="note">Aktualne saldo: <b>${money(v.balance, l.currency)}</b>. ${kind === 'pay' ? 'Spłata zmniejszy saldo automatycznie (raz – wpis ma własne id).' : 'Podaj zmianę: dodatnia zwiększa saldo, ujemna zmniejsza (np. odsetki, umorzenie).'}</div>
   <input type="hidden" name="id" value="${draftId}"><div class="fg"><div><label>${kind === 'pay' ? 'Kwota spłaty' : 'Zmiana salda (±)'} *</label><input name="amount" type="number" step="0.01" required ${kind === 'pay' ? 'min="0.01"' : ''}></div><div><label>Data</label><input name="date" type="date" value="${today}" required></div></div><label>Notatka</label><input name="note">`,
    async f => { const amount = parseFloat(f.amount); const res = kind === 'pay' ? D.addPayment(state, { id: f.id, liabilityId: l.id, amount, date: f.date, note: f.note }) : D.addAdjustment(state, { id: f.id, liabilityId: l.id, delta: amount, date: f.date, note: f.note });
      if (!res.ok) return res.error; await commit(res, kind === 'pay' ? 'Spłata zarejestrowana, saldo zaktualizowane.' : 'Korekta zapisana.'); return true; }, { submitText: kind === 'pay' ? 'Zapisz spłatę' : 'Zapisz korektę' });
}
function historyFor(l) {
  const rows = state.ledger.filter(e => e.liabilityId === l.id).sort((a, b) => a.date < b.date ? 1 : -1);
  modal(`<h3 style="margin:0 0 8px">Historia – ${esc(l.creditor)}</h3>${rows.length ? `<table><tbody>${rows.map(e => `<tr><td>${dpl(e.date)}</td><td>${e.type === 'payment' ? 'spłata' : 'korekta'}</td><td>${e.type === 'payment' ? '−' : e.amount > 0 ? '+' : '−'}${money(Math.abs(e.amount), l.currency)}</td><td>${esc(e.note)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Brak wpisów.</div>'}`, null);
}
function currenciesForm() {
  const cur = [...new Set(state.liabilities.map(l => l.currency))].filter(c => c !== state.settings.baseCurrency);
  modal(`<h3 style="margin:0 0 6px">Waluty</h3><div class="note">Podsumowania liczone są w walucie bazowej. Dla innych walut wpisz kurs (ile jednostek waluty bazowej za 1 jednostkę). Bez kursu zobowiązanie nie jest wliczane do sum.</div>
   <label>Waluta bazowa</label><input name="base" maxlength="3" value="${esc(state.settings.baseCurrency)}">${cur.map(c => `<label>Kurs ${esc(c)} → bazowa</label><input name="rate_${esc(c)}" type="number" step="0.0001" min="0" value="${state.settings.rates[c] ?? ''}">`).join('')}`,
    async f => { const rates = {}; for (const [k, v] of Object.entries(f)) if (k.startsWith('rate_') && v) rates[k.slice(5)] = parseFloat(v); const res = D.setSettings(state, { baseCurrency: f.base, rates }); if (!res.ok) return res.error; await commit(res, 'Zapisano waluty.'); return true; });
}

// ------------------------------------------------------------------ akcje
function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b || !view) return; const a = b.dataset.a, row = b.closest('[data-id]'), l = row && state.liabilities.find(x => x.id === row.dataset.id);
  if (a === 'tab') { ui.tab = b.dataset.k; render(); }
  else if (a === 'add') liabilityForm(null);
  else if (a === 'edit' && l) liabilityForm(l);
  else if (a === 'pay' && l) paymentForm(l, 'pay');
  else if (a === 'adjust' && l) paymentForm(l, 'adj');
  else if (a === 'hist' && l) historyFor(l);
  else if (a === 'paid' && l) modal(`<h3 style="margin:0">Oznaczyć jako całkowicie spłacone?</h3><div class="note">${esc(l.creditor)}: zostanie dodany wpis spłaty na pozostałe saldo (${money(D.balance(state, l.id), l.currency)}).</div>`, async () => { await commit(D.markPaid(state, l.id), 'Oznaczono jako spłacone.'); return true; }, { submitText: 'Potwierdzam' });
  else if (a === 'archive' && l) commit(D.setArchived(state, l.id, true), 'Zarchiwizowano.');
  else if (a === 'unarchive' && l) commit(D.setArchived(state, l.id, false), 'Przywrócono z archiwum.');
  else if (a === 'delete' && l) modal(`<h3 style="margin:0">Usunąć „${esc(l.creditor)}” trwale?</h3><div class="note">Zostaną usunięte także wszystkie jego wpisy spłat. Tej operacji nie można cofnąć (rozważ archiwizację albo eksport kopii).</div>`, async () => { await commit(D.deleteLiability(state, l.id), 'Usunięto.'); return true; }, { submitText: 'Usuń trwale' });
  else if (a === 'currencies') currenciesForm();
  else if (a === 'export') exportJson();
  else if (a === 'import') view.el.querySelector('[data-f=file]').click();
}
function exportJson() {
  const blob = new Blob([D.exportBackup(state)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `barb-zobowiazania-${D.isoDate(new Date())}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  ui.toast = { msg: 'Wyeksportowano kopię zapasową (plik JSON z Twoimi danymi – przechowuj go prywatnie).' }; render();
}
async function onImportFile(e) {
  const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
  const pr = D.parseBackup(await file.text()); if (!pr.ok) { ui.toast = { err: true, msg: 'Import odrzucony: ' + pr.error }; render(); return; }
  const inc = pr.state;
  modal(`<h3 style="margin:0 0 6px">Import kopii zapasowej</h3><div class="note">Plik: ${inc.liabilities.length} zobowiązań, ${inc.ledger.length} wpisów. Wybierz sposób:</div>
   <label><input type="radio" name="mode" value="merge" checked style="width:auto"> Scal (dodaj brakujące, istniejące id zostają bez zmian – bez podwójnego odejmowania spłat)</label>
   <label><input type="radio" name="mode" value="replace" style="width:auto"> Zastąp wszystkie obecne dane danymi z pliku</label>`,
    async f => { if (f.mode === 'replace') { await commit({ ok: true, state: { ...inc, updatedAt: new Date().toISOString() } }, 'Zastąpiono dane importem.'); } else { const r = D.mergeStates(state, inc); await commit({ ok: true, state: r.state }, `Scalono: +${r.addedLiabilities} zobowiązań, +${r.addedEntries} wpisów (pominięto ${r.skippedEntries}).`); } return true; }, { submitText: 'Importuj' });
}
