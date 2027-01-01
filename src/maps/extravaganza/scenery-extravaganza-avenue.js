// Zone S05 of "extravaganza": Champagne Avenue at the hour of the last show. Three round theatres in the middle of their floors with their queues, the squares round them, the boulevard with its cafes, its cars that set people down and its crowd behind the planters, the terminus of the elevated railway, the back streets.
// c: the context made by scenery-extravaganza.js.
(window.EXTRAVAGANZA_ZONES = window.EXTRAVAGANZA_ZONES || []).push(c => {
  const { h, S, P, put, prop, along, scatter, tree, folk, rnd, take, free, skin, surface, roadAway, FLOORS, THREE = h.THREE } = c, { PI, cos, sin, floor } = Math, BOTH = [-1, 1], TAU = 2 * PI, A = 5388, B = 6150, n4 = () => floor(rnd() * 4), V = id => P.VOLUMES.find(v => v[0] === id);

  // ---------- the three theatres: a queue at the ropes, ticket booths, bills, palms in tubs, and on the balcony of the Moonlight the band ----------
  const SHOW = [0, 1, 2];
  SHOW.forEach(j => { const f = FLOORS[5 + j], at = (a, r, fn) => fn(f.x + cos(a) * r, f.z + sin(a) * r, PI / 2 - a); // fn(x, z, turn that looks away from the theatre)
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; at(a, 20.6, (x, z, o) => k % 2 ? prop('ticketBooth', [[1, 1, 3][j]], x, z, 1.2, o) : prop('tub', [2, [1, 1, 3][j]], x, z, 0.7)); at(a + 0.14, 20.4, (x, z, o) => prop('easel', [j], x, z, 0.5, o)); at(a - 0.14, 20.4, (x, z, o) => prop('tub', [k % 2, [1, 1, 3][j]], x, z, 0.6)); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; at(a, 21.8, (x, z, o) => k % 3 && prop('ropes', [1], x, z, 0.8, o)); at(a + 0.1, 23.2, (x, z, o) => folk(x, z, o + PI / 2, 0.5)); at(a, 24.8, (x, z, o) => k % 6 === 0 ? prop('posterColumn', [j], x, z, 0.95) : k % 6 === 3 ? prop('flagMast', [[0, 0, 1][j]], x, z, 0.4) : k % 2 ? folk(x, z, undefined, 0.35) : 0); } });
  { const f = FLOORS[7]; for (let k = 0; k < 12; k++) { const a = (k + 0.3) / 12 * TAU, x = f.x + cos(a) * 15.6, z = f.z + sin(a) * 15.6, y = f.y + 5.97; put(k % 3 === 2 ? 'coupleExtravaganza' : 'musicianExtravaganza', [k % 4], x, y, z, -a, 1, 1); } } // (its floor is 6 m up)

  // ---------- round the floors: the public at the balustrade, the cabs, the trees of the three squares ----------
  for (const j of SHOW) { const f = FLOORS[5 + j]; for (const [r, n] of [[4, 40], [8.4, 30], [13.5, 26], [19, 24]]) for (let k = 0; k < n; k++) { const a = (k + r % 1) / n * TAU, x = f.x + cos(a) * (f.b + r), z = f.z + sin(a) * (f.b + r), t = (k * 3 + floor(r)) % 8, o = -PI / 2 - a; // o: turned to the theatre
    r < 5 ? t < 6 ? folk(x, z, PI - a, 0.4) : prop(t === 6 ? 'parkBench' : 'tub', t === 6 ? [] : [2, 1], x, z, 0.9, o) : t < 2 ? prop('carParked', [[0, 4, 1][k % 3], [4, 2, 6, 1, 0][k % 5]], x, z, 2.6, PI / 2 - a) : t === 2 ? tree(x, z, [2], 0.62) : t === 3 ? prop('supper', [n4(), 1], x, z, 1.7, rnd()) : t === 4 ? prop('tub', [3, n4()], x, z, 0.8) : t === 5 ? prop(r > 12 ? 'newsstand' : 'flowerCart', [n4()], x, z, 1.6, o) : t === 6 ? prop('lanternPost', [], x, z, 0.4) : folk(x, z, undefined, 0.5); } }

  // ---------- the boulevard ----------
  along(A, B, 7.3, BOTH, 2.5, q => { const t = (q.k + (q.sd > 0 ? 5 : 0)) % 12; t < 7 ? prop('carParked', [[0, 1, 0, 4, 2, 3][(q.k * 5) % 6], [4, 2, 5, 0, 7, 1][(q.k * 7) % 6]], q.x, q.z, 1.2, q.way + (q.sd < 0 ? 0 : PI), { gap: 0 }) : t === 8 ? prop('posterColumn', [q.k % 3], q.x, q.z, 0.9) : t === 10 ? prop('policeman', [], q.x, q.z, 0.5, q.in - PI / 2) : folk(q.x, q.z, q.in - PI / 2, 0.3); });
  along(A + 6, B, 13, BOTH, 5, q => q.k % 4 === 3 ? prop('clock', [11, 8], q.x, q.z, 0.6, q.way) : q.k % 4 === 1 ? prop('tub', [2, 1], q.x, q.z, 0.7) : prop('plane', [2 + (q.k & 1)], q.x, q.z, 0.7, rnd() * 6, { s: [0.52, 0.58, 0.52], y: -0.2 }));
  along(A + 3, B, 5.2, BOTH, k => 5.6 + (k * 7 % 5) * 0.35, q => { const t = (q.k * 3 + (q.sd > 0 ? 4 : 0) + (q.k >> 3)) % 10; t === 0 || t === 5 ? prop('supper', [n4(), 1], q.x, q.z, 1.5, rnd()) : t === 2 ? prop('ropes', [2], q.x - q.s.tx * 1.5, q.z - q.s.tz * 1.5, 0.9, q.way) : t === 3 ? prop('ticketBooth', [q.k % 4], q.x, q.z, 1.1, q.in) : t === 6 ? prop('porter', [0], q.x, q.z, 0.5, q.in - PI / 2) : t === 7 ? prop('easel', [q.k % 3], q.x, q.z, 0.6, q.in) : t === 8 ? prop('waiter', [q.k & 1], q.x, q.z, 0.5, rnd() * 6) : folk(q.x, q.z, t === 9 ? q.out - PI / 2 : undefined, 0.4); });
  along(A + 22, B, 47, BOTH, 4.3, q => prop('banner', [[0, 3][q.k % 2]], q.x, q.z, 0.35, q.way)); along(A + 40, B, 92, BOTH, 5.2, q => prop('flowerCart', [q.k % 4], q.x, q.z, 1.3, q.in));
  along(5780, 6130, 12, [-1], 9.5, q => q.k % 2 ? prop('carParked', [0, [4, 2][q.k % 4 >> 1]], q.x, q.z, 2.6, q.way) : folk(q.x, q.z, undefined, 0.6));
  { const [, x, z, t, l, w] = V('S05_GRANDHOTEL'), a = -t * PI / 180 + PI, on = (u, v) => [x + cos(a) * u + sin(a) * v, z - sin(a) * u + cos(a) * v]; for (let k = 0; k < 9; k++) { const u = (k - 4) * 8; prop(k % 2 ? 'tub' : 'porter', k % 2 ? [2, 3] : [k % 4 ? 1 : 0], ...on(u, w / 2 + 2), 0.8, a); prop('carParked', [k % 2, [4, 3, 6][k % 3]], ...on(u, w / 2 + 6), 2.7, a); folk(...on(u + 4, w / 2 + 3.6), undefined, 0.5); } } // the Hotel Midnight receives

  // ---------- strings of lamps from post to post over the pavements of the squares ----------
  for (const j of SHOW) { const f = FLOORS[5 + j]; for (let k = 0; k < 40; k++) { const a = (k + 0.5) / 40 * TAU, r = f.b + 6.2, l = 2 * r * sin(PI / 40), [x, z] = [f.x + cos(a) * r, f.z + sin(a) * r], ends = BOTH.map(q => [f.x + cos(a + q * PI / 40) * r, f.z + sin(a + q * PI / 40) * r]); if (!ends.every(e => free(...e, 0.2, 2) || roadAway(...e) > 3 && free(...e, 0, 2)) || !free(x, z, 0.1, 2)) continue; put('paperLightsExtravaganza', [], x, f.y + 4.3, z, PI / 2 - a, [l / 8, 1, 1]); for (const e of ends) put('mastExtravaganza', [], e[0], f.y - 0.1, e[1], 0, [0.6, 0.55, 0.6]); } }

  // ---------- the terminus of the elevated railway ----------
  { const [, x, z] = V('S05_STATION'); for (let k = 0; k < 13; k++) for (const q of BOTH) { const X = x - 42 + k * 7, Z = z + q * 15, t = (k + (q > 0)) % 5; t === 0 ? prop('carParked', [4, [4, 6][k % 2]], X, Z, 2.6, 0) : t === 1 ? prop('newsstand', [n4()], X, Z, 1.6, q > 0 ? 0 : PI) : t === 2 ? tree(X, Z, [2], 0.6) : t === 3 ? prop('trolley', [], X, Z, 1.4, rnd()) : folk(X, Z, undefined, 0.6); } }

  // ---------- the back streets ----------
  scatter(200, -800, 1060, -450, 1700, 'S05', 9, 90, (x, z, d, k) => { const t = k % 9; t < 2 ? prop('carParked', [n4(), [4, 2, 5, 3, 7][k % 5]], x, z, 2.6, floor(rnd() * 4) * PI / 2 + 0.2) : t < 5 ? tree(x, z, t < 4 ? [2, 1] : [0], 0.75) : t === 6 ? prop('lanternPost', [], x, z, 0.4) : t === 7 ? prop('tub', [n4(), n4()], x, z, 0.8) : folk(x, z, undefined, 0.5); });
  scatter(180, -960, 1250, -760, 900, 'S05', 80, 420, (x, z) => tree(x, z, [0, 1, 3, 2], 1.25)); // the gardens behind, up to the woods

  // ---------- the sails of the Cabaret, which turn ----------
  const cab = V('S05_CABARET'), G = new THREE.Group(); { const s = S[c.near(h, cab[1], cab[2])], a = -cab[3] * PI / 180; G.position.set(cab[1] + sin(a) * 7.2, s.y - 0.05 + 18.6, cab[2] + cos(a) * 7.2); G.rotation.set(0, a, 0, 'YXZ'); G.userData.dyn = 1; for (const [z, g] of Object.entries(h.zones('windmillPlaceExtravaganza', skin))) G.add(new THREE.Mesh(g, skin[z])); h.scene.add(G); }
  return () => { G.rotation.z = h.time() * 0.35; };
});
