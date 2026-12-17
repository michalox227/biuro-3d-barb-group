// ============================================================================
//  WYPOSAŻENIE — jedno miejsce do dodawania i przesuwania obiektów
// ----------------------------------------------------------------------------
//  Współrzędne w metrach względem punktu 0 = posadzka w środku głównego wejścia.
//    x   środek rzutu obiektu; + w prawo (patrząc od wejścia w głąb hali)
//    z   środek rzutu obiektu; + w głąb hali (front 0, krawędź antresoli 17, tył 26)
//    y   wysokość spodu obiektu; pomiń, a obiekt stanie na posadzce swojego
//        pomieszczenia (parter 0, antresola 3.3). Podaj dla rzeczy na ścianie.
//    w   szerokość (wzdłuż x przy rot 0), d głębokość (wzdłuż z), h wysokość
//    rot obrót w stopniach wokół pionu, dodatni = przeciwnie do ruchu wskazówek
//        zegara patrząc z góry. rot 0: front obiektu patrzy w stronę wejścia.
//        Biurka/stanowiska: przy rot 0 pracownik siedzi od strony wejścia i patrzy
//        w głąb hali; rot 180 = patrzy w stronę wejścia; 90 = w lewo; -90 = w prawo.
//    room  id pomieszczenia z layout.js; firma: 'TZ' (TRADER'S ZONE), 'GOS'
//          (GO ON [OFF] SHORE) albo 'wspólne'
//    type  workstation | desk_exec | desk | table | chair | chair_office | sofa |
//          armchair | coffee_table | rug | plant | floor_lamp | tv | screen_proj |
//          videowall | sign | shelf | cabinet | kitchen | billiard | pouf | pendant |
//          projector | console | wc | basin | mattress | lockers | server_rack | box | glb
//    url   dla 'glb': ścieżka do pliku .glb/.gltf w folderze models/
//    collide   false = można przez obiekt przejść w trybie spaceru
// ============================================================================

const F = [];
const add = (o) => F.push(o);

// ---------------------------------------------------------------- PARTER: TRADER'S ZONE (prawa strona hali, przy oknach)
// v10: hala wydłużona do przodu (front z = -8.67). 18 stanowisk traderskich po 6 monitorów (6 rzędów × 3),
// traderzy patrzą na ścianę ekranów. Klimat giełdowy tylko po tej stronie.
for (const [row, z] of [[1, -5.6], [2, -2.7], [3, 0.2], [4, 3.1], [5, 6.0], [6, 8.9]])
  for (const [col, x] of [[1, 3.0], [2, 5.0], [3, 7.0]])
    add({ id: `tz_trader_${row}${col}`, company: 'TZ', room: 'open_space', type: 'workstation', x, z, rot: 0, w: 1.8, d: 0.9, h: 0.75, monitors: 3, rows: 2, seed: row * 3 + col, headset: col !== 2, lamp: col === 2 });
add({ id: 'tz_dywan', company: 'TZ', room: 'open_space', type: 'rug', x: 5.0, z: 1.6, w: 6.6, d: 16.6, tone: 'dark', seed: 4 });
add({ id: 'tz_sciana_ekranow', company: 'TZ', room: 'open_space', type: 'videowall', x: 5.0, z: 11.9, rot: 0, w: 4.4, d: 0.7, h: 2.9, count: 3, text: 'BARB GROUP', sub: "TRADER'S ZONE  ·  GO ON [OFF] SHORE", accent: '#e9b949', back: ['analytics', 'analytics', 'leaderboard'] });
// gadżety w klimacie dawnego Wall Street
add({ id: 'tz_ekran_led', company: 'TZ', room: 'open_space', type: 'led_wall', x: 9.76, z: 8.7, y: 1.1, rot: -90, w: 4.6, d: 0.1, h: 2.6, text: 'BARB GROUP' });
add({ id: 'tz_tablica_wynikow', company: 'TZ', room: 'open_space', type: 'board', content: 'leaderboard', x: 9.76, z: 8.7, y: 3.95, rot: -90, w: 4.6, d: 0.1, h: 2.0 });
add({ id: 'tz_pasek_notowan', company: 'TZ', room: 'open_space', type: 'ticker', x: 4.65, z: 16.92, y: 2.93, rot: 0, w: 8.3, d: 0.06, h: 0.28 });
add({ id: 'tz_byk', company: 'TZ', room: 'open_space', type: 'bull', x: 5.6, z: -7.6, rot: -30, w: 1.3, d: 0.55 });
add({ id: 'tz_ticker_vintage', company: 'TZ', room: 'open_space', type: 'ticker_machine', x: 8.4, z: -7.9, w: 0.5, d: 0.5 });
add({ id: 'tz_roslina_1', company: 'TZ', room: 'open_space', type: 'plant', x: 9.45, z: -8.15, w: 0.8, h: 2.1, seed: 1 });
add({ id: 'tz_roslina_2', company: 'TZ', room: 'open_space', type: 'plant', x: 7.8, z: 11.9, w: 0.6, h: 1.5, seed: 2 });
add({ id: 'tz_roslina_3', company: 'TZ', room: 'open_space', type: 'plant', x: 2.4, z: 11.9, w: 0.6, h: 1.5, seed: 3 });

