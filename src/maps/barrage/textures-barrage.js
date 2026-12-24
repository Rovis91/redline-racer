// Textures specific to "barrage": completes the textures.js catalog (same conventions: flat fill for what emits light, drawing otherwise, randomness per o.rand). See docs/methods/SCENERY.md.
// Hydroelectric plant of the 1970s: board-marked concrete, large windows, wall mosaic, Cyrillic painted letters, water and the sprays of the open gates.
(() => {
  const scatter = (g, { R, rand }, n, c, w = 64, h = 64) => { for (let i = 0; i < n; i++) R(g, c, rand() * w | 0, rand() * h | 0, 1 + (rand() * 2 | 0), 1); };
  Object.assign(TEXTURES, {

    // REFS 1 — downstream face of the wall: 18 m blocks (dark vertical joint on the left of the tile), construction joints every 3 m, one row of inspection gallery windows,
    // streaks under each window and under the joints, darker tile base; one tile = 18 m × 24 m (set by the UVs of scenery-barrage.js)
    faceGES: (backdrop = '#8d918a') => [192, 256, (g, o) => {
      const { R, rand, veil } = o; R(g, backdrop, 0, 0, 192, 256);
      for (let y = 0; y < 256; y += 32) veil(g, 0.05 + rand() * 0.09, () => R(g, rand() < 0.5 ? '#fff' : '#000', 0, y, 192, 32)); // the 3 m lifts, each its own grey
      for (let y = 0; y < 256; y += 32) for (let x = 0; x < 192; x += 32) veil(g, rand() * 0.07, () => R(g, rand() < 0.5 ? '#fff' : '#000', x, y, 32, 32)); // the formwork panels
      veil(g, 0.13, () => { scatter(g, o, 2200, '#000', 192, 256); scatter(g, o, 900, '#fff', 192, 256); });
      veil(g, 0.42, () => { for (let y = 31; y < 256; y += 32) R(g, '#4a4e4a', 0, y, 192, 1); }); veil(g, 0.25, () => { for (let y = 0; y < 256; y += 32) R(g, '#fff', 0, y, 192, 1); for (let x = 32; x < 192; x += 32) R(g, '#4a4e4a', x, 0, 1, 256); });
      veil(g, 0.4, () => { for (let y = 8; y < 256; y += 16) for (let x = 8; x < 192; x += 16) R(g, '#3a3c3a', x, y, 1, 1); }); // tie-rod holes
      R(g, '#3e423e', 0, 0, 6, 256); veil(g, 0.5, () => R(g, '#b8bcb4', 6, 0, 2, 256));
      R(g, '#6a6e68', 70, 78, 16, 16); R(g, '#1c1e1e', 72, 80, 12, 12); veil(g, 0.3, () => R(g, '#2a2c2a', 74, 94, 7, 70)); // a window of the inspection gallery
      for (let i = 0; i < 46; i++) { const x = rand() * 190 | 0, y = rand() * 200 | 0, l = 20 + rand() * 110 | 0, w = 1 + (rand() * 4 | 0), pale = rand() < 0.35; for (let k = 0; k < 4; k++) veil(g, pale ? 0.09 : 0.085, () => R(g, pale ? '#d8dcd0' : '#23261f', x, y, w, l * (k + 1) / 4 | 0)); } // streaks of lime and of damp, fading downwards
      veil(g, 0.12, () => { for (let i = 0; i < 8; i++) R(g, '#5a6a3a', rand() * 170 | 0, 200 + rand() * 50 | 0, 10 + rand() * 20 | 0, 3 + rand() * 6 | 0); });
    }],
    // the paint of every sculpted or built object: almost white, a faint grain and a few scratches (the colours are in the vertices); the leaves, needles and rock: dabs
    grainGES: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#f2f2ee', 0, 0, 64, 64); veil(g, 0.1, () => { scatter(g, o, 420, '#000'); scatter(g, o, 260, '#fff'); for (let i = 0; i < 16; i++) R(g, '#3a2c20', rand() * 64 | 0, rand() * 60 | 0, 1, 3 + rand() * 10 | 0); }); }, 3],
    dabGES: () => [64, 64, (g, o) => { const { R, rand } = o; R(g, '#d8d8d2', 0, 0, 64, 64); for (let i = 0; i < 520; i++) { const v = 176 + rand() * 79 | 0; R(g, `rgb(${v},${v},${v - 6})`, rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 4 | 0), 1 + (rand() * 3 | 0)); } }, 3],
    // REFS 7 — canyon rock: grey-brown, slanted strata, cracks, pale lichen
    rockGES: (backdrop = '#5c5446') => [128, 128, (g, o) => { // split beds, long and slanted, their upper edge lit, a crack under one bed in three only (closed outlines read as paving); tiles without a seam (128 px = 25 m on the slopes)
      const { R, rand, veil } = o, P = Array.from({ length: 62 }, () => [rand() * 128, rand() * 128, rand() * 7 | 0, 0.7 + rand() * 0.7]), C = ['#5c5446', '#645c4e', '#565043', '#696152', '#504a3e', '#605848', '#5a5648'], wrap = d => d - 128 * Math.round(d / 128);
      const at = (x, y) => { let a = 1e9, b = 0; P.forEach((p, k) => { const dx = wrap(x - p[0]), dy = wrap(y - p[1]), d = Math.hypot(dx * 0.42 * p[3], dy + dx * 0.32) + ((x * 7 + y * 13) % 7) * 0.35; if (d < a) { a = d; b = k; } }); return b; }, A = Array.from({ length: 16384 }, (_, k) => at(k & 127, k >> 7)), of = (x, y) => A[(y & 127) << 7 | x & 127];
      R(g, backdrop, 0, 0, 128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const c = of(x, y); R(g, c !== of(x, y + 1) && c % 3 === 0 ? '#443d32' : c !== of(x, y - 1) ? '#716959' : C[P[c][2]], x, y, 1, 1); }
      veil(g, 0.4, () => { scatter(g, o, 700, '#7c7466'); scatter(g, o, 500, '#453f34'); }); veil(g, 0.45, () => { for (let i = 0; i < 26; i++) R(g, '#5e6a3e', rand() * 124 | 0, rand() * 124 | 0, 2 + (rand() * 5 | 0), 2 + (rand() * 3 | 0)); }); // moss
    }, 20],
    // REFS 7 — taiga ground: dark grass, moss, rust-coloured needles, pebbles
    groundGES: () => [64, 64, (g, o) => {
      const { R, rand } = o; R(g, '#4e5a3c', 0, 0, 64, 64);
      for (const [c, n] of [['#5e6a44', 260], ['#3e4a30', 260], ['#6a5a3a', 120], ['#7a7462', 50]]) for (let i = 0; i < n; i++) R(g, c, rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0));
    }, 12],
    // REFS 7 — khrushchevka facade: grey-cream prefabricated panels, 5 storeys of 5 windows over 15 m, loggias with railings, a few pale windows, panel joints
    signK: (backdrop = '#c8c2b0') => [240, 240, (g, o) => { // 16 px per metre: 3 m panels with their sealed joints; the middle column is the stairwell, columns 1 and 3 open on the balconies of blockTrimGES
      const { R, rand, veil } = o; R(g, backdrop, 0, 0, 240, 240);
      for (let f = 0; f < 5; f++) for (let k = 0; k < 5; k++) veil(g, 0.02 + rand() * 0.07, () => R(g, rand() < 0.5 ? '#000' : '#fff', k * 48, f * 48, 48, 48));
      veil(g, 0.1, () => { scatter(g, o, 1500, '#000', 240, 240); scatter(g, o, 700, '#fff', 240, 240); });
      for (let k = 0; k < 5; k++) { veil(g, 0.55, () => { R(g, '#55524a', k * 48, 0, 1, 240); R(g, '#55524a', 0, k * 48 + 47, 240, 1); }); veil(g, 0.3, () => { R(g, '#fff', k * 48 + 1, 0, 1, 240); R(g, '#fff', 0, k * 48, 240, 1); }); }
      const pane = (x, y, w, ht, lit) => { R(g, '#6e6a60', x - 2, y - 2, w + 4, ht + 5); R(g, '#e6e2d6', x - 1, y - 1, w + 2, ht + 2); R(g, lit ? '#f0d490' : ['#3a4a56', '#46565e', '#2e3a44'][rand() * 3 | 0], x, y, w, ht); if (!lit && rand() < 0.6) veil(g, 0.5, () => R(g, rand() < 0.5 ? '#d8d4c4' : '#a88a7a', x, y, w * (0.2 + rand() * 0.25) | 0, ht)); else veil(g, 0.25, () => R(g, '#b8ccd4', x, y, w, 4)); R(g, '#e6e2d6', x + (w >> 1), y, 1, ht); R(g, '#8a867a', x - 3, y + ht + 2, w + 6, 2); };
      for (let f = 0; f < 5; f++) for (let k = 0; k < 5; k++) { const lit = '1001000100010011000000110'[f * 5 + k] === '1', x = k * 48, y = f * 48;
        if (k === 2) pane(x + 14, y + 30, 20, 14, lit); else if (k & 1) { pane(x + 8, y + 9, 13, 35, lit); pane(x + 24, y + 9, 16, 21, lit); } else pane(x + 11, y + 10, 26, 22, lit);
        if (rand() < 0.5) veil(g, 0.16, () => R(g, '#2a2820', x + 4 + (rand() * 38 | 0), y + 34, 2, 12)); }
    }, 15],
    // the lit windows of signK, alone on a black background (same pattern): its emission texture, at 6:40 one window in three is lit
    signKbright: () => [240, 240, (g, o) => { const { R } = o; R(g, '#000', 0, 0, 240, 240); for (let f = 0; f < 5; f++) for (let k = 0; k < 5; k++) if ('1001000100010011000000110'[f * 5 + k] === '1') { const x = k * 48, y = f * 48, P = (a, b, w, ht) => { R(g, '#ffd27a', a, b, w, ht); R(g, '#000', a + (w >> 1), b, 1, ht); }; if (k === 2) P(x + 14, y + 30, 20, 14); else if (k & 1) { P(x + 8, y + 9, 13, 35); P(x + 24, y + 9, 16, 21); } else P(x + 11, y + 10, 26, 22); } }, 15],
    // REFS 7 — Concrete fence type ПО-2: grey panels with raised diamonds, posts every 4 m (on a ribbon: x = the height, y = along)
    concretePO2: () => [32, 32, (g, o) => { const { R, veil } = o; R(g, '#a4a49a', 0, 0, 32, 32); R(g, '#c0c0b6', 0, 0, 2, 32); R(g, '#6e6e66', 0, 30, 32, 2);
      for (let x = 3; x < 30; x += 1) { const k = Math.abs(((x - 3) % 9) - 4.5); R(g, '#7e7e76', x, 8 + k | 0, 1, 1); R(g, '#7e7e76', x, 8 - k + 16 | 0, 1, 1); R(g, '#c8c8be', x, 24 - k | 0, 1, 1); } veil(g, 0.2, () => scatter(g, o, 60, '#000', 32, 32)); }, 4],
    // REFS 2 — eddies of the dissipation basin: white foam, grey-blue boils (scrolls in scenery-barrage.js)
    foamGES: () => [64, 64, (g, o) => { const { R, rand } = o; R(g, '#cfe2e6', 0, 0, 64, 64); for (let i = 0; i < 220; i++) R(g, rand() < 0.5 ? '#f4fafa' : '#9cbcc6', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 8 | 0), 1 + (rand() * 2 | 0)); }, 14],
    // water of the bottom outlets: long threads in the direction of the fall (y), blue-grey between them, white only on the crests
    jetWaterGES: () => [64, 64, (g, o) => { const { R, rand } = o; R(g, '#9db6be', 0, 0, 64, 64); for (let i = 0; i < 190; i++) { const c = ['#7f9ca6', '#6a8995', '#b9cdd3', '#d3e1e4', '#eef5f6'][rand() * 5 | 0], x = rand() * 64 | 0, y = rand() * 64 | 0, w = 1 + (rand() * 2 | 0), l = 8 + rand() * 26 | 0; R(g, c, x, y, w, l); R(g, c, x, y - 64, w, l); } }, 14],
    // wall of the abutment tunnel, laid out as wallFace (x = the height, 0 at the top; y = along; same arguments): cast panels, thin damp runs that narrow downwards
    tunnelWallGES: (light, p) => [64, 128, (g, o) => { const { R, rand, veil } = o; TEXTURES.wallFace(light, p)[2](g, o); R(g, p[0], 0, 0, 64, 128); // wallFace is drawn first, then covered: it uses the shared draw of chance, on which the placement of the scenery depends
      for (let y = 0; y < 128; y += 32) for (let x = 0; x < 64; x += 16) veil(g, 0.02 + rand() * 0.05, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 16, 32)); veil(g, 0.07, () => { scatter(g, o, 260, '#000', 64, 128); scatter(g, o, 120, '#fff', 64, 128); });
      veil(g, 0.22, () => { for (let y = 32; y < 128; y += 32) R(g, '#000', 24, y, 34, 1); R(g, '#000', 40, 0, 1, 128); }); veil(g, 0.35, () => { for (let y = 16; y < 128; y += 32) for (const x of [30, 46]) R(g, '#000', x, y, 1, 1); });
      for (let i = 0; i < 7; i++) { const y = rand() * 124 | 0, l = 10 + rand() * 18 | 0; veil(g, 0.07, () => { R(g, '#000', 24, y, l, 2); R(g, '#000', 24, y, l * 0.5 | 0, 3); }); }
      R(g, p[1], 0, 0, 64, 3); R(g, light, 18, 0, 6, 128); R(g, p[2], 50, 0, 2, 128); R(g, p[3], 58, 0, 6, 128); }, 6],
    // REFS 7 — rockfall netting on the face: transparent 1 m mesh (alphaTest)
    netting: () => [32, 32, (g, o) => { const { R } = o; g.clearRect(0, 0, 32, 32); for (let k = 0; k < 32; k++) { R(g, '#4a4e4c', k, k, 3, 2); R(g, '#4a4e4c', 31 - k, k, 3, 2); } R(g, '#2a2c2a', 0, 0, 32, 3); }, 2],
    // orange and black hazard stripes (portals, gantry feet)
    stripeOrange: () => [32, 8, (g, { R }) => { R(g, '#e8761e', 0, 0, 32, 8); g.fillStyle = '#1e1e1c'; for (let x = -8; x < 32; x += 8) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 4, 8); g.lineTo(x + 8, 0); g.lineTo(x + 4, 0); g.fill(); } }],
    // REFS 5 — crest parapet: pale concrete, coping, weep holes
    parapet: () => [16, 32, (g, o) => { const { R, veil, rand } = o; R(g, '#a8aca4', 0, 0, 16, 32); R(g, '#c8ccc4', 0, 0, 3, 32); R(g, '#7d817a', 3, 0, 1, 32); R(g, '#5a5e5a', 12, 0, 4, 32); R(g, '#3a3c3a', 8, 6, 2, 3); R(g, '#3a3c3a', 8, 22, 2, 3); veil(g, 0.3, () => { for (let i = 0; i < 6; i++) R(g, '#5a5e5a', 4 + (rand() * 6 | 0), rand() * 32 | 0, 1 + (rand() * 3 | 0), 1); R(g, '#000', 0, 31, 16, 1); }); }, 3], // x = the height (0 = coping), y = along the road: joint every 3 m, weep holes
    // REFS 4 — danger sign: yellow triangle with black lightning bolt, "ВЫСОКОЕ НАПРЯЖЕНИЕ"; white marker with a black band
    danger: () => [64, 32, (g, { R }) => { R(g, '#f0f0e8', 0, 0, 64, 32); g.fillStyle = '#f2c21a'; g.beginPath(); g.moveTo(12, 3); g.lineTo(22, 21); g.lineTo(2, 21); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(13, 7); g.lineTo(9, 14); g.lineTo(12, 14); g.lineTo(10, 19); g.lineTo(16, 11); g.lineTo(13, 11); g.fill();
      g.fillStyle = '#b5483c'; g.font = 'bold 7px sans-serif'; g.textBaseline = 'middle'; g.fillText('ВЫСОКОЕ', 26, 10, 36); g.fillText('НАПРЯЖЕНИЕ', 26, 19, 36); R(g, '#b5483c', 0, 27, 64, 5); }],
    // dam concrete: 2 m × 4 m formwork panels (formwork joints #5a5e5a), tie-rod holes, lighter or darker lift lines, streaks under each seat
    concreteGES: (backdrop = '#8d918a') => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, backdrop, 0, 0, 64, 64);
      veil(g, 0.07, () => { for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 32) R(g, rand() < 0.5 ? '#fff' : '#000', x, y, 32, 16); });
      veil(g, 0.2, () => { scatter(g, o, 300, '#000'); scatter(g, o, 120, '#fff'); });
      veil(g, 0.25, () => { for (let y = 0; y < 64; y += 16) R(g, '#5a5e5a', 0, y, 64, 1); for (let y = 0; y < 64; y += 16) for (let x = (y & 16) ? 16 : 0; x < 64; x += 32) R(g, '#5a5e5a', x, y, 1, 16); });
      veil(g, 0.4, () => { for (let y = 4; y < 64; y += 8) for (let x = 4; x < 64; x += 8) R(g, '#3a3c3a', x, y, 1, 1); }); // formwork tie-rod holes
      veil(g, 0.16, () => { for (let i = 0; i < 14; i++) R(g, '#2a2c2a', rand() * 64 | 0, (rand() * 4 | 0) * 16 + 1, 1 + (rand() * 2 | 0), 4 + rand() * 12 | 0); }); // coulures
    }, 8],
    // south facade of the turbine hall: large glazed bays of 6 m by 12, concrete mullions, grey-blue glass reflecting the sky, a few broken panes
    baysHangar: () => [128, 128, (g, o) => { // open = 1: the panes are holes (alphaTest), only the broken, the painted and the dusty ones remain: the hall is seen through its facade
      const { R, rand, veil } = o; R(g, '#7d817a', 0, 0, 128, 128);
      for (let x = 0; x < 128; x += 64) { R(g, '#4e5450', x + 6, 10, 52, 108); for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) { const q = rand(); R(g, q < 0.08 ? '#4a5a64' : q < 0.4 ? '#b4c4ca' : '#a4b4bc', x + 8 + k * 13, 12 + j * 12, 10, 10); veil(g, 0.4, () => R(g, '#e0eaec', x + 8 + k * 13, 12 + j * 12, 10, 3)); } }
      veil(g, 0.15, () => scatter(g, o, 500, '#000', 128, 128));
    }, 12],
    baysOpenGES: () => [128, 128, (g, o) => { const { R, rand, veil } = o; g.clearRect(0, 0, 128, 128); R(g, '#7d817a', 0, 0, 7, 128); R(g, '#7d817a', 58, 0, 13, 128); R(g, '#7d817a', 122, 0, 6, 128); R(g, '#7d817a', 0, 0, 128, 10); R(g, '#7d817a', 0, 118, 128, 10);
      for (const x of [6, 70]) { for (let k = 0; k < 5; k++) R(g, '#3e4642', x + k * 13 - 1, 10, 3, 108); for (let j = 0; j < 5; j++) R(g, '#3e4642', x, 10 + j * 27, 52, 3); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) if (rand() < 0.2) R(g, ['#9eb0b8', '#5a6a72', '#b8c4c4'][rand() * 3 | 0], x + k * 13 + 2, 13 + j * 27, 10, 24); }
    }, 12],
    // hall wall mosaic (25 cm tesserae): the rising sun over the dam, the waves, a turbine wheel; no political symbol
    mosaic: () => [128, 64, (g, o) => {
      const { R, rand } = o, T = ['#e8761e', '#f2b43a', '#5fa89a', '#7fb4d0', '#b5483c', '#e8e4d8', '#3a5a7a'];
      for (let y = 0; y < 64; y += 2) for (let x = 0; x < 128; x += 2) {
        const dx = x - 64, dy = y - 26, r = Math.hypot(dx, dy); let c;
        if (y > 46) c = ((x + (y >> 2) * 6) >> 3) & 1 ? '#7fb4d0' : '#3a5a7a'; // vagues
        else if (r < 12) c = '#f2b43a'; else if (r < 14) c = '#e8761e'; // soleil
        else if (y < 46 && (Math.atan2(dy, dx) * 6 / Math.PI + 12 | 0) % 2 === 0 && r < 40) c = '#e8e4d8'; // rayons
        else c = y < 46 ? '#5fa89a' : '#3a5a7a';
        if (Math.hypot(x - 22, y - 34) < 9 && (Math.atan2(y - 34, x - 22) * 4 / Math.PI + 8 | 0) % 2) c = '#b5483c'; // roue de turbine
        if (Math.hypot(x - 106, y - 34) < 9 && (Math.atan2(y - 34, x - 106) * 4 / Math.PI + 8 | 0) % 2) c = '#b5483c';
        R(g, rand() < 0.06 ? T[rand() * T.length | 0] : c, x, y, 2, 2); R(g, 'rgba(0,0,0,0.25)', x + 1, y + 1, 1, 1); // tessera and grout
      }
    }],
    // letters painted on the concrete, faded red: txt in Cyrillic (ГЭС, unit numbers)
    letters: (txt, backdrop = '#8d918a', ink = '#b5483c') => [256, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, backdrop, 0, 0, 256, 64);
      veil(g, 0.18, () => { for (let i = 0; i < 500; i++) R(g, rand() < 0.5 ? '#000' : '#fff', rand() * 256 | 0, rand() * 64 | 0, 1, 1); });
      g.fillStyle = ink; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 34, 240);
      veil(g, 0.35, () => { for (let i = 0; i < 260; i++) R(g, backdrop, rand() * 256 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1); }); // flaking paint
    }],
    // water of the reservoir and the river: blue #7fb4d0, ripples, pale foam (#e8f2f4); background = base tint
    waterGES: (backdrop = '#6a9ab4', foam = 26) => [64, 64, (g, o) => {
      const { R, rand } = o; R(g, backdrop, 0, 0, 64, 64);
      for (let i = 0; i < 140; i++) R(g, rand() < 0.5 ? '#7fb4d0' : '#5a88a2', rand() * 64 | 0, rand() * 64 | 0, 3 + (rand() * 7 | 0), 1);
      for (let i = 0; i < foam; i++) R(g, '#e8f2f4', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 5 | 0), 1);
      for (let i = 0; i < 10; i++) { const y = rand() * 64 | 0; R(g, 'rgba(214,228,232,0.5)', 0, y, 64, 1); } // sky reflections in long lines
    }, 16],
    // spray mist at the foot of the sprays: round cloud, opaque at the center, transparent at the edge
    // railway track: grey-brown ballast and dark wooden sleepers; one tile = 2 m of track (three sleepers) across the width of the platform (3.6 m)
    laneGES: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#6e6a60', 0, 0, 32, 32); for (let i = 0; i < 130; i++) R(g, rand() < 0.5 ? '#7c786c' : '#5a564c', rand() * 32 | 0, rand() * 32 | 0, 1 + (rand() * 2 | 0), 1);
      for (const y of [2, 13, 23]) { R(g, '#4a3a2a', 5, y, 22, 5); R(g, '#3a2c20', 5, y + 4, 22, 1); } }],
    hazeGES: () => [64, 64, (g) => {
      const d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(240,246,248,0.7)'); d.addColorStop(0.5, 'rgba(232,242,244,0.35)'); d.addColorStop(1, 'rgba(232,242,244,0)');
      g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    }],
    // safety-orange painted sheet metal (overhead crane, gantries, railings): rust streaks, rivets
    tinOrange: (c = '#e8761e') => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.25, () => { for (let i = 0; i < 18; i++) R(g, '#6a3010', rand() * 64 | 0, rand() * 40 | 0, 1, 4 + rand() * 18 | 0); scatter(g, o, 120, '#000'); });
      veil(g, 0.5, () => { for (let x = 4; x < 64; x += 8) { R(g, '#5a2a10', x, 2, 1, 1); R(g, '#5a2a10', x, 61, 1, 1); } });
    }, 4],
    // steel barred railing (drop side of the crest): top rail, bottom rail, one bar every 25 cm, a post every 2 m; the rest is already up to date
    railing: (c = '#e8761e') => [32, 16, (g, o) => { const { R } = o; g.clearRect(0, 0, 32, 16); for (let x = 0; x < 32; x += 4) R(g, c, x, 0, 1, 16); R(g, c, 0, 0, 32, 2); R(g, c, 0, 13, 32, 1); R(g, '#8a4a14', 0, 0, 2, 16); }, 2],
    // the mural of the first building (gable mosaic, 1970s): sun and rays, the dam wall, a high-voltage line, a worker man and a worker woman in profile, the date
    muralBarrage: () => [96, 120, (g, o) => {
      const { R, rand } = o, poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.fill(); };
      R(g, '#d8c9a0', 0, 0, 96, 120);
      for (let k = 0; k < 9; k++) { const a = -0.15 + k * 0.2; poly(k & 1 ? '#e0b060' : '#c9603c', 24, 26, 24 + Math.cos(a) * 130, 26 + Math.sin(a) * 130, 24 + Math.cos(a + 0.2) * 130, 26 + Math.sin(a + 0.2) * 130); } // rayons
      g.fillStyle = '#b5483c'; g.beginPath(); g.arc(24, 26, 15, 0, 7); g.fill(); g.fillStyle = '#e8d8a8'; g.beginPath(); g.arc(24, 26, 9, 0, 7); g.fill(); // soleil
      poly('#7f9aa8', 0, 62, 96, 50, 96, 104, 0, 104); // the reservoir water
      poly('#9aa09a', 30, 104, 44, 44, 96, 40, 96, 104); for (let x = 50; x < 96; x += 9) R(g, '#6d726d', x, 44, 1, 60); // the wall and its blocks
      poly('#3a4a5a', 70, 40, 73, 8, 76, 40); R(g, '#3a4a5a', 64, 14, 18, 2); R(g, '#3a4a5a', 66, 22, 14, 1); for (const x of [65, 73, 81]) R(g, '#3a4a5a', x, 14, 1, 5); // a pylon
      // the woman worker (headscarf) and the man worker (helmet), in profile, turned toward the sun
      poly('#8a3428', 18, 104, 20, 74, 26, 66, 34, 66, 38, 76, 38, 104); g.fillStyle = '#e8c8a0'; g.beginPath(); g.arc(29, 59, 6, 0, 7); g.fill(); poly('#c9603c', 23, 56, 29, 51, 36, 57, 34, 61, 24, 61);
      poly('#3a4a5a', 40, 104, 42, 68, 50, 60, 60, 60, 64, 72, 64, 104); g.fillStyle = '#e8c8a0'; g.beginPath(); g.arc(54, 52, 7, 0, 7); g.fill(); poly('#e0b060', 46, 49, 54, 43, 62, 49, 62, 51, 46, 51);
      poly('#3a4a5a', 58, 66, 78, 52, 80, 55, 62, 72); // the outstretched arm
      R(g, '#b5483c', 0, 104, 96, 16); g.fillStyle = '#f0e8d0'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('НАША ГЭС', 48, 113);
      for (let y = 0; y < 120; y += 2) for (let x = 0; x < 96; x += 2) if (rand() < 0.5) R(g, 'rgba(0,0,0,0.1)', x + 1, y + 1, 1, 1); // tessera joints
    }],
    // Bend direction sign (GOST 10807: "направление поворота"): red chevrons on white
    chevronGES: flip => [32, 16, (g, { R }) => { if (flip) { g.translate(32, 0); g.scale(-1, 1); } R(g, '#f2f0e8', 0, 0, 32, 16); g.fillStyle = '#c8281e';
      for (const x of [3, 17]) { g.beginPath(); g.moveTo(x, 1); g.lineTo(x + 6, 1); g.lineTo(x + 12, 8); g.lineTo(x + 6, 15); g.lineTo(x, 15); g.lineTo(x + 6, 8); g.fill(); } }],
    // ground-floor signboard: white letters on a coloured band
    // leaf of the garrison gate: green sheet metal, frame, a yellow hazard band
    gateGES: () => [64, 32, (g, o) => { const { R, veil, rand } = o; R(g, '#4a6a4a', 0, 0, 64, 32); R(g, '#3a543a', 0, 0, 64, 2); R(g, '#3a543a', 0, 30, 64, 2); R(g, '#3a543a', 0, 0, 2, 32); R(g, '#3a543a', 62, 0, 2, 32); g.fillStyle = '#d8b030'; for (let x = -8; x < 64; x += 16) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x + 8, 20); g.lineTo(x + 16, 12); g.lineTo(x + 8, 12); g.fill(); }
      veil(g, 0.25, () => { for (let i = 0; i < 14; i++) R(g, '#2a2a20', rand() * 64 | 0, rand() * 20 | 0, 1, 3 + rand() * 9 | 0); }); }],
    // the thin roadway without its puddles (under the low sun they threw back white patches): the same drawing, the alpha holes filled in with the asphalt colour
    roadwayGES: (...a) => { const [w, ht, drawing, ...r] = TEXTURES.roadwayFine(...a); return [w, ht, (g, o) => { drawing(g, o); g.globalCompositeOperation = 'destination-over'; g.fillStyle = a[0]; g.fillRect(0, 0, w, ht); g.globalCompositeOperation = 'source-over'; }, ...r]; },
  });
})();
