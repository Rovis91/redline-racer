// "steam", called by scenery-steam.js before the vegetation: one strong motif per sector, big enough to be read at full speed, most of it over the road or against it.
// Grand Station: the arch, the clock tower, the hill town. Tea Highlands: the aerial ropeway. Spiral Loop: the monastery on its hill, prayer flags, banners and wheels. Gorge: the banyans, cliffs and falls. Bazaar: canopies, tall houses, elephants. Iron Works: fire and smoke.
// Returns the tick of what moves (wheels, ropeway, smoke, mist, embers).
(window.STEAM = window.STEAM || {}).soul = ({ h, g, S, N, T, at, skin, put, along, span, take, hsh, dist, free, WORKS, TOWN, WATER, PLACES, HILL }) => {
  const { THREE } = h, each = (a, b, step, f) => { for (let m = a, k = 0; m < b; m += step, k++) f(m, k); }, one = SKIN_STEAM.mat(h), D = new THREE.Object3D(); D.rotation.order = 'YZX';
  const spot = (m, sd, off) => { const s = S[at(m)], [x, z] = PLACERS.edgePt(s, sd, s.a + off); return { x, z, y: Math.min(g.hAt(x, z), s.y + 60), ry: Math.atan2(s.tz * sd, -s.tx * sd), s }; }; // front (+Z) towards the road
  // a big piece beside the road, its footprint kept clear of plants
  const big = (label, m, sd, off, w, d, o = {}) => { const p = spot(m, sd, off); if (dist(p.x, p.z) < off - 2) return null; take(p.x, p.z, w, d, p.ry); put(label, p.x, p.y + (o.dy || 0), p.z, p.ry + (o.t || 0), o); return p; };
  const batch = (label, n, a = []) => { const m = new THREE.InstancedMesh(SKIN_STEAM.solid(SHAPES[label](...a), skin), one, n); m.frustumCulled = false; m.castShadow = true; m.userData.dyn = 1; h.scene.add(m); return m; };

  // ---------- Grand Station ----------
  span('arcGare', 236); span('pontSignaux', 372); span('pontSignaux', 5040); big('tourHorloge', 252, 1, 9, 8, 8);
  for (const [m, sd, off, k] of [[150, -1, 92, 1], [330, -1, 78, 0], [415, -1, 96, 2], [2420, -1, 60, 2], [2880, -1, 105, 1], [2985, -1, 120, 0], [4080, -1, 74, 1], [4260, -1, 78, 0], [4930, -1, 92, 2]]) big('village', m, sd, off, 72, 46, { a: [k] });

  // ---------- Tea Highlands: the ropeway comes down the slope, over the road, to the factory ----------
  span('galerieThe', 690);
  const A = spot(545, -1, 60), B = spot(905, 1, 42), tops = [], len = Math.hypot(B.x - A.x, B.z - A.z), dir = Math.atan2(B.x - A.x, B.z - A.z), nPy = Math.round(len / 62);
  for (let i = 0; i <= nPy; i++) { let f = i / nPy, x, z; for (let q = 0; q < 8; q++) { x = A.x + (B.x - A.x) * f; z = A.z + (B.z - A.z) * f; if (dist(x, z) > 5) break; f += (i < nPy / 2 ? -1 : 1) * 9 / len; } const y = g.hAt(x, z) - 0.4; tops.push([x, y + 16.5, z]); take(x, z, 6, 6, dir); put('pyloneThe', x, y, z, dir); }
  const cx = Math.cos(dir), cz = -Math.sin(dir), seg = [0]; for (let i = 1; i < tops.length; i++) seg.push(seg[i - 1] + Math.hypot(tops[i][0] - tops[i - 1][0], tops[i][2] - tops[i - 1][2]));
  const LEN = seg[seg.length - 1], onRope = (u, o) => { let i = 1; while (i < seg.length - 1 && seg[i] < u) i++; const t = (u - seg[i - 1]) / (seg[i] - seg[i - 1]), a = tops[i - 1], b = tops[i]; return [a[0] + (b[0] - a[0]) * t + cx * o, a[1] + (b[1] - a[1]) * t - 6 * t * (1 - t), a[2] + (b[2] - a[2]) * t + cz * o]; };
  { const rope = new THREE.CylinderGeometry(0.06, 0.06, 1, 5, 1, true).rotateX(Math.PI / 2), l = []; for (const o of [-2.2, 2.2]) for (let u = 0; u < LEN - 1; u += LEN / 60) { const a = onRope(u, o), b = onRope(Math.min(LEN, u + LEN / 60), o); l.push([a, b]); } const m = new THREE.InstancedMesh(rope, h.mat('paint', { c: 0x2a2624 }), l.length); l.forEach(([a, b], i) => { D.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); D.lookAt(...b); D.scale.set(1, 1, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.02); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); D.scale.set(1, 1, 1); D.rotation.set(0, 0, 0); h.scene.add(m); }
  const CARS = 12, trays = [0, 1].map(k => batch('nacelleTheSteam', CARS, [k])); // loaded on the way down, sacks on the way back
  each(565, 960, 11, (m, k) => { for (const sd of [-1, 1]) { const q = spot(m + 4 * hsh(k, sd), sd, 4 + 16 * hsh(k, sd + 5)); if (dist(q.x, q.z) > 3 && free(q.x, q.z, 1.5)) put('cueilleuse', q.x, q.y, q.z, 6.28 * hsh(k, sd + 8), { a: [(k + (sd > 0)) % 3] }); } });

  // ---------- Spiral Loop: the monastery in the middle, seen all the way round ----------
  span('porteTemple', 1122); { const [x, z] = HILL, y = g.hAt(x, z); take(x, z, 62, 48, 0); put('monastere', x, y - 0.6, z, Math.PI, { s: 1.35 }); for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283, X = x + Math.cos(a) * 50, Z = z + Math.sin(a) * 46; put('banniere', X, g.hAt(X, Z) - 0.3, Z, -a, { a: [k % 5], s: 1.2 }); } }
  for (const [m, k] of [[1215, 0], [1345, 1], [1480, 0], [1660, 1], [1800, 0], [1935, 1], [2075, 0]]) span('drapeauxRoute', m, 0, { a: [k] });
  const FANS = [[1185, 1335, 1], [1820, 1925, -1], [1945, 2065, 1]]; for (const [a, b, sd] of FANS) each(a, b, 7, (m, k) => along('banniere', m, sd, 2.2, { a: [k % 5], t: Math.PI / 2 }));
  const wheels = []; for (const [a, b, sd] of [[1500, 1640, 1], [1685, 1790, -1]]) each(a, b, 6.1, m => { const p = spot(m, sd, 2.6); along('galerieMoulins', m, sd, 2.6); for (const [x, y, z] of MOULINS_STEAM) wheels.push([p.x + x * Math.cos(p.ry) + z * Math.sin(p.ry), Math.min(p.y, p.s.y + 6) + y, p.z - x * Math.sin(p.ry) + z * Math.cos(p.ry), wheels.length]); });
  const drums = [0, 1].map(k => { const l = wheels.filter((w, i) => i % 2 === k); return [batch('moulinSteam', l.length, [k]), l]; });
  big('stupa', 1700, 1, 20, 28, 28); big('stupa', 2350, 1, 26, 28, 28); for (const [m, sd, k] of [[1160, -1, 0], [1400, -1, 1], [1590, -1, 0], [2010, -1, 1], [2130, 1, 0]]) big('rocherMani', m, sd, 7, 9, 8, { a: [k] });

  // ---------- Monsoon Gorge: under the trees, then between the walls ----------
  span('porteRuine', 2610); span('banian', 2715); span('banian', 3480, 1); span('pontCordes', 3318); span('banian', 3700);
  { const wall = (a, b, sd, falls) => { for (let m = a, k = 0; m < b; k++) { const fall = falls && Math.abs(m + 16 - falls) < 8.1, L = fall ? 32 : 16, i = at(m + L / 2), s = S[i], [x, z] = PLACERS.edgePt(s, sd, s.a + 1.8); put(fall ? 'paroiCascade' : 'paroi', x, s.y - 0.4, z, h.across(s) + (sd < 0 ? Math.PI : 0), { a: fall ? [] : [k % 3], over: 1, sz: 1.08 }); take(x + sd * -s.tz * 6, z + sd * s.tx * 6, 13, L, h.across(s)); m += L; } };
    wall(3228, 3420, -1, 3340); wall(3350, 3446, 1); wall(3530, 3674, 1, 3610); wall(2640, 2700, -1); }
  span('drapeauxRoute', 2830); span('drapeauxRoute', 3056, 1); each(WORKS.viaduct[0] + 12, WORKS.viaduct[1] - 8, 17, m => { for (const sd of [-1, 1]) along('lampadaire', m, sd, 0.9, { any: 1, level: 1, over: 1, x: 1 }); });
  each(2570, 3760, 8, (m, k) => { if (m > WORKS.viaduct[0] - 12 && m < WORKS.viaduct[1] + 12 || m > WORKS.cutting[0] - 14 && m < WORKS.cutting[1] + 10) return; for (const sd of [-1, 1]) for (const r of [0, 1]) { const q = spot(m + 5 * hsh(k, r + sd * 3), sd, 6 + r * 13 + 6 * hsh(k, sd + r * 7)); if (dist(q.x, q.z) < 5 || !free(q.x, q.z, 3)) continue; put('arbreGeant', q.x, q.y - 0.5, q.z, 6.28 * hsh(k, r + 11), { a: [(k + r + (sd > 0)) % 3, r], s: 0.8 + 0.4 * hsh(k, r + 17) }); take(q.x, q.z, 3, 3, 0); } });

  // ---------- the high viaduct: it crosses the gorge and the road, in front of the race all along the lower one; two trains follow each other on it ----------
  const HIGH = (() => { const s = S[at(3032)], dx = -s.tz, dz = s.tx, y = s.y + 24, ry = Math.atan2(dx, dz), o = { sx: 0.36, over: 1 }, P = q => [s.x + dx * q, s.z + dz * q], low = q => g.hAt(...P(q)), ends = [];
    put('pontSpirale', s.x, y, s.z, ry, { ...o, a: [0] });
    for (const e of [-1, 1]) { const [x, z] = P(e * 17.8), foot = y - 28, H = foot - low(e * 17.8) + 3; if (H > 0) h.pose('boxMesh', skin.stone, h.scene, [x, foot - H / 2 + 0.5, z], 11.6, H, 5).rotation.y = ry; // its feet, down to the ground
      let q = 31; for (; q < 340 && low(e * (q - 11)) < y - 3; q += 22) { const [X, Z] = P(e * q); put('viaducBay', X, y, Z, ry, { ...o, a: [Math.ceil(Math.max(15, y - Math.min(low(e * q - 4), low(e * q + 4)) + 3) / 4) * 4] }); take(X, Z, 16, 22, ry); } ends.push(e * (q - 11)); }
    return { P, y, ry, a: ends[0], b: ends[1] }; })();
  const TRAIN = [['locoStatique', [1], 0], ['wagonCharbon', [], 7.4], ...[0, 1, 2, 3, 4, 5].map(i => ['voiture', [], 16 + i * 9.8])], ROWS = [...new Set(TRAIN.map(t => t[0]))].map(l => { const r = TRAIN.filter(t => t[0] === l); return [batch(l + 'Steam', r.length * 2, r[0][1]), r.map(t => t[2])]; });

  // ---------- Hill Bazaar: a street under canopies ----------
  each(TOWN[0] + 62, TOWN[1] - 50, 27, (m, k) => { if (Math.abs(m - WORKS.footbridge) > 16) span('velum', m, 0, { a: [k % 3] }); });
  for (const [m, sd, k, t] of [[3822, 1, 0, 0.5], [3838, 1, 1, 0.2], [4052, -1, 0, -0.4], [4215, 1, 1, 0.3], [4395, -1, 0, 0.3], [4409, -1, 1, 0], [243, -1, 0, 0.4], [26, 1, 1, 0.3], [1140, -1, 0, 0.5], [1106, 1, 1, 0.4]]) { const p = spot(m, sd, 6.4); put('elephant', p.x, p.y, p.z, p.ry - Math.PI / 2 + t, { a: [k], s: 1.15 }); take(p.x, p.z, 7, 7, p.ry); }
  big('temple', 4190, -1, 15, 16, 16); big('temple', 3800, -1, 17, 16, 16); big('tourHorloge', 4345, 1, 10, 8, 8);

  // ---------- Iron Works: under the coal bridge, through the fires ----------
  span('portiqueCharbon', 4576); span('grueLevage', 4842); span('voiture', 4842, 0, { dy: 10.2, s: 1.25 }); span('portiqueCharbon', 4925, 1); const stacks = [];
  for (const [m, sd, off] of [[4545, 1, 26], [4815, -1, 30], [4985, 1, 32]]) { const p = big('cheminees', m, sd, off, 22, 12); if (p) for (const [x, y, z] of CHEMINEES_STEAM) stacks.push([p.x + x * Math.cos(p.ry) + z * Math.sin(p.ry), p.y + y, p.z - x * Math.sin(p.ry) + z * Math.cos(p.ry)]); }
  const fires = []; for (const [m, sd] of [[4606, -1], [4880, 1]]) { const p = big('hautFourneau', m, sd, 15, 24, 20); if (p) fires.push([p.x + Math.sin(p.ry) * 8, p.y + 2, p.z + Math.cos(p.ry) * 8]); } for (const [m, sd] of [[4622, 1], [4790, -1], [4804, -1], [4862, -1]]) { const p = big('coulee', m, sd, 4, 12, 5); if (p) fires.push([p.x, p.y + 1, p.z]); }

  // ---------- what moves ----------
  const mists = []; { const [a, b] = WORKS.viaduct; each(a - 10, b + 10, 13, (m, k) => { for (const sd of [-1, 1]) { const s = S[at(m)], [x, z] = PLACERS.edgePt(s, sd, s.a + 16 + 40 * hsh(k, sd)); mists.push([x, WATER + 6 + 16 * hsh(k, sd + 2), z]); } }); mists.push(...[[3340, -1], [3610, 1]].flatMap(([m, sd]) => { const p = spot(m, sd, 6); return [[p.x, p.s.y + 2, p.z], [p.x, p.s.y + 3, p.z]]; })); }
  const jit = a => (Math.random() - 0.5) * a, any = l => l[Math.random() * l.length | 0]; let smoke, mist, ember, steam, dT = 0, clock = 0, dS = 0, dM = 0, dE = 0; const turn = 0.09;
  return dt => { if (!smoke) { smoke = h.softPuffs(260, [0.3, 0.27, 0.26], 0.6, 7, 0.25, 3.4, 4); mist = h.softPuffs(200, [0.95, 0.9, 0.86], 0.3, 7, 0.2, 5, 14); ember = h.softPuffs(160, [1, 0.55, 0.12], 1, 1.6, 0.6, 0.14); steam = h.softPuffs(120, [0.93, 0.91, 0.88], 0.7, 3.4, 0.9, 1.4, 5); } clock += dt;
    for (const [m, l] of drums) { l.forEach(([x, y, z, i], j) => { D.position.set(x, y, z); D.rotation.set(0, clock * (1.6 + 1.4 * hsh(i, 3)), 0); D.updateMatrix(); m.setMatrixAt(j, D.matrix); }); m.instanceMatrix.needsUpdate = true; }
    trays.forEach((m, k) => { for (let i = 0; i < CARS; i++) { const f = (clock * 5 / LEN + i / CARS) % 1, [x, y, z] = onRope((k ? 1 - f : f) * LEN, k ? 2.2 : -2.2); D.position.set(x, y, z); D.rotation.set(turn * Math.sin(clock * 1.3 + i), dir, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); } m.instanceMatrix.needsUpdate = true; });
    { const L = HIGH.b - HIGH.a, V = 14, head = k => HIGH.a + (clock * V + k * L / 2) % L; for (const [m, l] of ROWS) { for (const k of [0, 1]) l.forEach((back, i) => { const q = HIGH.a + (((head(k) - back * 1.5 - HIGH.a) % L) + L) % L, [x, z] = HIGH.P(q); D.position.set(x, HIGH.y + 1.1, z); D.rotation.set(0, HIGH.ry - Math.PI / 2, 0); D.scale.setScalar(1.5); D.updateMatrix(); D.scale.setScalar(1); /* larger than life, above the parapet: seen from far below */ m.setMatrixAt(k * l.length + i, D.matrix); }); m.instanceMatrix.needsUpdate = true; }
      for (dT += dt * 22; dT > 1; dT--) { const [x, z] = HIGH.P(head(Math.random() * 2 | 0) + 2); steam.emit(x, HIGH.y + 6.6, z, jit(1), 3 + Math.random(), jit(1)); } }
    if (stacks.length) for (dS += dt * 26; dS > 1; dS--) { const [x, y, z] = any(stacks); smoke.emit(x, y + 0.5, z, 2.5 + jit(1), 4 + Math.random() * 2, 1 + jit(1)); }
    for (dM += dt * 22; dM > 1; dM--) { const [x, y, z] = any(mists); mist.emit(x + jit(20), y, z + jit(20), jit(1.6), 0.6 + Math.random() * 0.5, jit(1.6)); }
    if (fires.length) for (dE += dt * 60; dE > 1; dE--) { const [x, y, z] = any(fires); ember.emit(x + jit(7), y, z + jit(4), jit(4), 4 + Math.random() * 7, jit(4)); }
    if (dt > 0) for (const f of [smoke, mist, ember, steam]) f.step(dt); };
};