// ---------------------------------------------------------------- PARTER: GO ON [OFF] SHORE (lewa-środkowa część)
// 16 stanowisk: 4 wyspy po 4 biurka 1.2 m (naprzeciw siebie), korytarz przy lewej ścianie x -4.8..-3.4,
// przejście główne środkiem hali x -0.7..1.1. Między wyspami 2 i 3 strefa rozmów (kanapy naprzeciw siebie).
// Tematyka onshore / offshore tylko po tej stronie.
for (const [isl, zc] of [[1, -5.3], [2, -2.2], [3, 5.8], [4, 9.0]])
  for (const [col, x] of [[1, -2.8], [2, -1.6]]) {
    add({ id: `gos_stanowisko_${isl}${col}a`, company: 'GOS', room: 'open_space', type: 'workstation', x, z: zc - 0.4, rot: 0, w: 1.2, d: 0.8, monitors: 2, screens: ['dash', 'table'], seed: isl * 10 + col, gadget: 'helmet' });
    add({ id: `gos_stanowisko_${isl}${col}b`, company: 'GOS', room: 'open_space', type: 'workstation', x, z: zc + 0.4, rot: 180, w: 1.2, d: 0.8, monitors: 2, screens: ['dash', 'dash'], seed: isl * 20 + col, gadget: col === 1 ? 'helmet' : undefined });
  }
add({ id: 'gos_szyld', company: 'GOS', room: 'open_space', type: 'sign', x: -4.72, z: 9.1, y: 1.7, rot: 90, w: 3.0, h: 0.48, text: 'GO ON [OFF] SHORE', sub: 'BARB GROUP  ·  onshore & offshore jobs', accent: '#e8792b', icon: 'helmet' });
add({ id: 'gos_kask_duzy', company: 'GOS', room: 'open_space', type: 'helmet', x: -2.0, z: -7.85, rot: 20, w: 0.8, d: 0.6, pedestal: 0.9 });
add({ id: 'gos_platforma_model', company: 'GOS', room: 'open_space', type: 'rig_model', x: -3.9, z: -7.95, rot: 30, w: 0.6, d: 0.6, pedestal: 0.95 });
add({ id: 'gos_kolo_ratunkowe', company: 'GOS', room: 'open_space', type: 'lifebuoy', x: -4.74, z: 10.25, y: 0.85, rot: -90, w: 0.75, d: 0.12 });
add({ id: 'gos_mapa_projektow', company: 'GOS', room: 'open_space', type: 'board', content: 'worldmap', x: -4.74, z: 14.4, y: 1.0, rot: 90, w: 3.4, d: 0.08, h: 1.91 });

// ---------------------------------------------------------------- PARTER: PRZEJŚCIE GŁÓWNE I ODDZIELENIE STREF
// Przejście środkiem od wejścia (x -0.7..1.1) prosto do coworkingu, boksów i schodów.
// Po obu stronach niskie donice z zielenią (z przerwami na wejścia między rzędy biurek).
for (const [n, z] of [[1, -5.3], [2, -2.2], [3, 5.8], [4, 9.0]])
  add({ id: `podzial_gos_${n}`, company: 'GOS', room: 'open_space', type: 'planter', x: -0.85, z, w: 0.3, d: 2.4, h: 0.8, seed: 3 + n });
for (const [n, z] of [[1, -5.6], [2, -2.7], [3, 0.2], [4, 3.1], [5, 6.0], [6, 8.9]])
  add({ id: `podzial_tz_${n}`, company: 'TZ', room: 'open_space', type: 'planter', x: 1.25, z, w: 0.3, d: 1.6, h: 0.8, seed: 9 + n });
