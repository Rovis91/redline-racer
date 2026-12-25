// Straight shapes of "wangan", built face by face: quay crane, yard cranes, containers, trailers, lamps, gantries, big wheel. Metres, origin at the foot, Y up. Completes the shapes.js catalogue; the sculpted shapes are in shapes-wangan-sculpt.js.
(function () {
  const pair = f => [-1, 1].map(f), V = (...a) => new THREE.Vector3(...a);
  // forge(draw, tile): draw(f) lays faces, forge returns { zone: geometry } like SHAPES.sculpt: flat faces, texture coordinates in metres (tile = { zone: metres or [along, up] }, 8 by default), darker at the foot and under each volume (vertex colours).
  // f.quad(zone, a, b, c, d, [u0, v0, u1, v1]): a b c d counterclockwise seen from outside, a at the bottom left; with a rectangle, the texture is laid on it; without d, a triangle. f.box: size then centre, like the assemblies; o = { ry, skip: faces left out among 'xXyYzZ', uv: { face: rectangle }, zone: { face: zone } }
  function forge(draw, tile = {}) {
    const Z = {}, zoneOf = z => Z[z] || (Z[z] = { p: [], u: [], c: [] }), foot = y => 0.62 + 0.38 * Math.max(0, Math.min(1, y / 1.6));
    const tri = (z, P, UV, K) => { const q = zoneOf(z); P.forEach((p, i) => { q.p.push(p.x, p.y, p.z); q.u.push(...UV[i]); q.c.push(K[i], K[i], K[i]); }); };
    const f = {
      quad(z, a, b, c, d, uv, k = [0.88, 0.88, 1.06, 1.06]) {
        const P = d ? [a, b, c, d] : [a, b, c], n = V().crossVectors(b.clone().sub(a), c.clone().sub(a)), [x, y, w] = [n.x, n.y, n.z].map(Math.abs), t = [].concat(tile[z] || 8), tu = t[0], tv = t[1] || t[0];
        const UV = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : P.map(p => y > x && y > w ? [p.x / tu, p.z / tv] : x > w ? [p.z / tu, p.y / tv] : [p.x / tu, p.y / tv]), K = P.map((p, i) => k[i] * foot(p.y));
        tri(z, [a, b, c], [UV[0], UV[1], UV[2]], [K[0], K[1], K[2]]); if (d) tri(z, [a, c, d], [UV[0], UV[2], UV[3]], [K[0], K[2], K[3]]); },
      hexa(z, C, o = {}) { // eight corners: C[x + 2y + 4z], 0 or 1 on each axis
        const F = { x: [0, 4, 6, 2], X: [5, 1, 3, 7], y: [0, 1, 5, 4], Y: [6, 7, 3, 2], z: [1, 0, 2, 3], Z: [4, 5, 7, 6] };
        for (const s in F) if (!(o.skip || '').includes(s)) f.quad((o.zone || {})[s] || z, ...F[s].map(i => C[i]), (o.uv || {})[s], s === 'y' ? [0.7, 0.7, 0.7, 0.7] : s === 'Y' ? [1.12, 1.12, 1.12, 1.12] : undefined); },
      box(z, w, h, d, x, y, zz, o = {}) { const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0); f.hexa(z, [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = ((i & 1) - 0.5) * w, b = ((i >> 1 & 1) - 0.5) * h, e = ((i >> 2) - 0.5) * d; return V(x + a * c + e * s, y + b, zz - a * s + e * c); }), o); },
      // a square bar from a to b, w wide and h high at a, times `end` at b
      beam(z, a, b, w, h = w, end = 1, o) { const A = V(...a), B = V(...b), X = B.clone().sub(A).normalize(), S = V().crossVectors(X, Math.abs(X.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), U = V().crossVectors(S, X);
        f.hexa(z, [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const e = i & 1, k = e ? end : 1; return (e ? B : A).clone().addScaledVector(U, ((i >> 1 & 1) - 0.5) * h * k).addScaledVector(S, ((i >> 2) - 0.5) * w * k); }), o); },
      cyl(z, a, b, r0, r1 = r0, n = 8, caps = 1) { const A = V(...a), B = V(...b), X = B.clone().sub(A).normalize(), S = V().crossVectors(X, Math.abs(X.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), U = V().crossVectors(S, X), p = (C, r, i) => { const t = i / n * 2 * Math.PI; return C.clone().addScaledVector(S, Math.cos(t) * r).addScaledVector(U, Math.sin(t) * r); };
        for (let i = 0; i < n; i++) { f.quad(z, p(A, r0, i + 1), p(A, r0, i), p(B, r1, i), p(B, r1, i + 1)); if (caps) { f.quad(z, B, p(B, r1, i + 1), p(B, r1, i)); if (caps > 1) f.quad(z, A, p(A, r0, i), p(A, r0, i + 1)); } } },
      ring(z, R, r, at, n) { const p = (i, j) => { const a = i / n * 2 * Math.PI, b = (j + 0.5) / 4 * 2 * Math.PI, q = R + Math.cos(b) * r * 1.414; return V(Math.cos(a) * q, Math.sin(a) * q, at + Math.sin(b) * r * 1.414); }; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) f.quad(z, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); },
      disc(z, a, b, r, n = 6) { const A = V(...a), B = V(...b); for (let i = 0; i < n; i++) { const X = B.clone().sub(A).normalize(), S = V().crossVectors(X, V(0, 1, 0)), U = V().crossVectors(S, X), p = k => B.clone().addScaledVector(S, Math.cos(k / n * 6.2832) * r).addScaledVector(U, Math.sin(k / n * 6.2832) * r); f.quad(z, B, p(i + 1), p(i)); } }, // a flat disc at b, facing away from a
      wheel(x, y, z, r, w, n = 9) { const s = Math.sign(z) || 1; f.cyl('noir', [x, y, z - s * w / 2], [x, y, z + s * w / 2], r, r, n); f.disc('jante', [x, y, z], [x, y, z + s * (w / 2 + 0.03)], r * 0.55); }, // seen from outside: no inner face
    };
    draw(f);
    return Object.fromEntries(Object.entries(Z).map(([zn, q]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.computeVertexNormals(); return [zn, g]; }));
  }
  // ISO container, l long (12.2 or 6.1 m), 2.6 high, 2.44 wide, centred on (x, y, z): ribbed sides, corrugated front (-X), doors at +X; the drawing is conteneurWangan (textures-wangan.js). skip: hidden faces
  const iso = (f, l, x, y, z, o = {}) => { const u = l > 7 ? 0.75 : 0.375; f.box('carBody', l, 2.6, 2.44, x, y, z, { ...o, uv: { z: [0, 0.35, u, 1], Z: [0, 0.35, u, 1], X: [0.755, 0.35, 0.905, 1], x: [0.91, 0.35, 0.995, 1], Y: [0.01, 0.02, u, 0.33], y: [0.01, 0.02, u, 0.33] } }); };
  // under-carriage of the trailers: rails, tandem, landing legs, mudguards, lights; same length as the crash box of sim.js
  const trailer = f => { for (const s of [-1, 1]) { f.box('noir', 10, 0.32, 0.16, -1.4, 1.18, s * 0.5); for (const x of [-4.3, -5.45]) { f.wheel(x, 0.5, s * 1.02, 0.5, 0.36); f.box('noir', 1.05, 0.06, 0.42, x, 1.1, s * 1.02); } f.box('noir', 0.16, 0.85, 0.16, 1.4, 0.65, s * 0.8); f.box('fire', 0.08, 0.2, 0.5, -6.44, 1.02, s * 0.85); f.box('noir', 3.6, 0.5, 0.06, -1.6, 0.8, s * 1.18); }
    for (const x of [-6.2, -3.6, -1, 1.6, 3.4]) f.box('noir', 0.14, 0.2, 2.3, x, 1.2, 0); f.box('noir', 0.1, 0.14, 2.3, -6.38, 0.6, 0); };
  Object.assign(SHAPES, {
    forgeWangan: forge,
    // ship-to-shore crane. Quay towards +Z: legs at z 22 and 48, boom out over the water to z -50, 70 m high. Portal, twin box girders with their ties, A-frame and stays, machine house, trolley with its cab, spreader and a container on its ropes, stair tower, floodlights
    portiqueQuai: (load = 1) => forge(f => {
      for (const x of [-12, 12]) {
        for (const z of [22, 48]) { f.beam('structure', [x, 2.6, z], [x, 43, z], 1.9, 2.1, 0.85); f.box('structure', 5.6, 1, 1, x, 1.7, z); for (const k of [-2, -0.8, 0.8, 2]) f.wheel(x + k, 0.45, z, 0.45, 0.5, 8); }
        f.beam('structure', [x, 15, 22], [x, 15, 48], 1.5, 2.2); f.beam('structure', [x, 16, 47], [x, 41, 23], 0.9, 1.1); f.beam('structure', [x, 42.4, 20], [x, 42.4, 50], 1.5, 2.2);
      }
      for (const z of [22, 48]) { f.beam('structure', [-12, 3.6, z], [12, 3.6, z], 1.3, 2); f.beam('structure', [-12, 42.4, z], [12, 42.4, z], 1.6, 2.4); }
      for (const x of [-3, 3]) { f.beam('structure', [x, 46, 62], [x, 46, -50], 1.2, 2.6); f.beam('structure', [x, 44, 22], [x, 46, 22], 1.4); f.beam('structure', [x, 44, 48], [x, 46, 48], 1.4);
        f.beam('structure', [x * 1.6, 43, 22], [x * 0.5, 69, 26], 1.3, 1.5, 0.7); f.beam('structure', [x * 0.5, 69, 26], [x, 47, 49], 0.7, 0.8);
        for (const z of [-10, -42]) f.beam('structure', [x * 0.5, 68.6, 26], [x, 47.2, z], 0.36, 0.42); }
      for (let z = -49; z < 62; z += 12.2) f.beam('structure', [-3, 46.6, z], [3, 46.6, z], 0.7, 1); f.box('structure', 5, 1.2, 1.6, 0, 69, 26); f.box('structure', 0.3, 0.3, 112, 4.6, 48.4, 6, { skip: 'zZ' }); f.box('structure', 1.4, 0.14, 112, 4.2, 47.2, 6); // walkway and its rail
      f.box('machinery', 9, 5, 14, 0, 50, 54); f.box('machinery', 9.6, 0.5, 14.6, 0, 52.7, 54); f.box('pane', 9.1, 1, 8, 0, 50.6, 54);
      f.box('structure', 7, 1.2, 6, 0, 43.9, -14); f.box('cabin', 3, 2.9, 3.4, 4.2, 41.6, -9); f.box('pane', 3.1, 1.7, 3.5, 4.2, 41.4, -9.2); // trolley and cab
      if (load) { for (const x of [-4, 4]) for (const z of [-15, -13]) f.beam('noir', [x * 0.6, 43.4, z], [x, 30.4, z], 0.12); f.box('machinery', 12, 0.6, 2.2, 0, 30.2, -14); iso(f, 12.2, 0, 28.5, -14); }
      for (let k = 0; k < 9; k++) { const y = 3 + k * 4.4, s = k & 1 ? 1 : -1; f.beam('machinery', [13.8, y, 48 + s * 1.7], [13.8, y + 4.4, 48 - s * 1.7], 0.9, 0.2); f.box('machinery', 1.2, 0.16, 1, 13.8, y + 4.4, 48 - s * 2.1); } for (const z of [45.4, 50.6]) f.box('machinery', 0.24, 42, 0.24, 14.4, 23, z); // stairs
      for (const z of [-40, -26, 0, 14, 34, 56]) f.box('lampObj', 1.4, 0.3, 0.6, z % 4 ? 3 : -3, 44.5, z);
    }, { machinery: 4, structure: 8 }),
    // rubber-tyred gantry of the yard, s metres between its legs (X), rows along Z: bogies, sills, legs, twin girders, trolley and cab, spreader, power pack, ladder
    portiqueParc: (s = 24, load = 1, lo = 0) => forge(f => {
      for (const x of [-s / 2, s / 2]) { f.box('structure', 1.3, 1.3, 16.4, x, 2, 0); for (const z of [-7, 7]) { f.beam('structure', [x, 2.4, z], [x, 21.8, z], 1.3, 1.4, 0.8); for (const k of [-0.95, 0.95]) if (lo) f.box('noir', 0.7, 1.4, 1.4, x, 0.75, z + k, { skip: 'yY' }); else { const o = Math.sign(x); f.cyl('noir', [x - 0.35 * o, 0.8, z + k], [x + 0.35 * o, 0.8, z + k], 0.8, 0.8, 10, 2); f.disc('jante', [x, 0.8, z + k], [x + 0.38 * o, 0.8, z + k], 0.44); } f.box('machinery', 1.5, 0.5, 3.6, x, 1.35, z); }
        f.beam('structure', [x, 21.4, -7], [x, 21.4, 7], 1, 1.4); f.beam('structure', [x, 3, -6.4], [x, 12, 6.4], 0.5, 0.6); f.beam('structure', [x, 12, 6.4], [x, 20.8, -6.4], 0.5, 0.6); }
      for (const z of [-7, 7]) { f.box('structure', s + 4, 2, 1.1, 0, 22.8, z); if (lo) continue; f.box('machinery', s + 4, 0.1, 0.9, 0, 23.9, z * 1.14); f.box('structure', s + 4, 0.14, 0.14, 0, 25, z * 1.2); for (const x of [-s / 2, 0, s / 2]) f.box('structure', 0.12, 1.1, 0.12, x, 24.4, z * 1.2); }
      f.box('structure', 5, 1, 15.6, 4, 24.4, 0); f.box('machinery', 3.4, 2, 4, 4, 25.9, -2); f.box('cabin', 2.1, 2.3, 2.1, 4, 20.4, 5); f.box('pane', 2.2, 1.3, 2.2, 4, 20.3, 5.05); f.box('structure', 0.5, 1.8, 0.5, 4, 22.6, 5);
      if (load) { for (const z of [-3, 3]) for (const x of [3.4, 4.6]) f.beam('noir', [x, 24, z], [x, 16.2, z], 0.1); f.box('machinery', 2.3, 0.6, 12, 4, 15.9, 0); }
      f.box('machinery', 2.2, 2.4, 4.6, -s / 2 - 1.9, 3.2, 0); for (const x of [-s / 2 + 3, s / 2 - 3]) for (const z of [-7, 7]) f.box('lampObj', 1.4, 0.3, 0.7, x, 21.6, z); if (lo) return; f.box('noir', 0.4, 1.2, 0.4, -s / 2 - 1.9, 5, 1.6); for (const z of [-0.35, 0.35]) f.box('machinery', 0.08, 18, 0.08, s / 2 + 0.95, 12.4, 7 + z); for (let y = 4; y < 21; y += 1.2) f.box('machinery', 0.08, 0.08, 0.7, s / 2 + 0.95, y, 7);
      for (const x of [-s / 2, s / 2]) for (const z of [-8.3, 8.3]) f.box('striping', 1.4, 0.9, 0.12, x, 2, z);
    }, { machinery: 4, striping: [1.6, 0.4] }),
    // straddle carrier, 14 m long (X), clear inside to straddle a row: eight wheels, four legs, upper frames, engine deck, cab, spreader; load 1: a container on board; lo 1 (both yard machines): few faces, for those far from the road
    cavalierWangan: (load = 1, lo = 0) => forge(f => {
      for (const s of [-1, 1]) { f.box('structure', 13, 1, 0.8, 0, 1.9, s * 2.4); for (const x of [-5.4, -2, 2, 5.4]) if (lo) f.box('noir', 1.3, 1.4, 0.55, x, 0.7, s * 2.4, { skip: 'yY' }); else f.wheel(x, 0.75, s * 2.4, 0.75, 0.55); for (const x of [-5, 5]) f.beam('structure', [x, 2.2, s * 2.4], [x * 0.94, 13.4, s * 2.4], 1, 0.8, 0.85); f.box('structure', 12.6, 1.2, 0.9, 0, 13.6, s * 2.4); if (lo) continue; f.beam('structure', [-4.6, 9.6, s * 2.4], [-1.4, 13.2, s * 2.4], 0.4); f.beam('structure', [4.6, 9.6, s * 2.4], [1.4, 13.2, s * 2.4], 0.4); f.box('machinery', 11, 0.08, 0.08, 0, 15.2, s * 2.8); f.box('striping', 0.12, 0.7, 0.8, 6.56, 1.9, s * 2.4); f.box('lampObj', 0.12, 0.35, 0.5, 6.1, 12.6, s * 2.4); }
      for (const x of [-5.6, 0, 5.6]) f.box('structure', 0.8, 1, 5.6, x, 13.7, 0); f.box('machinery', 4, 1.5, 3, -2.6, 15, 0); f.cyl('noir', [-4, 15.6, 1], [-4, 17, 1], 0.2, 0.2, 6); f.box('cabin', 1.9, 2.1, 1.7, 5.6, 11.9, 3.5); f.box('pane', 2, 1.3, 1.8, 5.62, 12, 3.52);
      f.box('machinery', 11.6, 0.4, 2.2, 0, load ? 6 : 10, 0); for (const x of [-4, 4]) for (const s of [-1, 1]) f.box('noir', 0.1, load ? 7 : 3, 0.1, x, load ? 9.6 : 11.7, s); if (load) iso(f, 12.2, 0, 4.4, 0); f.box('blinker', 0.35, 0.35, 0.35, -4.6, 16, 0);
    }, { machinery: 4, striping: [1.6, 0.4] }),
    // one container without its hidden faces (same letters as forge's box)
    conteneurWangan: (l = 12.2, skip = 'y') => forge(f => iso(f, l, 0, 0, 0, { skip })).carBody,
    // reefer stack frame: gantry walkways in front of refrigerated containers, 13 m (X), three levels, sockets lit
    passerelleReefer: () => forge(f => { for (const x of [-6, 0, 6]) for (const z of [0, 1.5]) f.box('steelMat', 0.18, 8.6, 0.18, x, 4.3, z); for (const y of [2.6, 5.2, 7.8]) { f.box('steelMat', 12.4, 0.12, 1.6, 0, y, 0.75); f.box('steelMat', 12.4, 0.08, 0.08, 0, y + 1.05, 1.5); } f.beam('steelMat', [-6, 0, 1.5], [0, 2.6, 1.5], 0.7, 0.14); f.beam('steelMat', [0, 2.6, 1.5], [6, 5.2, 1.5], 0.7, 0.14); for (const y of [1.4, 4, 6.6]) for (const x of [-4.8, -2.4, 2.4, 4.8]) f.box('lampObj', 0.2, 0.25, 0.1, x, y, 0.2); }),
    // the three trailers of the traffic: container (9.1 m, thirty feet), tank, flatbed with three coils
    remorqueConteneur: () => forge(f => { trailer(f); f.box('carBody', 9.1, 2.6, 2.44, -1.75, 2.66, 0, { uv: { z: [0, 0.35, 0.56, 1], Z: [0, 0.35, 0.56, 1], x: [0.755, 0.35, 0.905, 1], X: [0.91, 0.35, 0.995, 1], Y: [0.01, 0.02, 0.56, 0.33], y: [0.01, 0.02, 0.56, 0.33] } }); }),
    remorqueCiterne: () => forge(f => { trailer(f); f.cyl('vat', [-5.9, 2.55, 0], [2.7, 2.55, 0], 1.15, 1.15, 12, 0); f.cyl('vat', [2.7, 2.55, 0], [3.1, 2.55, 0], 1.15, 0.75, 12); f.cyl('vat', [-6.3, 2.55, 0], [-5.9, 2.55, 0], 0.75, 1.15, 12, 2); for (const x of [-4.4, -1.6, 1.2]) f.cyl('noir', [x - 0.08, 2.55, 0], [x + 0.08, 2.55, 0], 1.2, 1.2, 12, 0); f.box('noir', 7.6, 0.1, 0.6, -1.6, 3.78, 0); for (const x of [-3.6, -0.2]) f.cyl('noir', [x, 3.7, 0], [x, 4, 0], 0.3, 0.3, 8); for (const s of [-1, 1]) f.box('noir', 0.08, 2.9, 0.08, -6.42, 2.5, s * 0.25); for (let y = 1.4; y < 3.8; y += 0.4) f.box('noir', 0.06, 0.06, 0.5, -6.42, y, 0); }, { vat: 4 }),
    remorquePlateau: (coils = 1) => forge(f => { trailer(f); f.box('platform', 10, 0.24, 2.45, -1.4, 1.5, 0); f.box('noir', 0.16, 1.5, 2.4, 3.5, 2.3, 0); if (coils) for (const x of [-4.6, -1.8, 1]) { f.cyl('coil', [x, 2.45, -0.75], [x, 2.45, 0.75], 0.85, 0.85, 12, 2); f.box('strap', 0.14, 0.05, 1.6, x, 3.32, 0); for (const s of [-1, 1]) { f.beam('strap', [x, 3.3, s * 0.78], [x, 1.62, s * 1.18], 0.14, 0.05); f.box('noir', 0.3, 0.3, 1.5, x + s * 0.7, 1.75, 0); } } }),
    // expressway lamp, 10 m, arm towards +X (2.4 m): tapered mast on its base, curved arm, flat lantern
    lampadaireWangan: () => forge(f => { f.box('mat', 0.5, 0.5, 0.5, 0, 0.1, 0); f.cyl('mat', [0, 0, 0], [0, 8.9, 0], 0.17, 0.1, 6, 0); f.beam('mat', [0, 8.8, 0], [0.6, 9.75, 0], 0.16); f.beam('mat', [0.55, 9.7, 0], [1.8, 10.05, 0], 0.14); f.box('mat', 1.4, 0.16, 0.5, 2.1, 10.12, 0); f.box('lampObj', 1.15, 0.12, 0.42, 2.1, 9.99, 0); f.box('mat', 0.3, 0.55, 0.2, -0.1, 1.2, 0); }),
    // 35 m port floodlight mast: concrete base, tapered shaft, cable ladder, ring of eight projectors tilted down
    matPort: () => forge(f => { f.box('concretePart', 1.6, 1.1, 1.6, 0, 0.3, 0); f.cyl('mat', [0, 0.6, 0], [0, 34.6, 0], 0.42, 0.2, 6, 0); f.cyl('mat', [0, 34.45, 0], [0, 34.7, 0], 1.8, 1.8, 8, 2); f.box('mat', 0.12, 30, 0.12, 0.42, 16, 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); f.beam('lampObj', [c * 1.75, 34.5, s * 1.75], [c * 2.15, 34, s * 2.15], 0.85, 0.7); } f.cyl('mat', [0, 34.6, 0], [0, 36.6, 0], 0.06, 0.03, 4); }),
    // sign gantry over the road (X across, W = half-width): trussed posts outside the walls, box truss, walkway, two boards with their frame, each under three lamps
    portiqueRoute: (W = 8) => forge(f => {
      const L = W + 1.7; for (const s of [-1, 1]) { for (const z of [-0.55, 0.55]) f.box('structure', 0.34, 11.2, 0.34, s * L, 5.6, z); for (let y = 0.8; y < 10; y += 1.6) f.beam('structure', [s * L, y, -0.55], [s * L, y + 1.6, 0.55], 0.14); f.box('concretePart', 1.1, 1, 2, s * L, 0.3, 0); }
      for (const z of [-0.55, 0.55]) for (const y of [9.9, 11.1]) f.box('structure', 2 * L + 0.4, 0.24, 0.24, 0, y, z); const n = Math.round(2 * L / 1.3), d = 2 * L / n; for (let i = 0; i < n; i++) for (const z of [-0.55, 0.55]) f.beam('structure', [-L + i * d, i & 1 ? 9.9 : 11.1, z], [-L + (i + 1) * d, i & 1 ? 11.1 : 9.9, z], 0.12); f.box('structure', 2 * L, 0.08, 0.7, 0, 9.75, 0);
      for (const [z, x] of [['signLeft', -3.8], ['signRight', 3.8]]) { f.box('structure', 6.9, 3.1, 0.16, x, 9.9, 0.76); f.box(z, 6.4, 2.6, 0.1, x, 9.9, 0.86, { skip: 'xXyYz', uv: { Z: [0, 0, 1, 1] } }); for (const k of [-2.2, 0, 2.2]) { f.beam('structure', [x + k, 11.3, 0.8], [x + k, 11.65, 1.7], 0.08); f.box('lampObj', 0.7, 0.12, 0.3, x + k, 11.6, 1.75); } } }),
    // H post of the noise barrier, 3.9 m, its top leaning towards the road (+X)
    poteauEcran: () => forge(f => { f.beam('mat', [0, -0.6, 0], [0, 3, 0], 0.22, 0.26); f.beam('mat', [0, 2.9, 0], [0.7, 4.05, 0], 0.18, 0.22); }),
    // big wheel, axis Z, radius R, origin at the hub: two double rims braced in triangles, cross ties, spokes in tension, hub
    rotorWangan: (R = 70) => forge(f => {
      const at = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z], N = 48, da = 2 * Math.PI / N;
      for (const z of [-3.6, 3.6]) { f.ring('rimPart', R, 0.42, z, 72); f.ring('rimPart', R - 4.2, 0.3, z, 72); for (let i = 0; i < N; i++) f.beam('rimPart', at(i & 1 ? R : R - 4.2, i * da, z), at(i & 1 ? R - 4.2 : R, (i + 1) * da, z), 0.34, 0.34, 1, { skip: 'xX' }); for (let i = 0; i < 24; i++) f.beam('arcRadius', at(3, i / 24 * 6.2832 + (i & 1 ? 0.35 : -0.35), z * 1.4), at(R - 4.2, i / 24 * 6.2832, z), 0.26, 0.26, 1, { skip: 'xX' }); }
      for (let i = 0; i < 24; i++) f.beam('rimPart', at(R, i / 24 * 6.2832, -3.6), at(R, i / 24 * 6.2832, 3.6), 0.4, 0.4, 1, { skip: 'xX' });
      f.cyl('hub', [0, 0, -7], [0, 0, 7], 2.4, 2.4, 12, 2); for (const z of [-5, 5]) f.cyl('rimPart', [0, 0, z - 0.4], [0, 0, z + 0.4], 4, 4, 16, 2); }),
    // its support, hub at H metres: four tapered legs, cross beams, axle bearings, boarding hall with its glazed front (+Z and -Z), platform, stairs
    supportWangan: (H = 80) => forge(f => {
      for (const z of [-1, 1]) { for (const s of [-1, 1]) f.beam('steelMat', [s * H * 0.36, 0, z * 15], [s * 1.2, H, z * 8.6], 3.4, 3.4, 0.5); f.beam('steelMat', [-H * 0.215, H * 0.4, z * 12.4], [H * 0.215, H * 0.4, z * 12.4], 1.4, 1.8); f.box('steelMat', 6, 5, 2.4, 0, H, z * 8.6); f.box('lampObj', 3, 3, 0.2, 0, H, z * 9.9); for (const s of [-1, 1]) f.box('plinth', 7, 2.4, 7, s * H * 0.36, 0.6, z * 15); }
      f.box('plinth', 40, 1.2, 20, 0, 0.6, 0); f.box('hall', 26, 3.4, 9, 0, 2.9, 0, { zone: { z: 'vitrine', Z: 'vitrine' }, uv: { z: [0, 0, 1, 1], Z: [0, 0, 1, 1] } }); f.box('hall', 29, 0.5, 13, 0, 4.8, 0); for (const z of [-1, 1]) for (const x of [-13, -4.5, 4.5, 13]) f.box('steelMat', 0.3, 3.6, 0.3, x, 3, z * 6); }),
  });
})();
