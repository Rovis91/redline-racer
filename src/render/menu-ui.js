// The menus' look (a 16-bit racing game: the map's landscape seen from behind a rev counter's red needle): language, number of players, kind of game, rules, cups and maps, online room, players' seats, pause, finish, tournament rounds and trophy.
// game.js owns the state and the actions; it hands draw() a model of the screen each frame. This file only draws, on its own canvas over the game, and turns taps into model.click(i)
// (i: the row; -1, the back button of touch screens, goes to model.back()). 270 real lines whose width follows the window, whole pixels only, flat tones of 16 levels per channel, videos smoothed down to the same pixels;
// then one enlargement, with light scanlines, except over the race. The font: pixel-font.js. The maps' small pictures: map-icons.js. A new map needs its line in LAND and in SURFACE.
(function (G) {
  const H = 270;
  const SURFACE = { orbital: 'ACIER AIMANTÉ', extinction: 'BOUE / CENDRE', whiteout: 'NEIGE DAMÉE', speedland: 'PANNEAUX', extravaganza: 'PAVÉS / PARQUET', dante: 'BOIS / PIERRE', london: 'PAVÉS', roomba: 'MOQUETTE / PARQUET', steam: 'TERRE / PAVÉS', mekong: 'EAU CALME', berlin: 'TERRE / PAVÉS', ville: 'ASPHALTE MOUILLÉ', touge: 'ASPHALTE', wangan: 'ASPHALTE MOUILLÉ', paris: 'PAVÉS / ASPHALTE', canal: 'ASPHALTE', stade: 'TERRE BATTUE', givre: 'NEIGE TASSÉE', terre: 'TERRE', perse: 'ASPHALTE', barrage: 'BÉTON', chapada: 'ASPHALTE / PIERRE', plage: 'ASPHALTE', egee: 'ASPHALTE', area51: 'ASPHALTE', piliers: 'ASPHALTE / TERRE', volcan: 'ASPHALTE', lune: 'RÉGOLITHE', autoroute: 'ASPHALTE', rome: 'PAVÉS / SABLE' };
  // the landscape of each map, at its hour: top, middle and bottom of the sky, sun or moon, far hills, near ground.
  const LAND = { ville: ['#2a0f3a', '#5c1a5e', '#a82a6c', '#ffd23a', '#3a1248', '#1a0a26'], touge: ['#12201c', '#1f3a30', '#3f6248', '#f3e6b0', '#16291f', '#0b1611'], wangan: ['#2a1a18', '#5a2f1e', '#a85a2a', '#ffcf7a', '#3a201a', '#1c100e'], paris: ['#54406c', '#a86a86', '#f0a88e', '#fff0c4', '#5a7a4e', '#2f4632'], canal: ['#5a2a5c', '#c8465a', '#ff8a48', '#ffe08a', '#7a2a58', '#3a1636'], stade: ['#2c1410', '#6a2416', '#b8431e', '#ffd05a', '#4a1a12', '#240c08'],
    givre: ['#4c3a5e', '#9a6e90', '#f0b0a0', '#fff2d8', '#dfe0e4', '#6c6480'], terre: ['#d86a2a', '#ee9440', '#f8c878', '#fff3cc', '#b04a1e', '#6e2a14'], perse: ['#8a3f5c', '#e0764e', '#f8b878', '#fff0c0', '#a8562e', '#5c2a1e'], barrage: ['#7a7a68', '#a8a484', '#dcd0a4', '#fff6d6', '#62665a', '#34382f'], chapada: ['#5c8a5a', '#94b06a', '#d4d48c', '#fff6c8', '#3f6a3a', '#1f3d24'], plage: ['#0f9a96', '#5cc4b0', '#f6e2ae', '#fff8dc', '#1c7a5e', '#8a6a38'],
    orbital: ['#020308', '#0a1a2e', '#2c6a9a', '#eef4f6', '#455762', '#101820'],
    whiteout: ['#3f70ae', '#86b2da', '#f3cfa6', '#fff0c8', '#dbe4f2', '#a9bfd8'], dante: ['#14110f', '#3a2018', '#8a3c1c', '#ffb04a', '#4a3024', '#1a1210'], extinction: ['#2b2521', '#5a4034', '#a35a34', '#ffd9a0', '#5a4a38', '#262019'], speedland: ['#1f5f9e', '#9cc4d4', '#ecd6b4', '#ffe9bf', '#e96b27', '#236e99'], extravaganza: ['#0b1428', '#22365a', '#a8785a', '#f4efdc', '#1d2c48', '#101d30'], london: ['#6f7678', '#8f8f88', '#aaa79c', '#e6dcc6', '#6a5145', '#2b2f2e'], roomba: ['#b98a5e', '#e8b878', '#f3e9d1', '#fff0c8', '#e96a19', '#613b28'], steam: ['#5a83a8', '#a8b4a8', '#efcf98', '#fff0c8', '#36533c', '#1f3024'], mekong: ['#5d7f9c', '#d8b898', '#f2c890', '#ffe6b0', '#4a5c3a', '#24382c'], berlin: ['#5f666c', '#80847f', '#a9a295', '#e8dcc0', '#6b6557', '#3a3a30'], egee: ['#e8b45a', '#f4cf86', '#fbe8bc', '#ffffff', '#d85a3a', '#8a2f2a'], area51: ['#3c2450', '#8a4470', '#ec8e58', '#ffe6a0', '#4a2a4c', '#24142c'], piliers: ['#4a9a80', '#8cc4a0', '#e4ecc4', '#fff2b8', '#2f6a52', '#1a4034'], volcan: ['#a83a2e', '#e4744a', '#f8c092', '#fff0d0', '#4a5a3c', '#24301f'], lune: ['#16130f', '#2c2620', '#4c443a', '#f4ead2', '#8a8070', '#4e473d'], autoroute: ['#8a5a2e', '#cc8a42', '#f4c67e', '#fff2ca', '#5e6a34', '#30391c'], rome: ['#39455e', '#8a7a80', '#ecc48c', '#fff0c8', '#a8482e', '#5a2018'],
    tour: ['#4a2050', '#d0505a', '#ffb058', '#fff2b0', '#7a2a50', '#30122e'] };
  const METAL = { or: ['#552200', '#aa5500', '#ee9900', '#ffcc22', '#ffff99'], argent: ['#333333', '#777777', '#aaaaaa', '#dddddd', '#ffffff'], bronze: ['#331100', '#773311', '#bb6633', '#ee9955', '#ffddaa'], rien: ['#111111', '#222222', '#332222', '#443333', '#554444'] }, TIER = ['or', 'argent', 'bronze'];
  const K0 = '#110000', K1 = '#221111', K2 = '#332222', K3 = '#554433', K4 = '#887755', IV = '#ffeecc', DIM = '#bbaa88', RED = '#ee2200', RL = '#ff7744', RD = '#880000', AM = '#ffaa00', HOT = ['#ffffff', '#ffeecc', '#ffcc77'], GOLD = ['#ffffaa', '#ffdd44', '#ffaa00', '#dd6600'], FIRE = ['#ffcc88', '#ff6633', '#ee2200', '#aa0000'];
  const ICON = { // 12 x 12, one per mode
    solo: '....####....,.....##.....,...######...,..#......#..,.#...#....#.,.#...#....#.,.#...###..#.,.#........#.,.#........#.,..#......#..,...######...', glisse: '........####,.......#####,.......####.,..##....##..,.##....##...,.##...##....,##...##.....,##..##......,##..##......,#...#.......,#...#.......', raceCase: '#..#..#..#..,##########..,#.##..##..#.,#...##..##..,#.##..##..#.,#...##..##..,###########.,#...........,#...........,#...........,#...........',
    broken: '.....#......,.#...#...#..,..#.###.#...,...#####....,..#######...,###########.,..#######...,...#####....,..#.###.#...,.#...#...#..,.....#......', elim: '....####....,....####....,....####....,....####....,.##########.,..########..,...######...,....####....,.....##.....,............,.##########.,.##########.', tourAll: '.##########.,############,#.########.#,#.########.#,.##########.,...######...,....####....,.....##.....,.....##.....,....####....,...######...' };
  const CUPS = { // the emblem of each cup (12 x 12) and its colour
    neon: ['#ff55cc', '......####..,.....####...,....####....,...####.....,..########..,.....####...,....####....,...####.....,..###.......,.###........,.##.........,.#..........'], soleil: ['#ffcc33', '.....##.....,.#...##...#.,..#......#..,....####....,...######...,##.######.##,##.######.##,...######...,....####....,..#......#..,.#...##...#.,.....##.....'],
    terrain: ['#ee8844', '............,....##......,...####.....,...####..#..,..##.##.###.,..#...#####.,.####.######,.###########,############,............,############,............'], histoire: ['#ddcc99', '.....##.....,...######...,.##########.,############,............,.##..##..##.,.##..##..##.,.##..##..##.,.##..##..##.,............,############,############'],
    impossible: ['#77ee66', '....####....,...######...,..##.#####..,..#.######..,.##########.,############,#.##.##.##.#,.##########.,....#..#....,...#....#...,..#......#..,............'],
    demesure: ['#55bbee', '....####....,..########..,.###.##.###.,.##.####.##.,##........##,##........##,##........##,.##......##.,.###....###.,..########..,............,############'] };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => (Math.round(v / 17) * 17).toString(16).padStart(2, '0')).join('');
  const MIX = new Map(), mix = (a, b, k) => { const key = a + b + k; let c = MIX.get(key); if (!c) { const B = rgb(b); if (MIX.size > 3000) MIX.clear(); MIX.set(key, c = hex(rgb(a).map((v, i) => v + (B[i] - v) * k))); } return c; }, PAL = {}, pal = id => PAL[id] || (PAL[id] = (LAND[id] || LAND.canal).map(c => hex(rgb(c))));
  const rnd = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }, canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  G.MenuUI = ({ tr = s => G.__menuTr(s), base = 'assets/' } = {}) => { // tr by default: the text of the map shown. Not a function of game.js, which would keep the first map in memory for good
    const cv = document.body.appendChild(document.createElement('canvas')), out = cv.getContext('2d'), low = canvas(480, H);
    cv.id = 'menu-ui'; cv.hidden = true; cv.style.cssText = 'position:fixed;inset:auto;z-index:8;image-rendering:auto;cursor:pointer';
    let g = low.getContext('2d'), W = 480, K = 3, t = 0, fitKey = '', LINES = null, model = null, hits = [], last = '', t0 = 0, stepT = 0, lastStep = '';
    const img = src => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; }, STILL = {}, still = id => STILL[id] || (STILL[id] = img(base + 'previews/' + id + '.webp')), ART = img(base + 'start-line.webp');
    // videos are fetched whole, so seeking works on a server without range requests (file:// falls back to a plain source)
    const VID = {}, box = document.body.appendChild(document.createElement('div')); box.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const vid = id => { if (!VID[id]) { const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true }), src = base + 'previews/' + id + '.webm', stop = v.stop = new AbortController();
      fetch(src, { signal: stop.signal }).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { v.src = URL.createObjectURL(b); }, () => { if (!stop.signal.aborted) v.src = src; }); box.append(v); VID[id] = v; } return VID[id]; };
    // about 1 MB each: only the row where the player rests is fetched, then its neighbours; a download left behind is dropped, it would hold up the map just chosen
    const REST = 0.2; let wanted = '', wantedT = 0;
    const wants = (ids, near) => { const key = ids.join(); if (key !== wanted) { wanted = key; wantedT = t; }
      for (const [k, v] of Object.entries(VID)) if (!v.src && !ids.includes(k) && !near.includes(k)) { v.stop.abort(); v.remove(); delete VID[k]; }
      if (t - wantedT >= REST) ids.forEach(vid); if (ids.every(i => VID[i] && VID[i].src)) near.forEach(vid); };
    let LASTV = null; // a new video picks up where the previous one was: the openings are alike
    const playOnly = (ids, near = []) => { wants(ids, near); const prev = LASTV && VID[LASTV] && !ids.includes(LASTV) ? VID[LASTV].currentTime : null;
      for (const [k, v] of Object.entries(VID)) if (!ids.includes(k) && !v.paused) v.pause();
      ids.forEach(i => { const v = VID[i]; if (v && v.paused) { if (prev !== null) { const seek = () => { v.currentTime = prev % v.duration; }; if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true }); } v.play().catch(() => { }); } }); if (VID[ids[0]]) LASTV = ids[0]; };

    // ---------- drawing kit: whole pixels, no smoothing ----------
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const grad = (cols, x, y, w, h, n = 12) => { for (let i = 0; i < n; i++) { const at = q => { const u = q / (n - 1) * (cols.length - 1), a = Math.min(cols.length - 2, u | 0); return mix(cols[a], cols[a + 1], u - a); }, y0 = Math.round(y + h * i / n), y1 = Math.round(y + h * (i + 1) / n); R(at(i), x, y0, w, y1 - y0); if (i + 1 < n) for (let q = 0; q < w; q += 2) R(at(i + 1), x + q, y1 - 1, 1, 1); } }; // flat bands, one dotted line at each seam
    const poly = (c, ...p) => { g.fillStyle = c; let y0 = 1e9, y1 = -1e9; for (let i = 1; i < p.length; i += 2) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); } y0 = Math.max(0, Math.round(y0)); y1 = Math.min(H, Math.round(y1));
      for (let y = y0; y < y1; y++) { const X = [], v = y + 0.5; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = p[i + 1], b = p[j + 1]; if ((a <= v) !== (b <= v)) X.push(p[i] + (v - a) / (b - a) * (p[j] - p[i])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.round(X[i]), b = Math.round(X[i + 1]); if (b > a) g.fillRect(a, y, b - a, 1); } } };
    const disc = (c, x, y, r) => { g.fillStyle = c; for (let j = -Math.ceil(r); j < r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j + 0.5) ** 2))); if (w) g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } };
    const line = (c, x0, y0, x1, y1, w) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - w / 2), Math.round(y0 + (y1 - y0) * i / n - w / 2), w, w); };
    const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
    const SMALLER = { X: 'L', L: 'T', T: 't', t: 's' }, TR = new Map(); let trLang = '';
    const said = s => { s = String(s); const l = document.documentElement.lang; if (l !== trLang || TR.size > 2000) { TR.clear(); trLang = l; } let v = TR.get(s); if (v === undefined) TR.set(s, v = tr(s)); return v; };
    // text, y at its top; al: 0 left, 1 centre, 2 right; max: it takes a smaller size rather than overflow; ol, sh: outline and shadow; raw: already translated
    function tx(s, x, y, f, col, { al = 0, max = 1e4, ol, sh, raw } = {}) { if (!raw) s = said(s); if (!s) return 0; const h = f === 's' ? 7 : f === 'X' ? 28 : 14; while (SMALLER[f] && PIXEL.wide(s, f) > max) f = SMALLER[f]; if (f === 's' && h > 7) y += h - 7 >> 1;
      const o = PIXEL.text(s, f, col, ol, sh), w = Math.min(o.w, max), k = w / o.w; g.drawImage(o.c, Math.round(x - w * al / 2) - o.p, Math.round(y) - o.y, Math.round(o.c.width * k), o.c.height); return w; }
    function wrap(s, x, y, col, max, lh = 10) { let l = ''; for (const w of said(s).split(' ')) if (l && PIXEL.wide(l + ' ' + w, 's') > max) { tx(l, x, y, 's', col, { raw: 1, max }); y += lh; l = w; } else l = l ? l + ' ' + w : w; if (l) tx(l, x, y, 's', col, { raw: 1, max }); return y + lh; }
    const LIVE = {}, ready = s => s.videoWidth ? s.readyState > 1 : s.naturalWidth; // LIVE: small canvases kept for next time
    const show = (id, x, y, w, h, fixed) => { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const src = [fixed ? null : VID[id], still(id), ART].find(s => s && ready(s)); if (!src) return; // video (unless fixed), else its still, else the start line; cropped to fill, smoothed down to the menus' pixels
      const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, k = Math.max(w / sw, h / sh); g.imageSmoothingEnabled = true; g.drawImage(src, (sw - w / k) / 2, (sh - h / k) / 2, w / k, h / k, x, y, w, h); g.imageSmoothingEnabled = false; };
    const icon = (k, x, y, z, c) => { g.fillStyle = c; (CUPS[k] ? CUPS[k][1] : ICON[k] || ICON.raceCase).split(',').forEach((r, j) => { for (let i = 0; i < 12; i++) if (r[i] === '#') g.fillRect(Math.round(x) + i * z, Math.round(y) + j * z, z, z); }); };
    const bevel = (x, y, w, h, c = K1, a = K4, b = K0) => { R(b, x, y, w, h); R(a, x, y, w - 1, h - 1); R(b, x + 1, y + 1, w - 1, h - 1); R(c, x + 1, y + 1, w - 2, h - 2); };
    function needle(x, y, w, h, rim = RL, edge = RD) { x = Math.round(x); y = Math.round(y); const k = h / 2, p = (c, o) => poly(c, x - 9 + o * 2, y + k, x + k - 9 + o, y + o, x + w - o, y + o, x + w - o, y + h - o, x + k - 9 + o, y + h - o); poly(K0, x - 7, y + k + 1, x + k - 6, y + 2, x + w + 2, y + 2, x + w + 2, y + h + 2, x + k - 6, y + h + 2);
      p(rim, 0); p(edge, 1); clip(x - 9, y + 1, w + 8, h - 3, () => p(RED, 1)); }
    const plate = (x, y, w, h, on) => on ? bevel(x, y, w, h, RED, RL, RD) : bevel(x, y, w, h, K2); // a row: dark, or red
    const pointed = (x, y, w, h, on) => on ? needle(x, y, w, h) : plate(x, y, w, h); // on the main menu, the cups and the maps, the chosen row is the rev counter's needle
    const label = (s, x, y, w, on, o = {}) => tx(s, x, y, 'T', on ? HOT : IV, { max: w, ...o });
    const button = (s, x, y, w, h, on, i) => { plate(x, y, w, h, on); label(s, x + w / 2, y + (h - 14 >> 1), w - 24, on, { al: 1 }); hit(x, y, w, h, i); };
    function frame(x, y, w, h) { bevel(x - 5, y - 5, w + 10, h + 10, K2); bevel(x - 1, y - 1, w + 2, h + 2, K0, K0, K4); for (const [a, b] of [[x - 4, y - 4], [x + w + 1, y - 4], [x - 4, y + h + 1], [x + w + 1, y + h + 1]]) R(AM, a, b, 3, 3); }
    const card = (x, y, w, h) => { bevel(x, y, w, h); R(RED, x + 3, y + 5, 3, 16); };
    const PATHS = {}, path = id => { if (PATHS[id] !== undefined) return PATHS[id]; const c = (G.MENU_CARDS || {})[id]; if (!c) return (PATHS[id] = null); const P = c.points, xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs); return (PATHS[id] = { P, x0, z0, w: Math.max(...xs) - x0 || 1, h: Math.max(...zs) - z0 || 1, km: c.km }); };
    function minimap(id, x, y, w, h) { const p = path(id); if (!p) return; const k = Math.min((w - 6) / p.w, (h - 6) / p.h), at = q => [x + (w - p.w * k) / 2 + (q[0] - p.x0) * k, y + (h - p.h * k) / 2 + (q[1] - p.z0) * k];
      for (const [c, d] of [[K0, 1], [IV, 0]]) p.P.forEach((q, i) => { const a = at(q), b = at(p.P[(i + 1) % p.P.length]); line(c, a[0] + d, a[1] + d, b[0] + d, b[1] + d, 2); });
      const a = at(p.P[(t * 8 | 0) % p.P.length]); if (t * 4 % 2 < 1.4) R(RED, a[0] - 3, a[1] - 3, 5, 5); } // a car dot running the lap
    function flag(l, x, y, w, h, wave) { x = Math.round(x); y = Math.round(y); // drawn once, then laid down in columns that ripple
      const c = LIVE['flag' + l] || (() => { const o = LIVE['flag' + l] = canvas(w, h), G0 = g; g = o.getContext('2d'); if (l === 'fr') ['#2244bb', '#eeeeee', '#dd2233'].forEach((c, i) => R(c, i * w / 3, 0, w / 3 + 1, h));
        else { R('#223377', 0, 0, w, h); for (const [c, s] of [['#eeeeee', 9], ['#dd2233', 3]]) { line(c, 0, 0, w, h, s); line(c, w, 0, 0, h, s); } R('#eeeeee', w / 2 - 9, 0, 18, h); R('#eeeeee', 0, h / 2 - 9, w, 18); R('#dd2233', w / 2 - 5, 0, 10, h); R('#dd2233', 0, h / 2 - 5, w, 10); } g = G0; return o; })();
      for (let i = 0; i < w; i += 4) { const ph = t * 6 - i * 0.12, dy = wave ? Math.round(Math.sin(ph) * 2) : 0; g.drawImage(c, i, 0, 4, h, x + i, y + dy, 4, h); if (!wave || Math.sin(ph + 1) < -0.3) R(wave ? 'rgba(17,0,0,.2)' : 'rgba(17,0,0,.45)', x + i, y + dy, 4, h); } }

    // ---------- the landscape of a map: sky, sun, clouds, two ridges, then the road line by line ----------
    const SKIES = new Map(), wave = (x, seed) => (Math.sin(x * 0.021 + seed) + Math.sin(x * 0.047 + seed * 2.3) * 0.6 + Math.sin(x * 0.11 + seed) * 0.25 + 1.9) / 3.8;
    const ridge = (c, lit, y, amp, move, seed, x0, x1) => { for (let x = x0; x < x1; x += 2) { const h = Math.round(wave(x + move, seed) * amp / 2) * 2; R(c, x, y - h, 2, h); R(lit, x, y - h, 2, 2); } };
    function land(id, w, h, hz, sx, z = t) { // from the top left corner; hz: the horizon, sx: the vanishing point
      const p = pal(id), sr = Math.round(h * 0.15), key = id + w + 'x' + h; let sky = SKIES.get(key);
      if (!sky) { if (SKIES.size > 40) SKIES.clear(); SKIES.set(key, sky = canvas(w, hz)); const G0 = g; g = sky.getContext('2d'); grad([p[0], p[1], p[2]], 0, 0, w, hz); disc(mix(p[2], p[3], 0.3), sx, hz - sr * 1.5, sr * 1.35); disc(p[3], sx, hz - sr * 1.5, sr); g = G0; }
      g.drawImage(sky, 0, 0);
      if (h > 100) { const c = mix(p[1], p[3], 0.45), d = mix(p[1], p[2], 0.5); for (let i = 0; i < 6; i++) { const cx = (rnd(i) * (w + 160) + z * (2 + i)) % (w + 160) - 80, cy = Math.round(14 + rnd(i + 9) * h * 0.38), cw = 30 + rnd(i + 5) * 46; R(c, cx, cy, cw, 3); R(c, cx + cw * 0.2, cy - 3, cw * 0.5, 3); R(d, cx + 4, cy + 3, cw - 12, 2); }
        ridge(mix(p[4], p[2], 0.45), mix(p[4], p[2], 0.7), hz, 46, z * 3 | 0, 1, 0, w); ridge(p[4], mix(p[4], p[3], 0.35), hz, 24, z * 8 | 0, 4, 0, w); }
      else ridge(p[4], mix(p[4], p[3], 0.35), hz, h * 0.24, 0, sx + 2, 0, w);
      const D = h - hz, a1 = mix(p[5], p[4], 0.5), r0 = mix(p[5], '#666666', 0.5), r1 = mix(p[5], '#777777', 0.6), bend = Math.sin(z * 0.25) * w * 0.16;
      for (let j = 0; j < D; j++) { const q = (j + 1) / D, on = Math.floor(3.2 / (q + 0.06) + z * 7) & 1, c = sx + bend * (1 - q) ** 2 - bend, hw = 2 + q * w * 0.2, rw = Math.max(1, hw * 0.14), y = hz + j; R(on ? p[5] : a1, 0, y, w, 1); R(on ? '#ffffff' : '#cc3322', c - hw - rw, y, (hw + rw) * 2, 1); R(on ? r0 : r1, c - hw, y, hw * 2, 1); if (on) R(p[3], c - Math.max(1, hw * 0.03), y, Math.max(1, hw * 0.06), 1); }
    }
    const SMALL = {}, thumb = id => SMALL[id] || (SMALL[id] = (() => { const o = canvas(28, 20), G0 = g; g = o.getContext('2d'); G.MAP_ICONS[id]({ R, poly, disc, line }); g = G0; return o; })());
    function backdrop(id) { land(id, W, 206, 148, Math.round(W * 0.23)); R(K0, 0, 204, W, 2); bevel(0, 206, W, 64, K1); R(RED, 0, 209, W, 1); } // the road, then the dashboard
    const QUIET = {}; // behind the maps: one still, dark landscape, the same for all maps
    const quiet = () => g.drawImage(QUIET[W] || (QUIET[W] = (() => { const o = canvas(W, H), G0 = g; g = o.getContext('2d'); land('tour', W, H, 190, Math.round(W * 0.23), 0); R('rgba(17,0,0,.8)', 0, 0, W, H); g = G0; return o; })()), 0, 0);
    const logo = (dx = 0) => { tx('REDLINE', 16 + dx, 10, 'X', HOT, { ol: K0, sh: RD, raw: 1 }); tx('RACER', 16 + dx, 45, 'X', FIRE, { ol: K0, sh: K0, raw: 1 }); };
    const VEIL = 'rgba(17,0,0,.62)', veil = () => R(VEIL, 0, 0, W, H); // the race, darkened, behind the pause and the boards

    // ---------- the trophy: a faceted cup that turns, in front of a rev counter ----------
    const PRO = [[.29, 0], [.29, .06], [.17, .09], [.07, .15], [.055, .25], [.11, .29], [.055, .33], [.15, .39], [.27, .50], [.335, .68], [.36, .93], [.39, .95], [.39, 1]], EAR = [[.33, .86], [.47, .87], [.545, .80], [.53, .68], [.43, .57], [.24, .50]], CUP = {}; // [radius, height], from the foot to the rim
    function cup(cx, foot, h, k, id) { // id: the cup whose emblem is engraved on it
      const P = METAL[k], w = Math.ceil(h * 1.2) + 6, hh = Math.ceil(h * 1.15) + 6, [o, ink] = CUP[k + h] || (CUP[k + h] = [canvas(w, hh), canvas(w, hh)]), G0 = g, X = w >> 1, B = hh - Math.ceil(h * .07) - 3, n = 12, d = Math.PI * 2 / n, turn = Math.floor(t * 8) / 8 * 0.35 % d, at = (i, a) => [X + PRO[i][0] * h * Math.sin(a), B - PRO[i][1] * h + PRO[i][0] * h * 0.2 * Math.cos(a)], top = PRO.length - 1;
      g = o.getContext('2d'); g.clearRect(0, 0, w, hh);
      for (const s of [-1, 1]) for (const [c, lw, q] of [[P[1], .08, 0], [P[s < 0 ? 3 : 2], .045, .005], [P[4], .012, .018]]) for (let i = 0; i < 5; i++) line(c, X + s * EAR[i][0] * h - q * h, B - (EAR[i][1] + q) * h, X + s * EAR[i + 1][0] * h - q * h, B - (EAR[i + 1][1] + q) * h, Math.max(1, Math.round(lw * h)));
      poly(P[0], ...Array.from({ length: 24 }, (_, i) => at(top, i / 24 * Math.PI * 2)).flat());
      for (let i = 0; i < top; i++) for (let j = -n / 4 - 1; j <= n / 4; j++) { const a = turn + j * d, m = a + d / 2, a0 = Math.max(-Math.PI / 2, a), a1 = Math.min(Math.PI / 2, a + d); if (a0 >= a1) continue;
        const l = Math.max(0, Math.min(3.99, (Math.cos(m + 0.75) * 0.72 + 0.34 - Math.sign(PRO[i + 1][0] - PRO[i][0]) * 0.14 + (i === top - 1 ? 0.12 : 0)) * 4)), q = l | 0; poly(mix(P[q], P[q + 1], Math.round((l - q) * 2) / 2), ...at(i, a0), ...at(i, a1), ...at(i + 1, a1), ...at(i + 1, a0)); }
      { const z = Math.round(h / 46), x = X - z * 6, y = Math.round(B - h * .74) - z * 5; icon(id, x + 1, y + 1, z, P[4]); icon(id, x, y, z, P[0]); }
      g = ink.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(o, 0, 0); g.globalCompositeOperation = 'source-in'; R(K0, 0, 0, w, hh); g = G0;
      const x = Math.round(cx - X), y = Math.round(foot - B); for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) g.drawImage(ink, x + a, y + b); g.drawImage(o, x, y);
      if (k !== 'rien') { const u = t * 0.7 % 1, [sx, sy] = [[-.27, .88], [.2, .7], [-.12, .55]][(t * 0.7 | 0) % 3], z = u < 0.4 ? Math.round(Math.sin(u / 0.4 * Math.PI) * 6) : 0, q = Math.round(cx + sx * h), r = Math.round(foot - sy * h); if (z) { R('#ffffff', q - z, r, z * 2 + 1, 1); R('#ffffff', q, r - z, 1, z * 2 + 1); R('#ffffff', q - 1, r - 1, 3, 3); } } // a glint
    }
    // the end of a cup: a scene of its own, drawn once a width, then what moves in it
    const SCENES = {
      neon() { grad(['#110022', '#331155', '#aa2288', '#ff6699'], 0, 0, W, 190, 16); disc('#ff4488', W * .24, 150, 74); disc('#ffaa66', W * .24, 150, 66); for (let i = 0; i < 6; i++) R('#aa2288', 0, 122 + i * 12, W * .24 + 80, 2 + i);
        for (const [c, win, s, top] of [['#331144', '#885599', 3, 96], ['#110022', '#44ddee', 8, 60]]) for (let x = -6, i = s; x < W; i++) { const w = 22 + rnd(i) * 26 | 0, h = 30 + rnd(i + 50) * top * (Math.abs(x + w / 2 - W * .24) < 62 ? .3 : 1) | 0; R(c, x, 190 - h, w, h); for (let a = 4; a < w - 4; a += 6) for (let b = 5; b < h - 4; b += 7) if (rnd(i * 91 + a * 7 + b) > .55) R(rnd(a + b * i) > .7 ? '#ff55cc' : win, x + a, 190 - h + b, 2, 3); x += w + 2; }
        R('#110022', 0, 190, W, 80); for (let y = 0; y < 9; y++) R(mix('#ff55cc', '#331155', y < 2 ? .4 : 0), 0, 190 + y * y * 1.1, W, 1); for (let i = -14; i < 15; i++) line('#aa2288', W * .5 + i * 16, 190, W * .5 + i * 62, H, 1); },
      soleil() { grad(['#ee5533', '#ff9944', '#ffdd77'], 0, 0, W, 170); disc('#ffee99', W * .24, 118, 88); disc('#ffffcc', W * .24, 118, 78); ridge('#aa5544', '#cc7755', 170, 34, 0, 2, W * .5, W); grad(['#33bbaa', '#118888', '#115566'], 0, 170, W, 60); for (let i = 0; i < 40; i++) R(i % 3 ? '#77ddcc' : '#ffffcc', W * .24 + (rnd(i) - .5) * (60 + i * 5), 172 + i * 1.3, 6 + rnd(i + 9) * 14, 1);
        for (let y = 0; y < 48; y++) R(y < 2 ? '#ffffff' : y < 5 ? '#ccaa66' : '#eecc88', 0, 222 + y, W, 1); for (const [x, h, d] of [[W * .47, 176, 1], [W - 10, 205, -1], [6, 150, 1]]) { for (let i = 0; i < 30; i++) R(i & 1 ? '#553322' : '#774433', x + d * Math.sin(i / 19) * 12, 240 - i * h / 30, 6, h / 30 + 1); const cx = x + d * 12, cy = 240 - h; for (const [a, b] of [[-46, 14], [-40, -12], [-14, -24], [18, -22], [42, -8], [44, 18], [-22, 32], [22, 34]]) { poly('#113322', cx, cy - 3, cx + a * .6, cy + b * .45 - 12, cx + a, cy + b, cx + a * .55, cy + b * .5 - 2, cx + 3, cy + 5); poly('#227744', cx, cy - 3, cx + a * .6, cy + b * .45 - 12, cx + a, cy + b, cx + a * .55, cy + b * .5 - 7); } } },
      terrain() { grad(['#4488bb', '#99ccdd', '#ffeecc'], 0, 0, W, 196); for (const [x, y, w] of [[.02, 70, 130], [.3, 34, 170], [.62, 60, 150], [.95, 40, 160]]) { const X = W * x; poly('#556688', X - w, 197, X, y, X + w, 197); poly('#334466', X, y, X + w, 197, X + w * .15, 197); poly('#ffffff', X - w * .3, y + (190 - y) * .3, X, y, X + w * .3, y + (190 - y) * .3, X + w * .14, y + (190 - y) * .22, X, y + (190 - y) * .36, X - w * .14, y + (190 - y) * .24); }
        for (const [x, y, w] of [[-20, 130, 90], [W * .4, 150, 70], [W * .8, 124, 130]]) { poly('#993311', x, 200, x + 10, y, x + w - 10, y, x + w, 200); poly('#cc5522', x, 200, x + 10, y, x + w * .5, y, x + w * .4, 200); R('#ee8844', x + 10, y, w - 20, 3); for (let i = 1; i < 4; i++) R('#882211', x + 6, y + i * 14, w - 12, 2); } grad(['#cc6633', '#994422', '#552211'], 0, 196, W, 74, 7); for (const s of [-1, 1]) for (let i = 0; i < 19; i++) R('#441100', W * .24 + s * (26 + i * 3) - 4, 197 + i * 4, 6 + i / 2, 2); },
      histoire() { grad(['#332244', '#885566', '#eeaa77', '#ffddaa'], 0, 0, W, 196, 16); disc('#ffeecc', W * .24, 96, 40); const c = '#553344', d = '#331122', B = 200, at = u => Math.round(W * u); // Rome, Persia, the age of steam, London, Berlin
        poly(c, at(.02), B - 58, at(.13), B - 88, at(.24), B - 58); for (let i = 0; i < 5; i++) R(c, at(.03) + i * at(.045), B - 58, 8, 58); R(c, at(.02), B - 6, at(.22), 8); disc(c, at(.36), B - 46, 26); R(c, at(.36) - 26, B - 46, 52, 46); poly(c, at(.36) - 4, B - 70, at(.36), B - 92, at(.36) + 4, B - 70); for (const s of [-40, 34]) { R(c, at(.36) + s, B - 96, 6, 96); R(c, at(.36) + s - 2, B - 84, 10, 4); }
        for (const [a, h] of [[.52, 104], [.565, 82]]) { R(c, at(a), B - h, 12, h); R(c, at(a) - 2, B - h, 16, 5); for (let i = 0; i < 5; i++) disc('#aa7777', at(a) + 8 + i * 11, B - h - 10 - i * 8, 6 + i * 2); } R(c, at(.5), B - 34, at(.13), 34); R(c, at(.72), B - 126, 22, 126); R(c, at(.72) - 3, B - 132, 28, 7); poly(c, at(.72) - 1, B - 132, at(.72) + 11, B - 168, at(.72) + 23, B - 132); disc('#ffddaa', at(.72) + 11, B - 112, 8); R(d, at(.72) + 11, B - 118, 1, 7); R(d, at(.72) + 11, B - 112, 5, 1);
        R(c, at(.9), B - 170, 4, 170); disc(c, at(.9) + 2, B - 112, 12); R(c, at(.9) - 1, B - 100, 7, 100); R(d, 0, B, W, 70); for (let y = 0; y < 6; y++) { const Y = B + 2 + y * y * 1.9; R('#775555', 0, Y, W, 2 + y * 3); for (let x = 0; x < 16; x++) R(d, W * .5 + (x - 8 + (y & 1) / 2) * (26 + y * 10), Y, 1 + y / 3, 3 + y * 4); } },
      demesure() { SCENES.impossible(); }, // shortcut: borrows a scene, its own comes when its maps leave DRAFTS
      impossible() { grad(['#000011', '#110022', '#331133'], 0, 0, W, 210); for (let i = 0; i < 90; i++) R(['#ffffff', '#99aacc', '#ffcc99'][i % 3], rnd(i) * W, rnd(i + 200) * 180, 1 + (i % 11 === 0), 1 + (i % 11 === 0)); const X = W * .24, Y = 104; for (let i = 0; i < 12; i++) disc(mix('#ff8844', '#550022', i / 11), X + 22 - i * 1.4, Y - 16 + i * 1.6, 88 - i * .4 - (11 - i) * 5.6); for (let i = 0; i < 3; i++) line('#ffcc88', X - 130, Y + 34 + i * 3, X + 130, Y - 38 + i * 3, 1);
        disc('#99aabb', W * .9, 40, 20); disc('#667788', W * .9 + 5, 44, 5); disc('#667788', W * .9 - 8, 34, 4); ridge('#220011', '#771122', 210, 62, 0, 3, 0, W); R('#220011', 0, 208, W, 62); for (let i = 0; i < 11; i++) { let x = rnd(i + 3) * W, y = 212; for (let k = 0; k < 6; k++) { const nx = x + (rnd(i * 7 + k) - .5) * 40, ny = y + 11; line('#aa2200', x, y, nx, ny, 4); line('#ffaa33', x, y, nx, ny, 1 + (k > 2)); x = nx; y = ny; } } } };
    const SET = {}, scene = id => { const k = id + W; g.drawImage(SET[k] || (SET[k] = (() => { const o = canvas(W, H), G0 = g; g = o.getContext('2d'); SCENES[id](); g = G0; return o; })()), 0, 0); };
    const confetti = x1 => { for (let i = 0; i < 44; i++) { const x = rnd(i) * x1 + Math.sin(t * 1.6 + i) * 6, y = (rnd(i + 99) * 300 + t * (22 + rnd(i + 7) * 30)) % 290 - 10, f = (t * 6 + i | 0) % 3; R([IV, '#ffdd44', RED, '#ffffff'][i % 4], x, y, [4, 2, 3][f], [2, 4, 3][f]); } };

    const hit = (x, y, w, h, i) => hits.push([x, y, w, h, i]);
    const slide = (i, from = t0) => { const u = Math.min(1, Math.max(0, (t - from - i * 0.05) / 0.22)); return (1 - u) ** 3; }; // 1 → 0 as an item slides in
    const RX = () => Math.round(Math.max(214, W * 0.445)), RW = () => W - RX() - 14; // the right-hand display
    const choices = (items, sel, skin, y0 = 92) => items.forEach(([l, s], i) => { const on = sel === i, x = Math.round(16 + (on && skin === pointed ? 10 : 0) - slide(i + 1) * 220), y = y0 + i * 53; skin(x, y, 176, 45, on); tx(l, x + 14, y + 5, 'L', on ? HOT : IV, { max: 156 }); wrap(s, x + 14, y + 24, on ? '#ffffff' : DIM, 156, 9); hit(x, y, 176, 45, i); }); // the plates of the left column

    // ---------- screens ----------
    function drawTitle(m) { // the front page: the logo, then the language, English first
      land('canal', W, H, 176, W >> 1); const dx = -slide(0) * W; tx('REDLINE', W / 2 + dx, 14, 'X', HOT, { ol: K0, sh: RD, al: 1, raw: 1 }); tx('RACER', W / 2 - dx, 49, 'X', FIRE, { ol: K0, sh: K0, al: 1, raw: 1 });
      [['en', 'ENGLISH'], ['fr', 'FRANÇAIS']].forEach(([l, n], k) => { const on = m.lang === l, x = Math.round(W / 2 - 150 + k * 160 + slide(k + 1) * (k ? 300 : -300)), y = 100 - (on ? 3 : 0);
        bevel(x, y, 140, 104, on ? RED : K2, on ? RL : K4, on ? RD : K0); bevel(x + 24, y + 10, 92, 56, K0, K0, K4); flag(l, x + 26, y + 12, 88, 52, on); tx(n, x + 70, y + 78, 'L', on ? HOT : IV, { al: 1, max: 130, raw: 1 }); hit(x, y, 140, 104, k); });
      R(K0, 0, 226, W, 44); R(RED, 0, 228, W, 1); if (t % 1 < 0.7) tx(m.help, W / 2, 240, 'T', GOLD, { al: 1, max: W - 20 }); playOnly([]);
    }
    function drawMain(m) { // game choice: the logo, the plates on the left, the display on the right
      const ids = m.videos[m.sel]; backdrop(m.videos[0][0]); logo(-slide(0) * 200); choices(m.items, m.sel, pointed);
      const x = Math.round(RX() + slide(1) * 300), y = 16, w = RW(), h = Math.round(Math.min(w * 9 / 16, 168)), dy = y + h + 12; frame(x, y, w, h);
      if (ids.length === 4) { const a = (w >> 1) - 1, b = (h >> 1) - 1; ids.forEach((id, i) => show(id, x + (i % 2) * (w - a), y + (i >> 1) * (h - b), a, b)); } else show(ids[0], x, y, w, h);
      card(x - 5, dy, w + 10, 252 - dy); tx(m.items[m.sel][0], x + 8, dy + 7, 'L', GOLD, { max: w - 12 }); wrap(m.items[m.sel][2], x + 8, dy + 27, IV, w - 16); playOnly(ids);
    }
    function drawMaps(m) { // one step of the menu on the left (Grand Prix or free race, rules, cup, map), the video and the card on the right
      if (m.step === 'cup') return drawCups(m);
      const L = m.rows, n = L.length, c = L[m.row], pick = m.step === 'pick', md = m.step === 'opts' ? m.mode : c, id = pick ? c.id : m.map; quiet();
      if (pick) for (const r of L) still(r.id); // the frame is never black while scrolling
      const place = (i, p, on) => [Math.round(14 + (on ? 10 : 0) - slide(i, stepT) * 220), 14 + i * p];
      if (m.step === 'opts') drawRules(m);
      else L.forEach((r, i) => { const on = i === m.row, p = pick ? Math.min(46, 250 / n | 0) : 46, h = p - 8, [x, y] = place(i, p, on); pointed(x, y, 184, h, on); hit(x, y, 184, h, i);
        if (pick) { g.drawImage(thumb(r.id), x + 11, y + (h - 20 >> 1)); tx(r.label, x + 46, y + (h - 14 >> 1), 'T', on ? HOT : IV, { max: 130 }); }
        else { icon(r.key, x + 13, y + (h - 24 >> 1), 2, on ? '#ffffff' : AM); label(r.name, x + 46, y + (h - 14 >> 1), 130, on); } });
      const x = Math.round(RX() + slide(1) * 300), w = RW(), cy = 145, y0 = cy + (m.note ? 38 : 28); frame(x, 16, w, 118); show(id, x, 16, w, 118); card(x - 5, cy, w + 10, 112);
      tx(pick ? c.label : md.name, x + 8, cy + 6, 'L', GOLD, { max: w - 12 }); if (m.note) tx(m.note, x + 8, cy + 24, 's', '#ffffff', { max: w - 12 });
      if (pick) { const p = path(c.id) || {}, mw = Math.min(96, w - 118), dy = m.note ? 26 : 29; // the facts, a label close over its value; a narrow window makes the minimap smaller first
        [['LONGUEUR', p.km ? String(p.km).replace('.', ',') + ' KM' : '--'], ['SURFACE', SURFACE[c.id] || '--'], ['RECORD', c.record]].forEach(([a, b], i) => { tx(a, x + 8, y0 - 4 + i * dy, 's', DIM, { max: 60 }); tx(b, x + 8, y0 + 5 + i * dy, 'T', IV, { max: w - mw - 14 }); }); minimap(c.id, x + w - mw - 1, y0 - 4, mw, 70); }
      else { let y = wrap(md.lines[0], x + 8, y0, IV, w - 14); y = wrap(md.lines[1], x + 8, y + 3, DIM, w - 14); wrap(m.foot, x + 8, y + 3, AM, w - 14); }
      playOnly([id], pick ? [1, n - 1].map(d => L[(m.row + d) % n].id) : []);
    }
    let cupRow = -1, cupT = 0, race = 0; // race: the one shown
    function drawCups(m) { // the cups on the left; on the right the five races of the one chosen, each in turn until the player picks one (m.race): its video, its place among the five pictures, its track
      quiet(); if (m.row !== cupRow || stepT > cupT) { cupRow = m.row; cupT = t; }
      for (const r of m.rows) for (const q of r.maps) still(q.id);
      m.rows.forEach((r, i) => { const on = i === m.row, x = Math.round(14 + (on ? 10 : 0) - slide(i, stepT) * 220), gap = Math.min(49, 256 / m.rows.length | 0), h = gap - 6, y = 14 + i * gap, w = r.tier ? 96 : 112; pointed(x, y, 164, h, on); hit(x, y, 164, h, i);
        icon(r.id, x + 11, y + (h - 24 >> 1), 2, on ? '#ffffff' : CUPS[r.id][0]); tx(r.label, x + 43, y + (r.state ? 4 : h - 13 >> 1), 'T', on ? HOT : IV, { max: w }); if (r.state) tx(r.state, x + 43, y + h - 14, 's', on ? '#ffffff' : AM, { max: w }); if (r.tier) icon('tourAll', x + 146, y + 15, 1, METAL[TIER[r.tier - 1]][3]); });
      const L = m.rows[m.row].maps, j = race = m.race >= 0 ? m.race : ((t - cupT) / 3 | 0) % L.length, c = L[j], x = Math.round(204 + slide(1) * 300), w = W - 218, tw = (w - 16) / 5; frame(x, 16, w, 128); show(c.id, x, 16, w, 128);
      for (const s of [0, 1]) { const a = s ? x + w - 11 : x + 11, d = s ? 1 : -1; for (const [q, o] of [[K0, 2], [IV, 0]]) poly(q, a + d * (6 + o), 80, a - d * (4 + o), 70 - o * 1.5, a - d * (4 + o), 90 + o * 1.5); hit(s ? x + w - 34 : x, 44, 34, 100, 20 + s); }
      L.forEach((q, i) => { const a = Math.round(x + i * (tw + 4)), b = Math.round(tw), on = i === j; R(on ? RED : K0, a - 2, 155, b + 4, 40); show(q.id, a, 157, b, 36, true); if (!on) R('rgba(17,0,0,.45)', a, 157, b, 36); hit(a - 2, 155, b + 4, 40, 10 + i); });
      card(x - 5, 202, w + 10, 58); const mw = Math.min(100, w * .4); tx(c.label, x + 8, m.note ? 209 : 216, 'L', GOLD, { max: w - mw - 14 }); if (m.note) wrap(m.note, x + 8, 231, '#ffffff', w - mw - 14); minimap(c.id, x + w - mw, 205, mw, 52);
      playOnly([c.id], [1, L.length - 1].map(d => L[(j + d) % L.length].id));
    }
    function drawRules(m) { // the kind of game as a reminder, its rules and the button that goes on
      const x = 14 - Math.round(slide(0, stepT) * 220); plate(x, 14, 184, 26, false); icon(m.kind.key, x + 13, 21, 1, AM); label(m.kind.name, x + 32, 20, 142, false);
      m.rows.forEach(([l, v], j) => { const on = m.row === j, y = 50 + j * 31; plate(x, y, 184, 26, on); label(l, x + 14, y + 6, 78, on); tx(on ? '< ' + said(v) + ' >' : said(v), x + 176, y + 6, 'T', on ? '#ffffff' : AM, { al: 2, max: 84, raw: 1 }); hit(x, y, 184, 26, j); });
      const j = m.rows.length; button(m.go, x, 58 + j * 31, 184, 30, m.row === j, j);
    }
    function drawLobby(m) { // online: create or join, the code, then the room
      backdrop(m.map); logo(-slide(0) * 200); const x = RX(), w = RW(), cell = (c, cx, y, z, on) => { bevel(cx, y, z, 40, on ? K2 : K0, on ? AM : K4); if (c) tx(c, cx + z / 2 + 1, y + 6, 'X', GOLD, { al: 1, raw: 1 }); }, code = (s, y) => { const z = Math.min(48, w / 4 - 4 | 0), x0 = x + (w - z * 4 - 12 >> 1); for (let i = 0; i < 4; i++) cell(s[i], x0 + i * (z + 4), y, z, i === s.length && t % 1 < 0.6); };
      if (m.phase === 'room') { card(x - 5, 12, w + 10, 186); tx(m.host ? 'CODE DU SALON' : 'SALON', x + 8, 18, 'L', GOLD, { max: w - 12 }); code(m.code, 44);
        if (m.n) { for (let i = 0; i < m.max; i++) bevel(x + 8 + i * 22, 100, 18, 12, i < m.n ? AM : K0, i < m.n ? '#ffffaa' : K3); tx(said(m.n + ' / ' + m.max + ' JOUEURS'), x + 8, 118, 'T', IV, { max: w - 12, raw: 1 }); if (m.self) tx(m.self, x + 8, 138, 's', AM, { max: w - 12 }); } else tx('CONNEXION...', x + 8, 104, 'T', IV, { max: w - 12 });
        wrap(m.help, x + 8, 156, DIM, w - 14); m.items.forEach((l, i) => button(l, 16, 104 + i * 40, 176, 32, m.sel === i, i)); playOnly([]); return; }
      choices(m.items, m.sel, plate);
      if (m.keys && m.sel) { // touch: the letters a code can have
        code(m.typing, 44); const z = (w + 4) / 7 | 0; m.keys.forEach((l, i) => { const kx = x + (i % 7) * z, y = 92 + (i / 7 | 0) * 31, kw = l === 'OK' ? z * 2 - 2 : z - 2; bevel(kx, y, kw, 29, l === 'OK' && m.typing.length === 4 ? RED : K2); tx(l, kx + kw / 2, y + 7, 'L', IV, { al: 1, raw: 1 }); hit(kx, y, kw, 29, 10 + i); }); playOnly([]); return; }
      card(x - 5, 12, w + 10, 150); tx(m.items[m.sel][0], x + 8, 18, 'L', GOLD, { max: w - 12 }); if (m.sel) code(m.typing, 48); wrap(m.help, x + 8, m.sel ? 102 : 44, IV, w - 14); playOnly([]);
    }
    function drawSeats(m) { // split screen: who holds what, and what remains to do
      if (m.paused) veil(); else backdrop('canal'); const q = m.seats.length > 2, w = Math.min(190, (W - 44) / 2 | 0), h = q ? 50 : 70, x0 = (W - w * 2 - 10) >> 1; tx('INSCRIPTION', W / 2, 10, 'X', HOT, { al: 1, ol: K0, sh: RD, max: W - 30 }); bevel(x0, 44, w * 2 + 10, 17, K0); tx(m.sub, W / 2, 49, 's', m.paused ? RL : IV, { al: 1, max: w * 2 });
      m.seats.forEach(([view, dev, col], i) => { const x = x0 + (i % 2) * (w + 10), y = 68 + (i >> 1) * (h + 6), c = col; bevel(x, y, w, h, dev ? K2 : K1, dev ? c : K4); R(c, x + 3, y + 3, 4, h - 6); tx('JOUEUR ' + (i + 1), x + 14, y + 7, 'T', c, { max: w - 90 }); tx(view, x + w - 8, y + 10, 's', DIM, { al: 2, max: 76 }); if (dev) tx(dev, x + 14, y + h - 21, 'T', IV, { max: w - 22 }); else if (t % 0.8 < 0.55) tx('APPUIE', x + 14, y + h - 21, 'T', AM); });
      bevel(x0, 180, w * 2 + 10, 41, K0); m.help.forEach((l, i) => tx(l, W / 2, 186 + i * 11, 's', DIM, { al: 1, max: w * 2 })); if (m.go) button(m.go, W / 2 - 90, 228, 180, 28, true, 0); else { bevel(x0, 228, w * 2 + 10, 20, K0); tx(m.need, W / 2, 235, 's', RL, { al: 1, max: w * 2 }); } playOnly([]);
    }
    function drawPause(m) { // m.title, m.map: a question asked over a menu, not over a race
      if (m.map) backdrop(m.map); else veil(); const n = m.items.length, p = Math.min(30, (H - 70) / n | 0), h = 62 + n * p, x = (W - 232) >> 1, y = (H - h) >> 1; bevel(x, y, 232, h, K1); R(RED, x + 4, y + 4, 224, 2); tx(m.title || 'PAUSE', W / 2, y + 11, 'X', HOT, { al: 1, ol: K0, sh: RD, max: 200 }); tx(m.sub, W / 2, y + 44, 's', AM, { al: 1, max: 216 });
      m.items.forEach((l, i) => button(l, x + 20, y + 57 + i * p, 192, p - 5, m.sel === i, i)); playOnly([]);
    }
    const heading = (m, x, w) => { bevel(x - 4, 8, w + 8, 37, K0); tx(m.title, x, 14, 'L', HOT, { max: w, ol: K0, sh: RD }); tx(m.sub, x, 34, 's', AM, { max: w, ol: K0 }); };
    const ordered = (i, x, y, me) => tx(i + 1, x, y, 'T', me ? HOT : i < 3 ? METAL[TIER[i]][3] : DIM, { raw: 1 }); // the place, in the metal it is worth
    const ways = (m, x, y, w) => m.items.forEach((l, i) => { const on = m.sel === i; button(l, x, y + i * 38, w, 30, on, i); }); // where to go next
    function drawEnd(m) { // the results on the left, the ways on at the right
      veil(); playOnly([]); const x = 20, w = Math.min(270, W - 226), bx = W - 194; heading(m, x, w);
      bevel(x - 4, 48, w + 8, 176, K1);
      if (m.rows) { tx(m.head[0], x + 6, 54, 's', DIM); tx(m.head[1], x + w - 8, 54, 's', DIM, { al: 2 }); m.rows.forEach(([name, val, me], i) => { const y = 66 + i * 31; plate(x + 6, y, w - 8, 25, me); ordered(i, x + 18, y + 5, me); label(name, x + 34, y + 5, w - 128, me); tx(val, x + w - 10, y + 5, 'T', me ? HOT : IV, { al: 2, max: 84 }); }); }
      else m.stats.forEach(([a, b], i) => { tx(a, x + 8, 58 + i * 40, 's', DIM); tx(b, x + 8, 70 + i * 40, 'L', i ? IV : GOLD, { max: w - 16 }); });
      if (m.foot) m.foot.forEach(([s, k], i) => tx(s, x + 6, 198 + i * 12, 's', k === undefined ? (i ? DIM : IV) : METAL[TIER[k]][3], { max: w - 12 }));
      ways(m, bx, 78, 176); if (m.help) { bevel(bx, 164, 180, 34, K0); wrap(m.help, bx + 7, 169, DIM, 166, 9); }
    }
    function drawRound(m) { // a round of a tournament closed: the finish and its points on the left, the overall standings on the right, then what comes next
      veil(); playOnly([]); const a = m.t, k = (s, d) => Math.min(1, Math.max(0, (a - s) / d)), smooth = u => u * u * (3 - 2 * u), w = Math.min(280, (W - 34) / 2 | 0), x1 = (W >> 1) - w - 5, x2 = (W >> 1) + 5; heading(m, x1 + 4, w * 2 + 2);
      for (const [l, x] of [['ARRIVÉE', x1], ['CLASSEMENT GÉNÉRAL', x2]]) { bevel(x, 46, w, 142, K1); tx(l, x + 8, 52, 's', AM, { max: w - 16 }); }
      const slot = i => 63 + i * 30; m.finish.forEach(([name, time, gain, me], i) => { const y = slot(i), q = Math.round(gain * smooth(k(0.3 + i * 0.15, 0.5))); plate(x1 + 6, y, w - 12, 25, me); ordered(i, x1 + 22, y + 5, me); label(name, x1 + 36, y + 5, w - 130, me); tx(time, x1 + w - 36, y + 9, 's', me ? '#ffffff' : DIM, { al: 2, raw: 1 }); tx('+' + q, x1 + w - 11, y + 5, 'T', q === gain && gain ? GOLD : IV, { al: 2, raw: 1 }); });
      const move = smooth(k(1.6, 0.6)); m.overall.slice().sort((p, q) => p.me - q.me).forEach(r => { const y = slot(r.from + (r.to - r.from) * move); plate(x2 + 6, y, w - 12, 25, r.me); ordered(move < 1 ? r.from : r.to, x2 + 22, y + 5, r.me); label(r.name, x2 + 36, y + 5, w - 120, r.me); tx(said(Math.round(r.p0 + (r.p1 - r.p0) * smooth(k(0.8, 0.8))) + ' PTS'), x2 + w - 11, y + 5, 'T', r.me ? HOT : IV, { al: 2, raw: 1 }); }); // the points first, then each slides to their new place
      bevel(x1, 190, w * 2 + 10, 28, K0); m.foot.forEach((s, i) => tx(s, x1 + 8, 195 + i * 11, 's', i ? DIM : IV, { max: w * 2 - 6 })); const bw = m.items.length > 1 ? w : 200; m.items.forEach((l, i) => button(l, (m.items.length > 1 ? i ? x2 : x1 : W / 2 - 100), 230, bw, 28, m.sel === i, i));
    }
    function drawTrophy(m) { // the end of a cup, in its own scene: its name, the trophy of the place with its emblem, the standings; without a trophy, a dark cup in the dark
      const k = TIER[m.tier - 1] || 'rien', win = k !== 'rien', cx = Math.round(W * .24), x = Math.round(W * .49), w = W - x - 14, c = CUPS[m.cup][0]; scene(m.cup); if (!win) R('rgba(17,0,17,.6)', 0, 0, W, H); else confetti(W);
      bevel(cx - 66, 226, 132, 32, K2, win ? c : K4); R(win ? c : K3, cx - 62, 230, 124, 3); cup(cx, 226 - Math.round((1 - Math.min(1, (t - t0) / .5)) ** 2 * 230), W < 440 ? 138 : 158, k, m.cup);
      tx(m.title, W / 2, 12, 'X', HOT, { al: 1, max: W - 20, ol: K0, sh: RD });
      m.rows.forEach(([name, pts, me], i) => { const y = 66 + i * 36; plate(x, y, w, 30, me); ordered(i, x + 12, y + 8, me); label(name, x + 32, y + 8, w - 84, me); tx(pts, x + w - 10, y + 8, 'T', me ? HOT : IV, { al: 2, raw: 1 }); });
      button(m.items[0], x, 222, w, 32, true, 0); playOnly([]);
    }

    // ---------- size, enlargement and scanlines ----------
    function fit() {
      const [sl, sr] = model.safe, iw = innerWidth - sl - sr, key = innerWidth + 'x' + innerHeight + 'x' + devicePixelRatio + 'x' + sl + 'x' + sr; if (key === fitKey) return; fitKey = key;
      W = Math.round(Math.min(640, Math.max(400, H * iw / innerHeight))); const k = Math.min(iw / W, innerHeight / H); K = Math.min(4, Math.max(1, Math.round(k * devicePixelRatio))); // the grid widens with the window, between the notches; each pixel is enlarged a whole number of times, the browser makes up the rest
      low.width = W; cv.width = W * K; cv.height = H * K; const s = canvas(1, K), x = s.getContext('2d'); LINES = null; if (K > 1) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, K - 1, 1, 1); LINES = out.createPattern(s, 'repeat'); }
      Object.assign(cv.style, { width: W * k + 'px', height: H * k + 'px', left: sl + (iw - W * k) / 2 + 'px', top: (innerHeight - H * k) / 2 + 'px' }); // never stretched
    }
    const SCREENS = { title: drawTitle, main: drawMain, maps: drawMaps, lobby: drawLobby, seats: drawSeats, pause: drawPause, end: drawEnd, round: drawRound, trophy: drawTrophy };
    function draw(m) {
      model = m; fit(); cv.hidden = false; t = performance.now() / 1000;
      if (m.screen !== last) { last = m.screen; t0 = stepT = t; lastStep = m.step; }
      if (m.step !== lastStep) { stepT = t; lastStep = m.step; }
      const over = m.screen === 'pause' && !m.map || m.screen === 'end' || m.screen === 'round' || m.paused; cv.style.boxShadow = '0 0 0 100vmax ' + (over ? VEIL : K0); // beside the notches, or above and below on a squarer window: not the bare race
      g = low.getContext('2d'); g.imageSmoothingEnabled = false; if (over) g.clearRect(0, 0, W, H); hits = []; SCREENS[m.screen](m);
      if (m.touch && m.back && !over && m.screen !== 'trophy') button('RETOUR', W - 92, 8, 80, 28, true, -1); // no Esc nor right click under a finger; the pause has its own line
      out.imageSmoothingEnabled = false; out.globalCompositeOperation = 'copy'; out.drawImage(low, 0, 0, cv.width, cv.height); out.globalCompositeOperation = 'source-over'; if (LINES && !over) { out.fillStyle = LINES; out.fillRect(0, 0, cv.width, cv.height); }
    }
    const hide = () => { if (!cv.hidden) { cv.hidden = true; model = null; last = ''; playOnly([]); } }; // (model: its actions belong to a map, which could not leave memory)
    const at = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height; return hits.slice().reverse().find(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h); };
    // a tap starts and ends on the same box: the thumb that was steering at the finish does not press what appears under it. Per finger: two thumbs typing the room code overlap
    const DOWN = {}; cv.addEventListener('pointerdown', e => { DOWN[e.pointerId] = e.button ? null : at(e); });
    cv.addEventListener('pointerup', e => { const h = at(e), d = DOWN[e.pointerId]; delete DOWN[e.pointerId]; if (!h || !d || h[4] !== d[4] || !model) return; if (h[4] < 0) model.back(); else if (model.click) model.click(h[4]); });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (model && model.back) model.back(); });
    cv.addEventListener('wheel', e => { e.preventDefault(); if (model && model.scroll) model.scroll(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    return { draw, hide, get shown() { return !cv.hidden; }, get race() { return race; } };
  };
  G.MENU_LAND = LAND; G.MENU_SURFACE = SURFACE;
})(typeof window !== 'undefined' ? window : globalThis);
