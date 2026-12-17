# V22 — audyt instancji (210)

Plik generowany z `node tools/audit.mjs --json`. Kolumna „dane” = sprawdzone automatycznie (ID unikalne, pomieszczenie istnieje, x/z liczbowe, obrys w pomieszczeniu/hali, brak nakładania brył stałych). „model” = czy typ dostał ulepszony model w V22. **Wizualna kontrola każdej instancji z osobna: niezweryfikowane** (sprawdzone na zrzutach tylko wybrane typy i pomieszczenia).

| id | typ | pomieszczenie | piętro | firma | w×d [m] | x, z | rot | dane | model V22 |
|---|---|---|---|---|---|---|---|---|---|
| tz_trader_11 | workstation | open_space | 0 | TZ | 1.80×0.90 | 3.00, -5.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_12 | workstation | open_space | 0 | TZ | 1.80×0.90 | 5.00, -5.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_13 | workstation | open_space | 0 | TZ | 1.80×0.90 | 7.00, -5.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_21 | workstation | open_space | 0 | TZ | 1.80×0.90 | 3.00, -2.70 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_22 | workstation | open_space | 0 | TZ | 1.80×0.90 | 5.00, -2.70 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_23 | workstation | open_space | 0 | TZ | 1.80×0.90 | 7.00, -2.70 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_31 | workstation | open_space | 0 | TZ | 1.80×0.90 | 3.00, 0.20 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_32 | workstation | open_space | 0 | TZ | 1.80×0.90 | 5.00, 0.20 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_33 | workstation | open_space | 0 | TZ | 1.80×0.90 | 7.00, 0.20 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_41 | workstation | open_space | 0 | TZ | 1.80×0.90 | 3.00, 3.10 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_42 | workstation | open_space | 0 | TZ | 1.80×0.90 | 5.00, 3.10 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_43 | workstation | open_space | 0 | TZ | 1.80×0.90 | 7.00, 3.10 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_51 | workstation | open_space | 0 | TZ | 1.80×0.90 | 3.00, 6.00 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_52 | workstation | open_space | 0 | TZ | 1.80×0.90 | 5.00, 6.00 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_53 | workstation | open_space | 0 | TZ | 1.80×0.90 | 7.00, 6.00 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_61 | workstation | open_space | 0 | TZ | 1.80×0.90 | 3.00, 8.90 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_62 | workstation | open_space | 0 | TZ | 1.80×0.90 | 5.00, 8.90 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_trader_63 | workstation | open_space | 0 | TZ | 1.80×0.90 | 7.00, 8.90 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| tz_dywan | rug | open_space | 0 | TZ | 6.60×16.60 | 5.00, 1.60 | 0 | OK | bez zmian (V21) |
| tz_sciana_ekranow | videowall | open_space | 0 | TZ | 4.40×0.70 | 5.00, 11.90 | 0 | OK | bez zmian (V21) |
| tz_ekran_led | led_wall | open_space | 0 | TZ | 4.60×0.10 | 9.76, 8.70 | -90 | OK | bez zmian (V21) |
| tz_tablica_wynikow | board | open_space | 0 | TZ | 4.60×0.10 | 9.76, 8.70 | -90 | OK | bez zmian (V21) |
| tz_pasek_notowan | ticker | open_space | 0 | TZ | 8.30×0.06 | 4.65, 16.92 | 0 | OK | bez zmian (V21) |
| tz_byk | bull | open_space | 0 | TZ | 1.30×0.55 | 5.60, -7.60 | -30 | OK | ulepszony: nowa anatomia (kufa, uszy, kopyta, ogon) |
| tz_ticker_vintage | ticker_machine | open_space | 0 | TZ | 0.50×0.50 | 8.40, -7.90 | 0 | OK | bez zmian (V21) |
| tz_roslina_1 | plant | open_space | 0 | TZ | — | 9.45, -8.15 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| tz_roslina_2 | plant | open_space | 0 | TZ | — | 7.80, 11.90 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| tz_roslina_3 | plant | open_space | 0 | TZ | — | 2.40, 11.90 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| gos_stanowisko_11a | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, -5.70 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_11b | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, -4.90 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_12a | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, -5.70 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_12b | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, -4.90 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_21a | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, -2.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_21b | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, -1.80 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_22a | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, -2.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_22b | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, -1.80 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_31a | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, 5.40 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_31b | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, 6.20 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_32a | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, 5.40 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_32b | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, 6.20 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_41a | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, 8.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_41b | workstation | open_space | 0 | GOS | 1.20×0.80 | -2.80, 9.40 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_42a | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, 8.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_stanowisko_42b | workstation | open_space | 0 | GOS | 1.20×0.80 | -1.60, 9.40 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| gos_szyld | sign | open_space | 0 | GOS | — | -4.72, 9.10 | 90 | OK | bez zmian (V21) |
| gos_kask_duzy | helmet | open_space | 0 | GOS | 0.80×0.60 | -2.00, -7.85 | 20 | OK | bez zmian (V21) |
| gos_platforma_model | rig_model | open_space | 0 | GOS | 0.60×0.60 | -3.90, -7.95 | 30 | OK | bez zmian (V21) |
| gos_kolo_ratunkowe | lifebuoy | open_space | 0 | GOS | 0.75×0.12 | -4.74, 10.25 | -90 | OK | bez zmian (V21) |
| gos_mapa_projektow | board | open_space | 0 | GOS | 3.40×0.08 | -4.74, 14.40 | 90 | OK | bez zmian (V21) |
| podzial_gos_1 | planter | open_space | 0 | GOS | 0.30×2.40 | -0.85, -5.30 | 0 | OK | bez zmian (V21) |
| podzial_gos_2 | planter | open_space | 0 | GOS | 0.30×2.40 | -0.85, -2.20 | 0 | OK | bez zmian (V21) |
| podzial_gos_3 | planter | open_space | 0 | GOS | 0.30×2.40 | -0.85, 5.80 | 0 | OK | bez zmian (V21) |
| podzial_gos_4 | planter | open_space | 0 | GOS | 0.30×2.40 | -0.85, 9.00 | 0 | OK | bez zmian (V21) |
| podzial_tz_1 | planter | open_space | 0 | TZ | 0.30×1.60 | 1.25, -5.60 | 0 | OK | bez zmian (V21) |
| podzial_tz_2 | planter | open_space | 0 | TZ | 0.30×1.60 | 1.25, -2.70 | 0 | OK | bez zmian (V21) |
| podzial_tz_3 | planter | open_space | 0 | TZ | 0.30×1.60 | 1.25, 0.20 | 0 | OK | bez zmian (V21) |
| podzial_tz_4 | planter | open_space | 0 | TZ | 0.30×1.60 | 1.25, 3.10 | 0 | OK | bez zmian (V21) |
| podzial_tz_5 | planter | open_space | 0 | TZ | 0.30×1.60 | 1.25, 6.00 | 0 | OK | bez zmian (V21) |
| podzial_tz_6 | planter | open_space | 0 | TZ | 0.30×1.60 | 1.25, 8.90 | 0 | OK | bez zmian (V21) |
| rozmowy_sofa_1 | sofa | open_space | 0 | wspólne | 2.00×0.95 | -2.25, 0.35 | 180 | OK | ulepszony: pikowanie + guziki |
| rozmowy_sofa_2 | sofa | open_space | 0 | wspólne | 2.00×0.95 | -2.25, 3.45 | 0 | OK | ulepszony: pikowanie + guziki |
| rozmowy_stolik | coffee_table | open_space | 0 | wspólne | 1.20×0.60 | -2.25, 1.90 | 0 | OK | bez zmian (V21) |
| rozmowy_dywan | rug | open_space | 0 | wspólne | 2.80×3.60 | -2.25, 1.90 | 0 | OK | bez zmian (V21) |
| rozmowy_lampa | pendant | open_space | 0 | wspólne | — | -2.25, 1.90 | 0 | OK | bez zmian (V21) |
| rozmowy_roslina | plant | open_space | 0 | wspólne | — | -0.95, 0.40 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| wsp_marketing_1 | workstation | dzialy_wspolne | 0 | wspólne | 1.60×0.80 | -8.40, -4.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| wsp_it_1 | workstation | dzialy_wspolne | 0 | wspólne | 1.60×0.80 | -8.40, -3.80 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| wsp_marketing_2 | workstation | dzialy_wspolne | 0 | wspólne | 1.60×0.80 | -6.80, -4.60 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| wsp_it_2 | workstation | dzialy_wspolne | 0 | wspólne | 1.60×0.80 | -6.80, -3.80 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| wsp_szyld | sign | dzialy_wspolne | 0 | wspólne | — | -9.84, -1.75 | 90 | OK | bez zmian (V21) |
| wsp_regal | shelf | dzialy_wspolne | 0 | wspólne | 2.40×0.35 | -7.60, -0.35 | 0 | OK | bez zmian (V21) |
| wsp_dywan | rug | dzialy_wspolne | 0 | wspólne | 4.20×3.60 | -7.60, -4.20 | 0 | OK | bez zmian (V21) |
| cowork_stol | table | open_space | 0 | wspólne | 2.60×1.00 | -1.90, 14.30 | 0 | OK | bez zmian (V21) |
| cowork_lampa | pendant | open_space | 0 | wspólne | — | -1.90, 14.30 | 0 | OK | bez zmian (V21) |
| cowork_stolik_1 | table | open_space | 0 | wspólne | — | 2.80, 14.40 | 0 | OK | bez zmian (V21) |
| cowork_stolik_2 | table | open_space | 0 | wspólne | — | 5.00, 14.40 | 0 | OK | bez zmian (V21) |
| cowork_roslina | plant | open_space | 0 | wspólne | — | -3.70, 15.90 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| relaks_sofa | sofa | relaks | 0 | — | 2.40×0.95 | -9.50, 3.00 | 90 | OK | ulepszony: pikowanie + guziki |
| relaks_fotel_1 | armchair | relaks | 0 | — | 1.00×0.90 | -6.60, 1.60 | -90 | OK | ulepszony: osobny model fotela (nie sofa) |
| relaks_fotel_2 | armchair | relaks | 0 | — | 1.00×0.90 | -6.60, 4.95 | -90 | OK | ulepszony: osobny model fotela (nie sofa) |
| relaks_stolik | coffee_table | relaks | 0 | — | 1.20×0.60 | -8.10, 3.00 | 90 | OK | bez zmian (V21) |
| relaks_dywan | rug | relaks | 0 | — | 3.20×2.60 | -8.00, 3.00 | 90 | OK | bez zmian (V21) |
| relaks_regal | shelf | relaks | 0 | — | 1.80×0.32 | -7.90, 5.70 | 0 | OK | bez zmian (V21) |
| relaks_lampa | floor_lamp | relaks | 0 | — | — | -9.55, 1.20 | 0 | OK | bez zmian (V21) |
| relaks_roslina | plant | relaks | 0 | — | — | -9.45, 5.30 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| wc_01 | wc | lazienka | 0 | — | 0.40×0.60 | -9.65, 6.74 | 90 | OK | ulepszony: WC podwieszane (miska lathe, deska, klapa, spłuczka) |
| wc_02 | wc | lazienka | 0 | — | 0.40×0.60 | -9.65, 7.82 | 90 | OK | ulepszony: WC podwieszane (miska lathe, deska, klapa, spłuczka) |
| wc_03 | wc | lazienka | 0 | — | 0.40×0.60 | -9.65, 8.90 | 90 | OK | ulepszony: WC podwieszane (miska lathe, deska, klapa, spłuczka) |
| wc_04 | wc | lazienka | 0 | — | 0.40×0.60 | -9.65, 9.98 | 90 | OK | ulepszony: WC podwieszane (miska lathe, deska, klapa, spłuczka) |
| umywalka_1 | basin | lazienka | 0 | — | 0.45×0.45 | -7.30, 10.45 | 0 | OK | ulepszony: misa nablatowa + bateria |
| umywalka_2 | basin | lazienka | 0 | — | 0.45×0.45 | -6.10, 10.45 | 0 | OK | ulepszony: misa nablatowa + bateria |
| laz_mydlo_1 | soap | lazienka | 0 | — | 0.08×0.06 | -7.30, 10.66 | 0 | OK | bez zmian (V21) |
| laz_mydlo_2 | soap | lazienka | 0 | — | 0.08×0.06 | -6.10, 10.66 | 0 | OK | bez zmian (V21) |
| laz_kinkiet_1 | sconce | lazienka | 0 | — | 0.10×0.10 | -7.70, 10.72 | 0 | OK | bez zmian (V21) |
| laz_kinkiet_2 | sconce | lazienka | 0 | — | 0.10×0.10 | -6.70, 10.72 | 0 | OK | bez zmian (V21) |
| laz_kinkiet_3 | sconce | lazienka | 0 | — | 0.10×0.10 | -5.70, 10.72 | 0 | OK | bez zmian (V21) |
| laz_reczniki | towel_disp | lazienka | 0 | — | 0.30×0.12 | -5.05, 10.72 | 0 | OK | bez zmian (V21) |
| laz_kosz | bin | lazienka | 0 | — | 0.30×0.30 | -5.05, 10.45 | 0 | OK | bez zmian (V21) |
| materac_01 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -8.97, 12.99 | 180 | OK | ulepszony: poduszka, koc |
| materac_02 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -8.97, 14.09 | 180 | OK | ulepszony: poduszka, koc |
| materac_03 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -8.97, 15.19 | 180 | OK | ulepszony: poduszka, koc |
| materac_04 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -8.97, 16.29 | 180 | OK | ulepszony: poduszka, koc |
| materac_05 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -5.83, 12.99 | 0 | OK | ulepszony: poduszka, koc |
| materac_06 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -5.83, 14.09 | 0 | OK | ulepszony: poduszka, koc |
| materac_07 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -5.83, 15.19 | 0 | OK | ulepszony: poduszka, koc |
| materac_08 | mattress | strefa_snu | 0 | — | 1.90×0.92 | -5.83, 16.29 | 0 | OK | ulepszony: poduszka, koc |
| snu_szafki | lockers | strefa_snu | 0 | — | 1.20×0.45 | -9.75, 11.55 | 90 | OK | ulepszony: wentylacja, tabliczki |
| boks_1os_01_biurko | workstation | boks_1os_01 | 0 | — | 1.25×0.62 | -4.05, 19.65 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| boks_1os_02_biurko | workstation | boks_1os_02 | 0 | — | 1.25×0.62 | -2.55, 19.65 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| boks_1os_03_biurko | workstation | boks_1os_03 | 0 | — | 1.25×0.62 | -1.05, 19.65 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| boks_1os_04_biurko | workstation | boks_1os_04 | 0 | — | 1.25×0.62 | 0.45, 19.65 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| boks_4os_01_stol | table | boks_4os_01 | 0 | — | 1.60×0.90 | 2.70, 18.85 | 0 | OK | bez zmian (V21) |
| boks_4os_01_tv | tv | boks_4os_01 | 0 | — | 1.25×0.06 | 2.70, 20.05 | 0 | OK | ulepszony: ramka, korpus, dioda |
| boks_4os_02_stol | table | boks_4os_02 | 0 | — | 1.60×0.90 | 5.70, 18.85 | 0 | OK | bez zmian (V21) |
| boks_4os_02_tv | tv | boks_4os_02 | 0 | — | 1.25×0.06 | 5.70, 20.05 | 0 | OK | ulepszony: ramka, korpus, dioda |
| kuchnia_zabudowa | kitchen | kuchnia_jadalnia | 0 | — | 2.60×0.62 | 8.60, 25.60 | 0 | OK | bez zmian (V21) |
| kuchnia_stol | table | kuchnia_jadalnia | 0 | — | 1.00×2.40 | 8.60, 21.80 | 0 | OK | bez zmian (V21) |
| kuchnia_lampy | pendant | kuchnia_jadalnia | 0 | — | — | 8.60, 21.80 | 90 | OK | bez zmian (V21) |
| kuchnia_roslina | plant | kuchnia_jadalnia | 0 | — | — | 9.50, 17.60 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| kuchnia_lodowka | fridge | kuchnia_jadalnia | 0 | — | 0.75×0.70 | 9.60, 24.55 | -90 | OK | bez zmian (V21) |
| kuchnia_ekspres | espresso | kuchnia_jadalnia | 0 | — | 0.34×0.40 | 8.45, 25.55 | 0 | OK | bez zmian (V21) |
| kuchnia_mikrofala | microwave | kuchnia_jadalnia | 0 | — | 0.50×0.38 | 9.60, 25.62 | 0 | OK | bez zmian (V21) |
| kuchnia_woda | water_cooler | kuchnia_jadalnia | 0 | — | 0.32×0.32 | 9.70, 18.80 | -90 | OK | bez zmian (V21) |
| serwer_1 | server_rack | zaplecze | 0 | wspólne | 0.60×1.00 | -9.00, 25.45 | 0 | OK | bez zmian (V21) |
| serwer_2 | server_rack | zaplecze | 0 | wspólne | 0.60×1.00 | -8.30, 25.45 | 0 | OK | bez zmian (V21) |
| magazyn_regal_1 | shelf | zaplecze | 0 | — | 2.00×0.50 | -6.00, 25.70 | 0 | OK | bez zmian (V21) |
| magazyn_regal_2 | shelf | zaplecze | 0 | — | 2.00×0.50 | -3.60, 25.70 | 0 | OK | bez zmian (V21) |
| magazyn_regal_3 | shelf | zaplecze | 0 | — | 2.00×0.50 | -1.20, 25.70 | 0 | OK | bez zmian (V21) |
| magazyn_regal_4 | shelf | zaplecze | 0 | — | 2.00×0.50 | 1.20, 25.70 | 0 | OK | bez zmian (V21) |
| magazyn_regal_5 | shelf | zaplecze | 0 | — | 2.00×0.50 | 3.60, 25.70 | 0 | OK | bez zmian (V21) |
| prezes_biurko | desk_exec | gabinet_prezesa | 1 | — | 2.20×1.00 | -7.20, 23.30 | 180 | OK | bez zmian (V21) |
| prezes_fotel_gosc_1 | chair | gabinet_prezesa | 1 | — | — | -7.75, 22.20 | 180 | OK | bez zmian (V21) |
| prezes_fotel_gosc_2 | chair | gabinet_prezesa | 1 | — | — | -6.65, 22.20 | 180 | OK | bez zmian (V21) |
| prezes_komoda | cabinet | gabinet_prezesa | 1 | — | 2.40×0.45 | -7.20, 25.70 | 0 | OK | bez zmian (V21) |
| prezes_regal | shelf | gabinet_prezesa | 1 | — | 2.00×0.35 | -4.30, 24.60 | -90 | OK | bez zmian (V21) |
| prezes_sofa | sofa | gabinet_prezesa | 1 | — | 2.20×0.95 | -9.50, 20.70 | 90 | OK | ulepszony: pikowanie + guziki |
| prezes_stolik | coffee_table | gabinet_prezesa | 1 | — | 1.10×0.60 | -8.30, 20.70 | 90 | OK | bez zmian (V21) |
| prezes_dywan | rug | gabinet_prezesa | 1 | — | 2.80×2.20 | -8.40, 20.70 | 90 | OK | bez zmian (V21) |
| prezes_dywan_biurko | rug | gabinet_prezesa | 1 | — | 3.40×2.60 | -7.20, 23.20 | 0 | OK | bez zmian (V21) |
| prezes_tv | tv | gabinet_prezesa | 1 | — | 1.90×0.06 | -7.20, 25.92 | 0 | OK | ulepszony: ramka, korpus, dioda |
| prezes_pufa | coffee_table | gabinet_prezesa | 1 | — | 0.70×0.70 | -8.60, 21.70 | 0 | OK | bez zmian (V21) |
| prezes_lampa | floor_lamp | gabinet_prezesa | 1 | — | — | -9.55, 22.30 | 0 | OK | bez zmian (V21) |
| prezes_lampa_2 | floor_lamp | gabinet_prezesa | 1 | — | — | -4.50, 25.30 | 0 | OK | bez zmian (V21) |
| prezes_roslina_1 | plant | gabinet_prezesa | 1 | — | — | -9.45, 25.45 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| prezes_roslina_2 | plant | gabinet_prezesa | 1 | — | — | -9.50, 19.00 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| prezes_roslina_3 | plant | gabinet_prezesa | 1 | — | — | -4.40, 19.30 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| prezes_roslina_4 | plant | gabinet_prezesa | 1 | — | — | -4.40, 23.80 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| adm_stanowisko_1a | workstation | administracja_hr | 1 | wspólne | 1.60×0.80 | -2.40, 22.20 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| adm_stanowisko_1b | workstation | administracja_hr | 1 | wspólne | 1.60×0.80 | -2.40, 23.00 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| adm_stanowisko_2a | workstation | administracja_hr | 1 | wspólne | 1.60×0.80 | -0.80, 22.20 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| adm_stanowisko_2b | workstation | administracja_hr | 1 | wspólne | 1.60×0.80 | -0.80, 23.00 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| adm_stanowisko_3a | workstation | administracja_hr | 1 | wspólne | 1.60×0.80 | 0.80, 22.20 | 0 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| adm_stanowisko_3b | workstation | administracja_hr | 1 | wspólne | 1.60×0.80 | 0.80, 23.00 | 180 | OK | ulepszony: klawisze (tekstura), mysz, wiązka kabli |
| adm_szafa_1 | cabinet | administracja_hr | 1 | wspólne | 1.25×0.45 | -3.10, 25.70 | 0 | OK | bez zmian (V21) |
| adm_szafa_2 | cabinet | administracja_hr | 1 | wspólne | 1.25×0.45 | -1.75, 25.70 | 0 | OK | bez zmian (V21) |
| adm_szafa_3 | cabinet | administracja_hr | 1 | wspólne | 1.25×0.45 | -0.40, 25.70 | 0 | OK | bez zmian (V21) |
| adm_szafa_4 | cabinet | administracja_hr | 1 | wspólne | 1.25×0.45 | 0.95, 25.70 | 0 | OK | bez zmian (V21) |
| adm_drukarka | printer | administracja_hr | 1 | wspólne | 0.60×0.55 | 2.05, 25.60 | 0 | OK | bez zmian (V21) |
| adm_tablica | whiteboard | administracja_hr | 1 | wspólne | — | -3.90, 21.30 | 90 | OK | bez zmian (V21) |
| adm_woda | water_cooler | administracja_hr | 1 | wspólne | 0.32×0.32 | 2.15, 20.10 | -90 | OK | bez zmian (V21) |
| adm_segregatory_1 | binders | administracja_hr | 1 | wspólne | 1.00×0.30 | -3.10, 25.70 | 0 | OK | bez zmian (V21) |
| adm_segregatory_2 | binders | administracja_hr | 1 | wspólne | 1.00×0.30 | -1.75, 25.70 | 0 | OK | bez zmian (V21) |
| adm_segregatory_3 | binders | administracja_hr | 1 | wspólne | 1.00×0.30 | -0.40, 25.70 | 0 | OK | bez zmian (V21) |
| adm_segregatory_4 | binders | administracja_hr | 1 | wspólne | 1.00×0.30 | 0.95, 25.70 | 0 | OK | bez zmian (V21) |
| adm_stolik | table | administracja_hr | 1 | wspólne | — | -2.60, 19.90 | 0 | OK | bez zmian (V21) |
| adm_roslina | plant | administracja_hr | 1 | wspólne | — | 2.10, 19.10 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| konf_stol | table | sala_konferencyjna | 1 | — | 5.00×1.40 | 6.40, 22.30 | 0 | OK | bez zmian (V21) |
| konf_tv | tv | sala_konferencyjna | 1 | — | 1.95×0.06 | 2.72, 22.30 | 90 | OK | ulepszony: ramka, korpus, dioda |
| konf_komoda | cabinet | sala_konferencyjna | 1 | — | 2.20×0.42 | 2.92, 22.30 | 90 | OK | bez zmian (V21) |
| konf_lampy | pendant | sala_konferencyjna | 1 | — | — | 6.40, 22.30 | 90 | OK | bez zmian (V21) |
| konf_tablica | whiteboard | sala_konferencyjna | 1 | — | — | 6.40, 25.90 | 0 | OK | bez zmian (V21) |
| konf_kamera | camera_bar | sala_konferencyjna | 1 | — | 0.90×0.08 | 2.75, 22.30 | 90 | OK | bez zmian (V21) |
| konf_glosnik | speakerphone | sala_konferencyjna | 1 | — | 0.26×0.26 | 6.40, 22.30 | 0 | OK | bez zmian (V21) |
| konf_ekspres | espresso | sala_konferencyjna | 1 | — | 0.34×0.40 | 2.95, 21.60 | 90 | OK | bez zmian (V21) |
| konf_roslina_1 | plant | sala_konferencyjna | 1 | — | — | 9.45, 25.45 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| konf_roslina_2 | plant | sala_konferencyjna | 1 | — | — | 9.45, 19.10 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| rozrywka_pingpong | pingpong | strefa_rozrywki | 1 | — | 2.74×1.52 | -7.40, 7.85 | 0 | OK | bez zmian (V21) |
| rozrywka_lampa_pingpong | pendant | strefa_rozrywki | 1 | — | — | -7.40, 7.85 | 0 | OK | bez zmian (V21) |
| rozrywka_barek | bar | strefa_rozrywki | 1 | — | 2.40×0.60 | -9.55, 10.80 | 90 | OK | bez zmian (V21) |
| rozrywka_hoker_1 | barstool | strefa_rozrywki | 1 | — | 0.42×0.42 | -8.85, 10.00 | -90 | OK | bez zmian (V21) |
| rozrywka_hoker_2 | barstool | strefa_rozrywki | 1 | — | 0.42×0.42 | -8.85, 10.80 | -90 | OK | bez zmian (V21) |
| rozrywka_hoker_3 | barstool | strefa_rozrywki | 1 | — | 0.42×0.42 | -8.85, 11.60 | -90 | OK | bez zmian (V21) |
| rozrywka_hamak_1 | hammock | strefa_rozrywki | 1 | — | 0.95×0.95 | -5.75, 9.75 | -90 | OK | bez zmian (V21) |
| rozrywka_hamak_2 | hammock | strefa_rozrywki | 1 | — | 0.95×0.95 | -5.75, 10.95 | -90 | OK | bez zmian (V21) |
| rozrywka_hamak_3 | hammock | strefa_rozrywki | 1 | — | 0.95×0.95 | -5.75, 12.15 | -90 | OK | bez zmian (V21) |
| rozrywka_tv | tv | strefa_rozrywki | 1 | — | 1.90×0.06 | -9.96, 14.85 | 90 | OK | ulepszony: ramka, korpus, dioda |
| rozrywka_szafka_tv | cabinet | strefa_rozrywki | 1 | — | 1.90×0.40 | -9.75, 14.85 | 90 | OK | bez zmian (V21) |
| rozrywka_playstation | console | strefa_rozrywki | 1 | — | 0.10×0.35 | -9.72, 14.30 | 90 | OK | bez zmian (V21) |
| rozrywka_sofa_1 | sofa | strefa_rozrywki | 1 | — | 2.20×0.95 | -5.55, 14.85 | -90 | OK | ulepszony: pikowanie + guziki |
| rozrywka_sofa_2 | sofa | strefa_rozrywki | 1 | — | 2.00×0.95 | -7.25, 13.20 | 180 | OK | ulepszony: pikowanie + guziki |
| rozrywka_sofa_3 | sofa | strefa_rozrywki | 1 | — | 2.00×0.95 | -7.25, 16.50 | 0 | OK | ulepszony: pikowanie + guziki |
| rozrywka_stolik | coffee_table | strefa_rozrywki | 1 | — | 1.10×0.65 | -7.35, 14.85 | 0 | OK | bez zmian (V21) |
| rozrywka_dywan | rug | strefa_rozrywki | 1 | — | 3.60×3.60 | -7.40, 14.85 | 0 | OK | bez zmian (V21) |
| rozrywka_biblioteczka | shelf | strefa_rozrywki | 1 | — | 1.35×0.35 | -9.80, 12.95 | 90 | OK | bez zmian (V21) |
| rozrywka_roslina | plant | strefa_rozrywki | 1 | — | — | -5.25, 6.45 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| os_roslina_1 | plant | open_space | 0 | — | — | 2.00, -7.50 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| os_roslina_2 | plant | open_space | 0 | — | — | -4.50, -7.50 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| os_roslina_3 | plant | open_space | 0 | — | — | 8.50, 0.50 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| os_roslina_4 | plant | open_space | 0 | — | — | 8.50, 5.50 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| os_roslina_5 | plant | open_space | 0 | — | — | 8.50, 10.50 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| recepcja_lada | reception | recepcja | 0 | — | 2.40×0.80 | -5.90, -10.95 | 90 | OK | bez zmian (V21) |
| recepcja_krzeslo | chair | recepcja | 0 | — | — | -6.85, -10.95 | 90 | OK | bez zmian (V21) |
| recepcja_roslina_1 | plant | recepcja | 0 | — | — | -4.60, -12.25 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| recepcja_roslina_2 | plant | recepcja | 0 | — | — | 2.60, -12.25 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| poczekalnia_sofa_1 | sofa | poczekalnia | 0 | — | 2.20×0.85 | -9.55, -10.90 | 90 | OK | ulepszony: pikowanie + guziki |
| poczekalnia_sofa_2 | sofa | poczekalnia | 0 | — | 1.90×0.85 | -8.75, -8.05 | 0 | OK | ulepszony: pikowanie + guziki |
| poczekalnia_stolik | coffee_table | poczekalnia | 0 | — | 0.70×0.70 | -8.55, -10.20 | 0 | OK | bez zmian (V21) |
| poczekalnia_dywan | rug | poczekalnia | 0 | — | 2.40×3.80 | -8.75, -10.00 | 0 | OK | bez zmian (V21) |
| poczekalnia_roslina_1 | plant | poczekalnia | 0 | — | — | -9.50, -12.30 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
| poczekalnia_roslina_2 | plant | poczekalnia | 0 | — | — | -9.50, -7.25 | 0 | OK | ulepszony: trzy gatunki (figowiec/sansewieria/areka), liście z geometrii Béziera |
