// Textures specific to "autoroute" (Sunken Highway): completes the textures.js catalogue (same conventions: 8 px per metre, a base tone, grain, joints, wear; `rand` only).
// These are the shared materials of the map: each is used by several asset families, so each tint is one draw pass for the whole map.
// A city left to itself for decades at golden hour: every surface is weathered, stained and cracked; no periodic stripe runs along the streets (brick is a mottle, not courses).
// Against repetition: a building shifts its drawing by whole windows from storey to storey and takes its own tint (shapes-autoroute-batiments.js).
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.18, W = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * W | 0, rand() * W | 0, 1 + (rand() * 2 | 0), 1); });
  const runs = (g, { R, rand, veil }, n, c = '#000', a = 0.22, W = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, c, rand() * W | 0, rand() * W * 0.55 | 0, 1 + (rand() * 2 | 0), 5 + rand() * W * 0.4 | 0); });
  const blotch = (g, { R, rand, veil }, n, a = 0.1, W = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i & 1 ? '#fff' : '#000', rand() * W * 0.8 | 0, rand() * W * 0.8 | 0, 6 + rand() * W * 0.22 | 0, 4 + rand() * W * 0.16 | 0); });
  // one window of w x ht px in its frame: dark glass with the pale sky in its upper half, broken (black, a shard left), boarded, curtained, or catching the low sun; n = 1: a single casement
  const sash = (g, { R, rand }, x, y, w, ht, n = 0) => { const k = rand(); R(g, '#c8beaa', x, y, w, ht); R(g, '#1a1e1e', x + 1, y + 1, w - 2, ht - 1); if (k < 0.24) { R(g, '#4a585a', x + 1, y + ht - 6, 4, 5); R(g, '#4a585a', x + w - 4, y + 1, 3, 5); return; }
    if (k < 0.32) { for (let i = 0; i < 3; i++) R(g, i & 1 ? '#8a6e48' : '#7a6040', x + 1, y + 1 + i * (ht / 3 | 0), w - 2, (ht / 3 | 0) - 1); return; }
    const s = k > 0.95; R(g, s ? '#c89458' : '#33444a', x + 1, y + 1, w - 2, ht - 2); R(g, s ? '#f0c480' : '#54686c', x + 1, y + 1, w - 2, ht * 0.35 | 0); if (k > 0.72 && !s) R(g, '#a89c88', x + 1, y + 1, 3, ht - 4); R(g, '#b8ae9a', x + 1, y + (ht * 0.45 | 0), w - 2, 1); if (!n) R(g, '#b8ae9a', x + (w >> 1), y + 1, 1, ht - 2); };
  Object.assign(TEXTURES, {
    // street asphalt, c = its tone: large repairs of other tones, long cracks, grass in some of them, oil stains; no markings. 16 m per tile
    asphalteAutoroute: (c = '#3e4146') => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 128, 128); grain(g, o, 1700, 0.16, 128); blotch(g, o, 14, 0.07, 128);
      veil(g, 0.12, () => { for (let i = 0; i < 7; i++) R(g, i & 1 ? '#000' : '#9a9a94', rand() * 96 | 0, rand() * 96 | 0, 14 + rand() * 34 | 0, 10 + rand() * 30 | 0); });
      veil(g, 0.5, () => { for (let i = 0; i < 14; i++) { let x = rand() * 128 | 0, y = rand() * 128 | 0; for (let k = 0; k < 26; k++) { R(g, '#15171a', x, y, 1, 1); if (rand() < 0.5) x += rand() < 0.5 ? 1 : -1; else y += 1; if (i < 6 && rand() < 0.35) R(g, '#5d7a3a', x + 1, y, 1 + (rand() * 2 | 0), 1); } } });
      veil(g, 0.22, () => { for (let i = 0; i < 9; i++) R(g, '#101214', rand() * 120 | 0, rand() * 120 | 0, 3 + rand() * 6 | 0, 2 + rand() * 5 | 0); });
      // moss in patches where water stands, dead leaves and grit blown over the rest
      veil(g, 0.5, () => { for (let i = 0; i < 6; i++) { const cx = rand() * 128, cy = rand() * 128, r = 3 + rand() * 7; for (let k = 0; k < r * r * 1.4; k++) { const a = rand() * 6.3, d = r * Math.sqrt(rand()); R(g, ['#3a4f24', '#4f6a2e', '#5f7f2e', '#2f4a1f'][rand() * 4 | 0], (cx + Math.cos(a) * d * 1.5 + 128) % 128 | 0, (cy + Math.sin(a) * d + 128) % 128 | 0, 1 + (rand() * 2 | 0), 1); } } });
      veil(g, 0.45, () => { for (let i = 0; i < 90; i++) R(g, ['#8a6a3a', '#6a4a22', '#9a8a60'][rand() * 3 | 0], rand() * 127 | 0, rand() * 127 | 0, 1, 1); }); }, 16],
    // pavement: concrete slabs of 2 m of uneven tone, open joints, weeds in the joints, a few slabs lifted (dark). 8 m per tile
    trottoirAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#7d7a70', 0, 0, 64, 64);
      veil(g, 0.12, () => { for (let x = 0; x < 64; x += 16) for (let y = 0; y < 64; y += 16) R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 16, 16); });
      veil(g, 0.35, () => { for (let k = 0; k < 64; k += 16) { R(g, '#000', 0, k, 64, 1); R(g, '#000', k, 0, 1, 64); } });
      veil(g, 0.75, () => { for (let i = 0; i < 40; i++) R(g, i % 3 ? '#55733a' : '#7a9a48', (rand() * 4 | 0) * 16 + (rand() < 0.5 ? 0 : rand() * 16 | 0), (rand() * 4 | 0) * 16 + (rand() * 3 | 0), 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }); grain(g, o, 260); }, 8],
    // the facades below are drawn pale (the building's tint comes from its vertex colours), one bay by one storey per cell of 32 px, four by four cells per tile; the relief (piers, bands, cornice, balconies) is in the shape.
    // brick housing: courses barely marked, a tall sash window of 1.6 x 2.2 m per bay, pale lintel and sill, soot under the sills, plaster patches where the brick has gone
    briqueAutoroute: () => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#dcd6cc', 0, 0, 128, 128); veil(g, 0.13, () => { for (let y = 0; y < 128; y += 2) for (let x = (y & 2) * 2; x < 128; x += 5 + (rand() * 3 | 0)) R(g, rand() < 0.6 ? '#000' : '#fff', x, y, 3, 1); }); blotch(g, o, 14, 0.07, 128);
      veil(g, 0.5, () => { for (let i = 0; i < 5; i++) R(g, i & 1 ? '#f4ecdc' : '#a89484', rand() * 110 | 0, rand() * 116 | 0, 6 + rand() * 14 | 0, 4 + rand() * 8 | 0); }); runs(g, o, 26, '#1a1210', 0.2, 128);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { const x = b * 32 + 9, y = r * 32 + 5; R(g, '#fff6e4', x - 2, y - 3, 18, 3); sash(g, o, x, y, 14, 20); R(g, '#fff6e4', x - 2, y + 20, 18, 2); veil(g, 0.35, () => R(g, '#201814', x, y + 22, 13, 3)); } grain(g, o, 500, 0.1, 128); }, 14],
    // offices in pale stone: a ribbon of windows per storey, two casements and a slim post per bay, a stained spandrel under it
    bureauAutoroute: () => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#e4dfd2', 0, 0, 128, 128); blotch(g, o, 14, 0.07, 128); runs(g, o, 30, '#2a2018', 0.2, 128);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { const x = b * 32, y = r * 32 + 5; R(g, '#8a8478', x + 1, y - 1, 30, 20); sash(g, o, x + 2, y, 13, 18, 1); sash(g, o, x + 17, y, 13, 18, 1); veil(g, 0.4, () => R(g, '#141210', x + 1, y, 30, 2)); } grain(g, o, 500, 0.1, 128); }, 14],
    // curtain wall of a tower: one large pane a bay with its spandrel panel, dark glass that pales towards the top of each pane (the sky in it), some panes gone, a few boarded or catching the sun
    verreAutoroute: () => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#5c6460', 0, 0, 128, 128);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { const x = b * 32, y = r * 32, k = rand(); if (k < 0.16) { R(g, '#0e1112', x + 1, y + 1, 30, 24); R(g, '#3a423e', x + 1, y + 1, 5 + rand() * 6 | 0, 24); veil(g, 0.8, () => R(g, '#7a8c8c', x + 2, y + 18, 4 + rand() * 9 | 0, 7)); } else { R(g, k > 0.94 ? '#c89a60' : '#34444a', x + 1, y + 1, 30, 24); veil(g, k > 0.94 ? 0.5 : 0.3, () => { R(g, k > 0.94 ? '#ffd890' : '#7c9498', x + 1, y + 1, 30, 7); R(g, '#7c9498', x + 1, y + 8, 30, 4); }); veil(g, 0.2, () => { for (let i = 0; i < 9; i++) R(g, '#b8ccc8', x + 6 + i, y + 22 - i * 2, 4, 2); }); }
        R(g, rand() < 0.2 ? '#2a302e' : '#4a5652', x + 1, y + 26, 30, 5); R(g, '#77807a', x + 15, y + 1, 1, 24); } runs(g, o, 26, '#0c0e0c', 0.2, 128); grain(g, o, 400, 0.1, 128); }, 14],
    // corrugated steel cladding, drawn pale: ribs of 50 cm, sheets of uneven tone, a joint every 4 m, rust eating up from the joints and the screws. 8 m per tile
    toleAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#dedad2', 0, 0, 64, 64);
      veil(g, 0.12, () => { for (let x = 0; x < 64; x += 16) for (const y of [0, 32]) R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 16, 32); }); veil(g, 0.13, () => { for (let x = 0; x < 64; x += 4) { R(g, '#000', x, 0, 1, 64); R(g, '#fff', x + 2, 0, 1, 64); } });
      veil(g, 0.35, () => { for (const y of [0, 32]) R(g, '#000', 0, y, 64, 1); }); veil(g, 0.6, () => { for (let i = 0; i < 26; i++) { const x = rand() * 62 | 0, y = (rand() < 0.5 ? 0 : 32), l = 3 + rand() * rand() * 26 | 0; R(g, i % 3 ? '#a0603a' : '#7a3c1c', x, y, 1 + (rand() * 3 | 0), l); } }); grain(g, o, 160, 0.12); }, 8],
    // ground floor of the street buildings, 16 m wide and 4.6 m high per tile: two shops of 8 m. Pilasters, a stall riser, large panes dark, broken or boarded, a door 2.3 m high with its fanlight, faded paint; ivy and dirt at the foot
    vitrineAutoroute: () => [256, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#7a7264', 0, 0, 256, 64); blotch(g, o, 10, 0.1, 128);
      const front = (x, w, c, door) => { R(g, c, x, 12, w, 52); R(g, '#1a1816', x + 2, 16, w - 4, 36); veil(g, 0.4, () => R(g, '#fff', x, 12, w, 1)); if (door) { R(g, '#131211', x + 2, 16, w - 4, 48); R(g, '#8a7a60', x + 2, 26, w - 4, 2); R(g, c, x + 2, 28, 2, 36); R(g, c, x + w - 5, 28, 2, 36); return; }
        const k = rand(); if (k < 0.3) { for (let i = 0; i < 4; i++) R(g, ['#8a7048', '#7a6040', '#967a50'][rand() * 3 | 0], x + 2, 17 + i * 9, w - 4, 8); } else if (k < 0.75) { R(g, '#3c4c50', x + 3, 17, w - 6, 34); veil(g, 0.35, () => { for (let i = 0; i < 12; i++) R(g, '#9ab0ac', x + 6 + i, 42 - i * 2, 7, 2); }); R(g, '#121414', x + 5 + (rand() * (w - 20) | 0), 24, 10, 14); } else { R(g, '#0e0e0e', x + 3, 17, w - 6, 34); R(g, '#48585a', x + 3, 44, 9, 7); R(g, '#48585a', x + w - 12, 17, 8, 12); } R(g, '#4e463c', x + w / 2 | 0, 16, 2, 36); };
      const C = ['#7c4034', '#3c6258', '#8c7a48', '#4c4e62', '#6a5a48', '#5e6e54']; front(4, 46, C[0]); front(52, 24, C[0], 1); front(78, 44, C[0]); front(134, 26, C[1], 1); front(162, 88, C[1]); R(g, '#4a4640', 0, 61, 256, 3);
      veil(g, 0.55, () => { for (let i = 0; i < 40; i++) R(g, i % 3 ? '#4a6a34' : '#2f4a22', rand() * 252 | 0, 63 - (rand() * rand() * 22 | 0), 3 + rand() * 7 | 0, 22); }); veil(g, 0.25, () => { for (let i = 0; i < 22; i++) R(g, '#000', rand() * 254 | 0, 8, 1 + (rand() * 2 | 0), 8 + rand() * 40 | 0); }); grain(g, o, 500, 0.12, 128); }, 16],
    // the wall of a room open to the sky, eight of them (4 x 2 cells of 32 px, a storey each), drawn pale, the paper tinted by the shape: skirting, faded paper with the marks of the pictures, a door, a dark passage, shelves, a stove pipe, damp from the top
    interieurAutoroute: () => [128, 64, (g, o) => { const { R, rand, veil } = o; for (let i = 0; i < 8; i++) { const x = (i & 3) * 32, y = (i >> 2) * 32, door = (a, w, c) => { R(g, '#f0e8d8', x + a - 1, y + 9, w + 2, 23); R(g, c, x + a, y + 10, w, 22); }; R(g, '#d8d0c0', x, y, 32, 32);
        veil(g, 0.12, () => { for (let k = 0; k < 32; k += 4) R(g, i & 1 ? '#fff' : '#000', x + k, y, 1, 32); }); veil(g, 0.35, () => { R(g, '#fff', x + 3 + (rand() * 14 | 0), y + 8, 6, 8); R(g, '#3a3028', x + 18, y, 5 + rand() * 6 | 0, 6 + rand() * 16 | 0); R(g, '#3a3028', x + 2, y, 4 + rand() * 6 | 0, 3 + rand() * 9 | 0); }); R(g, '#8a7c68', x, y + 29, 32, 3);
        if (i % 4 === 0) door(6, 9, '#5a4634'); if (i % 4 === 1) door(16, 11, '#0e0c0a'); if (i % 4 === 2) for (const k of [10, 16, 22]) { R(g, '#6a5440', x + 4, y + k, 16, 1); R(g, ['#8a4434', '#3a5a5a', '#b09048'][rand() * 3 | 0], x + 6 + (rand() * 6 | 0), y + k - 4, 5, 4); } if (i % 4 === 3) { R(g, '#2a2622', x + 24, y, 3, 32); R(g, '#a89888', x + 5, y + 18, 12, 11); }
        R(g, '#1c1814', x, y, 32, 1); } blotch(g, o, 8, 0.12, 128); grain(g, o, 300, 0.14, 128); }, 16],
    // rubble of a fallen building: broken slabs and blocks of all sizes, dust, a few rusted bars. 8 m per tile
    gravatsAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#7c766a', 0, 0, 64, 64);
      veil(g, 0.3, () => { for (let i = 0; i < 70; i++) R(g, ['#3a3632', '#a09a8c', '#56514a', '#8e887c'][rand() * 4 | 0], rand() * 60 | 0, rand() * 60 | 0, 2 + rand() * 8 | 0, 2 + rand() * 6 | 0); });
      veil(g, 0.6, () => { for (let i = 0; i < 9; i++) R(g, '#7a3a1a', rand() * 56 | 0, rand() * 62 | 0, 4 + rand() * 8 | 0, 1); }); grain(g, o, 320, 0.2); }, 8],
    // grain of the assembled and sculpted things (concrete, wood, steel, fur, rubble), drawn pale and tinted by their vertex colours: mottle, fine cracks, a little dirt. 4 m per tile
    grainAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e8e6e0', 0, 0, 64, 64); blotch(g, o, 12, 0.08); veil(g, 0.13, () => { for (let i = 0; i < 520; i++) R(g, i % 5 < 3 ? '#000' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 2 | 0), 1); });
      veil(g, 0.28, () => { for (let i = 0; i < 4; i++) { let x = rand() * 64, y = rand() * 40; for (let k = 0; k < 16; k++) { R(g, '#1a1612', x | 0, y | 0, 1, 1); x += rand() * 2 - 1; y += 1; } } for (let i = 0; i < 9; i++) R(g, '#6a4a30', rand() * 62 | 0, rand() * 50 | 0, 1, 3 + rand() * 8 | 0); }); }, 4],
    // foliage of all the plants, drawn pale and tinted by their vertex colours: leaves of two and three pixels in four values over dark gaps. 3 m per tile on the models
    feuilleAutoroute: () => [64, 64, (g, o) => { const { R, rand } = o; R(g, '#8c9480', 0, 0, 64, 64); for (let i = 0; i < 620; i++) { const x = rand() * 63 | 0, y = rand() * 63 | 0, c = ['#5c6452', '#a4ac94', '#c8d0b0', '#eef0cc', '#787f6c', '#b8c0a0'][rand() * 6 | 0]; R(g, c, x, y, 3, 1); R(g, c, x + 1, y + 1, 2, 1); } for (let i = 0; i < 60; i++) R(g, '#3e4438', rand() * 62 | 0, rand() * 62 | 0, 2, 2); }, 4],
    // the painted signs of the city, 16 panels (2 x 8 cells of 128 x 32 px): eight shop signs, then eight hand-painted ones. Names invented
    enseignesAutoroute: () => [256, 256, (g, o) => { const { R, rand, veil } = o; g.textAlign = 'center'; g.textBaseline = 'middle';
      [['HOTEL AURELIA', '#6a2c26', '#f0dcae'], ['CINE ORPHEA', '#25324e', '#f2c860'], ['PAIN ET LEVAIN', '#c8a860', '#4a2a18'], ['LIBRAIRIE NOEMI', '#2f5a48', '#ece4c8'], ['BAR DU QUAI', '#8a3a28', '#f4e8cc'], ['GARAGE MERLO', '#d0c8b0', '#8a2e22'], ['PHARMACIE', '#dfe4d6', '#2f7a52'], ['TISSUS VALMY', '#5a4a6a', '#ece0c8'],
        ['MINOTERIE 7', '#a89878', '#3a3028'], ['QUAI 12', '#3a5468', '#e8e0c8'], ['ENTREPOT SUD', '#b0a48c', '#5a2c20'], ['FRIGOS REUNIS', '#d4d8d0', '#2a4a62'], ['ICI ON VIT', '#8a7450', '#fff4d8'], ['EAU POTABLE', '#d8d0b8', '#1f5a80'], ['ABRI', '#c8b890', '#a02c1c'], ['CAMP OUEST', '#6a5a40', '#f8e8b0']]
        .forEach(([t, b, c], i) => { const x = (i & 1) * 128, y = (i >> 1) * 32; R(g, b, x, y, 128, 32); if (i < 12) { R(g, c, x + 2, y + 2, 124, 1); R(g, c, x + 2, y + 29, 124, 1); } else veil(g, 0.25, () => { for (let k = 0; k < 4; k++) R(g, '#000', x, y + k * 8, 128, 1); }); g.fillStyle = c; let px = 21; do { g.font = 'bold ' + px + 'px sans-serif'; } while (g.measureText(t).width > 112 && --px > 8); g.fillText(t, x + 64, y + 17);
          veil(g, 0.5, () => { for (let k = 0; k < 16; k++) R(g, k % 3 ? b : '#5a3a22', x + rand() * 122, y + rand() * 28, 2 + rand() * 6, 1 + rand() * 4); for (let k = 0; k < 4; k++) R(g, '#4a2a18', x + rand() * 126 | 0, y, 1, 8 + rand() * 22 | 0); }); }); }],
    // faded bodywork, drawn pale so that c tints it: rust blooming from the sills and seams, dirt, chalked paint. 4 m per tile
    carrosserieAutoroute: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#d8d4cc', 0, 0, 32, 32);
      veil(g, 0.5, () => { for (let i = 0; i < 26; i++) R(g, '#7a3c1c', rand() * 30 | 0, rand() * 30 | 0, 1 + rand() * 4 | 0, 1 + rand() * 3 | 0); });
      veil(g, 0.2, () => { for (let i = 0; i < 60; i++) R(g, i & 1 ? '#000' : '#fff', rand() * 31 | 0, rand() * 31 | 0, 2, 1); }); }, 4],
    // wall of a metro station: cream glazed tiles in panels of 1 m, a coloured band at hand height and a dark plinth, some tiles fallen, grime running from the joints. 8 m per tile
    carrelageAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#c8c4b0', 0, 0, 64, 64); R(g, '#2f6a62', 0, 46, 64, 3); R(g, '#3a3e3a', 0, 58, 64, 6);
      veil(g, 0.1, () => { for (let x = 0; x < 64; x += 8) for (let y = 0; y < 64; y += 8) R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 8, 8); });
      veil(g, 0.16, () => { for (let k = 0; k < 64; k += 8) R(g, '#000', k, 0, 1, 58); });
      veil(g, 0.6, () => { for (let i = 0; i < 9; i++) R(g, '#55524a', (rand() * 16 | 0) * 4, (rand() * 14 | 0) * 4, 4 + (rand() * 2 | 0) * 4, 4); }); runs(g, o, 18, '#1a1a14', 0.28); grain(g, o, 200, 0.12); }, 8],
    // wall of a running tunnel: dark concrete in rings, three cable runs on brackets, damp, a pale band of old paint at the foot. 8 m per tile
    tunnelAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#4a4c48', 0, 0, 64, 64); blotch(g, o, 9, 0.12);
      veil(g, 0.3, () => { for (const x of [0, 32]) R(g, '#000', x, 0, 1, 64); }); for (const y of [20, 24, 29]) R(g, '#1c1c1c', 0, y, 64, 1); for (let x = 6; x < 64; x += 16) R(g, '#2a2a28', x, 18, 1, 13);
      R(g, '#6a6c62', 0, 54, 64, 4); runs(g, o, 18, '#101210', 0.35); grain(g, o, 260, 0.16); }, 8],
    // track bed of the metro: dark ballast, a concrete sleeper every 75 cm (they lie across the tracks), oil and rust between them. 8 m per tile
    ballastAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#4a4a44', 0, 0, 64, 64); grain(g, o, 520, 0.2);
      veil(g, 0.4, () => { for (let y = 1; y < 64; y += 6) R(g, rand() < 0.3 ? '#4e4c46' : '#5e5c54', 0, y, 64, 2); }); veil(g, 0.3, () => { for (let i = 0; i < 10; i++) R(g, '#5a2a10', rand() * 56 | 0, rand() * 60 | 0, 3 + rand() * 6 | 0, 2 + rand() * 4 | 0); }); }, 8],
    // enamel name plate of a metro station, t = its name: white capitals on dark blue, a white border, chipped. Stretched over its plate (8 x 2 m)
    plaqueAutoroute: (t = '') => [128, 32, (g, o) => { const { R } = o; R(g, '#1c2c5a', 0, 0, 128, 32); R(g, '#e8e8d8', 2, 2, 124, 1); R(g, '#e8e8d8', 2, 29, 124, 1); R(g, '#e8e8d8', 2, 2, 1, 28); R(g, '#e8e8d8', 125, 2, 1, 28);
      g.fillStyle = '#f0f0e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 18; do { g.font = 'bold ' + px + 'px sans-serif'; } while (g.measureText(t).width > 112 && --px > 6); g.fillText(t, 64, 17); runs(g, o, 4, '#5a2a10', 0.35); }],
    // standing water in the flooded streets: still teal, short pale glints, darker depths. 8 m per tile
    eauAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#3a7a70', 0, 0, 64, 64); blotch(g, o, 8, 0.08);
      veil(g, 0.3, () => { for (let i = 0; i < 40; i++) R(g, rand() < 0.7 ? '#bfe8d8' : '#f0c890', rand() * 60 | 0, rand() * 64 | 0, 2 + rand() * 5 | 0, 1); }); }, 8],
    // moss on concrete and asphalt: patches of several greens that leave the surface under them bare between them (transparent: laid over a deck, a parapet, a wall). 8 m per tile
    mousseAutoroute: () => [64, 64, (g, o) => { const { R, rand } = o;
      for (let i = 0; i < 12; i++) { const cx = rand() * 64, cy = rand() * 64, r = 2 + rand() * 7; for (let k = 0; k < r * r * 2.2; k++) { const a = rand() * 6.3, d = r * Math.sqrt(rand());
        R(g, ['#34481f', '#44582a', '#566a30', '#2a3a1c', '#66703a'][rand() * 5 | 0], (cx + Math.cos(a) * d + 64) % 64 | 0, (cy + Math.sin(a) * d * 1.6 + 64) % 64 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); } } }, 8],
    // fallen deck or platform slab the lane drives on: concrete plates 4 m long with open joints, cracks running from them, rust where the bars show, moss in the joints, dust. 8 m per tile
    dalleSolAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#8a867a', 0, 0, 64, 64); blotch(g, o, 10, 0.07); grain(g, o, 420, 0.14);
      for (const y of [0, 32]) { R(g, '#3a3832', 0, y, 64, 1); veil(g, 0.5, () => { for (let i = 0; i < 14; i++) R(g, '#4a6430', rand() * 62 | 0, y + (rand() < 0.5 ? -1 : 1), 2 + (rand() * 4 | 0), 1); }); }
      veil(g, 0.45, () => { for (let i = 0; i < 5; i++) { let x = rand() * 64 | 0, y = rand() * 64 | 0; for (let k = 0; k < 18; k++) { R(g, '#2a2824', x, y, 1, 1); x = (x + (rand() < 0.5 ? 1 : 0)) % 64; y = (y + (rand() < 0.7 ? 1 : 0)) % 64; } } });
      veil(g, 0.35, () => { for (let i = 0; i < 7; i++) R(g, '#7a4a2a', rand() * 60 | 0, rand() * 62 | 0, 2 + (rand() * 4 | 0), 1); }); }, 8],
    // grass and weeds gone to seed: green with dry gold tufts and bare earth. 8 m per tile
    herbeAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#5a7438', 0, 0, 64, 64);
      veil(g, 0.5, () => { for (let i = 0; i < 380; i++) R(g, ['#3a5226', '#7a9a48', '#b8a850', '#4a3a26'][rand() * 4 | 0], rand() * 63 | 0, rand() * 63 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); }); }, 8],
    // earth and fill in section, where the street was cut through: broken strata, lumps of fill, stones. 8 m per tile
    terreAutoroute: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#4a3e30', 0, 0, 64, 64); veil(g, 0.3, () => { for (let i = 0; i < 26; i++) R(g, rand() < 0.5 ? '#000' : '#8a7458', rand() * 50 | 0, rand() * 60 | 0, 8 + rand() * 20 | 0, 1 + (rand() * 3 | 0)); for (let i = 0; i < 12; i++) R(g, ['#6a6258', '#2a221a', '#7a6a50'][rand() * 3 | 0], rand() * 54 | 0, rand() * 54 | 0, 4 + rand() * 7 | 0, 3 + rand() * 6 | 0); });
      veil(g, 0.5, () => { for (let i = 0; i < 60; i++) R(g, ['#7a7468', '#2a221a', '#5c5852'][rand() * 3 | 0], rand() * 62 | 0, rand() * 62 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }); grain(g, o, 300, 0.2); }, 8],
    // a crack in the asphalt, alone on a clear ground (laid flat, shown once): two lines that wander and fork, grass and moss growing in them
    fissureAutoroute: () => [64, 64, (g, o) => { const { R, rand } = o, run = (x, y, dx, dy, n, f) => { for (let i = 0; i < n; i++) { R(g, '#0c0e10', x | 0, y | 0, rand() < 0.6 ? 2 : 1, rand() < 0.6 ? 2 : 1);
        if (rand() < 0.3) R(g, rand() < 0.5 ? '#4f6a2e' : '#5a6c34', (x + rand() * 2 - 1) | 0, (y + rand() * 2 - 1) | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0));
        x += dx + (rand() - 0.5) * 1.2; y += dy + (rand() - 0.5) * 1.2; if (x < 1 || y < 1 || x > 62 || y > 62) return; if (f && rand() < 0.06) run(x, y, dy + (rand() - 0.5), -dx + (rand() - 0.5), 14 + rand() * 14, 0); } };
      run(4 + rand() * 10, 6 + rand() * 50, 0.9, (rand() - 0.5) * 0.6, 70, 1); run(8 + rand() * 48, 4, (rand() - 0.5) * 0.5, 0.9, 50, 1); }],
    // lane line, worn (cut out): k = 0 a dashed line along the picture's width, five dashes (laid flat, shown once); k = 1 dashes along its height, 16 m per tile (a ribbon along the road). Flecks of paint gone
    marquageAutoroute: (k = 0) => k ? [4, 64, (g, o) => { const { R, rand } = o; R(g, '#c8c4b0', 0, 0, 4, 26); for (let i = 0; i < 26; i++) g.clearRect(rand() * 4 | 0, rand() * 26 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 3 | 0)); }, 16]
      : [128, 4, (g, o) => { const { R, rand } = o; for (let x = 4; x < 128; x += 26) if (rand() < 0.8) R(g, '#c8c4b0', x, 0, 10, 4); for (let i = 0; i < 60; i++) g.clearRect(rand() * 128 | 0, rand() * 4 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }],
    // dead leaves blown into a drift (cut out; laid flat, shown once): ochre and brown flecks, denser in the middle
    feuillesAutoroute: () => [32, 32, (g, o) => { const { R, rand } = o; for (let i = 0; i < 170; i++) { const a = rand() * 6.3, d = 15 * Math.sqrt(rand()) * (0.5 + 0.5 * rand()); R(g, ['#8a6a3a', '#b5651d', '#6a4a22', '#c9a227', '#5a4a2a'][rand() * 5 | 0], 16 + Math.cos(a) * d | 0, 16 + Math.sin(a) * d | 0, 1, 1); } }],
    // turn arrow painted on the roadway, worn (cut out; laid flat, shown once): a shaft up the picture that bends to one side, k = 0 to the right of the picture, 1 to the left
    flecheAutoroute: (k = 0) => [32, 64, (g, o) => { const { R, rand } = o, P = (x, y, w, ht) => R(g, '#c8c4b0', k ? 32 - x - w : x, y, w, ht); P(9, 20, 5, 42); P(9, 14, 12, 6); for (let i = 0; i < 10; i++) P(21 + i, 17 - (10 - i), 1, 2 * (10 - i) + 1);
      for (let i = 0; i < 90; i++) g.clearRect(rand() * 32 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 3 | 0)); }],
    // motorway sign, t = its text: faded green panel, white border, white letters. Stretched over its board (8 x 2 m)
    panneauAutoroute: (t = '') => [128, 32, (g, o) => { const { R } = o; R(g, '#2f6a5a', 0, 0, 128, 32); R(g, '#d8d8c8', 1, 1, 126, 1); R(g, '#d8d8c8', 1, 30, 126, 1); R(g, '#d8d8c8', 1, 1, 1, 30); R(g, '#d8d8c8', 126, 1, 1, 30);
      g.fillStyle = '#e8e8d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 18; do { g.font = 'bold ' + px + 'px sans-serif'; } while (g.measureText(t).width > 116 && --px > 6); g.fillText(t, 64, 17);
      runs(g, o, 5, '#5a2a10', 0.3); }],
  });
})();