// strefa rozmów: dwie kanapy naprzeciw siebie, stolik pośrodku (wejście prosto z przejścia głównego)
add({ id: 'rozmowy_sofa_1', company: 'wspólne', room: 'open_space', type: 'sofa', x: -2.25, z: 0.35, rot: 180, w: 2.0, d: 0.95 });
add({ id: 'rozmowy_sofa_2', company: 'wspólne', room: 'open_space', type: 'sofa', x: -2.25, z: 3.45, rot: 0, w: 2.0, d: 0.95 });
add({ id: 'rozmowy_stolik', company: 'wspólne', room: 'open_space', type: 'coffee_table', x: -2.25, z: 1.9, w: 1.2, d: 0.6 });
add({ id: 'rozmowy_dywan', company: 'wspólne', room: 'open_space', type: 'rug', x: -2.25, z: 1.9, w: 2.8, d: 3.6, seed: 2 });
add({ id: 'rozmowy_lampa', company: 'wspólne', room: 'open_space', type: 'pendant', x: -2.25, z: 1.9, w: 0.5, count: 1, ceiling: 6.6, hang: 2.2, material: 'brass' });
add({ id: 'rozmowy_roslina', company: 'wspólne', room: 'open_space', type: 'plant', x: -0.95, z: 0.4, w: 0.5, h: 1.3, seed: 5 });

// ---------------------------------------------------------------- PARTER: DZIAŁY WSPÓLNE (marketing + IT, nowy przód lewej strony) i COWORKING
for (const [col, x] of [[1, -8.4], [2, -6.8]]) {
  add({ id: `wsp_marketing_${col}`, company: 'wspólne', room: 'dzialy_wspolne', type: 'workstation', x, z: -4.6, rot: 0, w: 1.6, d: 0.8, monitors: 2, screens: ['dash', 'video'], seed: 50 + col });
  add({ id: `wsp_it_${col}`, company: 'wspólne', room: 'dzialy_wspolne', type: 'workstation', x, z: -3.8, rot: 180, w: 1.6, d: 0.8, monitors: 3, screens: ['code', 'code', 'table'], seed: 60 + col });
}
add({ id: 'wsp_szyld', company: 'wspólne', room: 'dzialy_wspolne', type: 'sign', x: -9.84, z: -1.75, y: 1.7, rot: 90, w: 2.2, h: 0.4, text: 'MARKETING  ·  IT', sub: 'BARB GROUP shared services', accent: '#c9c2b4' });
add({ id: 'wsp_regal', company: 'wspólne', room: 'dzialy_wspolne', type: 'shelf', x: -7.6, z: -0.35, w: 2.4, d: 0.35, h: 2.0, seed: 11 });
add({ id: 'wsp_dywan', company: 'wspólne', room: 'dzialy_wspolne', type: 'rug', x: -7.6, z: -4.2, w: 4.2, d: 3.6, seed: 9 });
add({ id: 'cowork_stol', company: 'wspólne', room: 'open_space', type: 'table', x: -1.9, z: 14.3, w: 2.6, d: 1.0, seats: 3, ends: 0 });
add({ id: 'cowork_lampa', company: 'wspólne', room: 'open_space', type: 'pendant', x: -1.9, z: 14.3, w: 2.0, count: 3, ceiling: 6.6, hang: 2.0, bar: true, material: 'brass' });
add({ id: 'cowork_stolik_1', company: 'wspólne', room: 'open_space', type: 'table', x: 2.8, z: 14.4, w: 0.9, round: true, chairsAround: 3 });
add({ id: 'cowork_stolik_2', company: 'wspólne', room: 'open_space', type: 'table', x: 5.0, z: 14.4, w: 0.9, round: true, chairsAround: 3 });
add({ id: 'cowork_roslina', company: 'wspólne', room: 'open_space', type: 'plant', x: -3.7, z: 15.9, w: 0.6, h: 1.4, seed: 6 });

