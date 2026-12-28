// Textures specific to "rome" (Panem et Circenses): completes the textures.js catalogue (same conventions: 8 px per metre, a base tone, grain, joints, wear; `rand` only).
// Three values carry the picture: warm travertine, white marble, brick red. The metres per tile are repeated in TILE (shapes-romecity-sculpt.js), which lays them on the models.
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.16, S = 32) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * S | 0, rand() * S | 0, 1 + (rand() * 2 | 0), 1); });
  const patches = (g, { R, rand, veil }, n, a, S = 32) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i & 1 ? '#7a4a28' : '#fff', rand() * (S - 6) | 0, rand() * (S - 4) | 0, 3 + rand() * 8 | 0, 2 + rand() * 6 | 0); });
  Object.assign(TEXTURES, {
    // travertine: courses of long blocks half a metre and more high, thin joints, the horizontal pits of the stone, rust runs under a few joints
    travertineRome: (c = '#d2c09a') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      for (let y = 0, k = 0; y < 64; k++) { const ht = k % 3 === 1 ? 6 : 5; for (let x = -(rand() * 9 | 0); x < 64;) { const w = 11 + (rand() * 9 | 0); veil(g, 0.11, () => R(g, rand() < 0.5 ? '#6a4a24' : '#fff', x, y, w, ht)); veil(g, 0.32, () => R(g, '#4a3418', x, y, 1, ht)); x += w; } veil(g, 0.34, () => R(g, '#4a3418', 0, y, 64, 1)); veil(g, 0.3, () => R(g, '#fff4dc', 0, y + 1, 64, 1)); y += ht; }
      veil(g, 0.26, () => { for (let i = 0; i < 70; i++) R(g, '#5a3c1c', rand() * 60 | 0, rand() * 64 | 0, 1 + (rand() * 4 | 0), 1); }); veil(g, 0.12, () => { for (let i = 0; i < 9; i++) R(g, '#8a4a1c', rand() * 63 | 0, rand() * 48 | 0, 1 + (rand() * 2 | 0), 6 + rand() * 10 | 0); }); }, 8],
    // marble: ivory slabs of 2 x 1 m, hairline joints, slanting grey and honey veins
    marbleRome: (c = '#e6dcc8') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) for (let x = (y & 8); x < 64 + 8; x += 16) { veil(g, 0.08, () => R(g, rand() < 0.5 ? '#8a7a68' : '#fff', x % 64, y, 16, 8)); veil(g, 0.24, () => { R(g, '#6a5844', x % 64, y, 1, 8); R(g, '#6a5844', 0, y, 64, 1); }); }
      veil(g, 0.2, () => { for (let i = 0; i < 9; i++) { let x = rand() * 64 | 0, y = rand() * 60 | 0; for (let k = 0; k < 8; k++) { R(g, i & 1 ? '#8a8078' : '#b8905c', (x + 64) % 64, y % 64, 2, 1); x += 1 + (rand() * 2 | 0); y += rand() < 0.7 ? 1 : 0; } } }); grain(g, o, 80, 0.06, 64); }, 8],
    // carved frieze: a row of figures in relief, pale on a red ground, between two bands; 1 figure per half metre
    friezeRome: () => [64, 16, (g, { R, rand, veil }) => { R(g, '#9a4634', 0, 0, 64, 16); R(g, '#e8dcc2', 0, 0, 64, 2); R(g, '#e8dcc2', 0, 14, 64, 2); R(g, '#c9a24a', 0, 2, 64, 1);
      for (let x = 1; x < 64; x += 5 + (rand() * 2 | 0)) { const y = 4 + (rand() * 2 | 0); veil(g, 0.4, () => R(g, '#3a1a12', x + 3, y + 1, 1, 13 - y)); R(g, '#ecdfc4', x + 1, y, 2, 2); R(g, '#dccba8', x, y + 2, 3, 9 - y + 3); R(g, '#ecdfc4', x + (rand() < 0.5 ? -1 : 3), y + 3, 2, 1); R(g, '#b89a70', x + 1, 10, 1, 4); } }, 8],
    // lime plaster, c = its colour (ochre, pink, cream): trowel patches, flakes that show the brick, rain streaks; 4 m per tile
    enduitRome: (c = '#d9a468') => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 32, 32); patches(g, o, 16, 0.09); grain(g, o, 60, 0.08);
      for (let i = 0; i < 2; i++) { const x = rand() * 26 | 0, y = rand() * 26 | 0; R(g, '#a8603e', x, y, 4, 2); R(g, '#a8603e', x + 1, y + 2, 2, 1); R(g, '#d8c0a0', x, y + 1, 1, 1); } veil(g, 0.1, () => { for (let i = 0; i < 6; i++) R(g, '#5a3a20', rand() * 32 | 0, rand() * 16 | 0, 1, 7 + rand() * 9 | 0); }); }, 4],
    // painted foot of the walls: Pompeian red panels between dark bands, chipped; 2 m per panel
    soubassementRome: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#9c3a2a', 0, 0, 32, 32); for (const x of [0, 16]) { R(g, '#5c2018', x, 0, 2, 32); R(g, '#d8a850', x + 2, 0, 1, 32); } patches(g, o, 10, 0.12); grain(g, o, 60, 0.16); for (let i = 0; i < 5; i++) R(g, '#cfa27a', rand() * 30 | 0, rand() * 31 | 0, 2, 1); }, 4],
    // Roman brick: long thin bricks with thick pale mortar, uneven tones, a band of big tiles; 4 m per tile
    briqueRome: (c = '#b0664a') => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#c8a07c', 0, 0, 32, 32);
      for (let y = 0; y < 32; y += 2) for (let x = -(rand() * 4 | 0); x < 32;) { const w = 3 + (rand() * 3 | 0); R(g, c, x, y, w - 1, 1); veil(g, 0.2, () => R(g, rand() < 0.55 ? '#3a1408' : '#ffd8a8', x, y, w - 1, 1)); x += w; } veil(g, 0.45, () => R(g, '#8a3a24', 0, 14, 32, 2)); patches(g, o, 8, 0.1); grain(g, o, 40, 0.12); }, 4],
    // roof: flat tiles and the round ones that cover their joints, laid down the slope (v), a shadow line at each row; 2 m per tile
    tuileRome: () => [16, 16, (g, { R, rand, veil }) => { R(g, '#a8543a', 0, 0, 16, 16); for (let x = 0; x < 16; x += 4) { R(g, '#c8704a', x, 0, 2, 16); R(g, '#e09468', x, 0, 1, 16); R(g, '#74301f', x + 2, 0, 1, 16); for (let y = 0; y < 16; y += 4) veil(g, 0.2, () => R(g, rand() < 0.5 ? '#2a0c04' : '#ffd0a0', x, y, 4, 4)); } veil(g, 0.5, () => { for (let y = 0; y < 16; y += 4) R(g, '#5a2214', 0, y, 16, 1); }); }, 2],
    // fluted shaft, c = its stone: flutes 25 cm apart, lit on one edge; 2 m per tile
    canneluresRome: (c = '#e2d6be') => [16, 16, (g, o) => { const { R, veil } = o; R(g, c, 0, 0, 16, 16); for (let x = 0; x < 16; x += 2) { veil(g, 0.26, () => R(g, '#5a4630', x, 0, 1, 16)); } veil(g, 0.2, () => R(g, '#5a4630', 0, 7, 16, 1)); grain(g, o, 12, 0.1, 16); }, 2],
    // polished stone, bronze, clay, skin, cloth, hide: one speckled matter, c = its tint, a = strength of its grain; 2 m per tile
    matiereRome: (c = '#d9a83a', a = 0.16) => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 16, 16); veil(g, a * 0.7, () => { for (let i = 0; i < 9; i++) R(g, i & 1 ? '#000' : '#fff', rand() * 13 | 0, rand() * 13 | 0, 2 + rand() * 4 | 0, 1 + rand() * 3 | 0); }); grain(g, o, 26, a, 16); }, 2],
    // weathered timber, c = its tint: planks of uneven width and tone, dark joints, nails; 2 m per tile
    boisRome: (c = '#8a5e3a') => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 16, 16); for (let x = 0; x < 16;) { const w = 3 + (rand() * 2 | 0); veil(g, 0.16, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, 0, w, 16)); veil(g, 0.4, () => R(g, '#1a0c04', x, 0, 1, 16)); R(g, '#3a2412', x + 1, 3, 1, 1); x += w; } grain(g, o, 14, 0.2, 16); }, 2],
    // depth of an opening: warm black, a hint of a lintel and of a floor
    ombreRome: () => [16, 16, (g, o) => { const { R, veil } = o; R(g, '#2c1f1a', 0, 0, 16, 16); veil(g, 0.4, () => { R(g, '#120a08', 0, 0, 16, 6); R(g, '#5a3c28', 0, 14, 16, 2); }); grain(g, o, 14, 0.2, 16); }, 4],
    // striped awning, c = the stripe: undyed linen, stripes of 50 cm, faded; 2 m per tile
    velumRome: (c = '#b03a2c') => [16, 16, (g, o) => { const { R } = o; R(g, '#ecdcba', 0, 0, 16, 16); for (let x = 0; x < 16; x += 8) R(g, c, x, 0, 4, 16); grain(g, o, 14, 0.12, 16); }, 2],
    // foliage, c = its tint: leaf speckle in two tones; 2 m per tile
    feuillageRome: (c = '#5c7440') => [16, 16, (g, { R, rand, veil }) => { R(g, c, 0, 0, 16, 16); veil(g, 0.3, () => { for (let i = 0; i < 46; i++) R(g, i % 3 ? '#0c1a08' : '#f0f0a0', rand() * 16 | 0, rand() * 16 | 0, 1 + (rand() * 2 | 0), 1); }); }, 2],
    // water of a basin: green-blue, short bright ripples; 4 m per tile
    bassinRome: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#4c9090', 0, 0, 32, 32); veil(g, 0.35, () => { for (let i = 0; i < 40; i++) R(g, i % 3 ? '#2a6a74' : '#d8f0e4', rand() * 28 | 0, rand() * 32 | 0, 3 + rand() * 4 | 0, 1); }); }, 4],
  });
})();
