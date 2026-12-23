// Textures specific to "givre" (Nuit Blanche): complements the catalogue in textures.js, same conventions. See docs/methods/SCENERY.md.
(() => {
  // soft heap of dabs around (x, y), wrapped on a W x H tile: the mark of every natural surface of the map
  const heap = ({ R, rand }, g, c, x, y, r, n, W, H, flat = 1) => { for (let k = 0; k < n; k++) { const w = 2 + (rand() * r * 0.8 | 0), h = 1 + (rand() * 2.4 | 0), a = (x + (rand() - 0.5) * r * 2 + W * 2 | 0) % W, b = (y + (rand() - 0.5) * r * 2 * flat + H * 2 | 0) % H; R(g, c, a, b, w, h); if (a + w > W) R(g, c, a - W, b, w, h); if (b + h > H) R(g, c, a, b - H, w, h); } };
  // clean road edge of the ice: an uneven line that moves by a pixel or two, never by whole teeth
  const edge = (rand, H, a, b) => { const L = []; let v = (a + b) / 2, k = 0; for (let y = 0; y < H; y++) { if (--k < 0) { k = 9 + rand() * 12; v = Math.max(a, Math.min(b, v + (rand() < 0.5 ? -1 : 1))); } L.push(v | 0); } return L; };
  Object.assign(TEXTURES, {
    // snow of the slopes and drifts: soft blue hollows and pale humps in heaps, a few crystals catching the light
    snowVirgin: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#d6dff2', 0, 0, 128, 128);
      veil(g, 0.3, () => { for (let i = 0; i < 46; i++) heap(o, g, rand() < 0.5 ? '#a9b9dc' : '#f0f5ff', rand() * 128 | 0, rand() * 128 | 0, 5 + rand() * 9, 14, 128, 128, 0.5); });
      veil(g, 0.3, () => { for (let i = 0; i < 150; i++) R(g, rand() < 0.5 ? '#8fa2cc' : '#ffffff', rand() * 126 | 0, rand() * 128 | 0, 1 + (rand() * 3 | 0), 1); });
      for (let i = 0; i < 46; i++) R(g, '#ffffff', rand() * 128 | 0, rand() * 128 | 0, 1, 1);
    }, 10],
    // wall of snow cut by the plough (drawn like capWall: left of the texture = top): a white lip, then the layers of the winter, uneven and broken, darker towards the road
    snowWallGivre: (cap, face, joint) => [64, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, face, 0, 0, 64, 128); veil(g, 0.4, () => { for (let i = 0; i < 34; i++) heap(o, g, rand() < 0.5 ? joint : cap, 8 + rand() * 50 | 0, rand() * 128 | 0, 4 + rand() * 4, 9, 64, 128, 2); });
      for (const x of [15, 24, 35, 44]) { let a = x; veil(g, 0.5, () => { for (let y = 0; y < 128; y += 3) { if (rand() < 0.4) a = Math.max(x - 2, Math.min(x + 2, a + (rand() < 0.5 ? -1 : 1))); if (rand() < 0.7) R(g, joint, a, y, 1, 3); if (rand() < 0.35) R(g, cap, a + 1, y, 1, 3); } }); }
      veil(g, 0.3, () => R(g, joint, 50, 0, 14, 128)); let e = 6; for (let y = 0; y < 128; y += 2) { if (rand() < 0.4) e = Math.max(4, Math.min(8, e + (rand() < 0.5 ? -1 : 1))); R(g, cap, 0, y, e, 2); veil(g, 0.5, () => R(g, joint, e, y, 1, 2)); }
    }],
    // packed snow of the roadway, same settings as roadway: grey-blue, ploughed clean, small discrete flecks of ice and grit that give the speed, two soft wheel tracks, a pale ploughed edge. No patch, no crack: nothing here may look like the ice
    roadGivre: (base, pale, line, dash) => [128, 512, (g, { R, rand, veil }) => {
      R(g, base, 0, 0, 128, 512);
      veil(g, 0.1, () => { for (const x of [30, 78]) for (let y = 0; y < 512; y += 8) R(g, '#1c2a4a', x + (rand() * 3 | 0), y, 18, 8); });
      veil(g, 0.5, () => { for (let i = 0; i < 620; i++) R(g, pale, 10 + rand() * 106 | 0, rand() * 510 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); });
      veil(g, 0.3, () => { for (let i = 0; i < 520; i++) R(g, '#3c4c70', 10 + rand() * 106 | 0, rand() * 510 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); });
      veil(g, 0.75, () => { for (let i = 0; i < 80; i++) R(g, line, 12 + rand() * 102 | 0, rand() * 510 | 0, 1, 1 + (rand() * 2 | 0)); });
      R(g, line, 9, 0, 4, 512); R(g, line, 115, 0, 4, 512); R(g, dash, 0, 0, 9, 512); R(g, dash, 119, 0, 9, 512); // snow left by the blade along the walls
      veil(g, 0.4, () => { for (let i = 0; i < 260; i++) { const x = rand() * 8 | 0, y = rand() * 510 | 0; R(g, rand() < 0.5 ? '#a4b4d4' : '#ffffff', i & 1 ? x : 127 - x, y, 1 + (rand() * 2 | 0), 1 + (rand() * 3 | 0)); } });
      for (let y = 0; y < 512; y += 128) veil(g, 0.42, () => R(g, line, 63, y, 2, 44)); // centre dashes showing through
    }],
    // vivid ice on the roadway (14 m wide, 9 pixels per meter, 8 along the length): the calmest surface of the image, an almost plain glacier blue
    // (grain drawn along the road at a few percent contrast), polished reflections and cracks as a light veil, a rim of white frost along its edges and at its start.
    // The alpha does double duty: 0 = no ice (pixel discarded by alphaTest), 0.8 = ice, slightly glossy under dynamic light (brighter, it reflects the sky and blends from afar with the snow).
    // end = 1: the last 10 metres of a plate, in long rounded tongues toward the bottom of the texture
    iceVivid: tip => [128, tip ? 160 : 512, (g, o) => {
      const { R, rand, veil } = o, W = 128, H = tip ? 160 : 512; R(g, '#3a74ac', 0, 0, W, H);
      for (let i = 0; i < H * 6; i++) R(g, rand() < 0.5 ? '#3670a7' : '#3f79b1', rand() * W | 0, rand() * H | 0, 1, 4 + (rand() * 24 | 0)); // fine grain, drawn along the road
      veil(g, 0.22, () => { for (let i = 0; i < H / 6; i++) R(g, '#cfeaff', rand() * W | 0, rand() * H | 0, 1, 20 + (rand() * 60 | 0)); }); // polished reflections, long and thin
      veil(g, 0.3, () => { for (let i = 0; i < H / 24; i++) { let x = 12 + rand() * 104 | 0, y = rand() * H | 0; for (let k = 0; k < 52; k++) { R(g, '#eef8ff', x, y, 1, 1); if (rand() < 0.5) x += rand() < 0.5 ? -1 : 1; y = (y + 1) % H; } } }); // fissures
      veil(g, 0.2, () => { for (let i = 0; i < H / 4; i++) R(g, '#f2f8ff', rand() * (W - 2) | 0, rand() * H | 0, 2, 1); }); // hoar frost
      const l = edge(rand, H, 2, 8), r = edge(rand, H, 2, 8), ph = rand() * 6, low = x => 96 + 30 * Math.sin(x * 0.19 + ph) + 17 * Math.sin(x * 0.43 + ph * 2) | 0;
      veil(g, 0.7, () => { for (let y = 0; y < H; y++) { R(g, '#eaf4ff', l[y], y, 2, 1); R(g, '#eaf4ff', W - r[y] - 2, y, 2, 1); } if (tip) for (let x = 0; x < W; x++) R(g, '#eaf4ff', x, low(x) - 5, 1, 5); });
      const cut = c => { g.fillStyle = c; for (let y = 0; y < H; y++) { g.fillRect(0, y, l[y], 1); g.fillRect(W - r[y], y, r[y], 1); } if (tip) for (let x = 0; x < W; x++) g.fillRect(x, low(x), 1, H); };
      cut('#eaf4ff'); g.globalCompositeOperation = 'destination-out'; // white under the cut, and a trace of it left: fully erased pixels are black, and would ring the ice with dark dashes
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, W, H); cut('rgba(0,0,0,.96)');
      g.globalCompositeOperation = 'source-over';
    }],
    // ice of the lake around the road: grey-green and pale, swept snow in patches, pressure cracks. Kept far from the blue of the plates one drives on
    lakeGivre: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#7f9cba', 0, 0, 128, 128);
      veil(g, 0.35, () => { for (let i = 0; i < 26; i++) heap(o, g, rand() < 0.5 ? '#6484a6' : '#9bb6cf', rand() * 128 | 0, rand() * 128 | 0, 9 + rand() * 9, 16, 128, 128); });
      veil(g, 0.75, () => { for (let i = 0; i < 13; i++) heap(o, g, '#d2ddf0', rand() * 128 | 0, rand() * 128 | 0, 5 + rand() * 9, 20, 128, 128, 0.5); });
      veil(g, 0.7, () => { for (let i = 0; i < 6; i++) { let x = rand() * 128, y = rand() * 128, a = rand() * 6.3; for (let k = 0; k < 54; k++) { R(g, '#e6f2ff', (x + 256 | 0) % 128, (y + 256 | 0) % 128, 1, 1); if (rand() < 0.1) a += rand() - 0.5; x += Math.cos(a); y += Math.sin(a); } } });
    }, 10],
    // floor of the wood: snow in the shade, needles and twigs fallen from the boughs, tracks
    floorGivre: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#a5b5d6', 0, 0, 128, 128);
      veil(g, 0.4, () => { for (let i = 0; i < 40; i++) heap(o, g, rand() < 0.6 ? '#8496c0' : '#c6d2ea', rand() * 128 | 0, rand() * 128 | 0, 5 + rand() * 9, 14, 128, 128, 0.6); });
      veil(g, 0.55, () => { for (let i = 0; i < 230; i++) R(g, rand() < 0.6 ? '#4a5a70' : '#5e5468', rand() * 126 | 0, rand() * 128 | 0, 1 + (rand() * 3 | 0), 1); });
    }, 10],
    // everything small or alive (trees, animals, people, painted things): a neutral dab texture, the colour is in the vertices
    natureGivre: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#dcdcdc', 0, 0, 64, 64);
      veil(g, 0.26, () => { for (let i = 0; i < 400; i++) R(g, rand() < 0.5 ? '#5a5a5a' : '#ffffff', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }); }, 4],
    // painted metal and boards, to be tinted: almost plain, a few scratches
    paintGivre: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#ececec', 0, 0, 32, 32); veil(g, 0.2, () => { for (let i = 0; i < 46; i++) R(g, rand() < 0.6 ? '#4a4a55' : '#ffffff', rand() * 32 | 0, rand() * 32 | 0, 1 + (rand() * 3 | 0), 1); }); }, 4],
    // log wall, to be tinted: round logs 0.25 m thick laid one on the other, cracks in the wood, frost caught in the joints; 4 m per tile
    logsGivre: () => [64, 64, (g, { R, rand, veil }) => { for (let y = 0; y < 64; y += 4) { const k = rand(); R(g, k < 0.4 ? '#b08a68' : k < 0.7 ? '#a07c5c' : '#bc9672', 0, y, 64, 4); R(g, '#4a3424', 0, y + 3, 64, 1); veil(g, 0.35, () => { R(g, '#f0d8b8', 0, y, 64, 1); for (let i = 0; i < 5; i++) R(g, '#3a2818', rand() * 60 | 0, y + 1 + (rand() * 2 | 0), 3 + (rand() * 9 | 0), 1); }); }
      veil(g, 0.5, () => { for (let i = 0; i < 26; i++) R(g, '#d8e4f6', rand() * 62 | 0, (rand() * 16 | 0) * 4 + 3, 2 + (rand() * 4 | 0), 1); }); }, 4],
    // upright boards of gables, doors and barns, to be tinted; 4 m per tile
    planksGivre: () => [64, 64, (g, { R, rand, veil }) => { for (let x = 0; x < 64; x += 4) { const k = rand(); R(g, k < 0.4 ? '#b8967a' : k < 0.7 ? '#a68468' : '#c4a488', x, 0, 4, 64); R(g, '#54402f', x + 3, 0, 1, 64); veil(g, 0.35, () => { for (let i = 0; i < 4; i++) R(g, '#4a3626', x + (rand() * 2 | 0), rand() * 60 | 0, 1, 4 + (rand() * 14 | 0)); }); } }, 4],
    // wooden shingles of the church and stave roofs, to be tinted; 4 m per tile
    shinglesGivre: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#8c8c94', 0, 0, 64, 64); for (let y = 0, r = 0; y < 64; y += 5, r++) for (let x = (r & 1) * -3; x < 64; x += 6) { R(g, ['#7a7a84', '#9a9aa2', '#a8a8b0'][rand() * 3 | 0], x, y, 5, 4); R(g, '#4a4a54', x, y + 4, 6, 1); } veil(g, 0.5, () => { for (let i = 0; i < 40; i++) R(g, '#e4ecfa', rand() * 60 | 0, rand() * 64 | 0, 2 + (rand() * 3 | 0), 1); }); }, 4],
    // masonry of the plinths, the church and the refuge, to be tinted: uneven courses of split stone, frost in the joints; 4 m per tile
    masonryGivre: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#6c7484', 0, 0, 64, 64); for (let y = 0; y < 64;) { const h = Math.min(64 - y, 5 + (rand() * 4 | 0)); for (let x = -(rand() * 6 | 0); x < 64;) { const w = 6 + (rand() * 9 | 0); R(g, ['#b4b6bc', '#a2a5ae', '#c2c2c4', '#969aa6'][rand() * 4 | 0], x, y, w - 1, h - 1); veil(g, 0.4, () => R(g, '#eef2fa', x, y, w - 1, 1)); x += w; } y += h; } }, 4],
    // mountain rock under the frost: broad tilted planes of blue-grey, long broken cracks, rime caught on the edges. No courses: it must never look built; 8 m per tile
    rocGivre: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#68748c', 0, 0, 64, 64);
      veil(g, 0.4, () => { for (let i = 0; i < 26; i++) heap(o, g, ['#525e78', '#7f8ca8', '#5c6884'][rand() * 3 | 0], rand() * 64 | 0, rand() * 64 | 0, 5 + rand() * 8, 12, 64, 64); });
      for (let i = 0; i < 9; i++) { let x = rand() * 64, y = rand() * 64; const k = 0.35 + rand() * 0.9, n = 14 + rand() * 26; for (let j = 0; j < n; j++) { const a = (x + 128 | 0) % 64, b = (y + 128 | 0) % 64; veil(g, 0.75, () => R(g, '#39435a', a, b, 1, 2)); if (rand() < 0.4) veil(g, 0.6, () => R(g, '#c8d6ee', a + 1, b, 1, 1)); y += 1; x += (rand() - 0.35) * k * 2; } }
      veil(g, 0.55, () => { for (let i = 0; i < 40; i++) R(g, '#d4e0f4', rand() * 61 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1); }); }, 8],
    // frozen water: pipes of ice of uneven width drawn down the fall, milky and blue; 6 m per tile
    fallGivre: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#9cc6e8', 0, 0, 64, 64); for (let x = 0; x < 64;) { const w = 2 + (rand() * 6 | 0); R(g, ['#8ab8e0', '#a8d0ee', '#b8dcf4', '#7eaed8'][rand() * 4 | 0], x, 0, w, 64); veil(g, 0.6, () => R(g, '#e8f6ff', x, 0, 1, 64)); x += w; }
      veil(g, 0.5, () => { for (let i = 0; i < 90; i++) R(g, rand() < 0.5 ? '#f4fbff' : '#5e92c4', rand() * 63 | 0, rand() * 60 | 0, 1 + (rand() * 2 | 0), 2 + (rand() * 7 | 0)); }); }, 6],
    // flanks of the mountains, 260 m per tile, to be tinted (rock, snow and glacier): broad dabs that follow no line
    flankGivre: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#d0d0d0', 0, 0, 64, 64); veil(g, 0.3, () => { for (let i = 0; i < 44; i++) heap(o, g, rand() < 0.55 ? '#6a6a6a' : '#ffffff', rand() * 64 | 0, rand() * 64 | 0, 3 + rand() * 6, 8, 64, 64, 0.8); }); }, 260],
    // one lit window: warm panes behind a cross bar, curtains drawn aside, a lamp inside
    paneGivre: () => [24, 24, (g, { R, veil }) => { R(g, '#ffc468', 0, 0, 24, 24); R(g, '#ffe2a0', 7, 5, 10, 10); R(g, '#fff4d0', 10, 7, 4, 4); R(g, '#e8963c', 0, 18, 24, 6); for (const x of [0, 19]) { R(g, '#d86a3c', x, 0, 5, 24); veil(g, 0.4, () => R(g, '#7a2a1a', x + 2, 0, 1, 24)); }
      R(g, '#4a2e1c', 11, 0, 2, 24); R(g, '#4a2e1c', 0, 10, 24, 2); }],
  });
})();
