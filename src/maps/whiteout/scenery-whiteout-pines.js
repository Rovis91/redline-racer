// Zone S01 of "whiteout": the larch forest. Behind the start the yard of the refuge and of the festival, people with their skis, the ridge above the trees; then the edge of the wood with its undergrowth, its fences and its stacks, the yards of the chapel, the barns, the sawmill and the foresters, a clearing where the deer are fed, and the lookout.
// c: the context made by scenery-whiteout.js.
(window.WHITEOUT_ZONES = window.WHITEOUT_ZONES || []).push(c => {
  const { h, put, prop, along, folk, guest, yard, strips, rnd, pick, hash, edgeAt, at, STANDS, surface, outAt, tree } = c, { PI, cos, sin, floor } = Math, BOTH = [-1, 1], n = k => floor(rnd() * k);
  const TROD = h.mat('yardWhiteout', { side: h.THREE.DoubleSide, c: 0xd8e2f0 }, 0), BARK = h.mat('yardWhiteout', { side: h.THREE.DoubleSide, c: 0xd0c4b8 }, 1); // trodden snow; snow with bark and sawdust in it
  const round = c.beside, by = c.by;

  // ---------- the start: the yard of the refuge on the right, the skiers who wait on the left ----------
  { const [x, z, ry] = round('S01_REFUGE', 2, 2); yard(x, z, 30, TROD, 0.8, ry); const m = STANDS.S01_MARQUEE; yard(m.x, m.z, 16, TROD); const q = edgeAt(at(-8), -1, 11); yard(q.x, q.z, 20, TROD, 0.5, q.way); }
  for (let k = 0; k < 9; k++) guest('S01_REFUGE', -13 + k * 3.2, 6.6 + (k % 3) * 0.7, 9, k % 2 ? 0.4 : -0.5); // on the terrace
  along(-44, 62, 3.1, [1], k => 2.6 + (k * 5 % 4) * 0.9, q => { const t = q.k % 9; t === 0 ? prop('skiRack', [], q.x, q.z, 1.5, q.way) : t === 3 ? prop('skisPlanted', [q.k % 3], q.x, q.z, 0.7, q.in) : t === 6 ? prop('bench', [], q.x, q.z, 0.9, q.in) : folk(q.x, q.z, q.in, 0.35); });
  along(-44, 66, 3.7, [-1], k => 2.5 + (k * 7 % 5) * 0.8, q => { const t = q.k % 10; t === 1 ? prop('skiRack', [], q.x, q.z, 1.5, q.way) : t === 4 ? prop('skisPlanted', [q.k % 3], q.x, q.z, 0.7, q.in) : t === 6 ? prop('sledge', [], q.x, q.z, 0.8, rnd() * 6) : t === 8 ? prop('snowHeap', [], q.x, q.z, 1.7, q.way) : folk(q.x, q.z, q.in, 0.4); });
  along(-38, 70, 18, BOTH, 1.9, q => prop('flagMast', [q.k % 3], q.x, q.z, 0.4, q.way, { gap: 0.3 })); along(-30, 60, 16, BOTH, 5.6, q => prop('lanternPost', [], q.x, q.z, 0.4, q.in)); // (the festival has its flags, the village its lanterns)
  for (const [u, v] of [[-22, 4], [21, 6], [23, 2]]) by('S01_REFUGE', u, v, 'woodpile', [], 1.7, 0); by('S01_REFUGE', -21, 9, 'sledgeKids', [1], 1.6, 1); by('S01_REFUGE', 20, 11, 'letterBox', [], 0.5);
  for (let k = 0; k < 6; k++) by('S01_MARQUEE', -9 + k * 3.6, 10.5, k % 3 === 1 ? 'cases' : 'skiRack', [], 1.5, 0); by('S01_MARQUEE', -12, 2, 'generator', [], 1.3, 1.57);
  // behind the doors of the start house: the path up to the refuge, and the wood closes the picture
  { const back = edgeAt(at(-64), 1, 0), s = back.s, O = [s.x, s.z], ring = [[-9, 8], [-3, 11], [4, 9], [10, 13], [-15, 14], [16, 9]]; yard(O[0] - s.tx * 10, O[1] - s.tz * 10, 20, TROD); for (const [a, b] of ring) { const x = O[0] - s.tx * b - s.tz * a, z = O[1] - s.tz * b + s.tx * a; n(3) ? folk(x, z, undefined, 0.5) : prop('skisPlanted', [n(3)], x, z, 0.7); } for (let k = 0; k < 90; k++) { const a = -60 + rnd() * 120, b = 26 + rnd() * 60; tree(hash(k) < 0.2 ? 'larch' : 'spruce', 12 + rnd() * 14, O[0] - s.tx * b - s.tz * a, O[1] - s.tz * b + s.tx * a); } }

  // ---------- the yards along the run: each house has its trodden snow, its wood, its tools and its people ----------
  for (const [id, r, m] of [['S01_CHAPEL', 11, 0], ['S01_BARN1', 14, 0], ['S01_LOGYARD2', 17, 1], ['S01_SAWMILL', 25, 1], ['S01_LOGYARD', 22, 1], ['S01_SAWTRUCK', 11, 1], ['S01_FORESTER', 13, 1], ['S01_BARN2', 16, 0]]) { const [x, z, ry] = round(id, 0, 3); yard(x, z, r, m ? BARK : TROD, 0.62, ry); }
  by('S01_CHAPEL', 7, 5, 'bench', [], 0.9); by('S01_CHAPEL', -6.5, 6, 'lanternLow', [], 0.4); by('S01_CHAPEL', -8, 3, 'person', [7, 'pocket'], 0.5, PI); by('S01_CHAPEL', 7.5, 9, 'person', [2, 'rest'], 0.5, 2.5); by('S01_CHAPEL', 0, -12, 'fence', [3], 0.5);
  for (const id of ['S01_BARN1', 'S01_BARN2']) { const e = STANDS[id].l / 2; for (const [u, v, r] of [[e + 1.5, 3, 0.2], [e + 2.9, 3.6, 1.4], [e + 2, 1.6, 0.8], [-e - 2, 4, 0.4], [-e - 3, 2.6, 1.9]]) by(id, u, v, 'hayBale', [], 0.6, r); by(id, e + 6, 2, 'sledge', [], 0.8, 0.5); by(id, -e - 6, 3, 'woodpile', [], 1.7); by(id, 0, STANDS[id].w / 2 + 2, 'person', [id === 'S01_BARN1' ? 3 : 1, 'shovel'], 0.6, -PI / 2); }
  for (const [u, v, a, t] of [[-23, 5, 'shovel', 0.5], [-21.4, 9.2, 'pocket', 2], [-22.9, 8.3, 'rest', 3.5], [23, 6.8, 'wave', -PI / 2], [24, 3, 'mug', 1]]) by('S01_SAWMILL', u, v, 'person', [n(6), a], 0.5, t);
  for (const [u, v, t] of [[-25, -2, 0], [-25.4, 1.8, 0], [26, -1, 1.57], [22, 10, 0.1]]) by('S01_SAWMILL', u, v, 'woodpile', [], 1.7, t); by('S01_SAWMILL', 15, 12, 'sledge', [], 0.8, 0.6); by('S01_SAWMILL', -18, 10.4, 'letterBox', [], 0.5);
  by('S01_SAWTRUCK', 8, 0, 'person', [4, 'wave'], 0.5, -PI / 2); by('S01_SAWTRUCK', -8, 1, 'sledge', [], 0.8, 0.2); by('S01_LOGYARD', 20, 2, 'person', [0, 'shovel'], 0.6, 2); by('S01_LOGYARD2', -15, 2, 'person', [5, 'pocket'], 0.5, -1);
  for (const [u, v] of [[9, 1], [9.4, -2.6], [-9, 2]]) by('S01_FORESTER', u, v, 'woodpile', [], 1.7); by('S01_FORESTER', 8, 6.4, 'laundry', [], 1.4, 0.4); by('S01_FORESTER', -3, 7.4, 'person', [1, 'mug'], 0.5, -PI / 2); by('S01_FORESTER', -9, 6, 'sledge', [], 0.8, 1);
  for (let k = 0; k < 11; k++) guest('S01_DECK', -9.5 + k * 1.9, 3.4 - (k % 3) * 1.1, 6, hash(k) - 0.5, [k % 12, pick(['cheer', 'wave', 'camera', 'phone', 'clap', 'rest'])]); // the spectators of the lookout
  by('S01_WAYSHRINE', 3.4, 0.6, 'bench', [], 0.9); by('S01_WAYSHRINE', -2.6, 1, 'lanternLow', [], 0.4); by('S01_WAYSHRINE', -5, 0, 'erratic', [1], 1, 0.4, { s: 0.16 });

  // ---------- the clearing of the deer, in the bend of the sawmill ----------
  for (const [m, sd] of [[246, -1], [668, -1]]) { const q = edgeAt(at(m), sd, 15); if (!prop('feedingRack', [1], q.x, q.z, 3.6, q.way, { away: 0 })) continue; yard(q.x, q.z, 7, TROD); for (let k = 0; k < 5; k++) { const a = k * 1.3 + m; prop('deer', [[0, 2, 4, 1, 2][k]], q.x + cos(a) * (6.5 + k), q.z + sin(a) * (6 + k), 1.1, a * 2); } for (let k = 0; k < 3; k++) { const a = k * 2 + 0.6; prop('hayBale', [], q.x + cos(a) * 4.8, q.z + sin(a) * 4.8, 0.6, a); } }

  // ---------- the edge of the wood ----------
  const bends = c.M.bends.filter(b => b[1] < 1000), inNet = (m, sd) => bends.some(([, a, b, r]) => sd === -Math.sign(r) && m > a - 18 && m < b + 24); // where a net stands already
  for (const sd of BOTH) for (let m = 78; m < 980; m += 36) if (!inNet(m, sd) && !inNet(m + 32, sd) && hash(m, sd) < 0.72) strips('fence', m, m + 32, sd, 2.3); // the fence of the pastures, by stretches
  const low = (x, z, k) => { const t = k % 13; return t < 4 ? prop('youngFir', [], x, z, 1, rnd() * 6, { s: 0.55 + rnd() * 0.75 }) : t < 7 ? prop('shrub', [], x, z, 1, rnd() * 6, { s: 0.8 + rnd() * 0.5 }) : t === 7 ? prop('stump', [], x, z, 0.7, rnd() * 6) : t === 8 ? prop('boulder', [n(4)], x, z, 1.5, rnd() * 6, { s: 0.3 + rnd() * 0.3, y: 0.1 }) : t === 9 ? prop('scree', [n(2)], x, z, 2, rnd() * 6, { s: 0.7 }) : t === 10 ? prop('snowHeap', [], x, z, 1.6, rnd() * 6) : t === 11 ? prop('deadTree', [], x, z, 0.8, rnd() * 6, { s: 0.5 + rnd() * 0.3, y: -0.2 }) : prop('stump', [], x, z, 0.7, 1); };
  along(70, 1020, 4.3, BOTH, k => 3.4 + hash(k) * 3.4, q => low(q.x, q.z, n(13))); along(72, 1020, 5.2, BOTH, k => 7.5 + hash(k, 2) * 8, q => low(q.x, q.z, n(13))); along(75, 1010, 7.1, BOTH, k => 17 + hash(k, 3) * 14, q => low(q.x, q.z, n(13)));
  along(90, 1000, 47, BOTH, k => 3.1 + k % 3, q => prop('harePrints', [], q.x, q.z, 0.3, q.way + 0.6 * (rnd() - 0.5), { y: 0.06, gap: 0.2 })); along(104, 1000, 31, BOTH, k => 8 + k % 4 * 4, q => prop('harePrints', [], q.x, q.z, 0.3, rnd() * 6, { y: 0.06 }));
  along(118, 980, 88, BOTH, 5.4, q => prop(q.k % 2 ? 'woodpile' : 'logPilePlace', [], q.x, q.z, q.k % 2 ? 1.7 : 2.9, q.in, { s: q.k % 2 ? 1 : 0.5 })); along(140, 1000, 170, BOTH, 6.5, q => prop('deer', [n(3)], q.x, q.z, 1.1, q.in + PI / 2));
  for (const [m, sd, k] of [[214, 1, 5], [436, -1, 4], [800, 1, 5], [872, -1, 4]]) along(m, m + k * 3.2, 3.2, [sd], j => 3 + j % 2 * 1.3, q => folk(q.x, q.z, q.in, 0.3)); // walkers who stopped to watch
  // the wood thins out, rocks take its place before the gate of the gorge
  along(930, 1040, 7.5, BOTH, k => 4.5 + hash(k, 5) * 5, q => prop('boulder', [q.k % 4], q.x, q.z, 2.8, rnd() * 6, { s: 0.6 + rnd() * 0.5, y: -0.1 })); along(950, 1036, 13, BOTH, 11, q => prop('crag', [q.k % 4], q.x, q.z, 4.5, rnd() * 6, { s: 0.13 + rnd() * 0.05, y: -0.5 }));
});
