// The nature of "steam" (Indian Steam), as assemblies { zone: geometry }: trees, rocks, waterfall, hills and range sculpted in Blender (shapes-steam-nature-blender.js, by tools/blender/steam-nature.py); the tea is drawn here.
// Metres, origin at the foot, Y up, front towards +Z. k = variant; far = 1: the same silhouette with few faces.
(function () {
  const TILE = { rock: 4, stone: 4, stoneGrey: 4, hill: 4, earth: 4, grass: 4 }, SET = window.STEAM_NATURE_MODELS; // metres per tile, 2 for the other zones
  // k stretches the texture of what is seen from far, or its repeats show
  const model = (label, o, k = 1) => { const m = SET[label]; return SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, (TILE[z] || 2) * k])), ...o }); }, at = (name, k, n, far) => model(name + Math.abs(Math.floor(k)) % n + (far ? 'Far' : ''));
  // the range is too far for shadows: the side away from a low sun on the left is painted darker, and the contact shadow of the foot is dropped
  const L = [-0.68, 0.42, 0.6], sunlit = o => { for (const g of Object.values(o)) { const N = g.attributes.normal.array, C = g.attributes.color.array; for (let i = 0; i < N.length; i += 3) C[i] = C[i + 1] = C[i + 2] = 0.46 + 0.7 * Math.max(0, N[i] * L[0] + N[i + 1] * L[1] + N[i + 2] * L[2]); } return o; };
  // geometries by zone from quads seen from outside (a, b, c, d counter-clockwise), a shade per corner
  const make = f => { const Z = {}; f((z, a, b, c, d, [sa, sb, sc, sd]) => { const o = Z[z] || (Z[z] = { P: [], C: [] }); for (const [p, s] of [[a, sa], [b, sb], [c, sc], [a, sa], [c, sc], [d, sd]]) { o.P.push(...p); o.C.push(s, s, s); } });
    return Object.fromEntries(Object.entries(Z).map(([z, { P, C }]) => { const g = new THREE.BufferGeometry(), U = [], t = TILE[z] || 2; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const N = g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) { const [x, y, w] = [0, 1, 2].map(k => Math.abs(N[i + k])), [a, b] = y > x && y > w ? [0, 2] : x > w ? [2, 1] : [0, 1]; U.push(P[i + a] / t, P[i + b] / t); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return [z, g]; })); };
  // a clipped hedge of tea along X, n lengths from x0 to x1: every other section is pinched, so the bushes read one by one; its foot is dark: the picking alleys. mid(x) = z of its axis
  const hedge = (q, x0, x1, n, y, mid, w = 0.62, h = 0.8) => { const R = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n, k = n > 2 && i % 2 === 0 ? 0.7 : 1, z = mid(x); return [[x, y, z + w * 0.8 * k], [x, y + h * 0.72 * k, z + w * k], [x, y + h * (0.86 + 0.14 * k) * (k < 1 ? 0.93 : 1), z + w * 0.5 * k], [x, y + h * (0.86 + 0.14 * k) * (k < 1 ? 0.93 : 1), z - w * 0.5 * k], [x, y + h * 0.72 * k, z - w * k], [x, y, z - w * 0.8 * k]]; });
    const s = [0.42, 0.95, 1.14, 1.14, 0.95, 0.42], F = n > 2 ? [[0, 1], [1, 3], [3, 5]] : [[0, 2], [2, 3], [3, 5]]; for (let i = 0; i < n; i++) for (const [a, b] of F) q('tea', R[i][a], R[i + 1][a], R[i + 1][b], R[i][b], [s[a], s[a], s[b], s[b]]);
    for (const [r, d] of [[R[0], 1], [R[n], -1]]) { const c = [r[0], r[1], r[4], r[5]], e = [s[0], s[1], s[4], s[5]]; q('tea', ...(d > 0 ? c : [...c].reverse()), d > 0 ? e : [...e].reverse()); } };
  Object.assign(SHAPES, {
    theierSteam: () => make(q => { const R = [[0.42, 0, 0.45], [0.6, 0.5, 0.92], [0.46, 0.8, 1.15]], p = (r, i) => { const a = i / 6 * Math.PI * 2, k = r[0] * (i % 2 ? 1 : 0.92); return [Math.cos(a) * k, r[1] - (r[1] > 0.7 && i % 3 === 0 ? 0.06 : 0), Math.sin(a) * k]; }; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) q('tea', p(R[j], i + 1), p(R[j], i), p(R[j + 1], i), p(R[j + 1], i + 1), [R[j][2], R[j][2], R[j + 1][2], R[j + 1][2]]); for (const i of [0, 3]) q('tea', p(R[2], i + 3), p(R[2], i + 2), p(R[2], i + 1), p(R[2], i), [1.15, 1.15, 1.15, 1.15]); }), // one bush, clipped flat
    rangTheSteam: (L = 8, far = 0) => make(q => hedge(q, -L / 2, L / 2, far ? 2 : Math.min(8, Math.max(4, 2 * Math.round(L / 2))), 0, () => 0)), // a row of L m along X, 1.25 m wide: rows go 1.7 m apart
    terrasseTheSteam: (far = 0) => make(q => { const W = 11, D = 4.15, n = far ? 4 : 12, bow = x => 0.4 * Math.sin(x / W * Math.PI), X = i => -W + 2 * W * i / n, Y = k => k < 0 ? -1.2 : [0.6, 1.2, 1.8, 2.25][k]; // the rows follow the contour: a wave as long as the block, so that blocks meet
      for (let k = 0; k < 4; k++) { const z0 = 8.05 - k * D, z1 = k < 3 ? z0 - D : -8.5, y0 = k ? Y(k - 1) : -1.2, y = Y(k), edge = (x, d, h) => [x, h, z0 + bow(x) - d], back = x => [x, y, k < 3 ? z1 + bow(x) : z1];
        for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1), t = 0.92 + 0.12 * Math.sin(i * 2.6 + k * 1.9), u = [0.6 * t, 0.6 * t, t, t]; q('stone', edge(a, 0, y0), edge(b, 0, y0), edge(b, 0.12, y + 0.1), edge(a, 0.12, y + 0.1), u); q('stone', edge(a, 0.12, y + 0.1), edge(b, 0.12, y + 0.1), edge(b, 0.55, y + 0.06), edge(a, 0.55, y + 0.06), [1.15, 1.15, 1.15, 1.15]); if (far || i % 2 === 0) { const c = X(i + (far ? 1 : 2)); q('earth', edge(a, 0.5, y), edge(c, 0.5, y), back(c), back(a), [0.8, 0.8, 0.62, 0.62]); } }
        for (const d of [1.45, 3.1]) hedge(q, -W, W, far ? 2 : n, y, x => z0 + bow(x) - d, 0.62, 0.75);
        for (const s of [-1, 1]) { const x = s * W, c = [[x, -1.2, z0], [x, y, z0], [x, y, z1], [x, -1.2, z1]]; q('earth', ...(s > 0 ? c.reverse() : c), [0.7, 0.7, 0.7, 0.7]); } }
      q('earth', [W, -1.2, -8.5], [-W, -1.2, -8.5], [-W, 2.25, -8.5], [W, 2.25, -8.5], [0.6, 0.6, 0.8, 0.8]); }), // four steps, 22 x 17 m, 3 m to the top of the tea: blocks meet along X
    arbreOmbrageSteam: (k = 0, far = 0) => at('shade', k, 3, far), // light shade tree of the plantations, 7 to 10 m
    chataignierSteam: (k = 0, far = 0) => at('chestnut', k, 3, far), // dense tree of the humid forest, 12 to 16 m
    cryptomeriaSteam: (far = 0) => model(far ? 'cedarFar' : 'cedar'), // tall cedar, 20 m
    rhododendronSteam: (far = 0) => model(far ? 'rhododendronFar' : 'rhododendron'), // in flower, 5 m
    bambouSteam: (far = 0) => model(far ? 'bambooFar' : 'bamboo'), // clump, 9 m
    fougereArbreSteam: (far = 0) => model(far ? 'treefernFar' : 'treefern'), // tree fern, 4 m
    fougereSteam: () => model('fern'),
    buissonSteam: (k = 0) => at('bush', k, 2), // 0 bright, 1 dark with a few flowers
    herbeSteam: () => model('tuft'),
    bosquetSteam: (far = 0) => model(far ? 'groveFar' : 'grove'), // ready clump, 20 x 14 x 12 m
    rocherSteam: (k = 0, far = 0) => { const i = Math.abs(Math.floor(k)) % 3; return model('rock' + i + (far ? 'Far' : ''), { s: [[6, 3.6, 4.6], [4, 5, 3.6], [5.4, 2.6, 4]][i], foot: 1.5 }); }, // split boulders, 4 to 6 m
    falaiseSteam: (far = 0) => model(far ? 'cliffFar' : 'cliff'), // outcrop of the gorge, 45 x 24 x 18 m
    caillouxSteam: () => model('scree'),
    cascadeSteam: () => model('waterfall'), // horseshoe of rock with its three falls towards +Z, 24 x 20 x 25 m; pool at y = 0.35
    blocRiviereSteam: () => model('riverrocks'), // wet boulders and their ring of foam, origin at the waterline
    collineSteam: (k = 0) => model('hill' + k % 2, {}, 24), // forested hill, 260 x 180 x 90 m
    himalayaSteam: (k = 0) => sunlit(model('range' + k % 2, {}, 160)), // snowy range, 1100 m wide, 420 m high, seen from +Z only
  });
})();
