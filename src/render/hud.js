// The pieces of the race interface that belong to one map: the edge of its panels, its rev counter, its local lettering; and the corner sign, which it only colours. game.js draws the rest, at the same place on every map.
// A map picks pieces by name in th.hud (maps.js): the edge says the place, the rev counter says the car or the place's one idea; how to choose is in docs/ART-STYLE.md.
//   edge { top, bottom: FRIEZES; ends: colour of the knobs of a rod; bolt, frame: colours; scan; round }   the panel stays inside its rectangle, the texts keep their rows
//   gauge: a name of BARS (columns, or a picture, lit from left to right) or of DIALS (rays lit by sector, or a needle)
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
    fret: [['ssssssssssss', 'sddddsssddds', 'sdssdsssdsds', 'sdsdddddddss'], { s: '#8a8468', d: '#4a4a38' }],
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
  // columns: n of them, w wide, on a step of W / n; off: colour unlit; top(f): height; skin(g, x, y, w, h, on, colour, i, red): one column (red: in the red zone). Lit whole, from left to right
  const pebble = i => (i * 7 + 3) % 5;
  const BARS = {
    bamboo: { n: 18, w: 5, off: '#36563e', top: (f, i) => 14 + 30 * f * f + pebble(i) % 3, skin: (g, x, y, w, h, on, c, i) => { // stalks with their knots, a leaf at the tip
      R(g, c, x, y, w - 1, h); if (on) R(g, 'rgba(255,255,255,.35)', x + 1, y, 1, h); for (let q = H - 6 - pebble(i); q > y; q -= 9) { R(g, 'rgba(0,0,0,.55)', x, q, w - 1, 1); R(g, c, x - 1, q - 1, w + 1, 1); }
      R(g, c, x + 1, y - 2, 1, 2); R(g, c, x + 2, y - 3, 2, 1); R(g, c, x - 1, y - 2, 2, 1); } },
    basalt: { n: 14, w: 9, off: '#403c46', top: (f, i) => 13 + 28 * f + pebble(i) * 1.6, skin: (g, x, y, w, h, on, c) => { // six-sided columns, fire inside
      R(g, c, x, y + 1, w - 1, h - 1); R(g, c, x + 1, y, w - 3, 1); R(g, on ? 'rgba(255,240,170,.75)' : 'rgba(255,255,255,.14)', x + 1, y, w - 3, 2); R(g, 'rgba(0,0,0,.32)', x + w - 3, y + 2, 2, h - 2); R(g, 'rgba(0,0,0,.45)', x, y + 13, w - 1, 1); } },
    stairs: { n: 14, w: 9, off: '#34365c', top: f => 8 + 36 * f, skin: (g, x, y, w, h, on, c, i) => { // the great stairway: a tread, and a guard on every other step
      R(g, c, x, y, w, h); R(g, on ? '#fff2c0' : '#3a3a58', x, y, w, 1); R(g, 'rgba(0,0,0,.35)', x + w - 1, y + 1, 1, h - 1); for (let q = y + 7; q < H; q += 7) R(g, 'rgba(0,0,0,.28)', x, q, w, 1);
      if (i % 2) { R(g, c, x + 3, y - 4, 3, 4); R(g, c, x + 4, y - 5, 1, 1); } } },
    glyphs: { n: 9, w: 13, off: '#6a6e58', top: f => 24 + 22 * f, skin: (g, x, y, w, h, on, c, i, red) => { // standing stones with a sign nobody can read, lit one after the other
      R(g, on ? red ? '#9a2a18' : '#8a6a2c' : '#33362a', x, y + 1, w, h - 1); R(g, on ? '#ffe9a0' : '#43463a', x + 1, y, w - 2, 1); R(g, 'rgba(0,0,0,.4)', x + w - 1, y + 2, 1, h - 2);
      SIGNS[i].forEach((r, j) => { for (let q = 0; q < 4; q++) if (r >> 3 - q & 1) R(g, c, x + 2 + q * 2, y + 4 + j * 2, 2, 2); }); R(g, c, x + 2, H - 7, w - 5, 5); } },
    // the bay bridge at night, big wheel behind: the car lights the deck and the cables as it crosses. A picture as wide as the box, not columns: paint(g, on, ink), and over(g, x, y, w, ink): each frame, w = width lit; in the red zone the whole deck turns red
    bridge: { n: 63, paint: (g, on, k) => { const red = Math.round(W * RED), line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let q = 0; q <= n; q++) R(g, c, Math.round(x0 + (x1 - x0) * q / n), Math.round(y0 + (y1 - y0) * q / n), 1, 1); };
        if (!on) { R(g, '#0c1430', 0, 0, W, 42); R(g, '#0a1a34', 0, 42, W, 7); for (let i = 0; i < W; i += 6) { const h = 5 + pebble(i) * 2; R(g, '#1a2148', i, 36 - h, 6, h); R(g, '#c8964a', i + 1 + pebble(i) % 3, 38 - h, 1, 1); } // sky, water, city
          for (let q = 0; q < 24; q++) { const a = q * PI / 12, x = Math.cos(a), y = Math.sin(a); R(g, ['#ff5a9a', '#5ad0ff', '#ffe08a'][q % 3], Math.round(63 + x * 13), Math.round(18 + y * 13), 1, 1); if (q % 3 === 0) line(63, 18, 63 + x * 11, 18 + y * 11, '#3a4478'); } }
        for (const p of [31, 94]) { for (let i = 1; i < 7; i++) for (const e of [p - i * 5, p + i * 5]) line(p, 5 + i, e, 36, on ? e > red ? k.r : '#fff0c0' : '#46507e'); R(g, on ? '#ffffff' : '#7c86ac', p - 1, 2, 3, 43); R(g, k.r, p, 0, 1, 2); }
        R(g, on ? k.c : '#3c4266', 0, 37, red, 5); R(g, on ? k.r : '#64222e', red, 37, W - red, 5); },
      over: (g, x, y, w, k) => { if (w > W * RED) R(g, k.r, x, y + 37, w, 5); rows(g, COUPE, { s: '#dfe4ee', k: '#10131f', r: '#ff2a3a', y: '#ffe08a' }, x + Math.max(0, Math.min(W - 16, w - 15)), y + 30, 16); } },
  };
  const COUPE = ['.....ssssss.....', 'ss..skkkkkks....', '.ssskkkkkkkkss..', 'rsssssssssssssy.', 'rssssssssssssssy', '.skkksssssskkks.', '..kkk......kkk..'];
  const SIGNS = [[15, 9, 11, 8, 15], [6, 9, 6, 4, 14], [9, 15, 4, 15, 9], [14, 2, 15, 8, 14], [4, 14, 5, 7, 4], [15, 1, 13, 9, 15], [9, 6, 15, 6, 9], [7, 4, 14, 2, 15], [15, 11, 15, 9, 9]];
  // dials: pivot (x, y), radius r, from angle a to b; paint(g, d, ink): the fixed face (d.k: thousands of rpm at the end of it); lit(g, d, ink): what the revs uncover by sector; steps: number of rays, lit whole; over(g, d, v): each frame, above the needle (below it in the red zone)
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
    orbit: { ...HALF, y: 44, r: 39, paint: (g, d) => { half(g, d, 27, '#8c8a88'); half(g, d, 25, '#b8b6b0'); for (const [x, y, w] of [[-14, 8, 7], [2, 17, 8], [10, 6, 5], [-4, 3, 4], [-5, 13, 3]]) { R(g, '#8c8a88', d.x + x, d.y - y, w, Math.ceil(w / 2)); R(g, '#d8d6d0', d.x + x, d.y - y + Math.ceil(w / 2), w, 1); } trail(g, d, f => f > RED ? '#a04438' : '#44444f'); }, // the moon, and the capsule that goes round it with the revs
      lit: (g, d, k) => trail(g, d, f => f > RED ? k.r : k.c), over: (g, d, v, k) => { const a = at(d, v.f), x = Math.round(d.x + Math.cos(a) * d.r), y = Math.round(d.y + Math.sin(a) * d.r); R(g, '#101018', x - 4, y - 4, 9, 9); R(g, '#f4f4f0', x - 3, y - 3, 7, 7); R(g, v.f > RED ? k.r : k.c, x - 1, y - 1, 3, 3); } },
    meter: { x: 63, y: 64, r: 52, a: PI * 1.225, b: PI * 1.775, pointer: 1, q0: 29, needle: '#16161c', paint: (g, d, k) => { R(g, '#1a1c1c', 4, 1, 118, 47); R(g, '#e8dcb4', 6, 3, 114, 43); R(g, '#d0c090', 6, 41, 114, 5); for (const q of [1, 2]) arc(g, d, '#2a2a2a', '#d02a1c', d.r + q); ticks(g, d, '#2a2a2a', '#d02a1c'); } }, // control-room instrument
  };
  // 13 feathers round the pivot: [vane, eye near the tip, quill] by feather, and those of the red zone
  const crest = (g, d, tint, red) => { for (let y = 0; y <= d.y; y++) for (let x = 0; x < W; x++) { const u = x - d.x, v = y - d.y, q = Math.hypot(u, v), a = Math.atan2(v || -0.01, u) + PI, i = Math.min(12, Math.floor(a / PI * 13)), l = Math.abs(q * Math.sin(a - (i + 0.5) * PI / 13)), t = (q - 20) / (i % 2 ? 22 : 26);
    if (t < 0 || t > 1 || l > (t < 0.7 ? 2 + 3 * t : 4.1 * Math.sqrt((1 - t) / 0.3))) continue; const c = (i + 0.5) / 13 > RED ? red : tint(i); R(g, l < 0.6 && t < 0.62 ? c[2] : t > 0.62 && t < 0.88 && l < 2.2 ? c[1] : c[0], x, y, 1, 1); } };
  const GOD = ['........yyyyyyyyyyy', '......yyyttyyyyyttt', '.....yyyyttyyyyyttt', '....Ggyyyyyyyyyyyyy', '...GGGGGGGggggggggg', '..GgkkkkkkkGggggggg', '..gkwwwwwwwkggggggg', '..gkwwwwkkwkggggggg', 'yygkwwwwkkwkggggggg', 'yygkwwwwkkwkggggggg', 'yyggkwwwwwkgggggGgg', '...ggkkkkkggggGkkGg', '..ggggggggggggggggg', '..Gkkkkkkkkkkkkkkkk', '..gkwwkrrrrwwkrrrrr', '..gkwwkrrrrwwkrrrpp', '..ggkwkrrrrkwkrrrpp', '...gGkkrrrrrkrrrrpp', '....ggkkkkkkkkkkkpp', '.....gGggggggggggpp', '......GGggggggggGpp', '........GGGGGGG..pp', '................pp.', '...............pp..'].map(r => r + [...r.slice(0, 18)].reverse().join('')); // drawn: the left half and the middle column
  const god = (g, d) => rows(g, GOD, { g: '#3fae5c', G: '#1d6a44', y: '#ffc83a', t: '#35d0c0', w: '#ffffff', k: '#10222a', r: '#8a1c2c', p: '#ff5a8a' }, d.x - 18, d.y - GOD.length + 1, 37);
  const trail = (g, d, c) => { for (let k = 0; k < 25; k++) { const f = (k + 0.5) / 25; put(g, d, f, d.r - 1, c(f), 4); } };

  // ---------- the corner sign, the same on every map but for its colours: which way, how tight, how far; no word to read ----------
  const ICONS = { // cells of 3 units; drawn for the right, mirrored for the left
    bend: ['.......#.....', '.......##....', '..########...', '.##########..', '.#########...', '.###...##....', '.###...#.....', '.###.........', '.###.........', '.###.........', '.###.........', '.###.........'],
    hairpin: ['..#######....', '.#########...', '.##########..', '.###....###..', '.###....###..', '.###....###..', '.###..#######', '.###...#####.', '.###....###..', '.###.....#...', '.###.........', '.###.........'],
  };
  const SIGN = { w: 110, h: 40 }; // the icon stands on the side of the bend, the distance (written by game.js) on the other
  const sign = (kind, left, col) => sheet(SIGN.w, SIGN.h, g => { R(g, '#08080c', 0, 0, SIGN.w, SIGN.h); R(g, col, 1, 1, SIGN.w - 2, SIGN.h - 2); ICONS[kind].forEach((r, j) => { for (let i = 0; i < 13; i++) if (r[left ? 12 - i : i] === '#') R(g, '#08080c', (left ? 4 : SIGN.w - 43) + i * 3, 2 + j * 3, 3, 3); }); });

  function make(HU, { calm, red }) {
    const E = HU.edge, cards = new Map(), ink = { y: HU.y, c: HU.c, r: HU.r };
    const panel = E && ((g, x, y, w, h) => { const k = w * 1000 + h; let c = cards.get(k); if (!c) cards.set(k, c = sheet(w, h, g => { R(g, HU.backdrop, 0, 0, w, h); edge(g, E, w, h); })); g.drawImage(c, Math.round(x), y); });
    const B = BARS[HU.gauge], D = DIALS[HU.gauge] && { ...DIALS[HU.gauge], k: red / 1000 }; let off, on;
    const bars = lit => sheet(W, H, g => { if (B.paint) return B.paint(g, lit, ink); for (let i = 0; i < B.n; i++) { const f = (i + 0.5) / B.n, h = Math.round(B.top(f, i)); B.skin(g, Math.round(i * W / B.n), H - h, B.w, h, lit, !lit ? f > RED ? '#74302c' : B.off : f > RED ? HU.r : HU.lit || HU.c, i, f > RED); } });
    if (B) { off = bars(false); on = bars(true); }
    if (D) { off = sheet(W, H, g => D.paint(g, D, ink)); on = D.lit && sheet(W, H, g => D.lit(g, D, ink)); }
    // rpm: 0 to 1 and a little over · load: how hard the engine pulls · turn: steering of the car (-1 to 1) · vu: the view, which keeps the water level
    const gauge = (B || D || HU.gauge === 'scope') && ((g, x, y, rpm, load, turn, vu) => {
      const f = Math.max(0, Math.min(1, rpm));
      if (B) { const n = Math.round(f * B.n), w = Math.round(n * W / B.n); g.drawImage(off, x, y); if (w) g.drawImage(on, 0, 0, w, H, x, y, w, H); if (B.over) B.over(g, x, y, w, ink); return; }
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
    return { panel, gauge, label, corner };
  }
  G.HUDKIT = { make, drawn, FRIEZES, BARS, DIALS, SIGN };
})(typeof window !== 'undefined' ? window : globalThis);
