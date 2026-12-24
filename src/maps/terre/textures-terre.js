// Textures specific to "terre" (Spéciale des Ocres): completes the textures.js catalogue, same conventions. See docs/methods/SCENERY.md.
(() => {
  const plainText = (g, txt, x, y, px, col, wd = Infinity) => { g.fillStyle = col; g.font = 'bold ' + px + 'px sans-serif'; const w = g.measureText(txt).width; if (w > wd) g.font = 'bold ' + (px * wd / w).toFixed(1) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); }; // wd: the text shrinks to fit this width (the font varies from one system to another)
  const PANNEAUX = window.PANNEAUX_TERRE = [['RALLYE DES OCRES', '#e8482a', '#f4f0e0'], ['HUILES MISTRAL', '#f4c020', '#1c2a5a'], ['PNEUS CIGALE', '#1c2a5a', '#f4f0e0'], ['RADIO CAILLOU 88.8', '#f4f0e0', '#c8321c'], ['GARRIGUE SPORT', '#2a62c8', '#f4c020'], ['SIROPS DU VALLON', '#3a7a3a', '#f4f0e0'],
    ['CAFE DU VALLON', '#7a2418', '#f4dca0'], ['BOULANGERIE', '#e8d8b0', '#6a2c18'], ['TABAC', '#a82a1c', '#f4f0e0'], ['EPICERIE', '#3a6a4a', '#f4f0e0'], ['MAIRIE', '#e8dcc0', '#2a3a6a'], ['VALOCRE', '#f4f0e0', '#1a1a22'], ['ASSISTANCE', '#f4c020', '#1a1a22'], ['CHRONO', '#c8321c', '#ffffff'], ['PUBLIC', '#2a62c8', '#ffffff'], ['PRESSE', '#f4f0e0', '#1a1a22'],
    ['LAVANDE - MIEL', '#7a58b8', '#f4f0e0'], ['VINS DU VALLON', '#5a1c30', '#f0dcb0'], ['ES 7', '#c8321c', '#ffffff'], ['ALLEZ LOLA !', '#f4f0e0', '#c8321c'], ['VIVE LE RALLYE', '#f4c020', '#1c2a5a'], ['A FOND SACHA', '#2a62c8', '#f4f0e0'], ['DEPART', '#3a7a3a', '#ffffff'], ['ARRIVEE', '#c8321c', '#ffffff']];
  Object.assign(TEXTURES, {
    // garrigue ground, 10 m per tile: brown-ochre earth under dry grass and thyme, darker than the road; few and irregular touches, no even noise
    terreOchre: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#9c6e40', 0, 0, 128, 128);
      veil(g, 0.4, () => { for (let i = 0; i < 26; i++) { const x = p(128), y = p(128), c = ['#6e4a2a', '#a4743e', '#7c6a34', '#9a5a30'][p(4)]; for (let k = 0; k < 7; k++) R(g, c, x + p(16) - 8, y + p(12) - 6, 5 + p(9), 3 + p(6)); } });
      for (let i = 0; i < 90; i++) { const x = p(124), y = p(124), c = rand() < 0.6 ? '#5c6430' : '#74703a'; R(g, c, x, y + 1, 4, 2); R(g, c, x + 1, y, 2, 1); R(g, '#a89a54', x + 1, y, 1, 1); R(g, '#4a3420', x, y + 3, 4, 1); } // tufts and their shadow
      for (let i = 0; i < 170; i++) R(g, rand() < 0.5 ? '#74502c' : '#a87e48', p(127), p(127), 1 + p(3), 1);
      for (let i = 0; i < 36; i++) { const x = p(126), y = p(126); R(g, '#dcc49a', x, y, 2, 1); R(g, '#54381e', x, y + 1, 2, 1); } // stones
    }],
    // bare ochre sand, 10 m per tile: what washes down from the cliffs, red to orange, faint runnels
    sableOcre: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#b8602c', 0, 0, 128, 128);
      veil(g, 0.4, () => { for (let i = 0; i < 30; i++) { const x = p(128), y = p(128), c = ['#9a4220', '#d08a40', '#a84a22', '#c87434'][p(4)]; for (let k = 0; k < 6; k++) R(g, c, x + p(20) - 10, y + p(10) - 5, 6 + p(10), 3 + p(4)); } });
      for (let i = 0; i < 150; i++) R(g, rand() < 0.5 ? '#8e3e1e' : '#dc9c54', p(126), p(127), 1 + p(3), 1);
    }],
    // dry grass, 10 m per tile: straw gold in clumps, short upright touches
    herbeSeche: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#a08a48', 0, 0, 128, 128);
      veil(g, 0.4, () => { for (let i = 0; i < 28; i++) { const x = p(128), y = p(128), c = ['#7c7038', '#bca25a', '#8a6a38'][p(3)]; for (let k = 0; k < 6; k++) R(g, c, x + p(16) - 8, y + p(10) - 5, 5 + p(8), 3 + p(4)); } });
      for (let i = 0; i < 420; i++) R(g, ['#7a6c34', '#ccb468', '#66682e'][p(3)], p(127), p(125), 1, 2 + p(2));
    }],
    // garrigue of the far slopes: rounded bushes of 2 to 4 m, lit on top, a shadow at their foot, bare earth and stones between them
    garrigueTerre: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#b88a50', 0, 0, 128, 128);
      veil(g, 0.4, () => { for (let i = 0; i < 26; i++) R(g, ['#b8642e', '#c8a860', '#8a7a40'][p(3)], p(120), p(120), 6 + p(14), 4 + p(8)); });
      for (let i = 0; i < 90; i++) R(g, rand() < 0.5 ? '#dcc890' : '#86603a', p(126), p(127), 1 + p(2), 1);
      for (let i = 0; i < 46; i++) { const x = 1 + p(113), y = 1 + p(112), w = 5 + p(8), c = ['#4e5e2c', '#5a6a34', '#425228', '#6e7840'][p(4)]; R(g, '#5a3c22', x + 1, y + w - 1, w, 3); R(g, c, x + 1, y, w - 2, w); R(g, c, x, y + 1, w, w - 2); R(g, '#8a9650', x + 1, y + 1, w >> 1, w >> 1); }
    }],
    // verge between the bank and the garrigue, 8 m per tile, tinted by the vertex colours: dark packed earth, dry grass, stones; the 8 px on the left, the face of the bank towards the road, stay plain
    vergeTerre: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#b89a78', 0, 0, 64, 64);
      veil(g, 0.4, () => { for (let i = 0; i < 16; i++) { const x = p(64), y = p(64), c = ['#8a6a48', '#d8bc90', '#98904e'][p(3)]; for (let k = 0; k < 4; k++) R(g, c, x + p(10) - 5, y + p(8) - 4, 3 + p(6), 2 + p(3)); } });
      for (let i = 0; i < 60; i++) R(g, ['#8c8a44', '#c8b468', '#6e7038'][p(3)], 10 + p(53), p(62), 1, 2 + p(2));
      for (let i = 0; i < 12; i++) { const x = 10 + p(52), y = p(62); R(g, '#e8d2aa', x, y, 2, 1); R(g, '#94724e', x, y + 1, 2, 1); }
    }],
    // ochre strata, the whole height of a cliff: from the foot, blood red, red, a yellow bed, red, orange, a white kaolin vein, yellow, pale cream, then the brown crust under the plants; the beds wave and vary in thickness, runs of colour come down over the bed below
    ocresTerre: () => [256, 256, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0, B = [['#7a5a34', 10], ['#f0dcae', 24], ['#e8b85c', 30], ['#dc8e3a', 20], ['#f4e6c8', 10], ['#e07c30', 32], ['#c8501e', 28], ['#e29a44', 20], ['#c4481c', 34], ['#a83618', 48]]; let y = 0;
      const wave = (x, k) => Math.round(3.5 * Math.sin(x / 256 * 6.2832 * 2 + k * 1.7) + 2 * Math.sin(x / 256 * 6.2832 * 5 + k));
      B.forEach(([c, hh], k) => { for (let x = 0; x < 256; x += 4) { const w = y ? wave(x, k) : 0; R(g, c, x, y + w, 4, 256 - y - w); if (k && rand() < 0.3) R(g, B[k - 1][0], x + p(3), y + w, 1 + p(2), 4 + p(12)); } y += hh; }); // a run of the bed above
      y = 0; B.forEach(([, hh], k) => { veil(g, 0.16, () => { for (let q = 0; q < 3; q++) { const yy = y + 3 + p(hh - 4), dark = rand() < 0.6; for (let x = 0; x < 256; x += 8) if (rand() < 0.72) R(g, dark ? '#4a1808' : '#fff4d8', x, yy + wave(x, k), 8, 1 + (q & 1)); } }); y += hh; }); // thin beds, broken
      veil(g, 0.2, () => { for (let i = 0; i < 70; i++) { const x = p(256), h = 10 + p(34), y0 = 14 + p(200); R(g, rand() < 0.7 ? '#5a2008' : '#fff0d0', x, y0, 1 + p(3), h); } }); // runnels
      for (let i = 0; i < 500; i++) R(g, rand() < 0.5 ? '#8a3a1a' : '#f0b870', p(254), 14 + p(240), 2, 1);
    }],
    // foliage, bark, fleece: neutral dabs of 2 px, 2 m per tile, tinted by the vertex colours (all the plants share one material)
    natureTerre: () => [32, 32, (g, { R, rand }) => { R(g, '#d2d2cc', 0, 0, 32, 32); for (let i = 0; i < 130; i++) R(g, ['#a2a29a', '#f6f6ea', '#b6b6ac', '#8a8a82'][rand() * 4 | 0], rand() * 31 | 0, rand() * 31 | 0, 2, 1 + (rand() * 2 | 0)); }],
    // painted sheet metal, cloth, skin, wood of the small things: almost plain, light wear, tinted by the vertex colours (all the props share one material)
    matiereTerre: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#f4f4f0', 0, 0, 32, 32); veil(g, 0.07, () => { for (let i = 0; i < 60; i++) R(g, rand() < 0.7 ? '#000' : '#fff', rand() * 31 | 0, rand() * 31 | 0, 1 + (rand() * 2 | 0), 1); }); }, 4],
    // lime plaster of the village, 4 m per tile, to be tinted: patches worn down to the stones, runs under the eaves
    crepiTerre: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#f2ece0', 0, 0, 64, 64);
      veil(g, 0.14, () => { for (let i = 0; i < 24; i++) R(g, rand() < 0.6 ? '#8a5a30' : '#fff', p(56), p(56), 5 + p(12), 3 + p(8)); for (let i = 0; i < 160; i++) R(g, rand() < 0.6 ? '#5a3a20' : '#fff', p(63), p(63), 1 + p(2), 1); });
      for (let i = 0; i < 3; i++) { const x = p(48), y = p(48); for (let k = 0; k < 7; k++) { const a = x + p(11), b = y + p(8); R(g, '#c4ae8c', a, b, 4, 3); R(g, '#93795a', a, b + 3, 4, 1); } } // the stones show
      veil(g, 0.13, () => { for (let i = 0; i < 6; i++) R(g, '#4a3420', p(62), p(20), 1 + p(2), 14 + p(30)); });
    }, 4],
    // dry stone, 4 m per tile: flat limestone laid in uneven courses, dark joints, a little lichen; to be tinted
    secheTerre: () => [64, 64, (g, o) => {
      const { R, rand } = o, p = n => rand() * n | 0; R(g, '#5e4c38', 0, 0, 64, 64);
      for (let y = 0; y < 64;) { const h = Math.min(64 - y, 3 + p(4)); for (let x = -p(6); x < 64;) { const w = 5 + p(9), c = ['#d6c4a0', '#c4ae88', '#b49c78', '#e2d4b4', '#c8a880'][p(5)]; R(g, c, x, y, w - 1, h - 1); R(g, '#efe2c4', x, y, w - 1, 1); if (rand() < 0.12) R(g, '#a4a068', x + 1, y + 1, 3, 1); x += w; } y += h; }
    }, 4],
    // the same stones for the walls laid as a ribbon along the road (1 m high = the 16 px across, 4 m along): top of the wall on the left
    secheRuban: () => [16, 64, (g, o) => {
      const { R, rand } = o, p = n => rand() * n | 0; R(g, '#5e4c38', 0, 0, 16, 64);
      for (let x = 0; x < 16;) { const h = Math.min(16 - x, 3 + p(3)); for (let y = -p(6); y < 64;) { const w = 4 + p(7), c = ['#d6c4a0', '#c4ae88', '#b49c78', '#e2d4b4', '#a89068'][p(5)]; R(g, c, x, y, h - 1, w - 1); R(g, '#efe2c4', x, y, 1, w - 1); y += w; } x += h; }
    }],
    // paving of the square and the footways, 4 m per tile: pale stone slabs of uneven length laid across
    calade: () => [64, 64, (g, o) => { const { R, rand, veil } = o, p = n => rand() * n | 0; R(g, '#8a7858', 0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = -p(8); x < 64;) { const w = 8 + p(10); R(g, ['#c8b48c', '#bca67e', '#d2c09a'][p(3)], x, y, w - 1, 7); x += w; } veil(g, 0.15, () => { for (let i = 0; i < 80; i++) R(g, '#4a3820', p(62), p(62), 2, 1); }); }, 4],
    // channel tile roof: rows 50 cm apart, tiles of uneven tints, moss in places
    tilesCanal: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#c8643a', 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) { R(g, ['#c8643a', '#b85530', '#d87a48', '#a84a2a', '#d08a58'][rand() * 5 | 0], x, y, 3, 4); R(g, '#7a3418', x + 3, y, 1, 4); }
      veil(g, 0.3, () => { for (let y = 3; y < 64; y += 4) R(g, '#000', 0, y, 64, 1); for (let i = 0; i < 8; i++) R(g, '#4a5a2a', rand() * 60 | 0, rand() * 60 | 0, 3 + (rand() * 4 | 0), 2); });
    }, 4],
    // ford water: a shallow stream over the earth, brown-green, dark enough to read against the ochre track; light ripples across the current, sky reflections, a few pebbles breaking the surface
    waterGue: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#5e5a3c', 0, 0, 64, 64);
      veil(g, 0.5, () => { for (let i = 0; i < 70; i++) R(g, rand() < 0.5 ? '#76683e' : '#46482e', rand() * 64 | 0, rand() * 64 | 0, 6 + (rand() * 14 | 0), 2 + (rand() * 3 | 0)); });
      for (let i = 0; i < 90; i++) R(g, rand() < 0.6 ? '#7e8a74' : '#a8b4a0', rand() * 64 | 0, rand() * 64 | 0, 3 + (rand() * 8 | 0), 1); // rides
      for (let i = 0; i < 22; i++) R(g, '#dce4e8', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 5 | 0), 1); // sky reflections on the crests of the ripples
      for (let i = 0; i < 6; i++) { const x = rand() * 60 | 0, y = rand() * 60 | 0; R(g, '#8a7a5a', x, y, 3, 2); R(g, '#c8d0cc', x, y - 1, 3, 1); } // pebbles, and the water breaking over them
    }, 6],
    // waterline foam: torn white fringes on a transparent background, denser in the middle of the texture (where the water touches the earth)
    foam: () => [64, 16, (g, o) => {
      const { R, rand } = o;
      for (let i = 0; i < 160; i++) { const y = 8 + (rand() + rand() + rand() - 1.5) * 6 | 0; R(g, rand() < 0.7 ? 'rgba(240,244,240,0.85)' : 'rgba(200,190,160,0.7)', rand() * 64 | 0, y, 2 + (rand() * 6 | 0), 1); }
    }, 4],
    // wet earth around the ford: dark mud, puddles and water-filled ruts; transparent at both ends (top and bottom of the texture) to blend into the dry track
    mudGue: () => [64, 64, (g, o) => {
      const { R, rand } = o;
      for (let y = 0; y < 64; y++) { const a = Math.min(1, Math.min(y, 63 - y) / 14); R(g, `rgba(74,52,32,${(0.75 * a).toFixed(2)})`, 0, y, 64, 1);
        for (let i = 0; i < 5; i++) if (rand() < a) R(g, rand() < 0.5 ? `rgba(60,58,44,${a.toFixed(2)})` : `rgba(110,82,52,${(0.8 * a).toFixed(2)})`, rand() * 64 | 0, y, 2 + (rand() * 6 | 0), 1); }
      for (const x of [17, 26, 36, 45]) for (let y = 10; y < 54; y += 2) if (rand() < 0.7) R(g, 'rgba(70,84,72,0.85)', x - 1 + (rand() * 3 | 0), y, 3, 2); // the ruts, full of water
    }],
    // dirt dragged by the wheels onto the first 24 m of tarmac: solid at the end where the stage gives way to the tarmac, thinning into two tracks, then flecks; back = the other end of the village
    dragTerre: (back = 0) => [128, 128, (g, o) => { const { R, rand } = o; for (let y = 0; y < 128; y++) { const t = y / 127; for (let x = 0; x < 128; x++) { const tr = Math.min(Math.abs(x - 48), Math.abs(x - 80)) < 9, a = Math.min(1, (tr ? 1.4 : 1.25) - t * (tr ? 1.4 : 2)) * (0.86 + rand() * 0.14); if (a > 0.04) R(g, 'rgba(172,118,68,' + a.toFixed(2) + ')', x, back ? y : 127 - y, 1, 1); } }
      for (let i = 0; i < 260; i++) { const t = rand() * rand(); R(g, rand() < 0.5 ? '#a87444' : '#7a5236', 4 + rand() * 120 | 0, back ? 2 + (t * 120 | 0) : 125 - (t * 120 | 0), 1, 1); } }], // flecks of one pixel: longer, they read as square patches
    // every written board of the map on one sheet, 96 x 20 px each, 2 columns x 12 rows (PANNEAUX below gives the row): invented advertisers of the rally, then shop signs and road signs
    panneauxTerre: () => [192, 240, (g, o) => PANNEAUX.forEach(([t, f, c], j) => { const x = (j & 1) * 96, y = (j >> 1) * 20; o.R(g, f, x, y, 96, 20); o.R(g, '#08080c', x, y + 19, 96, 1); plainText(g, t, x + 48, y + 10.5, 11, c, 88); })],
  });
  // the dirt track (th.roadTex = 'roadwayTerre', same settings as roadway): the common roadway repainted as packed earth (no patches, no joints, no checkered curbs).
  // The common drawing runs first: it draws rnd as many times as before, the scenery does not move; the earth is painted with rand, on top
  TEXTURES.roadwayTerre = (...a) => {
    const t = TEXTURES.roadway(...a);
    const [asph, spk, edge, dash, k1, k2] = a, d = t[2];
    t[0] = 128; t[1] = 512; const small = document.createElement('canvas'); small.width = 64; small.height = 256;
    t[2] = (g, o) => {
      d(small.getContext('2d'), o); const { R, rand, veil } = o, p = n => rand() * n | 0; // 7 px per metre across 18 m, 16 along
      R(g, asph, 0, 0, 128, 512);
      veil(g, 0.16, () => { for (let i = 0; i < 40; i++) { const x = 14 + p(88), y = p(500), c = rand() < 0.5 ? spk : dash; for (let k = 0; k < 6; k++) R(g, c, x + p(12), y + p(26) - 13, 4 + p(8), 6 + p(12)); } }); // patches of tone, wide and soft
      for (const w0 of [17, 11, 5]) veil(g, 0.24, () => { for (const x of [47, 79]) for (let y = 0, e = 0, f = 0; y < 512; y += 2) { e = Math.max(-2, Math.min(2, e + (rand() - 0.5) * 1.1)); f = Math.max(-2, Math.min(2, f + (rand() - 0.5) * 1.1)); const back = Math.min(1, (512 - y) / 24); R(g, dash, x - w0 / 2 + e * back, y, w0 + (f - e) * back, 2); } }); // the two worn tracks: paler towards their middle, packed by the wheels, edges that wander
      for (let i = 0; i < 520; i++) { const x = p(126), track = (x > 40 && x < 56) || (x > 72 && x < 88); if (!track || rand() < 0.25) R(g, rand() < 0.6 ? spk : dash, x, p(508), 1 + p(2), 2 + p(3)); } // gravel: separate flecks, they give the speed
      for (let i = 0; i < 90; i++) { const x = 58 + p(12), y = p(508); R(g, i & 3 ? edge : k1, x, y, 2, 2 + p(3)); } // loose stones and thin grass on the crown
      for (let y = 0; y < 512; y += 4) for (const sd of [0, 1]) { const w = 7 + p(5); R(g, edge, sd ? 128 - w : 0, y, w, 4); } // the dark verge, 1 to 1.7 m
      for (let i = 0; i < 420; i++) { const l = p(11), x = i & 1 ? l : 126 - l; R(g, [k1, k2, spk, '#c0a860'][p(4)], x, p(508), 1 + p(2), 2 + p(4)); } // dry grass, clods
      for (let i = 0; i < 60; i++) { const l = 3 + p(11), x = i & 1 ? l : 124 - l, y = p(508); R(g, '#ecd4a4', x, y, 2, 3); R(g, k2, x, y + 3, 2, 1); } // stones thrown out of the bends
    };
    return t;
  };
})();
