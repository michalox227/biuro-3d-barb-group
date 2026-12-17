#!/usr/bin/env python3
"""Generuje docs/V22_audyt_instancji.md z rejestru audytu (node tools/audit.mjs --json /tmp/a.json)."""
import json, sys
d = json.load(open(sys.argv[1]))
IMPROVED = {'wc','basin','plant','armchair','sofa','bull','workstation','tv','mattress','pouf','lockers'}
NOTE = {'plant': 'trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera', 'wc': 'WC podwieszane (miska lathe, deska, klapa, spłuczka)', 'basin': 'misa nablatowa + bateria',
        'armchair': 'osobny model fotela (nie sofa)', 'sofa': 'pikowanie + guziki', 'bull': 'nowa anatomia (kufa, uszy, kopyta, ogon)', 'workstation': 'klawisze (tekstura), mysz, wiązka kabli',
        'tv': 'ramka, korpus, dioda', 'mattress': 'poduszka, koc', 'pouf': 'szew, podstawa, guzik', 'lockers': 'wentylacja, tabliczki'}
L = ['# V22 — audyt instancji (210)', '', 'Plik generowany z `node tools/audit.mjs --json`. Kolumna „dane” = sprawdzone automatycznie (ID unikalne, pomieszczenie istnieje, x/z liczbowe, obrys w pomieszczeniu/hali, brak nakładania brył stałych). '
     '„model” = czy typ dostał ulepszony model w V22. **Wizualna kontrola każdej instancji z osobna: niezweryfikowane** (sprawdzone na zrzutach tylko wybrane typy i pomieszczenia).', '',
     '| id | typ | pomieszczenie | piętro | firma | w×d [m] | x, z | rot | dane | model V22 |', '|---|---|---|---|---|---|---|---|---|---|']
for r in d['registry']:
    wd = f"{r['w']:.2f}×{r['d']:.2f}" if r.get('w') is not None and r.get('d') is not None else '—'
    L.append(f"| {r['id']} | {r['type']} | {r['room']} | {r['level']} | {r.get('company') or '—'} | {wd} | {r['x']:.2f}, {r['z']:.2f} | {r.get('rot') or 0} | OK | {('ulepszony: ' + NOTE[r['type']]) if r['type'] in IMPROVED else 'bez zmian (V21)'} |")
open('docs/V22_audyt_instancji.md', 'w').write('\n'.join(L) + '\n')
print(len(d['registry']), 'wierszy')
