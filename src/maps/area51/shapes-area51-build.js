// The builder of the "area51" shapes: BUILD51(list) turns a list of pieces into one geometry per zone. Metres, origin on the ground, Y up. A piece is
//   [zone or colour, w, h, d, x, y, z, [rx, ry, rz]]        a box, edges cut and foot shaded (th.bevel). zone = a shared material of the map (MAT in scenery-area51.js); a number = that colour, in the common zone `grain`; a negative number = that colour, emitting (zone `lumen`)
//   ['|', colour, [ax, ay, az], [bx, by, bz], thickness]    a beam between two points, open at both ends (three sides when thin)
//   ['o', zone or colour, r0, r1, height, sides, x, y, z, [rx, ry, rz]]   an upright cylinder or cone, y = its middle, closed at the top; six sides at most under 0.7 m
//   ['s', cell, w, h, x, y, z, ry, rx]                      a written board, one face towards +Z: a cell of the sheet pancartesArea51 (zone `sign`)
//   ['g', colour, { zone: geometry } or geometry, x, y, z, ry, scale]   a shape already made (a colour multiplies its own)
// Colours in the vertices keep the whole map in a few draw passes: everything small is one material, everything that shines another.
(function () {
  const TILE = { danger: 4, yellow: 2, paintW: 2, lattice: 4, mesh: 2, grain: 4 }, WHOLE = ['verriere', 'glass', 'stripe', 'trefle', 'sign', 'lumen', 'oeil'], EMIT = ['verriere', 'neon', 'fire', 'pool', 'green', 'sodium', 'lumen'], E = () => new THREE.Euler();
  const PLAIN = { gray: 0x8a929a, steel: 0xa0a8b0, door: 0x767e86, amber: 0xf2a23a, neon: -0xfff2d0, dark: 0x565a62 }; // plain surfaces: a colour of `grain` or `lumen`, not a material each
  const rgb = c => { c = Math.abs(c); return [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; }, zoneOf = c => typeof c === 'string' ? c : c < 0 ? 'lumen' : 'grain';
  const dress = (g, z) => { if (WHOLE.includes(z)) return g; const t = TILE[z] || 8, uv = g.attributes.uv, [w, h, d] = g.userData.dim; for (let i = 0; i < uv.count; i++) { const f = i >> 3; uv.setXY(i, uv.getX(i) * (f ? w : d) / t, uv.getY(i) * (f === 1 ? d : h) / t); } return g; };
  window.BUILD51 = L => {
    const out = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(); let top = 0.5; for (const p of L) if (typeof p[0] !== 'string' || p[0].length > 1) top = Math.max(top, p[5] + p[2] / 2); else if (p[0] === 'o') top = Math.max(top, p[7] + p[4] / 2); else if (p[0] === '|') top = Math.max(top, p[2][1], p[3][1]);
    const add = (z, g, mx, c, shade) => { if (mx) g = g.clone().applyMatrix4(mx); if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, P = g.attributes.position.array, o = g.attributes.color, C = new Float32Array(n * 3), k = c === undefined ? [1, 1, 1] : rgb(c);
      for (let i = 0; i < n; i++) { const f = shade ? 0.68 + 0.4 * Math.max(0, Math.min(1, P[i * 3 + 1] / top)) : 1; for (let j = 0; j < 3; j++) C[i * 3 + j] = k[j] * f * (o ? o.array[i * 3 + j] : 1); } (out[z] = out[z] || []).push([P, g.attributes.normal.array, g.attributes.uv.array, C]); };
    L = L.map(p => PLAIN[p[0]] ? [PLAIN[p[0]], ...p.slice(1)] : p[0] === 'o' && PLAIN[p[1]] ? ['o', PLAIN[p[1]], ...p.slice(2)] : p);
    for (const p of L) {
      if (p[0] === '|') { const [, c, a, b, t] = p, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), g = new THREE.CylinderGeometry(t * 0.707, t * 0.707, l, t < 0.17 ? 3 : 4, 1, true).toNonIndexed(); g.computeVertexNormals(); for (let i = 0, u = g.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) * t, u.getY(i) * l / 4);
        m.compose(v.copy(A).add(B).multiplyScalar(0.5), q.setFromUnitVectors(up, B.clone().sub(A).normalize()), one); add(zoneOf(c), g, m, typeof c === 'string' ? undefined : c, c >= 0); }
      else if (p[0] === 'o') { const [, c, r0, r1, ht, sides, x, y, z, r] = p, n = Math.max(r0, r1) < 0.7 ? Math.min(sides, 6) : sides, g = new THREE.CylinderGeometry(r1, r0, ht, n, 1, false).toNonIndexed(), t = TILE[zoneOf(c)] || 8; g.computeVertexNormals(); for (let i = 0, u = g.attributes.uv, N = g.attributes.normal, Q = g.attributes.position; i < u.count; i++) Math.abs(N.getY(i)) > 0.9 ? u.setXY(i, Q.getX(i) / t, Q.getZ(i) / t) : u.setXY(i, u.getX(i) * 6.28 * Math.max(r0, r1) / t, WHOLE.includes(c) ? u.getY(i) : u.getY(i) * ht / t);
        m.compose(v.set(x, y, z), q.setFromEuler(E().set(...(r || [0, 0, 0]))), one); add(zoneOf(c), g, m, typeof c === 'string' ? undefined : c, typeof c === 'string' || c >= 0); }
      else if (p[0] === 's') { const [, k, w, h, x, y, z, ry = 0, rx = 0] = p, g = new THREE.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ((k & 1) + u.getX(i)) / 2, 1 - ((k >> 1) + 1 - u.getY(i)) / 8);
        m.compose(v.set(x, y, z), q.setFromEuler(E().set(rx, ry, 0, 'YXZ')), one); add('sign', g, m); }
      else if (p[0] === 'g') { const [, c, G, x = 0, y = 0, z = 0, ry = 0, s = 1] = p; m.compose(v.set(x, y, z), q.setFromEuler(E().set(0, ry, 0)), new THREE.Vector3(s, s, s)); if (G.isBufferGeometry) add('grain', G, m, c); else for (const k in G) add(k, G[k], m, k === 'grain' ? c : undefined); }
      // a cut edge on a small painted part is under a pixel: those stay plain
      else { const [c, w, h, d, x, y, z, r] = p, k = zoneOf(c), b = dress(SHAPES.boxMesh(w, h, d), k), g = k === 'grain' && (Math.min(w, h, d) < 0.8 || Math.max(w, h, d) < 1.6) ? b : SHAPES.bevelBox(b); m.compose(v.set(x, y, z), q.setFromEuler(E().set(...(r || [0, 0, 0]))), one); add(k, g, m, typeof c === 'string' ? undefined : c, !EMIT.includes(k)); }
    }
    return Object.fromEntries(Object.entries(out).map(([z, l]) => { const G = new THREE.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach((label, j) => { if (label === 'color' && EMIT.includes(z) && z !== 'lumen') return; const A = new Float32Array(l.reduce((s, a) => s + a[j].length, 0)); let b = 0; for (const a of l) { A.set(a[j], b); b += a[j].length; } G.setAttribute(label, new THREE.BufferAttribute(A, label === 'uv' ? 2 : 3)); }); return [z, G]; }));
  };
})();
