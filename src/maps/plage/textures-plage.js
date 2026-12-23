// Textures specific to "plage" (Playa 307, Riviera Maya at noon): completes the texture catalogue of textures.js, same conventions. See docs/methods/SCENERY.md.
(() => {
  Object.assign(TEXTURES, {
    // fine noise of the large beach areas (sand, ground, rock, water; the grain() of scenery-plage.js): 128 px for the noise tile (64), 8 to 11 px/m.
    // Draws in rnd exactly like noise (the scenery doesn't move) and keeps its drawing, doubled and veiled, for the broad patches; the fine grain is drawn with rand.
    // k: strength of the fine grain (the track is calmer than its surroundings)
    noiseFine: (backdrop, grains, k = 1) => [128, 128, (g, { R, rnd, rand, veil }) => {
      R(g, backdrop, 0, 0, 128, 128);
      veil(g, 0.22 * k, () => { for (const c of grains) for (let i = 0; i < 160; i++) R(g, c, (rnd() * 64 | 0) * 2, (rnd() * 64 | 0) * 2, (1 + (rnd() * 2 | 0)) * 2, 2); });
      veil(g, k, () => { for (const c of grains) for (let i = 0; i < 700; i++) R(g, c, rand() * 128 | 0, rand() * 128 | 0, 1 + (rand() * 2 | 0), 1); });
    }],
    // Caribbean sea seen up close: turquoise, light ripples, sun glints
    seaTurquoise: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#10a2c0', 0, 0, 64, 64);
      veil(g, 0.5, () => { for (let i = 0; i < 60; i++) R(g, rand() < 0.5 ? '#12b0bc' : '#2fd8d4', rand() * 64 | 0, rand() * 64 | 0, 6 + (rand() * 16 | 0), 2 + (rand() * 2 | 0)); });
      for (let i = 0; i < 80; i++) R(g, '#7eeee6', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 6 | 0), 1);
      for (let i = 0; i < 26; i++) R(g, '#ffffff', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1);
    }, 10],
    // open sea: deep blue, fewer details
    seaWide: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#0a4a86', 0, 0, 64, 64);
      veil(g, 0.5, () => { for (let i = 0; i < 50; i++) R(g, rand() < 0.5 ? '#0c6e98' : '#1592b8', rand() * 64 | 0, rand() * 64 | 0, 8 + (rand() * 18 | 0), 2); });
      for (let i = 0; i < 30; i++) R(g, '#8fd8ee', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 4 | 0), 1);
    }, 24],
    // water's-edge foam: torn white fringes on a transparent background, brown sargassum on the sand side (top of the texture)
    foamSea: () => [64, 16, (g, o) => {
      const { R, rand } = o;
      for (let x = 0; x < 64; x++) { const a = 4 + (Math.sin(x * 0.4) * 2 + rand() * 3 | 0); R(g, '#ffffff', x, a, 1, 16 - a - (rand() * 4 | 0)); if (rand() < 0.5) R(g, '#8a6a2a', x, 1 + (rand() * 2 | 0), 1, 2); }
      for (let i = 0; i < 30; i++) R(g, '#bff4f0', rand() * 64 | 0, 8 + (rand() * 8 | 0), 2, 1);
    }],
    // papel picado: cut-paper pennant (white, the tint comes from the instance); diamond and flower holes, scalloped edge; transparent elsewhere
    papelPicado: () => [32, 40, (g, o) => {
      const { R } = o; R(g, '#ffffff', 0, 0, 32, 36);
      for (let x = 0; x < 32; x += 4) R(g, '#ffffff', x + 1, 36, 2, 3);
      g.globalCompositeOperation = 'destination-out';
      for (let y = 6; y < 34; y += 7) for (let x = 4 + (y % 2) * 3; x < 30; x += 7) { R(g, '#000', x, y, 3, 1); R(g, '#000', x + 1, y - 1, 1, 3); }
      R(g, '#000', 13, 14, 6, 6); R(g, '#000', 15, 12, 2, 10); R(g, '#000', 11, 16, 10, 2);
      g.globalCompositeOperation = 'source-over';
    }],
    // palapa thatch: dry palm leaves in overlapping rows
    thatch: () => [64, 64, (g, o) => {
      const { R, rand } = o; R(g, '#c9a05a', 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) { for (let i = 0; i < 90; i++) R(g, ['#b08440', '#dcb878', '#a87a38', '#e4c48a'][rand() * 4 | 0], rand() * 64 | 0, y + (rand() * 8 | 0), 1, 3 + (rand() * 5 | 0)); R(g, '#6a4a22', 0, y + 7, 64, 1); }
    }, 3],
    // striped canvas of the street stalls and parasols: bands of two colors
    toldo: (a, b) => [32, 32, (g, o) => { const { R } = o; for (let x = 0; x < 32; x += 8) { R(g, a, x, 0, 4, 32); R(g, b, x + 4, 0, 4, 32); } o.veil(g, 0.15, () => R(g, '#000', 0, 28, 32, 4)); }, 2],
    // speed bumps: hump painted yellow and black across the road
    topes: () => [64, 16, (g, o) => { const { R } = o; for (let x = 0; x < 64; x += 16) { R(g, '#f7d36b', x, 0, 8, 16); R(g, '#1a1a1a', x + 8, 0, 8, 16); } o.veil(g, 0.25, () => { for (let i = 0; i < 60; i++) R(g, '#000', o.rand() * 64 | 0, o.rand() * 16 | 0, 2, 1); }); }],
    // light ray in the cave: soft vertical band, warm white in the center, transparent at the edges and downward (to render additively)
    arcRadius: () => [16, 64, (g) => {
      for (let y = 0; y < 64; y++) for (let x = 0; x < 16; x++) { const a = Math.max(0, 1 - Math.abs(x - 7.5) / 8) ** 1.5 * (1 - y / 64) * 0.4; g.fillStyle = `rgba(255,243,192,${a.toFixed(3)})`; g.fillRect(x, y, 1, 1); }
    }],

    // volumetric light ray (open cone): warm white at the top, fading downward, vertical streaks (rendered additively)
    rayCone: () => [32, 64, (g) => {
      for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const a = (0.55 + 0.45 * Math.sin(x / 32 * Math.PI * 6) ** 2) * (1 - y / 64) ** 0.7 * 0.95; g.fillStyle = 'rgba(255,240,190,' + a.toFixed(3) + ')'; g.fillRect(x, y, 1, 1); }
    }],
    // facade awnings: striped canvas in three colors by height (red, turquoise, yellow): each facade shows one band, without an extra drawing pass
    toldoMulti: () => [32, 96, (g, o) => { const { R } = o; ['#e8402a', '#1f9a96', '#e8a800'].forEach((c, k) => { for (let x = 0; x < 32; x += 8) { R(g, '#fff4e0', x, k * 32, 4, 32); R(g, c, x + 4, k * 32, 4, 32); } }); }, 2],
  });
})();

