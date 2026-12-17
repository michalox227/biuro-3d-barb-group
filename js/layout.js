// ============================================================================
//  UKŁAD BUDYNKU I POMIESZCZEŃ (dane geometrii)
// ----------------------------------------------------------------------------
//  Układ współrzędnych (metry), wspólny dla budynku i wyposażenia:
//    punkt 0 = posadzka w środku głównego wejścia (wewnętrzna płaszczyzna szklanego frontu)
//    x  → w prawo, patrząc od wejścia w głąb hali (lewa ściana x = -10, prawa x = +10)
//    y  → w górę (posadzka parteru y = 0, posadzka antresoli y = 3.3)
//    z  → w głąb hali (krawędź antresoli z = 17, tylna ściana z = 26)
//    v18: hala wydłużona o 12.67 m do przodu, szklany front z wejściem jest teraz w z = -12.67
//         (dawny front z = 0 został jako odniesienie, dlatego starsze współrzędne się nie zmieniły)
// ============================================================================

export const HALL = {
  width: 20,      // szerokość wewnętrzna (x od -10 do 10)
  length: 26,     // tylna ściana w z = 26
  front: -12.67,   // szklany front (z) — długość wewnętrzna 38.67 m
  eave: 6.8,      // wysokość okapu / pasa dolnego kratownic
  ridge: 9.0,     // wysokość w kalenicy
  wall: 0.3,      // grubość ścian zewnętrznych
  trusses: [-12.37, -8.37, -4.33, 0.0, 4.33, 8.67, 13.0, 17.33, 21.67, 25.7], // osie kratownic (z)
};

export const MEZZ = {
  zFront: 17.0,       // przednia krawędź antresoli
  slabBottom: 3.0,    // spód stropu antresoli (wysokość pod antresolą)
  floorY: 3.3,        // poziom posadzki antresoli / balkonu
  balconyTo: 18.5,    // balkon: z 17.0 – 18.5 (głębokość 1.5 m)
  roomTop: 6.4,       // górna krawędź pomieszczeń na antresoli (sufit 6.3)
  railH: 1.1,         // wysokość balustrady
  // skrzydło antresoli nad lewym pasem (łazienka + strefa snu): strefa rozrywki na górze
  wing: { x0: -10, x1: -4.8, z0: 6.0, z1: 17.0 },
};

export const STAIRS = { x0: 8.85, x1: 9.95, z0: 12.2, z1: 17.0, steps: 18 }; // prosty bieg przy prawej ścianie

export const GROUND_BLOCK = { x0: -10, x1: -4.8, h: 3.0 }; // pas pomieszczeń przy lewej ścianie (relaks, łazienka, strefa snu)

