// The places of "givre", in lap order, and what moves in its sky. Each place is a function of the context built by scenery-givre.js (set, spot, plant, lamp, smoke: see there); it may return a function tick(dt, now).
// Side -1 is the left of the road (outside of the loop), 1 the right; distances are metres beyond the road wall, positions are samples.
(function () {
  const P2 = Math.PI / 2;
  // ---------- the village: the start straight between two rows of chalets, the church on the left, the square and its fir on the right ----------
  const village = ({ set, spot, lamp, smoke, plant, pos, hsh, h, THREE, MAT, kit, S, N }) => {
    // [sample, side, width, depth, look, single storey, metres from the wall to the front]
    const chalet = ([i, sd, w, d, v, low, off]) => { const G = set('chaletGivre', i, sd, off + d / 2, { a: [w, d, v, low], ry: (hsh(i, sd) - 0.5) * 0.24, r: 10 }), H = (low ? 3.4 : 5.4) + w * 0.24; if (hsh(i, 5) < 0.75) smoke(G, -d * 0.18, H + 1.8, w * 0.16); return G; };
    [[1604, -1, 10, 11, 0, 0, 8], [1619, -1, 8, 9, 1, 1, 9], [1634, -1, 11, 11, 2, 0, 9], [9, -1, 9, 10, 3, 0, 8], [57, -1, 10, 10, 1, 0, 8], [73, -1, 8, 9, 2, 1, 9], [90, -1, 9, 10, 0, 0, 10], [110, -1, 8, 9, 3, 1, 12],
      [1608, 1, 9, 10, 3, 0, 8], [1623, 1, 10, 11, 1, 0, 9], [1638, 1, 8, 9, 0, 1, 8], [13, 1, 10, 11, 2, 0, 8], [54, 1, 9, 10, 0, 0, 8], [68, 1, 11, 11, 3, 0, 10], [84, 1, 8, 9, 2, 1, 9], [101, 1, 10, 10, 1, 0, 11],
      [1612, -1, 10, 10, 3, 0, 32], [1628, -1, 9, 10, 0, 0, 36], [2, -1, 10, 11, 1, 0, 33], [16, -1, 9, 9, 2, 1, 38], [66, -1, 11, 11, 3, 0, 34], [84, -1, 9, 10, 1, 0, 38], [1616, 1, 11, 11, 2, 0, 34], [1631, 1, 9, 10, 3, 0, 38], [5, 1, 10, 10, 0, 0, 36], [62, 1, 9, 10, 1, 0, 38], [78, 1, 10, 11, 2, 0, 35], [94, 1, 9, 10, 0, 0, 40], [30, 1, 11, 11, 1, 0, 44], [44, 1, 9, 10, 3, 0, 42], [22, 1, 10, 10, 2, 0, 38]].forEach(chalet);
    set('churchGivre', 34, -1, 20, { r: 16 }); for (const o of [-6, 6]) lamp(34 + o, -1, 7, 4, 0xffc070, 34, 1.2); // the church, floodlit from the foot of its tower
    // the square: the great fir with its baubles, snowmen, villagers, a sledge
    { const p = pos(33, 1, 15), cols = [0xff3a30, 0xffd040, 0x48a8ff, 0xff60d0, 0x50ff90], G = set('treeGivre', 33, 1, 15, { a: ['firB'], s: 1.7, r: 13 }), beads = new THREE.Group(); G.name = 'tree'; beads.position.copy(G.position); beads.name = 'beads'; kit.add(beads);
      cols.forEach((c, k) => { const m = h.mat('paint', { emis: 1, c }); for (let j = 0; j < 13; j++) { const t = (j * 5 + k) / 66, a = t * 38, r = 5.3 * (1 - t) ** 0.95 + 0.4; h.pose('boxMesh', m, beads, [Math.cos(a) * r, 2.6 + t * 14, Math.sin(a) * r], 0.42, 0.42, 0.42); } });
      const st = h.mat('paint', { emis: 1, c: 0xffe070 }); h.pose('boxMesh', st, beads, [0, 18.3, 0], 1.3, 0.4, 0.4); h.pose('boxMesh', st, beads, [0, 17.9, 0], 0.4, 1.3, 0.4); h.emis(33, p.x, p.y + 7, p.z, 0xffa060, 40, 1.3); }
    [[26, 1, 6.4, 0], [40, 1, 6, 1], [1640, -1, 5.5, 2], [65, -1, 6, 3], [97, -1, 6.5, 4], [1614, 1, 6, 1]].forEach(([i, sd, o, c]) => set('snowmanGivre', i, sd, o, { a: [c], s: 1.35, ry: hsh(i, 3) - 0.5 }));
    [[28, 1, 7, 0], [29.2, 1, 7.6, 1], [38, 1, 8, 2], [39, 1, 7, 3], [36, -1, 7, 4], [37, -1, 7.8, 0], [6, 1, 5.8, 1], [1626, -1, 5.6, 2], [61, 1, 5.8, 3], [80, -1, 5.8, 0]].forEach(([i, sd, o, c]) => set('villagerGivre', i, sd, o, { a: [0, c], ry: (hsh(i, 4) - 0.5) * 2.4 }));
    [[1628, 1, 6, 0], [30, 1, 6, 1], [77, 1, 6, 0], [1613, -1, 6, 1]].forEach(([i, sd, o, c]) => set('lugeGivre', i, sd, o, { a: [c], s: 1.25, ry: 1 + hsh(i, 1) }));
    [[1, -1, 6.5], [46, 1, 7], [60, -1, 7]].forEach(([i, sd, o]) => set('skisGivre', i, sd, o, {})); [[66, 1, 8], [1629, -1, 8], [104, -1, 8]].forEach(([i, sd, o]) => set('logstackGivre', i, sd, o, { a: [3.6, 4], s: 0.7, ry: P2 }));
    for (const [i0, n, sd, o] of [[1598, 3, -1, 7], [64, 3, -1, 7.5], [80, 4, -1, 7.5], [94, 5, 1, 8], [112, 6, 1, 8], [118, 6, -1, 8]]) for (let k = 0; k < n; k++) set('railGivre', i0 + k * 2, sd, o); // garden fences
    for (let i = -46, k = 0; i < 126; i += 13, k++) for (const sd of k & 1 ? [1] : [-1]) { set('lampGivre', i, sd, 1.9); lamp(i, sd, 1.2, 4.3, 0xffb868, 24, 1.15); }
    for (const [i, sd] of [[1604, -1], [9, -1], [13, 1], [57, -1], [68, 1], [90, -1], [1623, 1]]) lamp(i, sd, 7, 2.4, 0xffa850, 17, 1); // the glow of the windows on the snow
    const car = (i, sd, o, ry) => { const G = spot('car', i, sd, o, { ry }), auto = { carBody: MAT.snow, pane: h.mat('paneDark'), lightRed: h.mat('lightRed'), lightWhite: h.mat('lampObj'), chassis: h.mat('matGray'), wheelPart: h.mat('wheelPart'), tire: h.mat('tire') }; h.pose('carParked', auto, G); const d = new THREE.Mesh(h.geo('duneGivre', 0), MAT.snow); d.scale.set(3.4, 0.55, 1.9); d.position.y = 1.15; G.add(d); };
    for (const [i, sd, o, ry] of [[1611, 1, 7, P2], [47, -1, 8, 1.2], [76, 1, 8, P2]]) car(i, sd, o, ry);
    // the pass is closed: the barriers have been pushed onto the verge after the start, their orange light on
    for (const [i, o] of [[126, 5], [129, 5.6]]) { const G = spot('barrier', i, -1, o, { ry: 0.4 }); h.pose('barrierRail', { striping: h.mat('striping', { emis: 1 }), blinker: h.mat('blinker', { emis: 1 }) }, G); }
    [[1602, 1, 24], [1636, -1, 26], [20, -1, 7], [48, 1, 24], [50, -1, 26], [106, 1, 26], [120, 1, 14], [122, -1, 22], [88, 1, 24]].forEach(([i, sd, o]) => { const p = pos(i, sd, o); plant(hsh(i, 1) < 0.5 ? 'firA' : 'birch', p.x, p.z, 0.9); });
  };
  // ---------- the frozen cliff on the right, the waterfall in its middle; on the left the frozen brook and its birches ----------
  const cliff = ({ set, lamp, plant, pos, hsh, cliffH, CLIFF: [A, B, F], h }) => {
    for (let i = A, k = 0; i <= B; i += 5.2, k++) { if (Math.abs(i - F) < 5.5) continue; const m = hsh(k, 2) < 0.5 ? -1 : 1, e = Math.min(1, (i - A + 5) / 16, (B - i + 5) / 16); set('cliffGivre', i, 1, 4.4 + 1.6 * hsh(k, 3), { a: [k & 1], ry: Math.PI + (hsh(k, 5) - 0.5) * 0.2, dy: -0.8, s: [1.15, Math.max(0.3, cliffH(i) * e / 10.5), 1.12 * m] }); }
    [[A - 5, 9, 12, 8, 10, 1], [A - 1, 13, 13, 12, 10, 0], [B + 5, 9, 12, 8, 10, 2], [B + 1, 13, 13, 12, 10, 1]].forEach(([i, o, w, ht, d, v]) => set('cragGivre', i, 1, o, { a: [w, ht, d, v], ry: hsh(i, 1) * 6.28, dy: -1, r: 6 })); // shards leaning on both ends of the cliff, so that it does not stop on a flat side
    set('waterfallGivre', F, 1, 5.4, { ry: Math.PI, dy: -0.6, s: [1, 1.1, 1.06] }); for (const [d, y] of [[-6, 3], [6, 3], [0, 11]]) lamp(F + d, 1, 3.6, y, 0x9fd4ff, 22, 0.55);
    [[186, 6.5, 0], [226, 6.5, 1], [170, 6, 2], [243, 6, 0], [213, 5.6, 1]].forEach(([i, o, v]) => { const G = set('cragGivre', i, 1, o, { a: [3.6, 2.6, 3.4, v], ry: hsh(i, 1) * 6 }); G.position.y -= 0.2; });
    for (let k = 0; k < 16; k++) { const i = 150 + k * 7.4, p = pos(i, -1, 7 + 13 * hsh(k, 1)); plant(k % 4 === 3 ? 'firB' : k % 3 ? 'birch' : 'larch', p.x, p.z, 0.75 + 0.4 * hsh(k, 2)); if (k % 2) { const q = pos(i + 2, -1, 5.5 + 4 * hsh(k, 3)); plant('shrub', q.x, q.z, 1 + 0.5 * hsh(k, 4), 0); } }
    set('oratoryGivre', 148, -1, 5.4, { s: 1.25 }); lamp(148, -1, 3.5, 2.6, 0xffb050, 16, 1.2); set('iceHutGivre', 266, -1, 9, { a: [0x8a6248], s: 1.1 }); lamp(266, -1, 6.5, 1.8, 0xffb060, 13, 1);
  };
  // ---------- the larch pastures: hay barns on stilts, a farm, the log yard, reindeer behind their fence ----------
  const pastures = ({ set, lamp, smoke, plant, pos, hsh }) => {
    [[296, 1, 13, 0], [304, 1, 21, 1], [313, 1, 12, 1], [350, -1, 15, 0], [357, -1, 24, 1], [428, -1, 13, 1], [436, -1, 20, 0], [444, -1, 12, 0], [476, 1, 14, 1], [506, -1, 14, 0]].forEach(([i, sd, o, v]) => set('raccardGivre', i, sd, o, { a: [v], ry: (hsh(i, 2) - 0.5) * 0.9, s: 1.15, r: 6 }));
    { const G = set('chaletGivre', 396, 1, 17, { a: [13, 12, 3, 0], r: 13 }); smoke(G, -2.2, 10.2, 2.1, 1.3); set('chaletGivre', 383, 1, 20, { a: [8, 9, 1, 1], ry: 0.5, r: 9 }); lamp(396, 1, 8, 3, 0xffb060, 26, 1.3); lamp(388, 1, 7, 3, 0xffb060, 18, 1); set('snowmanGivre', 390, 1, 7, { a: [2], s: 1.35 }); set('villagerGivre', 401, 1, 7, { a: [0, 3] }); set('huskyGivre', 402, 1, 7.4, { s: 1.2 }); }
    // the log yard: stacks along the road, a loaded sledge, a lamp on its post
    [[326, -1, 8, 6, 5], [331, -1, 8.6, 5, 4], [336.5, -1, 8, 6, 5], [329, -1, 17, 6, 6]].forEach(([i, sd, o, L, n]) => set('logstackGivre', i, sd, o, { a: [L, n], ry: P2, r: 7 })); set('lugeGivre', 341, -1, 7, { a: [0], s: 2, ry: 1.3 }); set('villagerGivre', 342, -1, 9, { a: [0, 0], ry: 0.8 }); set('lampGivre', 333.6, -1, 4.6); lamp(333.6, -1, 3.8, 4.2, 0xffb868, 24, 1.2);
    for (let k = 0; k < 22; k++) set('railGivre', 408 + k * 2.02, 1, 6.6 + 0.4 * Math.sin(k), { ry: 0.05 * Math.sin(k * 2) }); for (let k = 0; k < 14; k++) set('railGivre', 278 + k * 2.02, 1, 7); // the reindeer paddock, the barns' meadow
    for (let k = 0; k < 11; k++) set('reindeerGivre', 410 + hsh(k, 1) * 38, 1, 9.5 + hsh(k, 2) * 16, { a: [hsh(k, 4) < 0.45 ? 1 : 0], ry: hsh(k, 3) * 6.28, s: 1.2 + 0.2 * hsh(k, 5) });
    for (let k = 0; k < 40; k++) { const i = 272 + k * 6.3, sd = k & 1 ? 1 : -1, p = pos(i + hsh(k, 6) * 4, sd, 7 + 9 * hsh(k, 7)); if (i > 404 && i < 456 && sd > 0) continue; plant(hsh(k, 8) < 0.62 ? 'larch' : 'birch', p.x, p.z, 0.8 + 0.4 * hsh(k, 9)); if (k % 3 === 0) { const q = pos(i + 4, -sd, 6 + 3 * hsh(k, 3)); plant(k % 2 ? 'shrub' : 'stump', q.x, q.z, 1.1 + 0.5 * hsh(k, 4), 0); } }
    set('oratoryGivre', 466, -1, 5.6, { s: 1.25 }); lamp(466, -1, 3.8, 2.6, 0xffb050, 16, 1.2);
  };
  // ---------- the switchbacks: rows of avalanche racks on the bare banks, crags at the hairpins, ibexes on their rock ----------
  const switchbacks = ({ set, spot, lamp, smoke, hsh, h }) => {
    const rack = (i, sd, o) => set('rackGivre', i, sd, o, { ry: (hsh(i, o) - 0.5) * 0.16, r: 5 });
    for (let i = 548; i < 596; i += 5.2) { rack(i, -1, 13); rack(i + 2.6, -1, 25); rack(i, -1, 38); } for (let i = 672; i < 724; i += 5.2) { rack(i, 1, 14); rack(i + 2.6, 1, 27); rack(i, 1, 41); } for (let i = 902; i < 960; i += 5.4) { rack(i, -1, 26); rack(i + 2.7, -1, 41); }
    // rock bastions on the outside of the two hairpins and between them
    [[606, 1, 13, 12, 13, 10, 1], [614, 1, 16, 14, 17, 12, 0], [623, 1, 13, 11, 12, 10, 2], [632, 1, 17, 14, 18, 13, 1], [641, 1, 13, 12, 11, 10, 0], [650, 1, 15, 12, 14, 11, 2], [736, -1, 13, 12, 13, 11, 0], [746, -1, 16, 14, 19, 12, 1], [757, -1, 13, 11, 12, 10, 2], [767, -1, 16, 14, 16, 12, 0], [778, -1, 13, 11, 11, 10, 1], [530, 1, 13, 10, 8, 9, 2], [690, -1, 12, 10, 6.5, 9, 0], [659, -1, 12, 9, 7, 8, 1]].forEach(([i, sd, o, w, ht, d, v]) => set('cragGivre', i, sd, o, { a: [w, ht, d, v], ry: hsh(i, 1) * 6.28, dy: -0.8, r: w * 0.5 }));
    [[690, -1, 12, 5.4], [659, -1, 12, 5.8], [530, 1, 13, 6.8]].forEach(([i, sd, o, dy], k) => { set('ibexGivre', i, sd, o, { dy: dy - 0.3, s: 1.7, ry: 0.7 - k * 0.8 }); }); [[694, -1, 9], [697, -1, 13], [664, -1, 9], [534, 1, 9]].forEach(([i, sd, o], k) => set('ibexGivre', i, sd, o, { s: 1.5, ry: k * 1.7 }));
    // the road-keeper's hut between the two hairpins, facing the racks
    { const G = set('chaletGivre', 722, -1, 14, { a: [8, 8, 1, 0], ry: 0.35, dy: 1.4, r: 9 }); smoke(G, -1.44, 9.1, 1.28); lamp(722, -1, 8, 4.4, 0xffb060, 24, 1.3); set('villagerGivre', 716, -1, 6.4, { a: [0, 0], ry: -0.5 }); set('logstackGivre', 712, -1, 8, { a: [3.6, 4], s: 0.8, ry: P2, r: 4 }); }
    // avalanche warning before each row, its lamp on
    for (const [i, sd] of [[538, -1], [666, 1]]) { const G = spot('warning', i, sd, 2.4, { ry: sd < 0 ? -P2 : P2 }); h.pose('signBlackIce', { pole: h.mat('steelMat'), plate: h.mat('written', { emis: 1 }, 128, 48, '#f0c020', '#1a1a1a', '▲ AVALANCHES', 20), fire: h.mat('blinker', { emis: 1 }) }, G, [0, 0.6, 0]); lamp(i, sd, 2, 4, 0xff9a30, 16, 1); }
    for (const i of [622, 758]) lamp(i, i < 700 ? 1 : -1, 4, 5, 0x9fb8ff, 34, 1); // the headlights of the bend catch the rock
  };
  // ---------- the pass: the refuge lit on the left, the sleigh in front of it, the weather mast; then the open snowfield ----------
  const pass = ({ set, lamp, smoke, pos, hsh, h, THREE, MAT, iR, marker, S, kit }) => {
    { const G = set('refugeGivre', iR, -1, 18, { r: 17 }); smoke(G, -1, 13.7, 5, 1.2); smoke(G, -1, 13.7, -3, 1.2); for (const o of [-5, 0, 5]) lamp(iR + o, -1, 7.5, 3.4, 0xffb060, 28, 1.3); }
    h.pose('signCol', { pole: h.mat('steelMat'), plate: h.mat('written', { emis: 1 }, 128, 42, '#1c3fa8', '#f4f8ff', 'COL DE L\'ECHINE · 1922 m', 10) }, marker(h, S[iR + 13]), [-(S[iR].w + 4), 0.3, 0]);
    set('mastGivre', iR + 24, 1, 6, { r: 3 }); set('mastGivre', iR + 12, -1, 21, {}); [[iR - 6, 5, 0], [iR - 4.6, 5.8, 3], [iR + 4, 5.4, 1]].forEach(([i, o, c]) => set('villagerGivre', i, -1, o, { a: [0, c], ry: (hsh(i, 1) - 0.5) * 2 })); set('skisGivre', iR - 2, -1, 7.4); set('skisGivre', iR + 2.4, -1, 7.4); set('snowmanGivre', iR + 7, -1, 7, { a: [1], s: 1.35 });
    // the dog team, waiting before the refuge
    set('lugeGivre', iR - 12, -1, 5.6, { a: [1], s: 1.5, ry: P2 }); for (let k = 0; k < 6; k++) set('huskyGivre', iR - 14.2 - (k >> 1) * 1, -1, 5.2 + (k & 1) * 0.9, { a: [[0x8a90a0, 0xd0d4de, 0x5a5e6a][k % 3]], ry: P2, s: 1.25 });
    // Father Christmas's sleigh, two reindeer in harness
    { const G = set('sleighGivre', iR + 17, -1, 6.4, { ry: P2, s: 1.25 }); G.add(new THREE.Mesh(h.geo('santaGivre'), MAT.nature)); G.children[1].position.set(0.15, 0.36, 0); for (const k of [-1, 1]) { const d = new THREE.Mesh(h.geo('reindeerGivre', 0), MAT.nature); d.position.set(3.7, 0, k * 0.62); G.add(d); h.pose('boxMesh', h.mat('lightRed', { emis: 1 }), G, [5.07, 1.42, k * 0.62], 0.1, 0.1, 0.1); h.pose('boxMesh', h.mat('matGray'), G, [2.6, 1.05, k * 0.62], 2.6, 0.06, 0.06); } G.position.y += 0.05; lamp(iR + 17, -1, 4, 3, 0xffc070, 18, 1); }
    // the snowfield behind the pass: a shelter hut, cairns of crags, a party on the move with its sledge
    set('raccardGivre', 1002, 1, 12, { a: [1], s: 1.15, ry: 0.3, r: 6 }); set('iceHutGivre', 968, 1, 9, { a: [0xc83a2a], s: 1.5, r: 5 }); lamp(968, 1, 6, 2.6, 0xffb060, 16, 1.1);
    [[978, 0], [980, 2], [982.4, 4], [985, 1]].forEach(([i, c]) => set('villagerGivre', i, 1, 6.6 + hsh(i, 1), { a: [0, c], ry: P2, s: 1.05 })); set('lugeGivre', 987, 1, 6.8, { a: [1], s: 1.4, ry: P2 });
    [[892, 1, 13, 9, 7, 8, 0], [912, 1, 12, 8, 9, 8, 1], [1012, -1, 13, 11, 12, 10, 1], [1022, -1, 17, 13, 15, 12, 0], [1034, -1, 13, 10, 9, 9, 2], [1040, 1, 13, 10, 11, 9, 1], [1052, 1, 15, 12, 14, 11, 0], [1064, -1, 13, 10, 12, 9, 1], [826, 1, 13, 9, 8, 8, 2], [812, -1, 12, 9, 8, 8, 0], [948, 1, 13, 10, 9, 9, 0]].forEach(([i, sd, o, w, ht, d, v]) => set('cragGivre', i, sd, o, { a: [w, ht, d, v], ry: hsh(i, 1) * 6.28, dy: -0.8, r: w * 0.5 }));
    [[912, 1, 12, 7.6], [1034, -1, 13, 7.6]].forEach(([i, sd, o, dy]) => set('ibexGivre', i, sd, o, { dy, s: 1.7, ry: 0.4 }));
  };
  // ---------- the gorge: two red arches carry the bridge; then the plough on its clearing and the ski slope, floodlit, its lift running, its groomer at work ----------
  const slope = ({ set, spot, lamp, pos, hsh, h, THREE, MAT, iG, nG, iN, g, S, keep }) => {
    const mid = iG + nG / 2, L = nG * 2 + 6; for (const sd of [-1, 1]) { const s = S[Math.round(mid)], p = pos(mid, sd, 0), q = pos(mid, sd, 1); let bulge = 0; for (let i = iG - 2; i <= iG + nG + 2; i++) { const c = S[i]; bulge = Math.max(bulge, (c.x - s.x) * (q.x - p.x) + (c.z - s.z) * (q.z - p.z) + c.w - s.w); } // the arch is straight, the bridge bends: it stands clear of the bend
      const G = set('archGivre', mid, sd, 2.1 + bulge, { a: [L, 14], y: s.y }); const a = S[iG], b = S[(iG + nG) % S.length], tilt = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)); G.rotation.order = 'YXZ'; G.rotation.x = sd > 0 ? -tilt : tilt; }
    for (const i of [iG + 6, mid, iG + nG - 6]) for (const sd of [-1, 1]) lamp(i, sd, 1.5, 0, 0xffa070, 24, 0).y = S[Math.round(i)].y + 4;
    { const G = set('ploughGivre', iN, 1, 4.6, { ry: P2 + 0.15 }); const s = S[iN]; G.position.y = Math.max(s.y - 0.1, G.position.y); h.emis(iN, G.position.x, s.y + 5, G.position.z, 0xff8a1a, 26, 1.1); slope.plough = G; }
    const gyro = new THREE.Group(); gyro.userData.dyn = 1; gyro.position.copy(slope.plough.position); gyro.rotation.y = slope.plough.rotation.y; h.scene.add(gyro); const blink = [-1, 1].map(sd => h.pose('boxMesh', h.mat('blinker', { emis: 1 }), gyro, [1.6, 3.6, sd * 0.7], 0.34, 0.3, 0.34)); // the beacon flashes: outside the static scenery merge
    // the lift: its line leaves at right angles to the road, uphill
    const iL = 1197, st = set('liftGivre', iL, -1, 15, { ry: Math.PI, r: 10 }), dirX = Math.cos(st.rotation.y), dirZ = -Math.sin(st.rotation.y), wheel = [st.position.x + dirX * 1.8, st.position.y + 4, st.position.z + dirZ * 1.8]; lamp(iL, -1, 7, 4, 0xffc070, 26, 1.3); lamp(iL, -1, 21, 4, 0xffc070, 22, 1.2);
    const T = [wheel]; for (let k = 0; k < 6; k++) { const G = set('liftPylonGivre', iL, -1, 34 + 48 * k, { ry: Math.PI, r: 5 }); T.push([G.position.x, G.position.y + 9.2, G.position.z]); }
    const nx = -dirZ, nz = dirX, path = sd => T.map(p => new THREE.Vector3(p[0] + nx * sd * 2.1, p[1], p[2] + nz * sd * 2.1)), up = path(1), down = path(-1).reverse(), loop = [...up, ...down], cable = h.mat('matGray');
    for (const l of [up, down]) for (let k = 0; k < l.length - 1; k++) { const c = new THREE.Group(); c.position.copy(l[k]).add(l[k + 1]).multiplyScalar(0.5); h.scene.add(c); c.lookAt(l[k + 1]); h.pose('boxMesh', cable, c, [0, 0, 0], 0.16, 0.16, l[k].distanceTo(l[k + 1])); }
    const seg = loop.map((p, k) => p.distanceTo(loop[(k + 1) % loop.length])), total = seg.reduce((a, b) => a + b, 0), n = 26, seats = new THREE.InstancedMesh(h.geo('liftSeatGivre'), h.mat('paintGivre', { side: THREE.DoubleSide, vertexColors: true }), n), o3 = new THREE.Object3D(); seats.userData.dyn = 1; seats.frustumCulled = false; h.scene.add(seats);
    // the piste: slalom gates, floodlights, snow guns, skiers; the groomer goes up and down beside the gates
    const iP = 1181; for (let k = 0; k < 9; k++) { const o = 20 + k * 21, i = iP + (k & 1 ? 2.4 : -2.4); for (const e of [-1.3, 1.3]) { const G = spot('gate', i + e, -1, o); h.pose('boxMesh', MAT.paint, G, [0, 0.9, 0], 0.12, 2.6, 0.12); h.pose('boxMesh', h.mat('paint', { emis: 1, c: k & 1 ? 0xe83a30 : 0x3a78f0 }), G, [0.02, 1.7, e * -0.55], 0.08, 0.8, 1.1); } }
    for (const [o, i] of [[12, 1173], [58, 1172], [108, 1172], [60, 1190.5], [160, 1190.5]]) { const G = spot('floodlight', i, -1, o); h.pose('boxMesh', MAT.paint, G, [0, 4.5, 0], 0.3, 11, 0.3); h.pose('boxMesh', h.mat('paint', { emis: 1, c: 0xfff2d0 }), G, [0, 10, 0], 0.5, 0.7, 2.2); lamp(i, -1, o, 8.5, 0xdce8ff, 46, 1.5); }
    [[1176, 14, 0], [1179, 11, 1], [1184, 12, 3], [1187, 30, 2], [1177, 48, 0], [1200, 8, 4], [1202, 9, 1]].forEach(([i, o, c]) => set('villagerGivre', i, -1, o, { a: [0, c], ry: hsh(i, 2) * 6 })); set('skisGivre', 1192, -1, 8); set('skisGivre', 1194, -1, 8); set('skisGivre', 1205, -1, 8.4); set('snowmanGivre', 1207, -1, 7, { a: [3], s: 1.35 });
    set('chaletGivre', 1214, -1, 16, { a: [10, 11, 2, 0], r: 11, ry: 0.1 }); lamp(1214, -1, 8, 3, 0xffb060, 22, 1.2); // the inn at the foot of the slope
    const gr = new THREE.Group(); gr.userData.dyn = 1; h.scene.add(gr); for (const [z, q] of Object.entries(SHAPES.groomerGivre())) gr.add(new THREE.Mesh(q, MAT[z])); const bk = h.pose('boxMesh', h.mat('blinker', { emis: 1 }), gr, [0.4, 3.35, 0], 0.4, 0.36, 0.4), beam = h.pose('boxMesh', h.mat('paint', { emis: 1, c: 0xfff2d0 }), gr, [1.9, 3.05, 0], 0.2, 0.24, 1.7); const ga = pos(1186.5, -1, 26), gb = pos(1186.5, -1, 190), gl = h.emis(1186, ga.x, ga.y + 4, ga.z, 0xffa040, 24, 1.2);
    return (dt, now) => { blink.forEach((m, k) => { m.visible = ((now / 260 | 0) + k) % 2 === 0; }); // the beacon: its two lights alternate
      for (let k = 0; k < n; k++) { let d = (now * 0.0024 + k * total / n) % total, j = 0; while (d > seg[j]) d -= seg[j++]; const a = loop[j], b = loop[(j + 1) % loop.length]; o3.position.lerpVectors(a, b, d / seg[j]); o3.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); o3.updateMatrix(); seats.setMatrixAt(k, o3.matrix); } seats.instanceMatrix.needsUpdate = true;
      const t = now * 0.000022 % 1, u = t < 0.5 ? t * 2 : 2 - t * 2, x = ga.x + (gb.x - ga.x) * u, z = ga.z + (gb.z - ga.z) * u, q = t < 0.5 ? 1 : -1, e = 3, ex = (gb.x - ga.x) / 164 * e * q, ez = (gb.z - ga.z) / 164 * e * q; gr.position.set(x, g.hAt(x, z), z); gr.rotation.set(0, Math.atan2(-ez, ex), Math.atan2(g.hAt(x + ex, z + ez) - g.hAt(x - ex, z - ez), 2 * e), 'YXZ'); bk.visible = (now / 300 | 0) % 2 === 0; gl.x = x; gl.y = gr.position.y + 4; gl.z = z; };
  };
  // ---------- the fir wood: the stave church in its clearing on the right, the woodcutters' cabin on the left, deer, lanterns, the owl ----------
  const wood = ({ set, lamp, smoke, plant, pos, hsh, h, MAT, owl, kit, THREE }) => {
    set('staveGivre', 1336, 1, 17, { r: 13, ry: -0.12 }); for (const [d, o] of [[-6, 7], [0, 6.5], [7, 8]]) lamp(1336 + d, 1, o, 3, 0xffa850, 28, 1.4); for (const i of [1326, 1331, 1341, 1346]) { set('lampGivre', i, 1, 4.6, { s: 0.8 }); }
    { const G = set('chaletGivre', 1394, -1, 13, { a: [8, 9, 1, 1], r: 10, ry: 0.2 }); smoke(G, -1.6, 6.6, 1.3); lamp(1394, -1, 7, 2.6, 0xffb060, 22, 1.3); set('logstackGivre', 1386, -1, 8, { a: [4.5, 4], ry: P2, r: 6 }); set('logstackGivre', 1401.5, -1, 9, { a: [4, 4], ry: P2, r: 6 }); set('lugeGivre', 1390, -1, 6, { a: [0], s: 1.6, ry: 1.2 }); set('villagerGivre', 1391.6, -1, 6.6, { a: [0, 3] }); }
    [[1290, 1, 7, 0], [1292.5, 1, 9, 1], [1295, 1, 7.4, 0], [1430, 1, 8, 0], [1433, 1, 10, 1], [1262, -1, 7.6, 0], [1264, -1, 9, 1]].forEach(([i, sd, o, gz], k) => { set('reindeerGivre', i, sd, o, { a: [gz, 1], s: 1.4, ry: k * 1.3 - 0.6 }); const p = pos(i, sd, o); plant('stump', pos(i + 2, sd, o - 1).x, pos(i + 2, sd, o - 1).z, 1, 0); lamp(i, sd, o - 2, 4, 0x9fb4ff, 14, 0.8); });
    for (let k = 0; k < 30; k++) { const p = pos(1240 + k * 7.4, k & 1 ? 1 : -1, 5.4 + 3 * hsh(k, 1)); plant(k % 3 ? 'shrub' : 'stump', p.x, p.z, 1 + 0.6 * hsh(k, 2), 0); }
    set('oratoryGivre', 1246, 1, 5.4, { s: 1.25 }); lamp(1246, 1, 3.6, 2.6, 0xffb050, 16, 1.2); set('oratoryGivre', 1452, -1, 5.4, { s: 1.25 }); lamp(1452, -1, 3.6, 2.6, 0xffb050, 16, 1.2);
    // the snowy owl, perched on a marker of the bare descent, turned toward the road and a little toward whoever arrives; enlarged: at its true size it would not be seen at 150 km/h
    const G = new THREE.Group(); G.position.set(...owl.slice(0, 3)); G.rotation.y = owl[3]; G.scale.setScalar(2); h.scene.add(G); G.add(new THREE.Mesh(h.geo('owlGivre'), MAT.nature), new THREE.Mesh(h.geo('owlEyesGivre'), h.mat('paint', { emis: 1, c: 0xffb020 })));
  };
  // ---------- the frozen lake: painted huts lit on the ice, fishermen at their holes, a landing stage, a boat caught in the ice, the Lapp camp on the shore ----------
  const lake = ({ set, lamp, smoke, hsh, LAKE, h, plant, pos }) => {
    const C = [0xc03a2c, 0x2e6a9a, 0xd8a030, 0x3a7a58, 0xe8e0d0, 0x8a3a5a], y = LAKE;
    [[1490, -1, 11, 0], [1499, -1, 24, 1], [1507, -1, 12, 2], [1517, -1, 32, 3], [1524, -1, 14, 4], [1534, -1, 25, 0], [1542, -1, 11, 1], [1553, -1, 19, 5], [1562, -1, 34, 2], [1571, -1, 13, 3], [1512, -1, 52, 5], [1532, -1, 56, 2], [1552, -1, 60, 4], [1494, 1, 12, 3], [1506, 1, 22, 0], [1518, 1, 12, 5], [1531, 1, 24, 2], [1541, 1, 12, 1], [1556, 1, 20, 4], [1569, 1, 12, 0]].forEach(([i, sd, o, c], k) => {
      const G = set('iceHutGivre', i, sd, o, { a: [C[c]], y, s: 1.35, ry: (hsh(k, 1) - 0.5) * 1.2 }); smoke(G, -0.7, 4, 0.5, 0.45); if (o < 30) lamp(i, sd, o - 3.6, 2, 0xffb058, 17, 1.2);
      if (k % 5 !== 3) { const a = set('iceHoleGivre', i + 3.4, sd, o - 2.5, { y, ry: hsh(k, 2) * 2 - 1, s: 1.25 }), v = set('villagerGivre', i + 3.4, sd, o - 2.5, { a: [1, k], y, s: 1.25 }); v.position.set(a.position.x - Math.cos(a.rotation.y) * 0.94, y - 0.02, a.position.z + Math.sin(a.rotation.y) * 0.94); v.rotation.y = a.rotation.y; } });
    [[1502, -1, 15, 0], [1546, -1, 15, 1], [1525, 1, 16, 1], [1560, -1, 12, 0]].forEach(([i, sd, o, c]) => set('lugeGivre', i, sd, o, { a: [c], y, s: 1.4, ry: hsh(i, 1) * 6 })); [[1514, -1, 8.6, 2], [1530, 1, 8.8, 4], [1549, 1, 9, 1]].forEach(([i, sd, o, c]) => set('villagerGivre', i, sd, o, { a: [0, c], y, s: 1.1, ry: hsh(i, 3) * 3 - 1.5 }));
    set('stageGivre', 1587, -1, 17, { y: y - 0.1, s: 1.3, ry: P2 + 0.5 }); lamp(1587, -1, 16, 4, 0xffb868, 22, 1.2); set('boatGivre', 1580, -1, 13, { y, s: 1.4, ry: 0.7 }); set('boatGivre', 1583, -1, 24, { y, s: 1.4, ry: 2.2 }); set('huskyGivre', 1511.4, -1, 10, { y, s: 1.2 });
    [[1500, -1, 5.8, 0], [1536, 1, 6, 1], [1565, -1, 6, 2], [1482, 1, 9, 0], [1577, 1, 8, 1]].forEach(([i, sd, o, v]) => set('cragGivre', i, sd, o, { a: [2.6, 1.5, 2.2, v], y: y - 0.2, ry: hsh(i, 1) * 6 })); // blocks of ice and rock pushed up by the frost
    // the camp on the shore, its fires lit, reindeer around it
    [[1463, -1, 13], [1468, -1, 22], [1457, -1, 24], [1466, 1, 15]].forEach(([i, sd, o], k) => { const G = set('kotaGivre', i, sd, o, { s: 1.15, dy: -0.2, r: 6 }); smoke(G, 0, 5.6, 0, 0.8); lamp(i, sd, o - 4.5, 2, 0xff9040, 20, 1.4); }); for (let k = 0; k < 6; k++) set('reindeerGivre', 1458 + hsh(k, 1) * 13, k & 1 ? 1 : -1, 7 + hsh(k, 2) * 5, { a: [k % 3 ? 0 : 1], s: 1.25, ry: hsh(k, 3) * 6 }); set('lugeGivre', 1470, -1, 8, { a: [1], s: 1.5, ry: 1 });
  };
  // ---------- the sky: smoke of the chimneys, the sleigh in flight, the northern lights ----------
  const sky = ({ h, THREE, S, N, MAT, hsh }, SMOKE) => {
    const n = 7, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 0), h.mat('paint', { c: 0x9aa8cc, transparent: true, opacity: 0.34, depthWrite: false }), SMOKE.length * n), o = new THREE.Object3D(); puffs.userData.dyn = 1; puffs.frustumCulled = false; h.scene.add(puffs);
    let cx = 0, cz = 0, rx = 0, ym = -1e9; for (const s of S) { cx += s.x / N; cz += s.z / N; ym = Math.max(ym, s.y); } for (const s of S) rx = Math.max(rx, Math.hypot(s.x - cx, s.z - cz));
    // Father Christmas in flight: four pairs of reindeer, circling over the pass
    const vol = new THREE.Group(); vol.userData.dyn = 1; h.scene.add(vol); const add = (g, x, y, z) => { const m = new THREE.Mesh(g, MAT.nature); m.position.set(x, y, z); vol.add(m); return m; }; add(h.geo('sleighGivre'), -6, 0, 0); add(h.geo('santaGivre'), -5.85, 0.36, 0); const deer = h.geo('reindeerGivre', 0); for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) add(deer, -2.4 + k * 2.6, 0, sd * 0.62); for (const sd of [-1, 1]) h.pose('boxMesh', h.mat('matGray'), vol, [0.2, 1.1, sd * 0.45], 11, 0.05, 0.05); h.pose('boxMesh', h.mat('lightRed', { emis: 1 }), vol, [6.72, 1.42, 0.62], 0.16, 0.16, 0.16); PLACERS.weld(h, vol); // one pass per material for the whole team
    // two curtains of light rippling high in the sky, to the north, behind the peaks
    const curtains = [['#40ffa0', 1350, 2.2, 3.9, 560, 520], ['#b060ff', 1550, 2.7, 4.4, 640, 380]].map(([c, r0, a0, a1, y0, ht]) => {
      const n = 90, pos = new Float32Array((n + 1) * 6), uv = [], idx = [];
      for (let k = 0; k <= n; k++) { uv.push(k / 6, 0, k / 6, 1); if (k < n) idx.push(2 * k, 2 * k + 2, 2 * k + 1, 2 * k + 1, 2 * k + 2, 2 * k + 3); }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: (n + 1) * 2 }, (_, j) => Array(3).fill(Math.min(1, (j >> 1) / 14, (n - (j >> 1)) / 14))).flat(), 3)); // both ends die away
      const m = new THREE.Mesh(ge, h.mat('gradient', { emis: 1, transparent: true, opacity: 0.7, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }, c, true));
      m.userData.dyn = 1; m.frustumCulled = false; h.scene.add(m); return { m, pos, n, r0, a0, a1, y0, ht };
    });
    return (dt, now) => {
      SMOKE.forEach(([x, y, z, s], j) => { for (let k = 0; k < n; k++) { const t = (now * 0.00011 + k / n + hsh(j, 1)) % 1; o.position.set(x + t * t * 7 * s + Math.sin(k * 2 + j) * 0.3, y + t * 8 * s, z + t * 3 * s + Math.cos(k * 3 + j) * 0.3); o.scale.setScalar(s * (0.45 + 2.6 * t) * Math.min(1, (1 - t) * 3)); o.rotation.set(k, j + t, 0); o.updateMatrix(); puffs.setMatrixAt(j * n + k, o.matrix); } }); puffs.instanceMatrix.needsUpdate = true;
      const a = now * 0.00012, R = rx * 0.75, [x, z] = [cx + Math.cos(a) * R, cz + Math.sin(a) * R];
      vol.position.set(x, ym + 45 + Math.sin(now * 0.002) * 3, z); vol.rotation.y = -a - P2; // local X along the tangent of the circle, direction of travel
      for (const q of curtains) { for (let k = 0; k <= q.n; k++) { const t = q.a0 + (q.a1 - q.a0) * k / q.n, r = q.r0 + 90 * Math.sin(k * 0.21 + now * 0.0005) + 40 * Math.sin(k * 0.07 - now * 0.0003), px = cx + Math.cos(t) * r, pz = cz + Math.sin(t) * r;
        q.pos.set([px, q.y0, pz, px, q.y0 + q.ht * (0.8 + 0.2 * Math.sin(k * 0.3 + now * 0.001)), pz], k * 6); }
        q.m.geometry.attributes.position.needsUpdate = true; q.m.material.opacity = 0.55 + 0.2 * Math.sin(now * 0.0007 + q.r0); }
    };
  };
  window.GIVRE = { places: [village, cliff, pastures, switchbacks, pass, slope, wood, lake], sky };
})();
