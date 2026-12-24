// What fills the sides of "plage", zone by zone: beach life, sea floor, lighthouse, pier, street, route 307, lagoon. Called by scenery-plage.js once the fixed scenery is placed, before its small parts are written.
// Nothing here collides, nothing stands on what rolls (every piece is refused under its own radius from the road), nothing draws in rnd: the rest of the scenery does not move.
window.FILL_PLAGE = c => {
  const { h, S, N, P, off, gap, face, hz, put, hut, L, PIER, PLACE: [PX, PZ, PL], PARTY, i12, i17, i20, i21, tT, jz, ix, SOUP } = c, THREE = h.THREE;
  const PINK = 0xe8468c, TEAL = 0x1fb5a8, YELLOW = 0xf2c230, ORANGE = 0xf07028, WHITE = 0xf6f2e8, BLUE = 0x2c6fb0, SWIM = [PINK, YELLOW, TEAL, ORANGE, BLUE, 0xc68a5a, WHITE], PAINT = [0x4fb8b0, 0xe8604a, 0xf0c040, 0x6aa8d8, 0xf0e6d0, 0x8cc070, 0xe88aa8], SHORTS = [0x2c4f8a, 0x7a3a2a, 0x2a6a5a, 0xd8c8a0], BLOOM = [0xe0409a, 0xf07840, 0xd03a6a, 0xf8e8f0];
  // set(label, args, i, o, { ry, s, c, y, r }): at sample i, o metres from the axis (negative = left), its front (-Z) towards the road; refused within r metres of the road
  const set = (label, a, i, o, { ry = 0, s = 1, c: tint, y, r = 0.3 } = {}) => { const j = (i % N + N) % N, q = S[j], [x, z] = off(j, o); if (gap(x, z) < r) return false; put(label, a, x, y ?? q.y - 0.05, z, face(q, Math.sign(o)) + ry, s, tint); return true; };
  // body: a person facing the road; lone(x, z): anywhere, turned at random; nobody within 3 m of what rolls
  let kp = 0; const body = (kind, i, o, p = {}) => { const k = kp++; return set('bodyPlage', [kind, k % 4, SHORTS[(k >> 1) % 4]], i, o, { c: SWIM[k * 3 % 7], r: 3, ...p, ry: 1.5708 + (p.ry || 0) }); };
  const lone = (kind, x, y, z, r, tint) => { const k = kp++; if (gap(x, z) > 3) put('bodyPlage', [kind, k % 4, SHORTS[k % 4]], x, y, z, r, 1, tint ?? SWIM[k * 3 % 7]); };
  const clear = (x, z, r) => { for (let k = SOUP.length - 1; k >= 0; k--) if (Math.hypot(SOUP[k][2] - x, SOUP[k][4] - z) < r) SOUP.splice(k, 1); for (const l of [L.cocos, L.boats, L.poles]) for (let k = l.length - 1; k >= 0; k--) if (Math.hypot(l[k][0] - x, l[k][2] - z) < r && gap(l[k][0], l[k][2]) > 1.5) l.splice(k, 1); };
  const span = (a, b, step, f) => { const n = (b - a + N) % N; for (let k = 0; k <= n; k += step) f((a + k) % N, k / step | 0); };

  // ---------- the sea floor seen through the water: pale sandbanks, dark reef heads, a green edge around them; one mesh, colours in the vertices ----------
  { const pos = [], colr = [], uv = [], C = new THREE.Color(), patch = (x, z, rx, rz, hue, seed, y) => { C.set(hue); const p = k => { const a = k % 18 / 18 * 6.2832, q = 0.72 + 0.5 * hz(k % 18, seed); return [x + Math.cos(a) * rx * q, y, z + Math.sin(a) * rz * q]; }; for (let k = 0; k < 18; k++) for (const v of [[x, y, z], p(k + 1), p(k)]) { pos.push(...v); uv.push(v[0] / 12, v[2] / 12); colr.push(C.r, C.g, C.b); } };
    for (let k = 0; k < 26; k++) patch(-260 + k * 46 + hz(k, 5) * 30, -78 - hz(k, 6) * 60, 22 + hz(k, 7) * 26, 5 + hz(k, 8) * 7, 0xa6ead2, k, -0.285);
    for (let k = 0; k < 30; k++) { const x = -280 + k * 42 + hz(k, 9) * 30, z = -112 - hz(k, 10) * 150, r = 9 + hz(k, 11) * 17; patch(x, z, r * 1.5, r * 0.75, 0x37a69c, k + 40, -0.28); patch(x + 2, z - 1, r, r * 0.45, 0x1f7c80, k + 80, -0.275); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, h.mat('grainPlage', { smooth: 1, side: THREE.DoubleSide, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; h.scene.add(m); }

  // ---------- the lighthouse on its rocks, off the end of the beach: seen from the start straight, from the pier and from the pavilions ----------
  { const [x, z] = [690, -118]; put('faroPlage', [], x, 2.6, z, 0.5, 1.25); for (let k = 0; k < 15; k++) { const a = k * 2.4, r = 3 + k * 0.95, s = 7 + 5 * hz(k, 31); put('rockPlage', [k % 2], x + 3 + Math.cos(a) * r * 1.3, -1.4, z + Math.sin(a) * r, a, [s * 1.4, 3.6 + 1.6 * hz(k, 32) - r * 0.12, s], [0xc8bca0, 0xb0a488, 0xd8ccb0][k % 3]); }
    for (let k = 0; k < 7; k++) put('shrubPlage', [0], x + 9 * Math.cos(k), 2, z + 7 * Math.sin(k * 1.9), k, 1.6, 0x6a9a48); }
  // sails off the beach, all on the same wind, the further the bigger
  [[60, -120, 1.5], [150, -165, 1.8], [240, -135, 1.6], [350, -190, 2.1], [420, -110, 1.5], [610, -170, 1.9], [-40, -150, 1.8], [470, -230, 2.4], [580, -80, 1.4]].forEach(([x, z, s], k) => put('catamaranPlage', [], x, -0.5, z, 0.5 + 0.3 * hz(k, 33), s, [ORANGE, PINK, YELLOW, TEAL, 0xe03828][k % 5]));

  // ---------- the beach ----------
  const b0 = P(44) - 4, b1 = P(3) - 4;
  // two volleyball courts on the sea side, players around the net
  for (const i of [66, 1196]) { const [x, z] = off(i, -(S[i].w + 10.5)); clear(x, z, 9.5); put('redPlage', [], x, -0.05, z, 0); for (const [a, b, kind] of [[-2.6, 3.4, 'play'], [1.8, 1.6, 'wave'], [3.2, 4.6, 'stand'], [-1.2, -1.8, 'play'], [2.4, -3.6, 'stand'], [-3.4, -4, 'wave']]) lone(kind, x + a, -0.05, z + b, b > 0 ? 1.57 : -1.57); }
  span(b0, b1, 8, (i, k) => { const w = S[i].w, sea = -36.5 + 3 * hz(k, 1), s = S[i];
    // the water's edge: catamarans pulled up, bathers up to the waist, children, crabs, a dog
    const [x] = off(i, 0); if (s.z > -14 && x < 430) { if (k % 4 === 1) put('catamaranPlage', [], x, -0.15, sea + 1, 1.2 + 0.5 * hz(k, 2), 1, [ORANGE, YELLOW, PINK, TEAL][k % 3]); lone(k % 2 ? 'wave' : 'stand', x + 4, -1.05 - 0.1 * (k % 2), -47 - 5 * hz(k, 3), hz(k, 4) * 6); if (k % 2) lone('stand', x + 5.2, -1.1, -48 - 5 * hz(k, 3), hz(k, 5) * 6); lone('walk', x - 6, -0.05, -34, k % 2 ? 0 : 3.14);
      if (k % 3 === 0) put('dogPlage', [], x + 9, -0.05, -32, hz(k, 6) * 6, 1.2, [0xc89058, 0xf0e6d0, 0x6a4a34][k % 3]); for (let j = 0; j < 2; j++) put('crabPlage', [], x - 3 + j * 5, -0.05, -36 + j, hz(k, j) * 6, 1.4); }
    // between the rope and the deckchairs: tinted parasols, surf racks, hammocks, sea grape on low humps of sand
    const o = -(w + 5 + 6 * hz(k, 12)); if (k % 5 === 0) set('rackPlage', [], i + 2, -(w + 2.6), { ry: 0.2, r: 1.4 }); else if (k % 5 === 2) set('hammockPlage', [], i + 2, -(w + 4), { c: PARTY[k % 3], r: 1.8 }); else if (k % 5 === 4) set('carritoPlage', [], i + 1, -(w + 2.2), { c: PARTY[k % 3], r: 1 }) && body('stand', i + 1, -(w + 3.4));
    for (const e of [0, 1]) { const q = off(i + 3 + e * 3, o - e * 5); if (gap(...q) > 3 && q[1] > -35) { put('parasolPlage', [], q[0], -0.05, q[1], hz(k, e) * 6, 1.1, SWIM[(k + e) % 5]); put('loungerPlage', [], q[0] + 0.9, -0.05, q[1], 0.1, 1, SWIM[(k + e + 2) % 5]); lone('lounge', q[0] + 0.9, -0.05, q[1], 1.67); } }
    { const q = off(i + 5, -(w + 13)); if (q[1] > -35 && gap(...q) > 8) { put('shrubPlage', [0], q[0], -0.45, q[1], k, [5.5, 0.95, 3.2], 0xf2e6c6); for (let j = 0; j < 3; j++) put('shrubPlage', [0], q[0] - 2 + j * 2, 0, q[1] + hz(k, j) - 0.5, j, 0.8 + 0.5 * hz(j, k), [0x7a9a48, 0x5f8a44, 0x98a850][j]); put('agavePlage', [], q[0] + 3.4, 0.05, q[1] + 1, 0, 0.9); } }
    // the promenade: planters, tables under parasols, vendors, bougainvillea against the hotel walls
    const Y = 0.12; if (k % 2) set('macetaPlage', [[YELLOW, PINK, ORANGE][k % 3]], i, w + 1.7, { y: Y }); else set('hibiscusPlage', [], i, w + 7.2, { y: 0, s: 0.95, c: BLOOM[k % 3] });
    if (k % 3 === 1) { set('mesaPlage', [], i + 3, w + 6.1, { y: Y, c: PARTY[k % 3] }); } if (k % 6 === 2) set('carritoPlage', [], i + 4, w + 2.3, { y: Y, c: PARTY[(k + 1) % 3] }); set('bougainPlage', [], i + 5, w + 8, { y: 0, s: [1.5, 1.7, 0.9], c: BLOOM[(k + 1) % 4] }); if (k % 4 === 3) set('dogPlage', [], i + 6, w + 2.6, { y: Y, ry: 0.5, c: [0xc89058, 0x4a3a30][k % 2] });
    if (k % 3 === 0) body('walk', i + 2, w + 3, { y: Y, ry: 1.5708 }); });
  // pelicans on the rope posts, gulls' neighbours
  span(b0 + 6, b1 - 8, 22, i => set('pelicanPlage', [], i - i % 4 + b0 % 4, -(S[i].w + 0.7), { y: 1.35, s: 1.15, ry: 1.2, r: 0 }));

  // ---------- the pier ----------
  { const a = P(4) + 6, b = P(10) - 6; span(a, b, 11, (i, k) => { const s = S[i], [x, z] = off(i, -(s.w + 0.45)); if (z > -44) return; put('pelicanPlage', [], x, 3.5, z, hz(k, 41) * 6, 1.25); if (k % 3 === 1) { const [bx, bz] = off(i, -(s.w + 6)); put('lanchaPlage', [], bx, -0.6, bz, Math.atan2(-s.tz, s.tx) + 0.1, 1, PAINT[k % 7]); } });
    // the deck between the two lanes: café tables, fishermen, planters, an ice cart, buoys
    for (let k = 0; k < 7; k++) { const z = -62 - k * 9.5, sd = k % 2 ? 1 : -1; if (gap(515 + sd * 4, z) > 1.6) { put(k % 3 === 2 ? 'carritoPlage' : 'mesaPlage', [], 515 + sd * 4, 2.46, z, sd * 1.57, 1, PARTY[k % 3]); lone('stand', 515 + sd * 5, 2.46, z + 2, k); lone(k % 2 ? 'lady' : 'stand', 515 - sd * 3.6, 2.46, z + 1, k * 2); } put('macetaPlage', [[PINK, YELLOW, ORANGE][k % 3]], 515, 2.46, z + 4.4); }
    for (let k = 0; k < 8; k++) { const t = k * 0.785 + 0.3, x = 515 + Math.cos(t) * 8.6, z = -138 + Math.sin(t) * 8.6; if (gap(x, z) > 0.9) lone(['lady', 'stand', 'guitar', 'stand', 'walk', 'lady', 'stand', 'trumpet'][k], x, 2.46, z, Math.PI - t); } }

  // ---------- the street: bougainvillea and pots against the façades, dogs, the musicians, walkers in front of the shops ----------
  span(i12 - 24, i17 - 4, 5, (i, k) => { for (const sd of [-1, 1]) { const w = S[i].w; if (hz(k, sd + 90) < 0.45) set('bougainPlage', [], i, sd * (w + 2.35), { s: [0.9, 1.5 + hz(k, 91), 0.55], c: BLOOM[(k + sd + 4) % 4], r: 1.4 }); else if (hz(k, sd + 93) < 0.6) set('macetaPlage', [[PINK, YELLOW, ORANGE][k % 3]], i + 1, sd * (w + 1.9), { r: 1.2 }); if (k % 5 === (sd > 0 ? 1 : 3)) set('dogPlage', [], i + 2, sd * (w + 1.1), { ry: 1 + sd, c: [0xc89058, 0xf0e6d0, 0x5a4434][k % 3], r: 0.7 }); } });
  ['trumpet', 'guitar', 'guitar', 'trumpet', 'lady'].forEach((kind, k) => { const i = 484 + k; body(kind, i, -(S[i].w + 1.25), { c: kind === 'lady' ? PINK : 0x2a2a34, s: 1.05 }); });
  ['guitar', 'trumpet', 'lady', 'lady'].forEach((kind, k) => { const i = i17 + 6 + k; body(kind, i, S[i].w + 1.1, { c: kind === 'lady' ? [TEAL, YELLOW][k % 2] : 0x7a2a34 }); });
  // the way out of town: small cars parked along the kerb, neighbours, agaves
  span(i20 + 10, i21 + 14, 6, (i, k) => { for (const sd of [-1, 1]) { const w = S[i].w; if (hz(k, sd + 51) < 0.62) set('vochoPlage', [], i, sd * (w + 1.9), { c: PAINT[(k * 2 + sd + 7) % 7], r: 0.9, ry: k % 3 ? 0 : Math.PI }); else { body(k % 2 ? 'lady' : 'walk', i, sd * (w + 1.5)); set('motoPlage', [], i + 1, sd * (w + 2), { c: PAINT[k % 7], ry: 0.5, r: 0.9 }); } set('agavePlage', [], i + 3, sd * (w + 3.2), { s: 1.1, r: 1.5 }); } });

  // ---------- route 307: agaves, blossoms and tall grass on the verge, bus shelter, wayside chapels, a stopped car ----------
  const yv = (i, o) => { const s = S[i % N], y = Math.max(0, s.y); return Math.min(0, s.y) + y * Math.max(0, 1 - (o - 0.4) / (0.2 + 2.6 * y)) - 0.08; }; // height of the embankment o metres beyond the road
  span(i21 + 12, jz - 4, 3, (i, k) => { for (const sd of [-1, 1]) { const o = 1.7 + 1.4 * hz(k, sd + 61), q = hz(k, sd + 62), p = { y: yv(i, o), r: 1 }; if (q < 0.3) set('agavePlage', [], i, sd * (S[i].w + o), { ...p, s: 0.9 + 0.7 * hz(k, 63) }); else if (q < 0.55) set('hibiscusPlage', [], i, sd * (S[i].w + o), { ...p, s: 0.9 + 0.5 * hz(k, 64), c: BLOOM[k % 4] }); else if (q < 0.8) set('shrubPlage', [0], i, sd * (S[i].w + o), { ...p, s: [1, 0.8 + 0.5 * hz(k, 65), 1], c: [0xa8b454, 0x7ea044, 0xc0b060][k % 3] }); } });
  // fan palms in front of the wall of leaves: the crown of a coconut palm, its trunk buried
  span(i21 + 14, jz - 6, 7, (i, k) => { for (const sd of [-1, 1]) { const s = 0.42 + 0.16 * hz(k, sd + 71), o = 3 + 1.2 * hz(k, sd + 72); set('palmPlage', [k % 3, 0], i + (sd > 0 ? 3 : 0), sd * (S[i % N].w + o), { y: yv(i, o) + (1 + 0.9 * hz(k, 73)) - [9.6, 6.2, 12.2][k % 3] * s, s, r: 1 }); } });
  { const spot = (i, o, r, f) => { const [x, z] = off(i, o); clear(x, z, r); f(i, o); }, B = i21 + 20;
    spot(B, S[B].w + 3.4, 3.4, (i, o) => { set('paradaPlage', [], i, o, { c: 0xf0d8a8, y: yv(i, 3), r: 1 }); body('lady', i - 1, o - 1.6, { y: yv(i, 2) }); body('stand', i + 1, o - 1.5, { y: yv(i, 2) }); });
    for (const [i, sd] of [[P(23) + 2, -1], [P(24) - 4, 1]]) spot(i, sd * (S[i].w + 3), 2.4, (j, o) => set('nichoPlage', [], j, o, { y: yv(j, 3) - 0.3, s: 1.15, r: 1 }));
    spot(P(24) + 22, -(S[P(24) + 22].w + 2.6), 2.8, (i, o) => { set('vochoPlage', [], i, o, { c: 0x6aa8d8, y: yv(i, 2.6), r: 1 }); body('wave', i + 2, o, { y: yv(i, 2.6) }); }); }
  // the edge of the sascab before and after the cave: agaves and flowers on the lip of the cutting
  for (const [a, b] of [[jz - 2, tT - 10], [ix - 4, ix + 12]]) span(a, b, 3, (i, k) => { for (const sd of [-1, 1]) set(k % 2 ? 'agavePlage' : 'hibiscusPlage', [], i, sd * (S[i].w + 9 + 2 * hz(k, sd + 66)), { y: 0, s: 1.2, c: BLOOM[k % 4], r: 5 }); });

  // ---------- the lagoon: crocodiles in the open windows between the mangroves, pelicans on the piles, flowers at the hotels ----------
  const d0 = P(36) - 10; [[21, -1], [34, 1], [73, -1], [86, 1], [99, -1], [138, 1]].forEach(([k, sd], j) => { const i = (d0 + k) % N; set('crocPlage', [], i, sd * (S[i].w + 4.4 + 2 * hz(j, 71)), { y: -1.1, ry: hz(j, 72) - 0.5 + (j % 2 ? 0 : Math.PI), s: 1.25, r: 1.5 }); });
  span(ix + 18, P(42) - 8, 13, (i, k) => set('pelicanPlage', [], i, (k % 2 ? 1 : -1) * (S[i].w + 0.35), { y: S[i].y + 0.36, s: 1.1, r: 0, ry: 1 }));
  span(P(42) - 2, b0, 4, (i, k) => { for (const sd of [-1, 1]) { set('hibiscusPlage', [], i, sd * (S[i].w + 2.4), { y: 0, s: 1.05, c: BLOOM[(k + sd + 4) % 4], r: 1 }); if (k % 3 === 1) set('macetaPlage', [YELLOW], i + 1, sd * (S[i].w + 4.4), { y: 0 }); if (k % 4 === 2) body(k % 8 === 2 ? 'walk' : 'lady', i + 2, sd * (S[i].w + 1.8), { y: 0 }); } });
};