// Stałe identyfikatory pomieszczeń. level: 0 = parter, 1 = antresola.
// Prostokąty x0..x1 / z0..z1 = obrys wewnętrzny w metrach.
export const ROOMS = [
  // --- Parter, pas przy lewej ścianie (od frontu) ---
  { id: 'relaks',           name: 'Strefa odpoczynku',        level: 0, x0: -10,  x1: -4.8, z0: 0,    z1: 6.0  },
  { id: 'lazienka',         name: 'Łazienka (4 kabiny)',      level: 0, x0: -10,  x1: -4.8, z0: 6.0,  z1: 10.8 },
  { id: 'strefa_snu',       name: 'Strefa snu (8 kapsuł)',    level: 0, x0: -10,  x1: -4.8, z0: 10.8, z1: 17.0 },
  // --- Parter, pod antresolą (od lewej) ---
  { id: 'boks_1os_01',      name: 'Boks 1-os. nr 1',          level: 0, x0: -4.8, x1: -3.3, z0: 17.0, z1: 20.2, booth: 1 },
  { id: 'boks_1os_02',      name: 'Boks 1-os. nr 2',          level: 0, x0: -3.3, x1: -1.8, z0: 17.0, z1: 20.2, booth: 1 },
  { id: 'boks_1os_03',      name: 'Boks 1-os. nr 3',          level: 0, x0: -1.8, x1: -0.3, z0: 17.0, z1: 20.2, booth: 1 },
  { id: 'boks_1os_04',      name: 'Boks 1-os. nr 4',          level: 0, x0: -0.3, x1: 1.2,  z0: 17.0, z1: 20.2, booth: 1 },
  { id: 'boks_4os_01',      name: 'Boks 4-os. nr 1',          level: 0, x0: 1.2,  x1: 4.2,  z0: 17.0, z1: 20.2, booth: 4 },
  { id: 'boks_4os_02',      name: 'Boks 4-os. nr 2',          level: 0, x0: 4.2,  x1: 7.2,  z0: 17.0, z1: 20.2, booth: 4 },
  { id: 'kuchnia_jadalnia', name: 'Kuchnia z jadalnią',       level: 0, x0: 7.2,  x1: 10,   z0: 17.0, z1: 26   },
  { id: 'zaplecze',         name: 'Zaplecze / magazyn (rezerwa)', level: 0, x0: -10, x1: 7.2, z0: 20.2, z1: 26 },
  // --- Parter, środek ---
  { id: 'open_space',       name: 'Open space', level: 0, x0: -4.8, x1: 10, z0: -8.67, z1: 17.0 },
  { id: 'poczekalnia',      name: 'Poczekalnia',              level: 0, x0: -10, x1: -7.5, z0: -12.67, z1: -7.2 },
  { id: 'recepcja',         name: 'Recepcja / lobby',         level: 0, x0: -7.5, x1: 10,  z0: -12.67, z1: -8.67 },
  { id: 'dzialy_wspolne',   name: 'Marketing i IT (wspólne)', level: 0, x0: -10, x1: -4.8, z0: -7.2, z1: 0 },
  // --- Antresola (od lewej) ---
  { id: 'strefa_rozrywki',  name: 'Strefa rozrywki (ping-pong, bar, hamaki, TV + PlayStation)', level: 1, x0: -10, x1: -4.8, z0: 6.0, z1: 17.0 },
  { id: 'balkon',           name: 'Balkon',                   level: 1, x0: -10,  x1: 10,   z0: 17.0, z1: 18.5 },
  { id: 'gabinet_prezesa',  name: 'Gabinet prezesa',          level: 1, x0: -10,  x1: -4.0, z0: 18.5, z1: 26   },
  { id: 'administracja_hr', name: 'Administracja i HR',       level: 1, x0: -4.0, x1: 2.5,  z0: 18.5, z1: 26   },
  { id: 'sala_konferencyjna', name: 'Sala konferencyjna (15 os.)', level: 1, x0: 2.5, x1: 10, z0: 18.5, z1: 26 },
];

// Strefa snu: osiem kapsuł na jednym poziomie, po 4 z każdej strony środkowego przejścia.
export const SLEEP = {
  vestibuleTo: 12.3,          // przedsionek z 10.8–12.3, ścianka prywatności w z = 12.3
  aisle: [-7.95, -6.85],      // środkowe przejście (x), szer. 1.1 m
  capsuleZ0: 12.45, pitch: 1.1, capsuleW: 1.08, capsuleH: 1.65,
};
export const CAPSULES = (() => {
  const out = [];
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < 4; i++) {
      const n = side * 4 + i + 1;
      const z0 = SLEEP.capsuleZ0 + i * SLEEP.pitch;
      out.push({
        id: 'kapsula_0' + n,
        side: side === 0 ? 'lewa' : 'prawa',
        x0: side === 0 ? -10 : SLEEP.aisle[1],
        x1: side === 0 ? SLEEP.aisle[0] : -4.8,
        z0, z1: z0 + SLEEP.capsuleW,
      });
    }
  return out;
})();

// Kadr startowy (odpowiada głównej wizualizacji z wejścia).
export const START_VIEW = { x: 0.2, z: -11.77, eye: 1.6, lookAt: { x: 0.2, y: 3.75, z: 17 }, fov: 62 };

// Elementy zapisywane przez app.js podczas budowy sceny, żeby rzut (plan.js) rysował to samo, co model: drzwi i balustrady.
export const DOOR_PLAN = [];
export const BAL_PLAN = [];
