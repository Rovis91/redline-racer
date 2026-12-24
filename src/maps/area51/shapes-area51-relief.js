// Shapes specific to "area51", family "rock and relief": completes the shapes.js catalogue. Metres, origin at the foot, Y up. Simple shapes only (three geometries), faceted (flat shading), with UVs in tiles of 8 m and their colours in the vertices.
// See docs/proposals/area51/AMBIANCE-V2.html, zone 4: red-ochre rock in strata, mesas with a hard cap, the range in silhouette. Not green hills, not a smooth dune. The split rocks are sculpted (shapes-area51-sculpt.js).
(function () {
  const noise = (i, s = 0) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); }; // fixed pseudo-random per index: no call to the shared rnd
  // a faceted geometry from quads [a, b, c, d] (corners in order, each [x, y, z, u, v]), a quad may carry its colour as 5th item [r, g, b]; flat normals
  const quads = Q => { const P = [], UV = [], C = []; for (const [a, b, c, d, k = [1, 1, 1]] of Q) for (const p of [a, b, c, a, c, d]) { P.push(p[0], p[1], p[2]); UV.push(p[3], p[4]); C.push(...k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  const hex = (c, f = 1) => [(c >> 16 & 255) / 255 * f, (c >> 8 & 255) / 255 * f, (c & 255) / 255 * f];
  // the beds of the basin from the foot of a cliff to its cap; the same order on every mesa: the same rock was cut
  const BEDS = [0xc27a54, 0xa8543a, 0xb4603e, 0xdca67a, 0xa04a32, 0xc06a46, 0x8c4230, 0xd09468, 0x9a4a34, 0x7a3a2c];
  Object.assign(SHAPES, {
    // a solid of revolution with n flat sides: rings = [[y, radius x, radius z], …] from bottom to top; cap = closes the top; jit = share of radius moved per vertex (rock) ; seed = which rock.
    // Also the base of the dish (shapes-area51-dish.js). Faces are seen from outside; give the material DoubleSide to see the inside of an open shell
    ringsArea51: (n, rings, cap = false, jit = 0, seed = 0) => { const pt = (r, k) => { const [y, rx, rz] = rings[r], a = (k % n) / n * 6.2832, j = 1 + jit * (noise(k % n, seed + r) - 0.5) * 2;
        return [Math.cos(a) * rx * j, y, Math.sin(a) * rz * j, k / n * Math.round(Math.max(rings[0][1], rings[0][2]) * 6.2832 / 8), y / 8]; }, Q = [];
      for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < n; k++) Q.push([pt(r, k), pt(r + 1, k), pt(r + 1, k + 1), pt(r, k + 1)]);
      if (cap) { const r = rings.length - 1, y = rings[r][0]; for (let k = 0; k < n; k++) { const a = pt(r, k), b = pt(r, k + 1); Q.push([[0, y, 0, 0, 0], [b[0], y, b[2], b[0] / 8, b[2] / 8], [a[0], y, a[2], a[0] / 8, a[2] / 8], [0, y, 0, 0, 0]]); } }
      return quads(Q); },
    // mesa or butte, w x h x d: a gullied skirt of scree, two cliffs cut in buttresses and chimneys, a ledge between them, a hard dark cap with fallen notches; each bed keeps its colour all round
    mesaArea51: (w, ht, d, seed = 0) => { const n = Math.max(18, Math.min(34, Math.round((w + d) / 6))), L = [[-0.12, 1.75], [0.1, 1.36], [0.3, 1.08], [0.32, 1], [0.44, 0.985], [0.56, 0.97], [0.58, 0.88], [0.68, 0.87], [0.8, 0.855], [0.9, 0.845], [0.91, 0.885], [1, 0.87]], Q = [];
      const out = k => { const a = (k % n) / n * 6.2832; return 1 + 0.13 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 5 + seed * 2.3) + 0.06 * (noise(k % n, seed) - 0.5); };
      const pt = (r, k) => { const [f, s] = L[r], j = k % n, a = j / n * 6.2832, cut = r > 1 ? (j % 2 ? -0.075 : 0.03) * (0.5 + noise(j, seed + 5)) * (r > 10 ? 0.6 : 1) : 0.08 * (noise(j, seed + r) - 0.5), R = (s * out(k) + cut) / 2, y = ht * (f + (r === 11 ? (noise(j, seed + 9) > 0.8 ? -0.05 : 0.02 * noise(j, seed)) : r < 3 ? 0.05 * (noise(j, seed + 3) - 0.5) : 0));
        return [Math.cos(a) * w * R, y, Math.sin(a) * d * R, k / n * Math.round((w + d) * 1.57 / 8), y / 8]; };
      for (let r = 0; r < L.length - 1; r++) for (let k = 0; k < n; k++) Q.push([pt(r, k), pt(r + 1, k), pt(r + 1, k + 1), pt(r, k + 1), hex(r < 2 ? 0xc88a62 : BEDS[r - 1], 0.9 + 0.2 * noise(k % n, seed + r + 20))]);
      const r = L.length - 1; for (let k = 0; k < n; k++) { const a = pt(r, k), b = pt(r, k + 1), c = [0, ht * 1.02, 0, 0, 0]; Q.push([c, [b[0], b[1], b[2], b[0] / 8, b[2] / 8], [a[0], a[1], a[2], a[0] / 8, a[2] / 8], c, hex(0xb87a58)]); }
      return quads(Q); },
    // rocky ridge that breaks through the ground beside the road, len long along Z, ht high, w across: tilted beds, a jagged crest, a cliff on the road side (-X) and a slope of scree behind
    areteArea51: (len = 60, ht = 9, w = 16, seed = 0) => { const n = Math.max(6, Math.round(len / 5)), X = [[-0.62, -0.3], [-0.44, 0.12], [-0.4, 0.42], [-0.3, 0.5], [-0.24, 0.86], [-0.06, 1], [0.24, 0.55], [0.75, -0.3]], K = [0xc88a62, 0xa8543a, 0xdca67a, 0xa04a32, 0x8c4230, 0xb87a58, 0xc88a62], Q = [];
      const env = k => Math.sin(Math.PI * Math.max(0, Math.min(1, k / n))) ** 0.45 * (0.62 + 0.38 * noise(k, seed)) , pt = (k, r) => { const [x, y] = X[r], z = -len / 2 + len * k / n + (r % 2 ? 1.2 : -0.8) * noise(k, seed + r), e = env(k), px = w * (x * (0.6 + 0.4 * e) + 0.1 * (noise(k, seed + r + 7) - 0.5) + (k % 2 ? 0.05 : -0.05)), py = ht * (y < 0 ? y : y * e); return [px, py, z, z / 8, (py + (r > 5 ? px : 0)) / 8]; };
      for (let k = 0; k < n; k++) for (let r = 0; r < X.length - 1; r++) Q.push([pt(k, r), pt(k + 1, r), pt(k + 1, r + 1), pt(k, r + 1), hex(K[r], 0.9 + 0.2 * noise(k * 7 + r, seed))]);
      return quads(Q); },
    // crater of 26 m: a raised, broken rim over the ground (origin at the level of the ground around); its bowl is dug in the terrain
    cratereArea51: (R = 26, seed = 0) => { const n = 30, L = [[R * 1.75, -1.2], [R * 1.28, 1.2], [R * 1.02, 3.4], [R * 0.9, 2.6], [R * 0.66, -2.4], [R * 0.36, -5.2], [0.01, -6]], K = [0xc88a62, 0xb06a4a, 0x8c4c3a, 0x6a3c36, 0x4a3438, 0x3a3a40], Q = [];
      const pt = (r, k) => { const [q, y] = L[r], j = k % n, a = j / n * 6.2832, e = 1 + 0.16 * (noise(j, seed + (r > 3 ? 4 : r)) - 0.5); return [Math.cos(a) * q * e, y * (r > 0 && r < 4 ? 0.6 + 0.8 * noise(j, seed + 11) : 1), Math.sin(a) * q * e, k / n * 20, q / 8]; };
      for (let r = 0; r < L.length - 1; r++) for (let k = 0; k < n; k++) Q.push([pt(r, k), pt(r + 1, k), pt(r + 1, k + 1), pt(r, k + 1), hex(K[r], 0.9 + 0.2 * noise(k, seed + r))]); return quads(Q); },
    // far range, L m long along X, crests up to H, D deep: peaks and flat-topped blocks, buttresses down both flanks, falling to the ground at both ends. A silhouette for the horizon; its foot a little lighter (dust in the air)
    criteArea51: (L, H, D, seed = 0) => { const n = Math.max(16, Math.round(L / 26)), S = i => { const q = i | 0, f = i - q, e = f * f * (3 - 2 * f); return noise(q, seed) * (1 - e) + noise(q + 1, seed) * e; }, R = [[-1, 0], [-0.62, 0.2], [-0.3, 0.56], [0, 1], [0.3, 0.56], [0.62, 0.2], [1, 0]], Q = [];
      const crest = k => { const u = k / n, big = S(u * L / 210), t = big > 0.62 ? 0.78 + 0.05 * noise(k, seed + 2) : 0.36 + 0.6 * big; return H * Math.min(1, 6 * Math.min(u, 1 - u)) * (t + 0.13 * (noise(k, seed + 4) - 0.5)); };
      const pt = (k, r) => { const [z, y] = R[r], b = (k % 2 ? 0.16 : -0.1) * (r === 3 ? 0.3 : 1) * noise(k, seed + 6), h = crest(k), py = y ? h * Math.max(0.03, y + (r === 3 ? 0 : (k % 2 ? 0.1 : -0.08))) : -6; return [-L / 2 + L * k / n + (noise(k, seed + r) - 0.5) * 14, py, D / 2 * (z * (1 + b)), k * L / n / 16, py / 16 + Math.abs(z) * D / 64]; };
      for (let k = 0; k < n; k++) for (let r = 0; r < R.length - 1; r++) { const f = (r === 0 || r === 5 ? 1.06 : r === 1 || r === 4 ? 0.94 : 0.86) * (0.93 + 0.14 * noise(k * 3 + r, seed)); Q.push([pt(k, r), pt(k, r + 1), pt(k + 1, r + 1), pt(k + 1, r), [f, f * 0.97, f]]); }
      const g = quads(Q), N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const v = new THREE.Vector3(N.getX(i) * 0.5, N.getY(i) + 0.9, N.getZ(i) * 0.5).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; }, // normals drawn upright: seen from 2 km, the facets of a range must not glitter
  });
})();
