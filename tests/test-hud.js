// The pieces of the race interface that belong to a map (src/render/hud.js), painted on a small software canvas: each map names pieces that exist, a panel leaves its texts free, and the rev counter tells the revs and the red zone.
const assert = require('assert'), path = require('path'), src = f => path.join(__dirname, '..', 'src', f);
global.window = globalThis; for (const f of ['data/maps.js', 'render/hud.js']) require(src(f));
const W = 126, H = 49, rgba = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1) : c.match(/[\d.]+/g).map(Number);
function canvas(w = W, h = H) { // fillRect, clearRect, drawImage, translate, and a clip by sector: what hud.js uses
  const px = new Float32Array(w * h * 4), st = [], g = { fillStyle: '#000000', out: 0 }; let ox = 0, oy = 0, sector = null, path = null;
  const mix = (x, y, c, a) => { if (x < 0 || y < 0 || x >= w || y >= h) { g.out++; return; } if (sector && !(Math.hypot(x + 0.5 - sector.x, y + 0.5 - sector.y) < sector.r && ((Math.atan2(y + 0.5 - sector.y, x + 0.5 - sector.x) - sector.a + Math.PI * 4) % (Math.PI * 2)) < sector.b - sector.a)) return;
    const k = (y * w + x) * 4, b = px[k + 3], o = a + b * (1 - a); for (let i = 0; i < 3; i++) px[k + i] = o ? (c[i] * a + px[k + i] * b * (1 - a)) / o : 0; px[k + 3] = o; };
  const whole = v => assert(Number.isInteger(v), 'half a pixel: ' + v), each = (x, y, w, h, f) => { [x, y, w, h].forEach(whole); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) f(x + ox + i, y + oy + j, i, j); };
  Object.assign(g, { fillRect: (x, y, w, h) => { const c = rgba(g.fillStyle); each(x, y, w, h, (X, Y) => mix(X, Y, c, c[3])); }, clearRect: (x, y, a, b) => each(x, y, a, b, (X, Y) => px.fill(0, (Y * w + X) * 4, (Y * w + X) * 4 + 4)),
    drawImage: (s, ...a) => { const [sx, sy, sw, sh, x, y] = a.length > 2 ? a : [0, 0, s.width, s.height, ...a]; each(x, y, sw, sh, (X, Y, i, j) => { const k = ((sy + j) * s.width + sx + i) * 4; if (s.px[k + 3]) mix(X, Y, s.px.subarray(k, k + 3), s.px[k + 3]); }); },
    save: () => st.push([ox, oy, sector]), restore: () => { [ox, oy, sector] = st.pop(); }, translate: (x, y) => { ox += x; oy += y; }, beginPath() { }, moveTo() { }, closePath() { }, arc: (x, y, r, a, b) => { path = { x: x + ox, y: y + oy, r, a, b }; }, clip: () => { sector = path; } });
  return { g, get px() { return px; }, width: w, height: h };
}
global.document = { createElement: () => { const c = { getContext: () => { const r = canvas(c.width, c.height); c.px = r.px; return r.g; } }; return c; } };
const still = { calm: () => true }, differs = (a, b) => { let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 60) n++; return n; };
// the corner sign: the left one is the right one mirrored, a hairpin is not a bend, the last metres change colour, and the place of the distance stays plain
{ const { w, h } = HUDKIT.SIGN, kit = HUDKIT.make(MAPS[0].th.hud, { ...still, red: 7000 }), shot = (...a) => { const c = canvas(w, h); kit.corner(c.g, 0, 0, ...a); assert.strictEqual(c.g.out, 0, 'the corner sign leaves its plate'); return c.px; }, at = (p, x, y) => p.slice((y * w + x) * 4, (y * w + x) * 4 + 3).join();
  for (const pin of [false, true]) { const r = shot(false, pin, false), l = shot(true, pin, false); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { assert.strictEqual(at(r, x, y), at(l, w - 1 - x, y), 'corner sign: left and right differ by more than the side'); if (x > 2 && x < 64 && y > 2 && y < h - 3) assert.strictEqual(at(r, x, y), at(r, 3, 3), 'corner sign: the icon runs into the distance'); } }
  assert(differs(shot(false, false, false), shot(false, true, false)) > 100, 'corner sign: a hairpin looks like a bend'); assert(differs(shot(false, true, false), shot(false, true, true)) > 1000, 'corner sign: the last metres do not show'); }
let own = 0;
for (const M of MAPS) {
  const HU = M.th.hud, E = HU.edge, kit = HUDKIT.make(HU, { ...still, red: M.car.red }), known = HUDKIT.BARS[HU.gauge] || HUDKIT.DIALS[HU.gauge] || [undefined, 'needle', 'led', 'scope'].includes(HU.gauge);
  assert(known, M.id + ': unknown gauge ' + HU.gauge); assert(E || HU.style, M.id + ': no panel style'); for (const k of E ? [E.top, E.bottom] : []) assert(!k || HUDKIT.FRIEZES[k], M.id + ': unknown frieze ' + k);
  if (E) { const c = canvas(132, 50); kit.panel(c.g, 0, 0, 132, 50); assert.strictEqual(c.g.out, 0, M.id + ': the panel leaves its rectangle'); // the rows of the texts (5 to 46) show nothing but the background
    const bg = canvas(1, 1); bg.g.fillStyle = HU.backdrop; bg.g.fillRect(0, 0, 1, 1); for (let y = 5; y < 46; y++) for (let x = 6; x < 126; x++) { const k = (y * 132 + x) * 4; assert(Math.abs(c.px[k] - bg.px[0]) + Math.abs(c.px[k + 1] - bg.px[1]) + Math.abs(c.px[k + 2] - bg.px[2]) < 40, M.id + ': the edge runs into the texts, row ' + y); } }
  if (!kit.gauge) continue; own++;
  const shot = rpm => { const c = canvas(), vu = {}; kit.gauge(c.g, 0, 0, rpm, 1, 0, vu); assert.strictEqual(c.g.out, 0, M.id + ': the gauge leaves its box at ' + rpm); return c.px; };
  for (const [a, b] of [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1]]) assert(differs(shot(a), shot(b)) > 25, M.id + ': the revs do not show between ' + a + ' and ' + b);
  shot(1.04); assert(differs(shot(0.86), shot(0.99)) > 25, M.id + ': the red zone does not show');
}
assert(own >= 10); for (const s of MAPS.flatMap(m => m.th.hud.jp || [])) assert([...s].every(k => k.codePointAt(0) >= 0x3000) || HUDKIT.drawn(s), s + ': no font of the game has these letters');
console.log('hud OK, ' + own + ' rev counters of their own');
