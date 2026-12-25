// What breaks, shared by the car, the scenery and the walls (damage-car.js, damage-scenery.js, damage-walls.js): the table of materials, the one solver for loose pieces, what they run into (boxes, solids), the one pool of fragments.
// Visual only: the simulation (sim.js) never reads anything from here. The table and the solver touch neither the DOM nor three.js (tests/test-destruction.js runs them under Node).
// Each damage file adds a factory DESTRUCTION.<name>(K), called once per map by game.js; K = its shared context (see "damage" in game.js). It returns { impact(m)?, frame(dt, cars), reset(), … }.
(function (G) {
  // strength: normal speed (m/s) from which it breaks (windows and scenery); dust: its tint; sound: played by audio.js when K.sound(<material>, speed of the blow, x, z) is called: tones [wave, frequencies, duration, volume] noise [filter, frequency, Q, duration, volume] and bits, the pieces that fall after it [number, spread in s, frequency, Q (0: they ring), duration, volume]
  // fragment: shape and size (m; glass: the triangle below), color, lie = resting height of a piece on the ground (m), n = pieces per burst
  const MATERIALS = {
    glass: { strength: 12, dust: [0.8, 0.9, 1], sound: { tones: ['triangle', [3100, 4270, 5600], 0.25, 0.12], noise: ['highpass', 5000, 0.7, 0.2, 0.5], bits: [16, 0.6, 4600, 0, 0.09, 0.14] }, fragment: { size: null, color: 0xd8ecf6, lie: 0.01, n: 26 } },
    taillight: { strength: 8, dust: [1, 0.2, 0.1], sound: { noise: ['highpass', 3500, 0.7, 0.12, 0.5], bits: [7, 0.3, 3600, 0, 0.06, 0.12] }, fragment: { size: null, color: 0xff2a18, lie: 0.01, n: 18 } },
    wood: { strength: 6, dust: [0.6, 0.45, 0.3], sound: { tones: ['triangle', [190, 310], 0.12, 0.35], noise: ['bandpass', 1400, 1, 0.1, 1.2], bits: [7, 0.45, 620, 6, 0.07, 1.4] }, fragment: { size: [0.32, 0.04, 0.06], color: 0x9a7248, lie: 0.02, n: 16 } },
    metal: { strength: 12, dust: [1, 0.75, 0.35], sound: { tones: ['triangle', [410, 1320, 1985, 2710], 0.6, 0.16], noise: ['bandpass', 2400, 1.5, 0.07, 1], bits: [4, 0.5, 1700, 0, 0.2, 0.1] }, fragment: { size: [0.22, 0.02, 0.14], color: 0x9aa0a8, lie: 0.01, n: 12 } },
    concrete: { strength: 16, dust: [0.62, 0.61, 0.58], sound: { tones: ['sine', [70, 110], 0.2, 0.4], noise: ['lowpass', 900, 0.7, 0.35, 1], bits: [9, 0.6, 420, 1.5, 0.09, 1.2] }, fragment: { size: [0.16, 0.12, 0.13], color: 0x9a9892, lie: 0.06, n: 18 } },
    stone: { strength: 20, dust: [0.66, 0.58, 0.46], sound: { tones: ['sine', [90, 150], 0.15, 0.35], noise: ['lowpass', 1500, 0.7, 0.25, 0.9], bits: [10, 0.55, 900, 3, 0.05, 1.6] }, fragment: { size: [0.18, 0.14, 0.16], color: 0x8a7a64, lie: 0.07, n: 16 } },
    fabric: { strength: 3, dust: [0.7, 0.66, 0.6], sound: { noise: ['bandpass', 700, 0.6, 0.22, 1.3], bits: [4, 0.25, 500, 1, 0.09, 0.9] }, fragment: { size: [0.26, 0.015, 0.2], color: 0xb8433a, lie: 0.01, n: 8 } },
    plastic: { strength: 2, dust: [0.6, 0.58, 0.55], sound: { tones: ['triangle', [240, 390], 0.07, 0.4], noise: ['bandpass', 900, 1.2, 0.09, 1.2], bits: [4, 0.35, 800, 5, 0.05, 1.3] }, fragment: { size: [0.14, 0.02, 0.1], color: 0xd8d4c8, lie: 0.01, n: 6 } },
    snow: { strength: 3, dust: [0.92, 0.94, 0.98], sound: { noise: ['lowpass', 900, 0.7, 0.3, 1.1], bits: [14, 0.3, 1900, 1.5, 0.04, 0.6] }, fragment: { size: [0.16, 0.12, 0.14], color: 0xeef3fa, lie: 0.05, n: 14 } },
    plants: { strength: 2, dust: [0.35, 0.45, 0.2], sound: { noise: ['bandpass', 2600, 0.8, 0.25, 0.8], bits: [12, 0.35, 3200, 2, 0.05, 0.8] }, fragment: { size: [0.14, 0.012, 0.07], color: 0x4c7a34, lie: 0.008, n: 20 } }
  };
  const MOVING = 64; // pieces in flight at once, fragments of all materials and scenery bodies (K.busy()) together, half in split screen (budget of the destruction): beyond, the oldest fragment lies down at once, where its flight was taking it

  const KEPT = 640; // fragments kept per mesh, in flight and lying: the oldest is reused

  // How a loose piece falls. g: gravity (m/s²); bounce: share of the vertical speed given back; hit: [share of the sliding speed, of the spin] kept by a bounce;
  // rub: the same once it slides on the ground, as rates (1/s); still: [speed, spin] under which it sleeps
  const FALL = {
    shard: { g: 15, bounce: 0.25, hit: [0.4, 0.3], rub: [55, 72], still: [0.3, Infinity] },
    part: { g: 15, bounce: 0.3, hit: [0.5, 0.5], rub: [42, 42], still: [0.4, Infinity] },
    object: { g: 9.8, bounce: 0.35, hit: null, rub: [9, 5], still: [0.3, 0.5] }
  };
  // One step of a loose piece b = { p, v, w (rad/s), q, kind (FALL), h (half-height when upright), r (half-height on its side), y0, idx }; ground(b) = height under it. Returns true when it has just gone to sleep (b.asleep)
  function fall(b, dt, ground) {
    const { p, v, w, q, kind } = b, spin = Math.hypot(w.x, w.y, w.z);
    v.y -= kind.g * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    if (spin > 1e-3) { const a = spin * dt / 2, s = Math.sin(a) / spin, c = Math.cos(a), x = w.x * s, y = w.y * s, z = w.z * s; // q = turn × q
      q.set(c * q.x + x * q.w + y * q.z - z * q.y, c * q.y + y * q.w + z * q.x - x * q.z, c * q.z + z * q.w + x * q.y - y * q.x, c * q.w - x * q.x - y * q.y - z * q.z); }
    const up = Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)), floor = ground(b) + up * b.h + (1 - up) * b.r; // standing on its base, lying on its side
    if (p.y >= floor) return false;
    const hits = kind.hit && v.y < -2 * kind.g * dt, ks = hits ? kind.hit[0] : Math.exp(-kind.rub[0] * dt), kw = hits ? kind.hit[1] : Math.exp(-kind.rub[1] * dt);
    p.y = floor; if (v.y < 0) v.y *= -kind.bounce; v.x *= ks; v.z *= ks; w.x *= kw; w.y *= kw; w.z *= kw;
    return b.asleep = Math.hypot(v.x, v.y, v.z) < kind.still[0] && Math.hypot(w.x, w.y, w.z) < kind.still[1];
  }
  // The real ground under a piece: that of the cars (ground() of sim.js) while it is above the road, followed sample by sample from b.idx (so a bridge overhead is not mistaken for the road below);
  // off the road, the last height known (b.y0). b.idx < 0: always b.y0 (an object placed on something else than the road)
  const groundUnder = T => { const c = {}, S = T.S, n = T.n, far = (i, x, z) => (S[i].x - x) ** 2 + (S[i].z - z) ** 2; return b => {
    if (b.idx < 0) return b.y0;
    const { x, y, z } = b.p; let i = b.idx, best = far(i, x, z);
    for (let k = 1; k < n; k += n - 2) for (let j = (i + k) % n, d; (d = far(j, x, z)) < best; j = (j + k) % n) { best = d; i = j; } // forward (1), then backward (n - 1)
    b.idx = i; const s = S[i], d = (z - s.z) * s.tx - (x - s.x) * s.tz;
    if (Math.abs(d) <= s.w) { c.x = x; c.y = y; c.z = z; c.idx = i; c.d = d; b.y0 = G.ground(T, c); }
    return b.y0; }; };

  // ---------- what a loose piece runs into: boxes in any direction { c (centre), u (three unit axes), e (half-extents) }, and the triangles of what stands ----------
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // the tightest box around points [x, y, z, x, …]: the best heading, then the best slope (a carpet on a roof, an awning)
  function boxAround(P) { const k = Math.max(1, Math.floor(P.length / 1800)) * 3, fit = u => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let j = 0; j < P.length; j += k) for (let q = 0; q < 3; q++) { const d = P[j] * u[q][0] + P[j + 1] * u[q][1] + P[j + 2] * u[q][2]; if (d < lo[q]) lo[q] = d; if (d > hi[q]) hi[q] = d; }
      const e = lo.map((l, q) => Math.max(0.01, (hi[q] - l) / 2)), m = lo.map((l, q) => (hi[q] + l) / 2); return { u, e, c: [0, 1, 2].map(r => u[0][r] * m[0] + u[1][r] * m[1] + u[2][r] * m[2]) }; }, size = b => (b.e[0] + 0.03) * (b.e[1] + 0.03) * (b.e[2] + 0.03);
    let best = null; const tries = u => { const b = fit(u); if (!best || size(b) < size(best) * 0.97) best = b; };
    for (let j = 0; j < 12; j++) { const c = Math.cos(j * Math.PI / 24), n = Math.sin(j * Math.PI / 24); tries([[c, 0, n], [0, 1, 0], [-n, 0, c]]); }
    const [x, , z] = best.u; for (let j = -5; j <= 5; j++) if (j) { const c = Math.cos(j * 0.16), n = Math.sin(j * 0.16), up = h => [h[0] * n, c, h[2] * n], along = h => [h[0] * c, -n, h[2] * c]; tries([along(x), up(x), z]); tries([x, up(z), along(z)]); }
    return best; }
  // two boxes: null when apart, else { d: how deep, n: the way out for A, push: how far that way }; never downward, a piece is not driven into the ground
  function boxesMeet(A, B) { const D = [A.c[0] - B.c[0], A.c[1] - B.c[1], A.c[2] - B.c[2]], reach = (Q, l) => Q.e[0] * Math.abs(dot(Q.u[0], l)) + Q.e[1] * Math.abs(dot(Q.u[1], l)) + Q.e[2] * Math.abs(dot(Q.u[2], l)); let d = 1e9, push = 1e9, n = null;
    for (const Q of [A, B]) for (const l of Q.u) { const t = dot(D, l), o = reach(A, l) + reach(B, l) - Math.abs(t); if (o <= 0) return null; if (o < d) d = o; const g = t < 0 ? -1 : 1; if (l[1] * g > -0.5 && o < push) { push = o; n = [l[0] * g, l[1] * g, l[2] * g]; } }
    for (const a of A.u) for (const b of B.u) { const l = cross(a, b); if (dot(l, l) > 1e-4 && Math.abs(dot(D, l)) > reach(A, l) + reach(B, l)) return null; }
    return n && { d, push, n }; }
  // where a segment enters a box widened by r: 0 to 1, or -1
  function entersBox(a, b, B, r = 0) { let t0 = 0, t1 = 1; for (let k = 0; k < 3; k++) { const u = B.u[k], o = dot(a, u) - dot(B.c, u), v = dot(b, u) - dot(a, u), e = B.e[k] + r; if (Math.abs(v) < 1e-9) { if (Math.abs(o) > e) return -1; continue; } const p = (-e - o) / v, q = (e - o) / v; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) return -1; } return t0; }
  // the triangles of what stands, by square cells of side `cell`; keep(k): the cells of interest. add() them all, then done()
  function solids(x0, z0, nx, nz, cell, keep) { let V = [], F = [], L = null, at = null, list = null, kept = null, stamp = 0, seen = null; const col = x => Math.floor((x - x0) / cell), row = z => Math.floor((z - z0) / cell);
    const normals = () => { V.normal = t => { const o = t * 9; return cross([V[o + 3] - V[o], V[o + 4] - V[o + 1], V[o + 5] - V[o + 2]], [V[o + 6] - V[o], V[o + 7] - V[o + 1], V[o + 8] - V[o + 2]]); }; };
    // calls f(t) once for each triangle of the cells between two corners
    const around = (xa, za, xb, zb, f) => { stamp++; for (let q = Math.max(0, row(za)); q <= Math.min(nz - 1, row(zb)); q++) for (let p = Math.max(0, col(xa)); p <= Math.min(nx - 1, col(xb)); p++) { const k = q * nx + p; for (let j = at[k]; j < at[k + 1]; j++) { const t = list[j]; if (seen[t] !== stamp) { seen[t] = stamp; f(t); } } } };
    return {
      add(a, b, c) { return V.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z) / 9 - 1; }, // its number
      set(t, v) { for (let k = 0; k < 9; k++) V[t * 9 + k] = v[k]; }, // other corners for triangle t, before done()
      // sort(top, bottom, x, z, steepness 0 to 1): 0 = the ground, seen by cast(a, b, 0) only, 1 = stops the eye only, 2 = stops a piece too
      done(sort) { V = Float32Array.from(V); normals(); const n = V.length / 9; F = new Uint8Array(n); at = new Int32Array(nx * nz + 1); seen = new Int32Array(n); L = new Float32Array(n * 6); const cells = [], tris = []; // cells[j]: a cell that triangle tris[j] covers. No array per triangle: this runs at load, on all that stands
        for (let t = 0; t < n; t++) { const o = t * 9, ax = V[o], ay = V[o + 1], az = V[o + 2], bx = V[o + 3], by = V[o + 4], bz = V[o + 5], cx = V[o + 6], cy = V[o + 7], cz = V[o + 8], m = t * 6, X0 = L[m] = Math.min(ax, bx, cx), Y0 = L[m + 1] = Math.min(ay, by, cy), Z0 = L[m + 2] = Math.min(az, bz, cz), X1 = L[m + 3] = Math.max(ax, bx, cx), Y1 = L[m + 4] = Math.max(ay, by, cy), Z1 = L[m + 5] = Math.max(az, bz, cz);
          const px = bx - ax, py = by - ay, pz = bz - az, qx = cx - ax, qy = cy - ay, qz = cz - az, n0 = py * qz - pz * qy, n1 = pz * qx - px * qz, n2 = px * qy - py * qx, l = Math.hypot(n0, n1, n2); if (l < 1e-7) continue; F[t] = sort(Y1, Y0, (ax + bx + cx) / 3, (az + bz + cz) / 3, 1 - Math.abs(n1) / l);
          const h = Math.hypot(n0, n2), wall = Math.abs(n1) < 0.1 * h, p0 = Math.max(0, col(X0)), p1 = Math.min(nx - 1, col(X1)), q1 = Math.min(nz - 1, row(Z1)); // the cells it covers; a wall at an angle only takes those along it
          for (let q = Math.max(0, row(Z0)); q <= q1; q++) for (let p = p0; p <= p1; p++) { const k = q * nx + p; if (!keep(k) || wall && Math.abs((x0 + (p + 0.5) * cell - ax) * n0 + (z0 + (q + 0.5) * cell - az) * n2) > h * cell * 0.71 + 0.1 * cell) continue; cells.push(k); tris.push(t); at[k + 1]++; } }
        for (let k = 0; k < nx * nz; k++) at[k + 1] += at[k]; list = new Int32Array(cells.length); const next = at.slice(); for (let j = 0; j < cells.length; j++) list[next[cells[j]]++] = tris[j]; kept = F.slice(); },
      open(t, on) { F[t] = on ? 0 : kept[t]; }, // triangle t lets everything through (a wall that fell), or stands again
      // the corners (x, y, z) of triangle t go to f(x, y, z, k), from where they were built. shortcut: it stays listed in its first cells, sort it again the day a wall moves by more than a metre
      move(t, v0, f) { const o = t * 9; for (let k = 0; k < 9; k += 3) V.set(f(v0[k], v0[k + 1], v0[k + 2], k / 3), o + k); for (let k = 0; k < 3; k++) { const a = V[o + k], b = V[o + k + 3], c = V[o + k + 6]; L[t * 6 + k] = Math.min(a, b, c); L[t * 6 + k + 3] = Math.max(a, b, c); } },
      corners: t => V.slice(t * 9, t * 9 + 9),
      // the first triangle on the way from a to b: 0 to 1, or -1 when the way is free
      cast(a, b, least = 1) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let best = -1; around(Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2]), t => { if (F[t] < least) return; const m = t * 6; for (let k = 0; k < 3; k++) if (L[m + k] > Math.max(a[k], b[k]) || L[m + k + 3] < Math.min(a[k], b[k])) return; const o = t * 9, p = [V[o + 3] - V[o], V[o + 4] - V[o + 1], V[o + 5] - V[o + 2]], q = [V[o + 6] - V[o], V[o + 7] - V[o + 1], V[o + 8] - V[o + 2]], h = cross(d, q), det = dot(p, h); if (Math.abs(det) < 1e-9) return;
        const s = [a[0] - V[o], a[1] - V[o + 1], a[2] - V[o + 2]], u = dot(s, h) / det; if (u < -1e-6 || u > 1 + 1e-6) return; const g = cross(s, p), v = dot(d, g) / det; if (v < -1e-6 || u + v > 1 + 1e-6) return; const w = dot(q, g) / det; if (w >= 0 && w <= 1 && (best < 0 || w < best)) best = w; }); return best; },
      // calls f({ d, push, n }) for each triangle that box A crosses, n toward the side where point `from` is
      meet(A, from, f) { const r = [0, 1, 2].map(k => A.e[0] * Math.abs(A.u[0][k]) + A.e[1] * Math.abs(A.u[1][k]) + A.e[2] * Math.abs(A.u[2][k])); around(A.c[0] - r[0], A.c[2] - r[2], A.c[0] + r[0], A.c[2] + r[2], t => { if (F[t] < 2) return; const m = t * 6; for (let k = 0; k < 3; k++) if (L[m + k] > A.c[k] + r[k] || L[m + k + 3] < A.c[k] - r[k]) return; const o = t * 9, T = [0, 3, 6].map(j => [V[o + j] - A.c[0], V[o + j + 1] - A.c[1], V[o + j + 2] - A.c[2]]);
        const apart = l => { const w = A.e[0] * Math.abs(dot(A.u[0], l)) + A.e[1] * Math.abs(dot(A.u[1], l)) + A.e[2] * Math.abs(dot(A.u[2], l)), x = dot(T[0], l), y = dot(T[1], l), z = dot(T[2], l); return Math.min(x, y, z) > w || Math.max(x, y, z) < -w; };
        if (apart(A.u[0]) || apart(A.u[1]) || apart(A.u[2])) return; let n = V.normal(t); const l = Math.hypot(...n); n = n.map(x => x / l); if (apart(n)) return; for (let j = 0; j < 3; j++) { const e = [0, 1, 2].map(k => T[(j + 1) % 3][k] - T[j][k]); for (const u of A.u) { const c = cross(e, u); if (dot(c, c) > 1e-8 && apart(c)) return; } }
        if (dot(n, [from[0] - V[o], from[1] - V[o + 1], from[2] - V[o + 2]]) < 0) n = n.map(x => -x); const w = A.e[0] * Math.abs(dot(A.u[0], n)) + A.e[1] * Math.abs(dot(A.u[1], n)) + A.e[2] * Math.abs(dot(A.u[2], n)), s = -dot(T[0], n); f({ d: w - Math.abs(s), push: w - s, n }); }); } }; }

  // The fragments: three InstancedMeshes (glass, taillights, and one box for everything opaque, sized and tinted per piece), made at load and never recreated; hidden while empty.
  // shortcut: an opaque material that wants its own shape needs its own mesh, one more draw call per view (budget: 12 in all, two views included; glass costs two, back then front)
  function fragments(K) {
    const { THREE, scene, jit } = K, V3 = THREE.Vector3, ONE = [1, 1, 1], sets = {}, live = [], m4 = new THREE.Matrix4(), sc = new V3(), eu = new THREE.Euler(), col = new THREE.Color();
    const clear = o => new THREE.MeshStandardMaterial({ envMap: K.envMap, transparent: true, side: THREE.DoubleSide, ...o });
    const matte = K.illuminates(new THREE.MeshLambertMaterial()); // one material for everything opaque, the tint is per piece
    const skin = { glass: clear({ color: 0xd8ecf6, emissive: 0x405868, roughness: 0.04, metalness: 0.7, envMapIntensity: 1.8, opacity: 0.75 }), taillight: clear({ color: 0xff2a18, emissive: 0x400800, roughness: 0.15, metalness: 0.3, opacity: 0.85 }) };
    // small thick triangular prism (real thickness, edges that catch the light)
    const triangle = (() => { const a = [0, 0], b = [1, 0.15], c = [0.35, 0.85], e = 0.12, h = 0.17, p = [], add = (...v) => v.forEach(q => p.push(q[0] * h, q[1], q[2] * h)); // triangle 17 cm, 2 cm thick: visible with the race camera (at 9 cm, less than a pixel)
      const T0 = [a, b, c].map(([x, z]) => [x, 0, z]), T1 = [a, b, c].map(([x, z]) => [x, e * h, z]); add(T0[0], T0[2], T0[1]); add(T1[0], T1[1], T1[2]);
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; add(T0[i], T0[j], T1[j]); add(T0[i], T1[j], T1[i]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.translate(-0.4 * h, -e * h / 2, -0.33 * h); g.computeVertexNormals(); return g; })();
    for (const name of ['glass', 'taillight', 'opaque']) { const im = new THREE.InstancedMesh(skin[name] ? triangle : new THREE.BoxGeometry(1, 1, 1), skin[name] || matte, KEPT);
      if (!skin[name]) im.setColorAt(0, col); // (creates the tint buffer at load)
      im.userData.dyn = 1; im.frustumCulled = false; im.visible = false; im.count = 0; scene.add(im); sets[name] = { im, list: [], next: 0 }; }
    const put = e => { const { im } = e.set; im.setMatrixAt(e.k, m4.compose(e.p, e.q, sc.fromArray(e.size || ONE).multiplyScalar(e.s))); im.instanceMatrix.needsUpdate = true; };
    const lies = e => { e.asleep = true; e.q.setFromEuler(eu.set(0, Math.random() * 6.28, 0)); }; // lying flat: glass glints on the ground
    // a burst from (x, y, z), thrown toward (ox, oz), a horizontal unit vector, and with what carries it (vx, vz); idx, y0: track sample and ground height there; color: another tint than the material's (opaque ones); ground(e): height under a fragment, for who knows more than the road
    function burst(material, { x, y, z, vx = 0, vz = 0, ox = 0, oz = 0, idx, y0, n = MATERIALS[material].fragment.n, color, ground = K.ground }) {
      const f = MATERIALS[material].fragment, set = sets[material] || sets.opaque, { im, list } = set;
      while (n--) { const k = set.next, e = list[k] || (list[k] = { set, k, p: new V3(), v: new V3(), q: new THREE.Quaternion(), w: new V3(), kind: FALL.shard }); set.next = (k + 1) % KEPT; e.h = e.r = f.lie; e.size = f.size; im.count = Math.max(im.count, k + 1);
        e.p.set(x + jit(0.4), y + jit(0.2), z + jit(0.4)); e.v.set(vx * 0.6 + ox * (2 + Math.random() * 3) + jit(3), 1 + Math.random() * 3.5, vz * 0.6 + oz * (2 + Math.random() * 3) + jit(3));
        e.q.setFromEuler(eu.set(jit(6), jit(6), jit(6))); e.w.set(jit(30), jit(30), jit(30)); e.s = 0.5 + Math.random() * 1.3; e.idx = idx; e.y0 = e.last = y0; e.ground = ground; e.asleep = false; live.push(e); put(e);
        if (im.instanceColor) { im.setColorAt(k, col.set(color ?? f.color).multiplyScalar(0.7 + Math.random() * 0.5)); im.instanceColor.needsUpdate = true; } }
      im.visible = true;
      while (live.length > Math.max(16, (K.views.length > 1 ? MOVING / 2 : MOVING) - K.busy())) { const e = live.shift(), g = e.kind.g, t = (e.v.y + Math.sqrt(e.v.y ** 2 + 2 * g * Math.max(0, e.p.y - e.ground(e)))) / g; e.p.x += e.v.x * t; e.p.z += e.v.z * t; e.p.y = e.ground(e) + e.h; lies(e); put(e); }
    }
    function frame(dt) { let n = 0; for (const e of live) { if (fall(e, dt, e.ground)) lies(e); else live[n++] = e; put(e); } live.length = n; }
    const reset = () => { live.length = 0; for (const k in sets) { const s = sets[k]; s.next = s.im.count = 0; s.im.visible = false; } };
    return { burst, frame, reset, get moving() { return live.length; } };
  }
  G.DESTRUCTION = { MATERIALS, MOVING, KEPT, FALL, fall, groundUnder, fragments, boxAround, boxesMeet, entersBox, solids };
})(typeof window !== 'undefined' ? window : globalThis);
