// Moduł zadłużenia – czysta logika (bez DOM i bez przeglądarki), testowana w tools/debt_test.mjs.
// Zasady:
//  * Salda NIE są przechowywane osobno: saldo = kwota początkowa + suma korekt − suma spłat (z księgi wpisów).
//    Dzięki temu ta sama spłata nie może zostać odjęta dwa razy; wpis o tym samym id jest odrzucany.
//  * Kwoty liczone w groszach (liczby całkowite), żeby uniknąć błędów zmiennoprzecinkowych.
//  * Brak jakichkolwiek danych w kodzie: stan startowy jest pusty.

export const STATE_VERSION = 1;
export const CATEGORIES = ['kredyt', 'pożyczka prywatna', 'podatki i ZUS', 'rachunki', 'leasing', 'karta / limit', 'inne'];
export const PRIORITIES = ['wysoki', 'średni', 'niski'];
export const STATUSES = ['aktywne', 'spłacone', 'zarchiwizowane'];

export const emptyState = () => ({ version: STATE_VERSION, liabilities: [], ledger: [], settings: { baseCurrency: 'PLN', rates: {} }, updatedAt: null });

export const toCents = x => Math.round(Number(x) * 100);
export const fromCents = c => c / 100;
export const round2 = x => fromCents(toCents(x));
const isNum = x => typeof x === 'number' && Number.isFinite(x);