// Textures from the redesign. Rule DA-10: no sinusoidal line or periodic stripe along the direction of travel over a large surface.
(() => {
  Object.assign(TEXTURES, {
    // festival bunting string (T-2): triangles pointing down in three accents (pink, turquoise, yellow), transparent background; repeats along the string
    streamerPlage: () => [96, 16, (g, { R }) => { g.clearRect(0, 0, 96, 16); ['#e8468c', '#1fb5a8', '#f2c230', '#e8468c', '#f2c230', '#1fb5a8'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(k * 16 + 1, 1); g.lineTo(k * 16 + 15, 1); g.lineTo(k * 16 + 8, 15); g.fill(); }); R(g, '#4a3a2c', 0, 0, 96, 1); }],
    // string of colored bulbs (cave, muelle): a wire and bulbs in the three accents, transparent background
    bulbs: () => [96, 8, (g, { R }) => { g.clearRect(0, 0, 96, 8); R(g, '#2a2420', 0, 1, 96, 1); ['#ffd070', '#e8468c', '#1fb5a8', '#ffd070', '#f2c230', '#e8468c'].forEach((c, k) => { R(g, c, k * 16 + 6, 2, 3, 4); }); }],
    // Quinta paving (REFS §3): brick-pink paving stones of uneven sizes, light stone bands across every 8 m; neighboring tints, no fine periodic pattern
    pavingQuinta: () => [64, 64, (g, { R, rand }) => { R(g, '#b9776a', 0, 0, 64, 64); for (let y = 0; y < 64; y += 4) for (let x = (y / 4 & 1) * 3; x < 64; x += 6 + (rand() * 3 | 0)) R(g, ['#ad6c60', '#c58476', '#b47266', '#bd7d70'][rand() * 4 | 0], x, y, 5 + (rand() * 2 | 0), 3); R(g, '#cfc8b8', 0, 0, 64, 4); for (let i = 0; i < 60; i++) R(g, '#9a5e54', rand() * 64 | 0, rand() * 64 | 0, 1, 1); }, 8],
    // muelle planks (DA-10): across the walk, uneven widths and tints, dark joints, a few nails; no regular stripes
    boardsQuay: () => [64, 64, (g, { R, rand }) => { let y = 0; while (y < 64) { const l = 3 + (rand() * 4 | 0); R(g, ['#b7a98c', '#a89a7e', '#c2b498', '#9e9076', '#b0a286'][rand() * 5 | 0], 0, y, 64, l); R(g, '#6e624e', 0, y + l - 1, 64, 1); for (let k = 0; k < 3; k++) R(g, '#8a7c66', rand() * 64 | 0, y + (rand() * (l - 1) | 0), 2 + (rand() * 5 | 0), 1); y += l; } }, 8],
    // render facade: light grain, dirt at the foot, for the tinted zone of houses and resorts
    stuccoPale: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#f4f0e8', 0, 0, 64, 64); for (let i = 0; i < 260; i++) R(g, rand() < 0.5 ? '#e8e2d8' : '#fffdf6', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 2 | 0), 1); veil(g, 0.12, () => R(g, '#6a5a44', 0, 56, 64, 8)); }, 8],
    // fine grain of everything whose colour is in the vertices (leaves, cloth, paint, render): near white, short dabs; 4 m
    grainPlage: () => [64, 64, (g, { R, rand }) => { R(g, '#f0f0f0', 0, 0, 64, 64); for (let i = 0; i < 300; i++) R(g, ['#ffffff', '#e6e6e6', '#dedede'][rand() * 3 | 0], rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }, 4],
    // leaves, near white (the tint is in the vertices): dark gaps, light blades on the slant; 4 m
    hojaPlage: () => [64, 64, (g, { R, rand }) => { R(g, '#d8d8d8', 0, 0, 64, 64); for (let i = 0; i < 210; i++) { const x = rand() * 64 | 0, y = rand() * 64 | 0, c = ['#acacac', '#bcbcbc', '#ffffff', '#f0f0e0', '#e4e4e4'][rand() * 5 | 0]; R(g, c, x, y, 3, 1); R(g, c, x + 1, y + 1, 3, 1); if (rand() < 0.5) R(g, c, x + 3, y + 2, 2, 1); } }, 4],
    // cave limestone, near white (the tint is in the vertices): pores, short drips, pale crusts, a few cracks; 8 m
    calizaPlage: () => [128, 128, (g, { R, rand, veil }) => { R(g, '#ece6d8', 0, 0, 128, 128); veil(g, 0.5, () => { for (let i = 0; i < 70; i++) R(g, rand() < 0.5 ? '#fffaf0' : '#d2c8b4', rand() * 128 | 0, rand() * 128 | 0, 4 + (rand() * 12 | 0), 3 + (rand() * 9 | 0)); });
      for (let i = 0; i < 260; i++) R(g, ['#c4b8a0', '#fffcf4', '#b4a68c'][rand() * 3 | 0], rand() * 128 | 0, rand() * 128 | 0, 1 + (rand() * 2 | 0), 2 + (rand() * 6 | 0)); for (let i = 0; i < 70; i++) R(g, '#8c7e66', rand() * 128 | 0, rand() * 128 | 0, 2 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); }, 8],
    // three invented wall paintings side by side: sun over the waves, fish of the reef, big-leaved plant with a bird
    muralPlage: () => [192, 64, (g, { R }) => { const disc = (c, x, y, r, sx = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * sx, r, 0, 0, 6.2832); g.fill(); }, poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
      R(g, '#1f7f9a', 0, 0, 64, 64); for (let k = 0; k < 12; k++) { const a = k * 0.5236; poly('#f2c230', [32 + Math.cos(a) * 24, 25 + Math.sin(a) * 24], [32 + Math.cos(a + 0.2) * 13, 25 + Math.sin(a + 0.2) * 13], [32 + Math.cos(a - 0.2) * 13, 25 + Math.sin(a - 0.2) * 13]); } disc('#f07028', 32, 25, 13); disc('#f8d860', 32, 25, 8); for (let k = 0; k < 5; k++) { disc('#fff4e0', k * 16, 62, 11); disc('#1fb5a8', k * 16, 64, 10); disc('#0f5a7a', k * 16, 66, 7); }
      R(g, '#f0a848', 64, 0, 64, 64); for (const [x, y, c, d] of [[88, 20, '#e8468c', '#fff4e0'], [106, 42, '#1f7f9a', '#f2c230']]) { disc(c, x, y, 9, 1.7); poly(c, [x + 12, y], [x + 22, y - 9], [x + 22, y + 9]); poly(d, [x - 2, y - 8], [x + 3, y - 8], [x + 3, y + 8], [x - 2, y + 8]); disc(d, x - 9, y - 2, 3); disc('#1c1c24', x - 9, y - 2, 1.5); } for (const [x, y] of [[74, 44], [80, 52], [118, 12], [112, 6]]) disc('#fff4e0', x, y, 2.5);
      R(g, '#c8385a', 128, 0, 64, 64); for (let k = 0; k < 7; k++) { const a = -2.9 + k * 0.45, x = 160 + Math.cos(a) * 34, y = 64 + Math.sin(a) * 44; poly(k % 2 ? '#1fb5a8' : '#2f7f3f', [160, 66], [(160 + x) / 2 - Math.sin(a) * -8, (64 + y) / 2 - 6], [x, y], [(160 + x) / 2 + Math.sin(a) * -8, (64 + y) / 2 + 6]); } disc('#f2c230', 160, 24, 8, 1.3); poly('#f2c230', [168, 24], [186, 34], [170, 30]); disc('#1c1c24', 154, 22, 2); poly('#f07028', [150, 22], [142, 26], [151, 28]); for (const a of [6, 58]) for (let y = 8; y < 60; y += 12) disc('#fff4e0', 128 + a, y, 2.5); }],
    // ---------- life ----------
    // crest of foam from a wave, seen from above: torn white fringe, transparent around
    foamWide: () => [64, 16, (g, { R, rand }) => { for (let x = 0; x < 64; x++) { const a = 5 + (Math.sin(x * 0.3) * 2 + rand() * 3 | 0), l = 3 + (rand() * 5 | 0); if (rand() < 0.85) R(g, '#ffffff', x, a, 1, l); if (rand() < 0.3) R(g, '#d8f6f2', x, a - 2 - (rand() * 2 | 0), 1, 1); } }],
    // water reflections on rock (caustics): light rings crossing each other on a black background, tiled edge to edge; to render additively
    caustic: () => [64, 64, (g, { R, rand }) => { R(g, '#000', 0, 0, 64, 64); g.strokeStyle = '#bfeee4'; g.lineWidth = 1.4;
      for (let k = 0; k < 9; k++) { const x = (k % 3) * 21.3 + rand() * 12, y = (k / 3 | 0) * 21.3 + rand() * 12, rx = 8 + rand() * 6, ry = 7 + rand() * 6, a = rand() * 3;
        for (const dx of [-64, 0, 64]) for (const dy of [-64, 0, 64]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, 6.2832); g.stroke(); } } }],
  });
})();
