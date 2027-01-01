// Zone S01 of "extravaganza": the estate of the Bellecour family on the evening of the party. The avenue of poplars where the last guests leave their cars, the crowd round the start line, clipped gardens along the whole way down, the water staircase, the gardens of the guest houses, the woods.
// c: the context made by scenery-extravaganza.js.
(window.EXTRAVAGANZA_ZONES = window.EXTRAVAGANZA_ZONES || []).push(c => {
  const { h, g, S, put, prop, along, scatter, tree, folk, pick, rnd, free, take, surface, skin, P, at, edgeAt, inFloor, THREE = h.THREE } = c, { PI, cos, sin, hypot, atan2, floor, max, round } = Math, BOTH = [-1, 1], END = 1440, n4 = () => floor(rnd() * 4);

  // ---------- the water staircase, laid first so that nothing stands in its way: one stream from the fountain of the chateau down the terraces. At each road it goes into an arch on the uphill side, and comes out of another beyond the balustrade on the other side ----------
  { const X = -836, side = z => { const s = S[c.near(h, X, z)], d = (z - s.z) * s.tx - (X - s.x) * s.tz; return Math.abs(d) < (d < 0 ? c.L(s) : c.R(s)) * (d < 0 ? -1 : 1) + 0.1 ? s : null; }, cuts = []; let on = null; for (let z = -400; z < -40; z += 0.25) { const s = side(z); if (!s !== !on) { if (s) cuts.push([z, s]); else cuts[cuts.length - 1].push(z, on); } on = s; }
    const room = s => 2.6 + 2.9 * Math.abs(s.tz / s.tx), high = (z0, z1) => { let y = -1e9; for (let z = z0; z <= z1; z += 1) for (const u of [-3, 0, 3]) y = max(y, g.hAt(X + u, z)); return y; };
    for (let k = 1; k < cuts.length; k++) { const from = cuts[k - 1][2] + room(cuts[k - 1][3]), to = cuts[k][0] - room(cuts[k][1]), z0 = from + 6, l = to - 6 - z0, n = round(l / 9), Z = q => z0 + l * q / n, Y = [max(high(to - 6, to) - 0.25, S[c.near(h, X, to)].y - 1.2) + 0.5]; for (let q = n - 1; q >= 0; q--) Y.unshift(max(Y[0] + 0.25, high(Z(q - 0.5), Z(q + 0.5)) + 0.35)); // from the foot up, always clear of the lawn
      put('streamArchPlaceExtravaganza', [1], X, Y[0] - 0.5, from, 0); put('streamArchPlaceExtravaganza', [0], X, Y[n] - 0.5, to, PI); for (let z = from; z <= to; z += 4) take(X, z, 5);
      for (let q = 0; q < n; q++) { put('cascadePlaceExtravaganza', [], X, Y[q], Z(q), 0, [0.8, (Y[q] - Y[q + 1]) / 4, l / n / 10]); put('streamBedPlaceExtravaganza', [l / n], X, Y[q + 1], Z(q), 0); for (const u of BOTH) { prop('yew', [3], X + u * 6, Z(q + 0.3), 0.7); if (q % 2) prop('lanternLow', [], X + u * 5.8, Z(q + 0.8), 0.4); } } } }

  // ---------- the avenue behind the gate: the guests are still arriving ----------
  for (let x = -1176; x > -1384; x -= 13) for (const q of BOTH) { tree(x, -561 + q * 14, [4], 1.15); if (x % 3) prop('hedge', [10, 1.1, 1], x - 6, -561 + q * 10.5, 2.5, 0); }
  for (let k = 0; k < 24; k++) { const x = -1174 - k * 8.4; if (k % 7 !== 3) prop('carParked', [k % 2, [0, 4, 3, 2, 7, 6][k % 6]], x, -561 - 6, 2.6, 0); if (k % 5 !== 2) prop('carParked', [(k + 1) % 4, [4, 1, 2, 5][k % 4]], x - 3, -561 + 6, 2.6, 0); if (k % 3 === 0) folk(x - 4, -561 + (k % 2 ? 2 : -2)); }
  along(-76, -12, 26, BOTH, 5, q => prop('statue', [2, 1], q.x, q.z, 0.9, q.in));

  // ---------- round the start line: music, champagne, and everybody at the wall ----------
  along(-70, 130, 4.6, BOTH, k => 1.9 + (k * 37 % 5) * 0.35, q => folk(q.x, q.z, q.in + (rnd() - 0.5), 0.45, { gap: 0.3 }));
  along(-60, 130, 19, BOTH, 7.4, q => q.k % 3 === 0 ? prop('buffet', [], q.x, q.z, 2.1, q.in) && prop('waiter', [q.k & 1], q.x + q.s.tx * 3, q.z + q.s.tz * 3, 0.5, q.in) : q.k % 3 === 1 ? prop('supper', [n4(), 1], q.x, q.z, 1.9, rnd()) : prop('flagMast', [n4()], q.x, q.z, 0.5, q.way));
  { const q = edgeAt(at(24), -1, 9); for (let k = 0; k < 6; k++) { const a = q.in - 0.9 + k * 0.36, x = q.x - q.s.tx * (k - 2.5) * 1.9, z = q.z - q.s.tz * (k - 2.5) * 1.9; if (prop('musician', [k % 4], x, z, 0.6, a - PI / 2)) prop('musicStand', [], x + sin(a) * 1, z + cos(a) * 1, 0.3, a - PI / 2); } prop('marquee', [0], q.x - q.s.tz * -9, q.z + q.s.tx * -9, 5, q.in); }
  along(-40, 20, 20, [1], 12, q => prop('showCar', [q.k % 2 ? 6 : 1, 2], q.x, q.z, 3.6, q.way)); // the cars of the family, washed for the evening, before the stables
  along(-74, 120, 16, BOTH, 13.5, q => prop(q.k % 2 ? 'marquee' : 'parterre', [n4()], q.x, q.z, q.k % 2 ? 5.2 : 3, q.in));

  // ---------- along the walls: one garden after another, never the same twice running ----------
  const GARDEN = [
    q => q.k % 4 === 3 ? prop('yew', [q.k >> 2 & 1 ? 0 : 4], q.x, q.z, 0.9, 0) : prop('hedge', [5.4, 1.1 + (q.k % 3) * 0.1, 0.9], q.x, q.z, 1.6, q.way),
    q => q.k % 4 === 0 ? prop('statue', [q.k >> 2 & 1, q.k >> 3 & 1], q.x, q.z, 0.8, q.in - PI / 2) : q.k % 4 === 2 ? prop('stoneBench', [], q.x, q.z, 1, q.in) : prop('rosebed', [(q.k >> 1) % 4], q.x, q.z, 1.8, q.way),
    q => q.k % 3 === 0 ? prop('flowerUrn', [q.k % 4], q.x, q.z, 0.8, 0) : q.k % 3 === 1 ? prop('hydrangea', [(q.k >> 1) % 4], q.x, q.z, 1.2, rnd() * 6) : prop('yew', [1], q.x, q.z, 0.9, 0),
    q => q.k % 5 === 4 ? prop('lanternPost', [], q.x, q.z, 0.4, 0) : q.k % 5 === 2 ? prop('yew', [3], q.x, q.z, 0.8, 0) : prop('hedge', [5.6, 0.7, 1.4], q.x, q.z, 1.6, q.way)
  ];
  for (let m = 130, k = 0; m < END; m += 84, k++) for (const sd of BOTH) { const kind = (k * 3 + (sd > 0 ? 1 : 0) + (k >> 2)) % 4; along(m, Math.min(END, m + 84), 6, [sd], 3.9, GARDEN[kind]); }
  along(130, END, 23, BOTH, k => 2 + k % 2 * 0.6, q => q.k % 3 ? folk(q.x, q.z, q.in, 0.3, { gap: 0.3 }) : 0);
  // trees in rows a little farther, in the kind of each terrace
  for (let m = 130, k = 0; m < END; m += 120, k++) along(m, Math.min(END, m + 120), [22, 27, 24][k % 3], BOTH, 9 + k % 2 * 2, q => tree(q.x, q.z, [[1], [3, 0], [2], [4]][(k + (q.sd > 0)) % 4], 0.9));
  // the noses of the hairpins: beds of flowers in a fan, lanterns, hedges behind
  for (const [m0, m1, sd] of [[815, 1017, 1], [1085, 1290, -1], [540, 720, -1]]) { along(m0, m1, 9, [sd], 7, q => prop('parterre', [q.k % 4], q.x, q.z, 2.9, q.in)); along(m0 + 4, m1, 9, [sd], 11.5, q => prop('lanternLow', [], q.x, q.z, 0.4)); along(m0, m1, 6, [sd], 14, q => prop('hedge', [5.6, 1.6, 1], q.x, q.z, 1.8, q.way)); along(m0, m1, 14, [sd], 18, q => tree(q.x, q.z, [3, 4], 0.9)); }

  // ---------- farther: parties on the lawns, avenues of trees, woods between the houses ----------
  const HOUSES = P.VOLUMES.filter(v => /S01_VILLA/.test(v[0]));
  for (const [, x, z, t, l, w] of HOUSES) { const a = -t * PI / 180, u = [cos(a), -sin(a)], f = [sin(a), cos(a)], on = (p, q) => [x + u[0] * p + f[0] * q, z + u[1] * p + f[1] * q]; // the garden of a guest house: its hedge, its trees, a table laid in front and behind
    for (const q of BOTH) { for (let p = -l / 2 - 4; p <= l / 2 + 4; p += 5.5) if (Math.abs(p) > 3) prop('hedge', [5, 1.3, 0.9], ...on(p, q * (w / 2 + 9)), 1.7, a); for (const e of BOTH) { tree(...on(e * (l / 2 + 7), q * (w / 2 + 5)), [0, 1, 3], 0.8); prop('tub', [e > 0 ? 0 : 1, 2], ...on(e * 3.4, q * (w / 2 + 1.6)), 0.7); prop('rosebed', [n4()], ...on(e * l / 3, q * (w / 2 + 2.4)), 1.6, a); }
      if (q > 0) prop('supper', [n4(), 1], ...on(-l / 4, w / 2 + 5.4), 1.7, a); prop('parasol', [n4()], ...on(l / 4, q * (w / 2 + 5.4)), 1.3); prop('lanternPost', [], ...on(1.8, q * (w / 2 + 8.6)), 0.4); } }
  scatter(-1220, -720, -660, 30, 900, 'S01', 15, 60, (x, z, d, k) => { const t = k % 9; t === 0 ? prop('parterre', [n4()], x, z, 3.2, rnd()) : t === 1 ? prop('marquee', [n4()], x, z, 5.4, rnd() * 6) : t === 2 ? prop('supper', [n4(), 1], x, z, 1.9, rnd()) : t === 3 ? folk(x, z, undefined, 0.7) : t === 4 ? prop('hydrangea', [n4()], x, z, 1.3, rnd() * 6) : t === 5 ? prop('statue', [n4() % 3, 0], x, z, 1, rnd() * 6) : tree(x, z, [0, 1, 3, 3]); });
  scatter(-1230, -760, -620, 60, 1900, 'S01', 42, 420, (x, z, d) => tree(x, z, z < -600 || x < -1120 ? [5, 3, 0, 4] : hypot(x + 770, z + 588) < 130 ? [4, 3] : [0, 1, 0, 2, 3], 1 + Math.min(0.35, d / 500)));
  // strings of lights from pole to pole over the terraces
  for (const [x, z, n, a] of [[-918, -205, 5, 0], [-908, -108, 5, 0], [-960, -150, 4, 0.5], [-884, -300, 5, 0], [-840, -500, 4, 0.4]]) for (let k = 0; k < n; k++) { const X = x + (k - n / 2) * 8 * cos(a), Z = z - (k - n / 2) * 8 * sin(a), y = surface(X, Z) + 4.4; if (!free(X, Z, 0.3)) continue; put('paperLightsExtravaganza', [], X + 4 * cos(a), y, Z - 4 * sin(a), a); for (const e of [0, 8]) { const px = X + e * cos(a), pz = Z - e * sin(a); put('mastExtravaganza', [], px, surface(px, pz), pz, 0, [0.6, 0.56, 0.6]); } }

  // ---------- the jets: low before the start, they rise one after the other ahead of the car ----------
  const F = P.VOLUMES.find(v => v[0] === 'S01_FOUNTAIN'), fy = S[c.near(h, F[1], F[2])].y - 0.05, jets = []; for (let k = 0; k < 30; k++) jets.push([19, k / 30 * 2 * PI, 6.5, 1.3]); for (let k = 0; k < 14; k++) jets.push([14, (k + 0.5) / 14 * 2 * PI, 10, 1.6]);
  const [, jet] = Object.entries(h.zones('jetPlaceExtravaganza', skin))[0], J = new THREE.InstancedMesh(jet, skin.spray, jets.length), m = new THREE.Matrix4(); J.userData.dyn = 1; J.name = 'jets'; J.renderOrder = 3; h.scene.add(J);
  const play = (t, gone = 999) => { jets.forEach(([r, a, ht, w], k) => { const e = ht * (0.1 + 0.9 * c.ss(0, 24, gone - 16 - (k % 30) * 5.2)) * (0.78 + 0.22 * sin(t * 1.3 + (r > 15 ? a * 3 : -a * 2))); m.makeScale(w, e, w).setPosition(F[1] + cos(a) * r, fy + 0.5, F[2] + sin(a) * r); J.setMatrixAt(k, m); }); J.instanceMatrix.needsUpdate = true; }; play(0); J.computeBoundingSphere();
  for (let k = 0; k < 8; k++) { const a = k * PI / 4; h.emis(c.near(h, F[1] + cos(a) * 30, F[2] + sin(a) * 30), F[1] + cos(a) * 17, fy + 3, F[2] + sin(a) * 17, 0xffe0b0, 24, 0.7); }
  return (dt, now, car) => { const gone = car ? c.metre(car.idx) : 0; if (J.visible = gone < 1500) play(h.time(), gone); };
});
