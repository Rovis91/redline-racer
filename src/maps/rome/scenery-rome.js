// Scenery placement for "rome" (Panem et Circenses): terrain, Tiber, road and its low walls, the shared materials and the placing tools, then the districts (scenery-rome-districts.js) and what moves (scenery-rome-life.js).
// Two frames: the world, and the plan of the city (u along the circus to the south-east, n to the north-east), in which the monuments are given, like the control points of the layout (maps.js).
// A turn t is counted in the plan: a building looks to (sin t, -cos t), t = 0 to the south-west (-n), PI / 2 to +u; people, statues and street things look to (cos t, sin t).
(function () {
  const { near, terrain, edgePt, inst, indexed } = PLACERS;
  const CU = 0.85, SU = 0.527, xz = (u, n) => [CU * u + SU * n, SU * u - CU * n], AXIS = -Math.atan2(SU, CU); // AXIS: rotation of a block whose local X runs along u
  const TIBER = [[-560, 640], [-590, 480], [-594, 400], [-612, 260], [-562, 120], [-482, 40], [-400, -35], [-320, -130], [-300, -420]].map(p => xz(...p)), RIVER = -5.5, BED = 34; // BED: half-width of the river, m
  const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, hsh = (i, j = 0) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); }; // hsh: fixed pseudo-random, the scenery never calls the shared one
  const toRiver = (x, z) => { let m = 1e9; for (let i = 1; i < TIBER.length; i++) { const [ax, az] = TIBER[i - 1], [bx, bz] = TIBER[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
  const FAR = new Set(['coliseeRome', 'arcadeRome', 'basiliqueRome', 'aqueducRome', 'pinRome', 'cypresRome']); // shapes that have a light version (their setting 1): the light blocks of cells.js start from it

  Object.assign(SCENERY, {
    rome(h) {
      const pack = CELLS(h), { THREE, S, N, M } = h, DS = { side: THREE.DoubleSide }, Z = k => near(h, M.pts[k][0], M.pts[k][1]); // Z: track sample of a control point
      const zone = { palatine: Z(11), forum: Z(21), colosseum: Z(26), subura: Z(33), trajan: Z(41), campus: Z(44), pons: Z(50), gardens: Z(52), island: Z(58), port: Z(61), boarium: Z(66) }, within = (i, a, b, r = 20) => ss((((i - a + N + N / 2) % N) - N / 2 + r) / r) * ss((((b - i + N + N / 2) % N) - N / 2 + r) / r); // within: 1 between two samples less than half a lap apart, fading over r

      // ---------- materials: the zones of the shapes ----------
      const VC = { vertexColors: true }, of = (name, ...a) => h.mat(name, VC, ...a), tinted = (label, o = {}) => (c, side) => { const m = h.mat(label, { ...VC, ...o, ...side, c }); m.userData.family = label; return m; }, matter = tinted('matiereRome'), cloth = c => matter(c, DS), lime = c => { const m = h.mat('enduitRome', { ...VC, c }, '#f2e8d4'); m.userData.family = 'limeRome'; return m; }; // one family: all the tints of a texture in one draw pass (cells.js)
      const MAT = { trav: of('travertineRome'), marble: of('marbleRome'), frieze: of('friezeRome'), plaster: lime('#e5b47d'), plaster2: lime('#d4917d'), dado: of('soubassementRome'), brick: of('briqueRome'), tile: of('tuileRome'), dark: of('ombreRome'), shaft: of('canneluresRome'), water: of('bassinRome'), wood: of('boisRome'), cloth: h.mat('velumRome', { ...VC, ...DS }), sail: h.mat('velumRome', { ...VC, ...DS }, '#c8503a'),
        leaf: of('feuillageRome'), flower: matter('#d8628a'), flame: h.mat('matiereRome', { ...VC, emis: 1, c: '#ffb040' }), hill: of('collineRome'), front: tinted('facadeRome')('#d9b07c'), bird: h.mat('matiereRome', { ...VC, ...DS, c: '#e8e4da' }), public: h.mat('publicRome', { ...VC, ...DS, alphaTest: 0.45 }),
        tunic: cloth('#e2d4b4'), toga: cloth('#eee6d4'), cloak: cloth('#a83a34'), paintRed: cloth('#a83226'),
        ...Object.fromEntries(Object.entries({ straw: '#cfae62', white: '#e6dfd0', stone: '#d0bf9a', gold: '#d9a83a', iron: '#6a6c70', lead: '#8c8a84', granite: '#a8705e', ochreStone: '#cf9c4e', clay: '#b8683e', bark: '#7a5a42', rope: '#a88a58', skin: '#c08a62', hair: '#3a2418', leather: '#5a3820', ox: '#d8ccb4', hide: '#8a6444', fruit: '#e08a34', grape: '#5c3458', rock: '#a8967a' }).map(([z, c]) => [z, matter(c)])) };
      MAT.public.map.magFilter = MAT.public.map.minFilter = THREE.NearestFilter; h.scene.userData.skin = MAT; // skin: read by pages/gallery.html
      const wall = tinted('facadeRome'), WALLS = ['#d9b07c', '#c98a5c', '#e4cfa4', '#b8785a', '#d4a05c'].map(c => ({ ...MAT, front: wall(c) })), FOLK = [['#e2d4b4', '#a83a34'], ['#eee6d4', '#3c5c86'], ['#c89048', '#6a4a32'], ['#8a9a68', '#d8c49a'], ['#b85a3c', '#e8dcc0']].map(([a, b]) => ({ ...MAT, tunic: cloth(a), cloak: cloth(b) })),
        COATS = [['#e0a860'], ['#c4694c', '#3f6a86'], ['#efe0bc'], ['#d98f6a', '#3f6a86'], ['#b9b49c'], ['#e6c070', '#3f6a86'], ['#a8503c']].map(([c, v]) => ({ ...MAT, plaster: lime(c), plaster2: lime(c), cloth: v ? h.mat('velumRome', { ...VC, ...DS }, v) : MAT.cloth })); // WALLS: the houses of the background; FOLK: five sets of clothes; COATS: the lime wash and the awnings of the houses near the road

      // ---------- ground and river ----------
      const isle = (x, z) => { const u = CU * x + SU * z, n = SU * x - CU * z, a = (u + 405) * 0.83 - (n + 32) * 0.56, b = (u + 405) * 0.56 + (n + 32) * 0.83; return (a / 62) ** 2 + (b / 20) ** 2; }; // Tiber Island: under 1 inside, along the stream
      let lx, lz, lk; const at = (x, z) => x === lx && z === lz ? lk : (lx = x, lz = z, lk = near(h, x, z)), blot = (x, z, f, ph) => Math.sin(x * f + ph) * Math.sin(z * f * 1.27 + ph * 1.7) + 0.55 * Math.sin(x * f * 2.3 - z * f * 1.9 + ph * 0.6); // the layers ask for the same vertex one after the other; blot: fixed blotches, about 3 / f metres across
      const g = terrain(h, { stepSec: 6, margin: 380, mat: h.mat('solRome'), hollow: (x, z, y) => { const d = toRiver(x, z); if (d > BED + 14) return 0; return (y - RIVER + 4) * ss((BED + 6 - d) / 10) * ss((isle(x, z) - 1) / 0.5); },
        layerSet: [{ tex: ['herbeRome'], rep: 0.6, weight: (x, z, y, p, d) => { const i = at(x, z); return y < RIVER + 2 ? 0 : Math.max(within(i, zone.gardens - 20, zone.island), 0.9 * within(i, zone.palatine - 20, zone.forum - 30) * ss((d - 12) / 6), 0.8 * ss((blot(x, z, 0.05, 1.3) - 0.2) / 0.5) * ss((d - 60) / 30)); } },
          { tex: ['dallageRome'], weight: (x, z, y, p, d) => { const i = at(x, z); return y < RIVER + 2 ? 0 : Math.max(within(i, zone.forum - 20, zone.pons + 30), within(i, zone.island + 40, zone.boarium + 10)) * (1 - ss((d - 60) / 14)); } },
          { tex: ['shoulder', '#c9ab78', '#b0905e', '#d8bd8c', '#e0c898'], weight: (x, z, y, p, d) => (1 - ss((d - 40) / 8)) * within(at(x, z), zone.boarium + 20, zone.palatine - 30, 6) }, // the sand of the circus
          { tex: ['tufRome'], rep: 0.6, side: 1, weight: (x, z, y, p) => Math.max(ss((p - 0.14 + 0.05 * blot(x, z, 0.09, 2.2)) / 0.14), y < RIVER + 0.6 ? 1 : 0) }] });
      { const p = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), h.mat('paint', { c: 0x9c8c62 })); p.rotation.x = -Math.PI / 2; p.position.y = RIVER - 6; h.scene.add(p); }
      const river = h.water(RIVER, { size: [900, 1500], x: -420, z: -250, depth: 5, clarity: 1.2, shallow: 0x8a8a5a, deep: 0x4a5236, wind: [0.4, 0.5], foam: 0.1, bounds: [-870, -1000, 30, 500] });

      // ---------- road, low walls, verge ----------
      const flat = { ...DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, sand = h.mat('shoulder', flat, '#c9ab78', '#b0905e', '#d8bd8c', '#e0c898'), paving = h.mat('voieRome', flat);
      const wide = (a, b, m, vLen) => h.ribbon(a, (b - a + N) % N, s => -s.a, 0.01, s => s.a, 0.01, m, vLen); // the road at its real width
      wide(0, zone.palatine, sand, 6); wide(zone.palatine, zone.gardens, paving, 24); wide(zone.gardens, zone.island, sand, 6); wide(zone.island, N, paving, 24);
      const parapet = h.mat('capWall', DS, '#e6d9b8', '#b98a5e', '#7c5a3c'); for (const sd of [-1, 1]) h.guardM(sd, 0, N, s => sd * roadEdge(s, sd), 1.05, s => sd * roadEdge(s, sd), -2.2, parapet); // what stops the car is always this low wall
      // the verge: 6 m level with the road behind its wall, less on the inside of a tight bend; paved in the city, grass and sand elsewhere
      const VERGE = new Map(S.map((s, i) => [s, [-1, 1].map(sd => { let v = 6; for (let k = -14; k <= 14; k += 2) { const a = S[(i + k + N) % N], b = S[(i + k + 3 + N) % N], turn = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz); if (turn * sd > 0.01) v = Math.min(v, Math.max(0.6, Math.hypot(b.x - a.x, b.z - a.z) / Math.abs(turn) - roadEdge(a, sd) - 1.5)); } return v; })])), verge = (s, sd) => VERGE.get(s)[sd > 0 ? 1 : 0];
      const paved = h.mat('dallageRome', DS), grass = h.mat('herbeRome', DS), dust = h.mat('solRome', DS), BRIDGES = [[zone.pons - 4, zone.gardens], [zone.island - 24, zone.port - 6]], onBridge = i => BRIDGES.some(([a, b]) => i >= a && i < b);
      for (const [a, b, m] of [[0, zone.palatine, sand], [zone.palatine, zone.forum, grass], [zone.forum, BRIDGES[0][0], paved], [zone.gardens, BRIDGES[1][0], grass], [BRIDGES[1][1], zone.boarium - 26, paved], [zone.boarium - 26, N, sand]]) for (const sd of [-1, 1]) { const E = (s, k) => sd * (roadEdge(s, sd) + k * verge(s, sd)); h.ribbon(a, b - a, s => E(s, 0), 0.04, s => E(s, 1), 0.04, m, 8); h.ribbon(a, b - a, s => E(s, 1), 0.04, s => E(s, 1), -2.4, m === sand ? dust : m, 8); }

      // ---------- placing ----------
      const PUT = new Map(), put = (label, x, y, z, ry = 0, { s = 1, sx = 1, sy = 1, sz = 1, a = [], skin = MAT, over = 0 } = {}) => { const k = label + a.join() + (skin === MAT ? '' : [WALLS, FOLK, COATS].map(l => l.indexOf(skin)).join('/')); (PUT.get(k) || PUT.set(k, { label, a, skin, over, l: [] }).get(k)).l.push([x, y, z, ry, s * sx, s * sy, s * sz]); }; // over: allowed over the road
      const put0 = []; // footprints already taken: [x, z, half-width, half-depth, cos, sin]
      const take = (x, z, w, d, ry) => put0.push([x, z, w / 2, d / 2, Math.cos(ry), Math.sin(ry)]);
      const free = (x, z, w, d, ry, gap = 1.2) => { const c = Math.cos(ry), sn = Math.sin(ry), A = Math.max(2, Math.ceil(w / 5)), B = Math.max(2, Math.ceil(d / 5));
        for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const a = w * (i / A - 0.5), b = d * (j / B - 0.5), px = x + a * c + b * sn, pz = z - a * sn + b * c, s = S[near(h, px, pz)]; if (Math.hypot(px - s.x, pz - s.z) < Math.max(roadEdge(s, 1), roadEdge(s, -1)) + gap || toRiver(px, pz) < BED + 8) return false;
          for (const [X, Zz, hw, hd, C, Sn] of put0) { const dx = px - X, dz = pz - Zz; if (Math.abs(dx * C - dz * Sn) < hw && Math.abs(dx * Sn + dz * C) < hd) return false; } } return true; };
      // a frame at (x, y, z) turned by ry: returns F(shape, local x, local z, { t: further turn, dy, … }), which places in it
      const frame = (x, y, z, ry) => { const c = Math.cos(ry), sn = Math.sin(ry); return Object.assign((label, lx = 0, lz = 0, o = {}) => put(label, x + lx * c + lz * sn, y + (o.dy || 0), z - lx * sn + lz * c, ry + (o.t || 0), o), { x, y, z, ry }); };
      // the ground for a building of w x d metres: it stands on the highest point under it (at least at `min`), on a plinth that goes down to the lowest; its footprint is taken
      const ground = (x, z, w, d, ry, { y, min = -1e9, plinth = 1 } = {}) => { const c = Math.cos(ry), sn = Math.sin(ry); let lo = 1e9, hi = min; for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) { const v = g.hAt(x + a * w * c + b * d * sn, z - a * w * sn + b * d * c); lo = Math.min(lo, v); hi = Math.max(hi, v); } const Y = y ?? hi + 0.05; take(x, z, w, d, ry);
        if (plinth && Y - lo > 0.15) { const H = Y - lo + 1.5, m = h.pose('boxMesh', MAT.trav, h.scene, [x, Y - H / 2 + 0.02, z], w + 0.6, H, d + 0.6); m.rotation.y = ry; } return frame(x, Y, z, ry); };
      const site = (u, n, t, w, d, o) => ground(...xz(u, n), w, d, AXIS + t, o); // the same, from the plan of the city
      const pin = (u, n, t = 0, y) => { const [x, z] = xz(u, n); return frame(x, y ?? g.hAt(x, z), z, AXIS + t); }; // a frame on the ground of the plan, for what has no footprint
      // a thing along the road, `off` metres behind the wall, facing it: on the verge, or on the ground beyond
      const along = (label, i, sd, off, o = {}) => { const s = S[(i + N) % N], [x, z] = edgePt(s, sd, roadEdge(s, sd) + off), v = verge(s, sd); if (toRiver(x, z) < BED + 6 && off > v || !o.anyway && !free(x, z, o.w || 1.2, o.w || 1.2, 0, 0.3)) return 0; put(label, x, (off < v ? s.y + 0.04 : g.hAt(x, z)) + (o.dy || 0), z, Math.atan2(s.tx * sd, s.tz * sd) + (o.t || 0), o); return 1; };
      // a street front: units { w, d, make(F, k) } one after the other from sample a to b on side sd, `off` metres behind the wall, wherever the ground is free. F: a frame in the middle of the footprint, facing the road
      const row = (a, b, sd, off, units, gap = 1) => { let k = 0; for (let i = a; (b - i + N) % N < N / 2 && i !== b;) { const s = S[i % N], n = units.length; let done = 0; for (let q = 0; q < n && !done; q++) { const e = units[(k + q) % n], [x, z] = edgePt(s, sd, roadEdge(s, sd) + off + e.d / 2), ry = Math.atan2(s.tz * sd, -s.tx * sd); if (!free(x, z, e.w, e.d, ry)) continue; e.make(ground(x, z, e.w, e.d, ry, { min: off < 12 ? s.y : -1e9 }), i); k += q + 1; i += Math.max(1, Math.round((e.w + gap) / 2)); done = 1; } if (!done) i += 3; if (i - a > N) break; } };

      const ctx = { h, g, THREE, S, N, MAT, WALLS, FOLK, COATS, DS, zone, xz, AXIS, RIVER, BED, TIBER, toRiver, isle, ss, hsh, near, edgePt, put, take, free, frame, ground, site, pin, along, row, verge, river, onBridge, BRIDGES };
      ROME.districts(ctx); const tick = ROME.life(ctx);

      // everything placed, one batch per shape and zone. Nothing reaches over the road: a piece whose box (read every 4 m) comes over the lane at the height of a car is left out, whatever placed it
      { const out = new Map(), B = new THREE.Box3(); for (const { label, a, skin, over, l } of PUT.values()) { const O = h.zones(label, skin, ...a), light = FAR.has(label) && !a.length ? h.zones(label, skin, 1) : {}; B.makeEmpty(); for (const q of Object.values(O)) { q.computeBoundingBox(); B.union(q.boundingBox); }
          const keep = over ? l : l.filter(([x, y, z, ry, sx, sy, sz]) => { const c = Math.cos(ry), sn = Math.sin(ry), w = (B.max.x - B.min.x) * sx, d = (B.max.z - B.min.z) * sz, A = Math.ceil(w / 4), D = Math.ceil(d / 4); for (let i = 0; i <= A; i++) for (let j = 0; j <= D; j++) { const p = B.min.x * sx + w * i / A, q = B.min.z * sz + d * j / D, X = x + p * c + q * sn, Y = z - p * sn + q * c, s = S[near(h, X, Y)]; if (Math.hypot(X - s.x, Y - s.z) < roadEdge(s, (Y - s.z) * s.tx - (X - s.x) * s.tz) + 0.2 && y + B.max.y * sy > s.y - 1 && y + B.min.y * sy < s.y + 9) { out.set(label, (out.get(label) || 0) + 1); return false; } } return true; });
          for (const [zn, G] of Object.entries(O)) { if (!skin[zn]) throw new Error('rome: no material for ' + label + '.' + zn); const q = indexed(h, G); if (light[zn]) q.userData.far = light[zn]; const m = inst(h, q, skin[zn], keep); if (zn === 'public') { m.castShadow = false; m.userData.dyn = 1; } } } // public: its texture moves (life)
        if (out.size) console.info('rome: left out, over the road: ' + [...out].map(([k, n]) => n + ' ' + k).join(', ')); }
      pack({ plain: /matiere|feuillage|bois|ombre|velum|marble|cannelures|frieze|enduit|soubassement|tuile/, drawn: /travertine|brique|facade|colline/ }); CELLS.ground(h, g, 400, y => y > RIVER - 5.5); // src/render/cells.js: every fixed piece and the ground in blocks culled off screen, light versions far away
      return tick;
    }
  });
})();
