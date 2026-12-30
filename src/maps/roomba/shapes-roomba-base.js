// The parts every shape of "roomba" is made of (ROOMBA.kit), the vacuum cleaner the player drives, and the small pieces found in several rooms: lamps, plants, pictures.
// A shape is written in metres of the villa, at the true size of the furniture, origin at the foot, Y up, front towards +Z; done() blows it up by ROOMBA.K into metres of the game.
// It comes as { zone: geometry }: the zones are the materials of skin-roomba.js, the colours are in the vertices, so that a whole room costs one draw pass per material. Completes the shapes.js catalogue.
(function () {
  const K = 20, PI = Math.PI, lim = v => Math.max(0, Math.min(1, v));
  const C = { orange: 0xe96a19, burnt: 0xc4481a, green: 0x78852e, avocado: 0x8a9440, olive: 0x565c22, mustard: 0xd8a523, walnut: 0x7a4a2c, dark: 0x4a2a1a, black: 0x1e1612, cream: 0xf3e9d1, ivory: 0xfbf4e2, burgundy: 0x792d3c, terracotta: 0xb8562e, amber: 0xc8782a, brass: 0xd0a048, white: 0xffffff, warm: 0xffe2a8, leaf: 0x5c7a30, leafB: 0x7c9a3c, steel: 0xb8b4ac };
  const TILE = { matter: 16, wood: 12, cloth: 5, carpet: 9, stone: 16, parquet: 12, lino: 16, mosaic: 10, leaf: 6, grass: 40, slat: 4, books: 8, grille: 2, ceiling: 24, paperSalon: 26, paperTable: 18, paperTiles: 16, paperSuite: 28 }; // metres of the game one drawing covers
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
  window.ROOMBA = { K, C, kit, rrect, oval };

  // a mushroom lamp, h high: the same moulded piece stands on the console, the sideboard and the nightstand
  ROOMBA.mushroom = (k, x, y, z, h, c = C.orange) => k.at(x, y, z, () => { k.lathe('matter', c, [[0, 0], [0.3, 0], [0.28, 0.06], [0.13, 0.22], [0.1, 0.55]], 0, 0, 14); k.lathe('lit', C.warm, [[0.02, 0.5], [0.4, 0.52], [0.44, 0.6]], 0, 0, 14); k.lathe('matter', c, [[0.44, 0.6], [0.47, 0.62], [0.42, 0.82], [0.27, 0.95], [0, 1]], 0, 0, 14); }, { s: h });
  ROOMBA.vase = (k, x, y, z, h, c, w = 0.3) => k.at(x, y, z, () => k.lathe('matter', c, [[0, 0], [w * 0.6, 0], [w, 0.28], [w * 0.92, 0.45], [w * 0.36, 0.74], [w * 0.34, 0.9], [w * 0.52, 1], [w * 0.4, 1], [w * 0.2, 0.8]], 0, 0, 12), { s: h });

  Object.assign(SHAPES, {
    // the vacuum cleaner of 1973, in metres of the game: a flat orange shell, an ivory ring, a chrome bumper in front, a smoked dome with its lamp, and what one sees all through the race, the back: exhaust grille, two round lamps, the dust bag swollen on its frame, the rolled flex
    vacuumRoomba: () => { const k = kit({ foot: 1.1, k: 1, raw: 1, dim: 0.7 }), Z = 'robot', L = 1.56, W = 1.3, ring = (s, d = 0) => oval(2 * (L * s - d), 2 * (W * s - d), 28, 2.25), O = C.orange;
      k.loft(Z, C.black, [[0.2, ring(0.86)], [0.32, ring(0.95)]]); // the skirt, close to the floor
      k.loft(Z, O, [[0.32, ring(0.985)], [0.42, ring(1)], [0.66, ring(1)], [0.8, ring(0.95)], [0.88, ring(0.86)]], 0); k.loft(Z, C.cream, [[0.88, ring(0.86)], [0.92, ring(0.83)], [0.92, ring(0.7)], [0.89, ring(0.68)]], 0); k.loft(Z, O, [[0.89, ring(0.68)], [0.97, ring(0.6)], [1.02, ring(0.42)]]);
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27, b = a + 0.25, p = (t, r, y) => [Math.cos(t) * L * r, y, Math.sin(t) * W * r], c = i % 8 ? 0xe4ddd0 : 0x9a9488; k.quad(Z, c, p(a, 1.02, 0.4), p(a, 1.06, 0.54), p(b, 1.06, 0.54), p(b, 1.02, 0.4)); k.quad(Z, C.steel, p(a, 1.06, 0.54), p(a, 0.99, 0.64), p(b, 0.99, 0.64), p(b, 1.06, 0.54)); k.quad(Z, 0x5a5048, p(b, 1.02, 0.4), p(b, 0.9, 0.36), p(a, 0.9, 0.36), p(a, 1.02, 0.4)); } // chrome bumper
      k.lathe(Z, 0xc8c2b6, [[0.44, 1.0], [0.46, 1.05], [0.42, 1.09]], 0.42, 0, 16); k.lathe(Z, 0x6a3a1c, [[0.42, 1.07], [0.36, 1.2], [0.2, 1.3], [0, 1.33]], 0.42, 0, 16); k.box(Z, C.warm, 0.06, 0.1, 0.42, 0.8, 1.1, 0); // smoked dome, its eye
      k.box(Z, C.cream, 0.5, 0.05, 0.36, -0.28, 1.0, 0); [-1, 0, 1].forEach(i => k.box(Z, [C.green, C.mustard, C.burgundy][i + 1], 0.1, 0.1, 0.09, -0.28, 1.03, i * 0.11)); // three keys
      // the bag, held up by a chrome hoop, and its band
      const bag = [[0.94, 0.5, 0.42], [1.02, 0.72, 0.62], [1.2, 0.84, 0.74], [1.42, 0.8, 0.72], [1.6, 0.62, 0.58], [1.7, 0.3, 0.3]].map(([y, l, w], i) => [y, oval(l, 2 * w * 0.78, 16, 2.4).map(([x, z]) => [x - 0.88 - (y - 0.94) * 0.18, z])]);
      k.loft(Z, C.burgundy, bag.slice(0, 3)); k.loft(Z, C.cream, [[1.2, bag[2][1].map(([x, z]) => [x * 1.015 + 0.015, z * 1.03])], [1.32, bag[2][1].map(([x, z]) => [x * 1.015 - 0.005, z * 1.02])]]); k.loft(Z, C.burgundy, bag.slice(2));
      k.tube(Z, C.steel, [[-0.62, 0.94, -0.72], [-0.78, 1.5, -0.7], [-0.86, 1.82, -0.42], [-0.86, 1.86, 0], [-0.86, 1.82, 0.42], [-0.78, 1.5, 0.7], [-0.62, 0.94, 0.72]], 0.045, 6);
      // the tail: ivory plate, grille, number, rolled flex
      k.at(-L + 0.02, 0, 0, () => { k.box(Z, C.cream, 1.36, 0.36, 0.1, 0, 0.42, -0.06); for (let i = 0; i < 5; i++) k.box(Z, C.dark, 0.5, 0.032, 0.03, 0, 0.48 + i * 0.055, 0); [-1, 1].forEach(s => { k.dial(Z, C.steel, 0.17, s * 0.5, 0.6, -0.02, 0.05, 12); k.dial(Z, 0xc8281c, 0.125, s * 0.5, 0.6, 0.02, 0.05, 12); }); }, { ry: -PI / 2 });
      [-1, 1].forEach(s => { k.lathe(Z, C.dark, [[0.3, 0.66], [0.33, 0.74], [0.3, 0.8]], 0.1, s * (W - 0.12), 10, 1, 0.5); k.tube(Z, C.cream, [[0.8, 0.24, s * 1.02], [1.24, 0.14, s * 1.2]], 0.05, 5); k.tube(Z, C.cream, [[0.9, 0.24, s * 0.9], [1.42, 0.14, s * 0.98]], 0.05, 5); }); // side knobs, whiskers of the brushes
      return k.done(); },

    // ---------- lamps ----------
    // globe of warm glass hung l metres under the ceiling (origin at the ceiling), chrome cap
    globeRoomba: (l = 0.9, r = 0.16) => { const k = kit({ foot: 0.01 }); k.at(0, 0, 0, () => { k.box('chrome', C.white, 0.014, l - r, 0.014, 0, -l + r, 0); k.lathe('chrome', C.white, [[0, -0.03], [0.07, -0.03], [0.06, 0]], 0, 0, 10); k.lathe('chrome', C.white, [[r * 0.72, -l + r * 0.66], [r * 0.5, -l + r * 1.05], [0.02, -l + r * 1.2]], 0, 0, 12); k.ball('lit', C.warm, r, 0, -l, 0, 14); }); return k.done(); },
    // wide moulded shade, c = its colour, lit underneath; n shades in a row d apart (over the dining table, the island, the billiard)
    shadesRoomba: (n = 3, d = 0.8, l = 1.1, c = C.orange, r = 0.27) => { const k = kit({ foot: 0.01 }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d; k.box('chrome', C.white, 0.014, l - 0.2, 0.014, x, -l + 0.2, 0); k.lathe('matter', c, [[r, -l], [r * 1.02, -l + 0.05], [r * 0.8, -l + 0.17], [r * 0.34, -l + 0.26], [0.03, -l + 0.29]], x, 0, 16); k.lathe('matter', C.cream, [[r * 0.34, -l + 0.2], [r * 0.95, -l]], x, 0, 16); k.ball('lit', C.warm, r * 0.42, x, -l + 0.03, 0, 10); } return k.done(); },
    // three globes on a chrome plate against a wall (back at z = 0)
    sconceRoomba: () => { const k = kit({ foot: 0.01 }); k.soft('matter', C.orange, 0.2, 0.62, 0.05, 0, -0.31, 0.025, { r: 0.09, c: 0.012 }); [-1, 1].forEach(s => { k.tube('chrome', C.white, [[0, s * 0.16, 0.04], [0, s * 0.16, 0.13]], 0.02); k.ball('lit', C.warm, 0.095, 0, s * 0.16, 0.18, 10); }); return k.done(); },
    // ---------- green ----------
    // big house plant in a moulded pot: arching stems, each with one split leaf as large as a car. h = its height, s = draw of its shape
    plantRoomba: (w = 0.75, h = 1.3, d = 0.75, s = 0, pot = C.ivory) => { const k = kit({ foot: 0.7 }), R = w / 2, p = h * 0.3, f = i => { const v = Math.sin(i * 12.9 + s * 7.1) * 43758.5; return v - Math.floor(v); };
      k.lathe('matter', pot, [[0, 0], [R * 0.5, 0], [R * 0.3, p * 0.2], [R * 0.44, p * 0.4], [R * 0.78, p * 0.62], [R * 0.84, p * 0.86], [R * 0.74, p], [R * 0.66, p], [R * 0.6, p * 0.9], [0, p * 0.9]], 0, 0, 16);
      for (let i = 0; i < 15; i++) { const a = i * 2.4 + f(i) * 0.7, hi = p + (h - p) * (0.42 + 0.56 * f(i + 30)), out = R * (0.95 - 0.55 * (hi - p) / (h - p)), X = Math.cos(a), Z = Math.sin(a), c = i % 3 ? C.leaf : C.leafB, l = w * (0.3 + 0.12 * f(i + 9)), tilt = 0.35 + 0.5 * f(i + 60);
        k.tube('leaf', C.leaf, [[X * 0.03, p * 0.85, Z * 0.03], [X * out * 0.3, p + (hi - p) * 0.7, Z * out * 0.3], [X * out * 0.66, hi, Z * out * 0.66]], 0.011, 4);
        k.at(X * out * 0.6, hi, Z * out * 0.6, () => { const E = [[0, 0], [0.42, 0.12], [0.5, 0.42], [0.36, 0.5], [0.4, 0.7], [0.2, 0.78], [0, 1.08]].map(([x, z]) => [x * l, z * l]), y = (x, z) => -0.55 * z * z / l * 0.6 + Math.abs(x) * 0.22; for (let j = 0; j < E.length - 1; j++) for (const g of [-1, 1]) { const A = [0, y(0, E[j][1]), E[j][1]], B = [g * E[j][0], y(E[j][0], E[j][1]), E[j][1]], D = [g * E[j + 1][0], y(E[j + 1][0], E[j + 1][1]), E[j + 1][1]], F = [0, y(0, E[j + 1][1]), E[j + 1][1]]; g > 0 ? k.quad('leaf', c, A, F, D, B) : k.quad('leaf', c, A, B, D, F); } }, { ry: PI / 2 - a, rx: tilt }); }
      return k.done(); },
    // room divider full of plants, w long: walnut trough on a dark plinth, an ivory rim, leaves cut like those of the big plant
    planterRoomba: (w = 2.6, h = 0.42, d = 0.32) => { const k = kit({ foot: 0.35 }), f = i => { const v = Math.sin(i * 12.9 + w * 7.1) * 43758.5; return v - Math.floor(v); }, n = Math.round(w / 0.13), t = h - 0.16; k.box('wood', C.dark, w - 0.06, 0.05, d - 0.06); k.box('wood', C.walnut, w, t - 0.05, d, 0, 0.05); k.box('matter', C.orange, w + 0.004, 0.035, d + 0.004, 0, t * 0.5); k.box('matter', C.ivory, w, 0.03, d, 0, t); k.box('leaf', C.olive, w - 0.05, 0.01, d - 0.05, 0, t + 0.028);
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n, z = (f(i) - 0.5) * d * 0.3, hi = t + 0.1 + 0.16 * f(i + 30); for (let j = 0; j < 4; j++) { const a = j * PI / 2 + f(i + j * 9) * 1.2, X = Math.cos(a), Z = Math.sin(a), l = 0.1 + 0.05 * f(i + j), c = (i + j) % 3 ? C.leaf : C.leafB, A = [x, t + 0.02, z], T = [x + X * l, hi - 0.03 * j, z + Z * l * 0.9], s = [-Z * 0.045, 0, X * 0.045], m = [x + X * l * 0.55, t + (hi - t) * 0.7, z + Z * l * 0.5], P = m.map((q, e) => q + s[e]), Q = m.map((q, e) => q - s[e]); for (const [p, q] of [[P, Q], [Q, P]]) { k.tri('leaf', c, A, p, q); k.tri('leaf', c, T, q, p); } } }
      return k.done(); },
    // a row of record crates, sleeves showing on top
    cratesRoomba: (w = 1.4, h = 0.34, d = 0.34) => { const k = kit({ foot: 0.3 }), n = Math.max(1, Math.round(w / 0.36)), l = w / n, S = [C.orange, C.cream, C.mustard, C.burgundy, C.avocado, C.terracotta]; for (let i = 0; i < n; i++) { const x = -w / 2 + l * (i + 0.5), c = i & 1 ? C.mustard : C.burnt; k.box('matter', C.dark, l - 0.03, 0.06, d - 0.03, x, 0.01); for (const s of [-1, 1]) { for (const y of [0.03, 0.14]) k.box('matter', c, l - 0.01, 0.085, 0.015, x, y, s * (d / 2 - 0.008)); k.box('matter', c, 0.015, 0.215, d, x + s * (l / 2 - 0.013), 0.01); } for (let j = 0; j < 9; j++) k.box('matter', S[(i * 5 + j * 7) % 6], 0.018, h - 0.05 + 0.03 * ((j * 5 + i) % 3) / 2, d - 0.05, x - l / 2 + 0.045 + j * (l - 0.09) / 8, 0.02); } return k.done(); },
    // round cushion, buttoned; pedal bin, its lid ajar on a banana skin
    poufRoomba: (w = 0.5, h = 0.3, d = 0.5, c = C.mustard) => { const k = kit({ foot: 0.25 }), R = w / 2; k.lathe('cloth', c, [[0, 0], [R * 0.86, 0], [R, h * 0.3], [R, h * 0.65], [R * 0.85, h * 0.92], [R * 0.4, h], [0, h * 0.94]], 0, 0, 18); k.lathe('cloth', C.burnt, [[R * 1.0, h * 0.44], [R * 1.02, h * 0.48], [R * 1.0, h * 0.52]], 0, 0, 18); k.ball('matter', C.burnt, 0.022, 0, h * 0.95, 0, 7); return k.done(); },
    binRoomba: (w = 0.34, h = 0.62, d = 0.34, c = C.burnt) => { const k = kit({ foot: 0.3 }), R = w / 2, b = h * 0.8; k.lathe('matter', C.black, [[0, 0], [R * 0.95, 0], [R * 0.95, 0.03]], 0, 0, 16); k.lathe('matter', c, [[R * 0.93, 0.03], [R, 0.05], [R, b]], 0, 0, 16); k.lathe('chrome', C.white, [[R, b], [R * 1.02, b + 0.02], [R * 0.9, b + 0.03], [0, b + 0.03]], 0, 0, 16); k.at(0, b + 0.03, -R * 0.9, () => k.lathe('matter', c, [[0, 0.004], [R * 0.98, 0], [R * 0.9, 0.05], [R * 0.4, 0.09], [0, 0.1]], 0, R * 0.9, 16), { rx: -0.35 }); k.soft('chrome', C.white, 0.09, 0.015, 0.07, 0, 0.025, R + 0.01, { r: 0.02, c: 0.005, n: 1 }); return k.done(); },
    // ---------- walls ----------
    // framed print, w x h, back at z = 0, hung by its centre: v = one of six abstract drawings of rounds and waves
    printRoomba: (w = 1.2, h = 0.9, v = 0) => { const k = kit({ foot: 0.01 }), P = [[C.cream, C.orange, C.burgundy, C.mustard], [C.burgundy, C.orange, C.cream, C.mustard], [C.mustard, C.burgundy, C.cream, C.orange], [C.olive, C.mustard, C.orange, C.cream], [C.orange, C.cream, C.dark, C.mustard], [C.cream, C.green, C.orange, C.dark]][v % 6], m = Math.min(w, h);
      k.box('wood', C.walnut, w, h, 0.04, 0, -h / 2, 0.02); k.box('matter', P[0], w - 0.1, h - 0.1, 0.012, 0, -h / 2 + 0.05, 0.042);
      if (v % 3 === 0) [[0.36, P[1]], [0.26, P[2]], [0.15, P[3]]].forEach(([r, c], i) => k.dial('matter', c, m * r, -w * 0.08 + i * m * 0.05, m * 0.03 * i, 0.05, 0.004 + i * 0.006, 22));
      else if (v % 3 === 1) [-1, 0, 1].forEach(i => { k.dial('matter', P[1 + (i + 1) % 3], m * 0.2, i * w * 0.27, m * 0.14 * (i & 1 ? 1 : -1), 0.05, 0.006, 18); k.dial('matter', P[1 + (i + 2) % 3], m * 0.1, i * w * 0.27, m * 0.14 * (i & 1 ? 1 : -1), 0.05, 0.014, 16); });
      else [0, 1, 2].forEach(i => k.soft('matter', P[1 + i], w * (0.72 - i * 0.2), m * 0.16, 0.012, (i - 1) * w * 0.06, -m * 0.3 + i * m * 0.23, 0.054, { r: 0.006, c: 0.003, n: 1 }));
      return k.done(); },
    // sunburst clock, radius r, back at z = 0
    clockRoomba: (r = 0.6) => { const k = kit({ foot: 0.01 }); for (let i = 0; i < 16; i++) k.at(0, 0, 0.03, () => k.soft('wood', i & 1 ? C.walnut : C.brass, r * 0.1, r * (i & 1 ? 0.95 : 0.72), 0.03, 0, 0, 0, { r: 0.02, c: 0.008, n: 1 }), { rz: i * PI / 8 }); k.dial('chrome', C.brass, r * 0.46, 0, 0, 0.02, 0.05, 20); k.dial('matter', C.cream, r * 0.4, 0, 0, 0.05, 0.03, 20); k.box('matter', C.black, 0.03, r * 0.32, 0.01, 0, 0, 0.085); k.at(0, 0, 0.09, () => k.box('matter', C.black, 0.035, r * 0.22, 0.01), { rz: -1.9 }); return k.done(); },
    // drawn curtain, w wide, h high, folds along z = 0; c = its colour
    curtainRoomba: (w = 1.6, h = 5, c = C.orange) => { const k = kit({ foot: 1.2 }), n = Math.round(w / 0.13), x = i => -w / 2 + w * i / n, z = i => i & 1 ? 0.07 : -0.05; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = [x(i), 0, z(i)], b = [x(i + 1), 0, z(i + 1)], up = p => [p[0], h, p[2] * 0.6]; s > 0 ? k.quad('cloth', c, a, b, up(b), up(a)) : k.quad('cloth', c, b, a, up(a), up(b)); } k.tube('chrome', C.white, [[-w / 2 - 0.1, h + 0.02, 0], [w / 2 + 0.1, h + 0.02, 0]], 0.03); return k.done(); },
  });
})();
