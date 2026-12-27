// "piliers", what lives: the cloud layers and their shadows, the mist sheets and the banks drifting among the pillars, the falls, the cable car,
// the prayer flags, the lift cabins, birds, smoke and spray, and the placed sounds. Called last (ZONES of scenery-piliers.js): the other zone files declare (FALLS, FLAGS, CABINS, SITES), this one builds.
// One wind, to the west (-x). Everything animates on the tick's dt (pause freezes it). Nothing here stands on the roadway or collides. Costs: see "Draw passes" at each block.
(window.PILIERS = window.PILIERS || {}).vie = ({ h, g, S, N, at, idx, nz, LIFE, flows, FALLS, FLAGS, CABINS, SITES, MAT, THREE }) => {
  const { edgePt, inst } = PLACERS, V3 = THREE.Vector3, DS = THREE.DoubleSide, TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const soft = (label, o, ...a) => h.mat(label, { emis: 1, transparent: true, depthWrite: false, smooth: 1, side: DS, ...o }, ...a); // a self-lit translucent material, linear filtering: mist, veils of water

  // ---------- the sea of clouds and the mist: horizontal layers that slide west at different speeds (parallax from the car). From below: cloud shadows on the sea (y 84), a second thinner cloud layer (88),
  // three mist sheets (100, 120, 140) that whiten the feet of the pillars in steps. All stay 10 m or more under the lowest road (150): never on the roadway. 5 draw passes
  const layer = (y, m, ro, size = 9000) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); o.rotation.x = -Math.PI / 2; o.position.set(650, y, -500); o.renderOrder = ro; h.scene.add(o); };
  const sheetMat = (v, c, op, rep) => soft('brumePiliers', { c, opacity: op, rep: [rep, rep * 1.7], side: THREE.FrontSide }, v); // patches stretched along the wind
  layer(84, flows(sheetMat(0, 0x6f93a6, 0.55, 9), 0.0011, 0.0003), 1, 12000); layer(88, flows(sheetMat(1, 0xffffff, 0.8, 31), 0.0042, 0), 2, 12000);
  [[100, 0.7, 0.004], [120, 0.6, 0.0065], [140, 0.5, 0.009]].forEach(([y, op, u], k) => layer(y, flows(sheetMat(k & 1, 0xffffff, op, 30 - k * 4), u, k * 0.0006), 3 + k));

  // the cloud decks: the sheets above are flat, the road climbs from 150 to 225, so from the high stretches the valley (shoulders, slopes, floor) showed through them. Two decks that follow the road at 6 and 16 m under it
  // (a lower envelope of the road's altitude, rising 0.02 m per metre away from it): from the corniches, the bridge and the descent nothing is seen below the road but white and the pillars standing out of it. They fade out toward the edge of the map
  { const R = 2300, n = 46, step = 2 * R / n, base = (x, z) => { let m = 1e9; for (let i = 0; i < N; i += 3) m = Math.min(m, S[i].y + 0.02 * Math.hypot(S[i].x - x, S[i].z - z)); return m; };
    const grid = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = 650 - R + i * step, z = -500 - R + j * step; grid.push([x, base(x, z), z, clamp((R - 100 - Math.max(Math.abs(x - 650), Math.abs(z + 500))) / 500)]); }
    [[6, 0.92, 0.0035, 22], [16, 0.7, 0.006, 17]].forEach(([dy, op, u, rep], k) => { const G = new THREE.BufferGeometry(), P = [], U = [], C = [], I = [];
      grid.forEach(([x, y, z, a], q) => { P.push(x, y - dy, z); U.push((q % (n + 1)) / n * rep, Math.floor(q / (n + 1)) / n * rep * 1.7); C.push(1, 1, 1, a); });
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); G.setIndex(I);
      const o = new THREE.Mesh(G, flows(soft('brumePiliers', { c: 0xffffff, opacity: op, vertexColors: true, side: THREE.FrontSide }, k), u, 0)); o.renderOrder = 5 + k; o.frustumCulled = false; h.scene.add(o); }); }

  // ---------- banks of mist among the pillars: long soft quads that turn to the car (round the vertical), form, drift west and dissolve. They cross the pillars between a third and two thirds of their height:
  // the ranks. None within 150 m of a road, and those within 300 m stay under it (mist in the ravine): a bank is never between the car and its next bend. One geometry rewritten each frame: 1 draw pass
  const BANKS = [], bank = (x, y, z, w, ht, op = 0.6, span = 260, v = 3, ph = nz(x, z), o = {}) => BANKS.push({ x, y, z, w, ht, op, span, v, ph, rise: 0, grow: 0, from: 0.5, far: 1, c: 1, ...o });
  // puff(point, n, w, colour, { … }): a small plume at a point, n quads of the same batch one after the other: each is born at the point, rises, drifts west, grows and fades (smoke of a chimney, spray where water breaks)
  const puff = ([x, y, z], n, w, c, op, span, v, rise, grow = 1.5) => { for (let k = 0; k < n; k++) bank(x, y, z, w, w, op, span, v, (k + nz(x + k, z)) / n, { rise, grow, from: 0, far: 0, c }); };
  for (let k = 0; k < 90; k++) { const a = (k + nz(k, 41)) / 90 * TAU, R = 80 + 1250 * nz(k, 43), x = 650 + Math.cos(a) * R, z = -500 - Math.sin(a) * R, d = g.dAt(x, z), ht = 55 + 60 * nz(k, 47), low = S[PLACERS.near(h, x, z)].y - 8 - ht / 2;
    if (d < 150 || (d < 300 && low < 150)) continue; bank(x, d < 300 ? Math.max(150, low - 30 * nz(k, 45)) : 160 + 140 * nz(k, 45), z, (220 + 260 * nz(k, 49)) * (d < 300 ? 0.6 : 1), ht, 0.6 + 0.3 * nz(k, 51)); }
  const banksBuild = () => { const G = new THREE.BufferGeometry(); let P, C, mesh; // (called at the end: the falls add their own banks)
    { const m = BANKS.length, U = new Float32Array(m * 8), I = []; P = new Float32Array(m * 12); C = new Float32Array(m * 16).fill(1); for (let k = 0; k < m; k++) { U.set([0, 0, 1, 0, 1, 1, 0, 1], k * 8); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
      G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(C, 4)); G.setIndex(I);
      mesh = new THREE.Mesh(G, soft('bancBrumePiliers', { c: 0xf2f7f8, vertexColors: true })); mesh.frustumCulled = false; mesh.userData.dyn = 1; mesh.renderOrder = 8; h.scene.add(mesh); }
    LIFE.push((dt, car, t) => { const cx = car ? car.x : 300, cz = car ? car.z : -180; BANKS.forEach((b, k) => { const u = (t * b.v / b.span + b.ph) % 1, x = b.x + b.span * (b.from - u), dx = x - cx, dz = b.z - cz, l = Math.hypot(dx, dz) || 1, e = 1 + b.grow * u, rx = -dz / l * b.w / 2 * e, rz = dx / l * b.w / 2 * e;
        // a far bank thins as the car comes within 400 m and is gone at 150: it stays a far thing, a quad never cuts through the view; a plume is small and beside the road: it only fades beyond 300 m
        const a = b.op * ease(Math.min(u * (b.far ? 1 : 3), 1 - u) / 0.2) * (b.far ? ease((l - 150) / 250) : ease((320 - l) / 60)), yc = b.y + b.rise * u, y0 = yc - b.ht / 2 * e, y1 = yc + b.ht / 2 * e;
        P.set([x - rx, y0, b.z - rz, x + rx, y0, b.z + rz, x + rx, y1, b.z + rz, x - rx, y1, b.z - rz], k * 12); for (let j = 0; j < 4; j++) { const q = k * 16 + j * 4; C[q] = C[q + 1] = C[q + 2] = b.c; C[q + 3] = a; } });
      G.attributes.position.needsUpdate = G.attributes.color.needsUpdate = true; }); };

  // ---------- the falls (FALLS: the three tower falls, the plateau fall; then the cascade of the buttress). A fall is several sheets side by side, of different widths: a sheet is a grid that bulges toward the viewer, its width and its line
  // wander from one row to the next, its sides fade out (alpha per vertex). Three batches for all the falls, 3 draw passes: the body (veil of water, the rock shows through its gaps), the white water in front of it, faster, and the pools
  const batch = () => ({ P: [], U: [], C: [], I: [] }), body = batch(), veil = batch(), pool = batch(), SPRAYS = []; // SPRAYS: where water breaks: [x, y, z, strength]
  // sheet(batch, rows, across, out, { seed, tile, bulge, wild }): rows from the lip down = [x, y, z, width, alpha, brightness]; across, out = unit vectors in plan; tile = metres of fall per repeat of the texture (the speed follows it); wild = how much the width wanders
  const sheet = (B, rows, ax, out, { seed = 0, tile = 10, bulge = 0.12, wild = 0.3 } = {}) => { const n = 6, b = B.P.length / 3; let v = 0; rows.forEach(([x, y, z, w, a, c], i) => { const q = rows[i - 1]; if (q) v -= Math.hypot(x - q[0], y - q[1], z - q[2]) / tile;
      const W = w * (1 + wild / 2 * Math.sin(i * 0.55 + seed * 2.4)), side = w * wild * 0.25 * Math.sin(i * 0.38 + seed);
      for (let j = 0; j <= n; j++) { const u = j / n, l = (u - 0.5) * W + side, o = bulge * w * Math.sin(Math.PI * u); B.P.push(x + ax[0] * l + out[0] * o, y, z + ax[1] * l + out[1] * o); B.U.push(seed * 0.37 + u * Math.max(0.3, w / tile * 1.6), v); B.C.push(c, c, c, j % n ? a : 0);
        if (i && j) { const k = b + i * (n + 1) + j; B.I.push(k - n - 2, k - 1, k - n - 1, k - n - 1, k - 1, k); } } }); };
  const flush = (B, m, ro) => { const G = new THREE.BufferGeometry(); [['position', B.P, 3], ['uv', B.U, 2], ['color', B.C, 4]].forEach(([k, a, n]) => G.setAttribute(k, new THREE.Float32BufferAttribute(a, n))); G.setIndex(B.I); G.computeVertexNormals(); const o = new THREE.Mesh(G, m); o.renderOrder = ro; o.frustumCulled = false; o.userData.dyn = 1; h.scene.add(o); };
  // the far falls: the water follows its path (the rock profile, see fallPath in scenery-piliers.js), widens as it drops and dissolves in its boil
  for (const [, b, w, hero, path] of FALLS) { const dx = path[1][0] - path[0][0], dz = path[1][2] - path[0][2], l = Math.hypot(dx, dz) || 1, out = [dx / l, dz / l], ax = [-out[1], out[0]], L = path.map(p => (p[0] - path[0][0]) * out[0] + (p[2] - path[0][2]) * out[1]), n = L.length - 1;
    for (let r = 0; r < 12; r++) for (let k = 1; k < n; k++) L[k] = Math.max(L[k], (L[k - 1] + L[k + 1]) / 2); // an even curve, never inside the rock: it does not fold at each ledge
    // strand(batch, metres to the side, width, share of the height where it starts, metres in front, …)
    const strand = (B, lat, wd, from, lift, a, tile, seed) => { const R = []; for (let k = Math.floor(from * n); k <= n; k++) { const f = k / n, t = (f - from) / (1 - from), o = L[k] + lift; R.push([path[0][0] + out[0] * o + ax[0] * lat * (1 + 0.5 * f), path[k][1], path[0][2] + out[1] * o + ax[1] * lat * (1 + 0.5 * f), wd * (0.7 + 0.8 * t), a * Math.min(1, (1 - f) * 7), 0.9 + 0.1 * f]); } sheet(B, R, ax, out, { seed, tile, bulge: 0.3 }); };
    strand(body, 0, w * 1.5, 0, 0, 1, 34, 1); strand(body, w * 1.15, w * 0.5, 0.12, 0, 0.9, 30, 2); strand(body, -w * 1.05, w * 0.35, 0.3, 0, 0.9, 28, 3); strand(veil, w * 0.1, w, 0, 0.8, 1, 26, 4); if (hero) strand(veil, -w * 0.3, w * 0.6, 0.2, 1.4, 1, 22, 5);
    // the boil where the fall enters the clouds (its foot is 3 m over the highest mist sheet): spray beside the road's reach, and two banks that form and drift away
    SPRAYS.push([b[0], b[1] + 1, b[2], 1.4]); bank(b[0] + out[0] * 6, b[1] + 3, b[2] + out[1] * 6, hero ? 90 : 60, hero ? 46 : 34, 0.85, 40, 2.2); bank(b[0] - 14, b[1] + 8, b[2], hero ? 70 : 46, hero ? 32 : 24, 0.7, 60, 3.2); }
  // the cascade of the buttress (descent, PK 3290): one free drop from an overhanging lip, in front of the walkway, then a broad one over the shoulder (SITES.steps), into a plunge pool ringed with boulders (scenery-piliers-descente.js)
  { const [sd, steps] = SITES.steps, s = at(3290), ax = [s.tx, s.tz], [rx, rz] = edgePt(s, sd, roadEdge(s, sd)), ol = Math.hypot(s.x - rx, s.z - rz), out = [(s.x - rx) / ol, (s.z - rz) / ol]; // out: toward the road
    const pt = (o, y, lat = 0) => [rx - out[0] * o + ax[0] * lat, s.y + y, rz - out[1] * o + ax[1] * lat];
    // drop(batch, step, metres along the road, width at the lip and at the foot, metres in front, alpha): it slides over the lip, springs clear of the rock and whitens as it falls
    const drop = (B, [y1, y0, o], lat, w0, w1, lift, a, seed, tile = 9) => { const R = [[...pt(o + 2.6, y1 + 0.15, lat), w0, 0, 0.8], [...pt(o + 0.8 - lift, y1 + 0.2, lat), w0, a, 0.86]], n = Math.ceil((y1 - y0) / 1.3); for (let k = 0; k <= n; k++) { const f = k / n; R.push([...pt(o - 0.15 - lift - 0.8 * Math.sqrt(f), y1 + 0.1 - (y1 - y0) * f, lat), w0 + (w1 - w0) * f, a * Math.min(1, 0.15 + (1 - f) * 7), 0.92 + 0.08 * f]); } sheet(B, R, ax, out, { seed, tile }); };
    // foam(step, lat, width): the band of white water where a drop lands, a low mound rolling forward
    const foam = ([, y, o], lat, w, seed, k = 1) => { for (const B of [body, veil]) sheet(B, [[1.7, 0.1, 0], [1.5, 1, 0.9], [0.9, 1.25, 1], [0.2, 0.85, 1], [-0.4, 0.15, 1], [-0.9, -0.5, 0]].map(([d, up, a]) => [...pt(o - 1.6 + (d - 0.6) * k, y + up * k, lat), w, a, 1]), ax, out, { seed, tile: 3.5, bulge: 0.06, wild: 0.2 }); };
    const [A, Z] = steps;
    drop(body, A, -1.2, 5, 7, 0, 1, 11); drop(body, A, 3.8, 2, 2.8, 0, 1, 12); drop(body, A, -5.2, 0.7, 1.3, 0, 0.9, 13); drop(veil, A, -1.6, 3.4, 5.2, 0.35, 1, 14, 7); drop(veil, A, 3.9, 1.2, 2, 0.35, 1, 18, 7);
    drop(body, Z, 0.2, 10.5, 11.5, 0, 1, 19); drop(body, Z, -6.3, 0.9, 1.3, 0, 0.9, 20); drop(veil, Z, -2, 6, 7.5, 0.35, 1, 21, 7); drop(veil, Z, 3.8, 2.8, 3.6, 0.35, 1, 22, 7);
    foam(A, 0, 11.5, 24, 1.2); foam(Z, 0, 12.5, 25, 1.2);
    // the pool: rings spreading from the foot of the fall, white there, turquoise further out
    { const [cx, cy, cz] = pt(8.6, 0.62), n = 20, r = 5, b = pool.P.length / 3; for (let i = 0; i <= r; i++) for (let j = 0; j <= n; j++) { const t = j / n * Math.PI, f = i / r, lat = Math.cos(t) * 9.2 * f, o = -Math.sin(t) * 6 * f, c = Math.max(0, 1 - f * 1.5); pool.P.push(cx - out[0] * o + ax[0] * lat, cy, cz - out[1] * o + ax[1] * lat); pool.U.push(j / n * 5, -f * 2.2); pool.C.push(0.5 + 0.5 * c, 0.78 + 0.22 * c, 0.8 + 0.2 * c, 1);
        if (i && j) { const k = b + i * (n + 1) + j; pool.I.push(k - n - 2, k - 1, k - n - 1, k - n - 1, k - 1, k); } } }
    for (const [q, lat, k] of [[A, -1.5, 0.5], [A, 3, 0.5], [Z, -3, 0.8], [Z, 3, 0.8]]) SPRAYS.push([...pt(q[2] - 1.8, q[1] + 0.3, lat), k]);
    SITES.cascade = pt(8, 1.5); }
  for (const [a, , , hero] of FALLS) if (!hero && a[1] < 240) { SPRAYS.push([a[0], a[1] + 0.5, a[2], 1]); SITES.lip = a; } // the lip of the plateau fall
  flush(pool, flows(soft('eauPiliers', { vertexColors: true, smooth: 0 }, '#d6ecec'), 0, 0.22), 6); flush(body, flows(soft('chutePiliers', { vertexColors: true }, 0), 0, 0.85), 6); flush(veil, flows(soft('chutePiliers', { vertexColors: true }, 1), 0, 1.25), 7);

  // ---------- smoke and spray, as plumes of the mist batch (the engine's soft particles, h.softPuffs and h.steam, draw nothing at present: see the report): grey smoke at the three tea houses and the incense burner
  // of the ledge temple (the village chimneys are under the canopy, above the frame of the racing camera: none there); white spray where the cascade breaks on each bed and at the lip of the plateau fall. They lean west
  for (const p of [11, 12, 13].map(k => SITES.smoke[k]).filter(Boolean)) puff(p, 4, 3.2, 0.42, 0.8, 7, 1.3, 9, 2); if (SITES.incense) puff(SITES.incense, 3, 1.6, 0.5, 0.7, 3, 0.7, 7, 1.5);
  for (const [x, y, z, k] of SPRAYS) puff([x, y + 1, z], 3, 4.5 * (0.6 + 0.4 * k), 1, 0.55, 5, 2.4, 2.5 * k, 1.2);
  banksBuild();

  // ---------- the moving batch: everything that moves and is made of plain boxes (flags, cabins, lift cabins, bullwheel, birds) is one instanced mesh of unit cubes, tinted per instance: 1 draw pass.
  // cube(colour) reserves one and returns its number; put(k, M) sets its matrix. mob(parts) = a rigid object made of boxes [colour, w, h, d, x, y, z]; move(o, M) places it
  const COLS = [], m4 = new THREE.Matrix4(), mG = new THREE.Matrix4(); let im = null;
  const cube = c => COLS.push(c) - 1, put = (k, M) => im.setMatrixAt(k, M); // (only called from the tick: the batch exists by then)
  const mob = parts => ({ k0: COLS.length, loc: parts.map(([c, w, ht, d, x, y, z]) => { cube(c); return new THREE.Matrix4().makeScale(w, ht, d).setPosition(x, y, z); }) }), move = (o, M) => o.loc.forEach((l, i) => put(o.k0 + i, m4.multiplyMatrices(M, l)));
  const pose = (x, y, z, ry = 0, s = 1) => mG.makeRotationY(ry).scale(new V3(s, s, s)).setPosition(x, y, z);

  // whole(shape, { zone: colour }): a sculpted model as one geometry, its colours in its vertices
  const whole = (shape, tint, ...a) => { const Z = Object.entries(SHAPES[shape](...a)), G = new THREE.BufferGeometry(), c = new THREE.Color(); for (const name of ['position', 'normal', 'uv', 'color']) G.setAttribute(name, new THREE.Float32BufferAttribute(Z.flatMap(([z, g]) => { const A = Array.from(g.attributes[name].array); if (name !== 'color') return A; c.setHex(tint[z]); return A.map((x, i) => x * c.toArray()[i % 3]); }), name === 'uv' ? 2 : 3)); return G; };
  MAT.volant = h.mat('paint', { c: 0xffffff, vertexColors: true, side: DS });

  // prayer flags: one cube per flag, hung from its string by its top edge; it leans downwind and swings, a wave runs along the string. Only the strings within 240 m of the car are rewritten
  { const TINT = [0x2f6fd0, 0xf4f0e6, 0xd8352a, 0x2f9a4a, 0xf0c030], STR = FLAGS.map(([P, n], q) => { const a = P(0), b = P(n), len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.max(4, Math.round(len / 1.15)), L = Math.min(0.9, len / m * 0.8), F = [];
      for (let j = 0; j < m; j++) { const u = (j + 0.5) / m * n, p = P(u), p0 = P(u - 0.2), p1 = P(u + 0.2), ax = new V3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize(), nh = new V3(-ax.z, 0, ax.x).normalize(); if (nh.x > 0) nh.negate(); F.push({ k: cube(TINT[(j + q) % 5]), p: new V3(...p), ax, nh, lean: 0.25 + 0.45 * -nh.x }); }
      return { F, L, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, ph: q * 1.3 }; }), dn = new V3(), zz = new V3(), H = 0.8; let first = 1;
    LIFE.push((dt, car, t) => { for (const s of STR) { if (!first && !(car && (s.x - car.x) ** 2 + (s.z - car.z) ** 2 < 57600)) continue;
        s.F.forEach((f, j) => { const th = f.lean + 0.3 * Math.sin(TAU * 0.65 * t - 0.9 * j + s.ph) + 0.1 * Math.sin(TAU * 1.7 * t + j * 2.1), c = Math.cos(th), sn = Math.sin(th); dn.set(f.nh.x * sn, -c, f.nh.z * sn); zz.crossVectors(f.ax, dn);
          m4.set(f.ax.x * s.L, dn.x * H, zz.x * 0.05, f.p.x + dn.x * H / 2, f.ax.y * s.L, dn.y * H, zz.y * 0.05, f.p.y + dn.y * H / 2, f.ax.z * s.L, dn.z * H, zz.z * 0.05, f.p.z + dn.z * H / 2, 0, 0, 0, 1); put(f.k, m4); }); } first = 0; }); }

  // the cable car: eight cabins slide along the two ropes (straight from the plateau station to HERO), up on one, down on the other, 100 s for the span (about 5 m/s); they shrink into the stations at the two ends
  // (sculpted: one mesh for the eight cabins, the tint of each part in its vertices)
  { const K = 1.5, m = inst(h, whole('cabineTelePiliers', { cabin: 0xd8452a, pane: 0x22323a, steel: 0x3a5460, white: 0xf0ead8 }), MAT.volant, CABINS.map(() => [0, -1e4, 0])); m.userData.dyn = 1; m.castShadow = false; const L = CABINS.map(([a, b, t0, sd, ry], k) => ({ a, b, t0, sd, ry, k }));
    LIFE.push((dt, car, t) => { for (const c of L) { const u = (((c.t0 + c.sd * 0.01 * t) % 1) + 1) % 1, e = ease((u - 0.035) / 0.03) * ease((0.99 - u) / 0.02); m.setMatrixAt(c.k, pose(c.a[0] + (c.b[0] - c.a[0]) * u, c.a[1] + (c.b[1] - c.a[1]) * u, c.a[2] + (c.b[2] - c.a[2]) * u, c.ry, K * Math.max(e, 1e-4))); } m.instanceMatrix.needsUpdate = true; }); }
  // the bullwheel over the roof of the plateau station, upright in the plane of the ropes (so the road, which crosses under them, sees it face on): four red spokes and a brass hub on a steel post, 0.4 turn per second
  if (SITES.station) { const [x, y, z, ry] = SITES.station, o = mob([[0xb0382c, 7, 0.5, 0.5, 0, 0, 0], [0xb0382c, 0.5, 7, 0.5, 0, 0, 0], [0xe0b040, 1.4, 1.4, 0.9, 0, 0, 0]]), post = mob([[0x24404c, 0.7, 5, 0.7, 0, -2.5, 0.8]]), rz = new THREE.Matrix4();
    LIFE.push((dt, car, t) => { move(o, pose(x, y + 17.5, z, ry).multiply(rz.makeRotationZ(t * 0.4 * TAU))); if (t < 1) move(post, pose(x, y + 17.5, z, ry)); }); }
  // the glass lift: a cabin on each of the three shafts, a third of the 90 s cycle apart: one of them is nearly always in the low part the road sees. The glass of a shaft is a plain pale column: the cabin is a cream collar round it, wider than the shaft, so it is seen
  if (SITES.lift) { const [M, ht] = SITES.lift, L = [-1, 0, 1].map(j => [j, mob([[0xf0ead8, 4.3, 3.6, 5, 0, 0, 0], [0x22323a, 4.4, 1.5, 5.1, 0, 0.3, 0]])]), ry = Math.atan2(-M.elements[2], M.elements[0]), p = new V3();
    LIFE.push((dt, car, t) => { for (const [j, o] of L) { p.set(3, 4 + (ht - 12) * (0.5 - 0.5 * Math.cos(TAU * t / 90 + j * TAU / 3 + 0.35)), j * 7).applyMatrix4(M); move(o, pose(p.x, p.y, p.z, ry)); } }); }

  // birds, all pure scenery. bird(colour, span) = a body and a wing bar. Circling: raptors over the void beside the corniches and the descent, egrets beside the bridge deck, below it.
  // Taking off: egrets standing on the parapet in the woods fly up toward the west when the car is 110 m away, and are back for the next lap. None at a braking point
  // Sculpted, wings open (planeurPiliers), one instanced mesh for the raptors and one for the cranes: 2 draw passes
  { const NB = [0, 0], FLY = [0, 1], bird = (k, e) => ({ k, i: NB[k]++, e }), fly = o => { mG.scale(new V3(o.e / 2, o.e / 2, o.e / 2)); FLY[o.k].setMatrixAt(o.i, mG); FLY[o.k].instanceMatrix.needsUpdate = true; }, W = (i, sd, o, dy, R, c, e, w = 0.25) => { const s = S[i], [x, z] = edgePt(s, sd, roadEdge(s, sd) + o); return [bird(c, e), x, s.y + dy, z, R, w, i * 0.7]; };
    const CIRC = [W(400, -1, 38, 12, 26, 0, 5.5), W(560, 1, 40, 18, 30, 0, 5.5, -0.2), W(740, 1, 38, 14, 24, 0, 5.5), W(1500, -1, 40, 12, 28, 0, 5.5, -0.22), W(1700, -1, 38, 10, 24, 0, 5.5),
      W(940, -1, 55, -9, 26, 1, 4.2, 0.3), W(960, -1, 70, -14, 20, 1, 4.2, -0.33), W(1000, 1, 60, -10, 24, 1, 4.2, 0.28)];
    const rz = new THREE.Matrix4(); LIFE.push((dt, car, t) => { for (const [o, cx, cy, cz, R, w, ph] of CIRC) { const a = t * w + ph; pose(cx + Math.cos(a) * R, cy + Math.sin(a * 0.7) * 1.5, cz + Math.sin(a) * R, Math.atan2(-Math.cos(a) * Math.sign(w), -Math.sin(a) * Math.sign(w)) + Math.PI / 2).multiply(rz.makeRotationX(0.25 * Math.sign(w))); fly(o); } });
    const FLOCKS = [[120, -1], [200, -1], [300, -1], [1900, -1], [1950, 1]].map(([i0, sd]) => ({ i0, en: 0, t: 0, set: 0, p: [0, 1, 2, 3].map(k => { const s = S[i0 + k * 2], [x, z] = edgePt(s, sd, roadEdge(s, sd) + 0.3); return { o: bird(1, 2.4), x, y: s.y + 1.1, z, ry: k * 1.9, vx: -5 - k * 0.8, vy: 2.6 + (k % 3) * 0.7, vz: (k - 1.5) * 1.6 }; }) }));
    LIFE.push((dt, car, t) => { for (const v of FLOCKS) { const e = car ? (v.i0 - car.idx + N) % N : 999; if (!v.en && e < 55 && e > 0) { v.en = 1; v.t = 0; } else if (v.en && e > 300 && e < N - 300) v.en = v.set = 0;
        if (v.en) { if (v.t >= 7) continue; v.t += dt; } else { if (v.set) continue; v.set = 1; } // at rest: placed once, then left alone
        for (const q of v.p) { const f = v.en ? v.t : 0; pose(q.x + q.vx * f, q.y + q.vy * f + 0.25 * f * f, q.z + q.vz * f, v.en ? Math.atan2(-q.vz, q.vx) : q.ry, v.en && f > 6 ? Math.max(1e-4, 7 - f) : 1); if (v.en) mG.multiply(rz.makeRotationX(0.7 * Math.sin(f * 19 + q.ry))); fly(q.o); } } });
    [0x3a2e24, 0xf4f2ea].forEach((c, k) => { const m = inst(h, h.geo('planeurPiliers', k), Object.assign(MAT.volant.clone(), { color: new THREE.Color(c) }), Array.from({ length: NB[k] }, () => [0, -1e4, 0])); m.userData.dyn = 1; m.castShadow = false; FLY[k] = m; }); }

  // the batch itself, once every cube is declared
  { im = inst(h, h.geo('blk'), h.mat('paint'), COLS.map(() => [0, -1e4, 0])); im.userData.dyn = 1; im.castShadow = false; const col = new THREE.Color(); COLS.forEach((c, k) => im.setColorAt(k, col.setHex(c))); im.instanceColor.needsUpdate = true;
    LIFE.push(() => { im.instanceMatrix.needsUpdate = true; }); }

  // ---------- the sound of the place (SOUND.spots, SOUND.brief of src/audio/audio.js): the falls, the station and the lift machinery, placed and heard by distance and side; bells struck at the temples and the shrine
  if (window.SOUND && SOUND.spots) { const V = p => ({ x: p[0], y: p[1], z: p[2] }), L = [], hero = FALLS.find(f => f[3]), tower = FALLS.find(f => !f[3] && f[0][1] > 240);
    if (hero) L.push({ p: V(hero[1]), sound: 'waterfall', r: 500, vol: 0.2 }); if (tower) L.push({ p: V([tower[1][0], 180, tower[1][2]]), sound: 'waterfall', r: 250, vol: 0.08 });
    if (SITES.lip) L.push({ p: V(SITES.lip), sound: 'waterfall', r: 140, vol: 0.18 }); if (SITES.cascade) L.push({ p: V(SITES.cascade), sound: 'waterfall', r: 90, vol: 0.25 });
    if (SITES.station) L.push({ p: V(SITES.station), sound: 'turbine', r: 60, vol: 0.08 }); if (SITES.lift) L.push({ p: V(new V3(3, 2, 0).applyMatrix4(SITES.lift[0]).toArray()), sound: 'turbine', r: 40, vol: 0.05 });
    { const s = S[2005], [x, z] = edgePt(s, 1, roadEdge(s, 1) + 16); L.push({ p: { x, y: s.y, z }, sound: 'turbine', r: 60, vol: 0.05 }); } // the coaches idling in the park
    { const along = [832, 2702, 3084, 3200, 3424].map(i => { const s = at(i), [x, z] = edgePt(s, -1, roadEdge(s, -1) + 16); return [x, s.y + 2, z]; }); L.push({ along, sound: 'fans', r: 80, vol: 0.35 }, { along, hit: 'cheer', every: [3, 7], r: 80, vol: 0.9 }); } // the visitors on the platforms over the void
    SOUND.spots('piliers', L);
    // a bell every 14 to 22 s at the nearest of the three places when it is within 250 m; chimes under the eaves of the ledge temple
    const BELLS = [S[235], S[1310], { x: 1050, y: 283, z: -262 }].map(s => ({ x: s.x, y: s.y, z: s.z })); let tb = 6, tc = 3;
    LIFE.push((dt, car) => { if (!car) return; if ((tb -= dt) < 0) { tb = 14 + Math.random() * 8; const b = BELLS.reduce((m, q) => Math.hypot(q.x - car.x, q.z - car.z) < Math.hypot(m.x - car.x, m.z - car.z) ? q : m); SOUND.brief('bellPiliers', b, 0.6, 250); }
      if ((tc -= dt) < 0) { tc = 2.5 + Math.random() * 4; SOUND.brief('chimePiliers', BELLS[1], 0.5, 140); } }); }
};
