// Textures specific to "volcan": completes the textures.js catalogue (same conventions: 8 px per metre, a base tone, grain, joints, wear; `rand` only).
// These are the shared materials of the map: each one serves several asset families, so each tint is one draw pass for the whole map.
// Ground and rock textures carry no line and no direction (docs/ART-STYLE.md): on a slope the terrain stretches them, and any stripe becomes a band across the whole flank.
(() => {
  const blots = (g, { R, rand, veil }, n, a, dark, pale, s = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) { const w = 3 + (rand() * 9 | 0); R(g, i & 1 ? dark : pale, rand() * (s - w) | 0, rand() * (s - w) | 0, w, 2 + (rand() * 7 | 0)); } });
  const dabs = (g, { R, rand, veil }, n, a, cs, w = 2, ht = 1, s = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, cs[rand() * cs.length | 0], rand() * (s - 1) | 0, rand() * (s - 1) | 0, 1 + (rand() * w | 0), 1 + (rand() * ht | 0)); }); // short touches scattered over the tile
  Object.assign(TEXTURES, {
    // bare ground of old ash and lava gravel, c = its tint: broken lapilli in three tones, rusty and pale stones, a few black pits; 8 m per tile
    solVolcan: (c = '#4a4744') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64); blots(g, o, 14, 0.14, '#0e0c0a', '#fff'); dabs(g, o, 150, 0.34, ['#1a1816', '#6d675e', '#2c2826', '#80786c']);
      dabs(g, o, 26, 0.5, ['#6a3a2a', '#8d8578', '#56493f'], 3, 2); dabs(g, o, 60, 0.5, ['#100f0e'], 2, 1); }, 8],
    // grass of the farmland and the low slopes, c = its tint: short dabs in four greens, straw tussocks, darker hollows, flecks of clover and buttercup, a few stones; no line, no direction; 8 m per tile
    herbeVolcan: (c = '#41633a') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64); blots(g, o, 34, 0.2, '#1f3a20', '#86a350'); dabs(g, o, 420, 0.42, ['#2c4a28', '#5d8240', '#76964a', '#35562f'], 2, 1);
      dabs(g, o, 60, 0.5, ['#a89a52', '#8a7c40'], 2, 2); dabs(g, o, 46, 0.6, ['#1e3419'], 3, 1); dabs(g, o, 14, 0.7, ['#e8e6c8', '#f0d44a'], 1, 1); dabs(g, o, 6, 0.7, ['#6a6862'], 2, 1); }, 8],
    // moss, heath and lichen of the highland, c = its grey-green: cushions with a lit top and a dark foot, brown heath, pale and orange lichen, black lava showing in the gaps; 8 m per tile
    lichenVolcan: (c = '#5f664f') => [64, 64, (g, o) => { const { R, rand, veil } = o, wrap = (x, y, w, ht, k) => { for (const dx of [0, -64]) for (const dy of [0, -64]) R(g, k, x + dx, y + dy, w, ht); }; R(g, c, 0, 0, 64, 64); blots(g, o, 26, 0.2, '#262d22', '#98a176');
      for (let i = 0; i < 34; i++) { const x = rand() * 64 | 0, y = rand() * 64 | 0, w = 4 + (rand() * 6 | 0), ht = 3 + (rand() * 3 | 0), k = ['#6f7a4c', '#7f8a58', '#66704a', '#75683f'][rand() * 4 | 0]; veil(g, 0.7, () => wrap(x, y + ht - 1, w, 2, '#23281d')); veil(g, 0.75, () => wrap(x, y, w, ht, k)); veil(g, 0.35, () => wrap(x + 1, y, w - 2, 1, '#d2d8ae')); }
      dabs(g, o, 170, 0.36, ['#2a3124', '#8d9868', '#4c5540'], 2, 1); dabs(g, o, 26, 0.65, ['#17181a', '#24252a'], 3, 2); dabs(g, o, 16, 0.6, ['#c9cdb4', '#c9cdb4', '#c98f3a'], 2, 1); }, 8],
    // stone of the small things (outcrops, columns, crust, scoria), neutral, tinted by the vertices: broken blocks of uneven tone, short cracks in every direction, pits; 8 m per tile
    rocheVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#d6d6d4', 0, 0, 64, 64); blots(g, o, 26, 0.13, '#000', '#fff'); dabs(g, o, 230, 0.3, ['#8a8a8a', '#ffffff', '#6a6a6c', '#b4b4b0'], 3, 1);
      veil(g, 0.4, () => { for (let i = 0; i < 26; i++) rand() < 0.5 ? R(g, '#1a1a1c', rand() * 58 | 0, rand() * 63 | 0, 2 + (rand() * 4 | 0), 1) : R(g, '#1a1a1c', rand() * 63 | 0, rand() * 58 | 0, 1, 2 + (rand() * 4 | 0)); }); }, 8],
    // the steep faces of the terrain (cone, cuttings, shore cliffs), laid against the face: stacked flows of columnar basalt, each a different height, its columns broken at uneven levels, a rubble ledge with a little moss between two flows,
    // here and there the red bed baked under a flow; 10 m per tile, x across the face, y up
    falaiseVolcan: (c = '#3a3c42') => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 128, 128); let y = 0; for (const ht of [46, 30, 52]) {
        for (let x = 0; x < 128;) { const w = 5 + (rand() * 7 | 0); for (let q = y + (rand() * 6 | 0); q < y + ht;) { const l = 5 + (rand() * 15 | 0), t = rand(), e = Math.min(l, y + ht - q); veil(g, 0.05 + t * 0.13, () => R(g, t < 0.5 ? '#000' : '#cfd4dc', x, q, w, e)); if (rand() < 0.55) veil(g, 0.3, () => R(g, '#0c0d10', x + w - 1, q, 1, e)); if (rand() < 0.6) veil(g, 0.32, () => R(g, '#0c0d10', x, q + e - 1, w, 1)); q += l; } x += w; } // each length of column has its own tone: long unbroken joints read as corrugated sheet
        const yl = y + ht; for (let x = 0; x < 128;) { const w = 3 + (rand() * 8 | 0), h = 2 + (rand() * 4 | 0); veil(g, 0.75, () => R(g, ['#23242a', '#5c5f66', '#4c4f56', ht === 30 ? '#6e4034' : '#4a4d44', '#5d6647'][rand() * 5 | 0], x, yl - h, w, h)); x += w; } y = yl; }
      dabs(g, o, 260, 0.16, ['#000', '#c8ccd4'], 2, 1, 128); }, 10],
    // old snow, c = its white: faint grey hollows (never blue: on a steep face they stretched into blue patches), a little wind-blown grit; 8 m per tile
    neigeVolcan: (c = '#eef2f4') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64); blots(g, o, 16, 0.1, '#b9bcba', '#fff');
      veil(g, 0.25, () => { for (let i = 0; i < 26; i++) R(g, '#5a6068', rand() * 63 | 0, rand() * 63 | 0, 1, 1); }); }, 8],
    // what is soft (turf, moss, tussocks, scrub, fleece, nets, hay), neutral, tinted by the vertices: dabs of 1 to 3 px; 4 m per tile
    douxVolcan: () => [64, 64, (g, o) => { const { R } = o; R(g, '#d8d8d0', 0, 0, 64, 64); dabs(g, o, 420, 0.75, ['#a6a89a', '#f4f6e6', '#c0c2b2', '#ffffff', '#8e9084'], 3, 2); dabs(g, o, 90, 0.5, ['#5e6056'], 2, 1); }, 4],
    // painted metal, cloth, glass, skin: almost plain, light wear, tinted by the vertices; 4 m per tile
    peintVolcan: () => [32, 32, (g, o) => { const { R } = o; R(g, '#f2f2ee', 0, 0, 32, 32); dabs(g, o, 60, 0.13, ['#000', '#000', '#fff'], 3, 1, 32); }, 4],
    // surface of the lava lake (emissive): plates of crust 3 to 8 m across on about half of the molten surface, a few hotter openings; 16 m per tile
    laveVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#ff8a1e', 0, 0, 64, 64);
      veil(g, 0.6, () => { for (let i = 0; i < 10; i++) R(g, '#ffd060', rand() * 56 | 0, rand() * 56 | 0, 3 + rand() * 6 | 0, 2 + rand() * 4 | 0); });
      for (let y = 0; y < 64;) { const ht = 9 + (rand() * 12 | 0); for (let x = (rand() * 6 | 0) - 6; x < 64;) { const w = 10 + (rand() * 18 | 0); if (rand() < 0.55) R(g, rand() < 0.3 ? '#5a2010' : '#2a1410', x + 1, y + 1, w - 2, ht - 2); x += w; } y += ht; }
      veil(g, 0.4, () => { for (let i = 0; i < 24; i++) R(g, '#140a08', rand() * 62 | 0, rand() * 62 | 0, 2 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }); }, 16],
    // corrugated siding of the houses, sheds, roofs and containers, tinted by the vertices: a rib every 25 cm (a lit and a shaded flank), sheets lapped at uneven heights, a few bleached or rust-spotted sheets; ribs run up the wall and down the roof; 4 m per tile
    bardageVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e4e4e0', 0, 0, 64, 64); for (let x = 0; x < 64; x += 16) for (let y = -(rand() * 20 | 0); y < 64;) { const ht = 26 + (rand() * 12 | 0); veil(g, rand() * 0.13, () => R(g, rand() < 0.6 ? '#000' : '#fff', x, y, 16, ht)); veil(g, 0.3, () => R(g, '#000', x, y, 16, 1)); y += ht; }
      for (let x = 0; x < 64; x += 4) { veil(g, 0.3, () => R(g, '#000', x + 3, 0, 1, 64)); veil(g, 0.13, () => R(g, '#000', x + 2, 0, 1, 64)); veil(g, 0.4, () => R(g, '#fff', x, 0, 1, 64)); }
      dabs(g, o, 12, 0.4, ['#8a5a40'], 1, 2); dabs(g, o, 60, 0.1, ['#000', '#fff'], 2, 1); }, 4],
    // dry-stone work, tinted by the vertices: flat stones 25 to 70 cm long, no course runs straight through, joints a shade darker than the stones (never a black net), lichen; 4 m per tile
    pierreVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#6c6c6a', 0, 0, 64, 64); for (let y = 0; y < 64; y += 5) for (let x = -(rand() * 8 | 0); x < 64;) { const w = 4 + (rand() * 8 | 0), dy = rand() * 3 | 0, ht = 4 + (rand() * 3 | 0), k = 178 + (rand() * 60 | 0); R(g, `rgb(${k},${k},${k - 3})`, x, y + dy - 1, w - 1, ht); veil(g, 0.4, () => R(g, '#fff', x, y + dy - 1, w - 1, 1)); x += w; }
      dabs(g, o, 26, 0.45, ['#aeb58e', '#d8d6c4'], 3, 2); dabs(g, o, 90, 0.18, ['#000', '#fff'], 2, 1); }, 4],
    // the road's own dry-stone wall (scenery-volcan.js, h.guardM): a strip, x = height (0 = the top), y = along the road (4 m per tile). A continuous pale capping course, then flat stones 0.3 to 0.8 m long in uneven courses, joints a shade darker
    murRouteVolcan: () => [32, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#3c3c3e', 0, 0, 32, 128); for (let x = 5; x < 32; x += 5) for (let y = -(rand() * 12 | 0); y < 128;) { const w = 8 + (rand() * 14 | 0); R(g, ['#6f6c66', '#7b776f', '#666460', '#84807a'][rand() * 4 | 0], x, y, 5 - (rand() * 2 | 0), w - 1); veil(g, 0.3, () => R(g, '#c8c4b8', x, y, 1, w - 1)); y += w; }
      R(g, '#b9b4a6', 0, 0, 5, 128); veil(g, 0.55, () => R(g, '#1c1c1e', 5, 0, 1, 128)); dabs(g, o, 26, 0.25, ['#7f7b70', '#e4e0d2'], 1, 5, 5); for (let y = 6; y < 128; y += 14 + (rand() * 12 | 0)) veil(g, 0.3, () => R(g, '#3a3834', 0, y, 5, 1)); veil(g, 0.5, () => { for (let i = 0; i < 14; i++) R(g, '#76804e', 6 + rand() * 24 | 0, rand() * 124 | 0, 2, 2 + (rand() * 3 | 0)); }); }],
    // the northern sea, seen from above: dark cold blue, short pale wave marks without a common direction, darker patches; 64 m per tile
    merVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#1d4a68', 0, 0, 64, 64); blots(g, o, 12, 0.14, '#0a2238', '#3a7898');
      veil(g, 0.2, () => { for (let i = 0; i < 70; i++) R(g, '#c8dfe8', rand() * 60 | 0, rand() * 63 | 0, 2 + (rand() * 4 | 0), 1); }); }, 64],
    // foam where the sea breaks (scenery-volcan-vie.js). An opacity map, white = foam, black = clear water (used as alphaMap: a see-through drawing would darken as it shrinks with distance):
    // the lower half of the tile (the rock side) is full foam with a few thinner streaks, its edge broken, then flecks thinning out toward the top (the open sea); 16 m per tile along the shore
    ecumeVolcan: () => [64, 16, (g, o) => { const { R, rand } = o; R(g, '#000', 0, 0, 64, 16); R(g, '#fff', 0, 8, 64, 8); for (let x = 0; x < 64;) { const w = 2 + (rand() * 5 | 0); R(g, '#fff', x, 8 - (rand() * 6 | 0), w, 6); x += w; }
      for (let i = 0; i < 40; i++) R(g, '#fff', rand() * 62 | 0, rand() * 6 | 0, 1 + (rand() * 3 | 0), 1); for (let i = 0; i < 26; i++) R(g, '#9a9a9a', rand() * 60 | 0, 9 + (rand() * 6 | 0), 2 + (rand() * 4 | 0), 1); }],
    // one soft puff of cloud, an opacity map: seven overlapping rounds with no edge, nothing at the border of the drawing
    bouffeeVolcan: () => [64, 64, (g, o) => { o.R(g, '#000', 0, 0, 64, 64); for (const [x, y, r, a] of [[32, 34, 28, 0.6], [20, 38, 18, 0.45], [44, 37, 18, 0.45], [30, 24, 17, 0.4], [40, 28, 14, 0.35], [15, 42, 12, 0.3], [50, 42, 12, 0.3]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } }],
    // falling water: long uneven streaks of white over blue-grey, the tile wraps downward
    chuteVolcan: () => [64, 128, (g, o) => { const { R, rand } = o; R(g, '#a9bcc6', 0, 0, 64, 128); for (let i = 0; i < 90; i++) { const x = rand() * 64 | 0, y = rand() * 128 | 0, l = 20 + (rand() * 60 | 0), w = 1 + (rand() * 3 | 0), c = ['#ffffff', '#e6eff2', '#c6d5dc', '#8ba2ae'][rand() * 4 | 0]; R(g, c, x, y, w, l); R(g, c, x, y - 128, w, l); } }],
    // broken cloud seen from below (scenery-volcan-vie.js), an opacity map like ecumeVolcan: banks of rounded puffs summed into one height field, read in six steps from a thin torn fringe to a full body; about a third of the sky covered, the tile wraps
    nuagesVolcan: (v = 0) => [256, 256, (g, { rand }) => { const W = 256, F = new Float32Array(W * W), im = g.createImageData(W, W), puff = (cx, cy, rx, ry, k) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (q < 1) F[(y + W * 4) % W * W + (x + W * 4) % W] += (1 - q) ** 2 * k; } };
      for (let i = 0; i < 9 + v * 3; i++) { const x = rand() * W, y = rand() * W, l = 34 + rand() * 44; for (let k = 0; k < 26; k++) { const t = rand() * 2 - 1, r = (1 - t * t * 0.7) * (8 + rand() * 16); puff(x + t * l, y + (rand() - 0.5) * 26 * (1 - t * t), r * 1.5, r, 0.55); } }
      for (let i = 0; i < 900; i++) puff(rand() * W, rand() * W, 2 + rand() * 7, 1.5 + rand() * 4, i % 2 ? 0.2 : -0.3); // the edges fray
      for (let i = 0; i < W * W; i++) { const a = Math.max(0, Math.min(1, (F[i] - 0.34) / 0.95)), q = Math.ceil(a * 6) / 6, c = q * 236; im.data.set([c, c, c, 255], i * 4); } g.putImageData(im, 0, 0); }],
    // concrete and paving, tinted by the vertices: slabs of 2 to 4 m with uneven tone, stains, chipped joints; 8 m per tile
    betonVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#dedcd4', 0, 0, 64, 64); for (let y = 0; y < 64; y += 16) for (let x = (y & 16) - 16; x < 64; x += 32) { veil(g, 0.05 + rand() * 0.1, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 32, 16)); veil(g, 0.3, () => { R(g, '#1a1816', x, y, 32, 1); R(g, '#1a1816', x, y, 1, 16); }); }
      blots(g, o, 12, 0.1, '#3a3028', '#fff'); dabs(g, o, 180, 0.16, ['#000', '#fff', '#5a4a3a'], 2, 1); }, 8],
    // weathered planks, tinted by the vertices: boards 25 cm wide with uneven tone, butt joints, knots; 4 m per tile
    boisVolcan: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#dcdad4', 0, 0, 64, 64); for (let y = 0; y < 64; y += 4) { veil(g, 0.05 + rand() * 0.16, () => R(g, rand() < 0.6 ? '#000' : '#fff', 0, y, 64, 4)); veil(g, 0.5, () => { R(g, '#1c140c', 0, y, 64, 1); R(g, '#1c140c', rand() * 62 | 0, y, 1, 4); }); }
      dabs(g, o, 60, 0.3, ['#3a2c1e', '#fff'], 4, 1); }, 4],
  });
})();
