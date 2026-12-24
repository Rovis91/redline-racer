// Textures specific to "piliers" (Sky Pillars): completes the textures.js catalogue (same conventions: 8 px per metre, a base tone, grain, joints, wear; `rand` only). See docs/ASSET-GENERATION.md.
// These are the shared materials of the map (docs/proposals/sky-pillars/AMBIANCE-V2.html): each one is used by several asset families, so each tint is one draw pass for the whole map.
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.18, S = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * S | 0, rand() * S | 0, 1 + (rand() * 2 | 0), 1); });
  Object.assign(TEXTURES, {
    // quartz sandstone on the face of a column, neutral (the material tints it), 16 m per tile, v = altitude: long vertical joints of uneven length, tall strips of uneven tone, a few short bedding cracks, runs of damp and lichen,
    // tufts holding on small ledges. Nothing crosses the whole tile: no drum, no ruled line. m = moss (0 to 1)
    gresPiliers: (m = 1) => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#dcdcd4', 0, 0, 64, 64);
      veil(g, 0.1, () => { for (let x = 0; x < 64;) { const w = 3 + (rand() * 9 | 0); for (let y = -(rand() * 20 | 0); y < 64;) { const l = 14 + (rand() * 40 | 0); R(g, rand() < 0.5 ? '#000' : '#fff', x, y, w, l); y += l; } x += w; } });
      veil(g, 0.13, () => { for (let i = 0; i < 26; i++) R(g, i % 3 ? '#b8854e' : '#5a6a66', rand() * 60 | 0, rand() * 60 | 0, 3 + (rand() * 6 | 0), 6 + (rand() * 16 | 0)); }); // iron ochre and grey patches, taller than wide
      veil(g, 0.42, () => { for (let i = 0; i < 9; i++) { let x = rand() * 62 | 0; const y = rand() * 64 | 0, l = 14 + (rand() * 34 | 0); for (let k = 0; k < l; k += 5) { R(g, '#26302a', x, (y + k) % 64, 1, 5); if (rand() < 0.25) x += rand() < 0.5 ? 1 : -1; } } });
      veil(g, 0.2, () => { for (let i = 0; i < 9; i++) R(g, '#fff', rand() * 62 | 0, rand() * 44 | 0, 1, 8 + (rand() * 18 | 0)); });
      veil(g, 0.32, () => { for (let i = 0; i < 13; i++) { const x = rand() * 54 | 0, y = rand() * 64 | 0, w = 4 + (rand() * 9 | 0); R(g, '#26302a', x, y, w, 1); R(g, '#fff', x, (y + 1) % 64, w - 1, 1); } });
      veil(g, 0.6 * m, () => { for (let i = 0; i < 11; i++) { const x = rand() * 58 | 0, y = rand() * 58 | 0, w = 2 + (rand() * 5 | 0); R(g, '#4a7048', x, y, w, 2); R(g, '#86b06a', x, y, w - 1, 1); for (let d = x; d < x + w; d += 2) R(g, '#4a7048', d, y + 2, 1, 1 + (rand() * 4 | 0)); } });
      grain(g, o, 260, 0.13); }, 16],
    // the same rock on the steep ground of the terrain, c = its tint
    rochePiliers: (c = '#8e8f7c') => { const [w, ht, draw] = TEXTURES.gresPiliers(0.6); return [w, ht, (g, o) => { draw(g, o); g.globalCompositeOperation = 'multiply'; o.R(g, c, 0, 0, w, ht); g.globalCompositeOperation = 'source-over'; }, 16]; },
    // a whole far pillar on one tile (aiguilleLointainePiliers: u = once round, v = foot to summit). From the top: a ragged wooded cap, tall columns of uneven tone parted by dark joints with a lit lip, short ledges carrying a green line,
    // trees clinging to the faces (a dark mass, a lit top), and the mist of the sea of clouds over the lower third. Pale base tone: each instance multiplies it by its own tint
    lointainPiliers: () => [128, 128, (g, o) => { const { R, rand, veil } = o, GR = ['#2c5238', '#3f6f48', '#6fa860']; R(g, '#b4b6a6', 0, 0, 128, 128);
      for (let x = 0; x < 128;) { const w = 5 + (rand() * 9 | 0), y = rand() < 0.4 ? 10 + (rand() * 40 | 0) : 0; veil(g, 0.16, () => R(g, ['#000', '#fff', '#c88a4a', '#5a7078'][rand() * 4 | 0], x, y, w, 128)); veil(g, 0.55, () => R(g, '#22322e', x, y + (rand() * 14 | 0), 1 + (rand() * 2 | 0), 60 + (rand() * 60 | 0))); veil(g, 0.3, () => R(g, '#fff', x + 2, y + 4, 1, 40 + (rand() * 50 | 0))); x += w; }
      veil(g, 0.12, () => { for (let i = 0; i < 60; i++) R(g, i & 1 ? '#000' : '#fff', rand() * 124 | 0, rand() * 120 | 0, 3 + (rand() * 5 | 0), 6 + (rand() * 14 | 0)); });
      const tree = (x, y) => { R(g, GR[0], x, y, 3, 2); R(g, GR[0], x + 1, y - 1, 2, 1); R(g, GR[2], x, y - 1, 2, 1); };
      for (let i = 0; i < 16; i++) { const y = 14 + (rand() * 84 | 0), x0 = rand() * 116 | 0, w = 5 + (rand() * 11 | 0); veil(g, 0.5, () => R(g, '#1a2a24', x0, y + 2, w, 1)); for (let x = x0; x < x0 + w; x += 1 + (rand() * 3 | 0)) { R(g, GR[1], x, y, 2, 2); if (rand() < 0.3) R(g, GR[1], x, y + 2, 1, 1 + (rand() * 4 | 0)); if (rand() < 0.35) tree(x, y - 1); } }
      for (let i = 0; i < 34; i++) tree(rand() * 125 | 0, 10 + (rand() * 96 | 0));
      for (let x = 0; x < 128; x += 2) { const d = 4 + (rand() * 9 | 0); R(g, GR[1], x, 0, 2, d); R(g, GR[0], x, d - 1, 2, 1 + (rand() * 3 | 0)); if (rand() < 0.5) R(g, GR[2], x, rand() * (d - 2) | 0, 2, 1); if (rand() < 0.2) R(g, GR[1], x, d, 1, 2 + (rand() * 6 | 0)); }
      [[60, 0.12], [72, 0.24], [84, 0.38], [96, 0.52]].forEach(([y, a2]) => veil(g, a2 - (y > 60 ? 0.1 : 0), () => R(g, '#dfeaee', 0, y, 128, 128 - y))); }, 8],
    // every plant of the map, neutral (each plant and each part brings its own colour): small clumps, a lit edge above, shade below; 5 m per tile
    vegetalPiliers: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#ececec', 0, 0, 32, 32);
      veil(g, 0.3, () => { for (let i = 0; i < 34; i++) { const x = rand() * 30 | 0, y = rand() * 30 | 0, w = 2 + (rand() * 3 | 0); R(g, '#ffffe0', x, y, w, 1); R(g, '#10201a', x, y + 1, w, 1 + (rand() * 2 | 0)); } }); grain(g, o, 50, 0.12, 32); }, 5],
    // ground of the shoulders, c = its tint (moss green in the forest, pale stone and moss on the plateau): low plants as dabs of two greens, a few pale stones, no direction; 8 m per tile
    solPiliers: (c = '#4f6f4a') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64); grain(g, o, 380, 0.16);
      veil(g, 0.5, () => { for (let i = 0; i < 60; i++) R(g, i & 1 ? '#263e37' : '#82c98c', rand() * 60 | 0, rand() * 60 | 0, 2 + (rand() * 5 | 0), 2 + (rand() * 3 | 0)); });
      veil(g, 0.4, () => { for (let i = 0; i < 9; i++) R(g, '#b6aa8f', rand() * 62 | 0, rand() * 62 | 0, 2, 1 + (rand() * 2 | 0)); }); }, 8],
    // dressed stone of the road works (parapets, retaining walls, anchor blocks, portals): grey-cream courses 0.5 m high, blocks 0.75 to 1.5 m, staggered joints, uneven tones, lichen low down; 8 m per tile; rot = 1: turned a quarter, for a ribbon along the road
    pierrePiliers: (rot = 0) => [64, 64, (g, o) => { const { R, rand, veil } = o; if (rot) g.setTransform(0, 1, 1, 0, 0, 0); R(g, '#c2bba3', 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 4) for (let x = -(rand() * 6 | 0); x < 64;) { const w = 6 + (rand() * 7 | 0); veil(g, 0.14, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, y, w, 4)); veil(g, 0.5, () => { R(g, '#5d5a4c', x, y, 1, 4); }); x += w; }
      veil(g, 0.5, () => { for (let y = 0; y < 64; y += 4) R(g, '#5d5a4c', 0, y, 64, 1); });
      veil(g, 0.42, () => { for (let i = 0; i < 44; i++) R(g, '#5d8358', rand() * 62 | 0, i % 4 ? 36 + (rand() * 27 | 0) : rand() * 20 | 0, 2 + (rand() * 4 | 0), 1 + (i % 3 === 0)); });
      grain(g, o, 160, 0.12); }, 8],
    // painted steel of the bridge (towers, girders, railing): dark blue-grey plates 2 m long, a rivet row at each joint, rust runs; 4 m per tile
    acierPiliers: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#24404c', 0, 0, 32, 32); grain(g, o, 70, 0.14, 32);
      veil(g, 0.4, () => { for (let y = 0; y < 32; y += 16) { R(g, '#0a161c', 0, y, 32, 1); for (let x = 1; x < 32; x += 3) R(g, '#7e9aa4', x, y + 2, 1, 1); } R(g, '#0a161c', 0, 0, 1, 32); });
      veil(g, 0.3, () => { for (let i = 0; i < 6; i++) R(g, '#8a4a2a', rand() * 32 | 0, (rand() < 0.5 ? 2 : 18) + (rand() * 3 | 0), 1, 3 + (rand() * 8 | 0)); }); }, 4],
    // lacquered or raw wood, neutral (tinted by the material): boards 25 cm wide with dark joints, worn at the foot; 2 m per tile
    laquePiliers: (c = '#f2f2f2') => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 16, 16); veil(g, 0.35, () => { for (let x = 0; x < 16; x += 2) R(g, '#2a120c', x, 0, 1, 16); }); veil(g, 0.3, () => { for (let i = 0; i < 10; i++) R(g, '#e8c8a0', rand() * 16 | 0, 11 + (rand() * 5 | 0), 1, 1); }); }, 2],
    // grey roof tiles in rows 25 cm apart, round tile ends every 25 cm, moss in places; 2 m per tile
    tuilePiliers: () => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, '#59625c', 0, 0, 16, 16); veil(g, 0.4, () => { for (let y = 0; y < 16; y += 2) { R(g, '#1a2420', 0, y, 16, 1); for (let x = y & 2; x < 16; x += 2) R(g, '#aab4a8', x, y + 1, 1, 1); } }); veil(g, 0.4, () => { for (let i = 0; i < 6; i++) R(g, '#4e7752', rand() * 15 | 0, rand() * 15 | 0, 2, 1); }); }, 2],
    // water of the basin and of the fall, c = its tint (turquoise basin, white fall): short pale strokes, no period; 4 m per tile
    eauPiliers: (c = '#76aebe') => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 32, 32); veil(g, 0.45, () => { for (let i = 0; i < 30; i++) R(g, i % 4 ? '#f4fbfa' : '#30484b', rand() * 30 | 0, rand() * 32 | 0, 1, 2 + (rand() * 5 | 0)); }); }, 4],
    // the sea of clouds seen from above: near-white with wide pale blue hollows and bright crests, 256 m per tile so no grid shows from the road
    nuagePiliers: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e6eef0', 0, 0, 64, 64);
      veil(g, 0.22, () => { for (let i = 0; i < 46; i++) { const w = 5 + (rand() * 14 | 0); R(g, i % 3 ? '#8baab7' : '#ffffff', rand() * 64 | 0, rand() * 64 | 0, w, 2 + (rand() * (w / 3) | 0)); } }); }, 256],
    // falling water (the falls of scenery-piliers-vie.js; it slides along v, tileable in v). k = 0: the body, a pale blue veil with white and slate runs, gaps where the rock shows; k = 1: the white water in front, clots and threads on nothing
    chutePiliers: (k = 0) => [32, 64, (g, o) => { const { R, rand, veil } = o, B = (c, x, y, w, ht) => { R(g, c, x, y, w, ht); R(g, c, x, y - 64, w, ht); }, runs = (n, c, w, y0, y1) => { for (let i = 0; i < n; i++) B(typeof c === 'string' ? c : c[i % c.length], rand() * 32 | 0, rand() * 64 | 0, 1 + (rand() * w | 0), y0 + (rand() * y1 | 0)); };
      const thin = (...q) => veil(g, 0.02, () => R(g, '#ffffff', ...q)); /* never quite empty: the filtering would draw a dark line round each run */ if (k) { thin(0, 0, 32, 64); veil(g, 0.7, () => runs(13, '#ffffff', 3, 10, 24)); veil(g, 0.95, () => runs(16, '#ffffff', 1, 6, 24)); return; }
      veil(g, 0.94, () => R(g, '#dcedf0', 0, 0, 32, 64)); veil(g, 0.75, () => runs(34, ['#ffffff', '#a4c8d4', '#ffffff'], 2, 12, 28)); veil(g, 0.5, () => runs(6, '#6d95a3', 1, 8, 18));
      for (let i = 0; i < 4; i++) { const x = rand() * 31 | 0, y = rand() * 64 | 0, w = 1, ht = 10 + (rand() * 22 | 0); for (const v of [y, y - 64]) { g.clearRect(x, v, w, ht); thin(x, v, w, ht); } } }, 8],
    // mist and cloud seen from above: soft pale patches on nothing, tileable (the mist sheets between the pillars, the upper cloud layer, the cloud shadows); v = another drawing
    brumePiliers: (v = 0) => [64, 64, (g, o) => { const { rand } = o; for (let i = 0; i < 8 + v * 3; i++) { const x = rand() * 64, y = rand() * 64, r = 8 + rand() * 12; for (const [dx, dy] of [[0, 0], [64, 0], [-64, 0], [0, 64], [0, -64]]) {
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } }, 300],
    // a bank of mist seen from the side (the banks drifting among the pillars): a long soft body, ragged top and bottom, fading to nothing at the four edges
    bancBrumePiliers: () => [128, 32, (g, o) => { const { rand } = o; for (let i = 0; i < 46; i++) { const x = 16 + rand() * 96, y = 12 + rand() * 8, r = 4 + rand() * 6 * Math.sin(Math.PI * (x - 16) / 96), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }],
    // lining of the rock tunnel (walls and vault; the engine passes its own settings, ignored): rough-cut sandstone, darker than outside, drill lines, damp runs; 8 m per tile
    tunnelPiliers: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#6a6c5c', 0, 0, 64, 64);
      veil(g, 0.3, () => { for (let y = 0; y < 64; y += 4 + (rand() * 7 | 0)) R(g, '#1a2420', 0, y, 64, 1); for (let i = 0; i < 14; i++) R(g, i & 1 ? '#1a2420' : '#b6aa8f', rand() * 64 | 0, rand() * 50 | 0, 1, 5 + (rand() * 14 | 0)); });
      grain(g, o, 300, 0.2); }, 8],
  });
})();
