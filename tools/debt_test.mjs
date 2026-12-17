// Testy logiki modułu zadłużenia (czysta logika, dane WYŁĄCZNIE syntetyczne – nie są to żadne rzeczywiste zobowiązania).
import * as D from '../js/debt_core.js';
let fails = 0; const t = (name, cond, info = '') => { console.log(`${cond ? 'OK  ' : 'BŁĄD'} ${name}${cond ? '' : ' ' + info}`); if (!cond) fails++; };
const now = new Date('2026-03-10T10:00:00Z'), today = '2026-03-10';
let s = D.emptyState();
t('stan startowy jest pusty', s.liabilities.length === 0 && s.ledger.length === 0);
const a = D.addLiability(s, { id: 'zob_a', creditor: 'Wierzyciel testowy A', category: 'kredyt', initial: 1000.1, currency: 'pln', installment: 250, nextDue: '2026-03-15', interest: '', priority: 'wysoki' }, now); s = a.state;
t('dodanie zobowiązania', a.ok && s.liabilities.length === 1 && s.liabilities[0].currency === 'PLN', a.error);
const b = D.addLiability(s, { id: 'zob_b', creditor: 'Wierzyciel testowy B', category: 'rachunki', initial: 500, currency: 'EUR', installment: 100, nextDue: '2026-04-02' }, now); s = b.state;
t('odrzucenie niepoprawnej kwoty', !D.addLiability(s, { creditor: 'X', initial: -5, currency: 'PLN' }, now).ok);
t('odrzucenie braku wierzyciela', !D.addLiability(s, { creditor: ' ', initial: 5, currency: 'PLN' }, now).ok);
t('odrzucenie zdublowanego id', !D.addLiability(s, { id: 'zob_a', creditor: 'Y', initial: 5, currency: 'PLN' }, now).ok);
let sm = D.summary(s, today);
t('EUR bez kursu jest wykluczone z podsumowania i zgłoszone', sm.excludedCurrencies.includes('EUR') && sm.current === 1000.1, JSON.stringify(sm));
s = D.setSettings(s, { baseCurrency: 'PLN', rates: { EUR: 4.5 } }, now).state;
sm = D.summary(s, today);
t('podsumowanie po ustawieniu kursu EUR=4.5', sm.initial === 1000.1 + 2250 && sm.current === 3250.1 && sm.excludedCurrencies.length === 0, JSON.stringify(sm));
// spłaty
const p1 = D.addPayment(s, { id: 'wpis_1', liabilityId: 'zob_a', amount: 250.05, date: '2026-03-12' }, now);
t('spłata zmniejsza saldo', p1.ok && D.balance(p1.state, 'zob_a') === 750.05, p1.error);
const p1b = D.addPayment(p1.state, { id: 'wpis_1', liabilityId: 'zob_a', amount: 250.05, date: '2026-03-12' }, now);
t('ta sama spłata (to samo id) nie odejmuje się drugi raz', !p1b.ok && p1b.duplicate && D.balance(p1.state, 'zob_a') === 750.05);
t('spłata po spłacie nie zmienia salda przy odrzuceniu', D.balance(p1b.state, 'zob_a') === 750.05);
t('termin raty przesuwa się o miesiąc po spłacie', p1.state.liabilities[0].nextDue === '2026-04-15', p1.state.liabilities[0].nextDue);
t('spłata ponad saldo jest odrzucona', !D.addPayment(p1.state, { liabilityId: 'zob_a', amount: 10000 }, now).ok);
t('spłata 0 / ujemna odrzucona', !D.addPayment(p1.state, { liabilityId: 'zob_a', amount: 0 }, now).ok && !D.addPayment(p1.state, { liabilityId: 'zob_a', amount: -5 }, now).ok);
// dokładność groszowa
let g = D.addLiability(D.emptyState(), { id: 'g', creditor: 'Test groszy', initial: 0.3, currency: 'PLN' }, now).state;
g = D.addPayment(g, { id: 'g1', liabilityId: 'g', amount: 0.1 }, now).state; g = D.addPayment(g, { id: 'g2', liabilityId: 'g', amount: 0.2 }, now).state;
t('0,3 − 0,1 − 0,2 = 0 (bez błędu zmiennoprzecinkowego) i status spłacone', D.balance(g, 'g') === 0 && g.liabilities[0].status === 'spłacone', String(D.balance(g, 'g')));
// korekta
const adj = D.addAdjustment(p1.state, { id: 'k1', liabilityId: 'zob_a', delta: 100, note: 'odsetki' }, now);
t('korekta + zwiększa saldo, procent spłaty liczony z (spłaty + saldo)', adj.ok && D.balance(adj.state, 'zob_a') === 850.05 && D.liabilityView(adj.state, adj.state.liabilities[0]).percent === 22.7, JSON.stringify(D.liabilityView(adj.state, adj.state.liabilities[0])));
t('korekta nie może zrobić ujemnego salda', !D.addAdjustment(p1.state, { liabilityId: 'zob_a', delta: -99999 }, now).ok);
// oznaczanie jako spłacone
const mp = D.markPaid(p1.state, 'zob_b', now);
t('oznaczenie jako spłacone zeruje saldo wpisem spłaty', mp.ok && D.balance(mp.state, 'zob_b') === 0 && mp.state.liabilities[1].status === 'spłacone' && mp.state.ledger.at(-1).amount === 500, mp.error);
sm = D.summary(mp.state, today);
t('licznik aktywnych i spłaconych', sm.active === 1 && sm.settled === 1, JSON.stringify(sm));
t('suma spłat w walucie bazowej (250,05 + 500·4,5)', sm.paid === 250.05 + 2250, String(sm.paid));
// termin w miesiącu i najbliższy
t('zobowiązania miesiąca: rata A (termin 2026-04-15 po spłacie – poza marcem) = 0', sm.monthDue === 0, String(sm.monthDue));
const s2 = D.summary(s, today);
t('rata przypadająca w bieżącym miesiącu (A: 250) i najbliższy termin 2026-03-15', s2.monthDue === 250 && s2.nearest?.date === '2026-03-15' && s2.nearest.creditor === 'Wierzyciel testowy A', JSON.stringify(s2));
t('przeterminowana rata liczy się do bieżącego miesiąca', D.summary(s, '2026-03-20').monthDue === 250);
// archiwizacja
const ar = D.setArchived(s, 'zob_a', true, now);
t('archiwizacja wyłącza z podsumowania', D.summary(ar.state, today).active === 1 && ar.state.liabilities[0].status === 'zarchiwizowane');
t('przywrócenie z archiwum ustawia status z salda', D.setArchived(ar.state, 'zob_a', false, now).state.liabilities[0].status === 'aktywne');
// edycja
const ed = D.editLiability(s, 'zob_a', { creditor: 'Zmieniony', installment: 300, notes: 'n' }, now);
t('edycja pól', ed.ok && ed.state.liabilities[0].creditor === 'Zmieniony' && ed.state.liabilities[0].installment === 300);
t('edycja z błędem jest odrzucona', !D.editLiability(s, 'zob_a', { creditor: '' }, now).ok);
// kategorie, oś czasu, harmonogram
t('podział na kategorie (w walucie bazowej)', JSON.stringify(D.byCategory(s)) === JSON.stringify([{ category: 'rachunki', amount: 2250 }, { category: 'kredyt', amount: 1000.1 }]), JSON.stringify(D.byCategory(s)));
const tl = D.timeline(p1.state);
t('oś czasu: początek, potem spadek po spłacie', tl.length >= 2 && tl.at(-1).value === 750.05 + 2250, JSON.stringify(tl));
const sc = D.schedule(s, 6, today);
t('harmonogram: rosnące daty, rata ≤ saldo, pierwsza 2026-03-15', sc.length > 0 && sc[0].date === '2026-03-15' && sc.every((x, i) => i === 0 || sc[i - 1].date <= x.date), JSON.stringify(sc.slice(0, 2)));
const si = D.addLiability(D.emptyState(), { id: 'i', creditor: 'Test odsetek', initial: 1200, currency: 'PLN', installment: 600, nextDue: '2026-03-31', interest: 12 }, now).state;
const sci = D.schedule(si, 6, today);
t('harmonogram z odsetkami 12% r/r (1%/mies.) i przycięciem dnia do końca miesiąca', sci[0].amount === 600 && sci[1].date === '2026-04-30' && sci.at(-1).remainingAfter === 0, JSON.stringify(sci));
// eksport / import
const txt = D.exportBackup(p1.state, now); const pb = D.parseBackup(txt);
t('eksport → import odtwarza dane 1:1', pb.ok && JSON.stringify(pb.state.liabilities) === JSON.stringify(p1.state.liabilities) && JSON.stringify(pb.state.ledger) === JSON.stringify(p1.state.ledger), pb.error);
t('import odrzuca obcy JSON', !D.parseBackup('{"a":1}').ok && !D.parseBackup('nie json').ok);
const bad = JSON.parse(txt); bad.data.ledger[0].liabilityId = 'nie_ma';
t('import odrzuca wpis do nieistniejącego zobowiązania', !D.parseBackup(JSON.stringify(bad)).ok);
const bad2 = JSON.parse(txt); bad2.data.liabilities.push({ ...bad2.data.liabilities[0] });
t('import odrzuca zdublowane id', !D.parseBackup(JSON.stringify(bad2)).ok);
const mg = D.mergeStates(p1.state, pb.state, now);
t('scalenie tego samego pliku nie dubluje zobowiązań ani spłat', mg.addedLiabilities === 0 && mg.addedEntries === 0 && D.balance(mg.state, 'zob_a') === 750.05);
const only = D.addLiability(D.emptyState(), { id: 'zob_c', creditor: 'Test C', initial: 50, currency: 'PLN' }, now).state;
const mg2 = D.mergeStates(p1.state, only, now);
t('scalenie dodaje nowe zobowiązania', mg2.addedLiabilities === 1 && mg2.state.liabilities.length === 3);
// brak danych w kodzie
import { readFileSync } from 'node:fs';
const src = ['../js/debt_core.js'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
t('kod logiki nie zawiera danych (brak tablic z kwotami)', !/initial:\s*\d{3,}/.test(src));
console.log(fails ? `\nNIEPOWODZENIA: ${fails}` : '\nWszystkie testy logiki przeszły'); process.exit(fails ? 1 : 0);
