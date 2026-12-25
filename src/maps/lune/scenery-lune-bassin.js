// "lune", zone 5: Bassin sud (PK 3960 to the base, 18 m wide): out of the tunnel on the basin floor (-28 m), the ramp up its wall (about 8 %), the rim (20 m), the maintenance area, then the base. The basin (Ø 444 m) and the satellite impact are terrain.
// by(), add(), flood() are described in scenery-lune.js. The maintenance rover drives off along the left, 14 m from the wall, PK LAP - 425 to LAP - 365 (scenery-lune-vie.js): kept clear.
(window.LUNE = window.LUNE || {}).bassin = ({ by, add, LAP, flood, walk, drive, hash }) => {
  for (const pk of [LAP - 1080, LAP - 880]) add(by(pk, -1, 30, [30, 80]), 'terrasseLune', [30, 8, 80, pk]);       // steps of the basin wall, above the ramp
  for (const pk of [LAP - 1280, LAP - 750, LAP - 580]) add(by(pk, -1, 30, [12, 14]), 'rocherLune', [12, 6, 14, pk]);
  for (let k = 0; k < 14; k++) add(by(LAP - 1250 + k * 34, -1, 8 + 16 * hash(k, 3), [4, 4]), 'rocherLune', [1.5 + 3 * hash(k, 4) | 0 || 1, 1.4, 2 + (k % 3), k, k % 3 ? 0 : 1]); // what has rolled down to the foot of the wall
  // the supply post at the mouth of the tunnel: tanks and crates, a crane at work; higher up, a shelter (no people beside the road, on any map: the author's request)
  add(by(LAP - 1205, 1, 14, [8, 8], 0.6), 'grueLune'); add(by(LAP - 1222, 1, 11, [4, 4]), 'caissesLune', [0]); add(by(LAP - 1188, 1, 12, [4, 4]), 'caissesLune', [1]); flood(LAP - 1214, 1, 8, 11, 0xffd9a8, 32); drive(LAP - 1240, 7, LAP - 1160, 8, 1, 2);
  add(by(LAP - 985, 1, 13, [12, 18], 0, true), 'abriLune', [18]); add(by(LAP - 960, 1, 12, [4, 6], 1.5), 'roverLune'); flood(LAP - 1000, 1, 8, 10); walk(LAP - 1000, 8, LAP - 955, 10, 1);
  add(by(LAP - 800, -1, 13, [4, 8], 1.5), 'camionLune'); add(by(LAP - 640, 1, 14, [16, 16]), 'champSolaireLune', [17, 21]); add(by(LAP - 660, 1, 9, [1, 1]), 'fanionLune'); flood(LAP - 655, 1, 7, 10);
  add(by(LAP - 470, -1, 26, [26, 40]), 'garageLune'); add(by(LAP - 425, -1, 14, [4, 7]), 'roverLune'); add(by(LAP - 515, -1, 30, [8, 8], 0, true), 'citerneLune', [4, 7]); add(by(LAP - 528, -1, 26, [6, 6], 0, true), 'citerneLune', [2.6, 5]); // maintenance area, south-west, off the track
  add(by(LAP - 489, -1, 11, [4, 6], 1.3), 'roverLune'); add(by(LAP - 503, -1, 12, [4, 8], 1.7), 'camionLune'); add(by(LAP - 447, -1, 13, [6, 4]), 'caissesLune', [0]); flood(LAP - 495, -1, 7, 11); flood(LAP - 440, -1, 7, 11, 0xffd9a8); drive(LAP - 540, 8, LAP - 420, 9, -1, 2);
  for (const pk of [LAP - 1150, LAP - 1060, LAP - 700]) add(by(pk, 1, 5, [3, 3]), 'capteurLune', [pk % 3]);                                    // instruments along the ramp, on the basin side
  add(by(LAP - 430, -1, 60, [40, 40]), 'champSolaireLune', [40, 30]); add(by(LAP - 550, -1, 12, [3, 40]), 'tuyauLune', [36]); add(by(LAP - 400, 1, 16, [4, 4]), 'antenneLune', [20]); // the maintenance area has its own solar field, pipes and mast
  add(by(LAP - 330, 1, 14, [2, 16]), 'radiateurLune', [4]); add(by(LAP - 345, 1, 20, [12, 26], 0, true), 'moduleLune', [18, 3.6, 6, 0, 1]); flood(LAP - 322, 1, 7, 10, 0xffd9a8);
  for (let pk = LAP - 560; pk < LAP - 160; pk += 80) for (const sd of [-1, 1]) add(by(pk, sd, 1.5, [1, 1]), 'baliseLune', [3.5]);    // the beacons return with the garage
};
