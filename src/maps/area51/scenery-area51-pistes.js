// "area51", zone 5: Pistes d'essai (from the main gate: controlled crossing of the west runway end, parallel taxiway, west connector, runway A sprint, angled exit, tight right onto the apron). Real scenery (V2).
// The placers are described in scenery-area51.js; the shapes are in shapes-area51-airfield.js, -radio.js, -perimetre.js, -sculpt.js and -hall.js.
// Bands from north to south, as on a real base: dry lake, runway B, runway A (two runways of the same size, 1200 × 60 m, 260 m apart), parallel taxiway (305 m from the axis of A), apron, then the hangar row.
// Runways, taxiway and apron are tied by connectors: three between the runways, five between runway A and the taxiway; the apron touches the taxiway along its whole length.
// On runway A the race road is the runway itself, full width, without guardrail: nothing marks an edge. The race uses the airfield the way a landing aircraft does:
// taxiway, 90° connector, runway, angled exit back to the taxiway, apron. Nothing tall stands inside the runway strips: radars and aerials are beyond them.
(window.AREA51 = window.AREA51 || {}).pistes = ({ h, S, k, near, kit, THREE, MAT, set, put, people, pools, side, along, surf, inside, pk, BLOCS, RUNWAY }) => {
  const JZ = 306, line = (m, x, z, wx, dz) => surf(m, x, z, wx, dz, -0.12, 0.08); // paint: 8 cm above its slab, still under the roadway
  // paved surfaces, their top 0.2 m under the roadway (the road lies flush on them): runways and taxiways in the tone of the roadway, the apron lighter. Beyond the terrain the playa goes on to the far range as one slab
  surf('playa', 1500, -900, 4400, 1500, -0.7, 1);
  surf('piste', 1700, 380, 1200, 60); surf('piste', 1700, 120, 1200, 60); for (const x of [1130, 1700, 2270]) surf('piste', x, 250, 23, 200);
  surf('piste', 1700, 685, 1200, 23); for (const x of [1130, 1310, 1610, 1850, 2270]) surf('piste', x, 541.5, 23, 263);
  surf('tarmac', 1850, 759.5, 900, 125);                                                       // the apron, from the taxiway to the hangar doors: it carries the start line
  // markings. Runway B: threshold bars at both ends, centreline dashes. Runway A: east threshold, and in the west a displaced threshold (yellow bars) where the road crosses. Yellow centrelines on taxiway, connectors and apron
  for (const [x, z] of [[1125, 120], [2275, 120], [2275, 380]]) for (let j = -5; j <= 5; j++) line('paintW', x, z + j * 4.8, 30, 1.8);
  for (let x = 1230; x < 2200; x += 60) line('paintW', x, 120, 30, 0.9);
  for (const x of [1140, 1200, 1260]) line('yellow', x, 380, 3, 44);
  for (let j = -5; j <= 5; j++) if (j) line('paintW', 1116, 380 + j * 4.8, 30, 1.8); for (const sd of [-1, 1]) line('paintW', 1200, 380 + sd * 28.5, 200, 0.9); // A's own threshold keys and edge lines, west of where the road joins it: what the descent looks at
  surf('piste', 1770, JZ, 1080, 44, -0.17); for (const sd of [-1, 1]) surf('paintW', 1770, JZ + sd * 20.5, 1080, 0.9, -0.09, 0.08); for (let x = 1500; x < 2300; x += 60) surf('paintW', x, JZ, 30, 0.9, -0.09, 0.08); // the test strip, between the two runways: the show of scenery-area51-vie.js
  line('yellow', 1700, 685, 1200, 0.5); for (const x of [1130, 1310, 1610, 1850, 2270]) line('yellow', x, 541.5, 0.5, 263); for (const x of [1130, 1700, 2270]) line('yellow', x, 250, 0.5, 200);
  line('yellow', 1850, 699, 900, 0.6); for (const x of [2040, 2180]) line('yellow', x, 762, 0.6, 126);
  // approach lighting of runway A. The road comes down its axis: from the depot to the bend each bar is cut in two halves that flank the road on 4 m posts, the car runs between them down to the last full bar before the threshold
  set('rampeArea51', 1075, 380); for (let x = 800; x < 960; x += 40) for (const sd of [-1, 1]) side('rampeArea51', pk(x, 380), sd, 3, 7, { a: [14, 4] }).rotation.y += Math.PI / 2;
  for (const x of [1070, 1010, 950, 820, 760]) set('rampeArea51', x, 120);                      // and those of runway B (none where the access road passes)
  // Airfield lighting, static and lit (blue hour: the field is on). The colours are the real code, which is what makes a strip of tarmac read as a runway:
  // white edge lights every 30 m, amber on the last 600 m; a green bar across each threshold and a red one across each end; white lights on the centreline of A every 15 m, as far as the turn-off;
  // blue edge lights every 20 m on the taxiway and the connectors; a PAPI beside A's touchdown zone.
  // Runway lights are inset in the dark pavement, flush (the race drives over them), each with its pool of light on the tarmac (a soft additive disc: it shows on the dark surface, it would not on the pale gravel).
  // Edge and threshold lights, outside the edge line, also carry a small upright glare facing along the runway: lying flat, a lamp 100 m ahead is less than a pixel high at 270 lines and the row would vanish;
  // upright, the two rows hold to the far end, and from the descent, 600 m away, they are what draws the runway. None over the centreline: nothing stands in the car's path. Taxiway lights are raised, on the gravel
  const clear = (x, z, m = 0.6) => { const s = S[near(h, x * k, z * k)]; return Math.hypot(s.x - x * k, s.z - z * k) > s.w + m; }, skins = {}, lit = c => skins[c] = skins[c] || { ...MAT, feu: MAT[c] };
  const HEX = { neon: '#fff2d0', sodium: '#ffb85a', green: '#58f09a', fire: '#ff2030', pool: '#4fb8ff' };
  const halo = (c, x, y, z, r, up) => pools([[HEX[c], x, y, z, r, up ? 1 : 0]]);
  const flush = {}, plate = c => { if (flush[c]) return flush[c]; const feu = h.mat('lampObj', { emis: 1, c: new THREE.Color(HEX[c]).getHex(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); feu.userData.family = 'plate'; return flush[c] = { feu }; }; // the roadway is laid with a depth offset: a flush lamp needs a stronger one, or the road hides it at a distance
  const inset = (c, x, z, r = 2.6, ry = 0, up = 0) => { const y = clear(x, z, 0) ? -0.2 : 0; set('feuAxeArea51', x, z, { y: y + 0.01, ry, skin: plate(c) }); halo(c, x, y + 0.04, z, r); if (up) halo(c, x, y + up * 0.8, z, up, 1); }; // on the slab (0.2 m under the roadway) or on the roadway where the race uses it
  const feu = (c, x, z) => { if (clear(x, z)) { set('feuPisteArea51', x, z, { y: -0.6, skin: lit(c) }); halo(c, x, -0.5, z, 2.2); } };
  for (const z of [380, 120]) { for (let x = 1115; x <= 2290; x += 30) for (const sd of [-1, 1]) inset(x > 1700 ? 'sodium' : 'neon', x, z + sd * 29.3, 2.4, 0, 1.2); for (let j = -6; j <= 6; j++) { inset('green', 1103, z + j * 4.4, 2.6, Math.PI / 2, 1.2); inset('fire', 2297, z + j * 4.4, 2.6, Math.PI / 2, 1.2); } }
  for (let x = 1122; x < 1850; x += 15) inset('neon', x, 380, 1.8); // the centreline lights stop where the race turns off: beyond, they led the eye straight on
  for (let x = 1120; x <= 2290; x += 20) for (const sd of [-1, 1]) feu('pool', x, 685 + sd * 12.3);
  for (const [X, z0, z1] of [[1130, 420, 665], [1310, 420, 665], [1610, 420, 665], [1850, 420, 665], [2270, 420, 665], [1130, 160, 340], [1700, 160, 340], [2270, 160, 340]]) for (let z = z0; z <= z1; z += 20) if (Math.abs(z - JZ) > 24 || X < 1200) for (const sd of [-1, 1]) feu('pool', X + sd * 12.3, z);
  for (let x = 1240; x <= 2300; x += 60) for (const sd of [-1, 1]) { set('feuAxeArea51', x, JZ + sd * 21.4, { y: -0.16, skin: plate('neon') }); halo('neon', x, -0.08, JZ + sd * 21.4, 2.4); halo('neon', x, 0.8, JZ + sd * 21.4, 1.2, 1); }
  set('papiArea51', 1470, 338, { y: -0.6, ry: -Math.PI / 2 });
  for (const [x, z] of [[1040, 470]]) for (const sd of [-1, 1]) side('barriereArea51', pk(x, z), sd, 0.6, 0.5); // the road passes the runway end under control: raised barrier arms
  set('aiguilleArea51', 2040, 120, { y: -0.2, s: 2, ry: Math.PI / 2 });                                 // a prototype lined up on runway B, far from the race
  set('tourArea51', 1480, 800);                                                                // mid-field, on the hangar line: it sees both thresholds and the apron
  set('shedArea51', 1400, 775, { a: [44, 9, 26], skin: { ...MAT, tin: MAT.red } }); for (const [x, ry] of [[1385, 1.57], [1398, 1.5]]) set('citerneArea51', x, 748, { y: -0.2, ry, s: 1.3, a: [0xc8402c] }); // fire station, on the apron edge, a straight run to the taxiway
  for (let x = 1500; x < 2290; x += 152) set('mastLighting', x, 703, { s: 0.75 });             // apron light masts (26 m), between apron and taxiway
  // fuel farm at the end of the apron, off the hangar line, behind a low wall; the tankers come in by their own gate and never cross the flight line
  for (const [x, z] of [[2440, 820], [2490, 820], [2440, 875], [2490, 875]]) set('reservoirArea51', x, z, { a: [12, 10] });
  surf('concrete', 2465, 780, 120, 2, null, 4); set('gueriteArea51', 2570, 752); set('barriereArea51', 2578, 762, { a: [8, 0.1], ry: Math.PI / 2 }); put([['citerneArea51', 2465, 800, 0, { s: 1.25 }], ['citerneArea51', 2412, 790, 0.3, { s: 1.25, a: [0xc8a860] }], ['citerneArea51', 2330, 752, 1.4, { y: -0.2, s: 1.25 }]]);
  set('radarArea51', 2050, 590); set('radarArea51', 1450, 580); set('glideArea51', 1390, 545);  // 200 m off the axis, one radar per landing direction
  // what stands on the flats between the strips, low and far from the axes: a helicopter on its painted pad, taxi boards at each connector, a rescue crew that watches the runway, a row of parked patrol cars at the foot of the tower
  surf('tarmac', 1500, 590, 40, 40, -0.35, 1); for (const sd of [-1, 1]) { surf('paintW', 1500 + sd * 6, 590, 1.6, 18, -0.3, 0.08); surf('yellow', 1500, 590 + sd * 18, 36, 0.6, -0.3, 0.08); surf('yellow', 1500 + sd * 18, 590, 0.6, 36, -0.3, 0.08); } surf('paintW', 1500, 590, 12, 1.6, -0.3, 0.08);
  put([['helicoArea51', 1500, 590, 2.6, { y: -0.35, s: 1.25 }], ['patrouilleArea51', 1524, 604, 0.4, { s: 1.15 }], ['patrouilleArea51', 1905, 452, 2.2, { s: 1.15, a: [0xd8b040] }], ['citerneArea51', 1590, 446, 0.2, { s: 1.3, a: [0xc8402c] }], ...[0, 1, 2, 3].map(i => ['patrouilleArea51', 1504 + i * 7, 786, 1.57, { y: -0.2, s: 1.15, a: [[0x8a8468, 0xd8dcd8, 0x5a6472][i % 3]] }]),
    ...[[1294, 420, 8], [1328, 660, 9], [1594, 440, 8], [1626, 660, 9], [1834, 440, 9], [1866, 660, 8], [1146, 660, 8], [2254, 660, 9]].map(([x, z, c]) => ['plaqueArea51', x, z, z < 500 ? Math.PI : 0, { y: -0.6, a: [c], s: 1.3 }])]);
  people([['guard', 1492, 602, 0.6], ['tech', 1508, 600, 2], ['look', 1902, 446, 1.6], ['tech', 1908, 446, 1.6], ['look', 1584, 440, 1.6], ['suit', 1596, 440, 1.6], ['guard', 1470, 778, 1.6, { y: -0.2 }]]);
  // beside runway A and its connector, low and off the strip: a substation and an arrowhead waiting on its pad along the connector, two alert jets with their crew north of the runway, an airframe that ran off it and the crew sent for it, a tracking team on the south side
  const pad = (x, z, w, d) => { surf('tarmac', x, z, w, d, -0.35, 1); for (const e of [-1, 1]) { surf('yellow', x, z + e * (d / 2 - 1), w - 2, 0.5, -0.3, 0.08); surf('yellow', x + e * (w / 2 - 1), z, 0.5, d - 2, -0.3, 0.08); } }, PAD = { y: -0.35, s: 1.3 };
  for (const [x, z] of [[1368, 484], [1592, 239], [1632, 239], [1755, 243]]) pad(x, z, 32, 34);
  put([['transfoArea51', 1258, 502, Math.PI / 2, {}], ['groupeArea51', 1262, 478, 1.57, {}], ['flecheArea51', 1368, 484, Math.PI / 2, PAD], ['tracteurArea51', 1352, 474, 0.4, PAD], ['flecheArea51', 1592, 239, Math.PI, PAD], ['flecheArea51', 1632, 239, Math.PI, PAD], ['groupeSolArea51', 1612, 247, 0.4, PAD], ['escabeauArea51', 1600, 251, 0, PAD], ['aiguilleArea51', 1755, 243, Math.PI, { y: -0.35, s: 1.1 }], ['citerneArea51', 1782, 247, 1.4, { s: 1.25 }],
    ['carcasseArea51', 1910, 251, 0.7, { tip: [0.05, 0.16], dy: 0.3, s: 1.5 }], ['citerneArea51', 1884, 255, 0.3, { s: 1.3, a: [0xc8402c] }], ['patrouilleArea51', 1932, 259, 2.4, { s: 1.15 }], ['projecteurArea51', 1894, 263, 0.6, {}], ['projecteurArea51', 1926, 267, 2.2, {}],
    ['tenteArea51', 1700, 452, 0, { s: 1.2 }], ['lunetteArea51', 1688, 440, 2.4, { s: 1.4 }], ['caissesArea51', 1710, 442, 0.5, { s: 1.3 }], ['convoiArea51', 1940, 456, 1.4, {}], ['caissesArea51', 1926, 446, 0.3, { s: 1.3 }]]);
  people([['tech', 1604, 255, 1.2], ['guard', 1614, 261, -1.4], ['tech', 1898, 257, 0.6], ['suit', 1904, 261, 1.2], ['look', 1694, 436, 1.6], ['coat', 1704, 438, 1.6]]);
  // what the road goes round on the airfield: the localizer aerial at the taxiway end, the windsock at the angled exit, the blast fence of the fuel-truck stand at the last right
  const round = (shape, x, z, off, half) => side(shape, pk(x, z), inside(pk(x, z)), off, half); round('localizerArea51', 1065, 625, 8, 1); round('mancheArea51', 2030, 440, 8, 0.5); round('pareSouffleArea51', 2285, 715, 6, 2);
  // the bends are drawn in the language of the base. Outside: anti-ram concrete blocks with hazard ends, on the line of the guardrail they replace (scenery-area51.js leaves the rail out there).
  // Inside, on the runway, where nothing else marks an edge: red and white trestles with a cone between two, from the turn-in to the apex and from the apex of the exit to its end
  for (const [a, b, sd] of BLOCS) along('blocBetonArea51', pk(...a), pk(...b), sd, 0, 1, 10);
  const [r0, r1] = RUNWAY.map(p => pk(...p)); for (const [a, b] of [[r0, r0 + 78], [r1 - 96, r1]]) for (let p = a + 3, n = 0; p < b; p += 6, n++) n % 2 ? side('cylArea51', p, 1, 0.5, 0.4, { a: [0.4, 1, 6, 0.25], skin: MAT.amber }) : side('chevaletArea51', p, 1, 0.5, 0.2);
  // braking zone F1, down the exit: announcing boards on both sides, off the roadway
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) side('panneauArea51', pk(2250, 660) - 300 + i * 100, sd, 3, 2, { keep: 1, a: [i, 4, 2] });
  return { halo51: (c, x, z) => inset(c, x, z, 1.6) };
};
