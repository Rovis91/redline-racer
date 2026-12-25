// The menus' bitmap font, written here and drawn in whole pixels: the menus (menu-ui.js) and the loading screen (the logo in loader.js, the controls in controls.js, which is why index.html loads it first).
//   PIXEL.text(s, size, colours, outline, shadow) -> { c, w, p }: a canvas kept for next time, the width of the letters, the margin around them; y: the rows above the letters
//   sizes: s 7 px, t 14 px narrow, T 14 px bold, L 14 px wide, X 28 px (the logo). colours: one, or an array from top to bottom. PIXEL.wide(s, size): the width alone.
(function (G) {
  // 5 x 7 letters, one byte per column, lowest bit at the top
  const F = {}; `A7E1111117E B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090901 G3E4149497A H7F0808087F I00417F4100 J2040413F01 K7F08142241 L7F40404040 M7F020C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E
    R7F09192946 S4649494931 T01017F0101 U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0708700807 Z6151494543 03E4141413E 100427F4000 24261514946 32141454B31 41814127F10 52745454539 63C4A494930 70171090503 83649494936 9064949291E
    .0060600000 ,0040300000 :0036360000 '0000030000 "0003000300 -0008080800 +08083E0808 /6010080403 !00005F0000 ?0201510906 ·0018180000 <0814224100 >0041221408 _4040404040 (1C22410000 )41221C0000 =1414141414 %2313086462 &3649552250 °0205020000`.split(/\s+/).forEach(s => {
    const c = [1, 3, 5, 7, 9].map(i => parseInt(s.slice(i, i + 2), 16)); while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop(); F[s[0]] = c; });
  const WIDE = { M: [127, 2, 4, 8, 4, 2, 127], W: [63, 64, 32, 24, 32, 64, 63], N: [127, 2, 4, 8, 16, 127] }; // these fill up when made bold
  const plain = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/’/g, "'");
  const grid = (s, gap) => { const cols = []; for (const ch of plain(s)) { if (ch === ' ') { cols.push(0, 0, 0); if (gap > 1) cols.push(0); } else cols.push(...(gap > 1 && WIDE[ch] || F[ch] || F['?']), ...Array(gap).fill(0)); }
    while (cols.length > 1 && !cols[cols.length - 1]) cols.pop(); if (!cols.length) cols.push(0); return Array.from({ length: 7 }, (_, y) => cols.map(c => c >> y & 1)); };
  const bold = a => a.map(r => [...r, 0].map((v, i) => v || r[i - 1] ? 1 : 0)), tall = a => a.flatMap(r => [r, r]);
  const twice = a => { // doubled, corners cut (the EPX rule)
    const h = a.length, w = a[0].length, at = (y, x) => (a[y] || [])[x] || 0, o = Array.from({ length: h * 2 }, () => Array(w * 2).fill(0));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = at(y, x), u = at(y - 1, x), r = at(y, x + 1), l = at(y, x - 1), d = at(y + 1, x);
      o[y * 2][x * 2] = l === u && l !== d && u !== r ? u : p; o[y * 2][x * 2 + 1] = u === r && u !== l && r !== d ? r : p; o[y * 2 + 1][x * 2] = d === l && d !== r && l !== u ? l : p; o[y * 2 + 1][x * 2 + 1] = r === d && r !== u && d !== l ? d : p; }
    return o; };
  const SIZE = { s: s => grid(s, 1), t: s => tall(grid(s, 1)), T: s => tall(bold(grid(s, 2))), L: s => bold(twice(grid(s, 1))), X: s => bold(bold(twice(twice(grid(s, 1))))) };
  const KEPT = new Map(), WIDTH = new Map(), wide = (s, f) => { const k = f + s; let w = WIDTH.get(k); if (w === undefined) { if (WIDTH.size > 2000) WIDTH.clear(); WIDTH.set(k, w = SIZE[f](s)[0].length); } return w; };
  function text(s, f, cols, ol = '', sh = '') {
    const key = [s, f, cols, ol, sh].join('|'); let o = KEPT.get(key); if (o) return o; if (KEPT.size > 800) KEPT.clear();
    const a = SIZE[f](s), h = a.length, w = a[0].length, p = f === 'X' ? 2 : 1, c = document.createElement('canvas'); c.width = w + p * 2 + 2; c.height = h + p * 2 + 2; const x = c.getContext('2d');
    const put = (dx, dy, col) => { for (let j = 0; j < h; j++) { x.fillStyle = Array.isArray(col) ? col[j * col.length / h | 0] : col; for (let i = 0; i < w; i++) if (a[j][i]) x.fillRect(i + p + dx, j + p + dy, 1, 1); } };
    if (sh) for (let k = 1; k <= p; k++) put(k + (ol ? 1 : 0), k + (ol ? 1 : 0), sh); if (ol) for (let i = -p; i <= p; i++) for (let j = -p; j <= p; j++) put(i, j, ol); put(0, 0, cols);
    KEPT.set(key, o = { c, w, p, y: p }); return o;
  }
  G.PIXEL = { text, wide, plain, has: ch => ch === ' ' || ch in F };
})(typeof window !== 'undefined' ? window : globalThis);
