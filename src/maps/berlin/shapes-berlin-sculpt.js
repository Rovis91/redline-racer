// The models of "berlin" (Road to Berlin) sculpted in Blender (tools/blender/berlin.py), as assemblies { zone: geometry }: the Sherman, then the scenery in the order of the road. The zones are the materials of SHAPES.peauBerlin (textures-berlin.js).
// Metres, origin at the foot, Y up. Buildings: x along the front, the front towards +Z. A shape with (…, w, ht, d) fills that footprint like the box it replaces (never beyond it), and its foot goes FOOT metres into the ground. far = 1: few faces, away from the road.
(function () {
  const M = window.BERLIN_MODELS, FOOT = 3, TILE = { stone: 8, render: 8, inside: 8, rubble: 8, ship: 8, rock: 8, basalt: 8, sand: 8, turf: 8, brick: 4, slate: 4, tile: 4, thatch: 4, plaster: 4, tin: 4, snow: 8, bank: 4, leaf: 4, leaf2: 4, frieze: 8, concrete: 8 }; // metres per tile of textures-berlin.js, 2 for the other zones
  // the courses of a roof run along its eaves, whichever way it falls: u along the eaves, v down the slope
  const slopes = (g, t) => { const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array; for (let i = 0; i < U.length / 2; i++) { const [x, y, z] = [0, 1, 2].map(k => N[i * 3 + k]), l = Math.hypot(x, z); if (l < 0.05 || l > 0.98) continue; const [px, py, pz] = [0, 1, 2].map(k => P[i * 3 + k]); U[i * 2] = (pz * x - px * z) / l / t; U[i * 2 + 1] = (py * l - (px * x + pz * z) / l * Math.abs(y)) / t; } };
  const size = {}, sizeOf = label => size[label] || (size[label] = (() => { const lo = [1e9, 0, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { v } of Object.values(M[label].z)) for (let i = 0; i < v.length; i++) { const k = i % 3, q = v[i] / M[label].u; hi[k] = Math.max(hi[k], q); if (k !== 1) lo[k] = Math.min(lo[k], q); } return hi.map((q, k) => k === 1 ? q : 2 * Math.max(q, -lo[k])); })()); // footprint of a model, centred, and its height over the ground
  const model = (label, o) => { const m = M[label], g = SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])), foot: FOOT, ...o }); for (const z of ['slate', 'thatch', 'tin']) if (g[z]) slopes(g[z], TILE[z]); return g; };
  const fit = (label, w, ht, d) => { const q = sizeOf(label); return model(label, { s: [w, ht, d].map((v, k) => v ? v / q[k] : 1) }); }; // stretched to w x ht x d; a size left out stays that of the model
  const near = (label, far) => label + (far ? 'Far' : '');

  // ---------- Sherman: the frame of the car, x forward, y up, z to the right ----------
  const AT = { turret: [0.12, 1.3, 0], gun: [0.6, 0.24, 0], track: 0.84, wheels: [-1.52, -1.12, -0.45, -0.05, 0.62, 1.02], wheelY: 0.25, sprocket: [1.48, 0.6], idler: [-1.86, 0.5] }; // gun: in the frame of the turret; track, wheels: ± z, then x
  const BELT = (() => { const P = [], arc = (cx, cy, r, a, b, n) => { for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; P.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } }; arc(...AT.sprocket, 0.34, 1.75, -0.75, 6); arc(1.02, 0.25, 0.25, -0.75, -1.5708, 2); arc(-1.52, 0.25, 0.25, -1.5708, -2.35, 2); arc(...AT.idler, 0.29, -2.35, -4.6, 5); P.push([-0.9, 0.82], [0.4, 0.8]); return P; })(); // outside of the track, clockwise from its top front
  const merge = L => { const out = {}; for (const [o, [x, y, z]] of L) for (const zn in o) (out[zn] = out[zn] || []).push([o[zn], x, y, z]);
    return Object.fromEntries(Object.entries(out).map(([zn, l]) => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const A = new Float32Array(l.reduce((s, [q]) => s + q.attributes[k].array.length, 0)); let i = 0; for (const [q, x, y, z] of l) { A.set(q.attributes[k].array, i); if (n === 3 && k === 'position') for (let j = i; j < i + q.attributes[k].array.length; j += 3) { A[j] += x; A[j + 1] += y; A[j + 2] += z; } i += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(A, n)); } return [zn, g]; })); };
  const part = label => model(label, { foot: 0 }), gunAt = AT.turret.map((v, k) => v + AT.gun[k]), both = f => [-1, 1].flatMap(f);

  Object.assign(SHAPES, {
    // the whole tank in one piece: 4.6 m with its gun, 2.1 m wide, 2 m to the machine gun. Its pieces follow, for what turns; shermanBerlin.at gives their places
    shermanBerlin: Object.assign(() => merge([[SHAPES.caisseShermanBerlin(), [0, 0, 0]], [SHAPES.tourelleShermanBerlin(), AT.turret], [SHAPES.canonShermanBerlin(), gunAt], ...both(s => [[SHAPES.chenilleShermanBerlin(), [0, 0, s * AT.track]], ...AT.wheels.map(x => [SHAPES.galetShermanBerlin(), [x, AT.wheelY, s * AT.track]]), [SHAPES.barbotinShermanBerlin(), [...AT.sprocket, s * AT.track]], [SHAPES.poulieShermanBerlin(), [...AT.idler, s * AT.track]]])]), { at: AT }),
    caisseShermanBerlin: () => part('shermanHull'), // hull, bogies, what is stowed on it
    tourelleShermanBerlin: () => part('shermanTurret'), // turns about Y, origin in the middle of its ring
    canonShermanBerlin: () => part('shermanGun'), // rises about Z, origin at its trunnions
    galetShermanBerlin: () => part('roadWheel'), // road wheel, radius 0.2, turns about Z: twelve of them
    barbotinShermanBerlin: () => part('sprocket'), // drive sprocket, at the front
    poulieShermanBerlin: () => part('idler'), // idler, at the back
    chenilleShermanBerlin: (w = 0.42) => { // one track; v runs along the belt, one link per 0.15 m: to roll it, move the offset of its texture
      const P = [], U = [], C = [], n = BELT.length, Z = w / 2, inner = BELT.map(([x, y], i) => { const [ax, ay] = BELT[(i + n - 1) % n], [bx, by] = BELT[(i + 1) % n], l = Math.hypot(bx - ax, by - ay); return [x + (by - ay) / l * 0.07, y - (bx - ax) / l * 0.07]; });
      const lens = BELT.map(([x, y], i) => Math.hypot(BELT[(i + 1) % n][0] - x, BELT[(i + 1) % n][1] - y)), total = lens.reduce((a, b) => a + b), k = Math.round(total / 0.6) / total; let v = 0;
      BELT.forEach((a, i) => { const j = (i + 1) % n, b = BELT[j], c = inner[i], d = inner[j], v1 = v + lens[i] * k, quad = (...q) => { for (const e of [0, 1, 2, 0, 2, 3]) { const [[x, y], z, u, t, s] = q[e]; P.push(x, y, z); U.push(u, t); C.push(s, s, s); } }, s = y => 0.72 + 0.28 * Math.min(1, y);
        quad([a, Z, 1, v, s(a[1])], [b, Z, 1, v1, s(b[1])], [b, -Z, 0, v1, s(b[1])], [a, -Z, 0, v, s(a[1])]); quad([c, -Z, 0, v, 0.5], [d, -Z, 0, v1, 0.5], [d, Z, 1, v1, 0.5], [c, Z, 1, v, 0.5]);
        quad([a, Z, 0.8, v, s(a[1])], [c, Z, 1, v, 0.7], [d, Z, 1, v1, 0.7], [b, Z, 0.8, v1, s(b[1])]); quad([b, -Z, 0.2, v1, s(b[1])], [d, -Z, 0, v1, 0.7], [c, -Z, 0, v, 0.7], [a, -Z, 0.2, v, s(a[1])]); v = v1; });
      const g = new THREE.BufferGeometry(); for (const [name, a, m] of [['position', P, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, m)); g.computeVertexNormals(); return { track: g }; },

    // ---------- D-Day ----------
    flancPenicheBerlin: (sd = 1) => model(sd > 0 ? 'craftRight' : 'craftLeft'), // one side of the landing craft, 110 x 5 x 4 m, the bow to +X; sd as in the blockout: 1 the side at z > 0, -1 the other. The deck is between them
    poupePenicheBerlin: () => model('craftStern'), // closes it at the stern, wheelhouse and funnel, 26 m across; the deck in front (+Z)
    rocherBerlin: (v = 0, w = 12, ht = 5.5, d = 10) => model('rock' + v, { s: [w, ht, d] }), // v = 0 to 2
    promontoireBerlin: () => fit('headland', 44, 16, 30),
    // ---------- bocage ----------
    haieBerlin: (w = 26, ht = 5, d = 6, far = 0) => fit(near('hedge' + (w < 22 ? 0 : w < 31 ? 1 : 2), far), w, ht, d), // earth bank and hedge, 18 to 36 m along X
    bocageBerlin: (v = 0, w = 19, ht = 8, d = 13, far = 0) => fit(near('farm' + v, far), w, ht, d), // farm building: v = 0 stone barn, 1 half-timbered stable under thatch
    fermeNormandeBerlin: () => fit('normanFarm', 26, 10, 12),
    egliseBerlin: () => fit('church', 16, 34, 28), // in ruins, its tower in front
    // ---------- Caen ----------
    maisonBerlin: (v = 0, w = 0, ht = 0, d = 0, far = 0) => fit(near('house' + v, far), w, ht, d), // town house in ruins: v = 0 20 x 16 m, 1 28 x 16, 2 16 x 24, 3 24 x 22; pick the nearest, then give the size of the plot
    // ---------- Ardennes ----------
    sapinBerlin: (v = 0, r = 4.5, ht = 14, far = 0) => fit(far ? 'fir0Far' : 'fir' + v, r * 2, ht, r * 2), // snowy fir, v = 0 or 1, r = radius at the foot
    hameauBerlin: () => fit('hamlet', 34, 9, 20),
    // ---------- Rhine ----------
    hangarBerlin: (v = 0, w = 21, ht = 7, d = 11, far = 0) => fit(near('shed' + v, far), w, ht, d), // v = 0 boarded, 1 open on posts
    // one bay of the bridge, 10 m along Z (the road), its deck at y = 0: 8.4 m on each side of the axis stay clear. h0, h1: height of the upper beam at its two ends (9 or more), to draw the arch from bay to bay
    traveePontBerlin: (h0 = 9, h1 = h0) => { const o = model('truss', { foot: 0 }); for (const g of Object.values(o)) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > 1.7) P.setY(i, 1.7 + (y - 1.7) * ((h0 + (h1 - h0) * (P.getZ(i) / 10 + 0.5)) - 1.7) / 7.3); } g.computeVertexNormals(); } return o; },
    pilePontBerlin: (ht = 12) => fit('pier', 24, ht, 9), // across the road along X
    tourPontBerlin: () => fit('tower', 12, 24, 12),
    depotBerlin: () => fit('depot', 44, 11, 22), // tracks and wagon in front
    // ---------- Berlin ----------
    immeubleBerlin: (v = 0, w = 0, ht = 0, d = 0, far = 0) => fit(near('block' + v, far), w, ht, d), // apartment block in ruins: v = 0 24 x 20 m, 20 m high, 1 30 x 18 x 24 high, 2 18 x 24 x 16 high, 3 26 x 24 x 22 high
    colonneBerlin: () => fit('column', 6, 42, 6),
    porteBerlin: () => model('gate'), // Brandenburg Gate over the road (Z): opening 27 m wide, 16.2 m clear; 62 m wide, 12 m deep, 23.7 m to the feet of the quadriga, 30 m in all. Its horses face +Z
  });
})();
