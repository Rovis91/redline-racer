// Textures of what lives and stands about in "whiteout" (Whiteout, Alpine Freestyle): completes the textures.js catalogue (same conventions: about 8 px per metre, `rand` only). Pale drawings, tinted by their material (LIVING_WHITEOUT.skin in shapes-whiteout-living.js).
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.16, W = 32, H = W) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * W | 0, rand() * H | 0, 1 + (rand() * 2 | 0), 1); });
  Object.assign(TEXTURES, {
    // cloth, paint, fur, steel: nearly white, the colours are in the vertices
    matterWhiteout: () => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, '#fff', 0, 0, 16, 16); veil(g, 0.045, () => { for (let i = 0; i < 9; i++) R(g, '#000', rand() * 13 | 0, rand() * 13 | 0, 2 + rand() * 4 | 0, 1 + rand() * 3 | 0); }); grain(g, o, 18, 0.07, 16); }, 1],
    // gneiss of the gorge: slabs split from top to bottom, a few breaks across, rust and lichen; no courses, it would look built. 8 m per tile
    gneissWhiteout: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#d2d5da', 0, 0, 64, 64); veil(g, 0.13, () => { for (let i = 0; i < 24; i++) { const x = rand() * 64 | 0, y = rand() * 64 | 0, w = 3 + rand() * 8 | 0, h = 10 + rand() * 24 | 0; for (let k = 0; k < h; k++) R(g, i & 1 ? '#000' : '#fff', (x + (k >> 3)) & 63, (y + k) & 63, w + (k % 5 > 2), 1); } });
      for (let i = 0; i < 13; i++) { let x = rand() * 64 | 0, y = rand() * 64 | 0; const n = 12 + rand() * 34 | 0; veil(g, 0.3 + 0.3 * rand(), () => { for (let k = 0; k < n; k++) { R(g, '#262a34', x & 63, y & 63, 1, 1); if (k % 3) R(g, '#f4f4f0', (x + 1) & 63, y & 63, 1, 1); y++; if (rand() < 0.22) x += rand() < 0.6 ? 1 : -1; } }); }
      veil(g, 0.32, () => { for (let i = 0; i < 9; i++) { let x = rand() * 64 | 0, y = rand() * 64 | 0; for (let k = 0; k < 5 + rand() * 9; k++) { R(g, '#262a34', x++ & 63, y & 63, 1, 1); if (rand() < 0.3) y++; } } }); veil(g, 0.26, () => { for (let i = 0; i < 14; i++) R(g, i % 3 ? '#a88a62' : '#a8ac78', rand() * 60 | 0, rand() * 60 | 0, 1 + rand() * 4 | 0, 1 + rand() * 3 | 0); }); grain(g, o, 260, 0.15, 64); }, 8],
    // ice of a fall: long uneven drops, milk and blue; 6 m per tile
    iceWhiteout: () => [32, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e4eef6', 0, 0, 32, 64); for (let i = 0; i < 46; i++) { const c = ['#fff', '#9cc8e4', '#78aed4', '#fff'][i % 4]; veil(g, 0.3 + 0.3 * rand(), () => R(g, c, rand() * 31 | 0, rand() * 60 | 0, 1 + (rand() * 2 | 0), 8 + rand() * 26 | 0)); } veil(g, 0.5, () => { for (let i = 0; i < 16; i++) R(g, '#fff', rand() * 30 | 0, rand() * 63 | 0, 2, 1); }); }, 6],
    // snow that lies on rocks, roofs and boughs: barely shaded; 6 m per tile
    snowcapWhiteout: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#fbfcfe', 0, 0, 32, 32); veil(g, 0.3, () => { for (let i = 0; i < 26; i++) { const x = rand() * 26 | 0, y = rand() * 30 | 0, w = 2 + rand() * 5 | 0; R(g, '#c8d8ec', x, y + 1, w, 1); R(g, '#fff', x, y, w, 1); } }); }, 6],
    // needles: short drooping strokes, dark between them; 2 m per tile
    needlesWhiteout: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#c2cabc', 0, 0, 32, 32); veil(g, 0.34, () => { for (let i = 0; i < 190; i++) { const x = rand() * 32 | 0, y = rand() * 30 | 0; R(g, i % 3 ? '#081410' : '#f2ffdc', x, y, 1, 2 + (rand() * 2 | 0)); } }); }, 2],
    barkWhiteout: () => [16, 32, (g, { R, rand, veil }) => { R(g, '#d6cec4', 0, 0, 16, 32); veil(g, 0.4, () => { for (let i = 0; i < 30; i++) R(g, i % 4 ? '#1c120a' : '#fff6e0', rand() * 16 | 0, rand() * 30 | 0, 1, 2 + rand() * 6 | 0); }); }, 2],
    // sawn larch, boards of uneven width; 2 m per tile
    boardWhiteout: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#e8e0d4', 0, 0, 32, 32); for (let y = 0; y < 32;) { const w = 4 + (rand() * 3 | 0); veil(g, 0.14, () => R(g, rand() < 0.5 ? '#000' : '#fff', 0, y, 32, w)); veil(g, 0.5, () => R(g, '#1a0e06', 0, y, 32, 1)); y += w; } grain(g, o, 40, 0.14); }, 2],
    // ends of split logs in a pile; 1 m per tile
    logsWhiteout: () => [32, 32, (g, { R, rand }) => { R(g, '#2a1c12', 0, 0, 32, 32); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = i * 6.4 + (j & 1) * 3 | 0, y = j * 6.4 | 0, c = ['#d8b080', '#c89a68', '#e4c294', '#b88858'][rand() * 4 | 0]; R(g, c, x + 1, y, 4, 6); R(g, c, x, y + 1, 6, 4); R(g, '#8a6038', x + 2, y + 2, 2, 2); } }, 1]
  });
})();
