// Textures of "steam" (Indian Steam): completes the textures.js catalogue (same conventions: 8 px per metre or a little more, a base tone, grain, joints, wear; `rand` only).
// The pale neutral drawings are tinted by their material (skin-steam.js): one drawing for a whole family of colours. v runs up the walls and up the slope of the roofs.
(() => {
  const grain = (g, { R, rand, veil }, n, a, S) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * S | 0, rand() * S | 0, 1 + (rand() * 2 | 0), 1); });
  // soft uneven patches, wrapped so that the tile has no seam
  const patches = (g, { R, rand, veil }, n, a, S, l = ['#4a3420', '#fff'], big = 8) => veil(g, a, () => { for (let i = 0; i < n; i++) { const x = rand() * S | 0, y = rand() * S | 0, w = 3 + rand() * big | 0, h = 2 + rand() * big * 0.7 | 0; for (const dx of [0, -S]) for (const dy of [0, -S]) { R(g, l[i % l.length], x + dx, y + dy, w, h); R(g, l[i % l.length], x + dx + 1, y + dy - 1, w - 2, h + 2); } } });
  const drips = (g, { R, rand, veil }, n, c, a, S) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, c, rand() * S | 0, rand() * S * 0.5 | 0, 1, S * (0.15 + rand() * 0.35) | 0); });
  // split rock: slanting broken faces, each lit above and dark below, then cracks
  const split = (g, o, S, n, c) => { const { R, rand, veil } = o; R(g, c, 0, 0, S, S);
    // jittered grid (free draws bunch up) of leaning facets: each narrows downwards and leans one way or the other, so that no course appears
    for (let i = 0; i < n; i++) { const q = Math.ceil(Math.sqrt(n)), p = i * 7 % n, x = (p % q + rand()) * S / q | 0, y = ((p / q | 0) + rand()) * S / q | 0, w = 6 + rand() * 8 | 0, h = 6 + rand() * 9 | 0, lean = rand() < 0.6 ? 0.8 : -0.5, t = rand() < 0.5 ? '#14120f' : '#fff4e0';
      for (let k = 0; k < h; k++) { const a = x + k * lean | 0, l = Math.max(1, w * (1 - k / h * 0.7) | 0); for (const dx of [S, 0, -S]) for (const dy of [0, -S]) { veil(g, 0.15, () => R(g, t, a + dx, y + dy + k, l, 1)); veil(g, 0.3, () => { R(g, '#14120f', a + dx + l, y + dy + k, 1, 1); if (k < h / 2) R(g, '#fff4e0', a + dx, y + dy + k, 1, 1); }); } } }
    veil(g, 0.35, () => { for (let i = 0; i < n / 6; i++) { let x = rand() * S | 0, y = rand() * S | 0; for (let k = 0; k < 6; k++) { R(g, '#14120f', x % S, y % S, 1, 2); y += 2; x += rand() < 0.6 ? 1 : 0; } } }); };
  // loose ground: flecks of several tones, patches, tufts (up = their height in pixels)
  const loose = (c, flecks, n, pat, tufts, up = 0) => () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64); patches(g, o, 16, 0.13, 64, pat, 14);
    veil(g, 0.55, () => { for (let i = 0; i < n; i++) R(g, flecks[rand() * flecks.length | 0], rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 2 | 0), 1); }); for (let i = 0; i < (tufts ? 90 : 0); i++) { const x = rand() * 63 | 0, y = rand() * 60 | 0; R(g, tufts[1], x, y + up, 2, 1); R(g, tufts[0], x, y, 1, up); } grain(g, o, 200, 0.1, 64); }, 8];
  Object.assign(TEXTURES, {
    // ---------- walls ----------
    // dressed stone, neutral: 50 cm courses of uneven blocks, each lit on its top edge, dark joints; 4 m per tile
    stoneSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#d8d6d2', 0, 0, 32, 32);
      for (let y = 0; y < 32; y += 4) { const x0 = rand() * 4 | 0; for (let x = x0; x < x0 + 32;) { const w = Math.min(x0 + 32 - x, 5 + (rand() * 4 | 0)), t = rand(); for (const dx of [0, -32]) { veil(g, 0.16, () => R(g, t < 0.5 ? '#3a3024' : '#fff', x + dx, y, w, 4)); veil(g, 0.4, () => R(g, '#2c2620', x + dx, y, 1, 4)); } x += w; } veil(g, 0.42, () => R(g, '#2c2620', 0, y + 3, 32, 1)); veil(g, 0.35, () => R(g, '#fff', 0, y, 32, 1)); }
      patches(g, o, 5, 0.08, 32); drips(g, o, 4, '#2a2a1c', 0.14, 32); grain(g, o, 50, 0.12, 32); }, 4],
    rockSteam: () => [32, 32, (g, o) => { split(g, o, 32, 25, '#948b7e'); grain(g, o, 60, 0.14, 32); }, 4],
    // Indian brick: thin courses, pale lime mortar, uneven firing, a few burnt ones, lime bloom; tinted darker for the sooty walls; 4 m per tile, 16 px per metre
    brickSteam: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#c09078', 0, 0, 64, 64);
      for (let y = 0, k = 0; y < 64; y += 4, k++) for (let x = k & 1 ? -4 : 0; x < 64; x += 8) { const c = ['#a8503c', '#b05a42', '#9c4836', '#ac5640', '#b86a4c', '#7c3c32'][Math.min(5, rand() * 5.4 | 0)]; R(g, c, x, y, 7, 3); veil(g, 0.16, () => R(g, '#ffd8b0', x, y, 7, 1)); if (x < 0) { R(g, c, x + 64, y, 7, 3); veil(g, 0.16, () => R(g, '#ffd8b0', x + 64, y, 7, 1)); } }
      patches(g, o, 12, 0.1, 64, ['#2a1410', '#f0d8b8'], 14); drips(g, o, 7, '#24140e', 0.16, 64); grain(g, o, 160, 0.1, 64); }, 4],
    // lime plaster, neutral: trowel patches, rain runs, two flakes that show the brick; 4 m per tile
    plasterSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#f0ede6', 0, 0, 32, 32); patches(g, o, 12, 0.08, 32, ['#7a5a38', '#fff', '#5a5a4a']); drips(g, o, 7, '#5a4028', 0.13, 32);
      for (let i = 0; i < 2; i++) { const x = rand() * 26 | 0, y = rand() * 27 | 0; veil(g, 0.32, () => { R(g, '#a86a4c', x, y, 4, 2); R(g, '#a86a4c', x + 1, y + 2, 2, 1); }); veil(g, 0.2, () => R(g, '#5a3a28', x, y, 4, 1)); } grain(g, o, 50, 0.07, 32); }, 4],
    // ---------- roofs ----------
    // corrugated iron: a rib every 25 cm down the slope (v), sheets lapped every 2 m, faded red paint, zinc and rust; 4 m per tile, 16 px per metre
    tinSteam: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#98705e', 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 16) R(g, ['#9c6a56', '#a07866', '#8c6656', '#a08478', '#94604a'][rand() * 5 | 0], x, y, 16, 32);
      veil(g, 0.3, () => { for (let i = 0; i < 26; i++) R(g, ['#7a3a20', '#b06038', '#c0b0a4'][i % 3], (rand() * 16 | 0) * 4, rand() * 58 | 0, 4, 5 + rand() * 16 | 0); });
      for (let x = 0; x < 64; x += 4) { veil(g, 0.24, () => R(g, '#fff0dc', x, 0, 1, 64)); veil(g, 0.4, () => R(g, '#2c1610', x + 2, 0, 1, 64)); veil(g, 0.16, () => R(g, '#2c1610', x + 3, 0, 1, 64)); }
      for (const y of [0, 32]) { veil(g, 0.5, () => R(g, '#2c1610', 0, y + 31, 64, 1)); veil(g, 0.4, () => R(g, '#8a4020', 0, y + 27, 64, 4)); } grain(g, o, 120, 0.1, 64); }, 4],
    // slate: staggered rows of 50 cm, a shadow under each, uneven blues; 4 m per tile, 16 px per metre
    slateSteam: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#606874', 0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = y & 8 ? -4 : 0; x < 64; x += 8) { const c = ['#626a76', '#6c7480', '#565e6a', '#666c70', '#5c6672'][rand() * 5 | 0]; for (const dx of x < 0 ? [0, 64] : [0]) { R(g, c, x + dx, y, 8, 8); veil(g, 0.4, () => { R(g, '#181c24', x + dx, y, 1, 8); R(g, '#181c24', x + dx, y + 7, 8, 1); }); veil(g, 0.16, () => R(g, '#fff', x + dx + 1, y + 5, 7, 1)); } }
      patches(g, o, 7, 0.12, 64, ['#5c6a3c', '#20242c'], 10); grain(g, o, 90, 0.1, 64); }, 4],
    // ---------- matters, 2 m per tile ----------
    // planks along v, neutral: 25 cm wide, uneven tones, dark joints, nails, fibres
    boardSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#dcd6cc', 0, 0, 32, 32); for (let x = 0; x < 32; x += 4) { const t = rand(), y = rand() * 32 | 0; veil(g, 0.18, () => R(g, t < 0.5 ? '#1c1008' : '#fff', x, 0, 4, 32)); veil(g, 0.22, () => { for (let i = 0; i < 3; i++) R(g, '#1c1008', x + 1 + (rand() * 3 | 0), rand() * 26 | 0, 1, 4 + rand() * 9 | 0); }); veil(g, 0.55, () => { R(g, '#1c1008', x, 0, 1, 32); R(g, '#1c1008', x, y, 4, 1); R(g, '#1c1008', x + 2, (y + 2) % 32, 1, 1); }); } }, 2],
    barkSteam: () => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, '#76604c', 0, 0, 16, 16); veil(g, 0.35, () => { for (let i = 0; i < 26; i++) R(g, i % 3 ? '#241810' : '#c8b498', rand() * 16 | 0, (rand() * 18 | 0) - 3, 1, 3 + rand() * 6 | 0); }); patches(g, o, 3, 0.2, 16, ['#6a7a48'], 3); }, 2],
    // paint, stone dust, skin, bronze: one quiet speckled matter, neutral
    matterSteam: () => [16, 16, (g, o) => { o.R(g, '#f0f0f0', 0, 0, 16, 16); patches(g, o, 7, 0.09, 16, ['#000', '#fff'], 5); grain(g, o, 24, 0.12, 16); }, 2],
    // riveted plates, neutral: seams every metre, a rivet every 25 cm along them, scratches, rust runs
    platesSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#d4d4d4', 0, 0, 32, 32); patches(g, o, 8, 0.12, 32, ['#000', '#fff'], 9);
      for (const k of [0, 16]) { veil(g, 0.5, () => { R(g, '#000', 0, k, 32, 1); R(g, '#000', k, 0, 1, 32); }); for (let i = 2; i < 32; i += 4) for (const [x, y] of [[i, k + 2], [k + 2, i]]) { R(g, '#fff', x, y, 1, 1); veil(g, 0.5, () => R(g, '#000', x, y + 1, 1, 1)); } } drips(g, o, 5, '#8a4a28', 0.28, 32); grain(g, o, 50, 0.12, 32); }, 2],
    rustSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#9a5838', 0, 0, 32, 32); patches(g, o, 18, 0.28, 32, ['#5c2c1c', '#c07840', '#7a4030', '#84706a'], 8); veil(g, 0.5, () => { for (let i = 0; i < 50; i++) R(g, i & 1 ? '#4a2418' : '#d08a50', rand() * 32 | 0, rand() * 32 | 0, 1, 1); }); drips(g, o, 6, '#4a2014', 0.25, 32); }, 2],
    // coal: broken lumps, one cold bright facet each
    coalSteam: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#121416', 0, 0, 32, 32); for (let i = 0; i < 80; i++) { const x = rand() * 32 | 0, y = rand() * 32 | 0, w = 2 + rand() * 4 | 0, h = 2 + rand() * 3 | 0; for (const dx of [0, -32]) for (const dy of [0, -32]) { R(g, ['#24282a', '#2e3336', '#1c1f22'][i % 3], x + dx, y + dy, w, h); R(g, i % 5 ? '#454c50' : '#7c868c', x + dx, y + dy, w - 1, 1); R(g, '#0c0d0f', x + dx, y + dy + h, w, 1); } } }, 2],
    // jute: coarse weave, darker folds
    juteSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#bc9f6c', 0, 0, 32, 32); veil(g, 0.2, () => { for (let y = 0; y < 32; y += 2) for (let x = y & 2 ? 1 : 0; x < 32; x += 2) R(g, rand() < 0.7 ? '#4a3414' : '#fff0c8', x, y, 1, 1); }); patches(g, o, 7, 0.14, 32, ['#5a3e1c', '#f0dcac']); }, 2],
    // plain cloth, neutral: folds that fall along v, faded patches
    clothSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#ebe8e2', 0, 0, 32, 32); for (let x = 0; x < 32; x += 8) { const k = x + (rand() * 3 | 0); veil(g, 0.22, () => R(g, '#1c1420', k, 0, 2, 32)); veil(g, 0.12, () => R(g, '#1c1420', k + 2, 0, 1, 32)); veil(g, 0.5, () => R(g, '#fff', k + 4, 0, 2, 32)); } patches(g, o, 6, 0.08, 32, ['#3a2a20', '#fff']); grain(g, o, 40, 0.07, 32); }, 2],
    // foliage, neutral: clumps lit from above, dark hollows
    leafSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#c4c8b8', 0, 0, 32, 32); veil(g, 0.5, () => { for (let i = 0; i < 100; i++) { const x = (i % 10 + rand()) * 3.1 | 0, y = ((i / 10 | 0) + rand()) * 3 | 0, w = 2 + (rand() * 2 | 0); R(g, '#fdffd8', x, y, w, 1); R(g, i % 3 ? '#4c5a48' : '#a4ac90', x, y + 1, w, 1 + (i & 1)); } }); }, 2],
    // tea bush: tight small leaves, fresh yellow-green shoots
    teaSteam: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#4a6c34', 0, 0, 32, 32); for (let i = 0; i < 230; i++) { const x = rand() * 32 | 0, y = rand() * 32 | 0; R(g, ['#37542a', '#5a803c', '#6a9246', '#2e4826', '#567a3a'][i % 5], x, y, 2, 1); if (i % 5 === 2) R(g, '#9cba5c', x, y - 1, 1, 1); } }, 2],
    waterSteam: () => [16, 16, (g, { R, rand, veil }) => { R(g, '#547f86', 0, 0, 16, 16); veil(g, 0.4, () => { for (let i = 0; i < 18; i++) { const x = rand() * 16 | 0, y = rand() * 16 | 0; for (const dx of [0, -16]) R(g, i % 3 ? '#35626c' : '#cfe4e2', x + dx, y, 3 + (i & 3), 1); } }); }, 2],
    // falling water: white threads along v
    foamSteam: () => [16, 32, (g, { R, rand }) => { R(g, '#dfe9ea', 0, 0, 16, 32); for (let i = 0; i < 34; i++) { const x = rand() * 16 | 0, y = rand() * 32 | 0, h = 5 + rand() * 12 | 0; for (const dy of [0, -32]) R(g, ['#ffffff', '#bcd0d6', '#f4fafa', '#a4bec6'][i & 3], x, y + dy, 1, h); } }, 2],
    // sash window: white bars, panes of 50 cm, the sky in most, a lamp behind a few; 2 m per tile, 16 px per metre (skin-steam.js makes it glow a little)
    windowSteam: () => [32, 32, (g, { R, rand, veil }) => { for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { const lit = rand() < 0.3; R(g, lit ? '#d89a50' : '#405258', x, y, 8, 8); veil(g, lit ? 0.35 : 0.25, () => { R(g, lit ? '#ffe0a0' : '#a8c0c4', x + 1, y + 1, 6, 3); R(g, '#101820', x + 1, y + 6, 7, 1); }); R(g, '#cfc4a8', x, y, 1, 8); R(g, '#cfc4a8', x, y, 8, 1); } }, 2],
    // painted sign board: old cream paint on lying planks, chips of wood
    signSteam: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#e4d8b8', 0, 0, 32, 32); veil(g, 0.28, () => { for (let y = 7; y < 32; y += 8) R(g, '#4a3420', 0, y, 32, 1); }); patches(g, o, 8, 0.1, 32, ['#7a5228', '#fff']); for (let i = 0; i < 9; i++) R(g, i % 3 ? '#b89c70' : '#80603c', rand() * 30 | 0, rand() * 32 | 0, 1 + (rand() * 3 | 0), 1); drips(g, o, 4, '#6a4424', 0.16, 32); }, 2],
    // ---------- nature of the models, 4 m per tile ----------
    // high rock: blue-grey split faces, old snow greyed on a few ledges (the white of the summits is the zone snow; bright flecks would sparkle from afar)
    hillSteam: () => [32, 32, (g, o) => { const { R, rand } = o; split(g, o, 32, 25, '#6e8080'); for (let i = 0; i < 9; i++) { const x = rand() * 32 | 0, y = rand() * 31 | 0, w = 3 + rand() * 6 | 0; for (const dx of [0, -32]) { R(g, '#a4b4b8', x + dx, y, w, 1); R(g, '#8c9ea2', x + dx + 1, y + 1, w - 2, 1); } } }, 4],
    earthSteam: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#8c6a50', 0, 0, 32, 32); patches(g, o, 9, 0.14, 32, ['#4a3020', '#d0a880']); grain(g, o, 150, 0.18, 32); for (let i = 0; i < 12; i++) { const x = rand() * 31 | 0, y = rand() * 31 | 0; R(g, '#5c4434', x, y + 1, 2, 1); R(g, '#b0967c', x, y, 2, 1); } }, 4],
    grassSteam: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#6a7e46', 0, 0, 32, 32); patches(g, o, 9, 0.16, 32, ['#3c5428', '#b0a860']); for (let i = 0; i < 90; i++) R(g, ['#8a9a56', '#506636', '#7a8c4c', '#a09c5c'][i & 3], rand() * 32 | 0, rand() * 31 | 0, 1, 2); }, 4],
    // ---------- road ----------
    // the running surface, the width of the lane by 24 m: dark brown ballast rolled hard, separate flecks, broad faint patches, nothing that lines up
    ballastSteam: () => [256, 256, (g, o) => { const { R, rand, veil } = o; R(g, '#574b42', 0, 0, 256, 256); patches(g, o, 34, 0.07, 256, ['#1c1410', '#b09478'], 44);
      veil(g, 0.5, () => { for (let i = 0; i < 9000; i++) R(g, ['#40362f', '#6a5c50', '#4a4038', '#75675a', '#352d28'][i % 5], rand() * 256 | 0, rand() * 256 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); }); for (let i = 0; i < 260; i++) { const x = rand() * 254 | 0, y = rand() * 254 | 0; R(g, '#2e2722', x, y + 1, 2, 1); R(g, i & 1 ? '#8c7c6c' : '#7c6e62', x, y, 2, 1); } }, 24],
    // stone setts in staggered courses for the viaduct, the bazaar and the halls; 8 m per tile, 16 px per metre
    pavingSteam: () => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#4c463e', 0, 0, 128, 128); for (let y = 0, k = 0; y < 128; y += 8, k++) { const x0 = k & 1 ? -5 : 0; for (let x = x0; x < x0 + 128;) { let w = 9 + (rand() * 6 | 0); if (x0 + 128 - x - w < 9) w = x0 + 128 - x; const c = ['#7d7466', '#867c6d', '#756c60', '#8c8271', '#7a7268'][rand() * 5 | 0]; for (const dx of [0, 128]) { R(g, c, x + dx, y, w - 1, 7); veil(g, 0.15, () => R(g, '#fff0d8', x + dx, y, w - 1, 1)); } x += w; } }
      patches(g, o, 16, 0.09, 128, ['#2a1e14', '#e8d4b0'], 22); grain(g, o, 700, 0.1, 128); }, 8],
    // parapet ribbon: x = 0 is the top of the wall, y runs along the track; a continuous pale coping, then rough blocks lying along the wall
    parapetSteam: () => [32, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#8e8371', 0, 0, 32, 64); for (let x = 7, k = 0; x < 32; x += 6, k++) for (let y = k & 1 ? -5 : 0, e = y + 64; y < e;) { let l = 9 + (rand() * 6 | 0); if (e - y - l < 8) l = e - y; const t = rand(); for (const dy of [0, 64]) { veil(g, 0.17, () => R(g, t < 0.5 ? '#3a2e20' : '#fff0d4', x, y + dy, 6, l)); veil(g, 0.5, () => { R(g, '#34291e', x + 5, y + dy, 1, l); R(g, '#34291e', x, y + dy, 5, 1); }); } y += l; }
      R(g, '#cdbf9f', 0, 0, 6, 64); R(g, '#e0d3b4', 0, 0, 2, 64); R(g, '#4a3d2e', 6, 0, 1, 64); veil(g, 0.14, () => { for (let i = 0; i < 14; i++) R(g, '#4a3d2e', rand() * 5 | 0, rand() * 62 | 0, 1, 2 + rand() * 4 | 0); R(g, '#2c2c18', 25, 0, 7, 64); }); grain(g, o, 90, 0.1, 64); }],
    // timber sleepers under a track, x across: a tie every 80 cm, dark ballast between, oil down the middle; 8 m per tile
    sleeperSteam: () => [32, 80, (g, o) => { const { R, rand, veil } = o; R(g, '#4e433b', 0, 0, 32, 80); veil(g, 0.5, () => { for (let i = 0; i < 420; i++) R(g, ['#3a302a', '#6a5c50', '#2e2722'][i % 3], rand() * 32 | 0, rand() * 80 | 0, 1, 1); });
      for (let y = 1; y < 80; y += 8) { const c = ['#8a6a4c', '#7c5e44', '#94745a', '#745a46'][rand() * 4 | 0], a = rand() * 2 | 0; R(g, '#241c18', 1 + a, y + 4, 29, 1); R(g, c, 1 + a, y, 29, 4); veil(g, 0.3, () => { R(g, '#ffe8c4', 1 + a, y, 29, 1); R(g, '#2a1c12', 4 + rand() * 18 | 0, y + 2, 7, 1); }); } veil(g, 0.22, () => R(g, '#140e0a', 11, 0, 10, 80)); }, 8],
    // rail, x across: brown web on both edges, polished head in the middle, no joint (it would flicker at speed)
    railSteam: () => [8, 32, (g, { R, rand, veil }) => { R(g, '#5c4436', 0, 0, 8, 32); R(g, '#8c8a86', 2, 0, 4, 32); R(g, '#dcdcd6', 3, 0, 2, 32); veil(g, 0.12, () => { for (let i = 0; i < 6; i++) R(g, '#4a3428', 2 + (rand() * 4 | 0), rand() * 26 | 0, 1, 6); }); }, 4],
    // ---------- grounds of the terrain, 8 m per tile ----------
    groundTeaSteam: loose('#5e7c40', ['#4a6632', '#769450', '#86684a', '#6a8a46'], 460, ['#38522a', '#a8b060', '#7a5c40'], ['#94ae58', '#3e582c'], 2),
    groundForestSteam: loose('#54603c', ['#3c4a2c', '#6c6c42', '#7a5c3c', '#48563a'], 560, ['#28341f', '#7c6844', '#788048'], ['#6e8248', '#303e26'], 2),
    groundEarthSteam: loose('#8a6a50', ['#6e5240', '#a58468', '#7a6452', '#b49a7e'], 520, ['#523824', '#c8a47c']),
    rockFaceSteam: () => [64, 64, (g, o) => { split(g, o, 64, 81, '#868075'); patches(g, o, 9, 0.16, 64, ['#5a6a3c', '#5a4a38'], 9); grain(g, o, 200, 0.12, 64); }, 8],
  });
})();
