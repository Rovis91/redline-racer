// Textures of "whiteout" (Whiteout, Alpine Freestyle): the groomed piste, the powder, the safety net. Nearly white: the colours of each zone are in the vertices.
Object.assign(TEXTURES, {
  // 8 m of groomed snow: short flecks and scratches, and uneven joints that run across; never a line along the slope, it would strobe at speed
  pisteWhiteout: () => [128, 128, (g, { R, rand, veil }) => { R(g, '#f2f5fa', 0, 0, 128, 128); veil(g, 0.5, () => { for (let i = 0; i < 260; i++) R(g, i % 3 ? '#d4dce8' : '#ffffff', rand() * 120 | 0, rand() * 127 | 0, 3 + rand() * 9 | 0, 1); for (let i = 0; i < 40; i++) R(g, '#b4c0d4', rand() * 122 | 0, rand() * 126 | 0, 2 + rand() * 5 | 0, 2); });
    veil(g, 0.35, () => { for (const y of [18, 51, 97]) for (let x = 0; x < 128; x += 8) if (rand() < 0.7) R(g, '#9fb0c8', x, y + (rand() * 3 | 0), 8, 1); }); }, 8],
  // 12 m of powder: soft hollows
  powderWhiteout: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#f8fafd', 0, 0, 64, 64); veil(g, 0.35, () => { for (let i = 0; i < 70; i++) { const x = rand() * 56 | 0, y = rand() * 60 | 0, w = 3 + rand() * 6 | 0; R(g, '#d8e2f0', x, y + 1, w, 2); R(g, '#ffffff', x, y, w, 1); } }); }, 12],
  // the strip on the lip of the half-pipe: an arrow that points up every 6 m, on lime
  liftWhiteout: () => [64, 32, (g, { R }) => { R(g, '#b9e83f', 0, 0, 64, 32); for (let x = 0; x < 32; x++) { const y = Math.abs(x - 15.5) * 0.75 | 0; R(g, '#18212b', 16 + x, 5 + y, 1, 10); } R(g, '#f4f1ea', 0, 0, 3, 32); }, 6],
  netWhiteout: () => [32, 32, (g, { R }) => { g.clearRect(0, 0, 32, 32); for (let i = 0; i < 32; i++) for (const k of [0, 8, 16, 24]) { R(g, '#d8281c', (i + k) % 32, i, 2, 1); R(g, '#d8281c', (k - i + 64) % 32, i, 2, 1); } R(g, '#f4f1ea', 0, 0, 32, 2); R(g, '#a81c14', 0, 30, 32, 2); }, 2],
  // four long clouds, one over the other: rounded heaps with a flat blue underside, cut out
  cloudWhiteout: () => [256, 256, (g, { R, rand }) => { g.clearRect(0, 0, 256, 256); for (let k = 0; k < 4; k++) { const y0 = k * 64 + 50, H = Array.from({ length: 128 }, () => 0); for (let i = 0; i < 26; i++) { const x = 14 + rand() * 100, r = 5 + rand() * 13 * Math.sin(Math.PI * x / 128), q = rand() * 14 * Math.sin(Math.PI * x / 128); for (let u = -r | 0; u <= r; u++) { const n = Math.round(x + u); if (n > 4 && n < 124) H[n] = Math.max(H[n], q + Math.sqrt(r * r - u * u)); } }
    H.forEach((t, x) => { if (t < 2) return; t = Math.min(42, t); R(g, '#fff4e2', x * 2, y0 - t, 2, t); R(g, '#e4dfe4', x * 2, y0 - t * 0.55, 2, t * 0.55); R(g, '#b9c6dc', x * 2, y0 - t * 0.22, 2, t * 0.22 + 2); }); } }]
});
