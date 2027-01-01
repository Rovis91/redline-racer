// The pieces of the race interface that belong to one map: the edge of its panels, its rev counter, its local lettering; and the corner sign, which it only colours. game.js draws the rest, at the same place on every map.
// A map picks pieces by name in th.hud (maps.js): the edge says the place, the rev counter says the car or the place's one idea; how to choose is in docs/ART-STYLE.md.
//   edge { top, bottom: FRIEZES; ends: colour of the knobs of a rod; bolt, frame: colours; scan; round }   the panel stays inside its rectangle, the texts keep their rows
//   gauge: a name of BARS (columns lit one by one) or of DIALS (rays lit by sector, rings lit from the centre out, or a needle)
//   mark: a name of MARKS, for a vehicle with one gear and no engine: this drawing stands in place of the gear, and no engine speed is written
// Every fixed drawing is painted once in a canvas; a frame costs a few copies, and what moves: needle, water, signal. HU: th.hud · calm: reduced motion · all sizes in HUD units (270 lines).
(function (G) {
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, PALE = '#e8e8e4', PI = Math.PI;
  const sheet = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return c; };
  // rows of pixels: a letter is a colour of `ink`, '.' leaves what is below, ' ' cuts a hole
  const rows = (g, l, ink, x, y, w) => l.forEach((r, j) => { for (let i = 0; i < w; i++) { const k = r[i % r.length]; if (k === ' ') g.clearRect(x + i, y + j, 1, 1); else if (k !== '.') R(g, ink[k], x + i, y + j, 1, 1); } });

  // ---------- edges: 4 rows at the top at most, 3 at the bottom, so that they never touch a text ----------
  const FRIEZES = {
    meander: [['wwwwwwww', 'w.....w.', 'w.www.w.', 'w.w...w.'], { w: '#ffffff' }],
    merlons: [['    gg    ', '  gggggg  ', 'gggttttggg', 'tttttttttt'], { g: '#f0b840', t: '#1f7f86' }],
    picado: [['pppppp.yyyyyy.tttttt.oooooo.', 'p.pp.p.y.yy.y.t.tt.t.o.oo.o.', '.p..p...y..y...t..t...o..o..'], { p: '#ff4f96', y: '#ffd23a', t: '#35d0c0', o: '#ff8a3a' }],
    rod: [['llllllll', 'rrrrrrrr', 'dddddddd'], { l: '#e8604a', r: '#b8382a', d: '#6a1c18' }],
    lava: [['......o............o....', '.oo..oyo....oo....oyo..o', 'oyyooyyyoooyyyooooyyyoyy'], { o: '#e8501c', y: '#ffc04a' }],
    vine: [['ggggggggggggggggggggggggggggggggggggggg', 'gGgg.gGggggg.ggGgg.gggGgggg.gggGgg.gggg', '.g.G..gG.g.G..gg.G..g..gG..G.gg.g.G.G..', '...g...G...g....g..G......G...g.....g..'], { g: '#5fa045', G: '#a4d45c' }],
    truss: [['wwwwwwwwwwww', 's....ss....s', '.s..s..s..s.', '..ss....ss..'], { s: '#8a929c', w: '#ffffff' }],
    pines: [['   g       g       ', '  ggg  g  ggg  g   ', ' ggggggggGgggggggg ', 'gGggGggGggGggGggGgg'], { g: '#2f7a50', G: '#1c4a34' }],
    rail: [['wwwwwwwwwwwwwwww', 'sspsssssssspssss', '..p........p....'], { w: '#f4f0e0', s: '#8a929c', p: '#ff8c1a' }],
    snow: [['wwwwwwwwwwwwwwwwwwwwwww', 'wwwbwwwwwwbwwwwwwwwbwww', 'bwb.bwwbbw..bwwbwwb.bwb', '.w...wb..b...wb.bw...b.'], { w: '#ffffff', b: '#a8d8f4' }],
    kerb: [['ppppppppwwwwwwww', 'ppppppppwwwwwwww', 'ddddddddssssssss'], { p: '#e83f8c', w: '#fff0e0', d: '#98265c', s: '#b0a098' }],
    spikes: [['  g   ', ' ggg  ', '  i   ', 'iiiiii'], { g: '#e0b050', i: '#5c8a6c' }], // the railings of a terrace
    fret: [['ssssssssssss', 'sddddsssddds', 'sdssdsssdsds', 'sdsdddddddss'], { s: '#8a8468', d: '#4a4a38' }],
    stripes: [['y', 'o', 'b'], { y: '#e8b030', o: '#e8702a', b: '#a03a1e' }],
    bulbs: [['rrrrrrr', 'rrywyrr', 'rrywyrr', ' r r r '], { r: '#b73a35', y: '#f4c54e', w: '#fff4d0' }], // the lit edge of a funfair sign
    deco: [['       ii       ', ' g   iiggii   g ', 'gggggggdggggdggg', 'dddddddddddddddd'], { i: '#f4e6ca', g: '#d4af57', d: '#7a5c24' }], // stepped fans
    strata: [['oooooooooooooooooopppooooo', 'pppppopppppppppppppppppppp', 'kkkkkkkkkkkkkkkkkkkkkkkkkk', 'bbgbbbbbbbggbbbbbb.bbbbgbb'], { o: '#c8925a', p: '#f0dcb0', k: '#1c1614', b: '#8a6a48', g: '#6e7c4c' }], // beds of sediment, and the thin dark line of one day
    ribs: [[' ww '.repeat(6) + ' oo ', 'wwws'.repeat(6) + 'ooop', 'wsss'.repeat(6) + 'oppp'], { w: '#cfd9dc', s: '#8a949a', o: '#ff962e', p: '#b8641a' }], // the ribs of a pipe, every seventh painted
    net: [['Looooooooooo', 'L.o.o.o.o.o.', 'Lo.o.o.o.o.o', 'L.o.o.o.o.o.'], { L: '#b9e83f', o: '#ff632c' }], // a safety net and its poles
  };
  function edge(g, E, w, h) {
    const F = E.frame; if (E.scan) for (let j = 1; j < h; j += 2) R(g, E.scan, 0, j, w, 1);
    if (E.ends) { g.clearRect(0, 3, 2, h - 6); g.clearRect(w - 2, 3, 2, h - 6); } // the sheet is narrower than its rods
    if (F) { R(g, F, 0, 0, w, 1); R(g, F, 0, h - 1, w, 1); R(g, F, 0, 0, 1, h); R(g, F, w - 1, 0, 1, h); }
    for (const [l, y] of [[FRIEZES[E.top], 0], [FRIEZES[E.bottom], h - 3]]) if (l) rows(g, l[0], l[1], 0, y, w);
    if (E.ends) for (const x of [0, w - 2]) { R(g, E.ends, x, 0, 2, 3); R(g, E.ends, x, h - 3, 2, 3); }
    if (E.bolt) for (const x of [1, w - 4]) for (const y of [1, h - 4]) { R(g, E.bolt, x, y, 3, 3); R(g, '#1a1a20', x + 1, y + 1, 1, 1); }
    if (E.round) for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) for (const x of [a, w - 1 - a]) for (const y of [b, h - 1 - b]) g.clearRect(x, y, 1, 1);
  }

  // ---------- local lettering: neither font of the game has Cyrillic or Greek, and a few capitals are enough ----------
  const GLYPHS = {
    'Г': [31, 16, 16, 16, 16, 16, 16], 'К': [17, 18, 20, 24, 20, 18, 17], 'Р': [30, 17, 17, 30, 16, 16, 16], 'У': [17, 17, 17, 15, 1, 17, 14], 'С': [14, 17, 16, 16, 16, 17, 14], 'О': [14, 17, 17, 17, 17, 17, 14],
    'Т': [31, 4, 4, 4, 4, 4, 4], 'Ь': [16, 16, 16, 30, 17, 17, 30], 'Υ': [17, 17, 10, 4, 4, 4, 4], 'Σ': [31, 16, 8, 4, 8, 16, 31], 'Α': [14, 17, 17, 31, 17, 17, 17], 'Χ': [17, 17, 10, 4, 10, 17, 17], 'Η': [17, 17, 17, 31, 17, 17, 17],
    'Γ': 'Г', 'Ρ': 'Р', 'Ο': 'О', 'Τ': 'Т' };
  const glyph = k => { const v = GLYPHS[k]; return typeof v === 'string' ? GLYPHS[v] : v; }, drawn = s => !!s && [...s].every(glyph); // drawn: written with these letters, not with a font
  const letters = (g, s, right, y, col) => [...s].forEach((k, i) => glyph(k).forEach((b, j) => { for (let x = 0; x < 5; x++) if (b >> 4 - x & 1) R(g, col, right - s.length * 6 + 1 + i * 6 + x, y + j, 1, 1); }));

  // ---------- rev counters, in a box of 126 × 49 (W × H), foot of the drawing at the bottom ----------
  const W = 126, H = 49, RED = 0.88; // RED: start of the red zone, the same on every map
  // columns: n of them, w wide, evenly spaced over W; paint(g): what stands behind them; off: colour unlit; top(f): height; skin(g, x, y, w, h, on, colour, i, red): one column (red: in the red zone). Lit whole, from left to right
  const pebble = i => (i * 7 + 3) % 5;
  const BARS = {
    bamboo: { n: 18, w: 5, off: '#36563e', top: (f, i) => 14 + 30 * f * f + pebble(i) % 3, skin: (g, x, y, w, h, on, c, i) => { // stalks with their knots, a leaf at the tip
      R(g, c, x, y, w - 1, h); if (on) R(g, 'rgba(255,255,255,.35)', x + 1, y, 1, h); for (let q = H - 6 - pebble(i); q > y; q -= 9) { R(g, 'rgba(0,0,0,.55)', x, q, w - 1, 1); R(g, c, x - 1, q - 1, w + 1, 1); }
      R(g, c, x + 1, y - 2, 1, 2); R(g, c, x + 2, y - 3, 2, 1); R(g, c, x - 1, y - 2, 2, 1); } },
    basalt: { n: 14, w: 9, off: '#403c46', top: (f, i) => 13 + 28 * f + pebble(i) * 1.6, skin: (g, x, y, w, h, on, c) => { // six-sided columns, fire inside
      R(g, c, x, y + 1, w - 1, h - 1); R(g, c, x + 1, y, w - 3, 1); R(g, on ? 'rgba(255,240,170,.75)' : 'rgba(255,255,255,.14)', x + 1, y, w - 3, 2); R(g, 'rgba(0,0,0,.32)', x + w - 3, y + 2, 2, h - 2); R(g, 'rgba(0,0,0,.45)', x, y + 13, w - 1, 1); } },
    arcade: { n: 14, w: 9, off: '#5a3430', top: f => f < 0.36 ? 17 : f < 0.7 ? 32 : 47, skin: (g, x, y, w, h, on, c) => { // an amphitheatre: storeys of arches that light up, one more storey as the horses warm up
      R(g, c, x, y, w, h); for (let q = y; q < H; q += 15) { R(g, on ? '#fff6dc' : '#74443c', x, q, w, 2); R(g, on ? '#7a2a18' : '#2c1418', x + 2, q + 6, 5, 9); R(g, on ? '#7a2a18' : '#2c1418', x + 3, q + 5, 3, 1); } R(g, 'rgba(0,0,0,.3)', x + w - 1, y + 2, 1, h - 2); } },
    stairs: { n: 14, w: 9, off: '#34365c', top: f => 8 + 36 * f, skin: (g, x, y, w, h, on, c, i) => { // the great stairway: a tread, and a guard on every other step
      R(g, c, x, y, w, h); R(g, on ? '#fff2c0' : '#3a3a58', x, y, w, 1); R(g, 'rgba(0,0,0,.35)', x + w - 1, y + 1, 1, h - 1); for (let q = y + 7; q < H; q += 7) R(g, 'rgba(0,0,0,.28)', x, q, w, 1);
      if (i % 2) { R(g, c, x + 3, y - 4, 3, 4); R(g, c, x + 4, y - 5, 1, 1); } } },
    glyphs: { n: 9, w: 13, off: '#6a6e58', top: f => 24 + 22 * f, skin: (g, x, y, w, h, on, c, i, red) => { // standing stones with a sign nobody can read, lit one after the other
      R(g, on ? red ? '#9a2a18' : '#8a6a2c' : '#33362a', x, y + 1, w, h - 1); R(g, on ? '#ffe9a0' : '#43463a', x + 1, y, w - 2, 1); R(g, 'rgba(0,0,0,.4)', x + w - 1, y + 2, 1, h - 2);
      SIGNS[i].forEach((r, j) => { for (let q = 0; q < 4; q++) if (r >> 3 - q & 1) R(g, c, x + 2 + q * 2, y + 4 + j * 2, 2, 2); }); R(g, c, x + 2, H - 7, w - 5, 5); } },
    // the last sunset over the canal: a row of palm trees that catch the light
    palms: { n: 13, w: 9, off: '#241230', top: (f, i) => 17 + 25 * f + pebble(i) * 0.7, paint: g => { ['#3a1a40', '#4e2044', '#642844', '#7c3244'].forEach((c, j) => R(g, c, 0, j * 12, W, 13)); for (let j = 0; j < 20; j++) if (j % 5 !== 4 || j < 8) { const w = Math.round(Math.sqrt(400 - (19 - j) ** 2)); R(g, '#8c3c48', 63 - w, 29 + j, w * 2, 1); } },
      skin: (g, x, y, w, h, on, c) => { for (let q = 4; q < h; q++) R(g, on && q % 3 === 0 ? '#c8641e' : c, x + 4 + (q < 9), y + q, 2, 1); ['.hh...hh.', 'cccc.cccc', 'c..ccc..c', '..ccccc..', '.cc.c.cc.', '.c..c..c.'].forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] !== '.') R(g, on && r[i] === 'h' ? '#fff0c0' : c, x + i, y + j, 1, 1); }); } },
    // the river village: thatched houses on their stilts, a lamp lit in each as the revs reach it
    stilts: { n: 13, w: 9, off: '#35544e', top: (f, i) => 15 + 28 * f + pebble(i) * 0.8, skin: (g, x, y, w, h, on, c) => { R(g, c, x + 3, y, 3, 1); R(g, c, x + 1, y + 1, 7, 1); R(g, c, x, y + 2, 9, 2);
      R(g, on ? '#7a4a28' : '#1e3834', x + 1, y + 4, 7, 6); R(g, on ? '#ffe6a0' : '#2a4a44', x + 3, y + 6, 3, 2); R(g, c, x + 1, y + 10, 1, h - 10); R(g, c, x + 7, y + 10, 1, h - 10); R(g, c, x, y + 10, 9, 1); } },
    // the packed stand: seated in the dark, then on their feet with their arms up
    crowd: { n: 13, w: 9, off: '#3e3a50', top: f => 16 + 32 * f, skin: (g, x, y, w, h, on, c, i, red) => { for (let q = y + 3, j = 0; q < H; q += 11, j++) { const shirt = !on || red ? c : ['#ffc21a', '#40c8ff', '#ffffff', '#5ad860', '#ff8a2a'][(i * 2 + j * 3) % 5], skin = on ? ['#f0b888', '#8a5638', '#d89868'][(i + j) % 3] : '#57506a';
      R(g, shirt, x + 2, q + 5, 5, Math.min(5, H - q - 5)); R(g, skin, x + 3, q + 1, 3, Math.min(4, H - q - 1)); if (on) for (const a of [0, 7]) { R(g, skin, x + a, q - 2, 2, 2); R(g, shirt, x + a, q, 2, Math.min(6, H - q)); } } } },
    // northern lights over the closed pass
    aurora: { n: 21, w: 6, off: '#1c2c54', top: (f, i) => 28 + 19 * f - pebble(i) * 0.6, paint: g => { R(g, '#0a1230', 0, 0, W, H); for (let i = 0; i < 16; i++) R(g, '#8fa8d8', i * 37 % W, i * 11 % 30, 1, 1); for (let i = 0; i < W; i++) { const a = Math.abs((i + 9) % 42 - 21), b = Math.abs((i + 30) % 29 - 14), p = Math.round(Math.min(37 + a * 0.6, 39 + b * 0.6)); R(g, '#e8f4ff', i, p, 1, 3 + i % 3); R(g, '#5a7cb0', i, p + 3 + i % 3, 1, H); } },
      skin: (g, x, y, w, h, on, c, i, red) => { const foot = 34 + Math.round(2 * Math.sin(i * 0.8)), n = foot - y; [[0, 0.25, '#8a6af0'], [0.25, 0.55, '#38b8c8'], [0.55, 0.9, '#50f0a0'], [0.9, 1, '#e0fff0']].forEach(([a, b, l]) => { const t = y + Math.round(n * a); R(g, !on || red ? c : l, x, t, w - 1, y + Math.round(n * b) - t); }); if (on) R(g, 'rgba(255,255,255,.25)', x + 1 + i % 3, y + 3, 1, n - 3); } },
    // the ochre cliffs in the evening sun: layers of colour, a few pines on the ledges
    ochre: { n: 21, w: 6, off: '#5a3a22', top: (f, i) => 13 + 25 * f + [0, 3, 4, 1, -3, -1, 2][i % 7], skin: (g, x, y, w, h, on, c, i, red) => {
      const layers = on ? red ? ['#ff9a70', '#e8482a', '#c03420', '#f06a44'] : ['#ffe0a0', '#f4b040', '#e07a2c', '#c4502a'] : red ? ['#7c3a30', '#6a2a26', '#54201e', '#743028'] : ['#6e4c30', '#5e3e22', '#50301e', '#44261c'];
      for (let u = 0; u < w; u++) for (let q = y + (u === 0 || u === w - 1 ? 1 : 0); q < H; q++) R(g, layers[(Math.floor((H - q + 2 * Math.sin((x + u) / 9)) / 5) + 40) % 4], x + u, q, 1, 1); // the layers run on from one column to the next
      R(g, 'rgba(0,0,0,.28)', x + w - 1, y + 2, 1, h - 2); if (on) R(g, 'rgba(255,250,220,.6)', x + 1, y, w - 2, 1);
      if (i % 7 === 2 || i % 7 === 5) rows(g, ['..g..', '.ggg.', '.gGg.', 'ggGgg', '..k..'], on ? { g: '#6a9a3c', G: '#3f6a2c', k: '#5a3418' } : { g: '#2e3a22', G: '#24301c', k: '#2a1a10' }, x, y - 5, 5); } },
    // the ammunition rack of the tank: brass cases, their noses painted, loaded one after the other
    shells: { n: 13, w: 9, off: '#4a4c38', top: f => 26 + 21 * f, skin: (g, x, y, w, h, on, c, i, red) => { const nose = on ? red ? c : '#8f9a5a' : red ? c : '#383c2c', brass = on ? '#e0ac48' : '#4a4632';
      [1, 1, 3, 3, 5, 5, 5, 7].forEach((l, j) => R(g, nose, x + 4 - (l >> 1), y + j, l, 1)); R(g, on ? '#f0e8c8' : '#4e5040', x + 1, y + 8, 7, 1); R(g, nose, x + 1, y + 9, 7, 3); R(g, brass, x + 1, y + 12, 7, h - 12); R(g, brass, x, H - 3, 9, 3);
      if (on) R(g, '#ffe6a0', x + 2, y + 12, 1, h - 15); R(g, 'rgba(0,0,0,.35)', x + 6, y + 4, 2, h - 7); R(g, 'rgba(0,0,0,.45)', x, H - 4, 9, 1); } },
    // the factory chimneys: each one lights up and smokes in turn, those of the red zone spit fire
    chimneys: { n: 13, w: 9, off: '#5c564e', top: (f, i) => 14 + 25 * f + pebble(i) % 3, skin: (g, x, y, w, h, on, c, i, red) => {
      R(g, on ? '#fff0c8' : c, x, y + 1, w, 2); R(g, c, x + 1, y, w - 2, 1); R(g, c, x + 2, y + 3, 5, h - 3); R(g, c, x + 1, y + 3 + (h >> 1), 7, H); // lip, shaft, wider foot
      if (on) R(g, 'rgba(255,255,255,.4)', x + 2, y + 3, 1, h - 3); R(g, 'rgba(0,0,0,.35)', x + 6, y + 3, 1, h - 3); for (let q = y + 7; q < H; q += 5) R(g, 'rgba(0,0,0,.3)', x + 1, q, 7, 1);
      if (on) rows(g, red ? ['...f.....', '...ff.f..', '..fff.f..', '..fyyff..', '.ffyyyf..', '.fyywyyf.', '..fywyf..'] : ['...sss...', '..sssss..', '..ssSssS.', '...SSSS..', '...ssS...', '..ssS....', '...ss....'], { f: '#ff4a20', y: '#ffc040', w: '#fff6d8', s: '#d8cfc0', S: '#9a9084' }, x, y - 7, w); } },
  };
  const SIGNS = [[15, 9, 11, 8, 15], [6, 9, 6, 4, 14], [9, 15, 4, 15, 9], [14, 2, 15, 8, 14], [4, 14, 5, 7, 4], [15, 1, 13, 9, 15], [9, 6, 15, 6, 9], [7, 4, 14, 2, 15], [15, 11, 15, 9, 9]];
  // dials: pivot (x, y), radius r, from angle a to b; paint(g, d, ink): the fixed face (d.k: thousands of rpm at the end of it); lit(g, d, ink): what the revs uncover by sector; steps: number of rays, lit whole; rings: number of rings, paint(g, d, ink, n) draws n of them lit, the last one is the red zone; over(g, d, v): each frame, above the needle (below it in the red zone)
  const at = (d, f) => d.a + (d.b - d.a) * f, put = (g, d, f, q, c, t = 1) => { const a = at(d, f); R(g, c, Math.round(d.x + Math.cos(a) * q) - (t >> 1), Math.round(d.y + Math.sin(a) * q) - (t >> 1), t, t); };
  const arc = (g, d, c, red, q = d.r + 1) => { for (let f = 0; f <= 1.001; f += 0.01) put(g, d, f, q, f > RED ? red : c, f > RED ? 3 : 1); };
  const ticks = (g, d, c, red, skip = []) => { for (let k = 0; k <= d.k; k++) { if (skip.includes(k)) continue; for (let q = d.r - (k % 2 ? 3 : 6); q <= d.r; q++) put(g, d, k / d.k, q, k / d.k > RED ? red : c, k % 2 ? 1 : 2); } };
  const half = (g, d, r, c) => { for (let j = 0; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); R(g, c, d.x - w, d.y - j, w * 2 + 1, 1); } }; // half disc on the pivot
  const HALF = { x: 63, y: 47, r: 41, a: PI, b: 2 * PI };
  const DIALS = {
    // the drowned pickup: two marks gone, glass cracked, water inside that stops short of the red zone, and a needle that sticks in the crack, 5 % at most, before it jumps (the figure above stays exact, the red zone too)
    drowned: { ...HALF, r: 42, pointer: 1, hold: [0.62, 0.05], paint: (g, d, k) => { half(g, d, d.r, 'rgba(255,196,110,.13)'); for (const q of [1, 2]) arc(g, d, k.c, k.r, d.r + q); ticks(g, d, PALE, k.r, [2, 5]); R(g, '#a8582e', 20, 20, 3, 2); R(g, '#a8582e', 19, 22, 3, 4); R(g, '#7a3c20', 21, 24, 2, 5);
        let x = 74, y = 7; for (const [a, b] of [[3, 5], [-2, 5], [4, 6], [2, 5]]) { for (let q = 0; q < b; q++) R(g, 'rgba(230,242,246,.8)', Math.round(x + a * q / b), y + q, q % 3 ? 1 : 2, 1); x += a; y += b; if (a < 0) for (let q = 1; q < 6; q++) R(g, 'rgba(230,242,246,.6)', x - q, y + q, 1, 1); } },
      over: (g, d, v) => { for (let i = -39; i < 36; i += 3) { const h = Math.round(9 + v.slosh * i * 0.12); if (h > 0) { R(g, 'rgba(60,190,190,.42)', d.x + i, d.y + 1 - h, 3, h); R(g, 'rgba(210,255,250,.8)', d.x + i, d.y + 1 - h, 3, 1); } } } },
    dome: { ...HALF, pointer: 1, needle: '#ffdc50', paint: (g, d, k) => { half(g, d, d.r + 2, '#ffffff'); half(g, d, d.r, '#1f62c4'); half(g, d, 24, '#1a55ae'); arc(g, d, '#ffffff', k.r); arc(g, d, '#ffffff', k.r, d.r); ticks(g, d, '#ffffff', k.r); R(g, '#ffffff', d.x - 4, 1, 9, 3); R(g, '#ffffff', d.x - 2, 0, 5, 1); } }, // a chapel roof under its lantern
    // the feathered serpent, face on: his crest stands up with the revs
    serpent: { ...HALF, steps: 13, paint: (g, d) => { crest(g, d, () => ['#2e6a74', '#3f8088', '#1c4a56'], ['#a03a34', '#b85048', '#6c2628']); god(g, d); },
      lit: (g, d, k) => { crest(g, d, i => i % 2 ? ['#2fd0c8', '#ffe06a', '#12806f'] : ['#52e070', '#ffe06a', '#1c8a44'], [k.r, '#ffc0a0', '#a01c18']); god(g, d); } },
    // the big wheel of the bay at night: its cabins light up one by one, a white spoke is the needle
    wheel: { ...HALF, y: 45, steps: 21, pointer: 1, needle: '#ffffff', paint: (g, d) => { R(g, '#0c1430', 0, 0, W, 43); R(g, '#0a1a34', 0, 43, W, 6); for (let i = 0; i < W; i += 6) { const h = 3 + pebble(i) * 2; R(g, '#1a2148', i, 43 - h, 6, h); }
        cabins(g, d, (i, f) => f > RED ? ['#8a2c34', '#4a2030'] : ['#46507e', '#283058']); for (const s of [-1, 1]) for (let q = 0; q < 10; q++) R(g, '#ffffff', d.x + s * q - (s < 0 ? 1 : 0), d.y + (q >> 2), 2, 2); },
      lit: (g, d, k) => cabins(g, d, (i, f) => f > RED ? [k.r, '#8a1c2c'] : [['#ff5a9a', '#8c3460'], ['#5ad0ff', '#2f6e94'], ['#ffe08a', '#8c7c50']][i % 3]) },
    // Karasu, the crow: it sits in front of the moon, and its eye turns red with the needle
    crow: { ...HALF, r: 42, pointer: 1, q0: 12, needle: '#1a1420', paint: (g, d, k) => { half(g, d, d.r, '#f0dfa6'); for (const [x, y, w] of [[-30, 14, 9], [-14, 33, 7], [12, 29, 11], [24, 12, 7], [-19, 22, 4]]) { half(g, { x: d.x + x, y: d.y - y }, w >> 1, '#dcc786'); R(g, '#dcc786', d.x + x - (w >> 1), d.y - y, w, 2); } for (const q of [1, 2]) arc(g, d, k.c, k.r, d.r + q); ticks(g, d, '#4a3a30', '#c01828');
        R(g, '#1a1420', 0, 46, W, 2); for (let i = 3; i < W; i += 7) { R(g, '#1f4a34', i, 44 + i % 2, 5, 1); R(g, '#2f7a50', i + 1, 45 + i % 2, 5, 1); } rows(g, CROW, { k: '#120e18', b: '#3a3450', g: '#e0a030' }, d.x - 13, d.y - CROW.length, 26); },
      over: (g, d, v, k) => R(g, v.f > RED ? k.r : '#ffffff', d.x - 7, d.y - 16, 2, 2) },
    // the glass canopy of a metro entrance: the panes light up one by one
    canopy: { ...HALF, steps: 15, paint: (g, d) => panes(g, d, () => ['#2c4488', '#24386e'], ['#8a3a48', '#6c2e40']), lit: (g, d, k) => panes(g, d, () => ['#ffe6a0', '#ffc04a'], [k.r, '#d03a34']) },
    // the gilded sun of 1929: its stepped rays light up from left to right, champagne then gold; those of the red zone are burgundy
    sunburst: { ...HALF, steps: 16, paint: (g, d) => rays(g, d, i => i % 2 ? ['#3c3220', '#4c4028', '#62522f'] : ['#4c4028', '#62522f', '#7a673c'], ['#4a1c28', '#5c2432', '#70303e']), lit: (g, d, k) => rays(g, d, i => i < 8 ? ['#e8c88a', '#f6e2b4', '#fff6de'] : ['#c8922c', '#e8b848', '#ffe08c'], ['#8a1c34', k.r, '#ff9a8c']) },
    // the head of the tyrannosaur, from the side: the faster he runs the wider he opens his jaws; he roars in the red zone
    jaws: { rings: 15, paint: (g, d, k, n) => jaws(g, n / d.rings, n === d.rings, k) },
    orbit: { ...HALF, y: 44, r: 39, paint: (g, d) => { half(g, d, 27, '#8c8a88'); half(g, d, 25, '#b8b6b0'); for (const [x, y, w] of [[-14, 8, 7], [2, 17, 8], [10, 6, 5], [-4, 3, 4], [-5, 13, 3]]) { R(g, '#8c8a88', d.x + x, d.y - y, w, Math.ceil(w / 2)); R(g, '#d8d6d0', d.x + x, d.y - y + Math.ceil(w / 2), w, 1); } trail(g, d, f => f > RED ? '#a04438' : '#44444f'); }, // the moon, and the capsule that goes round it with the revs
      lit: (g, d, k) => trail(g, d, f => f > RED ? k.r : k.c), over: (g, d, v, k) => { const a = at(d, v.f), x = Math.round(d.x + Math.cos(a) * d.r), y = Math.round(d.y + Math.sin(a) * d.r); R(g, '#101018', x - 4, y - 4, 9, 9); R(g, '#f4f4f0', x - 3, y - 3, 7, 7); R(g, v.f > RED ? k.r : k.c, x - 1, y - 1, 3, 3); } },
    // the pit of the nine circles, seen from its rim: they catch fire one by one round the horned one, and the ninth is the red zone
    circles: { rings: 9, paint: (g, d, k, n) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x - 62.5) / 63, v = (48.5 - y) / 48, q = (Math.hypot(u, v) - 0.2) / 0.62 * 8, t = q < 8 ? q : 8 + (q - 8) / 2.33, i = Math.floor(t); if (i < 0 || i > 8) continue;
        const [tread, riser] = i === 8 ? n > 8 ? [k.r, '#a01c10'] : ['#74302c', '#4a1e1c'] : i < n ? [PIT[i], '#8a4014'] : ['#4c4440', '#2c2624'], m = (Math.atan2(v, u) / PI * (7 + i * 3) + i / 2) % 1; R(g, t - i < 0.36 ? riser : tread, x, y, 1, 1); if (t - i >= 0.36 && m < 0.1) R(g, 'rgba(0,0,0,.35)', x, y, 1, 1); } // joints of the stone
      rows(g, DEVIL, { k: n > 8 ? k.r : '#8a3426', e: n > 8 ? '#ffffff' : n ? '#ffd060' : '#1c1210' }, 56, 41, 14); } },
    // a toy track seen from the side: a small chrome car climbs the loop with the revs, is at the top at full power and on its way down in the red zone
    loop: { rings: 44, paint: (g, d, k, n) => { const f = n > 43 ? 0.94 : n / 43 * RED; for (const x of [34, 48, 78, 92]) R(g, '#236e99', x, x % 10 === 8 ? 10 : 24, 2, x % 10 === 8 ? 36 : 22); for (const y of [14, 32]) { R(g, '#1c587c', 34, y + 8, 16, 1); R(g, '#1c587c', 78, y + 8, 16, 1); } R(g, '#184c6c', 0, 47, W, 2);
        for (let q = 0; q <= 1.16; q += 0.0025) { const [x, y] = toy(q), red = q > RED, on = q <= f; R(g, q > 1 ? '#7c4426' : on ? red ? k.r : k.y : red ? '#8a3426' : '#7c4426', Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
        const [x, y] = toy(f), [X, Y] = toy(f + 0.01), l = Math.hypot(X - x, Y - y), u = (X - x) / l, v = (Y - y) / l, px = (a, b, c) => R(g, c, Math.round(x + u * a + v * b), Math.round(y + v * a - u * b), 2, 2); for (let a = -5; a <= 5; a++) { for (const b of [3, 4]) px(a, b, n > 43 ? '#ffd0b0' : '#dfe8ee'); if (a > -4 && a < 3) { px(a, 6, '#2c3c48'); px(a, 7, '#ffffff'); } } for (const a of [-3, 3]) px(a, 2, '#14181c'); } },
    meter: { x: 63, y: 64, r: 52, a: PI * 1.225, b: PI * 1.775, pointer: 1, q0: 29, needle: '#16161c', paint: (g, d, k) => { R(g, '#1a1c1c', 4, 1, 118, 47); R(g, '#e8dcb4', 6, 3, 114, 43); R(g, '#d0c090', 6, 41, 114, 5); for (const q of [1, 2]) arc(g, d, '#2a2a2a', '#d02a1c', d.r + q); ticks(g, d, '#2a2a2a', '#d02a1c'); } }, // control-room instrument
    // the pressure gauge of the tank engine: enamel in a brass ring, between the two wheels of the steam valves
    boiler: { ...HALF, r: 39, pointer: 1, needle: '#1c1a18', paint: (g, d, k) => { R(g, '#7a4a28', 0, 40, W, 3); R(g, '#b87840', 0, 40, W, 1); half(g, d, 46, '#6e4a1c'); half(g, d, 45, '#d8a040'); half(g, d, 43, '#f4d080'); half(g, d, 42, '#8a5e24'); half(g, d, 41, '#f4ecd6'); half(g, d, 20, '#e6d8b4');
      for (const q of [0, 1]) arc(g, d, '#2a2622', '#d02a1c', d.r + q); ticks(g, d, '#2a2622', '#d02a1c'); for (const s of [-1, 1]) for (let a = 0; a < 48; a++) { const x = d.x + s * 54, t = a / 48 * 2 * PI; for (const q of [7, 6]) R(g, q > 6 ? '#e05a3a' : '#a02c1c', Math.round(x + Math.cos(t) * q), Math.round(41 + Math.sin(t) * q), 1, 1); if (a % 12 === 0) for (let q = 0; q < 6; q++) R(g, '#c8402a', Math.round(x + Math.cos(t) * q), Math.round(41 + Math.sin(t) * q), 1, 1); } } },
    // the robot vacuum of 1973 under the three stripes painted on the walls of the villa: they colour in with the revs
    rainbow: { ...HALF, paint: (g, d) => { stripes(g, d, ['#5e4426', '#5a3a26', '#4e2c22'], '#74302c'); rows(g, VACUUM, { d: '#983a58', h: '#e08aa0', w: '#f3e9d1', o: '#f08a24', s: '#b85a18', k: '#22140e' }, d.x - 16, d.y - VACUUM.length + 2, 33); },
      lit: (g, d, k) => stripes(g, d, ['#ffd23c', '#ffa02c', '#f47820'], k.r), over: (g, d, v, k) => { for (let q = 24; q < 46; q++) put(g, d, v.f, q, '#fff8e4', 3); for (const x of [-12, 9]) R(g, v.f > RED ? k.r : '#fff0a8', d.x + x, d.y - 6, 4, 3); } },
  };
  const toy = q => { if (q < 0.24) return [5 + q / 0.24 * 58, 45]; if (q > 1) return [63 + (q - 1) / 0.16 * 58, 45]; const a = (q < RED ? (q - 0.24) / (RED - 0.24) : 1 + (q - RED) / (1 - RED)) * PI; return [63 + Math.sin(a) * 20, 25 + Math.cos(a) * 20]; }; // the toy track: 0 to 1, its run in, its ring (the top at RED), then its run out
  // a pair of skis seen from above, tips up: they fill from the tail to the shovel, and the marks on both sides with them
  DIALS.skis = { rings: 24, paint: (g, d, k, n) => { const to = n === d.rings ? 1 : n / (d.rings - 1) * RED, ink = (f, off) => f < to ? f > RED ? k.r : f > 0.56 ? '#b9e83f' : k.c : f > RED ? '#74302c' : off;
    for (let y = 1; y < H; y++) { const f = (H - 1 - y) / (H - 2), w = f > 0.84 ? Math.round(7 * Math.sqrt((1 - f) / 0.16)) : Math.round(5 + 9 * (f - 0.42) ** 2), c = ink(f, '#2b4058'); for (const x of [50, 76]) { R(g, c, x - w, y, w * 2 + 1, 1); R(g, 'rgba(255,255,255,.4)', x - w, y, 1, 1); R(g, 'rgba(0,0,0,.4)', x + w, y, 1, 1); if (f > 0.3 && f < 0.5) R(g, '#18212b', x - 3, y, 7, 1); else if (f < 0.84) R(g, 'rgba(0,0,0,.22)', x, y, 1, 1); } // the binding, the groove
      if (y % 4 === 1) for (const s of [-1, 1]) { const l = 6 + Math.round(24 * f); R(g, ink(f, '#223246'), s < 0 ? 36 - l : 91, y, l, 2); } } } };
  // a pipe seen from inside: its sixteen coils, the far ones small in the middle, lit from the far end towards the eye
  DIALS.coils = { rings: 16, paint: (g, d, k, n) => { const size = i => 0.2 * 5 ** (i / 15); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (Math.abs((x - 62.5) / 62.5) ** 2.6 + Math.abs((y - 24) / 24.5) ** 2.6) ** (1 / 2.6); if (q > 1) continue; const s = Math.log(q / 0.2) / Math.log(5) * 15, i = Math.max(0, Math.ceil(s)), lit = i < n, edge = q / size(i); if (q < 0.17) { R(g, '#05070c', x, y, 1, 1); continue; }
    R(g, s - i < -0.62 ? '#101820' : n === d.rings && i > 12 ? k.r : lit ? i > 12 ? '#ff962e' : i > 6 ? k.c : k.y : i > 14 ? '#74302c' : edge > 0.99 ? '#56666f' : '#33424c', x, y, 1, 1); } } };
  const PIT = ['#d07a24', '#d88428', '#e0902e', '#e89c36', '#f0a840', '#f6b64e', '#fcc660', '#ffd878'], DEVIL = ['.k..........k.', 'kk..........kk', 'kkk.kkkkkk.kkk', '.kkkkkkkkkkkk.', '..kkeekkeekk..', '..kkkekkekkk..', '...kkkkkkkk...', '....kkkkkk....'];
  // 13 feathers round the pivot: [vane, eye near the tip, quill] by feather, and those of the red zone
  const crest = (g, d, tint, red) => { for (let y = 0; y <= d.y; y++) for (let x = 0; x < W; x++) { const u = x - d.x, v = y - d.y, q = Math.hypot(u, v), a = Math.atan2(v || -0.01, u) + PI, i = Math.min(12, Math.floor(a / PI * 13)), l = Math.abs(q * Math.sin(a - (i + 0.5) * PI / 13)), t = (q - 20) / (i % 2 ? 22 : 26);
    if (t < 0 || t > 1 || l > (t < 0.7 ? 2 + 3 * t : 4.1 * Math.sqrt((1 - t) / 0.3))) continue; const c = (i + 0.5) / 13 > RED ? red : tint(i); R(g, l < 0.6 && t < 0.62 ? c[2] : t > 0.62 && t < 0.88 && l < 2.2 ? c[1] : c[0], x, y, 1, 1); } };
  const GOD = ['........yyyyyyyyyyy', '......yyyttyyyyyttt', '.....yyyyttyyyyyttt', '....Ggyyyyyyyyyyyyy', '...GGGGGGGggggggggg', '..GgkkkkkkkGggggggg', '..gkwwwwwwwkggggggg', '..gkwwwwkkwkggggggg', 'yygkwwwwkkwkggggggg', 'yygkwwwwkkwkggggggg', 'yyggkwwwwwkgggggGgg', '...ggkkkkkggggGkkGg', '..ggggggggggggggggg', '..Gkkkkkkkkkkkkkkkk', '..gkwwkrrrrwwkrrrrr', '..gkwwkrrrrwwkrrrpp', '..ggkwkrrrrkwkrrrpp', '...gGkkrrrrrkrrrrpp', '....ggkkkkkkkkkkkpp', '.....gGggggggggggpp', '......GGggggggggGpp', '........GGGGGGG..pp', '................pp.', '...............pp..'].map(r => r + [...r.slice(0, 18)].reverse().join('')); // drawn: the left half and the middle column
  const god = (g, d) => rows(g, GOD, { g: '#3fae5c', G: '#1d6a44', y: '#ffc83a', t: '#35d0c0', w: '#ffffff', k: '#10222a', r: '#8a1c2c', p: '#ff5a8a' }, d.x - 18, d.y - GOD.length + 1, 37);
  const CROW = ['.....kkkkk................', '....kkkkkkk...............', '..ggkkkkkkkk..............', 'ggggkkkkkkkkk.............', '..ggkkkkkkkkkk............', '.....kkkkkkkkkkk..........', '.....kkkkbkkkkkkkk........', '.....kkkkkbbkkkkkkkk......', '.....kkkkkkkbbkkkkkkkk....', '......kkkkkkkkbbbkkkkkkk..', '.......kkkkkkkkkkkkkkkkkkk', '........kkkkkkkkkkkk..kkkk', '..........kkkkkkkk......kk', '...........kk..kk.........', '...........kk..kk.........', '..........gg..gg..........', '.........ggg.ggg..........'];
  const VACUUM = ['............ddddd', '..........ddhhddd', '.........ddhddddd', '........ddddddddd', '......wwwwwwwwwww', '....wwwwwwwwwwwww', '...oooooooooooooo', '..ooooooooooooooo', '.oookkkkkkooooooo', '.oookkkkkkookkkkk', '.oookkkkkkooooooo', '.oookkkkkkookkkkk', '..ookkkkkkooooooo', '..sssssssssssssss', '...wwwwwwwwwwwwww', '....kkkk.........'].map(r => r + [...r.slice(0, 16)].reverse().join('')); // drawn: the left half and the middle column
  const stripes = (g, d, tint, red) => { for (let y = 0; y <= d.y; y++) for (let x = 0; x < W; x++) { const u = x - d.x, v = y - d.y, q = Math.hypot(u, v) - 24, f = (Math.atan2(v || -0.01, u) + PI) / PI; if (q >= 0 && q < 23 && q % 8 < 7) R(g, f > RED ? red : tint[2 - (q >> 3)], x, y, 1, 1); } }; // from the outside in
  // a fan of panes between iron ribs: [outer pane, inner pane], and those of the red zone
  const panes = (g, d, tint, red) => { for (let y = 0; y <= d.y; y++) for (let x = 0; x < W; x++) { const u = x - d.x, v = y - d.y, q = Math.hypot(u, v), a = Math.atan2(v || -0.01, u) + PI, s = a / PI * d.steps, i = Math.min(d.steps - 1, Math.floor(s)), m = Math.abs(s - i - 0.5), l = (0.5 - m) * PI / d.steps * q;
    if (q < 9 || q > 45 - 12 * m * m) continue; const c = (i + 0.5) / d.steps > RED ? red : tint(i); R(g, l < 0.7 || q < 11 || Math.abs(q - 26) < 0.8 || q > 43.5 - 12 * m * m ? '#3fa066' : c[q > 26 ? 0 : 1], x, y, 1, 1); } half(g, d, 5, '#fff0c0'); };
  // a half sun on the pivot and its rays, each made of three steps that widen outwards, one ray in two shorter: [step near the sun, middle, tip]
  const rays = (g, d, tint, red) => { for (let y = 0; y <= d.y; y++) for (let x = 0; x < W; x++) { const u = x - d.x, v = y - d.y, q = Math.hypot(u, v), a = Math.atan2(v || -0.01, u) + PI, s = a / PI * d.steps, i = Math.min(d.steps - 1, Math.floor(s)), l = Math.abs(s - i - 0.5) * PI / d.steps * q, end = i % 2 ? 38 : 45, k = Math.floor((q - 16) / (end - 16) * 3);
    if (q < 16 || k > 2 || l > [1.1, 2.1, 3.1][k]) continue; R(g, ((i + 0.5) / d.steps > RED ? red : tint(i))[k], x, y, 1, 1); } half(g, d, 13, '#7a5c24'); half(g, d, 12, '#d4af57'); half(g, d, 9, '#f4e6ca'); half(g, d, 6, '#d4af57'); };
  // the skull and the jaw of the tyrannosaur as outlines, in units of the dial, the muzzle to the right; the jaw turns round its joint by up to 27 degrees, the skull lifts by 14. open: 0 to 1
  const SKULL = [[-16, 22], [6, 17], [26, 9], [38, 3], [47, 0], [54, 3], [60, 6], [76, 6], [90, 9], [98, 15], [99, 23], [95, 28], [80, 27], [62, 26], [46, 28], [36, 34], [22, 44], [6, 60], [-16, 60]], JAW = [[32, 30], [46, 29], [62, 28], [80, 29], [91, 28], [95, 32], [90, 37], [72, 40], [54, 42], [38, 43], [26, 40]], HINGE = [37, 30];
  const jaws = (g, open, roar, k) => { const about = (P, a) => P.map(([x, y]) => [HINGE[0] + (x - HINGE[0]) * Math.cos(a) - (y - HINGE[1]) * Math.sin(a), HINGE[1] + (x - HINGE[0]) * Math.sin(a) + (y - HINGE[1]) * Math.cos(a)]), up = -0.02 - 0.23 * open, down = 0.02 + 0.46 * open, at = (P, a) => about(P, a).map(([x, y]) => [x * 0.86 + 16, y * 0.86 + 5 - 2 * open]);
    const fill = (P, c) => { const ys = P.map(p => p[1]); for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(H, Math.max(...ys)); y++) { const X = []; P.forEach(([x0, y0], i) => { const [x1, y1] = P[(i + 1) % P.length]; if (y0 <= y + 0.5 !== y1 <= y + 0.5) X.push(x0 + (y + 0.5 - y0) / (y1 - y0) * (x1 - x0)); }); X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.round(X[i]), b = Math.round(X[i + 1]); if (b > a) R(g, c, a, y, b - a, 1); } } };
    const HIDE = '#8a6240', DARK = '#4a3020', PALE2 = '#c49a68', fangs = (X, y, l, a, c) => X.forEach((x, i) => { const h = l * [0.7, 1, 1.25, 0.9, 1.15, 0.8, 1, 0.7][i % 8]; fill(at([[x - 2, y], [x + 2, y], [x - 0.6, y + h]], a), c); });
    fill([...at([[36, 27], [74, 26]], up), ...at([[60, 29]], (up + down) / 2), ...at([[70, 30], [34, 34]], down)], '#4a161c'); // the throat
    fill(at([[38, 29], [56, 26], [72, 26], [80, 28], [70, 31], [40, 34]], down * 0.8), roar ? '#e07068' : '#b04c50'); // the tongue
    fangs([50, 57, 64, 71, 78, 85], 29.5, -5, down, roar ? '#ffe6a8' : '#d8c8a0'); fill(at(JAW, down), DARK); fill(at(JAW.map(([x, y]) => [x * 0.96 + 2.4, y * 0.86 + 4.6]), down), PALE2);
    fangs([50, 56, 62, 68, 74, 80, 86, 92], 26, 7, up, roar ? '#fff4d8' : '#f2e6c8'); fill(at(SKULL, up), DARK); fill(at(SKULL.map(([x, y]) => [x * 0.975 + 1, y * 0.9 + 2.2]), up), HIDE);
    for (const x of [-8, 2, 12, 22, 31]) fill(at([[x, 22 - x * 0.3], [x + 4, 20 - x * 0.3], [x + 5, 33 - x * 0.2], [x + 3, 34 - x * 0.2]], up), DARK); // the stripes of the nape
    fill(at([[58, 7.5], [88, 11], [94, 17], [72, 12.5]], up), PALE2); fill(at([[40, 5.5], [55, 7], [55, 10], [41, 10]], up), DARK); // the ridge of the muzzle, the brow
    fill(at([[45, 11], [51.5, 11], [51.5, 15.5], [45, 15.5]], up), roar ? k.r : '#ffc458'); fill(at([[47.6, 11], [49.4, 11], [49.4, 15.5], [47.6, 15.5]], up), '#14100c'); fill(at([[90, 16], [93.5, 17], [93, 19.5], [90, 19]], up), '#1c1410'); }; // the eye, the nostril
  const cabins = (g, d, tint) => { for (let i = 0; i < d.steps; i++) { const f = (i + 0.5) / d.steps, [cabin, spoke] = tint(i, f); for (let q = 8; q < d.r - 3; q++) put(g, d, f, q, spoke); put(g, d, f, d.r, cabin, 4); } };
  const trail = (g, d, c) => { for (let k = 0; k < 25; k++) { const f = (k + 0.5) / 25; put(g, d, f, d.r - 1, c(f), 4); } };

  // ---------- the corner sign, the same on every map but for its colours: which way, how tight, how far; no word to read ----------
  const ICONS = { // cells of 2 units; drawn for the right, mirrored for the left
    bend: ['.......#.....', '.......##....', '..########...', '.##########..', '.#########...', '.###...##....', '.###...#.....', '.###.........', '.###.........', '.###.........', '.###.........', '.###.........'],
    hairpin: ['..#######....', '.#########...', '.##########..', '.###....###..', '.###....###..', '.###....###..', '.###..#######', '.###...#####.', '.###....###..', '.###.....#...', '.###.........', '.###.........'],
  };
  const MARKS = { mountain: [['.......w.........', '......www........', '......wwb........', '.....wwwbb.......', '....wwwbwbb..w...', '....wcwbbbb.www..', '...wcccbbcbbwwbb.', '..wccccbcccbbcbb.', '.wccccccccccbccbb', 'wcccccccccccccccc'], { w: '#ffffff', b: '#5a7cb0', c: '#88c3e5' }] }; // HU.mark: drawn instead of the gear of a vehicle that has none
  const SIGN = { w: 28, h: 26 }; // the arrow alone, outlined in black; game.js writes the distance under it
  const sign = (kind, left, col) => sheet(SIGN.w, SIGN.h, g => { for (const [c, o] of [['#08080c', 1], [col, 0]]) ICONS[kind].forEach((r, j) => { for (let i = 0; i < 13; i++) if (r[left ? 12 - i : i] === '#') R(g, c, 1 + i * 2 - o, 1 + j * 2 - o, 2 + 2 * o, 2 + 2 * o); }); });

  function make(HU, { calm, red }) {
    const E = HU.edge, cards = new Map(), ink = { y: HU.y, c: HU.c, r: HU.r };
    const panel = E && ((g, x, y, w, h) => { const k = w * 1000 + h; let c = cards.get(k); if (!c) cards.set(k, c = sheet(w, h, g => { R(g, HU.backdrop, 0, 0, w, h); edge(g, E, w, h); })); g.drawImage(c, Math.round(x), y); });
    const B = BARS[HU.gauge], D = DIALS[HU.gauge] && { ...DIALS[HU.gauge], k: red / 1000 }; let off, on, stages;
    const col = i => Math.round(i * W / B.n), bars = lit => sheet(W, H, g => { if (!lit && B.paint) B.paint(g); for (let i = 0; i < B.n; i++) { const f = (i + 0.5) / B.n, h = Math.round(B.top(f, i)); B.skin(g, col(i), H - h, B.w, h, lit, !lit ? f > RED ? '#74302c' : B.off : f > RED ? HU.r : HU.lit || HU.c, i, f > RED); } });
    if (B) { off = bars(false); on = bars(true); }
    if (D && D.rings) stages = Array.from({ length: D.rings + 1 }, (_, n) => sheet(W, H, g => D.paint(g, D, ink, n)));
    else if (D) { off = sheet(W, H, g => D.paint(g, D, ink)); on = D.lit && sheet(W, H, g => D.lit(g, D, ink)); }
    // rpm: 0 to 1 and a little over · load: how hard the engine pulls · turn: steering of the car (-1 to 1) · vu: the view, which keeps the water level
    const gauge = (B || D || HU.gauge === 'scope') && ((g, x, y, rpm, load, turn, vu) => {
      const f = Math.max(0, Math.min(1, rpm));
      if (B) { const n = Math.round(f * B.n), w = n && col(n); g.drawImage(off, x, y); if (w) g.drawImage(on, 0, 0, w, H, x, y, w, H); return; }
      if (stages) { g.drawImage(stages[f > RED ? D.rings : Math.round(f / RED * (D.rings - 1))], x, y); return; }
      if (!D) { // scope: a signal received from the left, up to the revs; beyond, the line is flat
        const t = calm() ? 0 : performance.now() / 260; for (let k = 0; k <= 4; k++) R(g, '#123a22', x, y + 4 + k * 10, W, 1); R(g, '#5a2420', x + Math.round(W * RED), y + 2, W - Math.round(W * RED), 45);
        R(g, '#0f4a28', x, y + 6, Math.round(f * W), 37); for (let i = 0; i < 63; i++) { const q = (i + 0.5) / 63, a = q > f ? 0 : Math.round((5 + 17 * q) * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.55 - t) * Math.cos(i * 0.21 + t * 0.4)))); R(g, q > f ? '#2a7a48' : q > RED ? HU.r : HU.c, x + i * 2, y + 24 - a, q > f ? 2 : 1, a * 2 + 1); }
        R(g, HU.y, x + Math.round(f * (W - 2)), y + 2, 2, 45); return; }
      g.save(); g.translate(x, y); g.drawImage(off, 0, 0);
      if (on) { g.save(); g.beginPath(); g.moveTo(D.x, D.y); g.arc(D.x, D.y, 70, D.a - 0.15, f > 0.999 ? D.b + 0.15 : at(D, D.steps ? Math.round(f * D.steps) / D.steps : f)); g.closePath(); g.clip(); g.drawImage(on, 0, 0); g.restore(); }
      const v = vu.dial || (vu.dial = { slosh: 0 }); v.slosh += ((calm() ? 0 : turn) - v.slosh) * 0.08; v.f = f; const top = D.over && rpm <= RED; if (D.over && !top) D.over(g, D, v, ink); // in the red zone nothing covers the needle
      if (D.pointer) { const h = D.hold, s = h && Math.abs(rpm - h[0]) < h[1] ? h[0] : Math.min(1, rpm + (calm() ? 0 : (Math.random() - 0.5) * 0.012 * load)); // hold: the notch where the needle sticks
        for (let q = D.q0 || 0; q < D.r - 4; q++) put(g, D, s, q, rpm > 0.92 ? HU.r : D.needle || HU.y, 3); if (!D.q0) R(g, PALE, D.x - 2, D.y - 2, 5, 4); }
      if (top) D.over(g, D, v, ink);
      g.restore(); });
    const words = new Map(), label = (g, s, right, y) => { let c = words.get(s); if (c === undefined) words.set(s, c = drawn(s) ? sheet(s.length * 6, 7, q => letters(q, s, s.length * 6 - 1, 0, HU.c)) : null); if (c) g.drawImage(c, right + 1 - c.width, y); return !!c; }; // false: the text is for a font
    const signs = new Map(), corner = (g, x, y, left, hairpin, close) => { const k = +left + 2 * hairpin + 4 * close; let c = signs.get(k); if (!c) signs.set(k, c = sign(hairpin ? 'hairpin' : 'bend', left, close ? HU.r : HU.y)); g.drawImage(c, x, y); }; // close: the last metres, in the alert colour
    const M = MARKS[HU.mark], mark = M && (c => (g, right, y) => g.drawImage(c, right + 1 - c.width, y))(sheet(M[0][0].length, M[0].length, g => rows(g, M[0], M[1], 0, 0, M[0][0].length)));
    return { panel, gauge, label, corner, mark };
  }
  G.HUDKIT = { make, drawn, FRIEZES, BARS, DIALS, MARKS, SIGN };
})(typeof window !== 'undefined' ? window : globalThis);