let counter = 0;
export function newId(prefix = 'id') {
  counter = (counter + 1) % 1e6;
  const r = (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  return `${prefix}_${r}_${counter}`;
}

export const isoDate = d => { const x = d instanceof Date ? d : new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export function addMonths(iso, n) { // przesunięcie o n miesięcy z zachowaniem dnia (przycięcie do końca miesiąca)
  const [y, m, d] = iso.split('-').map(Number); const t = (y * 12 + (m - 1) + n);
  const ny = Math.floor(t / 12), nm = t % 12, last = new Date(ny, nm + 1, 0).getDate();
  return `${ny}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

// ------------------------------------------------------------------ walidacja
export function validateLiability(l) {
  const e = [];
  if (!l || typeof l !== 'object') return ['brak danych zobowiązania'];
  if (typeof l.id !== 'string' || !l.id) e.push('brak id');
  if (typeof l.creditor !== 'string' || !l.creditor.trim()) e.push('nazwa wierzyciela jest wymagana');
  if (!isNum(l.initial) || l.initial < 0) e.push('kwota początkowa musi być liczbą ≥ 0');
  if (typeof l.currency !== 'string' || !/^[A-Za-z]{3}$/.test(l.currency)) e.push('waluta: kod 3-literowy (np. PLN)');
  if (l.installment != null && (!isNum(l.installment) || l.installment < 0)) e.push('rata musi być liczbą ≥ 0');
  if (l.interest != null && (!isNum(l.interest) || l.interest < 0 || l.interest > 1000)) e.push('oprocentowanie: liczba 0–1000 (%)');
  if (l.nextDue != null && l.nextDue !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(l.nextDue)) e.push('termin płatności: format RRRR-MM-DD');
  if (!PRIORITIES.includes(l.priority)) e.push('nieznany priorytet');
  if (!STATUSES.includes(l.status)) e.push('nieznany status');
  return e;
}
export function validateEntry(en) {
  const e = [];
  if (!en || typeof en !== 'object') return ['brak danych wpisu'];
  if (typeof en.id !== 'string' || !en.id) e.push('brak id wpisu');
  if (typeof en.liabilityId !== 'string' || !en.liabilityId) e.push('brak powiązanego zobowiązania');
  if (!['payment', 'adjustment'].includes(en.type)) e.push('typ wpisu: payment/adjustment');
  if (!isNum(en.amount) || (en.type === 'payment' && en.amount <= 0) || (en.type === 'adjustment' && en.amount === 0)) e.push('nieprawidłowa kwota wpisu');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(en.date || '')) e.push('data wpisu: RRRR-MM-DD');
  return e;
}

// ------------------------------------------------------------------ salda
export function balanceCents(state, id) {
  const l = state.liabilities.find(x => x.id === id); if (!l) return 0;
  let c = toCents(l.initial);
  for (const en of state.ledger) if (en.liabilityId === id) c += en.type === 'payment' ? -toCents(en.amount) : toCents(en.amount);
  return c;
}
export const balance = (state, id) => fromCents(balanceCents(state, id));
export const paidCents = (state, id) => state.ledger.reduce((s, en) => s + (en.liabilityId === id && en.type === 'payment' ? toCents(en.amount) : 0), 0);

// ------------------------------------------------------------------ operacje (zwracają { ok, error?, state })
const touch = (s, now) => { s.updatedAt = (now ?? new Date()).toISOString(); return s; };
const clone = s => JSON.parse(JSON.stringify(s));

export function addLiability(state, input, now) {
  const s = clone(state);
  const l = { id: input.id || newId('zob'), creditor: String(input.creditor ?? '').trim(), category: input.category || 'inne', initial: round2(input.initial), currency: String(input.currency || s.settings.baseCurrency).toUpperCase(),
    installment: input.installment === '' || input.installment == null ? 0 : round2(input.installment), nextDue: input.nextDue || null, interest: input.interest === '' || input.interest == null ? null : Number(input.interest),
    priority: input.priority || 'średni', status: 'aktywne', notes: String(input.notes ?? ''), recurring: input.recurring !== false, startDate: input.startDate || isoDate(now ?? new Date()), createdAt: (now ?? new Date()).toISOString(), updatedAt: (now ?? new Date()).toISOString() };
  const e = validateLiability(l); if (e.length) return { ok: false, error: e.join('; '), state };
  if (s.liabilities.some(x => x.id === l.id)) return { ok: false, error: 'zobowiązanie o tym id już istnieje', state };
  if (l.initial === 0) l.status = 'spłacone';
  s.liabilities.push(l); return { ok: true, state: touch(s, now), liability: l };
}

export function editLiability(state, id, patch, now) {
  const s = clone(state), l = s.liabilities.find(x => x.id === id); if (!l) return { ok: false, error: 'nie znaleziono zobowiązania', state };
  const allowed = ['creditor', 'category', 'currency', 'installment', 'nextDue', 'interest', 'priority', 'notes', 'recurring', 'startDate'];
  for (const k of allowed) if (k in patch) l[k] = patch[k];
  if ('initial' in patch) l.initial = round2(patch.initial);
  if (typeof l.installment === 'string') l.installment = l.installment === '' ? 0 : round2(l.installment);
  if (l.interest === '' || l.interest === undefined) l.interest = null; else if (l.interest !== null) l.interest = Number(l.interest);
  if (l.nextDue === '') l.nextDue = null;
  l.currency = String(l.currency).toUpperCase(); l.updatedAt = (now ?? new Date()).toISOString();
  const e = validateLiability(l); if (e.length) return { ok: false, error: e.join('; '), state };
  syncStatus(s, l); return { ok: true, state: touch(s, now) };
}

function syncStatus(s, l) { // aktywne ↔ spłacone wynika z salda (zarchiwizowane zostaje)
  if (l.status === 'zarchiwizowane') return;
  l.status = balanceCents(s, l.id) <= 0 ? 'spłacone' : 'aktywne';
}

export function addPayment(state, { id, liabilityId, amount, date, note }, now) {
  const s = clone(state), l = s.liabilities.find(x => x.id === liabilityId); if (!l) return { ok: false, error: 'nie znaleziono zobowiązania', state };
  const en = { id: id || newId('wpis'), liabilityId, type: 'payment', amount: round2(amount), date: date || isoDate(now ?? new Date()), note: String(note ?? ''), createdAt: (now ?? new Date()).toISOString() };
  const e = validateEntry(en); if (e.length) return { ok: false, error: e.join('; '), state };
  if (s.ledger.some(x => x.id === en.id)) return { ok: false, error: 'ta spłata została już zarejestrowana (duplikat id)', duplicate: true, state };
  const bal = balanceCents(s, liabilityId);
  if (toCents(en.amount) > bal) return { ok: false, error: `spłata (${en.amount.toFixed(2)}) przekracza saldo (${fromCents(bal).toFixed(2)})`, state };
  s.ledger.push(en);
  if (l.recurring && l.installment > 0 && l.nextDue && balanceCents(s, liabilityId) > 0) l.nextDue = addMonths(l.nextDue, 1); // kolejna rata za miesiąc
  l.updatedAt = (now ?? new Date()).toISOString(); syncStatus(s, l);
  return { ok: true, state: touch(s, now), entry: en };
}

export function addAdjustment(state, { id, liabilityId, delta, date, note }, now) { // korekta salda: +zwiększa, −zmniejsza (z adnotacją)
  const s = clone(state), l = s.liabilities.find(x => x.id === liabilityId); if (!l) return { ok: false, error: 'nie znaleziono zobowiązania', state };
  const en = { id: id || newId('wpis'), liabilityId, type: 'adjustment', amount: round2(delta), date: date || isoDate(now ?? new Date()), note: String(note ?? ''), createdAt: (now ?? new Date()).toISOString() };
  const e = validateEntry(en); if (e.length) return { ok: false, error: e.join('; '), state };
  if (s.ledger.some(x => x.id === en.id)) return { ok: false, error: 'ta korekta została już zarejestrowana (duplikat id)', duplicate: true, state };
  if (balanceCents(s, liabilityId) + toCents(en.amount) < 0) return { ok: false, error: 'korekta zrobiłaby ujemne saldo', state };
  s.ledger.push(en); l.updatedAt = (now ?? new Date()).toISOString(); syncStatus(s, l);
  return { ok: true, state: touch(s, now), entry: en };
}

export function markPaid(state, liabilityId, now) { // zamknięcie salda: zapisuje wpis spłaty na pozostałą kwotę
  const bal = balanceCents(state, liabilityId); if (bal <= 0) { const s = clone(state); const l = s.liabilities.find(x => x.id === liabilityId); if (l) { l.status = 'spłacone'; } return { ok: !!l, state: touch(s, now), error: l ? undefined : 'nie znaleziono zobowiązania' }; }
  return addPayment(state, { liabilityId, amount: fromCents(bal), note: 'oznaczono jako całkowicie spłacone' }, now);
}

export function setArchived(state, liabilityId, archived, now) {
  const s = clone(state), l = s.liabilities.find(x => x.id === liabilityId); if (!l) return { ok: false, error: 'nie znaleziono zobowiązania', state };
  l.status = archived ? 'zarchiwizowane' : (balanceCents(s, l.id) <= 0 ? 'spłacone' : 'aktywne'); l.updatedAt = (now ?? new Date()).toISOString();
  return { ok: true, state: touch(s, now) };
}

export function deleteLiability(state, liabilityId, now) {
  const s = clone(state); s.liabilities = s.liabilities.filter(x => x.id !== liabilityId); s.ledger = s.ledger.filter(x => x.liabilityId !== liabilityId); return { ok: true, state: touch(s, now) };
}

export function setSettings(state, patch, now) {
  const s = clone(state); const b = String(patch.baseCurrency ?? s.settings.baseCurrency).toUpperCase(); if (!/^[A-Z]{3}$/.test(b)) return { ok: false, error: 'waluta bazowa: kod 3-literowy', state };
  const rates = {}; for (const [k, v] of Object.entries(patch.rates ?? s.settings.rates)) { const n = Number(v); if (/^[A-Z]{3}$/.test(k) && k !== b && Number.isFinite(n) && n > 0) rates[k] = n; }
  s.settings = { baseCurrency: b, rates }; return { ok: true, state: touch(s, now) };
}

// ------------------------------------------------------------------ przeliczenia i podsumowanie
export function rateOf(state, cur) { const b = state.settings.baseCurrency; if (cur === b) return 1; const r = state.settings.rates[cur]; return Number.isFinite(r) && r > 0 ? r : null; }

export function summary(state, today = isoDate(new Date())) {
  const live = state.liabilities.filter(l => l.status !== 'zarchiwizowane');
  let initial = 0, current = 0, paid = 0, monthDue = 0; const excluded = new Set(); let nearest = null;
  const monthEnd = addMonths(today.slice(0, 8) + '01', 1); // pierwszy dzień następnego miesiąca (wyłącznie)
  for (const l of live) {
    const r = rateOf(state, l.currency); if (r == null) { excluded.add(l.currency); continue; }
    const bal = balanceCents(state, l.id), pd = paidCents(state, l.id);
    const adj = state.ledger.reduce((s, en) => s + (en.liabilityId === l.id && en.type === 'adjustment' ? toCents(en.amount) : 0), 0);
    initial += Math.round((toCents(l.initial) + adj) * r); current += Math.round(bal * r); paid += Math.round(pd * r);
    if (l.status === 'aktywne' && bal > 0 && l.nextDue) {
      const due = Math.min(toCents(l.installment || 0), bal);
      if (l.nextDue < monthEnd) monthDue += Math.round(due * r);
      if (!nearest || l.nextDue < nearest.date) nearest = { date: l.nextDue, liabilityId: l.id, creditor: l.creditor, amount: fromCents(due), currency: l.currency };
    }
  }
  const total = paid + current;
  return {
    baseCurrency: state.settings.baseCurrency,
    initial: fromCents(initial), current: fromCents(current), paid: fromCents(paid), percent: total > 0 ? Math.round(paid / total * 1000) / 10 : 0,
    monthDue: fromCents(monthDue), nearest, active: live.filter(l => l.status === 'aktywne').length, settled: live.filter(l => l.status === 'spłacone').length,
    archived: state.liabilities.length - live.length, excludedCurrencies: [...excluded],
  };
}
export function liabilityView(state, l) {
  const bal = balanceCents(state, l.id), pd = paidCents(state, l.id);
  return { ...l, balance: fromCents(bal), paid: fromCents(pd), percent: bal + pd > 0 ? Math.round(pd / (bal + pd) * 1000) / 10 : (l.status === 'spłacone' ? 100 : 0) };
}

export function byCategory(state) {
  const out = {};
  for (const l of state.liabilities) { if (l.status === 'zarchiwizowane' || l.status === 'spłacone') continue; const r = rateOf(state, l.currency); if (r == null) continue; out[l.category] = (out[l.category] || 0) + Math.round(balanceCents(state, l.id) * r); }
  return Object.entries(out).map(([category, c]) => ({ category, amount: fromCents(c) })).filter(x => x.amount > 0).sort((a, b) => b.amount - a.amount);
}

export function timeline(state) { // zmiana łącznego zadłużenia w czasie (waluta bazowa) na podstawie dat wpisów
  const ev = [];
  for (const l of state.liabilities) { if (l.status === 'zarchiwizowane') continue; const r = rateOf(state, l.currency); if (r == null) continue; ev.push({ date: l.startDate || (l.createdAt || '').slice(0, 10), d: Math.round(toCents(l.initial) * r), k: 0 }); }
  const ids = new Map(state.liabilities.filter(l => l.status !== 'zarchiwizowane' && rateOf(state, l.currency) != null).map(l => [l.id, rateOf(state, l.currency)]));
  for (const en of state.ledger) { const r = ids.get(en.liabilityId); if (r == null) continue; ev.push({ date: en.date, d: Math.round((en.type === 'payment' ? -toCents(en.amount) : toCents(en.amount)) * r), k: 1 }); }
  ev.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.k - b.k);
  let sum = 0; const pts = [];
  for (const e of ev) { sum += e.d; if (pts.length && pts[pts.length - 1].date === e.date) pts[pts.length - 1].value = fromCents(sum); else pts.push({ date: e.date, value: fromCents(sum) }); }
  return pts;
}

export function schedule(state, months = 12, today = isoDate(new Date())) { // orientacyjny harmonogram przyszłych płatności (z odsetkami, jeśli podano)
  const out = [];
  for (const l of state.liabilities) {
    if (l.status !== 'aktywne' || !(l.installment > 0) || !l.nextDue) continue;
    let bal = balanceCents(state, l.id), date = l.nextDue;
    for (let i = 0; i < Math.max(months, 1) + 24 && bal > 0; i++, date = addMonths(l.nextDue, i)) {
      if (date > addMonths(today, months)) break;
      const interest = l.interest ? Math.round(bal * l.interest / 1200) : 0, due = Math.min(toCents(l.installment), bal + interest);
      if (date >= today) out.push({ date, liabilityId: l.id, creditor: l.creditor, amount: fromCents(due), currency: l.currency, remainingAfter: fromCents(Math.max(0, bal + interest - due)) });
      bal = bal + interest - due;
    }
  }
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}

// ------------------------------------------------------------------ eksport / import
export function exportBackup(state, now = new Date()) {
  return JSON.stringify({ format: 'barb-debt-backup', version: STATE_VERSION, exportedAt: now.toISOString(), data: state }, null, 2);
}
export function parseBackup(text) {
  let o; try { o = JSON.parse(text); } catch (_) { return { ok: false, error: 'plik nie jest poprawnym JSON' }; }
  if (!o || o.format !== 'barb-debt-backup') return { ok: false, error: 'to nie jest kopia zapasowa modułu zobowiązań' };
  if (o.version !== STATE_VERSION) return { ok: false, error: `nieobsługiwana wersja kopii (${o.version})` };
  const d = o.data; if (!d || !Array.isArray(d.liabilities) || !Array.isArray(d.ledger)) return { ok: false, error: 'uszkodzona struktura danych' };
  const ids = new Set(), eids = new Set(), errs = [];
  for (const l of d.liabilities) { const e = validateLiability(l); if (e.length) errs.push(`zobowiązanie ${l?.id}: ${e.join(', ')}`); if (ids.has(l.id)) errs.push(`zdublowane id zobowiązania ${l.id}`); ids.add(l.id); }
  for (const en of d.ledger) { const e = validateEntry(en); if (e.length) errs.push(`wpis ${en?.id}: ${e.join(', ')}`); if (eids.has(en.id)) errs.push(`zdublowane id wpisu ${en.id}`); eids.add(en.id); if (!ids.has(en.liabilityId)) errs.push(`wpis ${en.id} wskazuje nieistniejące zobowiązanie`); }
  if (errs.length) return { ok: false, error: errs.slice(0, 5).join('; ') + (errs.length > 5 ? ` (+${errs.length - 5})` : '') };
  const settings = { baseCurrency: /^[A-Z]{3}$/.test(d.settings?.baseCurrency) ? d.settings.baseCurrency : 'PLN', rates: d.settings?.rates && typeof d.settings.rates === 'object' ? d.settings.rates : {} };
  return { ok: true, state: { version: STATE_VERSION, liabilities: d.liabilities, ledger: d.ledger, settings, updatedAt: d.updatedAt ?? null } };
}
export function mergeStates(current, incoming, now) { // scalanie: istniejące id pozostają bez zmian (brak podwójnego odejmowania spłat)
  const s = clone(current); let addedL = 0, addedE = 0, skippedE = 0;
  const lids = new Set(s.liabilities.map(l => l.id)), eids = new Set(s.ledger.map(e => e.id));
  for (const l of incoming.liabilities) if (!lids.has(l.id)) { s.liabilities.push(l); lids.add(l.id); addedL++; }
  for (const e of incoming.ledger) { if (eids.has(e.id) || !lids.has(e.liabilityId)) { skippedE++; continue; } s.ledger.push(e); eids.add(e.id); addedE++; }
  for (const l of s.liabilities) syncStatus(s, l);
  return { state: touch(s, now), addedLiabilities: addedL, addedEntries: addedE, skippedEntries: skippedE };
}