// ---------------------------------------------------------------- PARTER: STREFA ODPOCZYNKU
add({ id: 'relaks_sofa', room: 'relaks', type: 'sofa', x: -9.5, z: 3.0, rot: 90, w: 2.4, d: 0.95 });
add({ id: 'relaks_fotel_1', room: 'relaks', type: 'armchair', x: -6.6, z: 1.6, rot: -90, w: 1.0, d: 0.9 });
add({ id: 'relaks_fotel_2', room: 'relaks', type: 'armchair', x: -6.6, z: 4.95, rot: -90, w: 1.0, d: 0.9 });
add({ id: 'relaks_stolik', room: 'relaks', type: 'coffee_table', x: -8.1, z: 3.0, rot: 90, w: 1.2, d: 0.6 });
add({ id: 'relaks_dywan', room: 'relaks', type: 'rug', x: -8.0, z: 3.0, rot: 90, w: 3.2, d: 2.6, seed: 7 });
add({ id: 'relaks_regal', room: 'relaks', type: 'shelf', x: -7.9, z: 5.7, w: 1.8, d: 0.32, h: 2.2 });
add({ id: 'relaks_lampa', room: 'relaks', type: 'floor_lamp', x: -9.55, z: 1.2 });
add({ id: 'relaks_roslina', room: 'relaks', type: 'plant', x: -9.45, z: 5.3, w: 0.6, h: 1.6, seed: 8 });

// ---------------------------------------------------------------- PARTER: ŁAZIENKA
for (let i = 0; i < 4; i++) add({ id: `wc_0${i + 1}`, room: 'lazienka', type: 'wc', x: -9.65, z: 6.2 + i * 1.08 + 0.54, rot: 90, w: 0.4, d: 0.6, h: 1.0 });
add({ id: 'umywalka_1', room: 'lazienka', type: 'basin', x: -7.3, z: 10.45, y: 0.88, w: 0.45, d: 0.45, h: 0.12, collide: false });
add({ id: 'umywalka_2', room: 'lazienka', type: 'basin', x: -6.1, z: 10.45, y: 0.88, w: 0.45, d: 0.45, h: 0.12, collide: false });
add({ id: 'laz_mydlo_1', room: 'lazienka', type: 'soap', x: -7.3, z: 10.66, y: 0.88, rot: 0, w: 0.08, d: 0.06, collide: false });
add({ id: 'laz_mydlo_2', room: 'lazienka', type: 'soap', x: -6.1, z: 10.66, y: 0.88, rot: 0, w: 0.08, d: 0.06, collide: false });
add({ id: 'laz_kinkiet_1', room: 'lazienka', type: 'sconce', x: -7.7, z: 10.72, y: 1.55, rot: 0, w: 0.1, d: 0.1, collide: false });
add({ id: 'laz_kinkiet_2', room: 'lazienka', type: 'sconce', x: -6.7, z: 10.72, y: 1.55, rot: 0, w: 0.1, d: 0.1, collide: false });
add({ id: 'laz_kinkiet_3', room: 'lazienka', type: 'sconce', x: -5.7, z: 10.72, y: 1.55, rot: 0, w: 0.1, d: 0.1, collide: false });
add({ id: 'laz_reczniki', room: 'lazienka', type: 'towel_disp', x: -5.05, z: 10.72, y: 1.1, rot: 0, w: 0.3, d: 0.12, collide: false });
add({ id: 'laz_kosz', room: 'lazienka', type: 'bin', x: -5.05, z: 10.45, w: 0.3, d: 0.3, h: 0.5 });

// ---------------------------------------------------------------- PARTER: STREFA SNU (materace w 8 kapsułach + szafki)
for (let i = 0; i < 8; i++) {
  const left = i < 4, k = i % 4;
  add({ id: `materac_0${i + 1}`, room: 'strefa_snu', type: 'mattress', x: left ? -8.975 : -5.825, z: 12.45 + k * 1.1 + 0.54, y: 0.45, rot: left ? 180 : 0, w: 1.9, d: 0.92, h: 0.16, collide: false });
}
add({ id: 'snu_szafki', room: 'strefa_snu', type: 'lockers', x: -9.75, z: 11.55, rot: 90, w: 1.2, d: 0.45, h: 1.9 });

// ---------------------------------------------------------------- PARTER: BOKSY
for (const [n, x] of [[1, -4.05], [2, -2.55], [3, -1.05], [4, 0.45]])
  add({ id: `boks_1os_0${n}_biurko`, room: `boks_1os_0${n}`, type: 'workstation', x, z: 19.65, rot: 0, w: 1.25, d: 0.62, h: 0.74, monitors: 2, screens: ['video', 'dash'], seed: 70 + n });
for (const [n, x] of [[1, 2.7], [2, 5.7]]) {
  add({ id: `boks_4os_0${n}_stol`, room: `boks_4os_0${n}`, type: 'table', x, z: 18.85, w: 1.6, d: 0.9, seats: 2, ends: 0 });
  add({ id: `boks_4os_0${n}_tv`, room: `boks_4os_0${n}`, type: 'tv', x, z: 20.05, y: 1.05, w: 1.25, d: 0.06, h: 0.72, screen: 'video', seed: 80 + n });
}

