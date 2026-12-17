# BARB GROUP — raport V23

Gałąź `upgrade/v23-visual-quality-completion`. Układ, wymiary, pomieszczenia, stanowiska i identyfikatory bez zmian (audyt: 210 instancji, 50 typów, 20 pomieszczeń, 0 błędów, 0 ostrzeżeń). Szczegóły instancji: `docs/V23_audyt_instancji.md`.

## Wykonane (wg priorytetów z polecenia)

1. **Pozostałe typy wyposażenia** – 23 typy z instancjami dostały ulepszenia w V23 (47 instancji; plus `chair_office` budowany wewnątrz stanowiska): szafa serwerowa 19″ (kieszenie dysków, PDU, kable, drzwi z siatką), makieta platformy (kratownica, żuraw), dywany (obszycie, frędzle), lampy, kinkiety, kosz, dozownik, lodówka, mikrofala, ekspres, dystrybutor, recepcja (podnóżek), bar, ping-pong, hamaki, koło ratunkowe, ticker, tablice i ściana LED (ramy, wsporniki), kask, krzesła, biurko prezesa. Biurka stanowisk: kanał kablowy, przelotki, stopki.
2. **Architektura** – blachy węzłowe i śruby kratownic, stopnie z krawędzią natarcia, kątowniki i śruby schodów, stopy i nakładki słupków balustrad, zawiasy (3 na skrzydło), samozamykacze, progi.
3. **Oświetlenie pokoi** – światło w każdym boksie (V22 pominęło boks 1 i 4), barwa wg pomieszczenia (`kelvinAt`), podniesione natężenie: łazienka, relaks, gabinet, sala konferencyjna i pozostałe pokoje. Strefa snu pozostaje celowo ciemna.
4. **Kontrola 210 instancji** – 210 zrzutów zbliżeń (4 kąty + z góry), 192 z widocznym obiektem, 18 bez niezasłoniętego widoku. Obejrzane arkusze s00–s10. Nowe modele wyglądają poprawnie; nie znalazłem wyraźnych defektów geometrii, ale 20 kadrów jest niereprezentatywnych (małe obiekty ścienne, kabiny WC od środka, prześwietlenia) – oznaczone w audycie. To nie jest potwierdzenie jakości tych instancji.
5. **Trójkąty** – cache zaokrąglonych brył (`RB_GEO`): stanowisko 263k → 120k trójkątów (profil bez scalania). Pomiar w sumie klatki: patrz „Pomiary”.
6. **LOD** – wypróbowany (podział mebli na komórki przestrzenne) i **odrzucony po pomiarze**: liczba wywołań rysowania wzrosła 1373 → 2247 bez zysku w trójkątach w głównych widokach. Brak LOD jest świadomą decyzją.
7. **Rzut architektoniczny** – drzwi (skrzydło + łuk), schody ze strzałką „W GÓRĘ”, balustrady antresoli, dopasowanie do wysokości ekranu (sprawdzone zrzutem obu pięter).
8. **Poczekalnia vs marketing/IT** – dział wspólny z0 −8.67 → −7.2 (bez zmiany hali); audyt sprawdza teraz nakładanie prostokątów pomieszczeń.
9. **Raport vs rejestr** – `js/model_status.js` jest jedynym źródłem; raport V22 podawał „11 typów / 61 instancji”; rejestr ma 12 typów V22 (z pominiętym wcześniej `planter`), z czego `pouf` ma 0 instancji, a liczone z `FURNITURE` V22 obejmuje 114 instancji (11 typów z instancjami). V23: 47 instancji, bez zmian: 49.
10. **pickItem** – wybór uwzględnia zasłanianie przez nieprzezroczyste ściany/stropy (szkło nie zasłania); `setItemPose` aktualizuje dane i obrys. Test `tools/picktest.mjs`: 5/5 OK. Ograniczenie: scalony mesh po `setItemPose` nie przesuwa się (oznaczone `stale`).

## Testy (V23, SwiftShader)
- `audit.mjs`: 0 błędów, 0 ostrzeżeń. `picktest.mjs`: 5/5. `walktest.mjs`: schody, balustrada, ściany, fuzz 28 000 kroków – bez wejść w kolizję, brak błędów JS.

## Niewdrożone / niezweryfikowane
- **FPS na prawdziwym GPU: niezweryfikowane** (środowisko testowe bez GPU).
- LOD: odrzucony (patrz wyżej).
- Reliefy elewacji/blachy trapezowej i profile świetlika: niewdrożone.
- Pełne potwierdzenie wizualne instancji z niereprezentatywnym kadrem: niewdrożone (lista w audycie).
- Pozostałe 49 instancji (16 typów) nie ma ulepszonych modeli.
