// The modelling kit of "london" (Black Smoke), shared by its shapes-*.js and roller-london.js: LONDON_KIT.shape(height, K => ...) returns { zone: geometry }. It defines no shape itself.
// A file of its own, first in the alphabet: the tests load the shape files in that order.
(function () {
  const FOOT = -3, { cos, sin, PI, hypot, min, max, round, floor } = Math, COARSE = new Set('terminus foundry palace stock red sooty stucco stuccoGrey works worksDark dock poor poorDark brick brickRed brickDark stone stoneDark slate glassRoof iron ironDark ironRed ironGreen gasGreen hull hullRed wood woodDark plank coal lattice latticeRed'.split(' '));
  const FRONTS = new Set('stock red sooty stucco stuccoGrey works worksDark dock poor poorDark'.split(' ')), PLAIN = [1, 1, 1];
  const hash = (...k) => { let s = 0.5; for (const v of k) { s = sin((v + s) * 78.233 + 12.9898) * 43758.5453; s -= floor(s); } return s; };
  // kit(H): convex faces gathered by zone. Flat normals, texture in metres (u level, v up the slope) unless given, vertex colours darker at the foot and under what overhangs. H: height of the shape
  const kit = H => {
    const Z = {}, low = min(H * 0.5, 3); let M = [0, 0, 0, 1, 0], dim = 1, wash = null;
    const put = ([x, y, z]) => [M[0] + x * M[3] + z * M[4], M[1] + y, M[2] - x * M[4] + z * M[3]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const face = (zone, pts, from, UV) => { let P = pts.map(put), W = UV && UV.slice(), n = [0, 0, 0]; // from: a point inside the volume, which turns the face outwards
      P.forEach((a, i) => { const b = P[(i + 1) % P.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); });
      const l = hypot(...n); if (l < 1e-7) return; n = n.map(v => v / l);
      if (from) { const f = put(from), c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length - f[k]); if (dot(c, n) < 0) { P.reverse(); if (W) W.reverse(); n = n.map(v => -v); } }
      const h = hypot(n[0], n[2]), u = h < 0.05 ? [1, 0, 0] : [n[2] / h, 0, -n[0] / h], v = h < 0.05 ? [0, 0, 1] : [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]], t = COARSE.has(zone) ? 4 : 2, q = Z[zone] = Z[zone] || { p: [], n: [], u: [], c: [] }, tone = wash && FRONTS.has(zone) ? wash(zone) : PLAIN;
      for (let i = 1; i < P.length - 1; i++) { const K = [0, i, i + 1], e = P[i].map((x, k) => x - P[0][k]), f = P[i + 1].map((x, k) => x - P[0][k]); if (hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) < 1e-6) continue;
        for (const j of K) { const p = P[j], c = dim * (0.66 + 0.34 * max(0, min(1, p[1] / low)) + 0.08 * max(0, p[1] / H)) * (n[1] < -0.5 ? 0.6 : 1); q.p.push(...p); q.n.push(...n); if (W) q.u.push(...W[j]); else q.u.push(dot(p, u) / t, dot(p, v) / t); q.c.push(c * tone[0], c * tone[1], c * tone[2]); } } };
    const loft = (zone, A, B, caps = 3) => { const all = [...A, ...B], c = [0, 1, 2].map(k => all.reduce((s, p) => s + p[k], 0) / all.length); A.forEach((a, i) => { const j = (i + 1) % A.length; face(zone, [a, A[j], B[j], B[i]], c); }); if (caps & 1) face(zone, A, c); if (caps & 2) face(zone, B, c); };
    const K = { face, loft,
      at: (x, y, z, ry, fn) => { const o = M, [a, b, c] = put([x, y, z]), k = cos(ry), s = sin(ry); M = [a, b, c, o[3] * k - o[4] * s, o[4] * k + o[3] * s]; fn(); M = o; }, // inside a frame moved then turned: +Z goes to (sin ry, cos ry)
      dim: (k, fn) => { const o = dim; dim *= k; fn(); dim = o; },
      wash: fn => { wash = fn; }, // fn(zone) = [r, g, b] laid over the facades that follow, in the vertices: a street of many colours at no draw call
      box: (zone, x0, x1, y0, y1, z0, z1, drop = '') => { const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; // drop: faces left out, l r (x), b t (y), k f (z)
        for (const [n, ...p] of [['l', [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], ['r', [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], ['b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], ['t', [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], ['k', [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], ['f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]]) if (!drop.includes(n)) face(zone, p, c); },
      // a flat panel standing on the segment (x0, z0) - (x1, z1), seen from the side where x0 is on the left; its texture runs from (u0, v0) to (u1, v1)
      panel: (zone, x0, z0, x1, z1, y0, y1, u0, u1, v0, v1) => face(zone, [[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], 0, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]),
      beam: (zone, a, b, w, h = w, caps = 0) => { const d = b.map((v, k) => v - a[k]), l = hypot(...d), [x, y, z] = d.map(v => v / l), f = hypot(x, z), s = f < 0.01 ? [1, 0, 0] : [-z / f, 0, x / f], t = [y * s[2] - z * s[1], z * s[0] - x * s[2], x * s[1] - y * s[0]], R = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.map((v, k) => v + s[k] * i * w / 2 + t[k] * j * h / 2)); loft(zone, R(a), R(b), caps); },
      turn: (zone, P, n = 8, x = 0, y = 0, z = 0, ph = 0) => { const p = ([r, h], i) => [x + r * cos(ph + i / n * 2 * PI), y + h, z + r * sin(ph + i / n * 2 * PI)]; for (let k = 1; k < P.length; k++) for (let i = 0; i < n; i++) face(zone, [p(P[k], i), p(P[k], i + 1), p(P[k - 1], i + 1), p(P[k - 1], i)]); }, // profile [[radius, height], ...] from the foot up
      prism: (zone, axis, pts, a, b, caps = 3) => { const R = l => pts.map(([u, y]) => axis === 'x' ? [l, y, u] : [u, y, l]); loft(zone, R(a), R(b), caps); }, // convex outline in (depth, height) drawn along x, or in (x, height) along z
      roof: (zone, axis, u0, u1, a, b, ye, yr, o = 0.4, t = 0.25) => { const um = (u0 + u1) / 2, k = (yr - ye) / (um - u0) * o; for (const [e, s] of [[u0, -1], [u1, 1]]) K.prism(zone, axis, [[e + s * o, ye - k], [um, yr], [um, yr - t], [e + s * o, ye - k - t]], a, b); }, // two slopes with their eaves
      done: () => Object.fromEntries(Object.entries(Z).map(([zone, q]) => { const T = window.THREE || THREE, g = new T.BufferGeometry(); for (const [name, a, s] of [['position', q.p, 3], ['normal', q.n, 3], ['uv', q.u, 2], ['color', q.c, 3]]) g.setAttribute(name, new T.Float32BufferAttribute(a, s)); g.userData.shadows = 1; return [zone, g]; })) };
    return K;
  };
  const shape = (H, fn) => { const K = kit(H); fn(K); return K.done(); };
  window.LONDON_KIT = { kit, shape, hash, FOOT };
})();
