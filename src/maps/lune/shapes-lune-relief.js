// Shapes specific to "lune", family "relief": what is made of rock and dust, built in code (the boulders are sculpted: shapes-lune-atelier.js). Metres, origin at the foot, Y up. Zone nature: the colour is in the vertices.
// Lunar relief: dust lies wherever the slope lets it (pale), bare rock shows on the steps that are too steep for it (dark). Ledges, slumps and broken outlines; no smooth cone, no single slope. Nothing on the driving surface.
(function () {
  const { C, hash, lim, make } = LUNE.forge, PI = Math.PI;
  // a surface from a grid of points at(i, j) -> [x, y, z], i 0..ni, j 0..nj, seen from above; each facet takes dust or rock from its slope, a tone of its own, and darkens towards the foot (H = height)
  const surface = (ni, nj, at, { dust = C.dust, rock = C.rock, H = 10, seed = 0, steep = 0.76, vary = 0.16 } = {}) => { const P = [], S = [], K = [];
    const face = (a, b, d, q) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], l = Math.hypot(nx, ny, nz); if (l < 1e-6) return;
      const c = ny / l > steep ? dust : rock, k = 1.04 - vary * hash(q, seed); for (const p of ny < 0 ? [a, d, b] : [a, b, d]) { P.push(...p); S.push(k * (0.7 + 0.36 * lim(p[1] / H))); K.push((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); } };
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1), q = i * 331 + j * 2; if (hash(q, 3) < 0.5) { face(a, b, d, q); face(a, d, e, q + 1); } else { face(a, b, e, q); face(b, d, e, q + 1); } } // the diagonal is drawn by lot: no direction of the grid shows
    return { z: 'nature', p: new Float32Array(P), s: Float32Array.from(S), cv: K, c: 0 }; };
  // a height w x d on the ground and ht high, from its foot to its top by the steps STEP = [[share of the way in, share of the height], ...]; n sides; jag = how broken its outline is. Its foot goes down to -foot
  const mount = (w, ht, d, seed, STEP, n, { jag = 0.2, foot = 4, ...o } = {}) => { const R = [[0, -foot / ht], ...STEP], m = R.length - 1;
    return make(surface(m, n, (i, j) => { const k = j % n, a = k / n * PI * 2, [u, y] = R[i], lobe = 1 + jag * (0.7 * Math.sin(a * 3 + seed * 1.7) + 0.5 * Math.sin(a * 5 + seed * 2.9)) * (1 - u) + jag * (hash(k + i * 17, seed) - 0.5) * (i && i < m ? 1 : 0.5), r = (1 - u) * lobe;
      return [Math.cos(a) * r * w / 2, i ? y * ht * (1 + (i < m ? 0.16 : 0) * (hash(k + i * 31, seed + 5) - 0.5)) : -foot, Math.sin(a) * r * d / 2]; }, { H: ht, seed, ...o })); };
  Object.assign(SHAPES, {
    // rocky flank beside the ridge road: a fan of scree, two steep bands with a ledge between them, a broken top
    flancLune: (w = 30, ht = 18, d = 60, seed = 0) => mount(w, ht, d, seed, [[0.02, 0.02], [0.2, 0.2], [0.3, 0.5], [0.46, 0.56], [0.55, 0.84], [0.74, 0.9], [0.86, 1], [1, 0.94]], 15, { foot: 6 }),
    // rock terrace on a crater wall: a short steep front and a wide top covered with dust
    terrasseLune: (w = 30, ht = 7, d = 80, seed = 0) => mount(w, ht, d, seed, [[0.04, 0.1], [0.14, 0.62], [0.2, 0.86], [0.5, 0.94], [1, 1]], 14, { foot: 8, jag: 0.14 }),
    // spoil heap or bank of loose regolith: one slope at the angle of rest, a rounded top. pale = 1: fresh, from deep down
    tasLune: (w = 12, ht = 4, d = 12, seed = 0, pale = 0) => mount(w, ht, d, seed, [[0.02, 0.02], [0.4, 0.5], [0.72, 0.9], [1, 1]], 11, { foot: 2.5, jag: 0.13, steep: 0.5, dust: pale ? C.pale : 0x7e8492 }),
    // central peak of a large crater: several summits, spurs down to the floor
    pitonLune: (w = 200, ht = 110, d = 150, seed = 0) => make(surface(9, 26, (i, j) => { const a = (j % 26) / 26 * PI * 2, u = i / 9, spur = 0.62 + 0.38 * Math.sin(a * 5 + seed + u * 2.4) * Math.sin(a * 2 + seed * 2), r = (1 - u) * (0.8 + 0.34 * spur * (1 - u) + 0.1 * hash(j % 26 + i * 40, seed));
      return [Math.cos(a) * r * w / 2 + u * u * w * 0.06, i ? ht * u ** 1.25 * (0.74 + 0.34 * spur + 0.12 * hash(j % 26 + i * 53, seed)) * (i === 9 ? 0.96 : 1) : -8, Math.sin(a) * r * d / 2]; }, { H: ht, seed, steep: 0.7 })),
    // far ridge, L m long along X, crests up to H, D deep, falling to the ground at both ends: a line of massifs with shoulders, spurs and one large impact biting its crest. Drawn at any distance as sharp as near relief
    criteLune: (L = 3000, H = 220, D = 420, seed = 0) => { const n = Math.round(L / 62), m = 7;
      return make(surface(m, n, (i, j) => { const x = j / n, e = Math.min(1, x * 7, (1 - x) * 7), q = i / m * 2 - 1, crest = H * (0.44 + 0.3 * Math.sin(x * 11 + seed * 1.3) * Math.sin(x * 5 + seed) + 0.2 * Math.sin(x * 29 + seed * 2.1) + 0.2 * hash(j, seed)), bite = Math.abs(x - 0.3 - 0.1 * seed) < 0.035 ? 0.62 : 1;
        const t = 1 - Math.abs(q), y = i === 0 || i === m ? -12 : crest * e * bite * t ** 0.8 * (0.8 + 0.36 * hash(j * 3 + i, seed + 2)); return [-L / 2 + L * x + 46 * (hash(j + i * 7, seed + 4) - 0.5), y, q * D / 2 * (0.7 + 0.5 * hash(j + 5, seed)) + D * 0.12 * Math.sin(x * 17 + seed)]; }, { H, seed, dust: 0x565c6a, rock: 0x3c424f, steep: 0.8, vary: 0.24 })); },
  });
})();
