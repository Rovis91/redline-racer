// Scenery placement for "rome" (Panem et Circenses), the playable blockout: terrain, Tiber, road and its low walls, then every volume as a plain box at its final size with its name above it. Phase 3 fills each footprint.
// Two frames: the world, and the plan of the city (u along the circus to the south-east, n to the north-east), in which the monuments are given, like the control points of the layout (maps.js).
(function () {
  const { near, terrain, marker, edgePt } = PLACERS;
  const CU = 0.85, SU = 0.527, xz = (u, n) => [CU * u + SU * n, SU * u - CU * n], AXIS = -Math.atan2(SU, CU); // AXIS: rotation of a block whose local X runs along u
  const TIBER = [[-560, 640], [-590, 480], [-594, 400], [-612, 260], [-562, 120], [-482, 40], [-400, -35], [-320, -130], [-300, -420]].map(p => xz(...p)), RIVER = -5.5, BED = 34; // BED: half-width of the river, m
  const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const TRAVERTINE = 0xd6c6a2, MARBLE = 0xeae2d0, BRICK = 0xb06a48, OCHRE = 0xc88d50, PLASTER = 0xdcae7c, TILE = 0x9c4a34, GREEN = 0x6f7d4a, GRANITE = 0xb87a66, GOLD = 0xd9a83a, ROCK = 0x9c8a6a;
  const toRiver = (x, z) => { let m = 1e9; for (let i = 1; i < TIBER.length; i++) { const [ax, az] = TIBER[i - 1], [bx, bz] = TIBER[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; };

  Object.assign(SCENERY, {
    rome(h) {
      const { THREE, S, N, T, M } = h, DS = { side: THREE.DoubleSide }, Z = k => near(h, M.pts[k][0], M.pts[k][1]); // Z: track sample of a control point
      const zone = { palatine: Z(11), forum: Z(21), colosseum: Z(26), subura: Z(33), trajan: Z(41), campus: Z(44), pons: Z(50), gardens: Z(52), island: Z(58), port: Z(61), boarium: Z(66) };

      // ---------- ground, river, road ----------
      const isle = (x, z) => { const u = CU * x + SU * z, n = SU * x - CU * z, a = (u + 405) * 0.83 - (n + 32) * 0.56, b = (u + 405) * 0.56 + (n + 32) * 0.83; return (a / 62) ** 2 + (b / 17) ** 2; }; // Tiber Island: under 1 inside, along the stream
      const g = terrain(h, { stepSec: 6, margin: 380, mat: h.mat('paint', { c: 0xb79d74 }), hollow: (x, z, y) => { const d = toRiver(x, z); if (d > BED + 14) return 0; const cut = ss((BED + 6 - d) / 10), k = isle(x, z); return (y - RIVER + 4) * cut * ss((k - 1) / 0.5); } });
      { const p = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), h.mat('paint', { c: 0xa99470 })); p.rotation.x = -Math.PI / 2; p.position.y = RIVER - 6; h.scene.add(p); }
      h.water(RIVER, { size: [900, 1500], x: -420, z: -250, depth: 5, clarity: 1.2, shallow: 0x8a8a5a, deep: 0x4a5236, wind: [0.4, 0.5], foam: 0.1 });
      const flat = { ...DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, sand = h.mat('shoulder', flat, '#c9ab78', '#b0905e', '#d8bd8c', '#e0c898'), paving = h.mat('roadway', flat, ...h.TH.road);
      const wide = (a, b, m, vLen) => h.ribbon(a, (b - a + N) % N, s => -s.a, 0.01, s => s.a, 0.01, m, vLen); // the road at its real width
      wide(0, zone.palatine, sand, 6); wide(zone.palatine, zone.gardens, paving, 32); wide(zone.gardens, zone.island, sand, 6); wide(zone.island, N, paving, 32);
      const parapet = h.mat('capWall', DS, '#e6d9b8', '#b98a5e', '#7c5a3c'); for (const sd of [-1, 1]) h.guardM(sd, 0, N, s => sd * roadEdge(s, sd), 1.05, s => sd * roadEdge(s, sd), -2.2, parapet); // what stops the car is always this low wall

      // ---------- volumes ----------
      const put = []; // footprints already taken: [x, z, half-width, half-depth, cos, sin]
      const free = (x, z, w, d, ry) => { const c = Math.cos(ry), sn = Math.sin(ry);
        for (let a = -w / 2; a <= w / 2 + 0.1; a += w / Math.max(2, Math.ceil(w / 5))) for (let b = -d / 2; b <= d / 2 + 0.1; b += d / Math.max(2, Math.ceil(d / 5))) { const px = x + a * c + b * sn, pz = z - a * sn + b * c, s = S[near(h, px, pz)];
          if (Math.hypot(px - s.x, pz - s.z) < Math.max(roadEdge(s, 1), roadEdge(s, -1)) + 1.2 || toRiver(px, pz) < BED + 8) return false;
          for (const [X, Zz, hw, hd, C, Sn] of put) { const dx = px - X, dz = pz - Zz; if (Math.abs(dx * C - dz * Sn) < hw && Math.abs(dx * Sn + dz * C) < hd) return false; } } return true; };
      const take = (x, z, w, d, ry) => put.push([x, z, w / 2, d / 2, Math.cos(ry), Math.sin(ry)]);
      const lots = new Map(), plain = (c, w, ht, d, x, y, z, ry) => { const m = h.pose('boxMesh', h.mat('paint', { c }), h.scene, [x, y + ht / 2, z], w, ht, d); m.rotation.y = ry; m.updateMatrix(); lots.set(c, [...(lots.get(c) || []), m]); };
      const sign = (label, x, y, z, w = Math.max(12, label.length * 1.8)) => { const s = S[near(h, x, z)], b = new THREE.Mesh(new THREE.BoxGeometry(w, w / 4, 0.1), h.mat('written', { emis: 1 }, 256, 64, '#16202a', '#ffffff', label, 40)); b.position.set(x, y + w / 8 + 0.5, z); b.rotation.y = Math.atan2(-s.tx, -s.tz); h.scene.add(b); }; // the name of a block, readable from both sides
      const block = (h, label, c, w, ht, d, x, y, z, ry) => { plain(c, w, ht, d, x, y, z, ry); sign(label, x, y + ht, z); };
      const FOOT = 3; // blocks go this deep into the ground: no gap on a slope
      const vol = (label, c, w, ht, d, u, n, turn = 0, y) => { const [x, z] = xz(u, n), ry = AXIS + turn, y0 = y ?? g.hAt(x, z); take(x, z, w, d, ry); if (label) block(h, label, c, w, ht + FOOT, d, x, y0 - FOOT, z, ry); else plain(c, w, ht + FOOT, d, x, y0 - FOOT, z, ry); };
      const drum = (label, c, r, ht, u, n, y) => { const [x, z] = xz(u, n), y0 = y ?? g.hAt(x, z), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ht + FOOT, 32), h.mat('paint', { c })); m.position.set(x, y0 + (ht - FOOT) / 2, z); h.scene.add(m); take(x, z, r * 1.8, r * 1.8, 0); sign(label, x, y0 + ht, z); };
      // a gate over the road at sample i: two piers outside the walls and a lintel; clear height ht
      const gate = (label, c, i, ht, top, deep, side = 9) => { const s = S[i], G = marker(h, s), m = h.mat('paint', { c }), L = roadEdge(s, -1) + 0.6, R = roadEdge(s, 1) + 0.6; h.pose('boxMesh', m, G, [R + side / 2, (ht + top) / 2 - 1.5, 0], side, ht + top + 3, deep); h.pose('boxMesh', m, G, [-L - side / 2, (ht + top) / 2 - 1.5, 0], side, ht + top + 3, deep); h.pose('boxMesh', m, G, [(R - L) / 2, ht + top / 2, 0], L + R, top, deep);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(label.length * 1.7, label.length * 0.42), h.mat('written', { emis: 1, side: THREE.DoubleSide }, 256, 64, '#16202a', '#ffffff', label, 40)); b.position.set((R - L) / 2, ht + top / 2, deep / 2 + 0.3); G.add(b); take(s.x, s.z, L + R + 2 * side, deep, h.across(s)); };
      // a street front: blocks one after the other along the road from sample a to b on side sd, `off` metres behind the wall, wherever the ground is free; names is read in turn, once per name
      const row = (a, b, sd, off, { w = 16, d = 14, ht = [16, 24], gap = 1.5, cols = [PLASTER, OCHRE, BRICK], names = [] }) => { let k = 0; for (let i = a; (b - i + N) % N < N / 2 && i !== b;) { const s = S[i % N], r = Math.sin((i % N) * 12.9898 + sd) * 43758.5453, q = r - Math.floor(r), W1 = w * (0.8 + 0.4 * q), H1 = ht[0] + (ht[1] - ht[0]) * (q * 7 % 1), [x, z] = edgePt(s, sd, roadEdge(s, sd) + off + d / 2), ry = Math.atan2(-s.tz, s.tx);
          if (free(x, z, W1, d, ry)) { take(x, z, W1, d, ry); const c = cols[k % cols.length], label = names[k]; if (label) block(h, label, c, W1, H1 + FOOT, d, x, g.hAt(x, z) - FOOT, z, ry); else plain(c, W1, H1 + FOOT, d, x, g.hAt(x, z) - FOOT, z, ry); k++; i += Math.max(1, Math.round((W1 + gap) / 2)); } else i += 3; if (i - a > N) break; } };

      // 1. Circus Maximus: the stands close the whole left side and the turn, the spina splits the sand
      vol('GRADINS SUD', TRAVERTINE, 400, 20, 34, 190, -55); vol('LOGE IMPÉRIALE', MARBLE, 40, 30, 16, 235, 52); vol('GRADINS NORD', TRAVERTINE, 205, 20, 30, 262, 58);
      for (let k = 0; k < 7; k++) { const a = -1.25 + k * 2.5 / 6, r = 62; vol(k === 3 ? 'VIRAGE DES GRADINS' : 0, TRAVERTINE, 30, 20, 30, 362 + Math.cos(a) * r, 1 + Math.sin(a) * r, -a); }
      vol('SPINA', MARBLE, 246, 2.2, 7, 216, 1, 0, 0); vol('OBÉLISQUE', GRANITE, 3, 27, 3, 216, 1, 0, 0); vol('SEPT DAUPHINS', GOLD, 14, 8, 3, 140, 1, 0, 0); vol('SEPT ŒUFS', GOLD, 14, 8, 3, 290, 1, 0, 0); vol('BORNES', GOLD, 5, 9, 7, 348, 1, 0, 0); vol(0, GOLD, 5, 9, 7, 88, 1, 0, 0);
      gate('CARCERES', MARBLE, N - 22, 9, 6, 10, 26);
      // 2. Palatine: gardens inside the hairpin, the palace on the crest
      vol('PALAIS IMPÉRIAL', MARBLE, 90, 38, 60, 335, 158, 0, 20); vol('BELVÉDÈRE', TRAVERTINE, 34, 26, 24, 292, 214); vol('JARDINS IMPÉRIAUX', GREEN, 88, 4, 34, 168, 168); vol('NYMPHÉE', MARBLE, 22, 10, 12, 100, 168); vol('TEMPLE D\'APOLLON', MARBLE, 30, 20, 40, 42, 150);
      // 3. Forum: temples on both sides, the crest passes under the Arch of Titus
      vol('BASILIQUE', MARBLE, 100, 28, 40, 170, 336); vol('TEMPLE DE CASTOR', MARBLE, 30, 24, 40, 132, 254, 0); vol('VESTALES', TRAVERTINE, 60, 14, 26, 212, 252); vol('BASILIQUE DE MAXENCE', BRICK, 74, 36, 50, 288, 346); vol('TEMPLE DE SATURNE', GRANITE, 26, 24, 40, 34, 316);
      vol('CURIE', BRICK, 22, 26, 28, 96, 338); vol('ROSTRES', MARBLE, 20, 4, 8, 70, 316);
      gate('ARC DE TITUS', MARBLE, Z(24) + 14, 11, 8, 9, 7);
      // 4. Colosseum: the road goes round it, always leaning on the arcades
      drum('COLISÉE', TRAVERTINE, 80, 50, 520, 318); vol('COLOSSE DORÉ', GOLD, 9, 34, 9, 424, 322); vol('META SUDANS', TRAVERTINE, 7, 12, 7, 418, 288);
      row(zone.colosseum, zone.subura, 1, 7, { w: 30, d: 22, ht: [12, 20], cols: [BRICK, TRAVERTINE, OCHRE], names: ['ARC DE CONSTANTIN', 'TEMPLE DE CLAUDE', 0, 'LUDUS MAGNUS', 'CASERNE DES GLADIATEURS', 0, 'THERMES DE TITUS'] });
      // 5. Subura: insulae leaning over a narrow street
      for (const sd of [-1, 1]) row(zone.subura, zone.trajan, sd, 1.4, { w: 14, d: 13, ht: [17, 25], gap: 0.6, names: sd < 0 ? ['INSULA', 0, 0, 'FOULONNERIE', 0, 0, 'TAVERNE'] : [0, 'INSULA', 0, 'BOULANGERIE', 0, 0, 'BOUCHERIE'] });
      // 6. Trajan's Column: the light comes back, the street opens
      vol('BASILIQUE ULPIA', MARBLE, 34, 30, 90, 116, 492); vol('BIBLIOTHÈQUES', BRICK, 24, 20, 18, 78, 452 + 20); drum('COLONNE TRAJANE', MARBLE, 3, 38, 58, 462); vol('TEMPLE DE TRAJAN', MARBLE, 40, 30, 54, 6, 482); vol('FORUM D\'AUGUSTE', MARBLE, 60, 26, 44, 86, 396);
      row(zone.trajan, zone.campus, -1, 5, { w: 26, d: 20, ht: [14, 24], names: ['MARCHÉS DE TRAJAN'] }); row(zone.trajan, zone.campus, 1, 5, { w: 26, d: 20, ht: [14, 22], cols: [TRAVERTINE, PLASTER] });
      // 7. Campus Martius: the Pantheon inside the wide bends
      drum('PANTHÉON', TRAVERTINE, 27, 42, -326, 408); vol('PORTIQUE', MARBLE, 34, 24, 16, -326, 374); vol('THERMES D\'AGRIPPA', BRICK, 80, 24, 44, -330, 268); vol('STADE DE DOMITIEN', TRAVERTINE, 60, 20, 150, -476, 300); vol('SAEPTA JULIA', MARBLE, 40, 14, 70, -232, 316); vol('COLONNE D\'ANTONIN', MARBLE, 5, 34, 5, -196, 450);
      row(zone.campus, zone.pons, 1, 6, { w: 28, d: 20, ht: [12, 20], cols: [MARBLE, TRAVERTINE, PLASTER] }); row(zone.campus, zone.pons, -1, 6, { w: 28, d: 20, ht: [12, 20], cols: [TRAVERTINE, PLASTER, OCHRE] });
      // 8. Pons Aelius and Hadrian's mausoleum
      drum('MAUSOLÉE D\'HADRIEN', TRAVERTINE, 32, 34, -702, 442); drum('TERTRE', GREEN, 22, 44, -702, 442);
      for (let i = near(h, ...xz(-560, 406)); i < near(h, ...xz(-628, 388)); i += 8) for (const sd of [-1, 1]) { const s = S[i], [x, z] = edgePt(s, sd, roadEdge(s, sd) + 0.9); plain(MARBLE, 1.4, 5.5, 1.4, x, s.y - 1, z, h.across(s)); }
      // bridges: a deck under the road and piers down to the river bed, wherever the road crosses the water
      const deck = h.mat('paint', { c: TRAVERTINE, side: THREE.DoubleSide }); for (const [a, b] of [[zone.pons - 4, zone.gardens], [zone.island - 24, zone.port - 6]]) { for (const sd of [-1, 1]) { h.ribbon(a, b - a, s => sd * (roadEdge(s, sd) + 1.6), 0.7, s => sd * (roadEdge(s, sd) + 1.6), -2.6, deck, 6); h.ribbon(a, b - a, s => sd * roadEdge(s, sd), 0.7, s => sd * (roadEdge(s, sd) + 1.6), 0.7, deck, 6); }
        h.ribbon(a, b - a, s => -roadEdge(s, -1) - 1.6, -2.6, s => roadEdge(s, 1) + 1.6, -2.6, deck, 6); for (let i = a + 4; i < b; i += 9) { const s = S[i]; if (g.hAt(s.x, s.z) < 0) plain(TRAVERTINE, 2 * s.w + 5, s.y - 2.6 - RIVER + 5, 4, s.x, RIVER - 5, s.z, h.across(s)); } }
      // 9. gardens of the Tiber: open, pines and boats
      for (let i = zone.gardens + 8, k = 0; i < zone.island - 14; i += 11, k++) for (const sd of [-1, 1]) { const s = S[i + (sd > 0 ? 5 : 0)], [x, z] = edgePt(s, sd, roadEdge(s, sd) + 4 + (k * 5 % 9)); if (!free(x, z, 3, 3, 0)) continue; const y = g.hAt(x, z); plain(ROCK, 0.9, 11, 0.9, x, y - 1, z, 0); if (k === 1) block(h, 'PINS PARASOLS', GREEN, 9, 3, 9, x, y + 9.5, z, 0.4 * k); else plain(GREEN, 9, 3, 9, x, y + 9.5, z, 0.4 * k); }
      vol('NAUMACHIE', TRAVERTINE, 110, 9, 60, -790, 210, 0.9); vol('VILLA DE CÉSAR', PLASTER, 40, 12, 26, -668, 26); vol('MOULINS', BRICK, 26, 14, 18, -612, -38);
      for (const [u, n, t] of [[-596, 330, 1.4], [-588, 190, 1], [-520, 82, 0.8], [-352, -92, 0.8]]) { const [x, z] = xz(u, n); block(h, 'BARGE', 0x7a5638, 18, 3, 5, x, RIVER - 0.6, z, AXIS + t); }
      // 10. Tiber Island, the stone ship
      vol('TEMPLE D\'ESCULAPE', MARBLE, 16, 18, 18, -432, 4, 0.7, 3); vol('OBÉLISQUE', GRANITE, 2, 14, 2, -398, -50, 0, 3); vol('PROUE DE PIERRE', TRAVERTINE, 14, 6, 12, -366, -62, 0.7, 1);
      // 11. the river port: a sunken quay in the open, warehouses on one side, stacked jars and cranes on the other
      row(zone.port + 12, zone.boarium - 8, -1, 5, { w: 30, d: 18, ht: [11, 15], gap: 3, cols: [BRICK, OCHRE], names: ['HORREA (ENTREPÔTS)'] }); row(zone.port + 12, zone.boarium - 8, 1, 6, { w: 9, d: 7, ht: [3, 7], gap: 9, cols: [TILE, 0x8a6038], names: ['AMPHORES', 'GRUE'] });
      // 12. Forum Boarium: the cattle market before the starting gates
      drum('TEMPLE ROND', MARBLE, 8, 14, -44, 12); vol('TEMPLE DE PORTUNUS', MARBLE, 14, 14, 24, -78, 12); vol('ARC DE JANUS', MARBLE, 16, 18, 16, -30, -64); vol('MARCHÉ AUX BŒUFS', BRICK, 40, 9, 24, -76, -70);

      // the city behind the streets, then the hills and the aqueducts that close the view
      row(zone.palatine, zone.forum, 1, 8, { w: 34, d: 22, ht: [10, 18], cols: [TRAVERTINE, PLASTER] });
      for (const off of [30, 62]) for (const sd of [-1, 1]) { row(zone.forum, zone.pons, sd, off, { w: 26, d: 22, ht: [12, 22], gap: 7 }); }
      row(zone.boarium, N, -1, 24, { w: 22, d: 18, ht: [10, 18], gap: 4 }); row(0, zone.palatine - 90, -1, 60, { w: 30, d: 24, ht: [24, 32], gap: 8 }); row(0, 140, 1, 70, { w: 30, d: 24, ht: [22, 30], gap: 8 });
      for (const [label, u, n, w, ht, d, t] of [['JANICULE', -900, 60, 420, 74, 130, 1.3], ['VATICAN', -950, 520, 320, 60, 160, 0.9], ['ESQUILIN', 420, 760, 420, 50, 160, 0.1], ['AVENTIN', 160, -330, 420, 52, 180, 0], ['CAELIUS', 800, 120, 300, 46, 200, 1.2], ['QUIRINAL', -60, 780, 420, 48, 150, 0]]) vol(label, 0x8f8a6c, w, ht, d, u, n, t, -6);
      vol('AQUEDUC', TRAVERTINE, 520, 6, 5, 560, -40, 0.35, 24); { const [x0, z0] = xz(560, -40), a = AXIS + 0.35; for (let k = -12; k <= 12; k++) plain(TRAVERTINE, 5, 34, 5, x0 + Math.cos(a) * k * 21, -6, z0 - Math.sin(a) * k * 21, a); }

      // all the boxes of one colour in one mesh: a draw call per colour instead of one per building
      for (const L of lots.values()) { const G = L.map(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; h.scene.remove(m); return q.applyMatrix4(m.matrix); }), g = new THREE.BufferGeometry();
        for (const k in G[0].attributes) { const A = G.map(q => q.attributes[k].array), a = new Float32Array(A.reduce((n, b) => n + b.length, 0)); A.reduce((o, b) => (a.set(b, o), o + b.length), 0); g.setAttribute(k, new THREE.BufferAttribute(a, G[0].attributes[k].itemSize)); } h.scene.add(new THREE.Mesh(g, L[0].material)); }
      // the materials of the finished scenery, by zone of its shapes: nothing uses them on the circuit until the layout is approved
      { const VC = { vertexColors: true }, of = (name, ...a) => h.mat(name, VC, ...a), cloth = c => h.mat('matiereRome', { ...VC, ...DS }, c, 0.12);
        h.scene.userData.skin = { trav: of('travertineRome'), marble: of('marbleRome'), frieze: of('friezeRome'), plaster: of('enduitRome'), plaster2: of('enduitRome', '#c98468'), dado: of('soubassementRome'), brick: of('briqueRome'), tile: of('tuileRome'), dark: of('ombreRome'), shaft: of('canneluresRome'), water: of('bassinRome'), wood: of('boisRome'), straw: of('matiereRome', '#cfae62', 0.3), cloth: h.mat('velumRome', { ...VC, ...DS }), sail: h.mat('velumRome', { ...VC, ...DS }, '#c8503a'),
          leaf: of('feuillageRome'), flower: of('feuillageRome', '#d8628a'), flame: h.mat('matiereRome', { ...VC, emis: 1 }, '#ffb040', 0.3), tunic: cloth('#e2d4b4'), toga: cloth('#eee6d4'), cloak: cloth('#a83a34'), paintRed: cloth('#a83226'),
          ...Object.fromEntries(Object.entries({ white: '#e6dfd0', stone: '#d0bf9a', gold: '#d9a83a', iron: '#6a6c70', lead: '#8c8a84', granite: '#a8705e', ochreStone: '#cf9c4e', clay: '#b8683e', bark: '#7a5a42', rope: '#a88a58', skin: '#c08a62', hair: '#3a2418', leather: '#5a3820', ox: '#d8ccb4', hide: '#8a6444', fruit: '#e08a34', grape: '#5c3458', rock: '#a8967a' }).map(([z, c]) => [z, of('matiereRome', c)])) }; } // read by pages/gallery.html
      return () => { };
    }
  });
})();
