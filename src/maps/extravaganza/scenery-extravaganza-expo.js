// Zone S06 of "extravaganza": the Diamond Exhibition on its night of gala, and the north shore below it. Gardens between the pavilions with their mirrors of water, flags, statues and cars on show; the galleries of the palace and their public; the jets of the Diamond Fountain; the grandstand and the crowd of the finish; the terrace over the bay where the orchestra plays and the run ends.
// c: the context made by scenery-extravaganza.js.
(window.EXTRAVAGANZA_ZONES = window.EXTRAVAGANZA_ZONES || []).push(c => {
  const { h, S, P, M, T, put, prop, scatter, tree, folk, rnd, take, free, skin, surface, roadAway, metre, edgeAt, at, FLOORS, THREE = h.THREE } = c, { PI, cos, sin, floor, hypot, atan2, min } = Math, BOTH = [-1, 1], TAU = 2 * PI, A = 6150, END = metre(T.fin), OUT = END + 226, n4 = () => floor(rnd() * 4), V = id => P.VOLUMES.find(v => v[0] === id);
  const [hx, hz, hl] = M.hall, HALL = (x, z) => Math.abs(x - hx) < hl + 6 && Math.abs(z - hz) < 42, along = (a, b, step, sides, off, fn) => c.along(a, b, step, sides, off, q => HALL(q.x, q.z) ? 0 : fn(q)); // nothing of the gardens goes through the palace

  // ---------- the palace: cars on show and the public in the two galleries, 1.5 m above the floor ----------
  { const y = S[c.near(h, hx, hz)].y + 1.5; for (const q of BOTH) { for (let k = 0; k < 4; k++) { const x = hx - 33 + k * 22, n = k + (q > 0) * 4; n % 3 === 1 ? put('yachtExtravaganza', [1 + n % 3, 0], x, y + 0.52, hz + q * 30.5, q * 0.5, 1, 1) : put('carParkedExtravaganza', [[0, 2, 1, 3][n % 4], [5, 0, 7, 2, 1, 3, 6, 4][n]], x, y + 0.52, hz + q * 30.5, q > 0 ? 0.4 : PI - 0.4, 1, 1); }
      for (let x = hx - 42, k = 0; x < hx + 42; x += 2.1, k++) { const d = k * 7 % 5, near = d < 3, z = hz + q * (near ? 25.8 : 27.2), man = k & 1, on = Math.abs((x - hx + 44) % 22 - 11) < 4.6; if (!near && on) continue; put(d === 1 ? 'groupExtravaganza' : d === 4 ? 'coupleExtravaganza' : man ? 'manExtravaganza' : 'womanExtravaganza', d === 1 || d === 4 ? [k % 4] : [k % 6, [0, 1, 0, 2][k % 4]], x, y, d === 1 ? hz + q * 26.4 : z, near ? q * PI / 2 : rnd() * 6, 1, 1); }
      for (let k = 0; k < 5; k++) { const x = hx - 42 + k * 21; put('tubExtravaganza', [2, k % 4], x, y, hz + q * 34.4, 0, 1, 1); } } }

  // ---------- the gardens along the road: a mirror of water, a flower bed, a car on its dais, an alley of yews; never the same twice running ----------
  along(A, OUT, 3.9, BOTH, k => 1.9 + (k * 37 % 5) * 0.3, q => folk(q.x, q.z, q.in - PI / 2 + (rnd() - 0.5), q.m > END - 130 ? 0.4 : 0.22, { gap: 0.3 }));
  const GARDEN = [
    q => q.k % 3 === 0 ? prop('pool', [], q.x, q.z, 3.4, q.way) : q.k % 3 === 1 ? prop('yew', [3], q.x, q.z, 0.8) : prop('statue', [q.k % 3, 1], q.x, q.z, 0.9, q.in - PI / 2),
    q => q.k % 3 === 0 ? prop('showCar', [[6, 0, 3, 2, 1][(q.k / 3 | 0) % 5], q.k % 8], q.x, q.z, 3.5, q.way) : prop(q.k % 3 === 1 ? 'tub' : 'ropes', q.k % 3 === 1 ? [q.k % 2, 3] : [2], q.x, q.z, 0.8, q.way),
    q => q.k % 2 ? prop('rosebed', [(q.k >> 1) % 4], q.x, q.z, 1.9, q.way) : prop('yew', [[0, 4, 1][(q.k >> 1) % 3]], q.x, q.z, 0.9),
    q => q.k % 3 === 0 ? prop('parterre', [q.k % 4], q.x, q.z, 3, q.in) : q.k % 3 === 1 ? prop('stoneBench', [], q.x, q.z, 1, q.in) : prop('flowerUrn', [q.k % 4], q.x, q.z, 0.8)
  ];
  for (let m = A, k = 0; m < OUT; m += 52, k++) for (const sd of BOTH) along(m, min(OUT, m + 52), 5.4, [sd], 6.6, GARDEN[(k * 3 + (sd > 0 ? 2 : 0) + (k >> 2)) % 4]);
  along(A + 8, OUT, 21, BOTH, 3.6, q => prop('flagMast', [q.k % 4], q.x, q.z, 0.4, q.way)); along(A + 18, OUT, 42, BOTH, 4, q => prop('banner', [q.k % 2 * 3], q.x, q.z, 0.35, q.way));
  along(A, OUT, 11, BOTH, k => 10.4 + k % 2 * 2, q => q.k % 3 === 2 ? prop('hedge', [7, 1.2, 1], q.x, q.z, 2.2, q.way) : tree(q.x, q.z, [[2], [4], [1, 2]][q.k % 5 % 3], 0.62));
  along(A + 13, OUT, 26, BOTH, 9.2, q => q.k % 3 === 0 ? prop('buffet', [], q.x, q.z, 2, q.in) && prop('waiter', [q.k & 1], q.x + q.s.tx * 2.9, q.z + q.s.tz * 2.9, 0.5, q.in) : q.k % 3 === 1 ? prop('supper', [n4(), 1], q.x, q.z, 1.8, rnd()) : prop('iceCreamCart', [q.k % 4], q.x, q.z, 1.5, q.in));

  // ---------- between the pavilions and behind them: lawns with trees, lamps, parties; woods up to the horizon ----------
  scatter(-460, -1040, 320, -340, 3000, 'S06', 13, 130, (x, z, d, k) => { const t = HALL(x, z) ? 99 : k % 14; t > 90 ? 0 : t < 7 ? tree(x, z, [[2], [1], [4], [3], [0], [2], [4]][t], 0.8) : t === 7 ? prop('parterre', [n4()], x, z, 3.1, rnd()) : t === 8 ? prop('lanternPost', [], x, z, 0.4) : t === 9 ? prop('pool', [], x, z, 6, rnd() * 3) : t === 10 ? prop('hydrangea', [n4()], x, z, 1.3, rnd() * 6) : t === 11 ? prop('statue', [k % 3, 0], x, z, 1, rnd() * 6) : t === 12 ? prop('marquee', [n4()], x, z, 5.4, rnd() * 6) : folk(x, z, undefined, 0.7); });
  scatter(-700, -1230, 420, -760, 1000, 'S06', 110, 420, (x, z) => tree(x, z, [0, 3, 5, 1], 1.35));
  for (let k = 0; k < 1500; k++) { const x = -800 + rnd() * 1580, z = -470 + rnd() * 460; if (roadAway(x, z) > 45) tree(x, z, x > 560 ? [2] : [0, 1, 5, 2, 3], x > 560 ? 0.8 : 1.15); } // the north shore, among its hotels and down to the bay

  // ---------- the Diamond Fountain: its jets, the garden on its island, the public round the last floor ----------
  const f = FLOORS[9], jets = []; for (let k = 0; k < 24; k++) jets.push([21.6, k / 24 * TAU, 5.5, 1.2]); for (let k = 0; k < 12; k++) jets.push([11.6, (k + 0.5) / 12 * TAU, 8, 1.5]);
  const jet = Object.values(h.zones('jetPlaceExtravaganza', skin))[0], J = new THREE.InstancedMesh(jet, skin.spray, jets.length), mt = new THREE.Matrix4(); J.userData.dyn = 1; J.name = 'jets'; J.renderOrder = 3; h.scene.add(J);
  const play = t => { jets.forEach(([r, a, ht, w], k) => { const e = ht * (0.76 + 0.24 * sin(t * 1.1 + (r > 15 ? a * 2 : -a * 3))); mt.makeScale(w, e, w).setPosition(f.x + cos(a) * r, f.y + (r > 15 ? 0.6 : 1.9), f.z + sin(a) * r); J.setMatrixAt(k, mt); }); J.instanceMatrix.needsUpdate = true; }; play(0); J.computeBoundingSphere();
  for (let k = 0; k < 8; k++) { const a = k * PI / 4, x = f.x + cos(a) * 20, z = f.z + sin(a) * 20; h.emis(c.near(h, f.x + cos(a) * 48, f.z + sin(a) * 48), x, f.y + 3.4, z, 0xd8ecff, 26, 0.7); }
  for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, x = f.x + cos(a) * 28.6, z = f.z + sin(a) * 28.6, o = PI / 2 - a; k % 3 === 0 ? prop('rosebed', [k % 4], x, z, 1.9, o) : k % 3 === 1 ? folk(x, z, undefined, 0.4) : prop('yew', [[1, 3][k % 2]], x, z, 0.8); }
  for (const [r, n] of [[4, 44], [8.5, 34], [13, 30]]) for (let k = 0; k < n; k++) { const a = (k + r % 1) / n * TAU, x = f.x + cos(a) * (f.b + r), z = f.z + sin(a) * (f.b + r), t = (k * 3 + floor(r)) % 7, o = -PI / 2 - a; r < 5 ? t < 5 ? folk(x, z, PI - a, 0.4) : prop('stoneBench', [], x, z, 1, o) : t < 2 ? tree(x, z, [2, 4], 0.65) : t === 2 ? prop('pool', [], x, z, 3.3, PI / 2 - a) : t === 3 ? prop('showCar', [k % 6, k % 8], x, z, 3.5, o) : t === 4 ? prop('statue', [k % 3, 1], x, z, 0.9, PI - a) : t === 5 ? prop('hydrangea', [n4()], x, z, 1.3) : prop('flagMast', [k % 4], x, z, 0.4); }

  // ---------- the finish: the grandstand is full, music and champagne on the other side ----------
  { const [, x, z, t] = V('S06_GRANDSTAND'), s = S[c.near(h, x, z)], a = -t * PI / 180, back = sin(a) * (s.x - x) + cos(a) * (s.z - z) < 0 ? PI : 0, w = a + back, on = (u, v) => [x + cos(w) * u + sin(w) * v, z - sin(w) * u + cos(w) * v], y = V('S06_GRANDSTAND')[7].includes('o') ? s.y : surface(x, z);
    for (let i = 0; i < 9; i++) for (let u = -40.6, k = 0; u < 41; u += 1.02, k++) { const e = c.hash(i, k, 3); if (e < 0.2) continue; const [X, Z] = on(u, 7.95 - i * 1.5); put((k + i) & 1 ? 'manExtravaganza' : 'womanExtravaganza', [floor(e * 977) % 6, e > 0.93 ? 2 : 3], X, y + 1.2 + i * 0.75, Z, w - PI / 2, 1, 1); } }
  { const q = edgeAt(at(END + 24), 1, 8); for (let k = 0; k < 7; k++) { const x = q.x - q.s.tx * (k - 3) * 1.8, z = q.z - q.s.tz * (k - 3) * 1.8, a = q.in - 0.6 + k * 0.2; if (prop('musician', [k % 4], x, z, 0.55, a - PI / 2)) prop('musicStand', [], x + sin(a), z + cos(a), 0.3, a - PI / 2); } }

  // ---------- the end of the run: a garden under strings of lamps, the chairs before the orchestra, the railing over the bay ----------
  { const e = S[at(OUT)], [, x, z, t] = V('S06_BELVEDERE'), a = -t * PI / 180, w = a + (sin(a) * (e.x - x) + cos(a) * (e.z - z) < 0 ? PI : 0), on = (u, v) => [x + cos(w) * u + sin(w) * v, z - sin(w) * u + cos(w) * v], stage = S[c.near(h, x, z)].y - 0.05; // u: along the stage, v: towards the road
    for (let k = 0; k < 9; k++) { const [X, Z] = on(-6.4 + k * 1.6, 1.6 - Math.abs(k - 4) * 0.2); put('musicianExtravaganza', [k % 4], X, stage + 1.7, Z, w - PI / 2, 1, 1); }
    // (the samples of the track go on past the end of the road: `free` refuses the whole garden, which is laid by hand)
    const lay = (n, args, u, v, ry = 0, s = 1, away = 1) => { const [X, Z] = on(u, v); take(X, Z, 0.5); put(n + 'Extravaganza', args, X, surface(X, Z), Z, w + ry, s, away); }, far = hypot(e.x - x, e.z - z) - 10; // far: the back of the limousines
    for (let r = 0; r < 5; r++) for (let k = 0; k < 16; k++) { const u = (k - 7.5) * 1.15 + (k > 7 ? 0.9 : -0.9), v = 12 + r * 1.9; lay('chair', [], u, v, PI / 2); if (c.hash(r, k) < 0.75) lay(k & 1 ? 'man' : 'woman', [(k * 5 + r) % 6, 3], u, v, PI / 2); }
    for (let v = 24, r = 0; v < far; v += 6.6, r++) for (const q of BOTH) { lay('parterre', [(r + (q > 0)) % 4], q * 6.4, v); lay('rosebed', [(r + 2) % 4], q * 11.6, v, PI / 2); lay('lanternPost', [], q * 2.9, v + 3.3, 0, 1, 0); lay(r % 2 ? 'couple' : 'group', [(r + (q > 0)) % 4], q * 1.5, v + (q > 0 ? 1.6 : -1), r * 2 + q); lay(r % 2 ? 'stoneBench' : 'statue', r % 2 ? [] : [r % 3, 1], q * 15, v, r % 2 ? -q * PI / 2 : 0, 1, 0); }
    for (let v = 10, r = 0; v < far - 2; v += 6, r++) for (const q of BOTH) { lay('yew', [[3, 1][r % 2]], q * 18, v, 0, 1, 0); lay('supper', [r % 4, 1], q * 21.5, v + 2, r); lay(r % 3 ? 'man' : 'waiter', r % 3 ? [r % 6, 0] : [1], q * 19.9, v + 3.6, r * 2); lay('plane', [2 + r % 2], q * (26 + r % 2 * 2), v, r * 2, 0.75, 0); lay('hydrangea', [r % 4], q * 30.5, v + 3, r); } }
  return (dt, now, car) => { if (J.visible = !car || metre(car.idx) > 6300) play(h.time() + 7); };
});