// ---------------------------------------------------------------- PARTER: KUCHNIA Z JADALNIĄ
add({ id: 'kuchnia_zabudowa', room: 'kuchnia_jadalnia', type: 'kitchen', x: 8.6, z: 25.6, rot: 0, w: 2.6, d: 0.62, h: 0.9 });
add({ id: 'kuchnia_stol', room: 'kuchnia_jadalnia', type: 'table', x: 8.6, z: 21.8, w: 1.0, d: 2.4, top: 'stone', seats: 3, ends: 2 });
add({ id: 'kuchnia_lampy', room: 'kuchnia_jadalnia', type: 'pendant', x: 8.6, z: 21.8, rot: 90, w: 1.8, count: 3, ceiling: 2.94, hang: 1.75, material: 'brass' });
add({ id: 'kuchnia_roslina', room: 'kuchnia_jadalnia', type: 'plant', x: 9.5, z: 17.6, w: 0.6, h: 1.6, seed: 9 });
add({ id: 'kuchnia_lodowka', room: 'kuchnia_jadalnia', type: 'fridge', x: 9.6, z: 24.55, rot: -90, w: 0.75, d: 0.7, h: 1.9 });
add({ id: 'kuchnia_ekspres', room: 'kuchnia_jadalnia', type: 'espresso', x: 8.45, z: 25.55, y: 0.9, rot: 0, w: 0.34, d: 0.4, collide: false });
add({ id: 'kuchnia_mikrofala', room: 'kuchnia_jadalnia', type: 'microwave', x: 9.6, z: 25.62, y: 1.49, rot: 0, w: 0.5, d: 0.38, collide: false });
add({ id: 'kuchnia_woda', room: 'kuchnia_jadalnia', type: 'water_cooler', x: 9.7, z: 18.8, rot: -90, w: 0.32, d: 0.32, h: 1.35 });

// ---------------------------------------------------------------- PARTER: ZAPLECZE (IT + magazyn)
add({ id: 'serwer_1', company: 'wspólne', room: 'zaplecze', type: 'server_rack', x: -9.0, z: 25.45, w: 0.6, d: 1.0, h: 2.0 });
add({ id: 'serwer_2', company: 'wspólne', room: 'zaplecze', type: 'server_rack', x: -8.3, z: 25.45, w: 0.6, d: 1.0, h: 2.0 });
for (const [n, x] of [[1, -6.0], [2, -3.6], [3, -1.2], [4, 1.2], [5, 3.6]])
  add({ id: `magazyn_regal_${n}`, room: 'zaplecze', type: 'shelf', x, z: 25.7, w: 2.0, d: 0.5, h: 2.2, seed: 20 + n });

