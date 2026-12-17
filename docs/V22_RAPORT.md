# V22 — raport jakości wizualnej (gałąź `upgrade/v22-master-visual-quality`)

Zasada: poprawiono to, co istnieje; układ, wymiary, liczba stanowisk i pomieszczeń bez zmian. Oznaczenia: **zweryfikowane** (test/zrzut), **niezweryfikowane**, **niewdrożone**.

## Zachowanie układu (zweryfikowane)
`node tools/audit.mjs`: 210 instancji, 50 typów, 20 pomieszczeń/stref, 0 błędów, 0 ostrzeżeń (V21: 2 ostrzeżenia). Hala 20 × 38,67 m, okap 6,8, kalenica 9, antresola 3,3 bez zmian. Żaden obiekt nie został usunięty ani przesunięty.
**Dziennik przesunięć:** brak przesunięć mebli. Jedyna zmiana danych: granice pokoju `poczekalnia` (z1 −8,67 → −7,2), bo środki `poczekalnia_sofa_2` i `poczekalnia_roslina_2` leżały poza prostokątem pokoju.

## Błędy znalezione i naprawione
- Środki 2 obiektów poza pokojem (poczekalnia) – poprawione granice pokoju.
- Plan: warunki `!f.x || !f.z` odrzucały poprawne współrzędne 0 – zamiana na walidację liczbową.
- Plan: nieaktualna nazwa strefy rozrywki (billiard/projektor) – poprawiona.
- Brak komunikatu przy błędzie ładowania – dodany (potwierdzony na realnym błędzie w trakcie testów).
- Obrysy kuchni widoczne w zwykłym trybie – ukryte (klawisz T lub `#tech`).
- WC jako walec, umywalka jako walec, „fotel” = sofa, rośliny jako bryły, prostokątne liście lian – przebudowane.
- Render działał także w ukrytej karcie – pauza.
- Plan: kropki zamiast obrysów, brak adnotacji o orientacyjnych powierzchniach, strzałka „N” bez zdefiniowanej północy – obrysy, adnotacja, strzałka usunięta.

## Co zmieniono
- **Materiały:** osobne mapy bump i chropowatości (beton, podłoga, drewno, dąb – nie używają już tekstury koloru), podłoga: chropowatość z mapy ~0,28–0,46 zamiast stałych 0,14 (dobrane na zrzutach), stal chropowatość 0,46, nowe: stal ocynkowana, uszczelki EPDM w oszkleniu.
- **Instalacje:** kanały wentylacyjne z 13 segmentów, kołnierzy, zawiesi i opasek; liany z łodyg (krzywe) i liści (instancje z geometrii Béziera, różne zielenie).
- **Modele (11 typów, 61 instancji):** wc, basin, plant (3 gatunki), planter (żywopłot z liści), armchair (osobny model), sofa (pikowanie + guziki), bull, workstation (klawisze, mysz, kable), tv (rama, korpus, dioda), mattress (poduszka, koc), pouf, lockers. Lista instancji: `docs/V22_audyt_instancji.md`.
- **Światło:** temperatury barwowe wg pomieszczeń (tablica `KELVIN` w app.js). Strojenie „po zrzutach”: sprawdzone tylko częściowo (łazienka, strefa rozmów, open space); reszta pomieszczeń – niezweryfikowane.
- **Plan:** obrysy mebli (pozycja, wymiary, obrót, front, podpowiedź z id/typem/pokojem), adnotacja o powierzchniach orientacyjnych, bez strzałki północy.
- **Rejestr obiektów:** `window.biuro.ITEMS` (id, typ, pokój, firma, piętro, bryła, dane) i `pickItem(ray)` – tożsamość po scaleniu siatek (przygotowanie pod przyszłe funkcje; bez implementacji finansów/CRM).

## Testy
| Test | Wynik |
|---|---|
| audyt danych | 0 błędów / 0 ostrzeżeń (zweryfikowane) |
| schody w górę i w dół | OK (feet 0 ↔ 3,3) |
| balustrada krawędzi antresoli | zatrzymuje (z ≈ 17,39) |
| ściany prawa/lewa/front | OK |
| losowe marsze, 28 000 kroków | 0 wejść w kolizję lub poza halę |
| błędy JS w trakcie 36 zrzutów | brak (tylko 404 favicony) |
| 36 zrzutów przed/po | komplet: `/mnt/project-files/biuro-3d-v22-zrzuty/{before_v21,after_v22}` |

## Wydajność (SwiftShader, bez GPU – tylko porównanie wersji, nie wartości dla karty graficznej)
| | V21 | V22 |
|---|---|---|
| czas ładowania | 15,8 s | 16,4 s |
| draw calls / klatkę (suma przejść) | 1316 | 1373 |
| trójkąty / klatkę | 1,21 mln | 1,48 mln (+22%) |
| geometrie / tekstury | 599 / 232 | 621 / 238 |
FPS na realnym GPU: **niezweryfikowane** (brak GPU w środowisku testowym; pomiar 0,6 fps w SwiftShader nie jest miarodajny). V22 jest cięższa o ok. 22% trójkątów (liście roślin/lian, kanały, guziki); adaptacyjna jakość z V21 zachowana.

## Ograniczenia / niewdrożone
- Audyt wizualny każdej z 210 instancji z osobna: **niezweryfikowane** (dane sprawdzone automatycznie; wizualnie wybrane typy).
- Modele bez zmian w V22 (**niewdrożone**): hammock, pingpong, bar, kitchen, fridge, espresso, reception, rig_model, helmet, lifebuoy, ticker_machine, server_rack, desk_exec, shelf/cabinet (poza szafkami), rug, lampy, tablice – wymagają kolejnego etapu.
- Architektura (klamki/zawiasy szyb, śruby kratownic, spód antresoli, szczeble schodów): **niewdrożone**, poza uszczelkami szyb.
- LOD, culling, dalsze instancjonowanie: **niewdrożone**; mnożenie liści zwiększyło liczbę trójkątów.
- Pełne strojenie świateł/AO/bloom per pomieszczenie: częściowe.
- Plan: drzwi, schody i balustrady na planie – niewdrożone.
