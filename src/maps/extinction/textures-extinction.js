// Textures of the land and the sky of "extinction" (Extinction '66) that the models do not need: the wooded heights of the horizon and the clouds. The grounds, the track and the banks are in textures-extinction-places.js.
Object.assign(TEXTURES, {
  // wooded hills far away: crowns in three tones, 120 m per tile
  farWoodsExtinction: () => [64, 64, (g, { R, rand }) => { R(g, '#6c8060', 0, 0, 64, 64); for (let i = 0; i < 460; i++) { const x = rand() * 62 | 0, y = rand() * 62 | 0; R(g, '#4a6048', x, y + 1, 3, 2); R(g, i % 3 ? '#7a9068' : '#90a274', x, y, 2, 1); } for (let i = 0; i < 16; i++) { const x = rand() * 56 | 0, y = rand() * 60 | 0; R(g, '#b4a888', x, y, 3 + rand() * 6 | 0, 1); } }, 120],
  // a belt of heaped clouds all round the horizon, flat below, cut out; lit from the right
  cloudsExtinction: () => [1024, 128, (g, { R, rand }) => { const puff = (x, y, r, c) => { for (let k = -r; k <= 0; k++) { const l = Math.sqrt(r * r - k * k) | 0; for (const q of [x, x - 1024, x + 1024]) R(g, c, q - l, y + k, 2 * l, 1); } };
    for (let i = 0; i < 17; i++) { const x = (i + 0.2 + 0.6 * rand()) * 1024 / 17, big = i % 3 / 2 * (0.6 + 0.4 * rand()), y = 106 - big * 50 * (0.7 + 0.3 * rand()) | 0, n = 5 + big * 6 | 0, s = 5 + big * 14; const P = Array.from({ length: n }, (_, k) => { const u = (k + 0.5) / n * 2 - 1; return [x + u * s * 3.4 | 0, y, s * (1 - u * u * 0.75) * (0.7 + 0.5 * rand()) | 0]; });
      for (const [a, b, r] of P) puff(a, b, r, '#b9c4c4'); for (const [a, b, r] of P) puff(a + 1, b - 2, r - 2, '#dde0d6'); for (const [a, b, r] of P) if (r > 6) puff(a + 3, b - (r * 0.34 | 0) - 2, r * 0.62 | 0, '#f6f2e4'); } }, 24]
});
