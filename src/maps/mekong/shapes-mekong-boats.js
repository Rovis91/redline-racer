// Shapes of "mekong" (Mekong Rush): boats and what they carry. Metres, origin at the foot (boats: at the waterline). Boats: bow toward +X, Y up.
// Every shape is a model, { zone: geometry }: the hue is in the vertex colours, so a few shared materials dress the whole fleet (MEKONG.boats below) and a colour variant costs no draw call.
// Real boats behind them: Cai Rang (ghe: plank barges, red bow with round eyes, fruit poles), Damnoen Saduak and Amphawa (car engine on a pivot, high stem tied with ribbons).
(() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), pair = f => [-1, 1].forEach(f), TILE = { boatWood: 4, boatTin: 4, boatWicker: 2, boatSack: 4, boatPile: 4, boatFruit: 3.2, boatPaint: 2 };
  const seeded = s => { s = s * 7919 + 13 >>> 0; return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296; };
  const mix = (a, b, t) => [16, 8, 0].reduce((n, k) => n | Math.round((a >> k & 255) * (1 - t) + (b >> k & 255) * t) << k, 0);
  // a boat being built: pieces are added as triangles in their zone, done() gives the geometries. top = height where the light is full: the shade grows toward the water, and what is wet, under y = 0.1, takes the shade wet
  const kit = (top, wet = 0.55) => { const Z = {}, e1 = V(), e2 = V(), n = V();
    const k = {
      tri(zn, a, b, c, col, out) { e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2); if (n.lengthSq() < 1e-10) return; if (out && n.dot(out) < 0) { [b, c] = [c, b]; n.negate(); } n.normalize(); // out: any vector on the visible side
        const z = Z[zn] = Z[zn] || { p: [], n: [], u: [], c: [] }, [ax, ay, az] = [n.x, n.y, n.z].map(Math.abs), t = TILE[zn];
        for (const q of [a, b, c]) { const s = q.y < 0.1 ? wet : 0.78 + 0.22 * Math.min(1, q.y / top); z.p.push(q.x, q.y, q.z); z.n.push(n.x, n.y, n.z); z.u.push((ax > ay && ax > az ? q.z : q.x) / t, (ay >= ax && ay >= az ? q.z : q.y) / t); z.c.push(...[16, 8, 0].map(h => (col >> h & 255) / 255 * s)); } },
      quad(zn, a, b, c, d, col, out) { k.tri(zn, a, b, c, col, out); k.tri(zn, a, c, d, col, out); },
      // a three geometry (its winding is right), turned then moved; col: a colour or a function of the triangle index
      add(zn, g, col, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) { if (g.index) g = g.toNonIndexed(); g.rotateZ(rz); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) k.tri(zn, ...[0, 1, 2].map(j => V().fromBufferAttribute(p, i + j)), typeof col === 'function' ? col(i / 3) : col); },
      box(zn, w, h, d, x, y, z, col, r) { k.add(zn, new THREE.BoxGeometry(w, h, d), col, [x, y, z], r); },
      // tapered bar from a to b, m sides, radii r and q: limbs, poles, shafts, pipes
      bar(zn, a, b, r, col, q = r, m = 4, caps = false) { const A = V(...a), d = V(...b).sub(A), g = new THREE.CylinderGeometry(q, r, d.length(), m, 1, !caps); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); k.add(zn, g, col, a); },
      // upper part of a ball, 5 sides: a fruit in a heap, a head, a buoy; round: a whole fruit, seen alone
      lump(zn, x, y, z, rx, ry, rz, col, turn = 0, round = 0) { const L = round ? [[0.7, 0], [1, 0.4], [0.66, 0.85]] : [[1, 0], [0.62, 0.78]], at = ([r, h], i) => V(x + Math.cos(i * 1.2566 + turn) * r * rx, y + h * ry, z + Math.sin(i * 1.2566 + turn) * r * rz), o = V(), t = V(x, y + ry, z);
        for (let i = 0; i < 5; i++) for (let j = 0; j < L.length; j++) { const a = at(L[j], i), b = at(L[j], i + 1); o.set((a.x + b.x) / 2 - x, ry * 0.3, (a.z + b.z) / 2 - z); if (L[j + 1]) k.quad(zn, a, b, at(L[j + 1], i + 1), at(L[j + 1], i), col, o); else k.tri(zn, a, b, t, col, V(0, 1, 0)); } },
      cone(zn, x, y, z, r, h, m, col, rot) { k.add(zn, new THREE.ConeGeometry(r, h, m).toNonIndexed(), col, [x, y, z], rot); },
      done() { return Object.fromEntries(Object.entries(Z).map(([zn, z]) => { const g = new THREE.BufferGeometry(); for (const [name, l, s] of [['position', z.p, 3], ['normal', z.n, 3], ['uv', z.u, 2], ['color', z.c, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(l, s)); return [zn, g]; })); },
    }; return k; };

  // planked hull along its stations, stern first: [x, half-width at the rail, height of the rail, half-width at the chine, height of the chine, how far the chine stands behind the rail]
  // band: colour of the upper strake (or a function of the station index), low: of the planks below, cut: height share of the strake, rail: its top, t its thickness; inner: inside; floor: depth of the floor under the rail (or a function of x), always above the water; bottom: seen from below
  const hull = (k, st, { band, low, cut = 0.35, rail, inner, deck = inner, t = 0.08, floor, bottom, zn = 'boatWood' }) => {
    const c = (q, i) => typeof q === 'function' ? q(i) : q, rows = st.map(([x, w, y, cw, cy, rake = 0]) => { const f = Math.max(cy + 0.03, 0.1, y - (typeof floor === 'function' ? floor(x) : floor)), s = (y - f) / (y - cy), wi = Math.max(0, w - t); return { x, y, w, wi, f, c: [x - rake, cy, cw], m: [x - rake * cut, y + (cy - y) * cut, w + (cw - w) * cut], fw: Math.max(0, wi + (cw - w) * s), fx: x - rake * s }; });
    for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1];
      pair(s => { const o = V(0, 0, s), p = q => V(q[0], q[1], q[2] * s), top = r => V(r.x, r.y, r.w * s), into = r => V(r.x, r.y, r.wi * s), foot = r => V(r.fx, r.f, r.fw * s);
        k.quad(zn, top(a), top(b), p(b.m), p(a.m), c(band, i), o); k.quad(zn, p(a.m), p(b.m), p(b.c), p(a.c), c(low, i), o); k.quad(zn, top(a), top(b), into(b), into(a), c(rail, i), V(0, 1, 0)); k.quad(zn, into(a), into(b), foot(b), foot(a), c(inner, i), V(0, 0, -s)); });
      k.quad(zn, V(a.fx, a.f, -a.fw), V(b.fx, b.f, -b.fw), V(b.fx, b.f, b.fw), V(a.fx, a.f, a.fw), c(deck, i), V(0, 1, 0)); if (bottom) k.quad(zn, V(a.c[0], a.c[1], -a.c[2]), V(b.c[0], b.c[1], -b.c[2]), V(b.c[0], b.c[1], b.c[2]), V(a.c[0], a.c[1], a.c[2]), c(low, i), V(0, -1, 0)); }
    for (const [r, s] of [[rows[0], -1], [rows[rows.length - 1], 1]]) { const i = s < 0 ? 0 : rows.length - 2, o = V(s, 0, 0), l = [[r.x, r.y, r.w], r.m, r.c], q = (e, g) => V(l[e][0], l[e][1], l[e][2] * g); // transom and flat bow
      k.quad(zn, q(0, -1), q(0, 1), q(1, 1), q(1, -1), c(band, i), o); k.quad(zn, q(1, -1), q(1, 1), q(2, 1), q(2, -1), c(low, i), o); k.quad(zn, V(r.x, r.y, -r.wi), V(r.x, r.y, r.wi), V(r.fx - s * 0.02, r.f, r.fw), V(r.fx - s * 0.02, r.f, -r.fw), c(inner, i), V(-s, 0, 0)); }
  };
  const seg = (st, x) => { let i = 0; while (i + 2 < st.length && x > st[i + 1][0]) i++; const a = st[i], b = st[i + 1], u = (x - a[0]) / (b[0] - a[0]); return a.map((v, j) => v + ((b[j] || 0) - v) * u); }; // the station at x
  // the painted eyes, one on each side of the bow, L long: in the south of Vietnam a big round one, white ball and black iris, on red
  const eyes = (k, st, x, f, L) => pair(s => { const p = (dx, g) => { const q = seg(st, x + dx); return V(q[0] - (q[5] || 0) * g, q[2] + (q[4] - q[2]) * g, (q[1] + (q[3] - q[1]) * g) * s); }, o = p(0, f), t = p(0.05, f).sub(p(-0.05, f)).normalize(), u = p(0, f - 0.05).sub(p(0, f + 0.05)).normalize(), n = V().crossVectors(t, u).normalize(); if (n.z * s < 0) n.negate();
    const disc = (r, h, off, dx, col, m) => { const c = o.clone().addScaledVector(n, off).addScaledVector(t, dx), e = i => c.clone().addScaledVector(t, Math.cos(i / m * 6.2832) * r).addScaledVector(u, Math.sin(i / m * 6.2832) * h); for (let i = 0; i < m; i++) k.tri('boatPaint', c, e(i), e(i + 1), col, n); };
    disc(L * 0.6, L * 0.38, L * 0.05, 0, 0x16120f, 8); disc(L * 0.5, L * 0.29, L * 0.08, 0, 0xf6f1e2, 8); disc(L * 0.2, L * 0.2, L * 0.11, L * 0.08, 0x100d0c, 6); });

  // a person, feet at (x, y, z), turned by a around Y (0: facing +X). pose: 'crouch', 'sit', 'stand'; hands: where each hand goes, in the person's own frame [forward, up, to the right]
  const SKIN = 0xa8704a, HAT = 0xe8d49a;
  const person = (k, x, y, z, a, pose, shirt, legs, hands, hat = 1, vest) => {
    const C = Math.cos(a), S = Math.sin(a), g = ([f, h, r]) => [x + f * C + r * S, y + h, z - f * S + r * C], [hip, neck, knee] = { crouch: [[-0.12, 0.34, 0], [0.12, 0.86, 0], [0.3, 0.52]], sit: [[-0.1, 0.24, 0], [0, 0.78, 0], [0.34, 0.34]], stand: [[0, 0.86, 0], [0.1, 1.42, 0], [0.06, 0.45]] }[pose], B = (p, q, r, col, e, m) => k.bar('boatPaint', g(p), g(q), r, col, e, m);
    pair(s => { const h = [hip[0], hip[1], s * 0.12], n = [knee[0], knee[1], s * 0.2], f = [pose === 'stand' ? s * 0.12 : 0.18, 0.03, s * 0.18], sh = [neck[0] - 0.02, neck[1] - 0.08, s * 0.2], w = hands[s < 0 ? 0 : 1], el = [(sh[0] + w[0]) / 2 - 0.04, (sh[1] + w[1]) / 2 - 0.08, (sh[2] + w[2]) / 2 + s * 0.08];
      B(h, n, 0.1, legs, 0.08); B(n, f, 0.075, pose === 'stand' ? legs : SKIN, 0.05); B(sh, el, 0.075, shirt, 0.06); B(el, w, 0.05, SKIN, 0.045); });
    B(hip, neck, 0.17, shirt, 0.22, 6); if (vest) B([hip[0] + 0.02, hip[1] + 0.12, 0], [neck[0], neck[1] - 0.05, 0], 0.23, vest, 0.26, 6);
    const hd = g([neck[0] + 0.06, neck[1] + 0.13, 0]); k.lump('boatPaint', hd[0], hd[1] - 0.12, hd[2], 0.12, 0.3, 0.12, SKIN); if (hat) { const t = g([neck[0] + 0.05, neck[1] + 0.27, 0]); k.cone('boatPaint', ...t, 0.32, 0.25, 8, i => i & 1 ? HAT : 0xd8bf80, [0, a, -0.12]); k.add('boatPaint', new THREE.CircleGeometry(0.31, 8).rotateX(Math.PI / 2), 0x6a5030, [t[0], t[1] - 0.12, t[2]], [0, a, -0.12]); } // the hat has an underside
    else k.lump('boatPaint', hd[0], hd[1] + 0.02, hd[2], 0.135, 0.17, 0.135, 0x1c1614);
  };

  const rower = (k, pose, v, x, y, z) => { const c = [0xc83c74, 0x3a6ab0, 0x7a4a98, 0xd8a83a, 0x3a8a6a][v % 5], oar = (a, b, blade) => { const p = [a, b, b.map((q, i) => q + (q - a[i]) * blade)].map(q => [q[0] + x, q[1] + y, q[2] + z]); k.bar('boatPaint', p[0], p[1], 0.03, 0xb08850, 0.03); k.bar('boatPaint', p[1], p[2], 0.04, 0x8a6438, 0.1); };
    if (pose === 'stand') { person(k, x, y, z, 0, 'stand', c, 0x2a2a34, [[0.46, 1.18, -0.2], [0.46, 1.18, 0.2]]); pair(s => oar([0.4, 1.3, s * -0.35], [0.8, 0.1, s * 1.05], 0.35)); } // the oars cross in front of the chest
    else { person(k, x, y, z, 0, 'sit', c, 0x2a2a34, [[0.36, 0.78, -0.05], [0.42, 0.42, 0.42]]); oar([0.3, 0.98, -0.05], [0.46, 0.05, 0.75], 0.45); } };

  // ---------- goods ----------
  const GOODS = { pineapple: [0xd8922c, 0xb8741c, 0xe6aa3c], pumpkin: [0xd8762a, 0xc05e1c, 0xe89444], melon: [0x3c6a34, 0x2c5428, 0x5c8a44], banana: [0xe2bc3a, 0xb8b83c, 0xf0d050], cabbage: [0xb4cc84, 0x9ab86c, 0xd0e0a4], onion: [0xa8445c, 0x8c3048, 0xc06078] };
  const one = (k, kind, x, y, z, s, r, round = 0) => { const c = GOODS[kind], col = c[r() * 3 | 0], a = r() * 6.28; // one fruit, s times its real size, round when seen alone
    if (kind === 'pineapple') { k.lump('boatFruit', x, y, z, 0.1 * s, 0.24 * s, 0.1 * s, col, a, round); for (let i = 0; i < 3; i++) k.bar('boatPaint', [x, y + 0.2 * s, z], [x + Math.cos(a + i * 2.1) * 0.12 * s, y + 0.42 * s, z + Math.sin(a + i * 2.1) * 0.12 * s], 0.045 * s, i ? 0x5c8440 : 0x7ca054, 0.005, 3); }
    else if (kind === 'banana') for (let i = 0; i < 3; i++) { const b = a + (i - 1) * 0.55, C = Math.cos(b), S = Math.sin(b); k.bar('boatPaint', [x, y + 0.2 * s, z], [x + C * 0.13 * s, y + 0.13 * s, z + S * 0.13 * s], 0.025 * s, col, 0.042 * s, 3); k.bar('boatPaint', [x + C * 0.13 * s, y + 0.13 * s, z + S * 0.13 * s], [x + C * 0.19 * s, y, z + S * 0.19 * s], 0.042 * s, col, 0.012 * s, 3); }
    else { const [w, h, d] = kind === 'pumpkin' ? [0.18, 0.2, 0.18] : kind === 'melon' ? [0.2, 0.24, 0.15] : [0.14, 0.22, 0.14]; k.lump('boatPaint', x, y, z, w * s, h * s, d * s, col, a, round); if (kind === 'pumpkin') k.bar('boatPaint', [x, y + h * s * 0.95, z], [x + 0.02 * s, y + h * s * 1.25, z], 0.03 * s, 0x5a6a34, 0.02 * s, 3); } };
  // a mound w (along X) by d, h high, painted with fruit, and n real ones out of proportion on top: they give the outline
  const heap = (k, kind, w, h, d, n, r, x = 0, y = 0, z = 0) => { const c = GOODS[kind], rings = [[1, 0], [0.82, 0.55], [0.45, 0.92], [0, 1]], pt = (i, j) => { const a = j / 10 * 6.2832, q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.8), e = rings[i][0] * q * 0.8 * 1.25 * 0.5; return V(x + Math.cos(a) * w * e, y + rings[i][1] * h, z + Math.sin(a) * d * e); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 10; j++) k.quad('boatFruit', pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), c[(i * 3 + j * 2 + (r() * 2 | 0)) % 3], V(Math.cos((j + 0.5) / 10 * 6.2832), 0.8, Math.sin((j + 0.5) / 10 * 6.2832)));
    const s = Math.min(2.6, Math.max(1, Math.min(w, d) / 1.6)); for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.42 * Math.sqrt((i + 0.4) / n); one(k, kind, x + Math.cos(a) * w * q, y + h * (1 - q * q * 2.6) - 0.08 * s, z + Math.sin(a) * d * q, s, r); } };
  const sack = (k, x, y, z, a, col, L = 0.9) => { const C = Math.cos(a), S = Math.sin(a), p = (u, h, v) => V(x + u * C + v * S, y + h, z - u * S + v * C), R = [[-L / 2, 0.06, 0.04], [-L * 0.36, 0.24, 0.24], [L * 0.36, 0.24, 0.24], [L / 2, 0.06, 0.04]]; // a full sack lying down, pinched at both ends
    for (let i = 0; i < 3; i++) { const q = (e, s, up) => p(R[e][0], up ? 0.13 + R[e][1] / 2 : 0.02, s * R[e][2] * (up ? 0.75 : 1)); pair(s => k.quad('boatSack', q(i, s, 0), q(i + 1, s, 0), q(i + 1, s, 1), q(i, s, 1), col, V(s * S, 0.2, s * C))); k.quad('boatSack', q(i, -1, 1), q(i + 1, -1, 1), q(i + 1, 1, 1), q(i, 1, 1), col, V(0, 1, 0)); } };
  const CLOTH = [0xe6dcc0, 0xd8ccac, 0xf0e8d2, 0xcfc09a];
  const basket = (k, x, y, z, R, kind, r) => { k.add('boatWicker', new THREE.CylinderGeometry(R, R * 0.72, R * 0.9, 8, 1, true), 0xf0e0bc, [x, y + R * 0.45, z]); k.add('boatWicker', new THREE.CylinderGeometry(R * 1.08, R * 1.08, R * 0.16, 8, 1), 0xa88858, [x, y + R * 0.9, z]); if (kind) { k.lump('boatFruit', x, y + R * 0.95, z, R * 0.95, R * 0.35, R * 0.95, GOODS[kind][1]); for (let i = 0; i < 4; i++) one(k, kind, x + Math.cos(i * 1.7) * R * 0.45, y + R * 1.1, z + Math.sin(i * 1.7) * R * 0.45, R * 2.1, r); } };
  // cay beo: the bamboo pole at the bow whose top shows what the boat sells; it leans, H high
  const pole = (k, kind, H, x, y, z, r, lean = 0.12, n = 5) => { const p = h => [x + h * lean, y + h, z + h * lean * 0.4]; k.bar('boatPaint', p(-0.3), p(H), 0.07, 0xb89a58, 0.035); for (let i = 0; i < n; i++) { const q = p(H - 0.55 - i * 0.55); one(k, kind, q[0] + (i & 1 ? 0.16 : -0.16), q[1], q[2] + (i % 3 - 1) * 0.14, 2.4, r); } k.bar('boatPaint', p(H), [p(H)[0] - 0.7, H + y - 0.12, p(H)[2]], 0.09, 0x6a8a44, 0.02, 3); };

  // ---------- fittings ----------
  const tyre = (k, x, y, z, s, R = 0.42) => k.add('boatPaint', new THREE.TorusGeometry(R * 0.72, R * 0.28, 3, 7), 0x24211f, [x, y, z + s * 0.1]); // hung flat against the side
  const cabin = (k, x0, x1, y, hw, h, wall, trim, n) => { const L = x1 - x0, x = (x0 + x1) / 2; k.box('boatWood', L, h, hw * 2, x, y + h / 2, 0, wall); k.box('boatWood', L + 0.06, 0.14, hw * 2 + 0.06, x, y + 0.49 * h, 0, trim); // plank house, a painted ledge, n shuttered windows a side, the front ones, a door aft
    for (let i = 0; i < n; i++) pair(s => { const wx = x0 + (i + 0.5) * L / n; k.box('boatPaint', Math.min(1, L / n * 0.62), h * 0.36, 0.08, wx, y + h * 0.7, s * hw, 0x1e2a30); });
    pair(s => k.box('boatPaint', 0.08, h * 0.38, hw * 0.62, x1, y + h * 0.7, s * hw * 0.48, 0x1e2a30)); k.box('boatPaint', 0.08, h * 0.8, 0.8, x0, y + h * 0.42, 0, 0x2a2018); };
  const roof = (k, x0, x1, y, hw, col, rise = 0.35) => { const p = [-1, 0, 1].map(s => x => V(x, y + (s ? 0 : rise), s * hw)), e = 0.1; // low gable of corrugated sheet, seen from both sides
    [[0, 1], [1, 2]].forEach(([a, b], i) => { k.quad('boatTin', p[a](x0), p[a](x1), p[b](x1), p[b](x0), col, V(0, 1, 0)); const o = V(0, -e, 0); k.quad('boatPaint', p[a](x0).add(o), p[a](x1).add(o), p[b](x1).add(o), p[b](x0).add(o), 0x4a4238, V(0, -1, 0)); });
    for (const [x, s] of [[x0, -1], [x1, 1]]) k.tri('boatTin', p[0](x), p[1](x), p[2](x), mix(col, 0, 0.25), V(s, 0, 0)); pair(s => k.quad('boatPaint', V(x0, y, s * hw), V(x1, y, s * hw), V(x1, y - e, s * hw), V(x0, y - e, s * hw), 0x5a5044, V(0, 0, s))); };
  const awning = (k, x0, x1, y, hw, col, foot) => { roof(k, x0, x1, y, hw, col, 0.2); for (const x of [x0 + 0.2, x1 - 0.2]) pair(s => k.bar('boatPaint', [x, foot, s * (hw - 0.2)], [x, y, s * (hw - 0.2)], 0.06, 0x8a7450)); };
  const washing = (k, x0, x1, y, z, r) => { const n = Math.floor((x1 - x0) / 0.8); k.bar('boatPaint', [x0, y, z], [x1, y, z], 0.03, 0xb89a58, 0.03, 3); for (let i = 0; i < n; i++) k.box('boatPaint', 0.5, 0.5 + r() * 0.35, 0.05, x0 + 0.5 + i * 0.8, y - 0.36, z, [0x3c78b0, 0xd84a4a, 0xf0ead8, 0xe8a8b8, 0x4a9a78][r() * 5 | 0], [0.05, 0, 0]); };
  // the engine of a long-tail, its pivot at (x, y, 0): block, head, pipes and fan on a turret, a shaft down to the screw at (sx, sy), a tiller forward to (hx, hy, hz). s: size of the engine
  const longtail = (k, x, y, [sx, sy], [hx, hy, hz], s = 1, red = 0xc8322a) => { const P = 'boatPaint', b = (w, h, d, dx, dy, dz, c, r) => k.box(P, w * s, h * s, d * s, x + dx * s, y + dy * s, dz * s, c, r), dirt = 0x3a3c40, steel = 0xb8bcc0;
    k.bar(P, [x, y - 0.42 * s, 0], [x, y, 0], 0.09 * s, 0x54585c, 0.07 * s, 6); b(0.72, 0.07, 0.3, -0.02, 0.03, 0, 0x54585c); // turret and cradle
    b(0.5, 0.3, 0.32, 0.06, 0.2, 0, dirt); b(0.46, 0.13, 0.24, 0.05, 0.41, 0, red); b(0.3, 0.05, 0.12, 0.05, 0.5, 0, steel); b(0.24, 0.24, 0.26, -0.28, 0.18, 0, 0x707478); // block, rocker cover, gearbox
    k.add(P, new THREE.CylinderGeometry(0.17 * s, 0.17 * s, 0.05 * s, 8).rotateZ(Math.PI / 2), steel, [x + 0.35 * s, y + 0.24 * s, 0]); // fan
    for (let i = 0; i < 4; i++) { const px = x + (0.22 - i * 0.12) * s; k.bar(P, [px, y + 0.33 * s, 0.15 * s], [px - 0.1 * s, y + (0.62 + i * 0.03) * s, 0.32 * s], 0.032 * s, steel, 0.04 * s); } // four open pipes
    k.add(P, new THREE.CylinderGeometry(0.09 * s, 0.09 * s, 0.09 * s, 7), 0xe0b030, [x + 0.08 * s, y + 0.55 * s, -0.08 * s]); // air filter
    k.bar(P, [x - 0.36 * s, y + 0.14 * s, 0], [sx + 0.08, sy, 0], 0.06 * s, 0xc4c8cc, 0.045 * s, 6); k.bar(P, [x - 0.3 * s, y + 0.3 * s, 0], [x + (sx - x) * 0.55, y + (sy - y) * 0.5 + 0.08, 0], 0.025, red, 0.025, 3); // shaft and its stay
    pair(e => k.box(P, 0.03, 0.17 * s, 0.09 * s, sx + 0.03, sy + e * 0.1 * s, 0, 0xd8b450, [0, e * 0.5, 0])); k.box(P, 0.2 * s, 0.14 * s, 0.03, sx + 0.22, sy - 0.1 * s, 0, 0x707478); // screw, skeg
    k.bar(P, [x + 0.1 * s, y + 0.06 * s, hz * 0.7], [hx, hy, hz], 0.03, 0x54585c, 0.035); };

  Object.assign(SHAPES, {
    // the player's boat, 5.2 m from the screw to the stem, 1.46 m wide, 1.6 m high. v = livery; part = 'hull', 'motor' or 'pilot' alone, in the same frame, so that the motor can turn around its turret (x -1.2, z 0) and the pilot lean
    boatLongtailMekong: (v = 0, part = '') => { const k = kit(1.1, 0.74), [side, low, inn, panels] = [[0xf0ece0, 0xc8302a, 0xa83424, [0x2a62b8, 0xf0b42c, 0xc8302a, 0x2f9a70]], [0xf0b42c, 0x1f5aa8, 0x2a78a8, [0xc8302a, 0xf4f0e4, 0x1f5aa8, 0xf4f0e4]], [0xf4f0e4, 0x1e8a72, 0x9a3c28, [0xe87a28, 0x1e8a72, 0xf0b42c, 0xc8302a]], [0xe85a8c, 0x3a3a78, 0x6a3a80, [0xf0d040, 0x40b0c8, 0xf4f0e4, 0x40b0c8]]][v % 4], all = !part;
      const st = [[-1.72, 0.64, 0.46, 0.5, -0.12], [-1.2, 0.7, 0.43, 0.54, -0.16], [-0.6, 0.73, 0.42, 0.56, -0.17], [0, 0.71, 0.43, 0.54, -0.16], [0.6, 0.61, 0.46, 0.44, -0.12], [1.15, 0.45, 0.54, 0.29, -0.03], [1.65, 0.27, 0.68, 0.14, 0.12], [2.1, 0.1, 0.9, 0.05, 0.42]];
      if (all || part === 'hull') { hull(k, st, { band: i => panels[i % 4], low: i => i & 1 ? low : mix(low, 0, 0.12), cut: 0.4, rail: side, inner: inn, deck: mix(inn, 0xc89a60, 0.45), t: 0.09, floor: x => x > 1 ? 0.03 : 0.36, bottom: 1 });
        for (const x of [-0.72, 0.28]) k.box('boatWood', 0.2, 0.05, 1.24 - (x > 0 ? 0.1 : 0), x, 0.36, 0, 0xd8a868); k.box('boatWood', 0.07, 0.2, 0.84, 1.02, 0.46, 0, side); // thwarts, washboard
        k.bar('boatWood', [2.02, 0.62, 0], [2.36, 1.12, 0], 0.13, 0x6a3a22, 0.11, 4, true); k.bar('boatWood', [2.36, 1.12, 0], [2.54, 1.6, 0], 0.11, 0x6a3a22, 0.06, 4, true); // the stem
        [[2.2, 0.9, 0xe83a4a], [2.28, 1.01, 0xf4d03c], [2.36, 1.12, 0x3aa85c], [2.42, 1.26, 0xf080b0]].forEach(([x, y, c], i) => { k.bar('boatPaint', [x - 0.05, y - 0.07, 0], [x + 0.03, y + 0.05, 0], 0.17 - i * 0.012, c, 0.16 - i * 0.012, 6, true); pair(s => k.box('boatPaint', 0.4, 0.1, 0.03, x - 0.22, y - 0.14, s * (0.24 + i * 0.03), c, [0, s * 0.45, 0.5 + i * 0.12])); }); // ribbons: knots and tails blown back
        k.add('boatPaint', new THREE.TorusGeometry(0.2, 0.045, 4, 8), 0xf0a020, [2.32, 0.98, 0], [0, Math.PI / 2, 0]); // marigold garland
        eyes(k, st, 1.42, 0.3, 0.32); k.box('boatPaint', 0.28, 0.3, 0.2, 0.02, 0.24, 0.36, 0x2a6ac0); k.box('boatPaint', 0.08, 0.06, 0.08, 0.02, 0.42, 0.36, 0xe8e4d8); k.add('boatPaint', new THREE.TorusGeometry(0.16, 0.05, 4, 7).rotateX(Math.PI / 2), 0xd8c498, [0.7, 0.18, 0]); } // fuel can, rope
      if (all || part === 'motor') longtail(k, -1.2, 0.56, [-2.6, -0.06], [-0.42, 0.72, 0.36], 1.05);
      if (all || part === 'pilot') person(k, -0.45, 0.08, -0.12, 0, 'crouch', 0xf0ece0, 0x2c3a58, [[0.3, 0.42, -0.42], [0.04, 0.64, 0.46]], 1, 0xf07820);
      return k.done(); },
    // rower with a conical hat, origin at the feet. pose 'stand' (two crossed oars, Cai Rang) or 'sit' (one paddle, Damnoen Saduak); v = clothes
    rowerMekong: (pose = 'stand', v = 0) => { const k = kit(1.6); rower(k, pose, v, 0, 0, 0); return k.done(); },
    // sampan of three planks, both ends alike, L 4 to 6 m, 1.1 to 1.4 m wide. v = 0 bare grey wood, 1 Thai red, 2 blue, 3 tarred; load = a kind of goods ('' for none); someone = 0 for an empty one; far = 1 light version
    sampanMekong: (L = 5, v = 0, load = 'melon', someone = 1, far = 0) => { const k = kit(0.9), r = seeded(v * 11 + L * 10), c = [0x9a8a74, 0xb04a34, 0x3a7ca4, 0x5a4a3e][v % 4], w = 0.3 + L * 0.065, st = [[-0.5, 0.42, 0.68, 0.26, 0.22, -0.12], [-0.3, 0.86, 0.42, 0.62, -0.18], [0, 1, 0.36, 0.72, -0.25], [0.3, 0.84, 0.43, 0.6, -0.18], [0.5, 0.36, 0.74, 0.2, 0.26, 0.14]].map(([x, a, y, b, d, e = 0]) => [x * L, a * w, y, b * w, d, e]);
      hull(k, st, { band: mix(c, 0xffffff, 0.12), low: c, cut: 0.3, rail: mix(c, 0xf0e0c0, 0.4), inner: mix(c, 0x3a2a1c, 0.35), deck: mix(c, 0xb09468, 0.4), t: 0.07, floor: 0.3 });
      if (!far) for (const x of [-0.36, 0.34]) k.box('boatWood', L * 0.12, 0.05, w * 1.05, x * L, 0.46, 0, mix(c, 0xd8b880, 0.5));
      if (load) heap(k, load, L * 0.42, 0.42, w * 1.45, far ? 0 : 6, r, L * 0.08, 0.12, 0);
      if (someone) rower(k, v & 1 ? 'sit' : 'stand', v + Math.round(L), -0.36 * L, 0.47, 0);
      return k.done(); },
    // fishing boat, L 14 to 26 m, beam about a quarter: high red bow with eyes, wheelhouse aft, two booms and their nets. v = 0 blue, 1 green, 2 bare wood and yellow; far = 1 light version
    fishingBoatMekong: (L = 18, v = 0, far = 0) => { const k = kit(4), r = seeded(v * 5 + L), w = 0.75 + L * 0.075, u = L / 18, [c, trim] = [[0x2f6ea8, 0xe8c040], [0x2f8a72, 0xf0ece0], [0x8a5a38, 0xe8b830]][v % 3], RED = 0xb8302a;
      const st = [[-0.5, 0.72, 1.25, 0.55, 0.1, -0.2], [-0.36, 0.94, 1.05, 0.78, -0.8], [-0.1, 1, 1, 0.82, -0.8], [0.14, 0.95, 1.15, 0.72, -0.8, 0.1], [0.3, 0.74, 1.5, 0.46, -0.8, 0.4], [0.42, 0.42, 1.95, 0.2, -0.8, 1.1], [0.5, 0.1, 2.45, 0.05, -0.7, 2.1]].map(([x, a, y, b, d, e = 0]) => [x * L, a * w, y > 0 ? y * (0.7 + 0.3 * u) : y, b * w, d, e * u]);
      hull(k, st, { band: i => i > 3 ? RED : c, low: i => i > 3 ? mix(RED, 0, 0.15) : i & 1 ? mix(c, 0, 0.1) : c, cut: 0.4, rail: trim, inner: mix(c, 0xffffff, 0.35), deck: 0xa8926c, t: 0.16, floor: 0.5 }); eyes(k, st, 0.36 * L, 0.24, 1.1 * u);
      const y = 0.6 * (0.7 + 0.3 * u), hx = -0.38 * L, h = 2.1; cabin(k, hx, hx + 0.24 * L, y, w * 0.66, h, mix(c, 0xffffff, 0.55), trim, 2); roof(k, hx - 0.8, hx + 0.24 * L + 0.7, y + h, w * 0.84, 0xb06a4a);
      const mx = -0.08 * L, top = 4.6 + 1.6 * u; k.bar('boatPaint', [mx, y, 0], [mx, top, 0], 0.13, 0xc8b080, 0.07, 5); // mast, booms swung out over each side, nets hung from them
      pair(s => { const e = [mx + 0.3 * L, top * 0.86, s * w * 0.85]; k.bar('boatPaint', [mx, y + 1.1, 0], e, 0.09, 0xb89a60, 0.05); k.bar('boatPaint', [mx, top, 0], e, 0.025, 0x2a2622, 0.025, 3); const q = (t, d) => V(mx + (e[0] - mx) * t, y + 1.1 + (e[1] - y - 1.1) * t - d, e[2] * t), D = [0.25, 1.1, 0.6, 1.5, 0.5]; for (const o of [V(0, 0, 1), V(0, 0, -1)]) for (let i = 0; i < 4; i++) k.quad('boatWicker', q(0.25 + i * 0.17, 0), q(0.42 + i * 0.17, 0), q(0.42 + i * 0.17, D[i + 1]), q(0.25 + i * 0.17, D[i]), i & 1 ? 0x4a7a88 : 0x5a929c, o); });
      if (!far) { k.box('boatPaint', 0.9, 0.55, 0.04, mx - 0.47, top - 0.35, 0, 0xd82a24); for (const [i, x] of [0.02, 0.1, 0.19].entries()) basket(k, x * L, y, (i - 1) * w * 0.5, 0.42, '', r); k.lump('boatWicker', 0.25 * L, y + 0.2, 0, 1.1, 0.7, w * 0.42, 0x4a8a94); for (let i = 0; i < 4; i++) k.lump('boatPaint', 0.25 * L + Math.cos(i * 2) * 0.7, y + 0.6, Math.sin(i * 2) * w * 0.25, 0.2, 0.24, 0.2, i & 1 ? 0xf0ece0 : 0xe86a28, i);
        pair(s => { for (const x of [-0.26, -0.04]) { const q = seg(st, x * L); tyre(k, x * L, q[2] * 0.55, q[1] * s, s); } }); person(k, -0.02 * L, y, w * 0.35, 0.6, 'stand', 0xe0d4b8, 0x3a4a5a, [[0.3, 0.95, -0.2], [0.35, 1, 0.2]]); washing(k, hx + 0.3, hx + 0.22 * L, y + h - 0.35, w * 0.8, r); }
      return k.done(); },
    // market boat of Cai Rang, L 31 to 43 m, 6 to 7 m wide: grey planks, red bow with eyes, a hold heaped with one kind of goods, the family's house aft, the fruit poles at the bow. v = colour of the house; far = 1 light version
    cargoBoatMekong: (L = 36, load = 'pineapple', v = 0, far = 0) => { const k = kit(4.5), r = seeded(v * 3 + L + load.length), w = 1.9 + L * 0.037, [c, trim, tin] = [[0x4a9ab8, 0xe8dcc0, 0x9ab0b4], [0x5aa07a, 0xe8c050, 0xb8745a], [0xd8a848, 0x3a6a8a, 0xa8a89c], [0xb86a5a, 0xf0e4c8, 0x6a9ab0]][v % 4], RED = 0xb82c26, WOOD = 0x8f7c66;
      const st = [[-0.5, 0.78, 2, 0.6, 0.2, -0.9], [-0.42, 0.95, 1.75, 0.82, -0.8], [-0.1, 1, 1.5, 0.92, -0.8], [0.22, 1, 1.6, 0.9, -0.8], [0.36, 0.86, 1.95, 0.66, -0.8, 0.5], [0.44, 0.62, 2.35, 0.38, -0.8, 1.5], [0.5, 0.28, 2.85, 0.12, -0.6, 3.1]].map(([x, a, y, b, d, e = 0]) => [x * L, a * w, y, b * w, d, e]);
      hull(k, st, { band: i => i > 3 ? RED : c, low: i => i > 3 ? mix(RED, 0, 0.12) : mix(WOOD, 0, i * 0.06), cut: 0.24, rail: trim, inner: mix(WOOD, 0, 0.2), deck: 0xa08a68, t: 0.22, floor: 0.45 }); eyes(k, st, 0.405 * L, 0.3, 1.7);
      const y = 1.15, x0 = -0.43 * L, x1 = -0.16 * L, h = 2.2, a = -0.13 * L, b = 0.3 * L; // house from x0 to x1, hold from a to b
      cabin(k, x0, x1, y, w * 0.76, h, c, trim, 4); roof(k, x0 - 0.5, x1 + 0.4, y + h, w * 0.9, tin); if (!far) awning(k, x0 - 2.2, x0 - 0.3, y + h - 0.25, w * 0.72, 0x3a78b0, 1.3);
      pair(s => k.box('boatWood', b - a, 0.8, 0.16, (a + b) / 2, y + 0.35, s * w * 0.8, trim)); for (const x of [a, b]) k.box('boatWood', 0.16, 0.8, w * 1.6, x, y + 0.35, 0, trim); // coaming
      heap(k, load, b - a - 0.3, 1.5, w * 1.56, far ? 0 : 8, r, (a + b) / 2, y + 0.45, 0);
      pole(k, load, 5.8, 0.375 * L, 1.6, w * 0.4, r, 0.12, far ? 2 : 5); if (!far) pole(k, ['pumpkin', 'cabbage', 'melon', 'banana'][v % 4], 4.6, 0.34 * L, 1.5, -w * 0.5, r, -0.1, 3);
      if (!far) { pair(s => { for (const x of [-0.3, 0.12]) { const q = seg(st, x * L); tyre(k, x * L, q[2] * 0.5, q[1] * s, s, 0.55); } }); washing(k, x0 + 1, x0 + 4.3, y + h - 0.4, w * 0.88, r); person(k, 0.33 * L, 1.35, 0.5, 2.6, 'stand', 0xd84a6a, 0x2a2a34, [[0.35, 0.9, -0.2], [0.35, 0.9, 0.2]]); 
        for (const [i, z] of [-0.5, 0.45].entries()) { k.add('boatPaint', new THREE.CylinderGeometry(0.4, 0.3, 0.8, 8), i ? 0x2a6ab0 : 0x9a5a34, [x1 + 0.6, y + 0.4, z * w]); k.lump('boatPaint', x0 + 2 + i * 3, y + h + 0.3, z * w * 0.5, 0.5, 0.8, 0.5, i ? 0x4a7a38 : 0x6a9a48); } } // water jars, plants on the roof
      return k.done(); },
    // rice barge, L 14 to 26 m, its rail barely above the water. cover = 0 loose paddy in a golden heap, 1 hold under a hood of plaited bamboo, 2 stacked sacks; far = 1 light version
    riceBargeMekong: (L = 24, cover = 0, far = 0) => { const k = kit(2.6), r = seeded(L + cover), w = 1.1 + L * 0.065, WOOD = 0x7a6450, RED = 0xa8342a, a = -0.24 * L, b = 0.36 * L, m = (a + b) / 2;
      const st = [[-0.5, 0.72, 1.05, 0.55, 0.1, -0.6], [-0.4, 0.95, 0.75, 0.85, -0.8], [0, 1, 0.62, 0.92, -0.8], [0.34, 0.92, 0.78, 0.78, -0.8, 0.3], [0.44, 0.62, 1.15, 0.4, -0.7, 1], [0.5, 0.36, 1.55, 0.2, -0.3, 1.8]].map(([x, p, y, q, d, e = 0]) => [x * L, p * w, y, q * w, d, e]);
      hull(k, st, { band: i => i > 2 ? RED : 0x4a7a6a, low: i => i > 2 ? mix(RED, 0, 0.15) : WOOD, cut: 0.3, rail: 0xd8c08c, inner: mix(WOOD, 0, 0.2), deck: 0x9a8260, t: 0.16, floor: 0.2 }); eyes(k, st, 0.4 * L, 0.24, 0.2 + L * 0.024);
      pair(s => k.box('boatWood', b - a, 0.6, 0.12, m, 0.72, s * w * 0.82, WOOD)); for (const x of [a, b]) k.box('boatWood', 0.12, 0.6, w * 1.64, x, 0.72, 0, WOOD);
      if (cover === 1) { const N = 6, q = (x, i) => { const t = i / N * Math.PI; return V(x, 0.95 + Math.sin(t) * 1.5, -Math.cos(t) * w * 0.86); }, n = far ? 1 : 4; for (let j = 0; j < n; j++) for (let i = 0; i < N; i++) { const p = a - 0.1 + (b - a + 0.2) * j / n, e = a - 0.1 + (b - a + 0.2) * (j + 1) / n, o = V(0, Math.sin((i + 0.5) / N * Math.PI), -Math.cos((i + 0.5) / N * Math.PI)); k.quad('boatWicker', q(p, i), q(e, i), q(e, i + 1), q(p, i + 1), j & 1 ? 0xd8c098 : 0xf0dcb0, o); } // hood in overlapping mats
        for (const [x, s] of [[a - 0.1, -1], [b + 0.1, 1]]) for (let i = 0; i < N; i++) k.tri('boatPaint', V(x, 0.95, 0), q(x, i), q(x, i + 1), 0x2a2018, V(s, 0, 0)); }
      else if (cover === 2) { const W = w * 1.5; for (const [y, e, col] of [[0.45, 0, 0xffffff], [1.15, 0.7, 0xf2ead8]]) k.box('boatPile', b - a - 0.3 - e * 2, 0.75, W - e, m, y + 0.4, 0, col); if (!far) for (let i = 0; i < 14; i++) sack(k, a + 1 + (b - a - 2) * r(), 1.9, (r() - 0.5) * (W - 1.6), r() * 0.8 - 0.4, CLOTH[i % 4], 1.1); }
      else { const e = 0.8, R = [a + 0.1, a + e * 2, b - e * 2, b - 0.1], q = [[0.85, 0.8], [2.05, 0.1], [2.05, 0.1], [0.85, 0.8]], G = 0xd8a83e; pair(s => { for (let i = 0; i < 3; i++) k.quad('boatPaint', V(R[i], q[i][0], q[i][1] * w * s), V(R[i + 1], q[i + 1][0], q[i + 1][1] * w * s), V(R[i + 1], 0.85, w * 0.8 * s), V(R[i], 0.85, w * 0.8 * s), mix(G, 0xffe08a, i * 0.15), V(0, 1, s)); }); k.quad('boatPaint', V(R[1], 2.05, -0.1 * w), V(R[2], 2.05, -0.1 * w), V(R[2], 2.05, 0.1 * w), V(R[1], 2.05, 0.1 * w), 0xe8c060, V(0, 1, 0)); for (const [i, j, s] of [[0, 1, -1], [3, 2, 1]]) k.quad('boatPaint', V(R[i], 0.85, -0.8 * w), V(R[i], 0.85, 0.8 * w), V(R[j], 2.05, 0.1 * w), V(R[j], 2.05, -0.1 * w), G, V(s, 1, 0)); }
      cabin(k, -0.42 * L, -0.28 * L, 0.5, w * 0.62, 1.9, 0x5a8a7a, 0xe8d8a8, 1); roof(k, -0.46 * L, -0.26 * L, 2.4, w * 0.82, 0xb8866a, 0.3);
      if (!far) { pair(s => { for (const x of [-0.3, 0.2]) { const q = seg(st, x * L); tyre(k, x * L, 0.35, q[1] * s, s, 0.36); } }); person(k, -0.255 * L, 0.6, w * 0.3, 0, 'stand', 0x8a5aa0, 0x2a2a34, [[0.3, 0.9, -0.2], [0.35, 0.95, 0.2]]); }
      return k.done(); },

    // goods. kind: 'pineapple', 'pumpkin', 'melon', 'banana', 'cabbage', 'onion'. One fruit, s times its real size, for stalls and small crates
    fruitMekong: (kind = 'pineapple', s = 1) => { const k = kit(0.3 * s, 0.7); one(k, kind, 0, 0, 0, s, seeded(3), 1); return k.done(); },
    // heap w along X by d, h high, with n fruits standing out of it (0: far away)
    heapMekong: (kind = 'pineapple', w = 2.4, d = 2, h = 0.9, n = 10) => { const k = kit(h, 0.68); heap(k, kind, w, h, d, n, seeded(w * 10 + n)); return k.done(); },
    // round basket of plaited bamboo, radius R; kind '' leaves it empty
    basketMekong: (kind = 'banana', R = 0.4) => { const k = kit(0.5, 0.7); if (!kind) k.add('boatPaint', new THREE.CircleGeometry(R * 0.92, 8).rotateX(-Math.PI / 2), 0x3a2a18, [0, R, 0]); basket(k, 0, 0, 0, R, kind, seeded(5)); return k.done(); },
    // stack of rice sacks, nx along X by nz, ny layers, each layer narrower
    sacksMekong: (nx = 3, nz = 3, ny = 3) => { const k = kit(ny * 0.27, 0.7), r = seeded(nx * 9 + nz * 3 + ny); for (let y = 0; y < ny; y++) for (let i = 0; i < nx - (y >> 1); i++) for (let j = 0; j < nz - y; j++) sack(k, (i - (nx - (y >> 1) - 1) / 2) * 0.92, y * 0.25, (j - (nz - y - 1) / 2) * 0.52, (r() - 0.5) * 0.24, CLOTH[r() * 4 | 0], 0.95); return k.done(); },
    // fruit pole (cay beo) alone, H high, for the boats and the jetties
    fruitPoleMekong: (kind = 'pineapple', H = 5) => { const k = kit(H); pole(k, kind, H, 0, 0, 0, seeded(7)); return k.done(); },
  });
  // read by scenery-mekong.js for pages/gallery.html?map=mekong: zone name -> material. White maps, tinted by the vertex colours
  Object.assign(TEXTURES, {
    // painted parts, cloth, skin, metal: pale grain and chips; 2 m per tile (coordinates are in the shapes)
    boatPaintMekong: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#f6f4ee', 0, 0, 32, 32); veil(g, 0.14, () => { for (let i = 0; i < 80; i++) R(g, rand() < 0.7 ? '#000' : '#fff', rand() * 31 | 0, rand() * 31 | 0, 1 + (rand() * 3 | 0), 1); }); }],
    // a heap seen from afar, round fruits thrown in without rows: lit tops, dark gaps; 3.2 m per tile
    fruitMekong: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#7c766a', 0, 0, 64, 64); for (let i = 0; i < 210; i++) { const x = rand() * 59 | 0, y = rand() * 59 | 0; veil(g, 0.45, () => R(g, '#2a2620', x, y + 1, 6, 5)); R(g, ['#c8c4b8', '#dcd8cc', '#eeeae0'][i % 3], x + 1, y, 4, 5); R(g, ['#c8c4b8', '#dcd8cc', '#eeeae0'][i % 3], x, y + 1, 6, 3); R(g, '#ffffff', x + 1, y + 1, 2, 1); } }],
  });
  const o = { vertexColors: true };
  (window.MEKONG = window.MEKONG || {}).boats = h => ({ boatWood: h.mat('plankMekong', o, '#f2eee6'), boatTin: h.mat('tinMekong', o, '#f0f0ea'), boatWicker: h.mat('wickerMekong', o, '#e8dcc0'), boatSack: h.mat('riceMekong', o, '#f2ecdc', 0), boatPile: h.mat('riceMekong', o, '#f2ecdc'), boatFruit: h.mat('fruitMekong', o), boatPaint: h.mat('boatPaintMekong', o) });
})();
