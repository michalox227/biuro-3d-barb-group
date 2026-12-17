# BARB GROUP — raport V24 (domknięcie etapu wizualnego V22–V23)

Gałąź `upgrade/v24-final-quality-polish` z main po V23. Układ, wymiary, 210 instancji, 20 pomieszczeń i identyfikatory bez zmian. Szczegóły instancji: `docs/V24_audyt_instancji.md`.

## Wykonane
1. **Pozostałe 16 typów (49 instancji)** – videowall, ticker, sign, coffee_table, shelf, table, towel_disp, kitchen, cabinet, printer, whiteboard, binders, camera_bar, speakerphone, barstool, console. Tylko drobne bryły (mosiężne listwy i ramy, cokoły, gzymsy, uchwyty, panel i taca drukarki, półka z markerami, podpórki, soczewka i dioda kamery, pierścień i przyciski głośnika, lamówka hokera, szczelina i żebra konsoli). Po zmianie wszystkie 50 typów w rejestrze ma wpis ≥ V22.
2. **Elewacja, blacha trapezowa, świetliki** – obróbka blacharska na styku betonu i blachy, rynna okapowa, listwy łączące arkusze blachy co 1,2 m (pomijane w oknach), narożniki, kalenica, rynna na połaci, kołnierze świetlików i listwy przy ich krawędziach. Sprawdzone na zrzutach z zewnątrz.
3. **Ponowna kontrola 30 instancji (12 + 18)** – nowe kadry 3/4 z góry, pokoje i sufity ukryte, trzy ekspozycje; skrypt `tools/instance_shots_v24.mjs`. Wynik: 28 czytelnych, `kuchnia_ekspres` częściowo (widać ekspres z kubkami, bez wyraźnego szczegółu), **`kuchnia_mikrofala` niezweryfikowane** (kamera trafia w korpus zabudowy). Dodatkowo po jednej instancji z każdego z 16 typów V24.
4. **Statystyki** – liczba „niereprezentatywnych” w V23 to 12 (a nie 13 ani 20, jak sugerowały wcześniejsze podsumowania): moje zliczanie w V23 złapało też wiersz nagłówka tabeli. Statystyki generuje teraz jedno narzędzie (`tools/report_instances.mjs`) z audytu, `model_status.js` i plików widoku.
5. **model_status.js** – audyt (`tools/audit.mjs`) wymaga teraz wpisu dla każdego używanego typu i sprawdza, że status V23/V24 ma ślad w `js/models.js` (nadpisanie typu albo wspólna funkcja podana w polu `via`). Wykrył 3 niezgodności formalne (helmet, chair, desk_exec: zmiany w funkcjach wspólnych `hardHat`, `diningChair`, `desk`) – dopisałem `via`. Informacyjnie: `pouf` nie ma instancji, a `chair_office` jest budowany wewnątrz stanowiska.
6. **setItemPose** – nadal tylko aktualizuje dane i obrys wyboru, **nie przesuwa scalonego modelu** (`stale = true`); nie jest podpięty do interfejsu i nie jest edytorem. Dodano komentarz i jednorazowe ostrzeżenie w konsoli. Pełna poprawka (wyłączenie obiektu ze scalania) odłożona na etap funkcjonalny.
7–8. **Wydajność** (SwiftShader, bez GPU; liczby względne; wywołania rysowania / trójkąty na klatkę):

| widok | V21 | V22 | V23 | V24 |
|---|---|---|---|---|
| wejście | 1316 / 1,21 M | 1373 / 1,48 M | 1620 / 0,97 M | 1631 / 0,98 M |
| aleja do tyłu | 1132 / 1,18 M | 1187 / 1,44 M | 1426 / 0,91 M | 1437 / 0,92 M |
| aleja do wejścia | 497 / 0,71 M | 522 / 0,86 M | 584 / 0,53 M | 590 / 0,54 M |
| boki | 156 / 0,59 M | 180 / 0,73 M | 187 / 0,46 M | 187 / 0,46 M |
| z góry | 1642 / 1,17 M | 1716 / 1,48 M | 1987 / 0,97 M | 1999 / 0,98 M |

V24 względem V23: +0,7% wywołań rysowania, +1,2% trójkątów, tekstury bez zmian (244), geometrie 713 → 717. Uwaga, której zabrakło w raporcie V23: V23 obniżyło trójkąty (−34% vs V22), ale **podniosło wywołania rysowania o ok. 18%** (1373 → 1620 w widoku wejścia), bo detale V23 mają osobne materiały. To nie zostało tu zmienione. **Pomiary na sprzętowym GPU: brak** (środowisko ich nie ma), FPS nie jest podany.
9. **CHANGELOG, README, rejestr instancji** zaktualizowane.
10. **Testy V24**: `audit.mjs` 0 błędów / 0 ostrzeżeń (210 instancji, 50 typów, 20 pomieszczeń), `picktest.mjs` 5/5, `walktest.mjs` (schody, balustrada, ściany, fuzz 28 000 kroków) bez kolizji i błędów JS.

## Niewdrożone / niezweryfikowane
- FPS i czas klatki na sprzętowym GPU: niezweryfikowane.
- `kuchnia_mikrofala`: niezweryfikowane wizualnie; `kuchnia_ekspres`: tylko częściowo.
- Poprawny `setItemPose` (przesuwanie scalonego modelu): niewdrożone, etap funkcjonalny.
- Zmniejszenie liczby wywołań rysowania z V23 (scalanie materiałów detali): niewdrożone, wymaga osobnej pracy.
- Z 49 instancji typów V24 obejrzano po jednej na typ (16), pozostałe dzielą ten sam kod modelu.