// ---------------------------------------------------------------- ANTRESOLA: GABINET PREZESA
add({ id: 'prezes_biurko', room: 'gabinet_prezesa', type: 'desk_exec', x: -7.2, z: 23.3, rot: 180, w: 2.2, d: 1.0, h: 0.76, monitors: 2 });
add({ id: 'prezes_fotel_gosc_1', room: 'gabinet_prezesa', type: 'chair', x: -7.75, z: 22.2, rot: 180 });
add({ id: 'prezes_fotel_gosc_2', room: 'gabinet_prezesa', type: 'chair', x: -6.65, z: 22.2, rot: 180 });
add({ id: 'prezes_komoda', room: 'gabinet_prezesa', type: 'cabinet', x: -7.2, z: 25.7, w: 2.4, d: 0.45, h: 0.75 });
add({ id: 'prezes_regal', room: 'gabinet_prezesa', type: 'shelf', x: -4.3, z: 24.6, rot: -90, w: 2.0, d: 0.35, h: 2.4, seed: 11 });
add({ id: 'prezes_sofa', room: 'gabinet_prezesa', type: 'sofa', x: -9.5, z: 20.7, rot: 90, w: 2.2, d: 0.95 });
add({ id: 'prezes_stolik', room: 'gabinet_prezesa', type: 'coffee_table', x: -8.3, z: 20.7, rot: 90, w: 1.1, d: 0.6 });
add({ id: 'prezes_dywan', room: 'gabinet_prezesa', type: 'rug', x: -8.4, z: 20.7, rot: 90, w: 2.8, d: 2.2, seed: 12 });
add({ id: 'prezes_dywan_biurko', room: 'gabinet_prezesa', type: 'rug', x: -7.2, z: 23.2, w: 3.4, d: 2.6, seed: 13 });
add({ id: 'prezes_tv', room: 'gabinet_prezesa', type: 'tv', x: -7.2, z: 25.92, y: 4.6, rot: 0, w: 1.9, d: 0.06, h: 1.07, screen: 'chart', seed: 90 });
add({ id: 'prezes_pufa', room: 'gabinet_prezesa', type: 'coffee_table', x: -8.6, z: 21.7, w: 0.7, d: 0.7, h: 0.42 });
add({ id: 'prezes_lampa', room: 'gabinet_prezesa', type: 'floor_lamp', x: -9.55, z: 22.3 });
add({ id: 'prezes_lampa_2', room: 'gabinet_prezesa', type: 'floor_lamp', x: -4.5, z: 25.3 });
add({ id: 'prezes_roslina_1', room: 'gabinet_prezesa', type: 'plant', x: -9.45, z: 25.45, w: 0.8, h: 2.0, seed: 14 });
add({ id: 'prezes_roslina_2', room: 'gabinet_prezesa', type: 'plant', x: -9.5, z: 19.0, w: 0.5, h: 1.5, seed: 15 });
add({ id: 'prezes_roslina_3', room: 'gabinet_prezesa', type: 'plant', x: -4.4, z: 19.3, w: 0.7, h: 1.8, seed: 16 });
add({ id: 'prezes_roslina_4', room: 'gabinet_prezesa', type: 'plant', x: -4.4, z: 23.8, w: 0.6, h: 1.6, seed: 17 });
add({ id: 'prezes_tablica_korkowa', room: 'gabinet_prezesa', type: 'corkboard', x: -4.105, z: 21.3, y: 4.55, rot: -90, w: 1.6, d: 0.05, h: 1.0, collide: false }); // V25: ściana działowa (x = -4), obok regału i roślin
add({ id: 'prezes_laptop', room: 'gabinet_prezesa', type: 'laptop', x: -7.2, z: 23.5, y: 4.06, rot: 180, w: 0.32, d: 0.225, h: 0.22, collide: false }); // V25: otwarty laptop na biurku prezesa (ekran zwrócony do fotela)

// ---------------------------------------------------------------- ANTRESOLA: ADMINISTRACJA, HR I KSIĘGOWOŚĆ (wspólne dla obu firm)
for (const [col, x] of [[1, -2.4], [2, -0.8], [3, 0.8]]) {
  add({ id: `adm_stanowisko_${col}a`, company: 'wspólne', room: 'administracja_hr', type: 'workstation', x, z: 22.2, rot: 0, w: 1.6, d: 0.8, monitors: 2, screens: ['table', 'dash'], seed: 100 + col });
  add({ id: `adm_stanowisko_${col}b`, company: 'wspólne', room: 'administracja_hr', type: 'workstation', x, z: 23.0, rot: 180, w: 1.6, d: 0.8, monitors: 2, screens: ['dash', 'table'], seed: 110 + col });
}
for (const [n, x] of [[1, -3.1], [2, -1.75], [3, -0.4], [4, 0.95]])
  add({ id: `adm_szafa_${n}`, company: 'wspólne', room: 'administracja_hr', type: 'cabinet', x, z: 25.7, w: 1.25, d: 0.45, h: 1.15 });
add({ id: 'adm_drukarka', company: 'wspólne', room: 'administracja_hr', type: 'printer', x: 2.05, z: 25.6, rot: 0, w: 0.6, d: 0.55, h: 1.0 });
add({ id: 'adm_tablica', company: 'wspólne', room: 'administracja_hr', type: 'whiteboard', x: -3.9, z: 21.3, y: 4.25, rot: 90, w: 1.6, h: 1.0, seed: 5, collide: false });
add({ id: 'adm_woda', company: 'wspólne', room: 'administracja_hr', type: 'water_cooler', x: 2.15, z: 20.1, rot: -90, w: 0.32, d: 0.32, h: 1.35 });
for (const [n, x] of [[1, -3.1], [2, -1.75], [3, -0.4], [4, 0.95]])
  add({ id: `adm_segregatory_${n}`, company: 'wspólne', room: 'administracja_hr', type: 'binders', x, z: 25.7, y: 4.45, rot: 0, w: 1.0, d: 0.3, seed: 20 + n, collide: false });
add({ id: 'adm_stolik', company: 'wspólne', room: 'administracja_hr', type: 'table', x: -2.6, z: 19.9, w: 0.9, round: true, chairsAround: 3 });
add({ id: 'adm_roslina', company: 'wspólne', room: 'administracja_hr', type: 'plant', x: 2.1, z: 19.1, w: 0.6, h: 1.5, seed: 16 });

