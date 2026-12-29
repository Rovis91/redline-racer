// Textures of "mekong" (Mekong Rush): what its surfaces look like. Names end in Mekong. Completes the textures.js catalogue (same conventions: a base tone, grain, joints, wear; `rand` only). The v axis is vertical on walls and runs down the slope on roofs.
// Everything here is wet half the year: wood goes grey, sheet rusts from its laps and nails, thatch turns from straw to grey-brown, and the silt leaves its tide line on what stands in the water.
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.18, S = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * S | 0, rand() * S | 0, 1 + (rand() * 2 | 0), 1); });
  Object.assign(TEXTURES, {
    // weathered boards laid across (walls, decks, hulls), c = wood or faded paint: uneven widths and tones, butt joints, rust under the nails, a few grey bleached ones; 4 m per tile
    plankMekong: (c = '#8c765c') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      for (let y = 0; y < 64;) { const h = Math.min(3 + (rand() * 3 | 0), 64 - y), j = rand() * 64 | 0, k = rand(); veil(g, 0.06 + rand() * 0.2, () => R(g, k < 0.45 ? '#000' : k < 0.75 ? '#fff' : '#9aa09c', 0, y, 64, h)); veil(g, 0.14, () => { for (let i = 0; i < 5; i++) R(g, rand() < 0.6 ? '#000' : '#fff', rand() * 60 | 0, y + 1 + (rand() * (h - 1) | 0), 5 + rand() * 14 | 0, 1); });
        veil(g, 0.5, () => { R(g, '#1a120c', 0, y, 64, 1); R(g, '#1a120c', j, y, 1, h); }); veil(g, 0.45, () => { R(g, '#5a2a10', (j + 2) % 64, y + 1, 1, 2); R(g, '#5a2a10', (j + 62) % 64, y + 1, 1, 2); }); y += h; }
      grain(g, o, 120, 0.14); }, 4],
    // nipa thatch, c = its age (straw #b89a5c, old #8a7a5c): courses of 50 cm, folded leaves hanging in uneven strands, each course throws its shadow on the next; 4 m per tile
    thatchMekong: (c = '#9c8456') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 1 + (rand() * 2 | 0)) { const u = rand(), l = 5 + (rand() * 4 | 0); veil(g, 0.12 + rand() * 0.2, () => R(g, u < 0.5 ? '#2c2014' : u < 0.85 ? '#fff0c0' : '#7c8478', x, y, 1, l)); veil(g, 0.5, () => R(g, '#241a10', x, y + l, 1, Math.max(0, 8 - l) + 1)); }
      veil(g, 0.13, () => { for (let i = 0; i < 9; i++) R(g, i & 1 ? '#fff0c0' : '#3a3a20', rand() * 50 | 0, (rand() * 8 | 0) * 8, 7 + rand() * 12 | 0, 8); }); }, 4],
    // corrugated sheet, c = its zinc or paint: ribs down the slope, sheets of 1 m by 2 m that never match, rust that starts at the laps and nails; 4 m per tile
    tinMekong: (c = '#a3a49c') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 16) { const u = rand(), rust = rand() < 0.4; veil(g, rust ? 0.55 : 0.16, () => R(g, rust ? '#8a4a28' : u < 0.5 ? '#000' : '#fff', x, y, 16, 32));
        veil(g, 0.5, () => { for (let i = 0; i < 9; i++) R(g, i % 3 ? '#8a4422' : '#5c2a14', x + (rand() * 14 | 0), y, 1 + (rand() * 3 | 0), 2 + rand() * rand() * 26 | 0); }); veil(g, 0.4, () => { for (let i = 0; i < 5; i++) R(g, '#8a4422', x + (rand() * 12 | 0), y + 25 + (rand() * 4 | 0), 2 + (rand() * 3 | 0), 3); }); }
      veil(g, 0.2, () => { for (let x = 0; x < 64; x += 4) { R(g, '#000', x, 0, 2, 64); R(g, '#fff', x + 2, 0, 1, 64); } });
      veil(g, 0.5, () => { for (const y of [0, 32]) { R(g, '#1c1410', 0, y, 64, 1); for (let x = 2; x < 64; x += 8) R(g, '#3a1a0c', x, y + 2, 1, 1); } for (let x = 0; x < 64; x += 16) R(g, '#1c1410', x, 0, 1, 64); }); grain(g, o, 90, 0.14); }, 4],
    // fired clay roof tiles, c = clay: scales in staggered rows, burnt and pale ones, black moss in the joints; 4 m per tile
    tileRoofMekong: (c = '#a8573c') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      for (let y = 0, r = 0; y < 64; y += 4, r++) for (let x = r & 1 ? -2 : 0; x < 64; x += 4) { const u = rand(); veil(g, 0.04 + rand() * 0.14, () => R(g, u < 0.55 ? '#1c0c08' : u < 0.9 ? '#ffd0a0' : '#5a6038', x, y, 4, 4)); veil(g, 0.42, () => { R(g, '#1c0c08', x, y + 3, 4, 1); R(g, '#1c0c08', x, y + 2, 1, 1); R(g, '#1c0c08', x + 3, y + 2, 1, 1); }); veil(g, 0.2, () => R(g, '#1c0c08', x, y, 1, 2)); }
      veil(g, 0.22, () => { for (let i = 0; i < 8; i++) R(g, i % 3 ? '#26281c' : '#6a7448', rand() * 54 | 0, rand() * 54 | 0, 4 + rand() * 10 | 0, 2 + rand() * 6 | 0); }); }, 4],
    // plaited bamboo or rattan (baskets, wall mats, boat hoods), c = its straw: flat strips over and under, 12 cm; 2 m per tile
    wickerMekong: (c = '#b8945a') => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 32, 32);
      for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x += 4) { const over = (x + y) / 4 & 1, t = rand(); veil(g, 0.05 + t * 0.18, () => R(g, over ? '#fff0c8' : '#2a1808', x, y, 4, 4)); veil(g, 0.45, () => over ? (R(g, '#2a1808', x, y + 3, 4, 1), R(g, '#2a1808', x, y, 1, 1)) : (R(g, '#2a1808', x + 3, y, 1, 4), R(g, '#2a1808', x, y, 1, 1))); }
      grain(g, o, 30, 0.12, 32); }, 2],
    // rice sacks, c = the woven cloth: pile = 1 (default) a wall of stacked sacks, 1 m by 33 cm, bulging, with the coloured print of the mill; pile = 0 the cloth alone, for sacks that have their own shape. 4 m per tile
    riceMekong: (c = '#d8ccae', pile = 1) => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.09, () => { for (let y = 0; y < 64; y += 2) for (let x = y / 2 & 1; x < 64; x += 2) R(g, '#4a3418', x, y, 1, 1); });
      if (pile) for (let r = 0; r < 12; r++) { const y = Math.round(r * 64 / 12), h = Math.round((r + 1) * 64 / 12) - y; for (let x = r & 1 ? -8 : 0; x < 64; x += 16) { const u = rand(), p = rand(); veil(g, 0.04 + u * 0.12, () => R(g, u < 0.6 ? '#4a3418' : '#fff', x, y, 16, h)); if (p < 0.4) veil(g, 0.55, () => R(g, p < 0.2 ? '#b8402c' : '#2c6a8a', x + 5, y + 2, 6, 1));
        veil(g, 0.3, () => { R(g, '#fff', x + 2, y, 12, 1); R(g, '#3a2814', x, y + h - 2, 16, 1); }); veil(g, 0.6, () => { R(g, '#2a1c10', x, y + h - 1, 16, 1); R(g, '#2a1c10', x, y, 1, h); R(g, '#2a1c10', x + 1, y, 1, 1); R(g, '#2a1c10', x + 15, y, 1, 1); }); } }
      grain(g, o, 90, 0.1); }, 4],
    // wet silt of the banks: chocolate brown, a pale sheen where it is smooth, crab holes, dead leaves; 8 m per tile
    mudMekong: (c = '#6e553c') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64); grain(g, o, 380, 0.16);
      veil(g, 0.16, () => { for (let i = 0; i < 22; i++) R(g, i % 3 ? '#2a1a10' : '#e0c8a8', rand() * 54 | 0, rand() * 60 | 0, 5 + rand() * 12 | 0, 2 + rand() * 5 | 0); });
      veil(g, 0.4, () => { for (let i = 0; i < 16; i++) R(g, '#c8b498', rand() * 58 | 0, rand() * 64 | 0, 2 + rand() * 5 | 0, 1); for (let i = 0; i < 24; i++) R(g, '#1c120c', rand() * 64 | 0, rand() * 64 | 0, 1, 1); for (let i = 0; i < 14; i++) R(g, i & 1 ? '#a8803c' : '#7a7c40', rand() * 62 | 0, rand() * 64 | 0, 2, 1); }); }, 8],
    // flooded rice, c = its age (seedling #9cbc4c, ripe #c8a848): clumps of blades drawn standing, since the camera sees them from the side; between them the water keeps a little sky. No planting rows: they would strobe. 8 m per tile
    paddyMekong: (c = '#93ad48') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.07, () => { for (let i = 0; i < 18; i++) R(g, i & 1 ? '#1c3010' : '#fff0a0', rand() * 50 | 0, rand() * 54 | 0, 8 + rand() * 12 | 0, 5 + rand() * 8 | 0); });
      for (let i = 0; i < 240; i++) { const x = rand() * 63 | 0, y = rand() * 61 | 0; veil(g, 0.32, () => R(g, '#26401a', x, y + 2, 2, 2)); veil(g, 0.4, () => R(g, rand() < 0.5 ? '#e4ec90' : '#c4d870', x + (rand() * 2 | 0), y, 1, 3)); }
      veil(g, 0.4, () => { for (let i = 0; i < 26; i++) R(g, '#c8ccc0', rand() * 60 | 0, rand() * 64 | 0, 2 + (rand() * 2 | 0), 1); }); }, 8],
    // every plant: a pale leaf grain that leaves the hue to the vertex colours of shapes-mekong-nature.js, so that all the flora is one material; 5 m per tile (the coordinates are in the shapes)
    leafMekong: (c = '#eef0e4') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.2, () => { for (let i = 0; i < 260; i++) R(g, i % 5 ? '#1c3010' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 2 + rand() * 5 | 0, 1 + (rand() * 1.4 | 0)); }); }],
  });
})();
