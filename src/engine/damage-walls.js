// Walls and guardrails: they bend, crack, lose pieces, then collapse (docs/ARCHITECTURE.md, "Destruction"). Purely visual, sim.js never moves its wall: the car is held even where nothing stands any more, along the stump and the rubble. See destruction.js for the context K.
// 1. Rows: each edge of the road is cut at its samples, the circle of a plaza (M.place) is one more edge. Every fixed triangle that lies along an edge and rises above the road belongs to the wall, whoever drew it (tri).
// 2. The wall stays in its meshes, so it costs no draw call: a row moves its own vertices, outward (dz, lean) and down (cap: what is higher comes down to it), and their copy in the mesh of the fixed shadows.
// 3. Strength by material, height and row. A blow wears its row and the next ones; at 1 the row falls and damage-scenery.js opens the way to what stood behind it (opened). It only breaks in CASSE and in the races that carry light damage: everywhere else, dents and paint.
// 4. Paint and cracks: one ring of MN segments, laid where a ray finds the wall, that follow its row. Blocks: one pool of boxes, the rubble along the edge and what flies off; what a block hits hard enough breaks too.
window.DESTRUCTION.walls = K => {
  const { THREE, scene, T, S, N, M, model, emit, jit } = K, { MATERIALS, FALL, fall } = DESTRUCTION, V3 = THREE.Vector3;
  const IN = -0.6, OUT = 1.7, LOW = 0.35; // m: how far inside and outside the edge a wall lies; lower than LOW it is a kerb
  const highest = mat => mat === 'metal' ? 7 : 3.5; // m: higher it is a tunnel or a house, that carries something: it cracks but holds (metal: a fence)
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), chance = (r, k) => { const x = Math.sin(r * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; // the same draw at every race

  // ---------- rows ----------
  const place = M.place, round = place ? Math.round(2 * Math.PI * place.r / 2) : 0, rows = [], heightOf = s => s.y + (T.vert ? wallFace(s, s.w) : 0);
  const row = (i, x, y, z, nx, nz, first, count) => rows.push({ r: rows.length, i, x, y, z, nx, nz, first, count, hi: 0, out: 0, deep: false, area: {}, mat: null, skin: null, holds: false, verts: [], tris: [] }); // n: outward; hi: height of the wall, 0 = none; out: how far outward it goes; deep: its foot is buried, it moves whole
  for (const sg of [-1, 1]) for (let i = 0; i < N; i++) { const s = S[i], nx = -s.tz * sg, nz = s.tx * sg; row(i, s.x + nx * s.w, heightOf(s), s.z + nz * s.w, nx, nz, sg < 0 ? 0 : N, N); }
  for (let j = 0; j < round; j++) { const a = j / round * 2 * Math.PI, nx = Math.cos(a), nz = Math.sin(a), x = place.c[0] + nx * place.r, z = place.c[1] + nz * place.r; let i = 0; S.forEach((s, k) => { if ((s.x - x) ** 2 + (s.z - z) ** 2 < (S[i].x - x) ** 2 + (S[i].z - z) ** 2) i = k; }); row(i, x, S[i].y, z, nx, nz, 2 * N, round); }
  const next = (r, k) => { const { first, count } = rows[r]; return first + (r - first + k + count) % count; }, lat = (R, x, z) => (x - R.x) * R.nx + (z - R.z) * R.nz, along = (R, x, z) => (z - R.z) * R.nx - (x - R.x) * R.nz;
  const CELL = 2, cells = new Map(), cell = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
  for (const R of rows) { const seen = new Set(); for (let a = -2; a <= 2; a++) for (let o = IN; o < OUT + 0.6; o += 0.6) seen.add(cell(R.x + R.nx * o - R.nz * a, R.z + R.nz * o + R.nx * a)); for (const k of seen) (cells.get(k) || cells.set(k, []).get(k)).push(R.r); }
  // the row of a point of the wall, or -1
  const rowOf = (x, y, z) => { let best = -1, d = 1.9; for (const r of cells.get(cell(x, z)) || []) { const R = rows[r], o = lat(R, x, z), a = Math.abs(along(R, x, z)); if (o > IN && o < OUT && a < d && y > R.y - 14 && y < R.y + 16) { d = a; best = r; } } return best; };
  // the rows [first, how many] of a triangle of the wall, or null: it lies along the edge from end to end, and rises above the road
  const tri = (a, b, c) => { const l = [a, b, c].map(p => rowOf(p.x, p.y, p.z)); if (l.includes(-1) || Math.max(a.y, b.y, c.y) < rows[l[0]].y + LOW) return null; const { first, count } = rows[l[0]]; if (l.some(r => rows[r].first !== first)) return null;
    const d = l.map(r => (r - l[0] + count * 1.5 | 0) % count - (count / 2 | 0)), lo = Math.min(...d), n = Math.max(...d) - lo; if (n > 4) return null;
    if (T.obst && T.obst[rows[l[0]].i].some(o => { const x = a.x - o.x, z = a.z - o.z; return Math.abs(x * o.c - z * o.s) < o.hx + 0.5 && Math.abs(x * o.s + z * o.c) < o.hz + 0.5; })) return null; // solid for the cars (M.obst): it stays
    return [next(l[0], lo), n + 1]; };
  const TRIS = []; // the triangles of `solids` that belong to a wall: { id, r, n, at }, at: the row of each corner
  // damage-scenery.js gives each fixed triangle, with its number in `solids`; true: it is part of a wall
  function found(a, b, c, id, mat, skin) { const l = tri(a, b, c); if (!l) return false; const t = { id, r: l[0], n: l[1], at: [a, b, c].map(p => rowOf(p.x, p.y, p.z)), v0: null }, nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), ys = [a.y, b.y, c.y], top = Math.max(...ys), R0 = rows[l[0]], area = Math.hypot(nx, nz) * clamp((top - R0.y) / (top - Math.min(...ys) + 1e-6), 0, 1) * (lat(R0, a.x, a.z) < 0.3 ? 1 : 0.5); TRIS.push(t); // area: what shows of it from the road
    for (let k = 0; k < t.n; k++) { const R = rows[next(t.r, k)]; R.tris.push(t); R.hi = Math.max(R.hi, top - R0.y); for (const p of [a, b, c]) if (p.y > R0.y + LOW) R.out = Math.max(R.out, lat(R0, p.x, p.z)); R.area[mat] = (R.area[mat] || 0) + area; if (!R.mat || R.area[mat] >= R.area[R.mat]) { R.mat = mat; R.skin = skin; } } return true; }
  // once all are known: what is too high, or holds back earth as high as itself, never falls
  function done(groundAt) { for (const R of rows) if (R.hi) { const back = [2.6, 4].map(o => groundAt(R.x + R.nx * o, R.z + R.nz * o) - R.y); R.holds = R.hi > highest(R.mat) ? 'high' : back.every(g => g > Math.max(0.6, R.hi - 0.35)) && 'earth'; } }
  // the vertices of a mesh that a wall moves: those that only its own triangles use. src: the geometry of the part, base: where it starts in the mesh, loose: its pieces that break by themselves (damage-scenery.js)
  const meshes = []; let shared = 0;
  function claim(mesh, base, src, loose = []) { const A = mesh.geometry.attributes.position, I = src.index, n = I ? I.count : src.attributes.position.count, use = new Map(), p = [new V3(), new V3(), new V3()], C = { mesh, lo: 1e9, hi: -1 }, c = meshes.push(C) - 1;
    for (let j = 0; j + 2 < n; j += 3) { const v = [0, 1, 2].map(k => base + (I ? I.getX(j + k) : j + k)); if (loose.some(q => v[0] >= base + q.v0 && v[0] < base + q.v0 + q.n)) continue; v.forEach((q, k) => p[k].fromBufferAttribute(A, q)); const m = tri(...p) ? 1 : 2; for (const q of v) use.set(q, use.get(q) | m); }
    for (const [q, m] of use) { if (!(m & 1)) continue; const x = A.getX(q), y = A.getY(q), z = A.getZ(q), r = rowOf(x, y, z); if (m === 3) { if (y > rows[r].y + LOW) shared++; continue; } rows[r].verts.push(c, q, x, y, z); if (y < rows[r].y - 0.2) rows[r].deep = true; } }

  // ---------- state of the rows ----------
  const worn = new Float32Array(rows.length), dz = new Float32Array(rows.length), lean = new Float32Array(rows.length), cap = new Float32Array(rows.length).fill(1e9), down = new Uint8Array(rows.length), touched = new Set(); let stale = false, staleT = 0;
  // how a point (x, z) of row R at height h is moved: outward by o, down to c at most; between two rows the wall is straight
  const M1 = { o: 0, c: 0 }; function moved(R, x, z, h) { const a = along(R, x, z) * (R.first === N ? -1 : 1), Q = rows[next(R.r, a < 0 ? -1 : 1)], f = clamp(Math.abs(a) / Math.hypot(Q.x - R.x, Q.z - R.z), 0, 1), push = Q => { const u = clamp(h / (Q.hi || 1), 0, 1); return dz[Q.r] * (Q.deep ? 1 : u) + lean[Q.r] * u; }, least = Q => Math.min(cap[Q.r], Q.hi || 1e3);
    if (!Q.hi || !(f > 0.02)) { M1.o = push(R); M1.c = cap[R.r]; } else { M1.o = push(R) * (1 - f) + push(Q) * f; M1.c = cap[R.r] > 1e8 && cap[Q.r] > 1e8 ? 1e9 : least(R) * (1 - f) + least(Q) * f; } return M1; }
  function written(some) { const sent = new Set(), l = [...new Set(some.flatMap(r => around(r, 1)))];
    for (const r of l) { const R = rows[r], V = R.verts; touched.add(r);
      for (let k = 0; k < V.length; k += 5) { const C = meshes[V[k]], q = V[k + 1], h = V[k + 3] - R.y, { o, c } = moved(R, V[k + 2], V[k + 4], h), x = V[k + 2] + R.nx * o, y = c > 1e8 ? V[k + 3] : R.y + Math.min(h, c), z = V[k + 4] + R.nz * o, g = C.mesh.geometry, sh = g.userData.shadowAt;
        g.attributes.position.setXYZ(q, x, y, z); if (sh) { sh[0].attributes.position.setXYZ(sh[1] + q, x, y, z); stale = true; } C.lo = Math.min(C.lo, q); C.hi = Math.max(C.hi, q); sent.add(C); } }
    for (const C of sent) { const g = C.mesh.geometry, sh = g.userData.shadowAt, n = (C.hi - C.lo + 1) * 3; for (const [a, b] of sh ? [[g.attributes.position, 0], [sh[0].attributes.position, sh[1]]] : [[g.attributes.position, 0]]) { a.addUpdateRange((b + C.lo) * 3, n); a.needsUpdate = true; } C.lo = 1e9; C.hi = -1; }
    for (const t of new Set(l.flatMap(r => rows[r].tris))) K.scenery.solid.move(t.id, t.v0 || (t.v0 = K.scenery.solid.corners(t.id)), (x, y, z, k) => { const R = rows[t.at[k]], h = y - R.y, { o, c } = moved(R, x, z, h); return [x + R.nx * o, R.y + Math.min(h, c), z + R.nz * o]; }); // for what hits it
    marksFollow(l); }
  const around = (r, n) => { const l = []; for (let k = -n; k <= n; k++) l.push(next(r, k)); return l; };
  // the row that a car at (x, z) touches: that of its edge, or of the circle of the plaza
  function contact(c, sg) { if (round) { const x = c.x - place.c[0], z = c.z - place.c[1], l = Math.hypot(x, z), r = 2 * N + Math.round(Math.atan2(z, x) / 2 / Math.PI * round + round) % round; if (Math.abs(l - place.r) < 2 && l - place.r < Math.abs(c.d) - S[c.idx].w) return r; } // (the nearer of the two, as in sim.js)
    return (sg < 0 ? 0 : N) + c.idx; }
  function wallTwists(r, vn) { if (vn <= 6) return; const d = Math.min(0.3, 0.03 * (vn - 6)), n = Math.max(1, Math.round((1.5 + 0.12 * vn) / (T.len / N)));
    around(r, n).forEach((q, j) => { const u = 1 - Math.abs(j - n) / (n + 1); dz[q] = Math.min(0.45, dz[q] + d * u * u * (3 - 2 * u)); }); written(around(r, n)); }

  // ---------- breaking ----------
  const strength = R => 0.8 * MATERIALS[R.mat].strength * clamp(Math.sqrt(R.hi), 0.8, 1.25) * (0.85 + 0.3 * chance(R.r, 1)), SPREAD = [1, 0.6, 0.25, 0.08], DIM = 0.3; // SPREAD: share of the wear on the rows beside the blow; DIM: the particles add light
  const middle = R => ({ x: R.x + R.nx * 0.2, y: R.y + R.hi * 0.6, z: R.z + R.nz * 0.2 });
  function crumbs(R, n, force) { const p = middle(R); K.fragments.burst(R.mat, { ...p, ox: R.nx, oz: R.nz, vx: 0, vz: 0, idx: R.i, y0: R.y, n, color: tintOf(R.skin) }); for (let k = 0; k < 2; k++) emit(p.x + jit(2), p.y, p.z + jit(2), R.nx * 2 + jit(3), 0.5 + Math.random() * 2, R.nz * 2 + jit(3), 0.9, ...MATERIALS[R.mat].dust.map(c => c * DIM), 5 + force * 0.1); }
  function wears(r, m) { const f = m.force / strength(rows[r]), l = [], chipped = []; let fell = [];
    for (let k = -3; k <= 3; k++) { const q = next(r, k), R = rows[q], was = worn[q]; if (!R.hi || down[q]) continue; const now = worn[q] = Math.min(R.holds ? 0.9 : 2, was + f * f * SPREAD[Math.abs(k)]); l.push(q);
      if (now >= 1) { fell.push(q); continue; } const brittle = R.mat !== 'metal';
      if (brittle) for (const s of [0.2, 0.45, 0.7]) if (was < s && now >= s) cracks(R, s); if (!brittle && !R.holds) lean[q] = 0.5 * Math.min(1, now); // metal bends
      if (now > 0.5 && !R.holds) { cap[q] = R.hi * (1 - (now - 0.4) * (0.25 + 0.7 * chance(q, 2)) * (brittle ? 1 : 0.4)); if (was <= 0.5) { chipped.push(R); crumbs(R, 5, m.force); blocks(R, 1, m); } } }
    if (fell.includes(r)) fell = [...new Set([...fell, ...around(r, 1).filter(q => rows[q].hi && !rows[q].holds && !down[q])])]; // an opening is never narrower than two samples
    for (const q of fell) { const R = rows[q]; worn[q] = 1; down[q] = 1; cap[q] = 0.12 + 0.12 * chance(q, 3); lean[q] = 0.15; dz[q] = Math.min(dz[q], 0.15); crumbs(R, 6, m.force); blocks(R, 5, m); }
    if (fell.length) { const gone = new Set(fell.flatMap(q => around(q, 1))), close = new Set(fell.flatMap(q => around(q, 4))); for (let n = 0; n < MN; n++) if (close.has(mK[n * 2]) || close.has(mK[n * 2 + 1])) { const o = n * 24; if ([0, 6, 12, 18].some(v => gone.has(rowOf(mB[o + v], mB[o + v + 1], mB[o + v + 2])))) mB.fill(0, o, o + 24); } } // no paint nor crack on what is broken off (a crack runs over several rows)
    for (const q of fell) if (rows[q].mat !== 'metal') for (const s of [-1, 1]) if (!down[next(q, s)] && rows[next(q, s)].hi) blocks(rows[q], 3, m, s); // the broken end of what still stands
    if (l.length) written(l.concat(fell));
    if (chipped.length) K.scenery.topples(chipped); if (!fell.length) return; for (const q of fell) for (const t of rows[q].tris) if (Array.from({ length: t.n }, (_, k) => next(t.r, k)).every(k => down[k])) K.scenery.solid.open(t.id, true);
    K.scenery.opened(fell.map(q => rows[q])); if (K.scenery.heard(m.x, m.z)) K.sound(rows[r].mat); }

  // ---------- blocks: what falls off a wall, one mesh, tinted like it ----------
  const BLOCKS = 320, pool = [], live = [], m4 = new THREE.Matrix4(), hue = new THREE.Color(), eu = new THREE.Euler(); let nb = 0;
  const lump = new THREE.BoxGeometry(1, 1, 1); { const a = lump.attributes.position; for (let j = 0; j < a.count; j++) { const h = k => chance(a.getX(j) * 3 + a.getY(j) * 5 + a.getZ(j) * 9, k) * 0.22; a.setXYZ(j, a.getX(j) * (1 - h(1)), a.getY(j) * (1 - h(2)), a.getZ(j) * (1 - h(3))); } lump.computeVertexNormals(); } // a box with uneven corners
  const speckle = K.tex(16, 16, g => { let a = 7; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { a = (a * 16807) % 2147483647; const c = 175 + a % 80; g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(x, y, 1, 1); } });
  const im = new THREE.InstancedMesh(lump, new THREE.MeshLambertMaterial({ map: speckle }), BLOCKS); im.setColorAt(0, hue); im.count = 0; im.visible = false; im.frustumCulled = false; im.userData.dyn = 1; im.receiveShadow = true; scene.add(im);
  const put = b => { im.setMatrixAt(b.k, m4.compose(b.p, b.q, b.size)); im.instanceMatrix.needsUpdate = true; };
  // the mean tint of a wall: that of its material, times its texture
  const TINTS = new Map(); function tintOf({ mt, col }) { let c = TINTS.get(mt); if (!c) { c = [mt.color ? mt.color.r : 1, mt.color ? mt.color.g : 1, mt.color ? mt.color.b : 1]; const img = mt.map && mt.map.image;
      if (img && img.width && typeof document !== 'undefined') { const q = document.createElement('canvas'); q.width = q.height = 1; const g = q.getContext('2d'); g.drawImage(img, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; hue.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); c = [c[0] * hue.r, c[1] * hue.g, c[2] * hue.b]; } TINTS.set(mt, c); }
    hue.setRGB(...c); if (col) hue.multiply(col); return hue.getHex(); }
  // side: heaped against the wall that still stands on that side
  function blocks(R, n, m, side) { const metal = R.mat === 'metal', color = tintOf(R.skin);
    for (let j = 0; j < n; j++) { const flies = side ? 0 : j >= 3 || n === 1, k = nb++ % BLOCKS, s = 0.7 + Math.random() * 0.6, b = pool[k] || (pool[k] = { k, p: new V3(), v: new V3(), w: new V3(), q: new THREE.Quaternion(), size: new V3(), kind: FALL.object }); const i = live.indexOf(b); if (i >= 0) live.splice(i, 1);
      if (metal) b.size.set(flies ? 0.9 * s : 1.5 * s, 0.05, 0.3); else b.size.set(0.5 * s, 0.34 * s, 0.42 * s).multiplyScalar(clamp(R.hi, 0.7, 1.4) * (flies ? 0.7 : 1));
      const a = side ? side * (R.first === N ? -1 : 1) * (0.7 + 0.35 * j) : jit(T.len / N), o = flies ? 0.5 : side ? 0.15 + Math.random() * 0.2 : 0.25 + Math.random() * 0.5, push = flies ? 1.5 + m.force * (0.1 + Math.random() * 0.2) : 0.4;
      b.R = R; b.stays = !flies; b.heap = side ? R.hi * (0.1 + 0.17 * j) : 0; b.h = b.size.y / 2; b.r = metal ? 0.15 : b.size.x / 2; b.idx = R.i; b.y0 = b.last = R.y; b.t = 0; b.asleep = false;
      b.p.set(R.x + R.nx * o - R.nz * a, R.y + R.hi * (0.4 + 0.5 * Math.random()), R.z + R.nz * o + R.nx * a); b.v.set(R.nx * push + m.car.vx * (flies ? 0.25 : 0.05), flies ? 1.5 + Math.random() * 2.5 : 0.5, R.nz * push + m.car.vz * (flies ? 0.25 : 0.05)); b.w.set(jit(8), jit(8), jit(8)); b.q.setFromEuler(metal ? eu.set(0, Math.atan2(-R.nx, -R.nz) + jit(0.5), 0) : eu.set(jit(6), jit(6), jit(6)));
      im.setColorAt(k, hue.set(color).multiplyScalar(0.95 + Math.random() * 0.4)); im.instanceColor.needsUpdate = true; im.count = Math.max(im.count, k + 1); im.visible = true; live.push(b); put(b); }
    while (live.length > (K.views.length > 1 ? 12 : 24)) { const b = live.shift(); for (let k = 0; k < 120 && !flight(b, 1 / 20); k++); rests(b); } }
  const landing = b => b.stays ? Math.max(b.R.y + b.heap, K.scenery.land(b)) : K.scenery.land(b), was = new V3();
  // one step of a block: it stays outside the edge (the cars drive inside), stops at what holds, breaks what does not
  function flight(b, dt) { was.copy(b.p); b.t += dt; const asleep = fall(b, dt, landing), { R } = b, least = Math.max(b.size.x, b.size.z) / 2, o = lat(R, b.p.x, b.p.z), most = b.stays ? 0.9 : 1e9, back = o < least ? least - o : o > most ? most - o : 0;
    if (back) { b.p.x += R.nx * back; b.p.z += R.nz * back; const v = b.v.x * R.nx + b.v.z * R.nz; if (v * back < 0) { b.v.x -= v * R.nx; b.v.z -= v * R.nz; } }
    if (!b.stays && K.scenery.struck(was, b)) { b.p.copy(was); b.v.x *= -0.2; b.v.z *= -0.2; }
    return asleep || b.t > 6; }
  const rests = b => { b.asleep = true; if (b.R.mat === 'metal') b.q.setFromEuler(eu.set(0, Math.atan2(-b.R.nx, -b.R.nz) + jit(1.2), 0)); b.p.y = Math.max(b.p.y - 0.5, landing(b)) + b.h * 0.8; put(b); };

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
      for (let j = 0; j < 4; j++) { const a2 = a + Math.cos(t) * l, y2 = clamp(y + Math.sin(t) * l, 0.03, top), dx = -Math.sin(t) * w, dy = Math.cos(t) * w, end = rowOf(...at(a2, y2)); if (end < 0 || around(end, 1).some(q => down[q])) break; seg.push([[a - dx, y - dy], [a + dx, y + dy], [a2 - dx, y2 - dy], [a2 + dx, y2 + dy]].flatMap(([p, q]) => { const c = at(p, q); return [c[0] + R.nx * o, c[1], c[2] + R.nz * o]; })); a = a2; y = y2; t += jit(1.6); }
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
  return { impact, frame, reset, found, done, claim, survey, rows, meshes, contact, mark, worn, down, cap, dz, twists: wallTwists, get marks() { return mi; }, get moving() { return live.length; } };
};
