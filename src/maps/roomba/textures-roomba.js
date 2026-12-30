// Textures specific to "roomba" (Roomba Rush): completes the textures.js catalogue (same conventions, `rand` only). The house is blown up 20 times, so a tile is sized in metres of the game.
// The pale drawings carry no colour of their own: the shapes bring it in their vertices (shapes-roomba-base.js, shapes-roomba-sculpt.js). The papers and the road hold theirs.
(() => {
  const bits = (g, { R, rand, veil }, n, a, W = 64, H = W, c = ['#000', '#fff']) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, c[i % c.length], rand() * W | 0, rand() * H | 0, 1 + (rand() * 2 | 0), 1); });
  const disc = (R, g, c, x, y, rx, ry = rx) => { for (let j = -ry; j < ry; j++) { const w = Math.round(rx * Math.sqrt(1 - ((j + 0.5) / ry) ** 2)); R(g, c, x - w, y + j, 2 * w, 1); } }; // an oval in square pixels
  Object.assign(TEXTURES, {
    // lacquer, enamel, moulded plastic, plaster: a faint cloud, a few specks
    matterRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#f4f2ee', 0, 0, 64, 64); veil(g, 0.022, () => { for (let i = 0; i < 18; i++) R(g, i & 1 ? '#000' : '#fff', rand() * 50 | 0, rand() * 50 | 0, 8 + rand() * 14 | 0, 5 + rand() * 9 | 0); }); bits(g, o, 90, 0.07); }, 16],
    // the coat of the cat: short hairs lying one way, almost white (the colours are in the vertices)
    furRoomba: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#f6f3ee', 0, 0, 64, 64); veil(g, 0.07, () => { for (let i = 0; i < 520; i++) R(g, i & 1 ? '#000' : '#fff', rand() * 64 | 0, rand() * 60 | 0, 1, 2 + rand() * 4 | 0); }); }, 9],
    // walnut veneer: leaves of uneven width and tone, the grain running up (v), a few dark figures
    woodRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e6ddd2', 0, 0, 64, 64);
      for (let x = 0; x < 64;) { const w = 9 + (rand() * 9 | 0); veil(g, 0.16, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, 0, w, 64)); for (let i = 0; i < w; i += 2) veil(g, 0.1 + rand() * 0.16, () => { let y = -(rand() * 30 | 0); while (y < 64) { const l = 12 + rand() * 30 | 0; R(g, '#3a1c08', x + i + (rand() * 1.4 | 0), y, 1, l); y += l + (rand() * 8 | 0); } }); veil(g, 0.45, () => R(g, '#1c0c04', x, 0, 1, 64)); x += w; }
      veil(g, 0.25, () => { for (let i = 0; i < 4; i++) { const x = rand() * 58 | 0, y = rand() * 56 | 0; R(g, '#2a1206', x, y, 4, 5); } }); }, 12],
    // woven cloth of the seats: a coarse weave, no line that runs far
    clothRoomba: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#efeae2', 0, 0, 32, 32); veil(g, 0.13, () => { for (let y = 0; y < 32; y += 2) for (let x = y & 2 ? 1 : 0; x < 32; x += 4) R(g, rand() < 0.7 ? '#000' : '#fff', x, y, 2, 1); }); bits(g, o, 70, 0.12, 32); }, 5],
    // shag pile: tufts lit from above, soft clumps
    carpetRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e4ddd2', 0, 0, 64, 64); veil(g, 0.1, () => { for (let i = 0; i < 14; i++) disc(R, g, i & 1 ? '#000' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 4 + (rand() * 7 | 0), 3 + (rand() * 5 | 0)); });
      for (let i = 0; i < 620; i++) { const x = rand() * 64 | 0, y = rand() * 63 | 0; veil(g, 0.24, () => { R(g, '#fff', x, y, 2, 1); R(g, '#000', x, y + 1, 2, 1); }); } }, 9],
    // travertine slabs 40 cm wide at the scale of the house, pale joints, small holes
    stoneRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; for (let y = 0; y < 64; y += 32) for (let x = -(y ? 16 : 0); x < 64; x += 32) { R(g, ['#e9e2d4', '#f1ebdf', '#e2d9c8', '#ece4d2'][rand() * 4 | 0], x, y, 32, 32); veil(g, 0.4, () => { R(g, '#8a7a60', x, y, 32, 1); R(g, '#8a7a60', x, y, 1, 32); }); }
      veil(g, 0.16, () => { for (let i = 0; i < 34; i++) R(g, i % 3 ? '#7a6444' : '#fff', rand() * 58 | 0, rand() * 64 | 0, 4 + rand() * 9 | 0, 1); }); bits(g, o, 130, 0.16); }, 16],
    // parquet: short boards laid across the run of the gallery, uneven tones
    parquetRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; for (let x = 0; x < 64; x += 8) for (let y = -(rand() * 20 | 0); y < 64;) { const l = 18 + (rand() * 16 | 0); R(g, ['#e8dccb', '#f2e8da', '#dccdb8', '#e2d3bd'][rand() * 4 | 0], x, y, 8, l); veil(g, 0.4, () => { R(g, '#2a1408', x, y, 8, 1); R(g, '#2a1408', x, y, 1, l); }); y += l; } bits(g, o, 160, 0.12); }, 12],
    // chequered lino of the kitchen: two values of one tint, worn
    linoRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 32) { R(g, (x ^ y) & 32 ? '#c9cba6' : '#fbf6e6', x, y, 32, 32); veil(g, 0.3, () => { R(g, '#4a4a30', x, y, 32, 1); R(g, '#4a4a30', x, y, 1, 32); }); } bits(g, o, 240, 0.13); }, 16],
    // glass mosaic: 4-pixel tesserae, each its own tone
    mosaicRoomba: () => [64, 64, (g, o) => { const { R, rand } = o; R(g, '#8f8a7c', 0, 0, 64, 64); for (let y = 0; y < 64; y += 5) for (let x = 0; x < 64; x += 5) R(g, ['#f4efe2', '#e6dfcc', '#d3cab2', '#fbf8ee', '#c4b998'][rand() * 5 | 0], x, y, 4, 4); }, 10],
    // chrome: what a tube reflects, read by the slope of the face (the uv of the kit): warm floor, dark horizon, bright room
    chromeRoomba: () => [4, 32, (g, { R }) => { ['#fffaf0', '#f6efe2', '#dcd8d0', '#fffdf6', '#f0ece4', '#cfcac2', '#a49c92', '#5a4c42', '#3c2e26', '#7a5c44', '#b08a66', '#c8a27a', '#a88260', '#86664a', '#6c503a', '#5a4232'].forEach((c, i) => R(g, c, 0, i * 2, 4, 2)); }],
    leafRoomba: () => [32, 32, (g, o) => { o.R(g, '#e8efe0', 0, 0, 32, 32); bits(g, o, 130, 0.26, 32); }, 6],
    grassRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#7f9a4c', 0, 0, 64, 64); veil(g, 0.14, () => { for (let i = 0; i < 16; i++) R(g, i & 1 ? '#c8c860' : '#385a28', rand() * 50 | 0, rand() * 50 | 0, 7 + rand() * 14 | 0, 5 + rand() * 9 | 0); }); bits(g, o, 460, 0.2); }, 40],
    // loudspeaker cloth and grilles
    grilleRoomba: () => [16, 16, (g, { R }) => { R(g, '#4a3426', 0, 0, 16, 16); for (let y = 0; y < 16; y += 2) for (let x = y & 2 ? 1 : 0; x < 16; x += 2) R(g, '#1c100a', x, y, 1, 1); }, 2],

    // ---------- wallpapers: one large original motif each, two or three close tones and one accent ----------
    // lounge: upright rounded lozenges nested in each other, orange and olive on cream
    paperSalonRoomba: () => [96, 96, (g, o) => { const { R } = o; R(g, '#efdcae', 0, 0, 96, 96); for (const [x, y] of [[24, 24], [72, 72]]) { disc(R, g, '#d9742c', x, y, 21, 23); disc(R, g, '#f3e4c0', x, y, 15, 17); disc(R, g, '#8a7a34', x, y, 10, 12); disc(R, g, '#e9a850', x, y, 5, 6); } for (const [x, y] of [[72, 24], [24, 72]]) { disc(R, g, '#d8b877', x, y, 13, 21); disc(R, g, '#efdcae', x, y, 7, 14); } bits(g, o, 260, 0.05, 96); }, 26],
    // dining room: columns of drops, mustard on straw
    paperTableRoomba: () => [64, 96, (g, o) => { const { R } = o; R(g, '#e3bd5c', 0, 0, 64, 96); for (const [x, y] of [[16, 24], [48, 72]]) { disc(R, g, '#c08a22', x, y, 14, 22); disc(R, g, '#efd388', x, y + 3, 9, 16); disc(R, g, '#a85a20', x, y + 8, 5, 8); } for (const [x, y] of [[48, 24], [16, 72]]) disc(R, g, '#d2a23c', x, y, 6, 9); bits(g, o, 200, 0.05, 64, 96); }, 18],
    // kitchen: glazed squares, one in five with a flower
    paperTilesRoomba: () => [80, 80, (g, o) => { const { R, rand, veil } = o; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = i * 16, y = j * 16; R(g, '#f3ecd4', x, y, 16, 16); if ((i + 2 * j) % 5 === 0) { for (const [a, b] of [[8, 4], [8, 12], [4, 8], [12, 8]]) disc(R, g, '#7d8a30', x + a, y + b, 3); disc(R, g, '#e07a28', x + 8, y + 8, 2); } else veil(g, 0.08, () => R(g, rand() < 0.5 ? '#6a6a3a' : '#fff', x, y, 16, 16)); R(g, '#c9c09a', x, y, 16, 1); R(g, '#c9c09a', x, y, 1, 16); } }, 16],
    // suite: large overlapping rounds, burgundy and orange
    paperSuiteRoomba: () => [96, 96, (g, o) => { const { R } = o; R(g, '#b4543a', 0, 0, 96, 96); for (const y of [0, 48, 96]) for (const x of [0, 48, 96]) { disc(R, g, '#83303a', x, y, 22); disc(R, g, '#d8803a', x, y, 15); disc(R, g, '#e9b878', x, y, 7); } bits(g, o, 240, 0.06, 96); }, 28],
    // coffered ceiling: pale acoustic panels in walnut frames
    ceilingRoomba: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#efe4cc', 0, 0, 64, 64); veil(g, 0.12, () => { for (let i = 0; i < 260; i++) R(g, '#4a3420', rand() * 64 | 0, rand() * 64 | 0, 1, 1); }); R(g, '#8a5a38', 0, 0, 64, 4); R(g, '#8a5a38', 0, 0, 4, 64); veil(g, 0.4, () => { R(g, '#2a1408', 0, 4, 64, 1); R(g, '#2a1408', 4, 0, 1, 64); }); }, 24],

    // ---------- the road ----------
    // a dense stair-runner (same settings as roadway: pile, tuft, piping, border): dark pile, tufts across, seams and trodden patches, an edge in two tones. Nothing in its middle
    runnerRoomba: (pile, tuft, piping, border) => [128, 512, (g, o) => { const { R, rand, veil } = o; R(g, pile, 0, 0, 128, 512);
      veil(g, 0.08, () => { for (let i = 0; i < 26; i++) disc(R, g, i & 1 ? '#000' : '#fff', rand() * 128 | 0, rand() * 512 | 0, 9 + (rand() * 16 | 0), 7 + (rand() * 18 | 0)); });
      for (let i = 0; i < 2300; i++) { const x = rand() * 126 | 0, y = rand() * 511 | 0; veil(g, 0.5, () => R(g, i % 3 ? tuft : '#2a120a', x, y, 2 + (rand() * 2 | 0), 1)); }
      veil(g, 0.4, () => { for (let i = 0; i < 80; i++) R(g, i % 4 ? tuft : piping, rand() * 122 | 0, rand() * 510 | 0, 3 + rand() * 3 | 0, 2); }); // flecks: they give the speed
      veil(g, 0.3, () => { for (const y of [0, 190, 338]) R(g, '#1c0c06', 0, y, 128, 2); });
      for (const s of [0, 1]) { const at = (x, w) => s ? 128 - x - w : x; R(g, border, at(3, 5), 0, 5, 512); R(g, piping, at(9, 2), 0, 2, 512); } veil(g, 0.16, () => { for (let i = 0; i < 200; i++) R(g, '#000', rand() < 0.5 ? 3 + rand() * 8 | 0 : 117 + rand() * 8 | 0, rand() * 512 | 0, 2, 1); }); }],
    // the ramps the household laid over its furniture: four pine boards side by side, knots, screws at both ends, and two arrows somebody chalked on them
    boardsRoomba: () => [96, 192, (g, o) => { const { R, rand, veil } = o; for (let i = 0; i < 4; i++) { const x = i * 24, c = ['#d9a866', '#cf9a58', '#e0b274', '#d2a05e'][i]; R(g, c, x, 0, 24, 192); veil(g, 0.2, () => { for (let j = 0; j < 46; j++) R(g, j % 3 ? '#7a4418' : '#fff0c8', x + 1 + rand() * 22 | 0, rand() * 170 | 0, 1, 10 + rand() * 40 | 0); }); for (const [q, r] of [[30 + i * 37, 3], [120 - i * 23, 2]]) { disc(R, g, '#a8703a', x + 6 + i * 3, q, r, r + 2); disc(R, g, '#7a4620', x + 6 + i * 3, q, 1, 2); } R(g, '#5a3418', x, 0, 1, 192); R(g, '#f0cc90', x + 1, 0, 1, 192); for (const u of [5, 17]) for (const v of [5, 185]) { R(g, '#8a8078', x + u, v, 2, 2); R(g, '#e8e0d4', x + u, v, 1, 1); } }
      R(g, '#3a2010', 0, 0, 96, 2); R(g, '#f0cc90', 0, 2, 96, 1); veil(g, 0.72, () => { for (const y0 of [70, 100]) for (let k = 0; k < 26; k++) for (const s of [-1, 1]) if (rand() < 0.86) R(g, '#fffaf0', 48 + s * k - 2, y0 + Math.round(k * 0.7), 4, 3); }); }],
    // corner sign, a printed card of the house (same setting as chevron: flip): burnt orange arrows on ivory, a walnut edge
    signRoomba: flip => [32, 16, (g, { R }) => { if (flip) { g.translate(32, 0); g.scale(-1, 1); } R(g, '#5a3220', 0, 0, 32, 16); R(g, '#fbf0d8', 1, 1, 30, 14); g.fillStyle = '#d2481a'; for (const x of [3, 12, 21]) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 4, 2); g.lineTo(x + 9, 8); g.lineTo(x + 4, 14); g.lineTo(x, 14); g.lineTo(x + 5, 8); g.fill(); } }],
    // the skirting board along the road (drawn like guardrail: left = top): ivory cap, walnut face in lengths of uneven tone
    skirtingRoomba: () => [32, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#5a3220', 0, 0, 32, 128); for (let y = 0; y < 128;) { const l = 24 + (rand() * 20 | 0); veil(g, 0.18, () => R(g, rand() < 0.5 ? '#000' : '#e8a060', 0, y, 32, l)); R(g, '#24100a', 0, y, 32, 1); y += l; }
      veil(g, 0.25, () => { for (let i = 0; i < 60; i++) R(g, '#1c0c06', 6 + rand() * 26 | 0, rand() * 128 | 0, 1, 6 + rand() * 16 | 0); }); R(g, '#f3e6c8', 0, 0, 5, 128); R(g, '#d98a3a', 5, 0, 2, 128); R(g, '#24100a', 7, 0, 1, 128); }],
  });
})();
