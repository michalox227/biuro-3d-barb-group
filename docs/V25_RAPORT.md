# V25 – interaktywny świat i moduł zadłużenia

Gałąź `feature/v25-interactive-world` (z V24). Architektura, pokoje, wyposażenie i estetyka bez zmian; dodano tylko to, co niżej.

## Co dodano
- **Sterowanie FPS**: Pointer Lock (klik w widok), WASD, mysz, Shift = bieg, LPM lub F = interakcja, Esc zwalnia kursor/zamyka panel. Prędkości zmierzone testem: **4,0 m/s** chód, **6,5 m/s** bieg (było 2). Ruch dzielony na podkroki ≤ 8 cm, więc kolizje działają przy dużym kroku czasu. Panel „Ustawienia”: prędkość chodu/biegu, czułość myszy, zasięg interakcji (zapis w przeglądarce). Tryby kamery, plan i dotychczasowe funkcje działają jak wcześniej.
- **Celownik**: biała kropka 4 px. Promień ze środka kamery, rejestr `ITEMS` i `pickItem` (z zasłanianiem przez ściany), zasięg domyślnie 3 m. Po nakierowaniu: delikatne podświetlenie, nazwa modułu, „Kliknij, aby otworzyć”. Otwarty panel zatrzymuje postać i zwalnia kursor; zamknięcie wraca do spaceru.
- **Rejestr modułów** (`js/modules.js`): id, nazwa, opis, kategoria, powiązane obiekty 3D, pomieszczenie, ikona, funkcja otwierania, dane, data aktualizacji. Jeden moduł może mieć wiele powiązań, zawsze jeden panel (`module:<id>`).
- **Gabinet prezesa**: tablica korkowa 1,6 × 1,0 m w ramie z ciemnego orzecha na ścianie działowej (x = −4,1), notatki generowane z rejestru modułów (tylko istniejące moduły, bez fikcyjnych), pierwsza „MOJE ZADŁUŻENIE”. Otwarty laptop na biurku (obudowa, klawiatura, touchpad, zawias, ekran z podglądem finansowym z zamaskowanymi wartościami), monitory zostały.
- **Moduł „Moje zobowiązania finansowe”** (`js/debt_core.js`, `debt_store.js`, `debt_panel.js`): podsumowanie (8 wskaźników), rejestr z paskami postępu, dodawanie/edycja, spłaty, korekty salda, historia, filtry/sortowanie, oznaczanie jako spłacone, archiwizacja, wykres zadłużenia w czasie, podział na kategorie, harmonogram, waluty z własnymi kursami, eksport/import JSON (scal lub zastąp). Saldo nie jest przechowywane, tylko liczone z księgi (kwota początkowa + korekty − spłaty), a wpis ma unikalne id, więc ta sama spłata nie odejmie się dwa razy (także przy ponownym imporcie).

## Prywatność
Rejestr startuje **pusty**. Dane zapisują się tylko w IndexedDB przeglądarki (zapas: localStorage). W kodzie, w repozytorium ani w artefakcie nie ma żadnych danych o zadłużeniu; testy używają wyłącznie danych syntetycznych („TEST …”). `.gitignore` odrzuca pliki kopii zapasowych JSON. Uwaga: dane żyją w profilu przeglądarki, więc czyszczenie danych witryny je usunie – rób eksport JSON.

## Testy (wyniki)
- `node tools/debt_test.mjs` – ~40 testów logiki: wszystkie przechodzą.
- `tools/v25_debt_e2e.mjs` – dodanie zobowiązania, spłata 300 z 1000 → saldo 700, 30 %, zapis po odświeżeniu (IndexedDB), historia, eksport, import do czystego profilu, ponowny import bez dublowania: **ALL OK**.
- `tools/v25_interact_e2e.mjs` – celowanie w laptop i w notatkę daje ten sam moduł `debt`, jeden panel `module:debt`, Esc zamyka i zwalnia sterowanie: OK.
- `tools/walktest.mjs` – schody, balustrada, ściany oraz nowy fuzz „bieg + dt 0,05” (12 000 kroków): 0 wejść w kolizję. Wyjście przez drzwi frontowe jest dozwolone (poza budynkiem nie ma ścian ani limitu).
- `tools/audit.mjs`: 0 błędów, 0 ostrzeżeń (212 instancji). `tools/picktest.mjs`: 5/5.

## Czego NIE sprawdzono / ograniczenia
- Testy w headless Chrome bez GPU (SwiftShader), bardzo wolne; **FPS na prawdziwej karcie nadal niezmierzone**, podobnie jak realny Pointer Lock z myszą (w headless sprawdzono logikę interakcji, nie blokadę kursora fizyczną myszą).
- Notatki: do 12 miejsc na tablicy (4 × 3); kolejne moduły trzeba by rozłożyć na drugą tablicę.
- Waluty inne niż bazowa są wyłączone z sum, dopóki nie ustawisz kursu (panel to wyraźnie pokazuje).
- Poza budynkiem gracz może chodzić bez ograniczeń (jak w V24, tylko szybciej).
- Nierozwiązane z V24: pomiar FPS na GPU, weryfikacja wizualna `kuchnia_mikrofala`, `setItemPose` nie jest edytorem, wzrost draw calls z V23.
