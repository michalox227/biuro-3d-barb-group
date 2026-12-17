# Model 3D biura BARB GROUP (TRADER'S ZONE + GO ON [OFF] SHORE)

Interaktywny model 3D biura w hali na Malcie. Czysty HTML + JavaScript (Three.js 0.187), bez kompilacji.

## Jak uruchomić
- **Mac:** kliknij dwukrotnie `start.command` (przy pierwszym razie: prawy przycisk → Otwórz). Przeglądarka otworzy się sama.
- **Windows:** kliknij dwukrotnie `start.bat`.
- **Ręcznie:** w tym folderze `python3 -m http.server 8000`, potem http://localhost:8000
- Podgląd online (zawsze aktualna wersja): https://claude.ai/artifact/D1fYEBzEPugPvShHpefGHe

Potrzebny jest internet (Three.js ładuje się z cdn.jsdelivr.net). Plik `index.html` otwarty bezpośrednio (file://) nie zadziała.

## Jak rozbudowywać
- Nowy mebel lub przestawienie: dopisz/zmień jedną linię `add({...})` w `js/furniture.js`.
- Nowe pomieszczenie lub wymiary: `js/layout.js`.
- Nowy typ mebla (kształt): nowy builder w `js/models.js` (sekcja BUILDERS).
- Obrót `rot`: 0 = front w stronę wejścia, 90 = w prawo (+x), -90 = w lewo (−x), 180 = w głąb hali.
- Historia zmian: `CHANGELOG.md`.

## Testy i narzędzia (`tools/`)
- `node tools/audit.mjs [--json plik]` – audyt danych: unikalne ID, pomieszczenia, liczby x/z, obrysy w pomieszczeniach, nakładanie brył (kod wyjścia 1 przy błędzie).
- `tools/report_instances.mjs` – generuje docs/V24_audyt_instancji.md (po `node tools/audit.mjs --json /tmp/audit.json`); `tools/instance_shots.mjs`, `tools/picktest.mjs`, `tools/room_lum.mjs` – zrzuty instancji, test pickItem, luminancja pokoi.
- `tools/instance_shots_v24.mjs` – kadry 3/4 z góry dla wskazanych instancji w trzech ekspozycjach (lista id z pliku).
- `node tools/walktest.mjs <port>` – test kolizji: schody w obie strony, balustrada, ściany, losowe marsze, bieg przy dużym kroku czasu.
- `node tools/debt_test.mjs` – testy logiki zadłużenia (dane syntetyczne); `tools/v25_debt_e2e.mjs <port>`, `tools/v25_interact_e2e.mjs <port>` – E2E panelu i interakcji (Playwright).
- `node tools/shots.mjs <etykieta> x <port>` – 36 zrzutów ze stałych kamer; `tools/perf.mjs <port>` – pomiar klatek/draw calls/trójkątów.
  Testy z przeglądarką wymagają `playwright`, google-chrome i serwera statycznego (patrz `tools/localsite.sh`).
- Klawisz **T** (lub `#tech` w adresie) pokazuje obrysy techniczne kuchni; w trybie zwykłym są ukryte.

## Struktura

Pliki:
- `index.html` – strona, panel sterowania, importmap Three.js z cdn.jsdelivr.net
- `js/layout.js` – wymiary hali, antresoli, schodów, pomieszczeń (stałe id), kapsuł, kadr startowy
- `js/furniture.js` – WYPOSAŻENIE: jedna tablica `FURNITURE` (x, z, y, rot, w, d, h, room, type, url)
- `js/models.js` – biblioteka proceduralnych mebli (typy używane w furniture.js)
- `js/app.js` – budowa sceny, materiały, światło, spacer z kolizjami, widoki
- `models/` – (do utworzenia) pliki .glb/.gltf wskazywane w `furniture.js`

Układ współrzędnych (metry): 0 = posadzka w środku głównego wejścia;
x w prawo (patrząc w głąb hali), z w głąb hali (wejście z = −12.67, krawędź antresoli 17, tył 26), y w górę (antresola 3.3).

Uruchomienie lokalne: w tym folderze `python3 -m http.server 8000`, potem http://localhost:8000
(moduły ES nie działają z file://).
