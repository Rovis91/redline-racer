// Zone S02 of "extravaganza": the sea front. On the left the promenade, its bathers' cabins, its deckchairs and the boats along the quay; on the right the pavement of the grand hotels; behind them the streets of the town that climb the hill.
// c: the context made by scenery-extravaganza.js.
(window.EXTRAVAGANZA_ZONES = window.EXTRAVAGANZA_ZONES || []).push(c => {
  const { h, P, put, prop, along, scatter, tree, folk, pick, rnd, take, shore, roadAway, bridge, near, metre, zoneOf } = c, { PI, cos, sin, hypot, atan2, floor, round, abs } = Math, A = 1462, B = 2540, n4 = () => floor(rnd() * 4), HOTEL = m => m > 1510 && m < 1690; // before the Grand Hotel, the only palms of the coast, in their own ground
  const afloat = (x, z, r) => shore(x, z) > r && !P.VOLUMES.some(([, X, Z, , l, w, , f]) => f.includes('w') && hypot(X - x, Z - z) < r + hypot(l, w) / 2), wet = (label, args, x, z, ry, r = 5) => { if (!afloat(x, z, r)) return false; put(label + 'Extravaganza', args, x, 0, z, ry, 1, roadAway(x, z) > 130 ? 1 : 0); return true; };

  // ---------- the quay: its balustrade, the small boats below ----------
  const W = P.WATER; let run = 0, boats = 0; for (let k = 0; k < W.length; k++) { const [ax, az] = W[k], [bx, bz] = W[(k + 1) % W.length], l = hypot(bx - ax, bz - az), n = Math.max(1, round(l / 5.4)), a = atan2(bz - az, bx - ax);
    for (let j = 0; j < n; j++) { const f = (j + 0.5) / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f, i = near(h, x, z), m = metre(i); if (zoneOf(m) !== 'S02' || roadAway(x, z) > 30 || x > -120) continue; run += l / n; const s = c.S[i], sea = shore(x - sin(a) * 2, z + cos(a) * 2) > 0 ? 1 : -1, nx = -sin(a) * sea, nz = cos(a) * sea; // nx, nz: towards the water
      const gate = P.VOLUMES.some(([, X, Z, t, L, w, , fl]) => { if (!fl.includes('w')) return false; const q = t * PI / 180, dx = x - X, dz = z - Z; return abs(dx * cos(q) + dz * sin(q)) < L / 2 + 8 && abs(dz * cos(q) - dx * sin(q)) < w / 2 + 1; }); // open where a pier or a footbridge starts
      if (!gate) put('edgePromenadePlaceExtravaganza', [], x - nx * 0.5, s.y, z - nz * 0.5, atan2(-nx, -nz) + PI, [l / n / 4, 1, 1]); take(x - nx * 0.5, z - nz * 0.5, 0.9);
      if (run > 11) { run = 0; boats++; if (boats % 6) wet('launchPlace', [], x + nx * 3.4, z + nz * 3.4, -a + (boats % 3 ? 0 : PI), 2); if (boats % 2) put('ropeCoilExtravaganza', [], x - nx * 1.6, s.y, z - nz * 1.6, rnd() * 6, 1, 1); } } }
  for (let k = 0, n = 0; k < 400 && n < 46; k++) { const x = -680 + rnd() * 640, z = -10 + rnd() * 540, d = rnd(); if (wet(d < 0.45 ? 'launchPlace' : d < 0.75 ? 'yachtPlace' : 'yachtSailsPlace', [], x, z, 0.4 + rnd() * 0.5, d < 0.45 ? 9 : 24)) n++; } // at anchor in the bay, their bows to the same wind

  // ---------- the promenade, from the balustrade of the road to the one of the quay ----------
  for (let m = A, k = 0; m < B; m += 62, k++) { const t = k % 4, e = Math.min(B, m + 56);
    if (t === 0) { along(m, e, 3.1, [-1], 11, q => q.k % 6 !== 5 && prop('bathingCabin', [q.k % 4], q.x, q.z, 1.3, q.in)); along(m + 2, e, 6.2, [-1], 8, q => folk(q.x, q.z, undefined, 0.2)); }
    else if (t === 1) along(m, e, 2.6, [-1], k2 => 9.6 + k2 % 2 * 1.5, q => q.k % 7 === 3 ? prop('parasol', [(q.k >> 2) % 4], q.x, q.z, 0.9) : prop('deckchair', [(q.k >> 1) % 4], q.x, q.z, 0.8, q.in + PI / 2 + (rnd() - 0.5) * 0.3));
    else if (t === 2) { along(m, e, 8, [-1], 10.4, q => q.k % 2 ? prop('supper', [n4(), 1], q.x, q.z, 1.8, rnd()) : prop('tub', [2, q.k % 4], q.x, q.z, 0.7)); along(m + 4, e, 8, [-1], 7.6, q => q.k % 3 ? folk(q.x, q.z) : prop('waiter', [0], q.x, q.z, 0.5, rnd() * 6)); }
    else { along(m, e, 7, [-1], 11.4, q => q.k % 2 ? prop('parkBench', [], q.x, q.z, 1, q.out) : prop('flowerUrn', [q.k % 4], q.x, q.z, 0.8)); along(m + 3, e, 14, [-1], 8, q => prop('iceCreamCart', [q.k % 4], q.x, q.z, 1.5, q.in)); } }
  along(A + 8, B, 31, [-1], 12.3, q => prop('flagMast', [q.k % 4], q.x, q.z, 0.4, q.way));
  along(A, B, 8.5, [-1], k => 3.4 + (k * 7 % 4) * 0.9, q => q.k % 4 === 0 ? prop('parkBench', [], q.x, q.z, 1, q.out) : q.k % 4 === 2 && HOTEL(q.m) ? prop('palm', [q.k >> 2 & 1], q.x, q.z, 0.9, rnd() * 6) : folk(q.x, q.z, rnd() < 0.5 ? q.way + PI / 2 : q.way - PI / 2, 0.18));
  along(A + 20, B, 118, [-1], 6.4, q => prop('newsstand', [q.k % 4], q.x, q.z, 1.8, q.in)); along(A + 60, B, 118, [-1], 6.4, q => prop('posterColumn', [q.k % 3], q.x, q.z, 1.1));

  // ---------- the pavement of the hotels ----------
  along(A, B, 7.6, [1], 2.2, q => q.k % 9 > 5 ? 0 : prop('carParked', [[0, 1, 4, 2, 3, 0][q.k % 6], (q.k * 5) % 8], q.x, q.z, 1.2, q.way + PI, { gap: -0.1 })); // in a file along the kerb, behind the wall
  along(A + 5, B, 15, [1], 5.2, q => HOTEL(q.m) ? prop('palm', [q.k & 1], q.x, q.z, 0.9, rnd() * 6) : q.k % 4 === 3 ? prop('clock', [7 + q.k % 5, q.k * 7 % 60], q.x, q.z, 0.7, q.way) : tree(q.x, q.z, [2], 0.55) || prop('tub', [1, q.k % 4], q.x, q.z, 0.7));
  along(A, B, 6.4, [1], k => 6.6 + k * 5 % 3, q => { const t = q.k % 8; t === 0 ? prop('supper', [n4(), 1], q.x, q.z, 1.7, rnd()) : t === 2 ? prop('tub', [q.k % 2 * 3, n4()], q.x, q.z, 0.7) : t === 4 ? prop('porter', [1], q.x, q.z, 1, q.way) : t === 5 ? prop('trunks', [q.k % 3], q.x, q.z, 1, q.way) : t === 6 ? prop('parkBench', [], q.x, q.z, 1, q.in) : folk(q.x, q.z, undefined, 0.3); });
  along(A + 30, B, 74, [1], 4.6, q => prop(q.k % 2 ? 'letterBox' : 'hydrant', q.k % 2 ? [0] : [], q.x, q.z, 0.5, q.in)); along(A + 50, B, 96, [1], 8.6, q => prop('flowerCart', [q.k % 4], q.x, q.z, 1.5, q.in));
  along(A + 40, B, 90, [1], 3.9, q => prop('banner', [q.k % 4], q.x, q.z, 0.4, q.way));

  // the tea dance round the bandstand, in the middle of the floor that turns
  const D = P.VOLUMES.find(v => v[0] === 'S02_PAVILION'); for (let k = 0; k < 26; k++) { const a = k / 26 * 2 * PI, at = (r, f) => f(D[1] + cos(a) * r, D[2] + sin(a) * r); at(18, (x, z) => k % 2 ? prop('supper', [k % 4, 1], x, z, 1.6, a) : folk(x, z, undefined, 0.5)); at(22.5, (x, z) => k % 3 ? prop('couple', [k % 6], x, z, 0.8, rnd() * 6) : prop('supper', [n4(), 1], x, z, 1.6, a)); at(27, (x, z) => [() => prop('tub', [k % 8 ? 3 : 2, n4()], x, z, 0.7), () => folk(x, z, undefined, 0.6), () => prop('parkBench', [], x, z, 1, -a + PI / 2), () => prop('flagMast', [n4()], x, z, 0.4)][k % 4]()); }

  // ---------- the streets behind, and the gardens between the houses of the hill ----------
  scatter(-960, -60, -180, 800, 1500, 'S02', 12, 75, (x, z, d, k) => { const t = k % 7; t < 3 ? tree(x, z, [2, 1], 0.7) : t === 3 ? prop('carParked', [n4(), n4()], x, z, 2.7, rnd() * 6) : t === 4 ? prop('lanternPost', [], x, z, 0.4) : t === 5 ? folk(x, z, undefined, 0.4) : prop('tub', [n4(), n4()], x, z, 0.8); });
  scatter(-1010, -40, -160, 880, 1900, 'S02', 60, 420, (x, z, d) => tree(x, z, d > 200 ? [0, 1, 5] : [2, 1, 0], 0.9));
});
