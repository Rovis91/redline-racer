// The breakable body of a car, for damage-car.js: the hull cut along its panels, its parts with their fixings, and the frame of beams that bends. No DOM and no scene: tests/test-damage-car.js runs it under Node.
// DESTRUCTION.breakable(THREE, VO), VO = SHAPES.vehicle(type), returns { zones, parts, cage, weight, pose, limit }:
//   zones: the geometries of VO.zones, same picture, sliced finely enough to bend, plus what only shows once a part opens; attribute dmg = [part (0: the body), share of the bending it follows, kind (KIND)]
//   parts: found from the shape, none is declared per car; a car lacks those it does not have. Fields: see "the parts"
//   pose(s, a, n, hold, q, at): rotation q and position at of part s, open by a rad, n fixings lost, held at the point hold; limit(): the widest it opens without entering a tyre
//   cage: the frame, 30 nodes; push() an impact, step() for a moment, at() = the displacement of a point (GLSL: the same in the vertex shader)
// Metres, in the car's frame: x forward, y up, z to the right.
(function (G) {
  const KIND = { tray: 5, back: 6 }; // 0: ordinary; 1 to 4: a window [front, rear, side z < 0, side z > 0]; tray: the dark bottom behind a panel, seen once it opens; back: the inner face of a panel
  const STEER = 0.45; // rad: how far the front wheels turn, as drawn by game.js
  const REACH = 0.42; // m: the furthest a point of the body moves
  const LACKS = { bonnet: /^(molab|quadriga|sherman|longtail|steamloco|rex|skier|robovac)$/, boot: /^(buggy|pickup|bison|molab|quadriga|sherman|longtail|steamloco|rex|skier|robovac)$/, doors: /^(buggy|molab|quadriga|sherman|longtail|steamloco|rex|skier|robovac)$/ }; // open beds, bare engine, sealed pod: the profile alone does not tell
  const NAMES = ['body', 'bumperF', 'bumperR', 'bonnet', 'boot', 'doorL', 'doorR', 'wingFL', 'wingFR', 'wingRL', 'wingRR', 'spoiler', 'roof', 'mirrorL', 'mirrorR', 'lampL', 'lampR', 'tailL', 'tailR', 'board'], N_PARTS = NAMES.length; // L: z < 0

  function breakable(THREE, VO) {
    const p = VO.plan, [xr, xf, zr, zf, r, tw] = VO.wheels, W = p.w / 2, low = p.low, ra = p.ra, cab = p.cab, xs = p.aboveBody.map(q => q[0]), nose = Math.max(...xs), tail = Math.min(...xs), roofY = Math.max(...cab.map(q => q[1])), belt = Math.min(cab[0][1], cab[3][1]);
    const top = x => { const d = p.aboveBody; let y = 0; for (let i = 0; i < d.length - 1; i++) { const [x0, y0] = d[i], [x1, y1] = d[i + 1]; if (x0 !== x1 && (x - x0) * (x - x1) <= 0) y = Math.max(y, y0 + (y1 - y0) * (x - x0) / (x1 - x0)); } return y; }; // height of the hull at x
    // share of the bending a point follows: nothing against a tyre, all of it 0.45 m away. As REACH < 0.45, no point can reach a wheel
    const away = (x, y, z, wx, wz) => Math.hypot(Math.max(0, Math.hypot(x - wx, y - r) - r), Math.max(0, Math.abs(Math.abs(z) - wz) - tw / 2)); // distance to the tyres of an axle
    const weight = (x, y, z) => { const d = Math.min(1, away(x, y, z, xr, zr), away(x, y, z, xf, zf)); return Math.max(0, Math.min(1, (d - 0.03) / 0.45)) * (1 - 0.65 * Math.max(0, Math.min(1, (y - belt) / (roofY - belt)))); }; // the roof holds better than the panels: the cabin stays readable

    // ---------- the pieces of the model: triangles that share a point, zone by zone ----------
    const key = (P, i) => Math.round(P[i] * 5e3) + ',' + Math.round(P[i + 1] * 5e3) + ',' + Math.round(P[i + 2] * 5e3), islands = [];
    for (const zn in VO.zones) { const { position, normal, uv } = VO.zones[zn].attributes, P = position.array, up = new Map(), root = k => { while (up.get(k) !== k) k = up.get(k); return k; }, tris = [];
      for (let i = 0; i < P.length; i += 9) { const k = [key(P, i), key(P, i + 3), key(P, i + 6)]; for (const q of k) if (!up.has(q)) up.set(q, q); up.set(root(k[1]), root(k[0])); up.set(root(k[2]), root(k[0]));
        tris.push({ k: k[0], p: Array.from(P.subarray(i, i + 9)), u: Array.from(uv.array.subarray(i / 3 * 2, i / 3 * 2 + 6)), n: Array.from(normal.array.subarray(i, i + 3)) }); }
      const by = new Map(); for (const t of tris) { const k = root(t.k); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
      for (const l of by.values()) { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const t of l) for (let i = 0; i < 9; i++) { lo[i % 3] = Math.min(lo[i % 3], t.p[i]); hi[i % 3] = Math.max(hi[i % 3], t.p[i]); } islands.push({ zn, tris: l, lo, hi, c: lo.map((v, i) => (v + hi[i]) / 2), s: lo.map((v, i) => hi[i] - v), part: 0 }); } }
    const paint = islands.filter(o => o.zn === 'carBody').sort((a, b) => b.tris.length * b.s[0] - a.tris.length * a.s[0]), hull = paint.reduce((a, b) => b.s[0] * b.s[2] > a.s[0] * a.s[2] ? b : a), cabin = paint.find(o => o !== hull && Math.abs(o.hi[1] - roofY) < 0.02 && Math.abs(o.s[2] - p.wc) < 0.02 && Math.abs(o.c[2]) < 0.01), loose = islands.filter(o => o !== hull && o !== cabin);
    const id = n => NAMES.indexOf(n), LR = o => o.c[2] < 0 ? 'L' : 'R', isBox = o => o.zn === 'carBody' && o.s[0] > 0.6 && Math.abs(o.c[2]) > W - 0.45 && Math.abs(o.c[2]) > 0.4;
    for (const o of loose) { const [cx, cy, cz] = o.c;
      if (o.zn === 'fire') o.part = id('tail' + LR(o));
      else if (o.zn === 'headlight' && cx > 1) o.part = cy < low + 0.2 ? id('bumperF') : id('lamp' + LR(o)); // a fog lamp goes with its bumper
      else if (o.zn === 'blackM' && cx > nose - 0.4 && cy < low + 0.45) o.part = id('bumperF');
      else if (o.zn === 'blackM' && cx < tail + 0.4 && cy < low + 0.45) o.part = id('bumperR');
      else if (Math.max(...o.s) < 0.2 && Math.abs(cz) > W - 0.22 && Math.abs(cx - cab[0][0]) < 0.35 && cy > belt) o.part = id('mirror' + LR(o));
      else if (cx < Math.min(xr + 0.4, cab[2][0] - 0.05) && cy > top(cx) + 0.04 && o.s[0] < 0.6) o.part = id('spoiler');
      else if (o.zn === 'carBody' && o.lo[1] > roofY + 0.1 && o.s[0] > 1.5 && o.s[1] < 0.1) o.part = id('board'); // a surfboard on the roof: held by its two straps only
      else if (o.lo[1] > roofY - 0.07) o.part = id('roof');
      else if (isBox(o)) o.part = id((cx > 0 ? 'wingF' : 'wingR') + LR(o)); }

    // ---------- the panels cut in the hull ----------
    const boxes = loose.filter(o => isBox(o) && o.s[1] > 0.3), open = Math.abs(zf) - tw / 2 > W - 0.1, panels = []; // open: the wheels stand outside the hull (lunar rover): its wings are its mudguards
    const panel = (name, x0, x1, test, inward, depth) => { if (x1 - x0 > 0.28) panels.push({ i: id(name), x0, x1, test, inward, depth }); };
    { const x0 = cab[0][0] + 0.07; let x1 = nose - 0.2, z1 = W - 0.16; // bonnet: stops at the lamps and housings that stand on it
      for (const o of loose) if (o.c[0] > x0 && o.lo[0] < x1 && Math.abs(o.c[2]) < z1 && Math.abs(o.c[2]) > 0.25 && o.hi[1] > top(o.c[0]) + 0.01) { if (o.lo[0] - 0.03 > x0 + 0.6) x1 = Math.min(x1, o.lo[0] - 0.03); else z1 = Math.min(z1, Math.abs(o.c[2]) - o.s[2] / 2 - 0.03); }
      if (!LACKS.bonnet.test(p.K)) { panel('bonnet', x0, x1, (c, n) => n[1] > 0.6 && Math.abs(c[2]) < z1, [0, -1, 0], 0.09); if (panels[0]) panels[0].z = z1;
        for (const o of loose) if (!o.part && o.c[0] > x0 && o.c[0] < x1 && Math.abs(o.c[2]) < 0.25 && o.lo[1] > top(o.c[0]) - 0.1) o.part = id('bonnet'); } } // a scoop goes with it
    if (!LACKS.boot.test(p.K)) { panel('boot', tail + 0.12, cab[3][0] - 0.06, (c, n) => n[1] > 0.6 && Math.abs(c[2]) < W - 0.16, [0, -1, 0], 0.09); const q = panels[panels.length - 1]; if (q.i === id('boot')) q.z = W - 0.16; }
    const doors = !LACKS.doors.test(p.K), d1 = Math.min(p.doors[0], xf - ra - 0.04, ...boxes.filter(o => o.c[0] > 0).map(o => o.lo[0] - 0.02)), d0 = Math.max(p.doors[1], xr + ra + 0.04, ...boxes.filter(o => o.c[0] < 0).map(o => o.hi[0] + 0.02)), yd = [low + 0.07, belt - 0.05];
    for (const s of [-1, 1]) { const side = (c, n) => n[2] * s > 0.9 && c[2] * s > W - 0.02, q = s < 0 ? 'L' : 'R';
      if (doors) panel('door' + q, d0, d1, (c, n) => side(c, n) && c[1] > yd[0] && c[1] < yd[1], [0, 0, -s], 0.045);
      if (!open && !boxes.some(o => o.c[0] > 0)) panel('wingF' + q, doors ? d1 : xf - ra - 0.12, nose - 0.2, (c, n) => side(c, n) && c[1] > yd[0], [0, 0, -s], 0.02);
      if (!open && !boxes.some(o => o.c[0] < 0)) panel('wingR' + q, tail + 0.12, doors ? d0 : xr + ra + 0.12, (c, n) => side(c, n) && c[1] > yd[0], [0, 0, -s], 0.02); }
    const yb = low + 0.36, bar = s => loose.some(o => o.part === id(s > 0 ? 'bumperF' : 'bumperR') && (s > 0 ? o.hi[0] - nose : tail - o.lo[0]) > 0.055); // a bumper that stands out of the body is enough; otherwise the lower part of the nose is the bumper
    for (const s of [1, -1]) if (!bar(s)) panels.push({ i: id(s > 0 ? 'bumperF' : 'bumperR'), x0: s > 0 ? nose - 0.4 : tail - 0.1, x1: s > 0 ? nose + 0.1 : tail + 0.4, test: (c, n) => n[0] * s > 0.6 && c[1] < yb && c[1] > low, inward: [-s, 0, 0], depth: 0.07 });

    // ---------- slicing: whole planes, so that neighbours stay joined ----------
    const cut = (tris, axis, v) => { const out = []; for (const t of tris) { const d = [0, 1, 2].map(i => t.p[i * 3 + axis] - v).map(e => Math.abs(e) < 1e-4 ? 0 : e); if (!(d.some(e => e > 0) && d.some(e => e < 0))) { out.push(t); continue; }
      const A = [], B = [], pt = i => [t.p.slice(i * 3, i * 3 + 3), t.u.slice(i * 2, i * 2 + 2)];
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = pt(i); if (d[i] >= 0) A.push(a); if (d[i] <= 0) B.push(a);
        if (d[i] * d[j] < 0) { const b = pt(j), k = d[i] / (d[i] - d[j]), m = a.map((l, q) => l.map((e, h) => e + (b[q][h] - e) * k)); m[0][axis] = v; A.push(m); B.push(m); } }
      for (const l of [A, B]) for (let i = 1; i < l.length - 1; i++) out.push({ n: t.n, p: [...l[0][0], ...l[i][0], ...l[i + 1][0]], u: [...l[0][1], ...l[i][1], ...l[i + 1][1]] }); }
      return out; };
    // the flat pieces of a cell become one polygon again, cut in as few triangles as it takes: the diagonals of the model, sliced, left ten times too many
    const slab = (l, v) => { let i = 0; while (i < l.length && l[i] < v) i++; return i; };
    const tidy = (tris, L) => { const cells = new Map(), out = [], sorted = L.map(l => [...l].sort((a, b) => a - b));
      for (const t of tris) { const c = [0, 1, 2].map(i => (t.p[i] + t.p[i + 3] + t.p[i + 6]) / 3), n = t.n, k = [...n.map(v => Math.round(v * 200)), Math.round((n[0] * c[0] + n[1] * c[1] + n[2] * c[2]) * 500), ...c.map((v, i) => slab(sorted[i], v)), ...(p.palette ? t.u.slice(0, 2) : [])].join(); /* palette: one colour per facet, two of them merged would smear one into the other */ if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
      for (const l of cells.values()) { const next = new Map(), uv = new Map(), pos = new Map(); let ok = l.length > 1;
        for (const t of l) for (let i = 0; i < 3; i++) { const a = key(t.p, i * 3), b = key(t.p, (i + 1) % 3 * 3); pos.set(a, t.p.slice(i * 3, i * 3 + 3)); uv.set(a, t.u.slice(i * 2, i * 2 + 2)); if (a === b) continue; if (next.has(b + '|' + a)) next.delete(b + '|' + a); else next.set(a + '|' + b, [a, b]); }
        const from = new Map(); for (const [a, b] of next.values()) { if (from.has(a)) ok = false; from.set(a, b); }
        let ring = []; if (ok && from.size) { const a0 = from.keys().next().value; let a = a0; do { ring.push(a); a = from.get(a); } while (a !== undefined && a !== a0 && ring.length < 99); ok = a === a0 && ring.length === from.size; } else ok = false;
        const turn = (a, b, c) => { const [p, q, r] = [a, b, c].map(k => pos.get(k)), u = q.map((v, i) => v - p[i]), v = r.map((e, i) => e - q[i]), n = l[0].n; return (n[0] * (u[1] * v[2] - u[2] * v[1]) + n[1] * (u[2] * v[0] - u[0] * v[2]) + n[2] * (u[0] * v[1] - u[1] * v[0])) / (Math.hypot(...u) * Math.hypot(...v) || 1); };
        if (ok) { ring = ring.filter((b, i) => Math.abs(turn(ring[(i + ring.length - 1) % ring.length], b, ring[(i + 1) % ring.length])) > 1e-3); ok = ring.length > 2 && ring.every((b, i) => turn(ring[(i + ring.length - 1) % ring.length], b, ring[(i + 1) % ring.length]) > 0); }
        if (!ok) { out.push(...l); continue; }
        for (let i = 1; i < ring.length - 1; i++) { const q = [ring[0], ring[i], ring[i + 1]]; out.push({ n: l[0].n, p: q.flatMap(k => pos.get(k)), u: q.flatMap(k => uv.get(k)) }); } }
      return out; };
    // a point in the middle of a neighbour's side opens a slit there once the body bends: that side is cut at the same point. A side already shared as it is needs nothing; a face without width is dropped, its neighbours then meet
    const flat = ({ p }) => { const [u, v] = [3, 6].map(j => [0, 1, 2].map(k => p[j + k] - p[k])), w = v.map((e, k) => e - u[k]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 5e-4 * Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...w)); };
    const stitch = list => { const pts = new Map(), sides = new Set(), side = (t, i, j) => key(t.p, i * 3) + '|' + key(t.p, j * 3);
      for (const o of list) { o.tris = o.tris.filter(t => !flat(t)); for (const t of o.tris) for (let i = 0; i < 3; i++) { pts.set(key(t.p, i * 3), t.p.slice(i * 3, i * 3 + 3)); sides.add(side(t, i, (i + 1) % 3)); } } const all = [...pts.values()];
      const on = (t, i) => { const j = (i + 1) % 3, l = []; if (sides.has(side(t, j, i))) return l; const a = t.p.slice(i * 3, i * 3 + 3), d = a.map((v, k) => t.p[j * 3 + k] - v), L = Math.hypot(...d); if (L > 2e-3) for (const q of all) { const x = q[0] - a[0], y = q[1] - a[1], z = q[2] - a[2], k = (x * d[0] + y * d[1] + z * d[2]) / (L * L); if (k * L > 1e-3 && (1 - k) * L > 1e-3 && Math.hypot(x - d[0] * k, y - d[1] * k, z - d[2] * k) < 5e-4) l.push([k, q]); } return l.sort((a, b) => a[0] - b[0]); };
      for (const o of list) { const out = [], set = (l, at, v) => l.map((e, n) => n === at ? v : e);
        for (const t of o.tris) { const todo = [[t, [0, 1, 2].map(i => on(t, i)), [0, 0, 0], [1, 1, 1]]]; // a face, the points on each side, and the stretch of the first side it keeps
          while (todo.length) { const [c, l, from, to] = todo.pop(), i = l.findIndex(e => e.length); if (i < 0) { out.push(c); continue; }
            const j = (i + 1) % 3, m = l[i].length >> 1, [k, q] = l[i][m], s = (k - from[i]) / (to[i] - from[i]), uv = [0, 1].map(n => c.u[i * 2 + n] + (c.u[j * 2 + n] - c.u[i * 2 + n]) * s);
            for (const [e, kept, gone] of [[i, l[i].slice(m + 1), (i + 2) % 3], [j, l[i].slice(0, m), j]]) { const p = [...c.p], u = [...c.u]; p.splice(e * 3, 3, ...q); u.splice(e * 2, 2, ...uv); todo.push([{ n: c.n, p, u }, set(set(l, i, kept), gone, []), e === i ? set(from, i, k) : from, e === i ? to : set(to, i, k)]); } } }
        o.tris = out; } };
    const fill = (lines, a, b, gap) => { const l = [a, ...lines.filter(v => v > a + 0.02 && v < b - 0.02), b].sort((x, y) => x - y), out = []; l.forEach((v, i) => { if (i) { const k = Math.ceil((v - l[i - 1]) / gap - 0.01); for (let j = 1; j < k; j++) out.push(l[i - 1] + (v - l[i - 1]) * j / k); } if (i && i < l.length - 1) out.push(v); }); return out; };
    const X = fill([...new Set(panels.flatMap(q => [q.x0, q.x1]))], tail, nose, 0.42), zs = [...new Set(panels.map(q => q.z).filter(Boolean))], Z = fill([0, ...zs, ...zs.map(v => -v)], -W, W, 0.6);
    for (const o of islands) { const big = o === hull || o === cabin, L = o === hull ? [X, [yd[0], yd[1], yb], Z] : big ? [X, [], Z] : [o.s[0] > 0.7 ? X : [], [], o.s[2] > 0.9 ? Z : []]; L.forEach((l, axis) => { for (const v of l) o.tris = cut(o.tris, axis, v); }); o.tris = tidy(o.tris, L); }
    stitch(paint);

    // ---------- the geometries: each triangle with its part and its kind ----------
    const out = {}, box = NAMES.map(() => [[9, 9, 9], [-9, -9, -9]]), dark = [p.dark[0] / 128, 1 - p.dark[1] / 128];
    const add = (zn, t, part, kind, move = 0) => { const o = out[zn] || (out[zn] = { position: [], normal: [], uv: [], dmg: [] }); o.uv.push(...t.u);
      for (let i = 0; i < 9; i += 3) { const [x, y, z] = [t.p[i], t.p[i + 1], t.p[i + 2]]; o.position.push(x, y, z); o.normal.push(...t.n); o.dmg.push(part, weight(x, y, z), kind); if (part && kind !== KIND.tray) for (let k = 0; k < 3; k++) { box[part][0][k] = Math.min(box[part][0][k], t.p[i + k]); box[part][1][k] = Math.max(box[part][1][k], t.p[i + k]); } } };
    const plain = (a, b, c) => { const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return { p: [...a, ...b, ...c], u: [...dark, ...dark, ...dark], n: n.map(e => e / l) }; };
    const center = t => [0, 1, 2].map(i => (t.p[i] + t.p[i + 3] + t.p[i + 6]) / 3), cut_ = panels.map(() => []);
    for (const t of hull.tris) { const c = center(t), k = panels.findIndex(q => c[0] > q.x0 && c[0] < q.x1 && q.test(c, t.n)); add('carBody', t, k < 0 ? 0 : panels[k].i, 0); if (k >= 0) cut_[k].push(t); }
    if (cabin) for (const t of cabin.tris) { const n = t.n; add('carBody', t, 0, n[1] > 0.93 ? 0 : Math.abs(n[2]) > 0.6 ? (n[2] < 0 ? 3 : 4) : n[0] > 0 ? 1 : 2); }
    for (const o of loose) for (const t of o.tris) { let part = o.part; if (!part && o.zn !== 'headlight') { const c = center(t), q = panels.find(q => (q.i === id('doorL') || q.i === id('doorR')) && c[0] > q.x0 && c[0] < q.x1 && c[2] * -q.inward[2] > W - 0.08 && c[1] > yd[0] && c[1] < yd[1]); if (q) part = q.i; } add(o.zn, t, part, 0); } // a trim that crosses a door opens with it
    panels.forEach((q, k) => { const edges = new Map(), pts = t => [t.p.slice(0, 3), t.p.slice(3, 6), t.p.slice(6, 9)], sink = a => a.map((v, i) => v + q.inward[i] * q.depth);
      for (const t of cut_[k]) { const [a, b, c] = pts(t); add('carBody', plain(a, c, b), q.i, KIND.back); add('carBody', plain(sink(a), sink(b), sink(c)), q.i, KIND.tray); // the inner face of the panel, and the bottom behind it
        for (const [m, n] of [[a, b], [b, c], [c, a]]) edges.set(key(m, 0) + '|' + key(n, 0), [m, n]); }
      for (const [e, [a, b]] of edges) if (!edges.has(e.split('|').reverse().join('|'))) { add('carBody', plain(a, b, sink(b)), q.i, KIND.tray); add('carBody', plain(a, sink(b), sink(a)), q.i, KIND.tray); } }); // the rim: closes the bottom, no hole at the edge
    // a face can cross a tyre although its three corners stay clear: its corners then follow the bending less. A face that already crosses one on the intact model is left as it is
    { const share = new Map(), near = []; for (const zn in out) { const { position: P, dmg: D } = out[zn]; for (let i = 0; i < P.length; i += 9) { const k = [0, 3, 6].map(j => key(P, i + j)), at = [0, 3, 6].map(j => P.slice(i + j, i + j + 3)), l = [], M = 8; k.forEach((q, j) => share.set(q, D[i + j * 3 + 1])); if (D[i + 2] === KIND.tray) continue;
        for (let a = 0; a <= M; a++) for (let b = 0; b <= M - a; b++) { const m = [a / M, b / M, 1 - (a + b) / M], [x, y, z] = [0, 1, 2].map(n => at[0][n] * m[0] + at[1][n] * m[1] + at[2][n] * m[2]); l.push([m, Math.min(away(x, y, z, xr, zr), away(x, y, z, xf, zf))]); }
        if (l.every(([, d]) => d > 0) && l.some(([, d]) => d < REACH)) near.push([k, l]); } }
      for (let turn = 0; turn < 2; turn++) for (const [k, l] of near) for (const [m, d] of l) { const w = k.reduce((s, q, j) => s + share.get(q) * m[j], 0) * REACH; if (w > d + 0.003) for (const q of k) share.set(q, share.get(q) * (d + 0.003) / w); }
      for (const zn in out) { const { position: P, dmg: D } = out[zn]; for (let i = 0; i < P.length; i += 3) D[i + 1] = share.get(key(P, i)); } }
    const zones = {}; for (const zn in out) { const g = zones[zn] = new THREE.BufferGeometry(); for (const [n, sz] of [['position', 3], ['normal', 3], ['uv', 2], ['dmg', 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(out[zn][n]), sz)); g.computeBoundingSphere(); }

    // ---------- the parts ----------
    // { i: its number, name, side (-1, 1 or 0), c, h: centre and half-size, fix: its fixings, str: the load each one bears, how: what it does before it falls:
    //   'flap' (fix 0 = its latch, then its two hinges: opens around axis, up to max rad), 'hang' (hangs by one end, down to max; fix 0 in the middle, then its two ends; mirrors and lights only have the last two) }
    //   the last two fixings carry the part: once both are gone, it falls, whatever is left of the first
    const parts = []; NAMES.forEach((name, i) => { const [a, b] = box[i]; if (!i || a[0] > b[0]) return; const c = a.map((v, k) => (v + b[k]) / 2), h = a.map((v, k) => (b[k] - v) / 2), s = Math.sign(c[2]) * (Math.abs(c[2]) > 0.05), [x0, y0, z0] = a, [x1, y1, z1] = b;
      const P = { i, name, side: s, c, h, max: 1.1 }, set = (how, fix, str, axis) => parts.push(Object.assign(P, { how, fix, str, axis }));
      if (name === 'board') { P.max = 0.5; set('flap', [[x0 + 0.4, y0, c[2]], [x1 - 0.5, y0, c[2]]], [0.55, 0.35], [0, 1, 0]); } // one strap gone, it slews round the other
      else if (name === 'bonnet') set('flap', [[x1, c[1], 0], [x0, y1, z0], [x0, y1, z1]], [0.34, 0.75, 0.75], [0, 0, 1]);
      else if (name === 'boot') set('flap', [[x0, c[1], 0], [x1, c[1], z0], [x1, c[1], z1]], [0.34, 0.75, 0.75], [0, 0, -1]);
      else if (/^(door|wing)/.test(name)) { const z = s * Math.min(Math.abs(z0), Math.abs(z1)); if (name[0] === 'w') P.max = name[4] === 'R' ? 0.22 : 0.45; /* a rear wing open wider hides its wheel */ set('flap', [[x0, c[1], z], [x1, y0, z], [x1, y1, z]], [0.36, 0.7, 0.8], [0, s, 0]); }
      else if (/^bumper|spoiler|roof/.test(name)) { const x = c[0], L = 2 * h[2]; P.max = name[0] === 'b' ? Math.asin(Math.min(0.9, Math.max(0.05, (y0 - 0.03) / L))) : 0.16; set('hang', [[x, c[1], 0], [x, c[1], z0], [x, c[1], z1]], name === 'roof' ? [0.3, 0.45, 0.5] : [0.4, 0.62, 0.62], [1, 0, 0]); }
      else { const arm = name[0] === 'm', z = c[2] - s * 0.01; P.max = arm ? 1.8 : 0.4; set('hang', arm ? [[c[0], y1, z], [c[0], y0 - 0.16, z]] : [[c[0], c[1], z0], [c[0], c[1], z1]], arm ? [0.16, 0.26] : [0.26, 0.38], [1, 0, 0]); } }); // a mirror hangs outside the door by its cable; a light tilts in its housing
    // how far part s opens on a body bent as S, n fixings lost, held at the point hold (bent too), before one of its points enters a tyre
    const pose = poses(THREE), cage = frame(tail, nose, low, Math.max(...p.aboveBody.map(q => q[1])), W), q = new THREE.Quaternion(), at = new THREE.Vector3(), v = new THREE.Vector3(), o = [0, 0, 0], inAxle = (x, y, z, wx, wz) => Math.abs(Math.abs(z) - wz) <= tw / 2 && (x - wx) * (x - wx) + (y - r) * (y - r) <= r * r, inTyre = (x, y, z) => y <= 2 * r && (inAxle(x, y, z, xr, zr) || inAxle(x, y, z, xf, zf)), own = NAMES.map(() => new Map()), sides = NAMES.map(() => new Set());
    for (const zn in out) { const { position: P, dmg: D } = out[zn]; for (let i = 0; i < P.length; i += 3) if (D[i] && D[i + 2] !== KIND.tray && !inTyre(P[i], P[i + 1], P[i + 2])) own[D[i]].set(key(P, i), [P[i], P[i + 1], P[i + 2], D[i + 1]]); }
    const rank = own.map(m => new Map([...m.keys()].map((k, i) => [k, i * 4])));
    for (const zn in out) { const { position: P, dmg: D } = out[zn]; for (let i = 0; i < P.length; i += 9) if (D[i] && D[i + 2] !== KIND.tray) { const n = [0, 3, 6].map(j => rank[D[i]].get(key(P, i + j))); n.forEach((a, j) => { const b = n[(j + 1) % 3]; if (a !== undefined && a < (b ?? -1) && Math.hypot(P[i + j * 3] - P[i + (j + 1) % 3 * 3], P[i + j * 3 + 1] - P[i + (j + 1) % 3 * 3 + 1], P[i + j * 3 + 2] - P[i + (j + 1) % 3 * 3 + 2]) > 0.1) sides[D[i]].add(a * 1e4 + b); }); } } // the long sides of its faces: their two ends, in pts
    const long = sides.map(l => Uint16Array.from([...l].flatMap(v => [Math.floor(v / 1e4), v % 1e4]))), pts = own.map(m => Float32Array.from([...m.values()].flat())), bent = new Float32Array(Math.max(...pts.map(l => l.length))), posed = new Float32Array(bent.length), TRIES = 10;
    const CO = Math.cos(STEER), SI = Math.sin(STEER), meets = (x, y, z) => { if (y > 2 * r) return false; if (inAxle(x, y, z, xr, zr) || inAxle(x, y, z, xf, zf)) return true; const a = x - xf, b = Math.abs(z) - zf, h = r * r - (y - r) * (y - r); return Math.abs(b * CO - a * SI) <= tw / 2 && (a * CO + b * SI) ** 2 <= h || Math.abs(b * CO + a * SI) <= tw / 2 && (a * CO - b * SI) ** 2 <= h; }; // a tyre, front ones straight or at full lock either way
    // shortcut: a wheel knocked crooked (0.2 rad more) is not counted (under 2 cm in a tyre at full lock); count it if it shows
    const limit = (s, S, n, hold) => { const l = pts[s.i]; for (let i = 0; i < l.length; i += 4) { cage.at(S, l[i], l[i + 1], l[i + 2], l[i + 3], o); bent[i] = l[i] + o[0]; bent[i + 1] = l[i + 1] + o[1]; bent[i + 2] = l[i + 2] + o[2]; }
      for (let k = 1; k <= TRIES; k++) { pose(s, s.max * k / TRIES, n, hold, q, at); for (let i = 0; i < l.length; i += 4) { v.fromArray(bent, i).applyQuaternion(q).add(at); posed[i] = v.x; posed[i + 1] = v.y; posed[i + 2] = v.z; if (meets(v.x, v.y, v.z)) return s.max * (k - 1) / TRIES; }
        const f = long[s.i]; for (let i = 0; i < f.length; i += 2) { const a = f[i], b = f[i + 1]; if (posed[a + 1] > 2 * r && posed[b + 1] > 2 * r) continue; for (let m = 0.25; m < 1; m += 0.25) if (meets(posed[a] + (posed[b] - posed[a]) * m, posed[a + 1] + (posed[b + 1] - posed[a + 1]) * m, posed[a + 2] + (posed[b + 2] - posed[a + 2]) * m)) return s.max * (k - 1) / TRIES; } } return s.max; }; // corners, then three points on each long side of its faces
    return { zones, parts, pose, limit, cage, weight };
  }

  const poses = THREE => { const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), ax = new THREE.Vector3(), t = new THREE.Quaternion();
    return (s, a, n, hold, q, at) => { const end = hold.z < s.c[2] ? 1 : -1; // end: on which side the free end is
      if (s.how === 'hang') q.setFromAxisAngle(X, a * end);
      else { q.setFromAxisAngle(ax.fromArray(s.axis), a); if (n > 1) q.multiply(t.setFromAxisAngle(s.side ? Z : X, (s.side ? -0.25 : -0.2 * end) * Math.min(1, a * 3))); } // by its last hinge: a side panel sags, a lid lifts its free corner
      ax.copy(hold).applyQuaternion(q); at.copy(hold).sub(ax); }; };

  // ---------- the frame ----------
  // 30 nodes, 5 along the car, 2 in height, 3 across. A node is held to the chassis by a spring, and to its neighbours by beams that only pull along themselves. Past YIELD the displacement stays: s = what is bent for good, u = where the node is, v = its speed.
  const NX = 5, NY = 2, NZ = 3, NODES = NX * NY * NZ, COUNT = [NX, NY, NZ];
  const HOLD = 900, BEAM = 500, DAMP = 14, YIELD = 0.035, AWAKE = 0.6, STEP = 1 / 240; // HOLD, BEAM: stiffness for a unit mass, 1/s²; DAMP: 1/s; YIELD: m; AWAKE, STEP: s
  function frame(tail, nose, low, high, W) {
    const lo = [tail, low, -W], size = [nose - tail, high - low, 2 * W], at0 = [], beams = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) at0.push([lo[0] + size[0] * i / (NX - 1), lo[1] + size[1] * j / (NY - 1), lo[2] + size[2] * k / (NZ - 1), i, j, k]);
    at0.forEach((a, m) => at0.forEach((b, n) => { if (n <= m || Math.abs(a[3] - b[3]) > 1 || Math.abs(a[5] - b[5]) > 1) return; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); beams.push([m * 3, n * 3, d[0] / l, d[1] / l, d[2] / l]); }));
    const fresh = () => ({ u: new Float32Array(NODES * 3), v: new Float32Array(NODES * 3), s: new Float32Array(NODES * 3), t: 0, rest: 0 });
    // an impact coming from (lx, lz), a unit vector, at the point (px, pz), at f m/s: the nodes that face it are thrown inward
    const push = (S, lx, lz, px, pz, f) => { const reach = Math.max(...at0.map(a => a[0] * lx + a[2] * lz)), edge = Math.abs(2 * lx * lz), hard = 0.95 * f * (1 + 0.6 * edge + 0.35 * lz * lz); // a corner folds deeper than a flat face, a side than an end
      at0.forEach((a, n) => { const deep = reach - a[0] * lx - a[2] * lz, across = (a[0] - px) * -lz + (a[2] - pz) * lx, k = hard * Math.exp(-((deep / (0.55 + 0.3 * edge)) ** 2) - (across / (1.6 - 0.7 * edge)) ** 2) * (a[4] ? 0.8 : 1); S.v[n * 3] -= lx * k; S.v[n * 3 + 1] += (a[4] ? 0.25 : -0.05) * k; S.v[n * 3 + 2] -= lz * k; }); S.t = AWAKE; };
    // advances by dt; false once it sleeps
    const step = (S, dt) => { if (S.t <= 0) return false; const { u, v, s } = S; S.rest = Math.min(S.rest + dt, 0.1);
      for (; S.rest >= STEP; S.rest -= STEP) { S.t -= STEP;
        for (const [a, b, x, y, z] of beams) { const f = BEAM * STEP * ((u[b] - s[b] - u[a] + s[a]) * x + (u[b + 1] - s[b + 1] - u[a + 1] + s[a + 1]) * y + (u[b + 2] - s[b + 2] - u[a + 2] + s[a + 2]) * z); v[a] += f * x; v[a + 1] += f * y; v[a + 2] += f * z; v[b] -= f * x; v[b + 1] -= f * y; v[b + 2] -= f * z; }
        for (let i = 0; i < NODES * 3; i += 3) { let l = 0; for (let k = i; k < i + 3; k++) { v[k] = (v[k] - (u[k] - s[k]) * HOLD * STEP) * (1 - DAMP * STEP); u[k] += v[k] * STEP; l += (u[k] - s[k]) ** 2; }
          l = Math.sqrt(l); if (l > YIELD) for (let k = i; k < i + 3; k++) s[k] += (u[k] - s[k]) * (1 - YIELD / l); // it bends
          l = Math.hypot(s[i], s[i + 1], s[i + 2]); if (l > REACH) for (let k = i; k < i + 3; k++) s[k] *= REACH / l; } }
      if (S.t <= 0) { u.set(s); v.fill(0); } return true; };
    // displacement of a point (w = its share, see weight) into o; the same formula as GLSL
    const b = [0, 0, 0], f = [0, 0, 0]; // cell of the frame, place in the cell
    const at = (S, x, y, z, w, o = [0, 0, 0]) => { for (let i = 0; i < 3; i++) { const v = Math.max(0, Math.min(1, ((i ? i > 1 ? z : y : x) - lo[i]) / size[i])) * (COUNT[i] - 1); b[i] = Math.min(COUNT[i] - 2, Math.floor(v)); f[i] = v - b[i]; o[i] = 0; }
      for (let c = 0; c < 8; c++) { const i = c & 1, j = c >> 1 & 1, k = c >> 2, m = (i ? f[0] : 1 - f[0]) * (j ? f[1] : 1 - f[1]) * (k ? f[2] : 1 - f[2]), n = (((b[0] + i) * NY + b[1] + j) * NZ + b[2] + k) * 3; o[0] += S.u[n] * m; o[1] += S.u[n + 1] * m; o[2] += S.u[n + 2] * m; }
      const l = Math.hypot(o[0], o[1], o[2]) * 0.16, g = 1 + 0.3 * Math.sin(x * 17 + y * 13), ny = Math.sin(y * 23 + z * 11), nz = Math.sin(z * 19 + x * 7); o[0] = o[0] * g + l * ny; o[1] = o[1] * g + l * nz; o[2] = o[2] * g + l * Math.sin(x * 17 + y * 13);
      const k = w * Math.min(1, REACH / (Math.hypot(o[0], o[1], o[2]) || 1)); o[0] *= k; o[1] *= k; o[2] *= k; return o; };
    return { lo, size, fresh, push, step, at };
  }
  // the same displacement in the vertex shader; uCage: the nodes, uCageL and uCageS: the corner of the frame and 1 / its size
  const GLSL = `uniform vec3 uCage[${NODES}], uCageL, uCageS;
    vec3 cageN(int i, int j, int k) { return uCage[i * ${NY * NZ} + j * ${NZ} + k]; }
    vec3 cageAt(vec3 p, float w) {
      vec3 q = clamp((p - uCageL) * uCageS, 0., 1.) * vec3(${NX - 1}., ${NY - 1}., ${NZ - 1}.), b = min(floor(q), vec3(${NX - 2}., ${NY - 2}., ${NZ - 2}.)), f = q - b; int i = int(b.x), j = int(b.y), k = int(b.z);
      vec3 d = mix(mix(mix(cageN(i, j, k), cageN(i + 1, j, k), f.x), mix(cageN(i, j + 1, k), cageN(i + 1, j + 1, k), f.x), f.y), mix(mix(cageN(i, j, k + 1), cageN(i + 1, j, k + 1), f.x), mix(cageN(i, j + 1, k + 1), cageN(i + 1, j + 1, k + 1), f.x), f.y), f.z);
      vec3 n = sin(vec3(p.x * 17. + p.y * 13., p.y * 23. + p.z * 11., p.z * 19. + p.x * 7.)); // crumpled: smooth, so that joined points stay joined
      d = d * (1. + .3 * n.x) + length(d) * .16 * n.yzx; return d * (w * min(1., ${REACH} / max(length(d), 1e-5)));
    }
    `;
  Object.assign(G.DESTRUCTION, { breakable, KIND, REACH, STEER, NODES, N_PARTS, CAGE_GLSL: GLSL });
})(typeof window !== 'undefined' ? window : globalThis);
