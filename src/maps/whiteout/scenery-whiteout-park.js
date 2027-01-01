// Zone S04 of "whiteout": the snowpark and its festival. The riders' village at the gate, the public sitting on the low deck of the half-pipe, the stand, the stage and the tents behind it, the quarter pipe, the yard of the shapers, the giant skis, the deck of the bar, and the wood that closes the sides; then the last stalls, where the village begins.
// c: the context made by scenery-whiteout.js. Beside the pipe the first six metres stay low and thin (the camera flies there), and nothing there is lime: lime is the strip on the lip.
(window.WHITEOUT_ZONES = window.WHITEOUT_ZONES || []).push(c => {
  const { h, M, put, prop, along, folk, guest, yard, strips, by, beside, seats, customers, garland, cord, deck, rnd, pick, hash, edgeAt, at, STANDS, surface, tree, outAt, take } = c, { PI, cos, sin, floor } = Math, BOTH = [-1, 1], n = k => floor(rnd() * k), [P0, P1] = M.pipe;
  const TROD = h.mat('yardWhiteout', { side: h.THREE.DoubleSide, c: 0xd2dcec }, 0), round = (id, r, v = 4, e = 0.7) => { const [x, z, ry] = beside(id, 0, v); yard(x, z, r, TROD, e, ry); }, bends = M.bends.filter(b => b[1] > 3200), inNet = (m, sd) => bends.some(([, a, b, r]) => sd === -Math.sign(r) && m > a - 18 && m < b + 24);
  // a generator, its crate, and the cable to what it feeds
  const power = (id, u, v, u1, v1) => { if (by(id, u, v, 'generator', [], 1.3, 0.3)) cord(beside(id, u, v), beside(id, u1, v1)); };

  // ---------- the gate and the riders' village ----------
  for (const [id, r] of [['S04_CONTAINERS', 27], ['S04_HALL', 22]]) round(id, r, 7, 0.5); power('S04_CONTAINERS', -25, 4, -21, 1); power('S04_HALL', 20, 6, 15, 4);
  for (let k = 0; k < 15; k++) { const u = -21 + k * 3, v = 6.4 + k % 3 * 1.1; k % 5 === 1 ? by('S04_CONTAINERS', u, v, 'skiRack', [], 1.5) : k % 5 === 3 ? by('S04_CONTAINERS', u, v, 'skisPlanted', [k % 3], 0.7) : folk(...beside('S04_CONTAINERS', u, v), 0.45); }
  for (let k = 0; k < 11; k++) { const u = -15 + k * 3, v = 12.4 + k % 2 * 1.6; k % 4 === 2 ? by('S04_HALL', u, v, 'bench', [], 0.9) : folk(...beside('S04_HALL', u, v), 0.5); } by('S04_HALL', 14, 12.6, 'cases', [], 1.2); by('S04_HALL', -17, 13, 'sledgeKids', [1], 1.7, 0.4);
  { const s = STANDS.S04_GATE; for (const e of BOTH) { const q = edgeAt(at(3282), e, 5); for (const [u, v] of [[-3, 0], [-1, 1.6], [2, 0.4], [3.6, 2]]) folk(q.x + cos(q.way) * u + sin(q.way) * v * e, q.z - sin(q.way) * u + cos(q.way) * v * e, q.in, 0.3); } }

  // ---------- the half-pipe: who watches from its deck ----------
  for (const sd of BOTH) {
    along(P0 + 36, P1, 92, [sd], 4.4, q => [4.4, 5.4, 3.5, 4.4, 5.4, 4.4, 5.4, 6.6].some((o, j) => { const p = edgeAt(q.i + j * 2, sd, o); return prop('snowGun', [], p.x, p.z, 1.2, q.in + PI / 2, { s: 0.85 }); })); // five on each side, loaded with paper: scenery-whiteout-events.js
    along(P0 - 4, P1 + 6, 5.6, [sd], k => 2.1 + hash(k, sd) * 0.7, q => { const t = hash(q.k, sd, 41); // people on benches, with what they came with
      if (t < 0.5) { if (prop('bench', [], q.x, q.z, 0.95, q.in)) for (const u of t < 0.34 ? [-0.5, 0.45] : [0]) put('seated', [(q.k * 5 + (u > 0 ? 7 : 0)) % 12, t < 0.2 ? 'cheer' : 'mug'], q.x + cos(q.in) * u, surface(q.x, q.z) + 0.03, q.z - sin(q.in) * u, q.in - PI / 2); }
      else if (t < 0.6) prop('skisPlanted', [q.k % 3], q.x, q.z, 0.7, q.in); else if (t < 0.68) prop('sledge', [], q.x, q.z, 0.8, q.in); else if (t < 0.74) prop('photographer', [1], q.x, q.z, 0.7, q.in - PI / 2); else if (t < 0.8) prop('cases', [], q.x, q.z, 1.1, q.in); else if (t < 0.86) prop('child', [q.k % 4, 'cheer'], q.x, q.z, 0.4, q.in - PI / 2); else prop('snowHeap', [], q.x, q.z, 1.2, q.way, { s: [1.1, 0.55, 0.8] }); });
    along(P0, P1, 2.9, [sd], k => 3.9 + hash(k, sd, 42) * 1.7, q => { if (hash(q.k, sd, 43) < 0.78) folk(q.x, q.z, q.in, 0.22); }); // and those who stand behind them
    along(P0 + 8, P1, 23, [sd], 1.25, q => prop('whipFlag', [2], q.x, q.z, 0.2, q.way, { gap: 0.3, s: 1.05 }));
    along(P0 + 30, P1, 96, [sd], 4.4, q => { if (prop('tvCamera', [], q.x, q.z, 1, q.in - PI / 2)) folk(q.x + cos(q.way) * 1.5, q.z - sin(q.way) * 1.5, q.in, 0); });
    along(P0 + 14, P1, 84, [sd], 3.2, q => prop('shaper', [q.k % 3], q.x, q.z, 0.8, q.in));
  }
  seats('S04_STAND', 6, [1.3, 1.2, 4.1, 1.6], 6, 0.97); { const q = STANDS.S04_STAND; for (const e of BOTH) { const [x, z] = beside('S04_STAND', e * (q.l / 2 + 4), 3); yard(x, z, 8, TROD); for (let k = 0; k < 6; k++) folk(x + rnd() * 9 - 4.5, z + rnd() * 9 - 4.5, q.ry + rnd() - 0.5, 0.5); } }
  round('S04_JUDGES', 9, 0); by('S04_JUDGES', 3, 6, 'patroller', [], 0.6, -PI / 2); by('S04_JUDGES', -4, 6.5, 'cases', [], 1.2); power('S04_JUDGES', 7.5, -3, 4, -2);

  // ---------- the stage and its public ----------
  round('S04_STAGE', 24, 12, 0.5); for (const [u, v, a] of [[0, -2.1, [5, 'cheer']], [-5, 2.6, [10, 'clap']], [5.4, 2.2, [1, 'wave']]]) guest('S04_STAGE', u, v, 12, 0, a); for (const [u, v, k] of [[-7, 0, 1], [7.4, -0.6, 2]]) guest('S04_STAGE', u, v, 12, 0, [k], 'musician'); // the accordion and the double bass beside the one who mixes
  for (let k = 0; k < 42; k++) { const [x, z, ry] = beside('S04_STAGE', -15 + k * 7 % 31, 10.4 + k % 5 * 1.25); folk(x, z, ry + (k % 3 ? PI : rnd() - 0.5), 0.3, { pose: pick(['cheer', 'clap', 'wave', 'cheer', 'flag']) }); } power('S04_STAGE', 17, -2, 12.5, -1); by('S04_STAGE', -16.5, 2, 'cases', [], 1.2); by('S04_STAGE', -16, -1.6, 'cases', [], 1.2, 1.2);
  { const q = STANDS.S04_TENTS; for (let k = 0; k < 6; k++) { const u = -37 + k * 15, [x, z, ry] = beside('S04_TENTS', u, 8); yard(x, z, 9, TROD, 0.6, ry); for (let j = 0; j < 5; j++) { const e = rnd(), a = u - 6 + j * 2.7 + rnd(), b = 8.2 + rnd() * 3; e < 0.16 ? by('S04_TENTS', a, b, 'bench', [], 0.9, PI) : e < 0.26 ? by('S04_TENTS', a, b, 'skiRack', [], 1.5) : folk(...beside('S04_TENTS', a, b).map((w, i) => i === 2 ? w + (j % 2 ? PI : 0) : w), 0.45); } } power('S04_TENTS', 50, -2, 44, 0); }
  round('S04_SCREEN', 11, 0); power('S04_SCREEN', 2.5, 11, 1.5, 6);

  // ---------- the quarter pipe and the yard of the shapers ----------
  for (let u = -41; u < 42; u += 3.1) if (hash(u, 44) < 0.8) guest('S04_QUARTER', u, 1.3, 30, 0, [n(12), pick(['cheer', 'wave', 'camera', 'clap', 'rest', 'flag'])]);
  round('S04_SHAPERS', 21, 7, 0.6); for (const [u, v, l, a, r, t] of [[-9, 9, 'shaper', [0], 0.8, 0], [-5.5, 10.4, 'shaper', [1], 0.8, 2], [3, 9, 'shaper', [2], 0.8, -1], [8, 9.4, 'skiRack', [], 1.5, 0], [12, 10.5, 'sledge', [], 0.8, 1], [-13, 9.6, 'woodpile', [], 1.7, 0], [17.6, 3, 'snowGun', [], 1.7, 0.6], [0, 11.6, 'bench', [], 0.9, 0], [-18, 4, 'cases', [], 1.2, 0.6]]) by('S04_SHAPERS', u, v, l, a, r, t);
  { const [x, z, ry] = beside('S04_SHAPERS', 21, -5); if (c.free(x, z, 5)) { take(x, z, 5); put('groomerPlace', [], x, surface(x, z), z, ry + 0.3); } }
  round('S04_CATSHED', 20, 9, 0.6); for (const u of [-7, 6]) { const [x, z, ry] = beside('S04_CATSHED', u, 14); if (c.free(x, z, 4.8)) { take(x, z, 4.8); put('groomerPlace', [], x, surface(x, z), z, ry + (u < 0 ? -1.3 : -1.8)); } } for (let k = 0; k < 4; k++) by('S04_CATSHED', 17 + k % 2 * 4, -3 + k * 4, 'snowGun', [], 1.7, 0.5 + k * 0.1); by('S04_CATSHED', 0, 11, 'shaper', [1], 0.8, 1); by('S04_CATSHED', -15.5, 5, 'generator', [], 1.3);

  // ---------- the giant skis, the deck of the bar ----------
  round('S04_GIANTSKIS', 15, 6); for (const [u, v, l, a, r, t] of [[-4, 9, 'photographer', [1], 0.8, PI / 2], [-2, 6, 'person', [7, 'wave'], 0.5, -PI / 2], [-0.6, 6, 'person', [3, 'cheer'], 0.5, -PI / 2], [0.8, 6.2, 'child', [2, 'cheer'], 0.4, -PI / 2], [8, 7, 'sledgeKids', [1], 1.8, 0.4], [-9, 6, 'bench', [], 0.9, 0], [5, 9.4, 'group', [1], 1.1, 0]]) by('S04_GIANTSKIS', u, v, l, a, r, t);
  round('S04_DECK', 22, 6, 0.5); for (let k = 0; k < 26; k++) { const u = -15.6 + k * 1.25, v = k % 2 ? 4.5 : 1.4 - k % 3 * 2.2; if (Math.abs(u) < 3.6 && v < 3.5) continue; guest('S04_DECK', u, v, 2.3, v > 4 ? rnd() * 0.6 - 0.3 : undefined, [n(12), v > 4 ? pick(['cheer', 'wave', 'mug', 'camera', 'clap']) : pick(['mug', 'rest', 'mug', 'phone'])]); } for (let k = 0; k < 6; k++) by('S04_DECK', -15 + k * 6, 7.6, k % 2 ? 'skiRack' : 'skisPlanted', k % 2 ? [] : [k % 3], 1.5);
  { const [x, z, ry] = beside('S04_BANNERROCK', 0, 13); yard(x, z, 10, TROD, 0.6, ry); for (const u of [-3, 0, 2.6]) folk(...beside('S04_BANNERROCK', u, 13.5), 0.5); }

  // ---------- the stalls, and what stands between them and the run ----------
  customers(/^S04_STALL/, 3);
  const block = q => prop('snowHeap', [], q.x, q.z, 1.6, q.way, { s: [1.2, 1.1, 1] }), low = (q, k) => { const t = k % 11; return t < 2 ? block(q) : t < 4 ? prop('youngFir', [], q.x, q.z, 1, rnd() * 6, { s: 0.6 + rnd() * 0.6 }) : t === 4 ? prop('boulder', [n(4)], q.x, q.z, 1.5, rnd() * 6, { s: 0.3 + rnd() * 0.3, y: -0.1 }) : t === 5 ? prop('shrub', [], q.x, q.z, 1, rnd() * 6) : t === 6 ? prop('skisPlanted', [n(3)], q.x, q.z, 0.7, q.in) : t === 7 ? prop('stump', [], q.x, q.z, 0.7, rnd() * 6) : folk(q.x, q.z, q.in, 0.3); }, out = m => m < P0 - 12 || m > P1 + 10;
  along(3272, 4700, 4.1, BOTH, k => 2.6 + hash(k, 45) * 3, q => { if (out(q.m)) low(q, n(11) + (inNet(q.m, q.sd) ? 3 : 0)); });
  along(3270, 4700, 5.3, BOTH, 1.5, q => { if (out(q.m) && !inNet(q.m, q.sd) && hash(floor(q.m / 21), q.sd, 50) < 0.55) folk(q.x, q.z, q.in, 0.12); }); // knots of people on the bank itself
  along(3274, 4700, 7.3, BOTH, k => 15 + hash(k, 46) * 9, q => low(q, n(8))); along(3272, 4700, 9.7, BOTH, k => 17 + hash(k, 47) * 17, q => tree(hash(q.k, q.sd, 48) < 0.12 ? 'larch' : 'spruce', 10 + 13 * hash(q.k, q.sd, 49), q.x, q.z));
  along(3290, 4690, 58, BOTH, 2.2, q => { if (out(q.m)) prop('whipFlag', [q.k % 2], q.x, q.z, 0.3, q.way, { s: 1.15 }); }); along(3310, 4690, 112, BOTH, 6.4, q => { if (out(q.m)) prop('snowGun', [], q.x, q.z, 1.8, q.way + 0.5); });
  for (const [m, sd] of [[3400, 1], [4190, 1], [4215, -1], [4400, -1], [4560, 1], [4650, -1]]) { const q = edgeAt(at(m), sd, 5); prop('sledgeKids', [1], q.x, q.z, 1.9, q.way); } // mothers and sledges going down along the run
  // small flags from pole to pole, along the straights between two bends
  for (const [a, b, sd] of [[3288, 3408, 1], [3300, 3398, -1], [4160, 4244, 1], [4156, 4236, -1], [4366, 4456, 1], [4372, 4452, -1], [4592, 4690, 1], [4596, 4692, -1]]) { let was = null; along(a, b, 11, [sd], 4.9, q => { const p = prop('flagMast', [0], q.x, q.z, 0.3, q.way, { s: [0.9, 0.5, 0.9] }) && [q.x, surface(q.x, q.z) + 4.1, q.z]; if (p && was) garland(was, p); was = p; }); }

  // ---------- the seam with the village: the fences of its first gardens, wood for the winter ----------
  for (const sd of BOTH) strips('fence', 4628, 4716, sd, 2.4); along(4600, 4716, 17, BOTH, 7.4, q => prop(['woodpile', 'hayBale', 'letterBox', 'sledge', 'bench'][q.k % 5], [], q.x, q.z, 1.6, q.in));
});
