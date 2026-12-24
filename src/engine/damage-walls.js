// Walls and guardrails: they bend, crack, lose pieces, then collapse (docs/ARCHITECTURE.md, "Destruction"). Purely visual, sim.js never moves its wall: the car is held even where nothing stands any more, along the stump and the rubble. See destruction.js for the context K.
// 1. Rows: each edge of the road is cut at its samples, the circle of a plaza (M.place) is one more edge. Every fixed triangle that lies along an edge and rises above the road may belong to the wall, whoever drew it (tri); the wall is what goes on without a break for three samples (continuous), and the part of it that holds the ground back never falls (heldBy); a narrow bank behind it slides with it (banks); a row that would still be seen whole once down holds (stands).
// 2. The wall stays in its meshes, so it costs no draw call: long triangles are cut at the rows (cut, refit), a row moves its own vertices, outward (dz, lean) and down (cap: what is higher comes down to it), and their copy in the mesh of the fixed shadows.
// 3. Strength by material, height and row. A blow wears its row and the next ones; at 1 the row falls and damage-scenery.js opens the way to what stood behind it (opened). It only breaks in CASSE and in the races that carry light damage: everywhere else, dents and paint.
// 4. Paint and cracks: one ring of MN segments, laid where a ray finds the wall, that follow its row. Blocks: one pool of boxes, the rubble along the edge and what flies off; what a block hits hard enough breaks too.
window.DESTRUCTION.walls = K => {
  const { THREE, scene, T, S, N, M, model, emit, jit } = K, { MATERIALS, FALL, fall } = DESTRUCTION, V3 = THREE.Vector3;
  const IN = -0.6, OUT = 1.7, LOW = 0.35, STEP = T.len / N, FAR = 3.4, BANK = 4; // m: how far inside and outside the edge a wall lies; lower than LOW it is a kerb; FAR: how far behind it the ground is looked at; STEP: length of a row; BANK: a bank that ends nearer than this slides with the wall
  const highest = mat => mat === 'metal' ? 7 : 3.5; // m: higher it is a tunnel or a house, that carries something: it cracks but holds (metal: a fence)
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), chance = (r, k) => { const x = Math.sin(r * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; // the same draw at every race

  // ---------- rows ----------
  const place = M.place, round = place ? Math.round(2 * Math.PI * place.r / 2) : 0, rows = [], heightOf = s => s.y + (T.vert ? wallFace(s, s.w) : 0);
  const row = (i, x, y, z, nx, nz, first, count) => rows.push({ r: rows.length, i, x, y, z, nx, nz, first, count, hi: 0, out: 0, deep: false, area: {}, fill: 0, mat: null, skin: null, foot: 0, carries: false, holds: false, verts: [], tris: [], slide: [], near: [] }); // n: outward; hi: height of the wall, 0 = none; out: how far outward it goes; deep: its foot is buried, it moves whole; foot: height of the ground it holds back, that part never falls; holds: why nothing of it falls; fill: how much of its face is solid, 0 to 1 (a rope rail: little); slide: triangles of the bank behind it
  for (const sg of [-1, 1]) for (let i = 0; i < N; i++) { const s = S[i], nx = -s.tz * sg, nz = s.tx * sg; row(i, s.x + nx * s.w, heightOf(s), s.z + nz * s.w, nx, nz, sg < 0 ? 0 : N, N); }
  for (let j = 0; j < round; j++) { const a = j / round * 2 * Math.PI, nx = Math.cos(a), nz = Math.sin(a), x = place.c[0] + nx * place.r, z = place.c[1] + nz * place.r; let i = 0; S.forEach((s, k) => { if ((s.x - x) ** 2 + (s.z - z) ** 2 < (S[i].x - x) ** 2 + (S[i].z - z) ** 2) i = k; }); row(i, x, S[i].y, z, nx, nz, 2 * N, round); }
  const next = (r, k) => { const { first, count } = rows[r]; return first + (r - first + k + count) % count; }, lat = (R, x, z) => (x - R.x) * R.nx + (z - R.z) * R.nz, along = (R, x, z) => (z - R.z) * R.nx - (x - R.x) * R.nz;
  const CELL = 2, cells = new Map(), cell = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
  for (const R of rows) { const seen = new Set(); for (let a = -2; a <= 2; a++) for (let o = IN; o < FAR; o += 0.6) seen.add(cell(R.x + R.nx * o - R.nz * a, R.z + R.nz * o + R.nx * a)); for (const k of seen) (cells.get(k) || cells.set(k, []).get(k)).push(R.r); }
  // the row of a point of the wall, or -1
  const rowOf = (x, y, z, far = OUT) => { let best = -1, d = 1.9; for (const r of cells.get(cell(x, z)) || []) { const R = rows[r], o = lat(R, x, z), a = Math.abs(along(R, x, z)); if (o > IN && o < far && a < d && y > R.y - 14 && y < R.y + 16) { d = a; best = r; } } return best; };
  // the rows [first, how many] of a triangle of the wall, or null: it lies along the edge from end to end, and rises above the road
  const tri = (a, b, c, far) => { const l = [a, b, c].map(p => rowOf(p.x, p.y, p.z, far)); if (l.includes(-1) || [a, b, c].every((p, k) => p.y < rows[l[k]].y + LOW)) return null; /* each corner over its own row: on a steep ramp one row is a metre higher than the next */ const { first, count } = rows[l[0]]; if (l.some(r => rows[r].first !== first)) return null;
    const d = l.map(r => (r - l[0] + count * 1.5 | 0) % count - (count / 2 | 0)), lo = Math.min(...d), n = Math.max(...d) - lo; if (n > (Math.max(a.y, b.y, c.y) < rows[l[0]].y + 3.5 ? 8 : 4)) return null; // longer and high: a cliff, not a barrier
    if (T.obst && T.obst[rows[l[0]].i].some(o => { const x = a.x - o.x, z = a.z - o.z; return Math.abs(x * o.c - z * o.s) < o.hx + 0.5 && Math.abs(x * o.s + z * o.c) < o.hz + 0.5; })) return null; // solid for the cars (M.obst): it stays
    return [next(l[0], lo), n + 1]; };
  const TRIS = []; // the triangles of `solids` that belong to a wall: { id, r, n, at }, at: the row of each corner
  // damage-scenery.js gives every fixed triangle, with its number in `solids`. own: { o, mat, skin }, no mat when it cannot belong to a wall; j: its place in o
  let all = [];
  function found(a, b, c, id, own, j) { const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z), at = new Set(), v = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
    const top = Math.max(a.y, b.y, c.y), low = Math.min(a.y, b.y, c.y), P0 = Math.floor(x0 / CELL), Q0 = Math.floor(z0 / CELL), P1 = Math.floor(x1 / CELL), Q1 = Math.floor(z1 / CELL), add = l => { for (const r of l) if (top - rows[r].y > 0.2 && low - rows[r].y < 9) at.add(r); };
    if ((P1 - P0 + 1) * (Q1 - Q0 + 1) < cells.size) { for (let p = P0; p <= P1; p++) for (let q = Q0; q <= Q1; q++) { const l = cells.get(p * 65536 + q); if (l) add(l); } } else for (const [k, l] of cells) { const p = Math.round(k / 65536), q = k - p * 65536; if (p >= P0 && p <= P1 && q >= Q0 && q <= Q1) add(l); } // a ground of several hundred metres: fewer cells along the edges than under it
    if (!at.size) return;
    const l = own.mat && tri(a, b, c), t = { at: null, leg: false, id, own, j, v, r: l ? l[0] : -1, n: l ? l[1] : 0, wall: false, bank: false }; let used = l;
    for (const r of at) { const q = beside(rows[r], t); if (q) { rows[r].near.push(q); used = true; } }
    if (used) all.push(t); }
  // where the line along axis w through (x, y) of the two other axes meets triangle p, or null
  const pierce = (p, x, y, u, v, w) => { const [a, b, c] = p, D = (b[u] - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (b[v] - a[v]); if (Math.abs(D) < 1e-6) return null; const f = ((x - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (y - a[v])) / D, g = ((b[u] - a[u]) * (y - a[v]) - (x - a[u]) * (b[v] - a[v])) / D; return f < 0 || g < 0 || f + g > 1 ? null : a[w] + f * (b[w] - a[w]) + g * (c[w] - a[w]); };
  // how high the wall of row R is without a break along the edge: 0 for chairs, a post, a roof overhead
  const BINS = 16, LVL = 0.2, TOP = 40; function continuous(R) { const full = new Uint8Array(BINS * TOP), Q = rows[next(R.r, 1)], O = rows[next(R.r, -1)], rise = (Q.y - O.y) / (along(R, Q.x, Q.z) - along(R, O.x, O.z)), w = STEP / BINS;
    for (const { t, p } of R.near) if (t.n) for (let k = 0; k < BINS; k++) { const l = (k - BINS / 2) * w, r = l + w; let lo = 1e9, hi = -1e9; const put = (a, h) => { h -= a * rise; lo = Math.min(lo, h); hi = Math.max(hi, h); };
      for (let e = 0; e < 3; e++) { const A = p[e], B = p[(e + 1) % 3]; if (A[0] >= l && A[0] <= r) put(A[0], A[1]); for (const x of [l, r]) if ((A[0] - x) * (B[0] - x) < 0) put(x, A[1] + (B[1] - A[1]) * (x - A[0]) / (B[0] - A[0])); }
      for (let q = Math.max(0, Math.floor(lo / LVL)); q <= Math.min(TOP - 1, Math.floor(hi / LVL)); q++) full[q * BINS + k] = 1; }
    let top = -1; for (let q = 0; q < TOP; q++) { let n = 0; for (let k = 0; k < BINS; k++) n += full[q * BINS + k]; if (n >= BINS - 1 && q - top <= 5) top = q; } // a gap of 0.8 m at most, as under a rail
    let n = 0; for (let k = 0; k < (top + 1) * BINS; k++) n += full[k]; R.fill = n / Math.max(1, (top + 1) * BINS); let hi = 0; const roof = (top + 1) * LVL; for (const { t, hi: h } of R.near) if (t.n && h <= roof + 0.05) hi = Math.max(hi, h); hi = Math.max(hi, top * LVL); return hi > LOW ? hi : 0; }
  const local = (R, v) => [0, 3, 6].map(k => [along(R, v[k], v[k + 2]), v[k + 1] - R.y, lat(R, v[k], v[k + 2])]), beside = (R, t) => { const p = local(R, t.v), lo = k => Math.min(p[0][k], p[1][k], p[2][k]), hi = k => Math.max(p[0][k], p[1][k], p[2][k]); return lo(0) < 1.2 && hi(0) > -1.2 && lo(2) < BANK && hi(2) > IN - 0.1 && hi(1) > 0.2 && lo(1) < 9 ? { t, p, lo: lo(1), hi: hi(1), end: hi(2) } : null; };
  // A box of 8 m has corners at its ends only: nothing would move between them. Each edge of a triangle of the wall that passes over a row gets a corner there. Returns the new triangles, or null when it needs none; at: [corner, corner, share] of each, as numbers of the triangle's own corners.
  // An edge is cut the same way in the two triangles that share it, so nothing gapes
  function cut(t) { const { first, count } = rows[t.r], half = count >> 1, d = t.at.map(r => (r - t.at[0] + count + half) % count - half); if (Math.max(...d) - Math.min(...d) < 2) return null;
    const P = [0, 1, 2].map(k => ({ at: [k, k, 0], r: t.at[k], p: t.v.slice(k * 3, k * 3 + 3), s: d[k] + along(rows[t.at[k]], t.v[k * 3], t.v[k * 3 + 2]) * (first === N ? -1 : 1) / STEP }));
    const edge = (i, j) => { const l = [P[i]], way = Math.sign(d[j] - d[i]); for (let q = d[i] + way; q !== d[j] && way; q += way) { const r = next(t.at[0], q), a = along(rows[r], P[i].p[0], P[i].p[2]), b = along(rows[r], P[j].p[0], P[j].p[2]), f = a / (a - b); if (f > 0.02 && f < 0.98) l.push({ at: [i, j, f], r, p: P[i].p.map((x, k) => x + (P[j].p[k] - x) * f), s: q }); } return l; };
    const [i, m, j] = [0, 1, 2].sort((a, b) => P[a].s - P[b].s), A = [...edge(i, j), P[j]], B = [...edge(i, m), ...edge(m, j), P[j]], turns = (i + 1) % 3 === m, out = []; let a = 0, b = 0; // the two sides from one end to the other, sewn row by row
    while (a < A.length - 1 || b < B.length - 1) { const onA = b === B.length - 1 || a < A.length - 1 && A[a + 1].s < B[b + 1].s, c = onA ? [A[a + 1], A[a], B[b]] : [B[b], B[b + 1], A[a]]; if (onA) a++; else b++; if (new Set(c).size === 3) out.push(turns ? c : [c[1], c[0], c[2]]); }
    return out.length > 1 ? out : null; }
  // the geometry of part o with its new triangles (o.cuts: [number, corners]), and corners of their own for those of the wall: a corner shared with what stays would not move
  function refit(o) { const g = o.geometry, I = g.index, n = g.attributes.position.count, tris = I ? Array.from(I.array) : Array.from({ length: n }, (_, k) => k), was = tris.slice(), more = [], known = new Map(), give = (a, b, f) => { if (!I) return more.push([a, b, f]) + n - 1; if (a > b) [a, b, f] = [b, a, 1 - f]; const k = a + '|' + b + '|' + f.toFixed(4); if (!known.has(k)) known.set(k, more.push([a, b, f]) + n - 1); return known.get(k); };
    for (const [j, from, c] of o.cuts || []) c.forEach(({ at: [p, q, f] }, k) => { const a = was[from * 3 + p]; tris[j * 3 + k] = f ? give(a, was[from * 3 + q], f) : a; });
    if (I) { const stays = new Uint8Array(n); tris.forEach((q, k) => { if (q < n && !o.wall.has(k / 3 | 0)) stays[q] = 1; }); tris.forEach((q, k) => { if (q < n && stays[q] && o.wall.has(k / 3 | 0)) tris[k] = give(q, q, 0); }); } if (!more.length) { delete o.cuts; return; }
    const G = new THREE.BufferGeometry(); G.userData = g.userData; G.boundingSphere = g.boundingSphere; G.boundingBox = g.boundingBox;
    for (const name in g.attributes) { const A = g.attributes[name], z = A.itemSize; const read = (q, k) => q < n ? A.getComponent(q, k) : more[q - n][2] ? A.getComponent(more[q - n][0], k) * (1 - more[q - n][2]) + A.getComponent(more[q - n][1], k) * more[q - n][2] : A.getComponent(more[q - n][0], k), size = I ? n + more.length : tris.length, F = new Float32Array(size * z); for (let q = 0; q < size; q++) for (let k = 0; k < z; k++) F[q * z + k] = read(I ? q : tris[q], k); G.setAttribute(name, new THREE.BufferAttribute(F, z)); }
    if (I) G.setIndex(tris); o.geometry = G; delete o.cuts; }
  const flat = ([a, b, c]) => { const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return Math.abs(ny) > 0.35 * Math.hypot(nx, ny, nz); };
  // a narrow bank: it starts against the wall of row R, over the road, and ends less than BANK away. Its near edge comes down with the wall, and it becomes a slope
  const banks = (R, { t, p, end, hi }) => t.own.mat && !t.wall && end < BANK && hi > LOW && flat(p) && p.some(([a, h, o]) => o > IN && o < OUT && h > LOW && h < R.hi + 0.3 && Math.abs(a) < STEP);
  // row R once its wall is down: the same triangles, those of the wall and of its bank lowered; some: only along these rows
  const fallen = (R, some) => R.near.map(q => { const { t, p } = q; if (!t.wall && !t.bank) return q; const c = p.map((v, k) => t.at[k] < 0 || some && !some.includes(t.at[k]) ? v : [v[0], Math.min(v[1], 0.2), v[2]]), h = c.map(v => v[1]); return { t, p: c, lo: Math.min(...h), hi: Math.max(...h) }; });
  // how far from the edge the look from the road at height h stops, at a along row R
  const seen = (l, a, h, most = FAR) => { for (const q of l) if (q.lo <= h && q.hi >= h) { const o = pierce(q.p, a, h, 0, 1, 2); if (o !== null && o > IN && o < most) most = o; } return most; };
  // what would hang over a hole once the wall of row R is down (l: fallen(R)): the height of the highest flat thing behind it that nothing closes any more, seen from the road. That is what the wall holds back
  function heldBy(R, l) { const top = l.filter(q => q.hi > 0.3 && flat(q.p)), open = (l, a, h, d) => seen(l, a, h / 2) > d + 0.05 || seen(l, a, h - 0.15) > d + 0.05; let g = 0;
    if (top.length) for (const a of [-0.8, -0.3, 0.3, 0.8]) for (let d = 0.1; d < FAR; d += 0.2) for (const q of top) { if (q.hi <= g) continue; const h = pierce(q.p, a, d, 0, 2, 1); if (h !== null && h > Math.max(g, 0.3) && h < R.hi + 0.5 && open(l, a, h, d) && !open(R.near, a, h, d)) g = h; } return g; }
  // the front of a house or a cliff goes on above the wall, set back a little: without the wall it would stand on nothing
  function carries(R, l) { const big = l.filter(q => q.t.own.mat && !q.t.wall && !q.t.bank && !q.t.leg); return [-0.8, -0.3, 0.3, 0.8].filter(a => [0.3, 0.8].some(up => { const d = seen(big, a, R.hi + up, 3); return d < 3 && [0.4, R.hi / 2, R.hi - 0.2].some(h => seen(l, a, h) > d + 0.3 && seen(R.near, a, h) <= d + 0.3); })).length > 1; }
  // with its wall down, the same face is still seen from the road at row R: another one stands right there, or nothing can move. It would drop rubble in front of a whole wall. Tried at each end of an opening too, with the wall whole on one side
  function stands(R, whole) { return [0, -1, 1].some(k => { const l = k ? fallen(R, [R.r, next(R.r, k)]) : whole; let n = 0, same = 0; for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) for (const u of [0.4, 0.55, 0.7, 0.85]) { const h = R.foot + (R.hi - R.foot) * u, d = seen(R.near, a, h, OUT); if (d < OUT) { n++; if (seen(l, a, h, OUT) < d + 0.15) same++; } } return same > n * (k ? 0.7 : 0.3); }); }
  // once all are known: which rows have a wall, what it is made of, what it holds back, and what stays when it falls
  function done() { for (const R of rows) R.hi = continuous(R); const full = rows.map(R => R.hi > 0); for (const R of rows) if (R.hi && ![[-2, -1], [-1, 1], [1, 2]].some(l => l.every(k => full[next(R.r, k)]))) R.near.none = true; for (const R of rows) if (R.near.none) R.hi = 0; // three samples in a row at least
    const spans = t => Array.from({ length: t.n }, (_, k) => rows[next(t.r, k)]);
    const higher = (t, by) => Math.max(t.v[1], t.v[4], t.v[7]) - rows[t.r].y > Math.max(...spans(t).map(R => R.hi)) + by;
    for (const t of all) if (t.n) t.wall = spans(t).some(R => R.hi && Math.min(t.v[1], t.v[4], t.v[7]) - R.y < R.hi + 0.2);
    for (const R of rows) if (R.hi) for (const q of R.near) if (banks(R, q)) q.t.bank = true;
    // a post higher than the wall: planted in the ground it stays when the wall falls; stood on the wall, its foot comes down to where the wall stops (leg)
    const tall = new Map(), whole = new Map(), put = (m, t) => (m.get(t.own.o) || m.set(t.own.o, []).get(t.own.o)).push(t), corner = (t, k) => t.v.slice(k, k + 3).map(x => Math.round(x * 100)).join(); for (const t of all) if (t.wall && higher(t, 0.3)) put(tall, t);
    // the triangles of l in one piece with t0. by: those at each corner
    const byCorner = l => { const m = new Map(); for (const t of l) for (const k of [0, 3, 6]) { const q = corner(t, k); (m.get(q) || m.set(q, []).get(q)).push(t); } return m; }, piece = (t0, by, seen) => { const l = [t0]; seen.add(t0); for (const t of l) for (const k of [0, 3, 6]) for (const q of by.get(corner(t, k))) if (!seen.has(q)) { seen.add(q); l.push(q); } return l; };
    for (const t of all) if (t.wall && tall.has(t.own.o)) put(whole, t);
    for (const [o, l] of tall) { const by = byCorner(whole.get(o)), seen = new Set(); for (const t0 of l) { if (seen.has(t0)) continue; const part = piece(t0, by, seen), ax = k => part.flatMap(t => [t.v[k], t.v[k + 3], t.v[k + 6]]).reduce((b, x) => [Math.min(b[0], x), Math.max(b[1], x)], [1e9, -1e9]), X = ax(0), Z = ax(2), R = rows[t0.r]; if (Math.hypot(X[1] - X[0], Z[1] - Z[0]) < 3) for (const t of part) { t.wall = false; t.leg = ax(1)[0] - R.y > LOW; } } }
    // the back of a thick wall lies farther out than OUT: a block that is no higher than the wall and ends less than 3 m away falls whole. One that goes farther, and is short, stands behind the wall: it stays whole
    const deep = new Map(), low = (t, h) => [0, 3, 6].every(k => { const r = rowOf(t.v[k], t.v[k + 1], t.v[k + 2], 3); return r >= 0 && t.v[k + 1] < rows[r].y + h + 0.3; }), touches = t => [0, 3, 6].some(k => rowOf(t.v[k], t.v[k + 1], t.v[k + 2]) >= 0), walled = new Set(all.filter(t => t.wall).map(t => t.own.o)); whole.clear();
    for (const t of all) if (t.own.mat && walled.has(t.own.o)) { put(whole, t); if (!t.wall && !t.leg && !t.n && touches(t)) put(deep, t); }
    for (const [o, l] of deep) { const by = byCorner(whole.get(o)), seen = new Set(); for (const t0 of l) { if (seen.has(t0)) continue; const part = piece(t0, by, seen), h = Math.max(0, ...part.flatMap(t => t.wall ? spans(t).map(R => R.hi) : [])); if (!h) continue; if (!part.every(t => t.wall || low(t, h))) { const ax = k => { const l = part.flatMap(t => [t.v[k], t.v[k + 3], t.v[k + 6]]); return [Math.min(...l), Math.max(...l)]; }, X = ax(0), Z = ax(2); if (part.length < 200 && Math.max(X[1] - X[0], Z[1] - Z[0]) < 4 && ax(1)[0] < rows[part.find(t => t.wall).r].y + LOW) for (const t of part) t.wall = t.bank = false; continue; } for (const t of part) if (!t.wall) { const n = tri(...[0, 3, 6].map(k => ({ x: t.v[k], y: t.v[k + 1], z: t.v[k + 2] })), 3); if (n) { [t.r, t.n] = n; t.wall = t.back = true; t.bank = false; } } } }
    for (const R of rows) if (R.hi) for (const { t, p, lo } of R.near) if (!t.own.mat && Math.abs(lo - R.hi) < 0.3 && p.every(([a, , o]) => o > IN && o < OUT && Math.hypot(a - p[0][0], o - p[0][2]) < 1)) t.leg = true;
    const parts = new Map(); for (const t of all.slice()) if (t.wall) { t.at = [0, 3, 6].map(k => rowOf(t.v[k], t.v[k + 1], t.v[k + 2], t.back ? 3 : OUT)); const l = cut(t); if (!l) continue; const { o } = t.own, g = o.geometry; o.cuts = o.cuts || []; if (!parts.has(o)) parts.set(o, (g.index || g.attributes.position).count / 3);
      const news = l.map((c, k) => { const v = c.flatMap(q => q.p), at = c.map(q => q.r), { count } = rows[t.r], e = at.map(r => (r - t.r + count) % count), j = k ? parts.get(o) : t.j; if (k) parts.set(o, j + 1); o.cuts.push([j, t.j, c]); if (!k) K.scenery.solid.set(t.id, v); return { ...t, v, at, j, id: k ? K.scenery.solid.add(...[0, 3, 6].map(q => ({ x: v[q], y: v[q + 1], z: v[q + 2] }))) : t.id, r: next(t.r, Math.min(...e)), n: Math.max(...e) - Math.min(...e) + 1 }; });
      for (let k = -2; k < t.n + 2; k++) { const R = rows[next(t.r, k)], was = R.near.findIndex(q => q.t === t); if (was >= 0) R.near.splice(was, 1, ...news.map(q => beside(R, q)).filter(Boolean)); } t.gone = news; }
    if (parts.size) all = all.flatMap(t => t.gone || [t]);
    for (const t of all) if (t.wall) continue; else if (t.bank) t.at = [0, 3, 6].map(k => rowOf(t.v[k], t.v[k + 1], t.v[k + 2])); else if (t.leg) (t.own.o.leg = t.own.o.leg || new Set()).add(t.j);
    for (const R of rows) if (R.hi) { const l = fallen(R); R.foot = Math.min(R.hi, heldBy(R, l)); R.carries = carries(R, l) || R.near.some(({ t, p }) => t.wall && p.some((v, k) => t.at[k] === R.r && v[1] > R.hi + 0.5)); R.still = stands(R, l); }
    for (const t of all) if (t.wall) { const { v, own: { o, mat, skin } } = t, nx = (v[4] - v[1]) * (v[8] - v[2]) - (v[5] - v[2]) * (v[7] - v[1]), nz = (v[3] - v[0]) * (v[7] - v[1]) - (v[4] - v[1]) * (v[6] - v[0]), ys = [v[1], v[4], v[7]], top = Math.max(...ys), R0 = rows[t.r], area = Math.hypot(nx, nz) * clamp((top - R0.y) / (top - Math.min(...ys) + 1e-6), 0, 1) * (lat(R0, v[0], v[2]) < 0.3 ? 1 : 0.5), w = { id: t.id, r: t.r, n: t.n, at: t.at, v0: null }; TRIS.push(w); (o.wall = o.wall || new Set()).add(t.j); if (t.back) (o.back = o.back || new Set()).add(t.j); // area: what shows of it from the road
      for (const R of spans(t)) { if (!R.hi) continue; R.tris.push(w); for (const k of [0, 3, 6]) if (v[k + 1] > R0.y + LOW) R.out = Math.max(R.out, lat(R0, v[k], v[k + 2])); R.area[mat] = (R.area[mat] || 0) + area; if (!R.mat || R.area[mat] >= R.area[R.mat]) { R.mat = mat; R.skin = skin; } } }
    for (const t of all) if (t.bank) { const w = { id: t.id, at: t.at, v0: null }; (t.own.o.wall = t.own.o.wall || new Set()).add(t.j); t.slid = w; }
    for (const R of rows) { if (R.hi) R.slide = R.near.filter(q => q.t.slid).map(q => q.t.slid); delete R.near; if (R.hi && !R.mat) R.hi = 0; if (R.hi) R.holds = R.carries || R.hi > highest(R.mat) ? 'high' : R.hi - R.foot < LOW ? 'earth' : R.still && 'still'; }
    for (const o of new Set(all.filter(t => t.wall || t.bank).map(t => t.own.o))) refit(o);
    all = null; tints(rows.filter(R => R.hi).map(R => R.skin.mt)); }
  // the vertices of a mesh that a wall moves: those that only its own triangles use. src: the geometry of the part, base: where it starts in the mesh, o: the part, with its triangles that are wall (o.wall) and those of the posts that stand on one (o.leg)
  const meshes = []; let shared = 0; const onWall = (x, y, z) => { const r = rowOf(x, y, z); return r >= 0 && y < rows[r].y + rows[r].hi + 0.3; };
  function claim(mesh, base, src, { wall, leg, back }) { const A = mesh.geometry.attributes.position, I = src.index, n = I ? I.count : src.attributes.position.count, use = new Map(), C = { mesh, lo: 1e9, hi: -1 }, c = meshes.push(C) - 1;
    for (let j = 0; j + 2 < n; j += 3) { const v = [0, 1, 2].map(k => base + (I ? I.getX(j + k) : j + k)); for (const q of v) { const m = back && back.has(j / 3) ? 5 : wall && wall.has(j / 3) || leg && leg.has(j / 3) && onWall(A.getX(q), A.getY(q), A.getZ(q)) ? 1 : 2; use.set(q, use.get(q) | m); } }
    for (const [q, m] of use) { if (!(m & 1)) continue; const x = A.getX(q), y = A.getY(q), z = A.getZ(q), r = rowOf(x, y, z, m & 4 ? 3 : OUT); if (r < 0) continue; if (m & 2) { if (y > rows[r].y + LOW) shared++; continue; } rows[r].verts.push(c, q, x, y, z); if (y < rows[r].y - 0.2) rows[r].deep = true; } }

  // ---------- state of the rows ----------
  const worn = new Float32Array(rows.length), dz = new Float32Array(rows.length), lean = new Float32Array(rows.length), cap = new Float32Array(rows.length).fill(1e9), down = new Uint8Array(rows.length), touched = new Set(); let stale = false, staleT = 0;
  // how a point (x, z) of row R at height h is moved: outward by o, down to c at most; between two rows the wall is straight
  const M1 = { o: 0, c: 0 }; function moved(R, x, z, h) { const a = along(R, x, z) * (R.first === N ? -1 : 1), Q = rows[next(R.r, a < 0 ? -1 : 1)], f = clamp(Math.abs(a) / Math.hypot(Q.x - R.x, Q.z - R.z), 0, 1), push = Q => { const u = clamp(h / (Q.hi || 1), 0, 1); return dz[Q.r] * (Q.deep ? 1 : u) + lean[Q.r] * u; }, least = Q => Math.min(cap[Q.r], Q.hi || 1e3);
    if (!Q.hi || !(f > 0.02)) { M1.o = push(R); M1.c = cap[R.r]; } else { M1.o = push(R) * (1 - f) + push(Q) * f; M1.c = cap[R.r] > 1e8 && cap[Q.r] > 1e8 ? 1e9 : least(R) * (1 - f) + least(Q) * f; } return M1; }
  // the wall no longer goes up to the point (x, y, z)
  const broken = (x, y, z) => { const r = rowOf(x, y, z); return r >= 0 && rows[r].hi > 0 && y > rows[r].y + moved(rows[r], x, z, y - rows[r].y).c; };
  function written(some) { const sent = new Set(), l = [...new Set(some.flatMap(r => around(r, 1)))];
    for (const r of l) { const R = rows[r], V = R.verts; touched.add(r);
      for (let k = 0; k < V.length; k += 5) { const C = meshes[V[k]], q = V[k + 1], h = V[k + 3] - R.y, { o, c } = moved(R, V[k + 2], V[k + 4], h), x = V[k + 2] + R.nx * o, y = c > 1e8 ? V[k + 3] : R.y + Math.min(h, c), z = V[k + 4] + R.nz * o, g = C.mesh.geometry, sh = g.userData.shadowAt;
        g.attributes.position.setXYZ(q, x, y, z); if (sh) { sh[0].attributes.position.setXYZ(sh[1] + q, x, y, z); stale = true; } C.lo = Math.min(C.lo, q); C.hi = Math.max(C.hi, q); sent.add(C); } }
    for (const C of sent) { const g = C.mesh.geometry, sh = g.userData.shadowAt, n = (C.hi - C.lo + 1) * 3; for (const [a, b] of sh ? [[g.attributes.position, 0], [sh[0].attributes.position, sh[1]]] : [[g.attributes.position, 0]]) { a.addUpdateRange((b + C.lo) * 3, n); a.needsUpdate = true; } C.lo = 1e9; C.hi = -1; }
    for (const t of new Set(l.flatMap(r => rows[r].tris.concat(rows[r].slide)))) K.scenery.solid.move(t.id, t.v0 || (t.v0 = K.scenery.solid.corners(t.id)), (x, y, z, k) => { const R = rows[t.at[k]]; if (!R) return [x, y, z]; const h = y - R.y, { o, c } = moved(R, x, z, h); return [x + R.nx * o, R.y + Math.min(h, c), z + R.nz * o]; }); // for what hits it
    for (const b of pool) if (b.asleep && b.k < im.count && sent.size && l.includes(b.R.r)) settles(b); // the rubble that lay on it
    marksFollow(l); }
  const around = (r, n) => { const l = []; for (let k = -n; k <= n; k++) l.push(next(r, k)); return l; };
  // the row that a car at (x, z) touches: that of its edge, or of the circle of the plaza
  function contact(c, sg) { if (round) { const x = c.x - place.c[0], z = c.z - place.c[1], l = Math.hypot(x, z), r = 2 * N + Math.round(Math.atan2(z, x) / 2 / Math.PI * round + round) % round; if (Math.abs(l - place.r) < 2 && l - place.r < Math.abs(c.d) - S[c.idx].w) return r; } // (the nearer of the two, as in sim.js)
    return (sg < 0 ? 0 : N) + c.idx; }
  function wallTwists(r, vn) { if (vn <= 6) return; const d = Math.min(0.3, 0.03 * (vn - 6)), n = Math.max(1, Math.round((1.5 + 0.12 * vn) / (T.len / N)));
    around(r, n).forEach((q, j) => { const u = 1 - Math.abs(j - n) / (n + 1); if (rows[q].hi) dz[q] = Math.min(rows[q].foot || rows[q].carries ? 0.05 : 0.45, dz[q] + d * u * u * (3 - 2 * u)); }); written(around(r, n)); }

  // ---------- breaking ----------
  const strength = R => 0.8 * MATERIALS[R.mat].strength * clamp(Math.sqrt(R.hi - R.foot), 0.8, 1.25) * (0.85 + 0.3 * chance(R.r, 1)), SPREAD = [1, 0.6, 0.25, 0.08], DIM = 0.3; // SPREAD: share of the wear on the rows beside the blow; DIM: the particles add light
  const middle = R => ({ x: R.x + R.nx * 0.2, y: R.y + R.foot + (R.hi - R.foot) * 0.6, z: R.z + R.nz * 0.2 });
  function crumbs(R, n, force) { const p = middle(R); K.fragments.burst(R.mat, { ...p, ox: R.nx, oz: R.nz, vx: 0, vz: 0, idx: R.i, y0: R.y, n, color: tintOf(R.skin), ground: e => Math.max(e.y0 - 60, landing(e)) }); for (let k = 0; k < 2; k++) emit(p.x + jit(2), p.y, p.z + jit(2), R.nx * 2 + jit(3), 0.5 + Math.random() * 2, R.nz * 2 + jit(3), 0.9, ...MATERIALS[R.mat].dust.map(c => c * DIM), 5 + force * 0.1); }
  function wears(r, m) { for (const q of around(r, 4)) if (rows[q].hi && !rows[q].holds && !rows[q].verts.length) rows[q].holds = 'still'; // nothing of it can move: it stands, and shelters
    const f = m.force / strength(rows[r]), l = [], chipped = []; let fell = [];
    for (let k = -3; k <= 3; k++) { const q = next(r, k), R = rows[q], was = worn[q]; if (!R.hi || down[q]) continue; const now = worn[q] = Math.min(R.holds ? 0.9 : 2, was + f * f * SPREAD[Math.abs(k)]); l.push(q);
      if (now >= 1) { fell.push(q); continue; } const brittle = R.mat !== 'metal';
      if (brittle) for (const s of [0.2, 0.45, 0.7]) if (was < s && now >= s) cracks(R, s); if (!brittle && !R.holds) lean[q] = 0.5 * Math.min(1, now); // metal bends
      if (now > 0.5 && !R.holds) { cap[q] = R.hi - (R.hi - R.foot) * (now - 0.4) * (0.25 + 0.7 * chance(q, 2)) * (brittle ? 1 : 0.4); if (was <= 0.5) { chipped.push(R); crumbs(R, 5, m.force); blocks(R, 1, m); } } }
    if (fell.includes(r)) fell = [...new Set([...fell, ...around(r, 1).filter(q => rows[q].hi && !rows[q].holds && !down[q])])]; // an opening is never narrower than two samples
    for (const q of fell) { const R = rows[q]; worn[q] = 1; down[q] = 1; cap[q] = Math.max(0.12 + 0.12 * chance(q, 3), R.foot); lean[q] = R.foot ? 0 : 0.15; dz[q] = Math.min(dz[q], 0.15); crumbs(R, 6, m.force); blocks(R, 5, m); }
    if (fell.length) { const gone = new Set(fell.flatMap(q => around(q, 1))), close = new Set(fell.flatMap(q => around(q, 4))); for (let n = 0; n < MN; n++) if (close.has(mK[n * 2]) || close.has(mK[n * 2 + 1])) { const o = n * 24; if ([0, 6, 12, 18].some(v => gone.has(rowOf(mB[o + v], mB[o + v + 1], mB[o + v + 2])))) mB.fill(0, o, o + 24); } } // no paint nor crack on what is broken off (a crack runs over several rows)
    for (const q of fell) if (rows[q].mat !== 'metal') for (const s of [-1, 1]) if (!down[next(q, s)] && rows[next(q, s)].hi) blocks(rows[q], 3, m, s); // the broken end of what still stands
    if (l.length) written(l.concat(fell));
    if (chipped.length) K.scenery.topples(chipped); if (!fell.length) return; for (const q of fell) for (const t of rows[q].tris) if (Array.from({ length: t.n }, (_, k) => next(t.r, k)).every(k => down[k] && rows[k].foot < LOW)) K.scenery.solid.open(t.id, true);
    K.scenery.opened(fell.map(q => rows[q])); if (K.scenery.heard(m.x, m.z)) K.sound(rows[r].mat); }

  // ---------- blocks: what falls off a wall, one mesh, tinted like it. BLOCKS: about 70 openings before the first one loses its rubble ----------
  const BLOCKS = 1600, pool = [], live = [], m4 = new THREE.Matrix4(), hue = new THREE.Color(), eu = new THREE.Euler(); let nb = 0;
  const lump = new THREE.BoxGeometry(1, 1, 1); { const a = lump.attributes.position; for (let j = 0; j < a.count; j++) { const h = k => chance(a.getX(j) * 3 + a.getY(j) * 5 + a.getZ(j) * 9, k) * 0.22; a.setXYZ(j, a.getX(j) * (1 - h(1)), a.getY(j) * (1 - h(2)), a.getZ(j) * (1 - h(3))); } lump.computeVertexNormals(); } // a box with uneven corners
  const speckle = K.tex(16, 16, g => { let a = 7; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { a = (a * 16807) % 2147483647; const c = 175 + a % 80; g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(x, y, 1, 1); } });
  const im = new THREE.InstancedMesh(lump, new THREE.MeshLambertMaterial({ map: speckle }), BLOCKS); im.setColorAt(0, hue); im.count = 0; im.visible = false; im.frustumCulled = false; im.userData.dyn = 1; im.receiveShadow = true; scene.add(im);
  const put = b => { im.setMatrixAt(b.k, m4.compose(b.p, b.q, b.size)); im.instanceMatrix.addUpdateRange(b.k * 16, 16); im.instanceMatrix.needsUpdate = true; };
  // the mean tint of a wall: that of its material, times its texture. All read at once while the map loads: reading a texture back stops the frame
  const TINTS = new Map(); function tints(l) { l = [...new Set(l)]; const img = mt => mt.map && mt.map.image, seen = l.filter(mt => img(mt) && img(mt).width); let d = null;
    if (seen.length && typeof document !== 'undefined') { const q = document.createElement('canvas'); q.width = seen.length; q.height = 1; const g = q.getContext('2d', { willReadFrequently: true }); seen.forEach((mt, k) => g.drawImage(img(mt), k, 0, 1, 1)); d = g.getImageData(0, 0, seen.length, 1).data; }
    for (const mt of l) { const c = mt.color ? mt.color.clone() : new THREE.Color(1, 1, 1), k = d ? seen.indexOf(mt) * 4 : -1; if (k >= 0) c.multiply(hue.setRGB(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, THREE.SRGBColorSpace)); TINTS.set(mt, c); } }
  const tintOf = ({ mt, col }) => { hue.copy(TINTS.get(mt)); if (col) hue.multiply(col); return hue.getHex(); };
  // side: heaped against the wall that still stands on that side
  function blocks(R, n, m, side) { const metal = R.mat === 'metal', color = tintOf(R.skin), thin = metal || R.fill > 0.75 ? 1 : 0.3; // small pieces, close to the edge, from a rail of posts and rope
    for (let j = 0; j < n; j++) { const flies = side ? 0 : j >= 3 || n === 1, k = nb++ % BLOCKS, s = 0.7 + Math.random() * 0.6, b = pool[k] || (pool[k] = { k, p: new V3(), v: new V3(), w: new V3(), q: new THREE.Quaternion(), size: new V3(), kind: FALL.object }); const i = live.indexOf(b); if (i >= 0) live.splice(i, 1);
      if (metal) b.size.set(flies ? 0.9 * s : 1.5 * s, 0.05, 0.3); else b.size.set(0.5 * s, 0.34 * s, 0.42 * s).multiplyScalar(clamp(R.hi, 0.7, 1.4) * (flies ? 0.7 : 1) * thin);
      const a = side ? side * (R.first === N ? -1 : 1) * (0.7 + 0.35 * j) : jit(T.len / N), o = flies ? 0.5 : side ? 0.15 + Math.random() * 0.2 : (0.25 + Math.random() * 0.5) * thin, push = flies ? 1.5 + m.force * (0.1 + Math.random() * 0.2) : 0.4;
      b.R = R; b.stays = !flies; b.h = b.size.y / 2; b.r = metal ? 0.15 : b.size.x / 2; b.idx = R.i; b.t = 0; b.asleep = false;
      b.p.set(R.x + R.nx * o - R.nz * a, R.y + R.foot + (R.hi - R.foot) * (0.4 + 0.5 * Math.random()), R.z + R.nz * o + R.nx * a); b.p.y = Math.max(b.p.y, K.scenery.floorAt(b, b.p.x, R.y + R.hi, b.p.z) + b.h); /* not inside the broken end or the bank */ b.v.set(R.nx * push + m.car.vx * (flies ? 0.25 : 0.05), flies ? 1.5 + Math.random() * 2.5 : 0.5, R.nz * push + m.car.vz * (flies ? 0.25 : 0.05)); b.w.set(jit(8), jit(8), jit(8)); b.q.setFromEuler(metal ? eu.set(0, Math.atan2(-R.nx, -R.nz) + jit(0.5), 0) : eu.set(jit(6), jit(6), jit(6)));
      im.setColorAt(k, hue.set(color).multiplyScalar(0.95 + Math.random() * 0.4)); im.instanceColor.needsUpdate = true; im.count = Math.max(im.count, k + 1); im.visible = true; live.push(b); put(b); }
    while (live.length > (K.views.length > 1 ? 12 : 24)) { const b = live.shift(); for (let k = 0; k < 120 && !flight(b, 1 / 20); k++); rests(b); } }
  const landing = b => K.scenery.floorAt(b, b.p.x, b.p.y, b.p.z, 0.6 + Math.max(0, -b.v.y) / 20) /* from above its last step, 1/20 s at most: it never crosses a floor */, was = new V3();
  // one step of a block: it stays outside the edge (the cars drive inside), stops at what holds, breaks what does not
  function flight(b, dt) { was.copy(b.p); b.t += dt; const asleep = fall(b, dt, landing), { R } = b, least = Math.max(b.size.x, b.size.z) / 2; if (!K.scenery.known(b.p.x, b.p.z)) { b.p.x = was.x; b.p.z = was.z; b.v.x = b.v.z = 0; } /* it drops where the ground is still known */ const o = lat(R, b.p.x, b.p.z), most = b.stays ? 0.9 : 1e9, back = o < least ? least - o : o > most ? most - o : 0;
    if (back) { b.p.x += R.nx * back; b.p.z += R.nz * back; const v = b.v.x * R.nx + b.v.z * R.nz; if (v * back < 0) { b.v.x -= v * R.nx; b.v.z -= v * R.nz; } }
    if (!b.stays && K.scenery.struck(was, b)) { b.p.copy(was); b.v.x *= -0.2; b.v.z *= -0.2; }
    return asleep || b.t > 6 || b.p.y < b.R.y - 40; }
  const rests = b => { b.asleep = true; if (b.R.mat === 'metal') b.q.setFromEuler(eu.set(0, Math.atan2(-b.R.nx, -b.R.nz) + jit(1.2), 0)); settles(b); };
  const settles = b => { const y = landing(b); if (y < -1e8) b.size.setScalar(0); /* fallen into a void */ else b.p.y = y + b.h * 0.8; put(b); };

  // ---------- paint and cracks ----------
  const MN = 2000, mP = new Float32Array(MN * 24), mB = new Float32Array(MN * 24), mC = new Float32Array(MN * 32), mI = new Uint32Array(MN * 12), mK = new Int32Array(MN * 2), mGeo = new THREE.BufferGeometry(); let mi = 0;
  for (let k = 0; k < MN * 2; k++) mI.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2], k * 6);
  mGeo.setAttribute('position', new THREE.BufferAttribute(mP, 3)); mGeo.setAttribute('color', new THREE.BufferAttribute(mC, 4)); mGeo.setIndex(new THREE.BufferAttribute(mI, 1));
  const mMesh = new THREE.Mesh(mGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mMesh.frustumCulled = false; mMesh.userData.dyn = 1; scene.add(mMesh);
  const mPut = n => { for (let v = 0; v < 8; v++) { const q = n * 24 + v * 3, R = rows[mK[n * 2 + (v & 2 ? 1 : 0)]], x = mB[q], z = mB[q + 2], h = mB[q + 1] - R.y, { o, c } = moved(R, x, z, h); // vertices 0-1 and 4-5 at end a, 2-3 and 6-7 at end b
    mP[q] = x + R.nx * o; mP[q + 1] = R.y + Math.min(h, c); mP[q + 2] = z + R.nz * o; } };
  const mSend = () => { mGeo.attributes.position.needsUpdate = mGeo.attributes.color.needsUpdate = true; };
  function marksFollow(l) { const s = new Set(l); for (let n = 0; n < MN; n++) if (s.has(mK[n * 2]) || s.has(mK[n * 2 + 1])) mPut(n); mSend(); } // the wall has moved: what is painted on it follows, and goes with it
  // two bands of the ring: each is [end a: two points, end b: two points], its colour
  function laid(ra, rb, bands) { const n = mi; mi = (mi + 1) % MN; bands.forEach(([p, c], k) => { mB.set(p, n * 24 + k * 12); for (let v = 0; v < 4; v++) mC.set(c, n * 32 + k * 16 + v * 4); }); mB.fill(0, n * 24 + bands.length * 12, n * 24 + 24); mK[n * 2] = ra; mK[n * 2 + 1] = rb; mPut(n); }
  // how far outside the edge the face of the wall is at (x, z) and height y, or null: nothing to paint
  const face = (R, x, y, z) => { const o = lat(R, x, z), a = Math.min(0, o) - 0.1, p = d => [x + R.nx * (d - o), y, z + R.nz * (d - o)], t = K.scenery.solid.cast(p(a), p(1.2)); return t < 0 ? null : a + t * (1.2 - a) - 0.04 - moved(R, x, z, y - R.y).o; }; // (where it was built: moved() brings the paint along)
  function mark(c, sg, vn) { // contact of car c with the wall on side sg (+1: z > 0 of the track, to the left of the normal); vn = normal speed, higher band if strong
    const r = contact(c, sg), R = rows[r], o0 = lat(R, c.x, c.z); if (o0 < -1.6 || down[r]) return; const y0 = c.y + 0.3, h = 0.1 + Math.min(0.3, vn * 0.02), f = [y0, y0 + h].map(y => face(R, c.x, y, c.z)); if (f.includes(null) || Math.abs(f[1] - f[0]) > h * 0.4) return; /* a bank of earth takes no paint */ const o = Math.min(...f) - o0, x = c.x + R.nx * o, z = c.z + R.nz * o, L = MK.get(c), t = K.time;
    let a, b, ra, rb; if (L && rows[L.r].first === R.first && t - L.t < 0.3 && Math.hypot(x - L.x, z - L.z) < 3) { if (Math.hypot(x - L.x, z - L.z) < 0.5) return; a = [L.x, L.z]; b = [x, z]; ra = L.r; rb = r; }
    else { const w = 0.25 + Math.min(0.5, vn * 0.03); a = [x + R.nz * w, z - R.nx * w]; b = [x - R.nz * w, z + R.nx * w]; ra = rb = r; } // a single impact: a spot; a rubbing: a streak
    MK.set(c, { x, z, r, t }); const col = model(c).userData.col || BLACKP;
    laid(ra, rb, [[y0, y0 + h, [col.r, col.g, col.b, 0.85]], [y0 + h + 0.03, y0 + h + 0.05, [0.82, 0.82, 0.8, 0.9]]].map(([ya, yb, cc]) => [[a[0], ya, a[1], a[0], yb, a[1], b[0], ya, b[1], b[0], yb, b[1]], cc])); mSend();
  }
  const BLACKP = new THREE.Color(0.3, 0.3, 0.32), MK = new WeakMap(); // MK: the last paint point of each car (outside sim.js's object)
  // cracks that run from one point of row R, longer as the wall gives way
  function cracks(R, s) { const y0 = Math.min(1.6, R.hi * (0.35 + 0.3 * chance(R.r, 5 + s))), a0 = jit(1.2), dark = [0.1, 0.085, 0.07, 0.85], at = (a, y) => [R.x - R.nz * a, R.y + y, R.z + R.nx * a], [x, , z] = at(a0, 0), o = face(R, x, R.y + y0, z); if (o === null) return;
    const n = 4 + s * 5 | 0, w = 0.018, top = Math.min(R.hi - 0.04, 3); for (let k = 0; k < n; k++) { let a = a0, y = y0, t = (k + Math.random() * 0.8) / n * 2 * Math.PI; const l = (0.16 + 0.2 * Math.random()) * (1 + s) * clamp(R.hi, 0.7, 1.6); const seg = [];
      for (let j = 0; j < 4; j++) { const a2 = a + Math.cos(t) * l, y2 = clamp(y + Math.sin(t) * l, 0.03, top), dx = -Math.sin(t) * w, dy = Math.cos(t) * w, p2 = at(a2, y2), end = rowOf(...p2); if (end < 0 || around(end, 1).some(q => down[q]) || !(Math.abs((face(R, ...p2) ?? 9) - o) < 0.25)) break; /* past the end of the wall */ seg.push([[a - dx, y - dy], [a + dx, y + dy], [a2 - dx, y2 - dy], [a2 + dx, y2 + dy]].flatMap(([p, q]) => { const c = at(p, q); return [c[0] + R.nx * o, c[1], c[2] + R.nz * o]; })); a = a2; y = y2; t += jit(1.6); }
      laid(R.r, R.r, seg.slice(0, 2).map(p => [p, dark])); laid(R.r, R.r, seg.slice(2).map(p => [p, dark])); } mSend(); }

  const breaking = () => !!(K.race && (K.race.broken || K.race.light));
  function impact(m) { if (m.source !== 'wall' || m.force <= 3) return; const r = contact(m.car, m.side); mark(m.car, m.side, m.force); if (!rows[r].hi) return; wallTwists(r, m.force); if (breaking() && m.force > 5) wears(r, m); }
  function frame(dt, cars) { for (const c of cars) if (c.rub && !c.out && Math.hypot(c.vx, c.vz) >= 3) mark(c, Math.sign(c.d) || 1, 0); // along a wall: a paint trail (head-on hits go through impact)
    let n = 0; for (const b of live) { if (flight(b, dt)) rests(b); else { live[n++] = b; put(b); } } live.length = n;
    staleT -= dt; if (stale && staleT <= 0) { stale = false; staleT = 0.3; K.shadowsStale(); } } // redrawing the fixed shadows is dear
  function reset() { const l = [...touched]; for (const a of [worn, dz, lean, down]) a.fill(0); cap.fill(1e9); written(l); touched.clear(); for (const t of TRIS) K.scenery.solid.open(t.id, false);
    live.length = nb = im.count = 0; im.visible = false; mB.fill(0); mP.fill(0); mi = 0; mSend(); }
  // for the tools and the tests: how many samples of the edges have a wall, by material, and which never fall
  const survey = () => { const o = { none: 0, shared }; for (const R of rows) { const k = R.hi ? (R.holds ? 'holds (' + R.holds + ') ' : '') + R.mat : 'none'; o[k] = (o[k] || 0) + 1; } return o; };
  // rows, meshes, contact, worn, down, cap: read by the tests and the tools only
  return { impact, frame, reset, broken, found, done, claim, survey, rows, meshes, contact, mark, worn, down, cap, dz, twists: wallTwists, get marks() { return mi; }, get moving() { return live.length; } };
};
