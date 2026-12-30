// What builds the house of "roomba" in code (ROOMBA.kit): floors, walls, ramps, balustrades, the pool. Everything that stands in it is sculpted in Blender: shapes-roomba-sculpt.js.
// Written in metres of the villa, origin at the foot, Y up, front towards +Z; done() blows it up by ROOMBA.K into metres of the game.
// It comes as { zone: geometry }: the zones are the materials of skin-roomba.js, the colours are in the vertices, so that a whole room costs one draw pass per material.
(function () {
  const K = 20, PI = Math.PI, lim = v => Math.max(0, Math.min(1, v));
  const C = { orange: 0xe96a19, burnt: 0xc4481a, green: 0x78852e, avocado: 0x8a9440, olive: 0x565c22, mustard: 0xd8a523, walnut: 0x7a4a2c, dark: 0x4a2a1a, black: 0x1e1612, cream: 0xf3e9d1, ivory: 0xfbf4e2, burgundy: 0x792d3c, terracotta: 0xb8562e, amber: 0xc8782a, brass: 0xd0a048, white: 0xffffff, warm: 0xffe2a8, leaf: 0x5c7a30, leafB: 0x7c9a3c, steel: 0xb8b4ac };
  const TILE = { matter: 16, wood: 12, cloth: 5, carpet: 9, stone: 16, parquet: 12, lino: 16, mosaic: 10, leaf: 6, grass: 40, grille: 2, ceiling: 24, paperSalon: 26, paperTable: 18, paperTiles: 16, paperSuite: 28, paperHall: 14 }; // metres of the game one drawing covers
  // outline of a rectangle w x d with rounded corners, n steps a corner; r up to half the short side: an oval end
  const rrect = (w, d, r, n = 3) => { r = Math.max(0.001, Math.min(r, w / 2, d / 2)); const P = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * PI / 2; P.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]); } }); return P; };
  // superellipse: between the oval and the rectangle, the outline of the tables of the time
  const oval = (w, d, n = 28, e = 2) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / e) * w / 2, Math.sign(s) * Math.abs(s) ** (2 / e) * d / 2]; });

  // foot = height over which the shade rises from the contact with the floor; k = scale of the result; raw = the vertices hold the plain hue (for a car body, see `painted` in shapes-cars.js)
  const kit = ({ foot = 0.5, k: scale = K, raw = 0, dim = 0.62 } = {}) => {
    const acc = {}, col = new THREE.Color(), M = [new THREE.Matrix4()], v = [0, 1, 2].map(() => new THREE.Vector3()), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), rgb = new Map();
    const hue = c => { if (!rgb.has(c)) rgb.set(c, raw ? [c >> 16 & 255, c >> 8 & 255, c & 255].map(q => q / 255) : col.set(c).toArray()); return rgb.get(c); };
    const tri = (z, c, ...pts) => { const m = M[M.length - 1], o = acc[z] || (acc[z] = { P: [], N: [], U: [], C: [] }), h = hue(c), t = TILE[z] || 16; pts.forEach((p, i) => v[i].set(...p).applyMatrix4(m).multiplyScalar(scale)); n.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0])); if (n.lengthSq() < 1e-14) return; n.normalize();
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      for (const p of v) { const s = z === 'lit' ? 1 : dim + (1 - dim) * lim(p.y / scale / foot + (n.y > 0.7 ? 0.25 : 0)); o.P.push(p.x, p.y, p.z); o.N.push(n.x, n.y, n.z); o.C.push(h[0] * s, h[1] * s, h[2] * s);
        if (z === 'chrome') o.U.push(0.5, lim(0.5 + n.y * 0.46 + (p.y / scale % 0.11) * 0.5)); else if (ay > ax && ay > az) o.U.push(p.z / t, p.x / t); else if (ax > az) o.U.push(p.z / t, p.y / t); else o.U.push(p.x / t, p.y / t); } };
    const quad = (z, c, a, b, d, e) => { tri(z, c, a, b, d); tri(z, c, a, d, e); };
    // a stack of outlines [[y, points], ...] from bottom to top, closed at both ends (caps: 1 bottom, 2 top)
    const loft = (z, c, L, caps = 3) => { const N = L[0][1].length, at = (j, k) => { const p = L[j][1][k % N]; return [p[0], p.length > 2 ? p[2] : L[j][0], p[1]]; };
      for (let j = 0; j < L.length - 1; j++) for (let k = 0; k < N; k++) quad(z, c, at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1));
      for (const [bit, j] of [[1, 0], [2, L.length - 1]]) if (caps & bit) { const m = [0, 0, 0]; for (let k = 0; k < N; k++) at(j, k).forEach((q, i) => { m[i] += q / N; }); for (let k = 0; k < N; k++) bit === 2 ? tri(z, c, m, at(j, k + 1), at(j, k)) : tri(z, c, m, at(j, k), at(j, k + 1)); } };
    const api = { C,
      // the pieces drawn by f stand at (x, y, z), turned by ry (then rx, rz), scaled by s (a number or [x, y, z])
      at: (x, y, z, f, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), s.length ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); M.push(M[M.length - 1].clone().multiply(m)); f(); M.pop(); },
      tri, quad, loft,
      // sharp box, y = its foot
      box: (z, c, w, h, d, x = 0, y = 0, zz = 0) => { const a = w / 2, b = d / 2; loft(z, c, [[y, [[x + a, zz + b], [x - a, zz + b], [x - a, zz - b], [x + a, zz - b]]], [y + h, [[x + a, zz + b], [x - a, zz + b], [x - a, zz - b], [x + a, zz - b]]]]); },
      // soft box: corners of radius r in plan, edges cut by c, dome = how far its top swells
      soft: (z, col, w, h, d, x = 0, y = 0, zz = 0, { r = 0.06, c = 0.03, dome = 0, n = 2, low = 1 } = {}) => { const o = i => rrect(w - 2 * i, d - 2 * i, r - i, n).map(([a, b]) => [x + a, zz + b]); loft(z, col, [...(low ? [[y, o(c)], [y + c, o(0)]] : [[y, o(0)]]), [y + h - c, o(0)], [y + h - c * 0.3, o(c * 0.45)], [y + h, o(c)], ...(dome ? [[y + h + dome * 0.7, o(c + Math.min(w, d) * 0.14)], [y + h + dome, o(c + Math.min(w, d) * 0.3)]] : [])]); },
      // plate of any outline, from y to y + h, its edges cut by c
      plate: (z, col, pts, h, y, c = 0) => { const f = s => pts.map(([a, b]) => { const l = Math.hypot(a, b); return [a * (l - s) / l, b * (l - s) / l]; }); loft(z, col, c ? [[y, f(c)], [y + h * 0.35, pts], [y + h * 0.65, pts], [y + h, f(c)]] : [[y, pts], [y + h, pts]]); },
      // solid of revolution, rings = [[radius, y], ...] going up along its outside (and down again inside a bowl)
      lathe: (z, c, rings, x = 0, zz = 0, m = 14, sx = 1, sz = 1) => { const at = ([r, y], k) => { const a = k / m * PI * 2; return [x + Math.cos(a) * r * sx, y, zz + Math.sin(a) * r * sz]; }; for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < m; k++) quad(z, c, at(rings[j], k), at(rings[j + 1], k), at(rings[j + 1], k + 1), at(rings[j], k + 1)); },
      ball: (z, c, r, x, y, zz, m = 12, sy = 1) => api.lathe(z, c, [-90, -60, -30, 0, 30, 60, 90].map(a => [r * Math.cos(a * PI / 180), y + r * sy * Math.sin(a * PI / 180)]), x, zz, m),
      // tube through points
      tube: (z, c, pts, r, m = 6) => { const V = pts.map(p => new THREE.Vector3(...p)), R = V.map((p, i) => { const d = new THREE.Vector3().subVectors(V[Math.min(i + 1, V.length - 1)], V[Math.max(i - 1, 0)]).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0); const a = new THREE.Vector3().crossVectors(d, u).normalize(), b = new THREE.Vector3().crossVectors(d, a); return k => { const t = k / m * PI * 2; return p.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r).toArray(); }; });
        for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < m; k++) quad(z, c, R[i](k), R[i + 1](k), R[i + 1](k + 1), R[i](k + 1)); for (let k = 0; k < m; k++) { tri(z, c, pts[0], R[0](k), R[0](k + 1)); tri(z, c, pts[pts.length - 1], R[R.length - 1](k + 1), R[R.length - 1](k)); } },
      // disc facing +Z, a dial, a knob, a round of a picture
      dial: (z, c, r, x, y, zz, t = 0.01, m = 14) => { for (let k = 0; k < m; k++) { const p = (q, d) => [x + Math.cos(q / m * PI * 2) * r, y + Math.sin(q / m * PI * 2) * r, zz + d]; tri(z, c, [x, y, zz + t], p(k, t), p(k + 1, t)); quad(z, c, p(k, 0), p(k + 1, 0), p(k + 1, t), p(k, t)); } },
      done: () => Object.fromEntries(Object.entries(acc).map(([z, o]) => { const g = new THREE.BufferGeometry(); for (const [name, A, s] of [['position', o.P, 3], ['normal', o.N, 3], ['uv', o.U, 2], ['color', o.C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(A, s)); g.userData.shadows = z !== 'lit' && z !== 'glass'; return [z, g]; })),
    };
    return api;
  };
  window.ROOMBA = { K, C, TILE, kit, oval };
})();
