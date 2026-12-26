// The menus' bitmap font, written here and drawn in whole pixels: the menus (menu-ui.js) and the loading screen (the logo in loader.js, the controls in controls.js, which is why index.html loads it first).
//   PIXEL.text(s, size, colours, outline, shadow) -> { c, w, p }: a canvas kept for next time, the width of the letters, the margin around them; y: the rows above the letters
//   sizes: s 7 px, t 14 px narrow, T 14 px bold, L 14 px wide, X 28 px (the logo). colours: one, or an array from top to bottom. PIXEL.wide(s, size): the width alone.
(function (G) {
  // 5 x 7 letters, one byte per column, lowest bit at the top
  const F = {}; `A7F1111117F B7F49494977 C7F41414141 D7F4141221C E7F49494941 F7F09090901 G7F41415173 H7F0808087F I00417F4100 J604040407F K7F08142241 L7F40404040 M7F0204027F N7F0408107F O7F4141417F P7F0909090F Q3F2161613F
    R7F0919294F S4F49494979 T01017F0101 U7F4040407F V1F2040201F W7F2010207F X6314081463 Y0F0878080F Z6151494543 07F4141417F 100427F4000 2794949494F 3414949497F 40F0808087F 5474545457D 67F49494979 77109050301 87F4949497F 94F4949497F
    .0060600000 ,0040300000 :0036360000 '0000030000 "0003000300 -0008080800 +08083E0808 /6010080403 !00005F0000 ?0201510906 ·0018180000 <0814224100 >0041221408 _4040404040 (1C22410000 )41221C0000 =1414141414 %2313086462 &3649552250 °0205020000`.split(/\s+/).forEach(s => {
    const c = [1, 3, 5, 7, 9].map(i => parseInt(s.slice(i, i + 2), 16)); while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop(); F[s[0]] = c; });
  const WIDE = { M: [127, 2, 4, 8, 4, 2, 127], W: [63, 64, 32, 24, 32, 64, 63], N: [127, 2, 4, 8, 16, 127] }; // these fill up when made bold
  const plain = s => String(s).normalize('NFC').toUpperCase().replace(/’/g, "'").replace(/Œ/g, 'OE'), bare = ch => ch.normalize('NFD')[0];
  // accents: two rows over the letter and an empty one, or two rows under it for the cedilla; a bit per pixel, over the middle three columns
  const MARK = { '\u0301': [4, 2], '\u0300': [1, 2], '\u0302': [2, 5], '\u0308': [0, 5], '\u0327': [2, 3] };
  const grid = (s, gap) => { const cols = [], marks = []; for (const c of plain(s)) { const ch = bare(c), k = c.normalize('NFD')[1]; if (c === ' ') { cols.push(0, 0, 0); if (gap > 1) cols.push(0); } else { const l = gap > 1 && WIDE[ch] || F[ch] || F['?']; if (MARK[k]) marks.push([cols.length + (l.length - 3 >> 1), k]); cols.push(...l, ...Array(gap).fill(0)); } }
    while (cols.length > 1 && !cols[cols.length - 1]) cols.pop(); if (!cols.length) cols.push(0); const a = Array.from({ length: 7 }, (_, y) => cols.map(c => c >> y & 1)); if (!marks.length) return a;
    const row = () => cols.map(() => 0), top = [row(), row(), row()], end = [row(), row()]; for (const [x, k] of marks) MARK[k].forEach((b, y) => { for (let i = 0; i < 3; i++) if (b >> i & 1) (k === '\u0327' ? end : top)[y][x + i] = 1; }); return [...top, ...a, ...end]; };
  // tall: twice as high; an accented line (24 rows) loses two above the letters, or its accents would touch the edge of the buttons
  const bold = a => a.map(r => [...r, 0].map((v, i) => v || r[i - 1] ? 1 : 0)), tall = a => { const o = a.flatMap(r => [r, r]); return o.length === 24 ? o.filter((_, i) => i && i !== 5) : o; }, twice = a => tall(a.map(r => r.flatMap(v => [v, v])));
  const SIZE = { s: s => grid(s, 1), t: s => tall(grid(s, 1)), T: s => tall(bold(grid(s, 2))), L: s => bold(twice(grid(s, 1))), X: s => bold(bold(twice(twice(grid(s, 1))))) };
  const KEPT = new Map(), WIDTH = new Map(), wide = (s, f) => { const k = f + s; let w = WIDTH.get(k); if (w === undefined) { if (WIDTH.size > 2000) WIDTH.clear(); WIDTH.set(k, w = SIZE[f](s)[0].length); } return w; };
  function text(s, f, cols, ol = '', sh = '') {
    const key = [s, f, cols, ol, sh].join('|'); let o = KEPT.get(key); if (o) return o; if (KEPT.size > 800) KEPT.clear();
    const a = SIZE[f](s), h = a.length, H = h < 14 ? 7 : h < 28 ? 14 : 28, up = h > H ? h - H * 9 / 7 : 0, w = a[0].length, p = f === 'X' ? 2 : 1, c = document.createElement('canvas'); c.width = w + p * 2 + 2; c.height = h + p * 2 + 2; const x = c.getContext('2d');
    const put = (dx, dy, col) => { for (let j = 0; j < h; j++) { x.fillStyle = Array.isArray(col) ? col[Math.max(0, Math.min(H - 1, j - up)) * col.length / H | 0] : col; for (let i = 0; i < w; i++) if (a[j][i]) x.fillRect(i + p + dx, j + p + dy, 1, 1); } };
    if (sh) for (let k = 1; k <= p; k++) put(k + (ol ? 1 : 0), k + (ol ? 1 : 0), sh); if (ol) for (let i = -p; i <= p; i++) for (let j = -p; j <= p; j++) put(i, j, ol); put(0, 0, cols);
    KEPT.set(key, o = { c, w, p, y: p + up }); return o;
  }
  G.PIXEL = { text, wide, plain, has: ch => ch === ' ' || bare(ch) in F };
})(typeof window !== 'undefined' ? window : globalThis);