// ---------------------------------------------------------------- ANTRESOLA: SALA KONFERENCYJNA (15 osób)
add({ id: 'konf_stol', room: 'sala_konferencyjna', type: 'table', x: 6.4, z: 22.3, w: 5.0, d: 1.4, seats: 7, ends: 1, chair: 'office' });
add({ id: 'konf_tv', room: 'sala_konferencyjna', type: 'tv', x: 2.72, z: 22.3, y: 4.35, rot: 90, w: 1.95, d: 0.06, h: 1.1, screen: 'dash', seed: 120 });
add({ id: 'konf_komoda', room: 'sala_konferencyjna', type: 'cabinet', x: 2.92, z: 22.3, rot: 90, w: 2.2, d: 0.42, h: 0.7 });
add({ id: 'konf_lampy', room: 'sala_konferencyjna', type: 'pendant', x: 6.4, z: 22.3, rot: 90, w: 3.6, count: 4, ceiling: 2.95, hang: 1.6, bar: true, collide: false });
add({ id: 'konf_tablica', room: 'sala_konferencyjna', type: 'whiteboard', x: 6.4, z: 25.9, y: 4.2, rot: 0, w: 2.4, h: 1.2, seed: 8, collide: false });
add({ id: 'konf_kamera', room: 'sala_konferencyjna', type: 'camera_bar', x: 2.75, z: 22.3, y: 5.5, rot: 90, w: 0.9, d: 0.08, collide: false });
add({ id: 'konf_glosnik', room: 'sala_konferencyjna', type: 'speakerphone', x: 6.4, z: 22.3, y: 4.06, w: 0.26, d: 0.26, collide: false });
add({ id: 'konf_ekspres', room: 'sala_konferencyjna', type: 'espresso', x: 2.95, z: 21.6, y: 4.0, rot: 90, w: 0.34, d: 0.4, collide: false });
add({ id: 'konf_roslina_1', room: 'sala_konferencyjna', type: 'plant', x: 9.45, z: 25.45, w: 0.8, h: 2.0, seed: 17 });
add({ id: 'konf_roslina_2', room: 'sala_konferencyjna', type: 'plant', x: 9.45, z: 19.1, w: 0.6, h: 1.6, seed: 18 });

// ---------------------------------------------------------------- ANTRESOLA: STREFA ROZRYWKI
// strefa rozrywki (antresola nad lewym pasem, x -10..-4.8, z 6..17): ping-pong z przodu, barek i hamaki
// w środku, z tyłu 3 kanapy w układzie U zwrócone do TV z PlayStation
add({ id: 'rozrywka_pingpong', room: 'strefa_rozrywki', type: 'pingpong', x: -7.4, z: 7.85, rot: 0, w: 2.74, d: 1.525, h: 0.76 });
add({ id: 'rozrywka_lampa_pingpong', room: 'strefa_rozrywki', type: 'pendant', x: -7.4, z: 7.85, w: 2.0, count: 3, ceiling: 3.3, hang: 2.3, bar: true });
add({ id: 'rozrywka_barek', room: 'strefa_rozrywki', type: 'bar', x: -9.55, z: 10.8, rot: 90, w: 2.4, d: 0.6, h: 1.05 });
for (const [n, z] of [[1, 10.0], [2, 10.8], [3, 11.6]])
  add({ id: `rozrywka_hoker_${n}`, room: 'strefa_rozrywki', type: 'barstool', x: -8.85, z, rot: -90, w: 0.42, d: 0.42, h: 0.75 });
for (const [n, z] of [[1, 9.75], [2, 10.95], [3, 12.15]])
  add({ id: `rozrywka_hamak_${n}`, room: 'strefa_rozrywki', type: 'hammock', x: -5.75, z, rot: -90, w: 0.95, d: 0.95, ceiling: 3.2 });
