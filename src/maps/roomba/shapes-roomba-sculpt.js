// Everything one can name in the villa of "roomba", sculpted by tools/blender/roomba.py (ROOMBA_MODELS, in shapes-roomba-blender.js) and put together here: a sofa from its seats, a planter from its tufts, a lamp from its rod and its shade.
// w, h, d = the envelope the plan reserves (plan-roomba.js): the model is stretched to it. ROOMBA.sculpt also gives the scenery the loose pieces (toys, skittles, stairs).
(function () {
  const { K, C, TILE } = ROOMBA, PI = Math.PI, HUNG = /^(globe|rod|rose|shade|sconce|frame|round|wave|clock|mirrorBall|headboard|beads|macrame|towels)/, LIFT = 6; // HUNG: drawn LIFT metres up in Blender, clear of the shadow of the floor
  // draw(add) places models: add(name, x, y, z, { rx, ry, rz, s: number or [x, y, z], c1: colour that replaces the zone "#c1" }). k = metres of the game per metre of the model
  const sculpt = (draw, k = K) => {
    const acc = {}, m4 = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), N3 = new THREE.Matrix3(), col = new THREE.Color();
    draw((name, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, ...tint } = {}) => { const model = ROOMBA_MODELS[name], S = s.length ? s : [s, s, s], up = HUNG.test(name) ? LIFT : 0;
      m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...S)); N3.getNormalMatrix(m4);
      const tile = Object.fromEntries(Object.keys(model.z).map(q => [q, (TILE[q.split('#')[0]] || 16) / k / Math.max(...S)])); // the drawing keeps its size on a stretched model
      for (const [zone, g] of Object.entries(SHAPES.sculpt(model, { s: [0.1, 0.1, 0.1], tile }))) { const [mat, c] = zone.split('#'), o = acc[mat] || (acc[mat] = { P: [], N: [], U: [], C: [] }), { position: p, normal: q, uv, color } = g.attributes; tint[c] === undefined ? col.set('#' + c) : col.set(tint[c]);
        for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) - up, p.getZ(i)).applyMatrix4(m4); n.fromBufferAttribute(q, i).applyMatrix3(N3).normalize(); const l = mat === 'lit' || mat === 'glass' ? 1 : color.getX(i); o.P.push(v.x * k, v.y * k, v.z * k); o.N.push(n.x, n.y, n.z); o.C.push(col.r * l, col.g * l, col.b * l);
          mat === 'chrome' ? o.U.push(0.5, Math.max(0, Math.min(1, 0.5 + n.y * 0.46 + (((v.y % 0.11) + 0.11) % 0.11) * 0.5))) : o.U.push(uv.getX(i), uv.getY(i)); } } });
    return Object.fromEntries(Object.entries(acc).map(([z, o]) => { const g = new THREE.BufferGeometry(); for (const [name, A, s] of [['position', o.P, 3], ['normal', o.N, 3], ['uv', o.U, 2], ['color', o.C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(A, s)); g.userData.shadows = z !== 'lit' && z !== 'glass'; return [z, g]; }));
  };
  const one = (name, o) => sculpt(add => add(name, 0, 0, 0, o));
  const fit = (name, W, H, D) => (w = W, h = H, d = D, c1) => one(name, { s: [w / W, h / H, d / D], c1: c1 === undefined ? C.burnt : c1 }); // a model of W x H x D stretched to its envelope
  const rod = (add, x, l, r = 0) => { add('rose', x); add('rod', x, 0, 0, { s: [1, l - r, 1] }); };
  const PICTURES = [[C.cream, C.orange, C.burgundy, C.mustard], [C.burgundy, C.orange, C.cream, C.mustard], [C.mustard, C.burgundy, C.cream, C.orange], [C.olive, C.mustard, C.orange, C.cream], [C.orange, C.cream, C.dark, C.mustard], [C.cream, C.green, C.orange, C.dark]];

  Object.assign(ROOMBA, { sculpt });
  Object.assign(SHAPES, {
    vacuumRoomba: () => sculpt(add => add('vacuum'), 1), // the car of the player, in metres of the game, front towards +X
    // ---------- lounge, dining room ----------
    // n deep seats side by side, c1 and c2 alternate; back = 0: seats alone, the road runs over them
    sofaRoomba: (w = 3.8, h = 0.72, d = 0.9, c1, c2, back = 1) => sculpt(add => { if (!back) return add('seatFlat', 0, 0, 0, { s: [w / 1.3, h / 0.44, d / 0.88], c1: C.orange }); const n = Math.max(1, Math.round(w / 0.95)), l = w / n;
      for (let i = 0; i < n; i++) { const x = -w / 2 + l * (i + 0.5); add('seat', x, 0, 0, { s: [l / 0.95, h / 0.72, d / 0.9], c1: i & 1 ? c2 || C.burnt : c1 || C.orange }); if (i % 2 === 0) add('cushion', x - l * 0.2, 0.37 * h / 0.72, -d / 2 + 0.36, { rx: -0.28, rz: 0.12, c1: [C.mustard, C.olive, C.cream][i / 2 % 3] }); } }),
    coffeeTableRoomba: (...a) => fit('coffeeTable', 1.6, 0.48, 1)(...a), trayRoomba: () => one('tray'), consoleRoomba: (w = 2.4, h = 0.84, d = 0.65) => w > 2 ? fit('console24', 2.4, 0.84, 0.65)(w, h, d) : fit('console15', 1.5, 0.9, 0.6)(w, h, d),
    diningTableRoomba: () => one('diningTable'), tablewareRoomba: () => one('tableware'), tulipRoomba: (w, h, d, c = C.orange) => fit('tulip', 0.6, 0.92, 0.6)(w, h, d, c), sideboardRoomba: (...a) => fit('sideboard', 3.6, 0.86, 0.55)(...a), onSideboardRoomba: () => one('onSideboard'),
    // ---------- kitchen, rooms seen in passing ----------
    islandRoomba: (...a) => fit('island', 2.15, 0.9, 0.93)(...a), onIslandRoomba: () => one('onIsland'), counterRoomba: (w, h, d, mode = 'sink') => one(mode === 'hob' ? 'counterHob' : 'counterSink'), fridgeRoomba: (...a) => fit('fridge', 0.9, 2, 0.75)(...a),
    wardrobeRoomba: (w = 1.3, h = 2, d = 0.55, n = 2, c = C.cream) => n > 2 ? fit('wardrobe16', 1.6, 1.9, 0.55)(w, h, d, c) : fit('wardrobe13', 1.3, 2, 0.55)(w, h, d, c), deskRoomba: (...a) => fit('desk', 2, 0.76, 1)(...a), shelvesRoomba: (w = 3.4) => one(w > 2 ? 'shelves34' : 'shelves85'), washerRoomba: (...a) => fit('washer', 1.5, 0.92, 0.9)(...a), toiletRoomba: (...a) => fit('toilet', 0.65, 0.82, 0.68)(...a),
    // ---------- upper floor ----------
    bedRoomba: (...a) => fit('bed', 2.55, 0.42, 2.55)(...a), nightstandRoomba: (...a) => fit('nightstand', 0.65, 0.5, 0.65)(...a), armchairRoomba: (...a) => fit('armchair', 0.8, 0.9, 0.8)(...a), billiardRoomba: (...a) => fit('billiard', 2.1, 0.8, 1.15)(...a), hifiRoomba: (...a) => fit('hifi', 1.95, 0.9, 0.65)(...a), barRoomba: (...a) => fit('bar', 1.25, 0.9, 0.6)(...a), benchRoomba: (...a) => fit('bench', 2.6, 0.37, 1.3)(...a),
    dresserRoomba: () => one('dresser'), ballChairRoomba: () => one('ballChair', { c1: C.orange }), tvRoomba: () => one('tv'), arcLampRoomba: () => one('arcLamp'), headboardRoomba: () => one('headboard'),
    tubRoomba: (...a) => fit('tub', 1.9, 0.81, 1.9)(...a), showerRoomba: (...a) => fit('shower', 1, 2.2, 1)(...a), basinsRoomba: () => one('basins'), hamperRoomba: (...a) => fit('hamper', 0.5, 0.6, 0.5)(...a), towelsRoomba: () => one('towels'), beadsRoomba: () => one('beads'),
    fireplaceRoomba: (...a) => fit('fireplace', 1.4, 2.64, 1.4)(...a), pianoRoomba: () => one('piano'), macrameRoomba: () => one('macrame'), rugRoomba: (w = 2, d = 2, c1 = C.orange) => one('rug', { s: [w / 2, 1, d / 2], c1 }),
    jukeboxRoomba: () => one('jukebox'), catTreeRoomba: () => one('catTree'), catBasketRoomba: () => one('catBasket'),
    // ---------- lamps, pictures, curtains ----------
    // hung l metres under the ceiling, their origin
    globeRoomba: (l = 0.9, r = 0.16) => sculpt(add => { rod(add, 0, l, r); add('globe', 0, -l, 0, { s: r / 0.16 }); }),
    shadesRoomba: (n = 3, d = 0.8, l = 1.1, c1 = C.orange, r = 0.27) => sculpt(add => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d; rod(add, x, l, r); add('shade', x, -l, 0, { s: r / 0.3, c1 }); } }),
    sconceRoomba: () => one('sconce'), clockRoomba: () => one('clock'), curtainRoomba: (w = 1, h = 4.95, c) => fit('curtain', 1, 4.95, 1)(w, h, 1, c),
    // framed print, back at z = 0, hung by its centre: v = one of six drawings of rounds and waves
    printRoomba: (w = 1.2, h = 0.9, v = 0) => sculpt(add => { const P = PICTURES[v % 6], m = Math.min(w, h), round = (c1, r, x, y, i) => add('round', x, y, 0.04 + i * 0.006, { s: [r, r, 0.12], c1 }); add('frame', 0, 0, 0, { s: [w / 1.3, h / 1.05, 1], c1: P[0] });
      if (v % 3 === 0) [0.34, 0.25, 0.15].forEach((r, i) => round(P[i + 1], m * r, -w * 0.08 + i * m * 0.05, m * 0.03 * i, i));
      else if (v % 3 === 1) [-1, 0, 1].forEach(i => { const y = m * 0.14 * (i & 1 ? 1 : -1); round(P[1 + (i + 1) % 3], m * 0.2, i * w * 0.27, y, 0); round(P[1 + (i + 2) % 3], m * 0.1, i * w * 0.27, y, 1); });
      else [0, 1, 2].forEach(i => add('wave', 0, h * (0.22 - i * 0.22), 0.042 + i * 0.003, { s: [w - 0.12, h * 0.17, 1], c1: P[i + 1] })); }),
    // ---------- green ----------
    plantRoomba: (w = 0.75, h = 1.3, d = 0.75, s = 0) => s & 1 ? fit('plant0', 0.75, 1.3, 0.75)(w, h, d) : fit('plant' + (s ? 1 : 0), s ? 0.7 : 0.75, s ? 1.2 : 1.3, s ? 0.7 : 0.75)(w, h, d),
    planterRoomba: (w = 2.6, h = 0.42, d = 0.32) => sculpt(add => { const l = w > 1.7 ? 2.4 : 1.2, t = h - 0.14, n = Math.max(2, Math.round(w / 0.27)); add('trough' + l * 100, 0, 0, 0, { s: [w / l, t / 0.288, d / 0.32] }); for (let i = 0; i < n; i++) add('tuft' + [0, 1, 2, 1][i & 3], -w / 2 + 0.13 + i * (w - 0.26) / (n - 1), t * 0.94, 0, { ry: i * 2.4, s: 0.85 + 0.2 * ((i * 7 + n) % 5) / 4 }); }),
    hedgeRoomba: (...a) => fit('hedge', 6.4, 1.3, 1.2)(...a), pineRoomba: (h = 8, s = 0) => one('pine' + (s & 1), { ry: s * 1.7, s: h / 9 }),
    // ---------- small things ----------
    cratesRoomba: (w = 1.4, h = 0.34, d = 0.34) => sculpt(add => { const n = Math.max(1, Math.round(w / 0.36)), l = w / n; for (let i = 0; i < n; i++) add('crate', -w / 2 + l * (i + 0.5), 0, 0, { ry: i & 1 ? PI : 0, s: [l / 0.34, h / 0.34, d / 0.34], c1: i & 1 ? C.mustard : C.burnt }); }),
    poufRoomba: (w, h, d, c = C.mustard) => fit('pouf', 0.5, 0.3, 0.5)(w, h, d, c), binRoomba: (...a) => fit('bin', 0.34, 0.62, 0.34)(...a),
  });
})();
