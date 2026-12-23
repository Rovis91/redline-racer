// "lune", zone 2: Cratère occidental (PK 500 to 1340, 22 to 64 m, 18 m wide): the chicane between two fresh impacts (PK 500 to 800), the regolith pit of the colony (PK 850 to 960), then the hairpin round the telemetry relay (PK 1086) and the drilling camp (PK 1200).
// The western crater (Ø 545 m), its central peak and the two impacts are terrain. by(), add(), crew(), flood() are described in scenery-lune.js; shapes in shapes-lune-*.js. The meteor falls 82 m left of PK 1037 (scenery-lune-vie.js): kept clear.
(window.LUNE = window.LUNE || {}).occidental = ({ by, add, crew, flood, walk, drive, hash }) => {
  const rock = (shape, pk, sd, off, w, ht, d, ...a) => add(by(pk, sd, off, [w, d]), shape, [w, ht, d, pk, ...a]);
  add(by(520, -1, 58, [1, 1]), 'baliseLune'); add(by(640, 1, 34, [1, 1]), 'baliseLune');                  // one beacon on the rim of each fresh impact: the reason for the chicane
  for (const [pk, sd] of [[500, 1], [560, -1], [600, -1], [660, 1], [700, 1]]) { rock('rocherLune', pk, sd, 10, 12, 5, 16, 1); for (let k = 0; k < 4; k++) rock('rocherLune', pk - 12 + k * 9, sd, 8 + 16 * hash(pk, k), 2 + k, 1.2 + k * 0.6, 3 + k, 1); } // bright thrown blocks on the outside of each change of direction
  add(by(735, -1, 9, [3, 3]), 'capteurLune', [0]); crew(2, 742, -1, 9, 0.7); crew(0, 747, -1, 12, -1, 0x6fb8d8); add(by(752, -1, 15, [4, 6], 1.9), 'roverLune'); walk(715, 6, 758, 15, -1); // two geologists at the edge of the thrown blocks
  for (const pk of [860, 1000, 1220]) rock('terrasseLune', pk, 1, 70, 30, 6, 90);                         // rock terraces on the inner wall of the crater
  // the pit: the excavator at the foot of its cut face, a hauler loading, another leaving, the plant with its conveyor, heaps of spoil, fresh and old
  add(by(876, -1, 34, [12, 6], Math.PI * 0.94), 'excavatriceLune'); rock('flancLune', 876, -1, 50, 26, 9, 56); rock('tasLune', 893, -1, 40, 14, 5, 16, 1); rock('tasLune', 905, -1, 27, 11, 3.6, 12, 1); rock('tasLune', 858, -1, 30, 12, 3.4, 15); rock('tasLune', 948, -1, 26, 15, 5, 17, 1);
  add(by(872, -1, 21, [4, 8], -1.5), 'camionLune'); add(by(916, -1, 12, [4, 8], 1.45), 'camionLune'); add(by(932, -1, 20, [10, 24]), 'cribleLune'); flood(866, -1, 13, 13, 0xffd9a8, 34); flood(922, -1, 11, 13, 0xffd9a8, 34); crew(3, 884, -1, 17, 0.5); crew(0, 940, -1, 12, -0.6, 0x6fb8d8); drive(862, 15, 958, 13, -1, 3); drive(870, 24, 930, 17, -1, 5); add(by(956, -1, 13, [4, 4]), 'caissesLune', [0]);
  // the relay on the outside of the hairpin: its cabin and the great dish, the landmark of the zone, turned to the road that arrives
  add(by(1086, -1, 24, [14, 14]), 'relaisLune'); add(by(1100, -1, 40, [18, 18], 0, true), 'telescopeLune', [11, 0.75]); flood(1078, -1, 13, 11, 0xffc890, 30); crew(1, 1082, -1, 13, 1.2); add(by(1106, -1, 16, [3, 3]), 'capteurLune', [1]);
  for (const pk of [760, 900, 1040, 1260]) add(by(pk, 1, 5, [3, 3]), 'capteurLune', [pk % 3]);            // instruments on the rim, looking into the crater
  for (const pk of [800, 1180, 1300]) rock('rocherLune', pk, -1, 32, 12, 5 + pk % 4, 14);
  // the drilling camp: the derrick, its power rover, cores on their rack, two people
  add(by(1214, -1, 15, [6, 6], 0.4), 'foreuseLune'); add(by(1231, -1, 14, [4, 6], 1.7), 'roverLune'); add(by(1200, -1, 13, [4, 4]), 'caissesLune', [1]); crew(2, 1207, -1, 10, 0.9); crew(0, 1222, -1, 10, -0.6, 0x6fb8d8); flood(1196, -1, 9, 10); walk(1194, 8, 1236, 13, -1); drive(1160, 7, 1300, 17, -1); add(by(1240, -1, 8, [1, 1]), 'fanionLune');
};
