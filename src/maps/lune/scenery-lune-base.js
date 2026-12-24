// "lune", zone 1: Base lunaire (the last 450 m of the lap and the first 500 m, 18 to 22 m; road 22 m wide round the line). The start is in the middle of a 300 m straight, inside the start airlock: a hall of four 40 m bays
// over the road, from 50 m before the line to 110 m after it, a door frame at each end (the doors do not move). Out of it, the habitat dome on the outside of the first bend.
// by(), add(), crew(), flood(), walk() and drive() are described in scenery-lune.js; shapes in shapes-lune-base.js and shapes-lune-site.js. The lane of the freight crawler (scenery-lune-vie.js) runs 26.5 m from the wall on the left, PK 237 to 438: kept clear.
(window.LUNE = window.LUNE || {}).base = ({ by, add, at, LAP, crew, flood, walk, drive }) => {
  const module = (pk, sd, off, n, soft = 0, mound = 0, L = 26, r = 4.5) => add(by(pk, sd, off, [r * 2.6, L], 0, true), 'moduleLune', [L, r, n, soft, mound]), tube = (pk, sd, off, L) => add(by(pk, sd, off, [11.7, L], 0, true), 'boyauLune', [L, 1.2]);
  for (const [k, pk] of [LAP - 30, 10, 50, 90].entries()) { add(by(pk, 0), 'sasLune'); add(by(pk, 0), 'dehorsSasLune', [28, 14, 40, k]); } // the hall, and what it shows outside
  for (const pk of [LAP - 52, 112]) add(by(pk, 0), 'portiqueLune', [24, 14, 'amber']);          // the frames of its two doors
  add(by(200, 1, 26, [70, 70], 0, true), 'domeLune', [35, 30]);                                 // hero, dead ahead when leaving the hall: on the outside of the first bend, where the technical plan draws it
  add(by(735, -1, 24, [46, 46], 0, true), 'serreDomeLune', [23, 20]);                           // the greenhouse dome, smaller, its violet light: on the level plain past the chicane (behind the habitat dome the ground falls 30 m, it could not be seen)
  // modules along the road on both sides and on the way in, rigid and inflatable by turns, joined by their docking tubes (none on the crater side past the dome: the ground falls away there)
  module(150, 1, 10, 1, 0, 1); module(160, -1, 12, 2, 0, 1); module(215, -1, 12, 3, 1); tube(187.5, -1, 12, 28); module(345, -1, 14, 5, 1, 1); module(LAP - 130, 1, 12, 8, 1); module(LAP - 85, 1, 12, 9, 0, 1); tube(LAP - 107.5, 1, 12, 18);
  add(by(135, -1, 34, [10, 10]), 'tourLune'); add(by(265, -1, 40, [50, 70]), 'hangarLune'); add(by(230, 1, 120, [4, 4]), 'antenneLune'); add(by(LAP - 110, -1, 14, [30, 50]), 'entrepotLune');
  for (const pk of [400, 455]) add(by(pk, -1, 32, [50, 50]), 'champSolaireLune');               // solar fields, set back from the trajectory
  for (const pk of [385, 405, 425]) { const grp = by(pk, 1, 16, [8, 8], 0, true); grp.position.y = Math.max(grp.position.y, at(pk).y - 1); add(grp, 'citerneLune', [4, 7 + (pk === 405 ? 1.5 : 0)]); } // fluid tanks, their base 1 m under road level (the ground falls away there: standing on it, only their tops showed over the bank)
  { const grp = by(60, -1, 60, [40, 40]); add(grp, 'padLune'); add(grp, 'landerLune', [], [0, 0.6, 0]); add(by(92, -1, 50), 'caissesLune', [1]); }       // the landing pad beside the hall, a descent craft standing on it
  add(by(180, -1, 30, [3, 40]), 'tuyauLune'); add(by(300, 1, 8, [3, 40]), 'tuyauLune'); add(by(LAP - 180, 1, 8, [3, 40]), 'tuyauLune'); // pipe runs between the buildings
  add(by(350, 1, 30, [4, 4]), 'antenneLune', [24]); for (const pk of [440, 480]) add(by(pk, 1, 10, [3, 3]), 'capteurLune', [pk % 3]);
  for (let pk = 130; pk <= 490; pk += 40) for (const sd of [-1, 1]) add(by(pk, sd, 1.5, [1, 1]), 'baliseLune', [3.5]); // orange beacons behind the bank: they stop where the rock takes over
  // work going on: each group has its lamp. Loading in front of the hangar, the radiators and the stores of the inflatable module, somebody coming back from the solar field, the way in with its rovers
  flood(128, -1, 7, 10); flood(238, -1, 9, 12); flood(305, -1, 7, 10, 0xffd9a8); flood(372, -1, 8, 11); flood(262, 1, 7, 11); flood(LAP - 160, 1, 8, 11, 0xffd9a8); flood(LAP - 72, -1, 6, 11);
  add(by(252, -1, 12, [6, 6], 1.2), 'camionLune'); add(by(276, -1, 14, [6, 4]), 'caissesLune', [0]); add(by(312, -1, 13, [8, 8], -0.4), 'grueLune');
  add(by(374, -1, 12, [2, 16]), 'radiateurLune', [5]); add(by(320, -1, 21, [6, 6], 2), 'roverLune'); crew(2, 396, -1, 14, 1); add(by(430, -1, 17, [4, 4]), 'caissesLune', [1]); walk(376, 11, 455, 24, -1); drive(330, 20, 470, 18, -1);
  add(by(283, 1, 13, [4, 6], 0.3), 'roverLune'); walk(236, 7, 300, 13, 1); add(by(438, 1, 9, [1, 1]), 'fanionLune'); add(by(366, 1, 10, [4, 4]), 'caissesLune', [0]);
  add(by(LAP - 158, 1, 14, [4, 6], 1.4), 'roverLune'); add(by(LAP - 150, -1, 14, [6, 6], 0.5), 'camionLune'); add(by(LAP - 66, -1, 9, [4, 4]), 'caissesLune', [1]); drive(LAP - 215, 9, LAP - 140, 10, -1);
  for (const pk of [LAP - 215, LAP - 245]) add(by(pk, 1, 15, [12, 18], 0, true), 'abriLune', [18]); add(by(LAP - 232, -1, 18, [12, 18], 0, true), 'abriLune', [20]); flood(LAP - 230, 1, 7, 10); walk(LAP - 250, 10, LAP - 190, 10, 1); // the shelters under regolith, the first houses met on the way in
};
