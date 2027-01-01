// Textures of what lives in "orbital" (Orbital Junk 2186): cloth, bark, blossom, fur. Nearly white, tinted by the vertices (shapes-orbital-living.js); the rest wears the matters of textures-orbital-places.js. 16 px per metre or finer on what is small; `rand` only.
(() => {
  const wrap = (R, g, c, x, y, w, h, W, H) => { for (const a of x + w > W ? [x, x - W] : [x]) for (const b of y + h > H ? [y, y - H] : [y]) R(g, c, a, b, w, h); };
  Object.assign(TEXTURES, {
    // work clothes, skin, leather: folds, a seam, wear; 1 m per tile
    clothLivingOrbital: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#f2f2f2', 0, 0, 32, 32); veil(g, 0.13, () => { for (let i = 0; i < 16; i++) { let x = rand() * 32 | 0, y = rand() * 32 | 0; for (let k = 0; k < 5; k++) { wrap(R, g, '#000', x & 31, y & 31, 2, 1, 32, 32); wrap(R, g, '#fff', x & 31, (y + 1) & 31, 2, 1, 32, 32); x += 1; y += i % 2 ? 1 : 0; } } }); veil(g, 0.1, () => { for (let i = 0; i < 40; i++) R(g, i % 3 ? '#000' : '#fff', rand() * 31 | 0, rand() * 31 | 0, 1 + (rand() * 2 | 0), 1); }); }, 1],
    // old bark, in rings like that of the cherry tree, split upwards; 2 m per tile
    barkLivingOrbital: () => [32, 64, (g, { R, rand, veil }) => { R(g, '#d2c8bc', 0, 0, 32, 64); veil(g, 0.42, () => { for (let i = 0; i < 46; i++) wrap(R, g, i % 4 ? '#1c120c' : '#fff4e4', rand() * 32 | 0, rand() * 64 | 0, 3 + rand() * 8 | 0, 1, 32, 64); }); veil(g, 0.5, () => { for (let i = 0; i < 22; i++) wrap(R, g, '#1a100a', rand() * 32 | 0, rand() * 64 | 0, 1, 4 + rand() * 12 | 0, 32, 64); }); }, 2],
    // cherry blossom: petals over the pink shade between the bunches; 2 m per tile
    blossomLivingOrbital: () => [32, 32, (g, { R, rand }) => { R(g, '#d0a8b2', 0, 0, 32, 32); for (let i = 0; i < 96; i++) { const x = rand() * 32 | 0, y = rand() * 32 | 0, w = 2 + (rand() * 2 | 0); wrap(R, g, i % 3 ? '#ecd2d8' : '#dcb8c2', x, y, w + 1, w + 1, 32, 32); wrap(R, g, i % 4 ? '#ffffff' : '#f4e0e2', x, y, w, w, 32, 32); } for (let i = 0; i < 9; i++) R(g, '#8c5060', rand() * 31 | 0, rand() * 31 | 0, 1, 1); }, 2],
    // a tabby coat; 0.25 m per tile
    furLivingOrbital: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#f4f0ea', 0, 0, 32, 32); veil(g, 0.42, () => { for (let y = 1; y < 32; y += 6) for (let x = 0; x < 32; x++) R(g, '#5c2c10', x, (y + (x * 7 % 5 > 2 ? 1 : 0)) & 31, 1, 2); }); veil(g, 0.2, () => { for (let i = 0; i < 90; i++) R(g, i % 2 ? '#3c1c08' : '#fff', rand() * 31 | 0, rand() * 32 | 0, 2, 1); }); }, 0.25]
  });
})();