add({ id: 'rozrywka_tv', room: 'strefa_rozrywki', type: 'tv', x: -9.96, z: 14.85, y: 4.05, rot: 90, w: 1.9, d: 0.06, h: 1.08, screen: 'game', seed: 2 });
add({ id: 'rozrywka_szafka_tv', room: 'strefa_rozrywki', type: 'cabinet', x: -9.75, z: 14.85, rot: 90, w: 1.9, d: 0.4, h: 0.5 });
add({ id: 'rozrywka_playstation', room: 'strefa_rozrywki', type: 'console', x: -9.72, z: 14.3, y: 3.8, rot: 90, w: 0.1, d: 0.35, h: 0.4, collide: false });
add({ id: 'rozrywka_sofa_1', room: 'strefa_rozrywki', type: 'sofa', x: -5.55, z: 14.85, rot: -90, w: 2.2, d: 0.95 });
add({ id: 'rozrywka_sofa_2', room: 'strefa_rozrywki', type: 'sofa', x: -7.25, z: 13.2, rot: 180, w: 2.0, d: 0.95 });
add({ id: 'rozrywka_sofa_3', room: 'strefa_rozrywki', type: 'sofa', x: -7.25, z: 16.5, rot: 0, w: 2.0, d: 0.95 });
add({ id: 'rozrywka_stolik', room: 'strefa_rozrywki', type: 'coffee_table', x: -7.35, z: 14.85, w: 1.1, d: 0.65 });
add({ id: 'rozrywka_dywan', room: 'strefa_rozrywki', type: 'rug', x: -7.4, z: 14.85, w: 3.6, d: 3.6, seed: 21 });
add({ id: 'rozrywka_biblioteczka', room: 'strefa_rozrywki', type: 'shelf', x: -9.8, z: 12.95, rot: 90, w: 1.35, d: 0.35, h: 2.0, seed: 23 });
add({ id: 'rozrywka_roslina', room: 'strefa_rozrywki', type: 'plant', x: -5.25, z: 6.45, w: 0.6, h: 1.6, seed: 22 });

// --- RECEPCJA / LOBBY ---

// --- dodatkowe rośliny w open space ---
add({ id: 'os_roslina_1', room: 'open_space', type: 'plant', x: 2.0, z: -7.5, w: 0.5, h: 1.4, seed: 30 });
add({ id: 'os_roslina_2', room: 'open_space', type: 'plant', x: -4.5, z: -7.5, w: 0.6, h: 1.6, seed: 31 });
add({ id: 'os_roslina_3', room: 'open_space', type: 'plant', x: 8.5, z: 0.5, w: 0.5, h: 1.5, seed: 32 });
add({ id: 'os_roslina_4', room: 'open_space', type: 'plant', x: 8.5, z: 5.5, w: 0.6, h: 1.7, seed: 33 });
add({ id: 'os_roslina_5', room: 'open_space', type: 'plant', x: 8.5, z: 10.5, w: 0.5, h: 1.4, seed: 34 });
// recepcja po lewej, frontem do wejścia/przejścia; za nią poczekalnia (x -10..-7.5) z przejściem od strony hali
add({ id: 'recepcja_lada', room: 'recepcja', type: 'reception', x: -5.9, z: -10.95, rot: 90, w: 2.4, d: 0.8, h: 1.1, gap: 1.2, logo: 'BARB GROUP', greenWall: true });
add({ id: 'recepcja_krzeslo', room: 'recepcja', type: 'chair', x: -6.85, z: -10.95, rot: 90 });
add({ id: 'recepcja_roslina_1', room: 'recepcja', type: 'plant', x: -4.6, z: -12.25, w: 0.8, h: 1.8, seed: 41 });
add({ id: 'recepcja_roslina_2', room: 'recepcja', type: 'plant', x: 2.6, z: -12.25, w: 0.9, h: 2.0, seed: 42 });
add({ id: 'poczekalnia_sofa_1', room: 'poczekalnia', type: 'sofa', x: -9.55, z: -10.9, rot: 90, w: 2.2, d: 0.85 });
add({ id: 'poczekalnia_sofa_2', room: 'poczekalnia', type: 'sofa', x: -8.75, z: -8.05, rot: 0, w: 1.9, d: 0.85 });
add({ id: 'poczekalnia_stolik', room: 'poczekalnia', type: 'coffee_table', x: -8.55, z: -10.2, w: 0.7, d: 0.7 });
add({ id: 'poczekalnia_dywan', room: 'poczekalnia', type: 'rug', x: -8.75, z: -10.0, w: 2.4, d: 3.8, seed: 40 });
add({ id: 'poczekalnia_roslina_1', room: 'poczekalnia', type: 'plant', x: -9.5, z: -12.3, w: 0.7, h: 1.7, seed: 43 });
add({ id: 'poczekalnia_roslina_2', room: 'poczekalnia', type: 'plant', x: -9.5, z: -7.25, w: 0.7, h: 1.8, seed: 4 });

export const FURNITURE = F;
