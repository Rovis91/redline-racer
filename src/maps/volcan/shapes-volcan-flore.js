// Shapes specific to "volcan", family "ground plants and loads": completes the shapes.js catalogue. Metres, origin on the ground at the centre, Y up. Made of the parts of VOLCAN.forge (shapes-volcan-atelier.js). Scrub and moss cushions are sculpted (same file).
// See scenery-volcan-flore.js and scenery-volcan-approche.js. Subarctic island: nothing taller than a person.
(function () {
  const { hash, tone, bx, cy, rev, moved, make, model, SKIN, TAU } = VOLCAN.forge, { both, range } = VOLCAN.bati;
  const mix = (a, b, t) => [16, 8, 0].reduce((v, s) => v | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s, 0);
  // n bent blades out of one foot: three-sided spikes of two lengths, dark at the foot and bleached at the tip
  const blades = (z, n, r, ht, seed) => { const c = SKIN[z][1], A = [], T = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + hash(i, seed) * 0.9, l = ht * (0.65 + 0.5 * hash(i, seed + 2)), lean = r * (0.35 + 0.75 * hash(i, seed + 4)), w = r * 0.13, d = r * 0.22 * hash(i, seed + 6), cx = Math.cos(a), cz = Math.sin(a);
      const ring = (k, y, e) => range(3, j => { const t = a + j * TAU / 3; return [cx * k + Math.cos(t) * e, y, cz * k + Math.sin(t) * e]; }), p = ring(d, -0.12, w), q = ring(d + lean * 0.4, l * 0.62, w * 0.72), top = [cx * (d + lean), l * (0.95 - 0.25 * hash(i, seed + 8)), cz * (d + lean)];
      for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; A.push(...p[j], ...q[j], ...p[k], ...p[k], ...q[j], ...q[k]); T.push(...q[j], ...top, ...q[k]); } }
    return [tone(['mSoft', c], new Float32Array(A), ht * 0.8), tone(['mSoft', mix(c, 0xd8cc94, 0.35)], new Float32Array(T), ht)]; };
  Object.assign(SHAPES, {
    // tussock of grass, r in radius, z = its tint (tussock: straw, tuft: green, heath); seed 3 out of 4: plain; the fourth carries the white heads of cotton grass
    touffeVolcan: (r = 0.5, seed = 0, z = 'tussock') => make([blades(z, 8, r, r * 1.7, seed), blades(z === 'tussock' ? 'tuft' : 'tussock', 2, r * 1.1, r * 1.3, seed + 20), seed % 4 === 3 ? range(3, i => { const a = i * 2.1 + seed, x = Math.cos(a) * r * 0.5, w = Math.sin(a) * r * 0.5, h = r * (2 + 0.5 * hash(i, seed)); return [cy('tuft', [x * 0.4, 0, w * 0.4], [x, h, w], 0.012, 0.01, 3), rev('trim', [[-0.07, 0], [0.02, 0.09], [0.12, 0]], 5, { at: [x, h, w], H: 0.05 })]; }) : null]),
    // crates under a net, n stacks: wooden crates with their battens, orange cases, a net lashed over them, a steel case and a rolled tarpaulin beside
    bacheVolcan: (n = 3, seed = 0) => make([range(n, i => [bx('wood', 1.1, 0.9, 1.1, i * 1.2, 0.45, hash(i, seed) * 0.2), [0.12, 0.78].map(y => bx('greywood', 1.14, 0.1, 1.14, i * 1.2, y, hash(i, seed) * 0.2)), i % 2 ? bx('wood', 1, 0.8, 1, i * 1.2 + 0.1, 1.32, 0.1, [0, 0.12, 0]) : bx('pOrange', 1.05, 0.5, 0.95, i * 1.2, 1.17, 0.1, [0, -0.08, 0])]), moved(model('cushion', { s: [n * 0.66 + 0.3, 0.75, 1.02], foot: 0.7, tint: { moss: 'net' } }), (n - 1) * 0.6, 1.35, 0.1), both(s => [cy('sail', [-0.3, 1.5, s * 0.8], [-0.5, 0, s * 1.1], 0.03, 0.03, 3), cy('sail', [n * 1.2 - 0.9, 1.5, s * 0.8], [n * 1.2 - 0.6, 0, s * 1.1], 0.03, 0.03, 3)]), bx('steel', 0.9, 0.5, 0.55, n * 1.2 + 0.4, 0.25, 0.3), cy('pBlue', [n * 1.2 - 0.2, 0.2, -1], [n * 1.2 + 1.4, 0.2, -0.8], 0.2, 0.2, 7, 2)]),
  });
})();
