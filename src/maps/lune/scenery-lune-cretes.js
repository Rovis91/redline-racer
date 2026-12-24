// "lune", zone 3: La crête (PK 1340 to 3080, 63 to 70 m, 18 m wide): a winding ridge that goes round the great eastern crater by the north, six bends between rocky flanks (PK 1340 to 2600),
// a tight right-hand hairpin at its top (PK 2700), then a 220 m run-up to the rim, raised 3 m at its end (M.jumps): the lip. The run-up, the centre of the crater and the tunnel are on one line.
// Along it, one human thing at a time: the old probe (PK 1484), the rille on the left (PK 1395 to 1770), the radio telescope in its crater (PK 1905), the shelter being printed (PK 2160), an old descent craft (PK 2400); between them, five lone silhouettes, one per stretch.
// by(), add(), stand(), crew(), flood() are described in scenery-lune.js; shapes in shapes-lune-*.js.
(window.LUNE = window.LUNE || {}).cretes = ({ by, add, stand, sit, at, lip, RAD, MAT, crew, flood, walk, drive, hash }) => {
  // a tall flank on the outside of each bend, 30 m back, a low pale crest on the inside: nothing hides the next change of direction. None over the rille nor the telescope
  for (let pk = 1420, k = 0; pk < 2600; pk += 150, k++) { const out = at(pk).k > 0 ? -1 : 1, keep = (q, sd, w) => !(sd < 0 && q > 1370 && q < 1990); if (keep(pk, out)) add(by(pk, out, 30, [30, 60]), 'flancLune', [30, 14 + k % 3 * 5, 60, k]); if (keep(pk + 40, -out)) add(by(pk + 40, -out, 45, [20, 40]), 'terrasseLune', [22, 6, 44, k + 20]);
    for (let j = 0; j < 5; j++) if (keep(pk, out)) add(by(pk - 24 + j * 11, out, 19 + 9 * hash(k, j), [3, 3]), 'rocherLune', [1.5 + j * 0.8, 1 + j * 0.5, 2 + j * 0.7, j + k, j % 2]); } // blocks fallen from the flank at its foot
  // the museum piece: the first machine that ever landed here, fenced, lit from below; two visitors, their rover
  add(by(1484, -1, 9, [9, 9]), 'enclosLune', [4]); add(by(1484, -1, 9, [9, 9], 0.5), 'sondeLune'); crew(0, 1475, -1, 9, 0.2); crew(3, 1477.5, -1, 11, -0.4, 0x6fb8d8); add(by(1500, -1, 10, [4, 6], 1.6), 'roverLune'); walk(1462, 6, 1496, 12, -1); drive(1434, 7, 1534, 10, -1); flood(1468, -1, 8, 8, 0xffd9a8, 24);
  // the radio telescope: the bowl hung in its crater, its rim 1.5 m under the road, on the crest of its crater, its three masts, a control cabin on the rim, a service path
  add(stand(RAD[0], RAD[1], 0.4, at(1905).y - 1.5), 'radioLune', [27, 9]); add(by(1868, -1, 13, [9, 9]), 'relaisLune'); flood(1880, -1, 10, 11); crew(0, 1874, -1, 9, 0.8); crew(1, 1890, -1, 12, 1.5, 0x6fb8d8); walk(1862, 8, 1925, 14, -1); add(by(1935, -1, 9, [3, 3]), 'capteurLune', [1]);
  // the shelter being printed: the robot lays the layers, the regolith comes by hauler; a finished one beside it shows what it will be
  add(by(2160, 1, 16, [13, 13]), 'chantierLune', [6]); add(by(2175, 1, 17, [5, 5], -1.5), 'imprimanteLune'); add(by(2130, 1, 15, [12, 16], 0, true), 'abriLune', [16]); add(by(2194, 1, 15, [4, 8], 1.4), 'camionLune'); add(by(2204, 1, 24, [12, 12]), 'tasLune', [12, 3.6, 13, 5, 1]); flood(2148, 1, 10, 12, 0xffd9a8, 32); flood(2184, 1, 9, 11, 0xffd9a8, 28); crew(3, 2150, 1, 11, 0.5); crew(2, 2168, 1, 10, -0.7, 0x6fb8d8); drive(2120, 9, 2215, 12, 1, 2);
  // the first descent craft, left where it landed, a pennant, old boot prints
  add(by(2400, -1, 17, [10, 10], 0.5), 'landerLune'); add(by(2388, -1, 11, [1, 1]), 'fanionLune'); walk(2380, 9, 2418, 16, -1); walk(2386, 14, 2402, 12, -1); add(by(2412, -1, 12, [3, 3]), 'capteurLune', [0]);
  // between them, one silhouette per stretch, alone on the plain: the launcher stage that fell (PK 1768), a line of listening dishes (PK 2055), the memorial of the first crew (PK 2318), the freight launcher (PK 2600), the watch tower of the jump (PK 2850)
  add(by(1768, 1, 12, [26, 9], 1.25), 'etageLune'); flood(1750, 1, 14, 9, 0xffd9a8, 28); add(by(1756, 1, 24, [4, 6], 0.4), 'roverLune'); crew(0, 1758, 1, 17, 0.4);
  for (const [k, pk] of [2030, 2058, 2086].entries()) add(by(pk, -1, 15 + k * 3, [10, 10], 0, true), 'telescopeLune', [7, 0.62]); flood(2016, -1, 9, 10, 0xffffff, 30);
  add(by(2318, 1, 12, [19, 19]), 'memorialLune'); flood(2300, 1, 12, 8, 0xffd9a8, 26); crew(0, 2307, 1, 12, 0.3, 0x6fb8d8); walk(2292, 9, 2312, 14, 1);
  add(by(2600, -1, 22, [8, 100]), 'lanceurLune'); flood(2570, -1, 13, 12); add(by(2640, -1, 14, [4, 8], 1.5), 'camionLune');
  add(by(2850, 1, 15, [10, 10]), 'tourLune'); flood(2836, 1, 10, 9, 0xffd9a8, 26); crew(1, 2842, 1, 10, 1.2);
  add(by(2740, -1, 20, [4, 4]), 'antenneLune', [30]); flood(2718, -1, 12, 10, 0xffc890, 28);   // the hairpin: the link antenna on its outside, the landmark of the turn
  for (const pk of [2680, 2800]) add(by(pk, -1, 12, [16, 20]), 'terrasseLune', [16, 7, 24, pk]); // nothing on the axis after it: the crater fills the view
  for (const [pk, sd] of [[1500, 1], [1760, 1], [1950, 1], [2230, -1], [2420, 1]]) add(by(pk, sd, 6, [3, 3]), 'capteurLune', [pk % 3]);   // instrument stations left along the ridge, close behind the bank
  for (const pk of [1650, 2100, 2550]) for (const sd of [-1, 1]) add(by(pk, sd, 1.5, [1, 1]), 'baliseLune', [3.5]);                 // a pair of beacons at three crests of the ridge
  for (const sd of [-1, 1]) add(sit(lip, 0, sd * 15), 'antenneLune', [22]);                                                        // two lattice masts frame the run-up, 60 m before the rim: the gate of the jump
  add(stand(-310, 2230, Math.atan2(918, -2859), 480), 'terreLune', [125], [0, 0, 0], MAT.earth); // the Earth, dead ahead of the jump, above the far rim: a small lit disc, 3 km beyond the lip
};
