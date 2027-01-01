// Placement of the "canal" scenery: ground, bay, walls and fence, stands with their crowd, sky. The places of the lap are in scenery-canal-places.js.
// Canal 6: the concrete channel has become a large American-style speedway at sunset, dressed for television (white, pink, turquoise). The left of the road (side -1) is the outside of the oval, the right (1) the infield.
// In lap order, by track sample (2 m each, N = 2426), the outside is: main straight 2330-110 (roofed two-tier stand, pits opposite), hospitality balconies 110-300, earth bank with tents 300-600 (canal mud on the road), palm garden and
// screen tower 600-790, open turquoise stand 790-975, marina open on the bay 975-1195, fun fair 1195-1480, old lock and brick warehouses 1480-1725, stand under sails 1725-1955, food village open on the town 1955-2125, pink bowl 2125-2330.
(function () {
  const { near, pt, GLOW, edgePt, terrain } = PLACERS;
  const SEA = -10; // level of the bay; the quay road goes from -8 to 3

  Object.assign(SCENERY, {
    canal(h) {
      const pack = window.CELLS(h), { THREE, S, N, W, T } = h, DS = { side: THREE.DoubleSide };
      const hsh = (i, j = 0) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); }; // fixed pseudo-random: the scenery never calls the shared rnd
      const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, IDX = new Map(S.map((s, i) => [s, i])), at = i => S[((Math.round(i) % N) + N) % N];
      const net = m => { m.map.anisotropy = 8; return m; };
      const poly = S.filter((s, i) => i % 8 === 0), inner = (x, z) => { let c = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const p = poly[a], q = poly[b]; if ((p.z > z) !== (q.z > z) && x < (q.x - p.x) * (z - p.z) / (q.z - p.z) + p.x) c = !c; } return c; };

      // --- the ground: grass around the oval, and to the east the bay: past the promenade of the marina it drops under the water ---
      const BAY = [985, 1188], bay = (x, z) => { if (x < 1560 || inner(x, z)) return 0; const i = near(h, x, z), s = S[i], d = Math.hypot(s.x - x, s.z - z); return i < BAY[0] || i > BAY[1] ? 0 : ss((d - s.w - 17) / 7); };
      const g = terrain(h, { stepSec: 12, margin: 340, mat: net(h.mat('pelouseCanal')), hollow: (x, z, y) => bay(x, z) * (y - SEA + 7) });
      h.water(SEA, { size: [3400, 4200], x: 3250, z: 100, bounds: [1600, -260, 2160, 620], depth: 7, clarity: 2.2, shallow: 0x7a5a7a, deep: 0x4a2c56, sky: 0xd8604e, rough: 0.45, foam: 1.4, mirror: 0 }); // no mirror render: it would draw the whole circuit a second time all round the lap; the two sky colours are enough at sunset

      // --- the materials, by zone name of the shapes: SPEC[zone] = { m: material, c: tint, cell: [u, v, width, height] in the sheet of m }. All paint, cloth and skin is one material whose tints go into the vertex colours, all screens and signs are one sheet, all sponsor bands another ---
      const COAT = h.mat('enduitCanal', DS), LEAF = h.mat('palmeCanal', DS), CONC = h.mat('concretePart'), PAVE = h.mat('dalleCanal', { ...DS, rep: [2, 1] }, '#b4a49a'), W1 = 288, H1 = 432,
        BOARDS = [['SOLAR COLA', '#c8102e', '#f4f0e0'], ['DUSK RADIO', '#3d2a5c', '#ffc04a'], ['PALM TIRES', '#1848c8', '#f4f0e0'], ['RANCHO', '#f4f0e0', '#1a1420'], ['NITRO TACO', '#2aa39a', '#f4f0e0'], ['CANAL 6', '#1a1420', '#ff7a3d']]; // the invented sponsors
      const CELLS = { ranking: ['ranking', [], 0, 0, 256, 160], live: ['directCanal', [], 0, 160, 128, 72], label: ['written', [128, 32, '#1a1420', '#ff7a3d', 'CANAL 6', 26], 128, 160, 128, 32], bridgeAd: ['screenAd', ['#ffc04a', 'SOLAR COLA 500 · CANAL 6'], 128, 192, 128, 16], cola: ['written', [128, 24, '#1a1420', '#ffc04a', 'SOLAR COLA', 20], 128, 208, 128, 24],
        arrow0: ['mural', [0], 0, 232, 64, 16], arrow1: ['mural', [1], 64, 232, 64, 16], flag: ['checker', ['#f4f0e0'], 128, 232, 64, 16], lamp: ['aplatCanal', ['#fff2d0'], 192, 232, 32, 16], score: ['pylonTimer', [], 256, 0, 32, 256], atelier0: ['atelierCanal', [0], 0, 248, 128, 48], atelier1: ['atelierCanal', [4], 128, 248, 128, 48], atelier2: ['atelierCanal', [1], 0, 296, 128, 48], atelier3: ['atelierCanal', [2], 128, 296, 128, 48], gantry0: ['screenAd', ['#ffc04a', 'SOLAR COLA 500'], 0, 408, 128, 16], gantry1: ['screenAd', ['#ffc04a', 'PALM TIRES · DUSK RADIO'], 128, 408, 128, 16] };
      BOARDS.forEach(([t, a, b], k) => { CELLS['board' + k] = ['written', [64, 32, a, b, t, 11], k % 4 * 64, 344 + (k >> 2) * 32, 64, 32]; });
      const SHEET = h.mat('plancheCanal', { ...GLOW, ...DS }, W1, H1, Object.values(CELLS)), ADS = h.mat('plancheCanal', {}, 192, 120, [0, 1, 2, 3, 4, 5].map(k => ['streamer', [k], 0, k * 20, 192, 20]));
      const cell = (w, ht, x, y, cw, ch) => [(x + 0.5) / w, 1 - (y + ch - 0.5) / ht, (cw - 1) / w, (ch - 1) / ht], tone = c => ({ m: COAT, c: new THREE.Color(c) }), SPEC = {};
      for (const [zn, c] of Object.entries({ pale: 0xf0e8de, pink: 0xe83f8c, turq: 0x2aa39a, orange: 0xff7a2a, red: 0xc8102e, yellow: 0xffc04a, gold: 0xe0b040, dark: 0x2a2834, pane: 0x3c3a58, legs: 0x34344a, dry: 0x9a7048, pennantA: 0xe83f8c, pennantB: 0xffc04a, tint: 0xffffff, skin: 0xffffff, hair: 0xffffff, voile: 0xffe4cc, awning: 0xf06aa0, steel: 0xc4c8d0, trunk: 0x8a6a54 })) SPEC[zn] = tone(c);
      for (const [zn, m] of Object.entries({ concrete: CONC, floor: CONC, wood: h.mat('boards'), roof: h.mat('tinRoof'), back: h.mat('dosCanal', {}, 0), backDoor: h.mat('dosCanal', {}, 1), brick: h.mat('entrepotCanal', {}, 1), ashlar: h.mat('stone'), glassLit: h.mat('vipBoxes', GLOW),
        tower: h.mat('towerFar', { emis: 1, fog: false }, '#33204a', ['#ffc04a', '#ff8a5a'], 90) })) SPEC[zn] = { m };
      SPEC.leaf = { m: LEAF, c: new THREE.Color(0x7d8f42) }; SPEC.planter = { m: LEAF, c: new THREE.Color(0x5c7a3a) }; SPEC.steelMat = SPEC.steel; SPEC.crown = SPEC.tower;
      for (const [zn, [, , ...r]] of Object.entries(CELLS)) SPEC[zn] = { m: SHEET, cell: cell(W1, H1, ...r) }; SPEC.lampObj = SPEC.lamp; SPEC.screen = SPEC.live; for (let k = 0; k < 6; k++) SPEC['ad' + k] = { m: ADS, cell: cell(192, 120, 0, k * 20, 192, 20) };
      const MAT = {}; for (const [zn, { m, c }] of Object.entries(SPEC)) MAT[zn] = c ? Object.assign(m.clone(), { color: c.clone() }) : m; h.scene.userData.skin = MAT; // one real material per zone: gives the shapes their texture density, and pages/gallery.html its skins

      // bake(jobs, parent, tile): the pieces of every shape, written into one geometry per material and per tile of `tile` metres (0 = one), with the tint of each copy multiplied into the shading of its shape. The engine's own merge of instances would lose that shading and draw each list whole, seen or not.
      // A job is { shape, a, l }, l = [x, y, z, rotation Y, scale x, y, z, tint, skin, hair]; small = 1: casts no shadow (people and parked things: drawn once more in the shadow pass, they would cost more than all the buildings)
      // With a tile, the painted and lit pieces go instead to src/render/cells.js (blocks with light versions, no small thing beyond 220 m), as copies of their shape: LAID = geometry + material + shadow -> { g, m, cast, keep, l: [matrix, tint] }
      const LAID = new Map(), CUT = new Map(), Q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), lay = (g0, e, c, m, ce, cast, shape, zone) => { const k = [g0.uuid, m.uuid, ce, cast].join(); let o = LAID.get(k); if (!o) { let g = g0; if (ce) { g = CUT.get(g0.uuid + ce); if (!g) { CUT.set(g0.uuid + ce, g = g0.clone()); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ce[0] + u.getX(i) * ce[2], ce[1] + u.getY(i) * ce[3]); } } g.userData.shape = shape + ' ' + zone; /* one name, no zone: the zones of an object stay separate for the destruction */ LAID.set(k, o = { g, m, cast, keep: /poleGrate|Sculpt|commissaire/.test(shape), l: [] }); }
        const [x, y, z, r = 0, sx = 1, sy = sx, sz = sx] = e; o.l.push([new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q4.setFromAxisAngle(UP, r), new THREE.Vector3(sx, sy, sz)), c]); };
      const NEAR = [430, 180]; // people, plants and parked things: a tile starts to fill when its edge is at the first distance and is full at the second, one object after the other in a fixed random order (all at once, they popped up); from the start line the whole circuit is in view, and a person 330 m away is about one pixel. Decided per camera (two players, the reflection of the car), so these tiles stay out of the engine's merge (dyn)
      const bake = (jobs, parent, tile = 0) => { const B = new Map(), white = new THREE.Color(1, 1, 1), geos = [];
        for (const { shape, a = [], l, geo, spec, small } of jobs) for (const [zn, G] of geo ? [['', geo]] : Object.entries(h.zones(shape, MAT, ...a))) { const sp = spec || SPEC[zn]; if (!sp) throw new Error('canal: no material for ' + shape + '.' + zn); const g0 = G.index ? G.toNonIndexed() : G, j = zn === 'tint' ? 7 : zn === 'skin' ? 8 : zn === 'hair' ? 9 : 0; geos.push(g0); if (tile && sp.m.isMeshLambertMaterial && !sp.m.alphaTest && !sp.m.transparent) { for (const e of l) lay(g0, e, j && e[j] !== undefined ? new THREE.Color(e[j]) : sp.c || white, sp.m, sp.cell, !small, shape || 'canal', zn); continue; }
          const sm = small && (sp.m === COAT || sp.m === LEAF); for (const e of l) { const q = sm ? tile * 0.6 : tile, k = sp.m.uuid + !sm + (tile ? '|' + Math.floor(e[0] / q) + '|' + Math.floor(e[2] / q) : ''); (B.get(k) || B.set(k, { m: sp.m, small: sm, n: 0, P: [] }).get(k)).P.push([g0, e, j && e[j] !== undefined ? new THREE.Color(e[j]) : sp.c || white, sp.cell, { n: g0.attributes.position.count, shape, zone: zn, keep: shape === 'poleGrate' }]); B.get(k).n += g0.attributes.position.count; } }
        for (const { m, n, P, small } of B.values()) { if (small && tile) { for (const p of P) p.key = hsh(p[1][0], p[1][2]); P.sort((a, b) => a.key - b.key); } const lit = !!m.isMeshLambertMaterial, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = lit && new Float32Array(n * 3); let o = 0;
          for (const [G, [x, y, z, r = 0, sx = 1, sy = sx, sz = sx], c, ce] of P) { const p = G.attributes.position.array, q = G.attributes.normal.array, u = G.attributes.uv.array, v = G.attributes.color && G.attributes.color.array, cs = Math.cos(r), sn = Math.sin(r), cnt = p.length / 3;
            for (let i = 0; i < cnt; i++) { const i3 = i * 3, o3 = (o + i) * 3, o2 = (o + i) * 2, X = p[i3] * sx, Z = p[i3 + 2] * sz, U = q[i3] / sx, V = q[i3 + 1] / sy, Q = q[i3 + 2] / sz, len = Math.hypot(U, V, Q) || 1;
              pos[o3] = x + X * cs + Z * sn; pos[o3 + 1] = y + p[i3 + 1] * sy; pos[o3 + 2] = z - X * sn + Z * cs; nor[o3] = (U * cs + Q * sn) / len; nor[o3 + 1] = V / len; nor[o3 + 2] = (Q * cs - U * sn) / len;
              uv[o2] = ce ? ce[0] + u[i * 2] * ce[2] : u[i * 2]; uv[o2 + 1] = ce ? ce[1] + u[i * 2 + 1] * ce[3] : u[i * 2 + 1]; if (lit) { col[o3] = c.r * (v ? v[i3] : 1); col[o3 + 1] = c.g * (v ? v[i3 + 1] : 1); col[o3 + 2] = c.b * (v ? v[i3 + 2] : 1); } } o += cnt; }
          const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (lit) G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.userData.parts = P.map(p => p[4]); // the pieces stay separable for the destruction (damage-scenery.js); the fence posts stay up: their wire mesh is in one piece
          const M = new THREE.Mesh(G, m); M.castShadow = lit && !m.alphaTest && !small; M.receiveShadow = lit; if (small && tile) { M.userData.dyn = 1; G.computeBoundingSphere(); const o = G.boundingSphere, v = new THREE.Vector3(), ends = [0]; P.forEach((p, j) => { const e = (j && P[j - 1].key === p.key ? ends.pop() : ends[ends.length - 1]) + p[4].n; ends.push(e); }); // (the pieces of one object stay together)
            M.onBeforeRender = (r, sc, cam) => { const f = (NEAR[0] + o.radius - v.setFromMatrixPosition(cam.matrixWorld).distanceTo(o.center)) / (NEAR[0] - NEAR[1]); G.setDrawRange(0, ends[Math.round(Math.max(0, Math.min(1, f)) * (ends.length - 1))]); }; } parent.add(M); } };

      // --- placing: every piece goes into a list per shape, drawn at the end in as many calls as it has materials ---
      // put(shape, i, sd, off, o): `off` metres beyond the wall at sample i, side sd; its local -Z to the road (o.x: its +X to the road, the sculpted models), then turned by o.ry; o = { y (altitude), dy, s, sx, tint, a (settings), along (metres along the road) }
      const LISTS = new Map(), SMALL = /commissaire|berline|agave|arbuste|poleGrate|tablePique|cameraCanal|muret|panneau|ponton|tourVille|chaises|tenteDome|pilePneus/, add = (shape, a, e) => { const k = shape + '|' + a; (LISTS.get(k) || LISTS.set(k, { shape, a, l: [], small: SMALL.test(shape) }).get(k)).l.push(e); };
      const spot = (i, sd, off, along = 0) => { const s = at(i), [x, z] = edgePt(s, sd, s.w + off), px = x + s.tx * along, pz = z + s.tz * along; return { s, x: px, z: pz, y: g.hAt(px, pz), ry: Math.atan2(-s.tz * sd, s.tx * sd) }; };
      const put = (shape, i, sd, off, o = {}) => { const p = spot(i, sd, off, o.along), k = o.s || 1; add(shape, o.a || [], [p.x, (o.y ?? p.y) + (o.dy || 0), p.z, p.ry + (o.x ? Math.PI / 2 : 0) + (o.ry || 0), o.sx || k, k, k, o.tint ?? 0xffffff]); return p; };
      const TINT = [0xe83f8c, 0xffc04a, 0x2aa39a, 0xf4f0e0, 0x2f5cc8, 0xc8202e, 0xff7a3d, 0x3a3048, 0x8ab850, 0x7a4a8a], SKINS = [0xf0c8a0, 0xd8a070, 0xa86a40, 0x74482c, 0xf4d8b8], HAIR = [0x1a1410, 0x3a2418, 0x7a4a28, 0xe0b858, 0xd8d4d0, 0x14121a], PEOPLE = [];
      // one person standing at a world point, facing ry: pose 0 seated, 1 standing, 2 arms up
      const person = (x, y, z, ry, pose = 1, tint) => PEOPLE.push(['publicSculpt', pose, [x, y, z, ry, 1, 0.94 + 0.12 * hsh(x, z), 1, tint ?? TINT[hsh(z, x) * TINT.length | 0], SKINS[hsh(x + 1, z) * SKINS.length | 0], HAIR[hsh(x, z + 1) * HAIR.length | 0]]]);
      const folk = (i, sd, off, o = {}) => { const p = spot(i, sd, off, o.along); person(p.x, (o.y ?? p.y) + (o.dy || 0), p.z, p.ry + Math.PI / 2 + (o.ry ?? (hsh(i, off) - 0.5) * 0.8), o.pose ?? (hsh(off, i) < 0.3 ? 2 : 1), o.tint); };

      // --- turns: arrow boards standing above the wall on the outside, a tyre wall with a painted belt at its foot, one 24 m sponsor mast at each apex ---
      const apex = [];
      for (let i = 0; i < N; i++) { const s = S[i], k = s.k, f = k > 0 ? 0 : 1, sd = k > 0 ? -1 : 1; if (Math.abs(k) < 0.0075) continue; // the outside is on the left of a right-hand bend
        if (i % 6 === 0) put('panneauVirage', i, sd, 0.5, { y: s.y, a: [f] });
        if (Math.abs(k) > 0.0095) put('pilePneus', i, sd, 1.4, { s: 1.12, along: hsh(i) * 0.3, y: s.y, x: 1, ry: i });
        if (Math.abs(k) > Math.abs(at(i - 1).k) && Math.abs(k) >= Math.abs(at(i + 1).k) && Math.abs(k) > 0.008) apex.push([i, sd]); }
      apex.forEach(([i, sd], k) => { if (k % 2 === 0) add('matSponsor', [(k / 2) % 6], [...edgePt(S[i], sd, S[i].w + 11).flatMap((v, j) => j ? [S[i].y - 0.6, v] : [v]), Math.atan2(-S[i].tz * sd, S[i].tx * sd) + sd * 0.9, 1, 1, 1]); });

      // --- catch fence: only where people stand close behind it. It leans over the wall on posts every 5 samples; the marina, the food village and the pits stay open, and the side walls of the lock (46 m) take its place ---
      const FENCE = h.mat('filetCanal', { transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide }), H0 = h.TH.wallH; // blended, not cut: from afar, the mipmaps turn it into a steady veil
      const iL = pt(h, h.M.jumps[0][0]), fenced = [[-1, 2125, 975 + N], [-1, 1195, iL - 19], [-1, iL + 5, 1955], [1, 330, 520], [1, 1500, iL - 19], [1, iL + 5, 1720]];
      for (const [sd, a, b] of fenced) { h.ribbon(a % N, b - a, s => sd * (s.w + 0.18), H0 + 3.3, s => sd * (s.w + 0.18), H0 - 0.1, net(FENCE), 4); h.ribbon(a % N, b - a, s => sd * (s.w - 0.72), H0 + 4.3, s => sd * (s.w + 0.18), H0 + 3.3, FENCE, 4); // its head, leaning over the track well above the cars
        for (let i = a; i <= b; i += 5) put('poleGrate', i, sd, 0.26, { y: at(i).y + H0 - 0.05 }); }

      // --- paving: from the wall to the foot of the stands, all along the outside ---
      h.ribbon(BAY[1], N - BAY[1] + 113, s => -(s.w + 0.3), -0.12, s => -(s.w + 13), -0.12, PAVE, 8); h.ribbon(890, BAY[1] - 890, s => -(s.w + 0.3), -0.12, s => -(s.w + 17), -0.12, PAVE, 8);

      // --- the stands: a module every 7 samples (14 m), widened on the outside of the bends to close the fan; none where another stretch of road passes behind ---
      // steps and people are separate shapes: three shifted crowds, so that two modules side by side never show the same rows; real people on the front walkway and in the first row
      const olaI = [], cardsA = net(h.mat('publicCanal', { alphaTest: 0.45, ...DS }, '#8a3a5c', '#e83f8c')), cardsB = net(h.mat('publicCanal', { alphaTest: 0.45, ...DS }, '#2a6a70', '#2aa39a')), seatsA = h.mat('gradinCanal', {}, '#c04a78'), seatsB = h.mat('gradinCanal', {}, '#2f8a86');
      SPEC.people = { m: cardsA }; MAT.people = cardsA;
      const CROWD = {}; let mod = 0; // CROWD: [settings, colour] of the tier → its modules
      const tier = (e, v, blue, ...a) => { const k = [v, blue, ...a].join(); (CROWD[k] || (CROWD[k] = { a: [v, ...a], blue, l: [] })).l.push(e); };
      const row = (kind, i0, i1, { blue = 0, every = 4, upper } = {}) => { for (let i = i0, k = 0; i < i1; i += 7, k++, mod++) {
        const p = spot(i, -1, 12), q = spot(i + 7, -1, 12), ox = p.s.tz, oz = -p.s.tx; if (![0, 14, 28].every(f => [-6, 6].every(u => g.dAt(p.x + f * ox + u * oz, p.z + f * oz - u * ox) > W + 9))) continue;
        const wide = Math.max(1, Math.hypot(q.x + 14 * q.s.tz - p.x - 14 * ox, q.z - 14 * q.s.tx - p.z - 14 * oz) / 14 + 0.03), y = Math.min(p.y, g.hAt(p.x + 20 * ox, p.z + 20 * oz)) - 0.3, e = [p.x, y, p.z, p.ry, wide, 1, 1], mast = k % every === 1 ? 1 : 0;
        add(kind, [mast], e); tier(e, mod % 3, blue); if (upper) tier(e, (mod + 1) % 3, blue, ...upper); olaI.push([...e, ((i % N) + N) % N]);
        if (kind === 'tribuneVoile') VOILE.push(e);
        const c = Math.cos(p.ry), sn = Math.sin(p.ry), local = (x, yy, z, pose) => person(p.x + x * wide * c + z * sn, y + yy, p.z - x * wide * sn + z * c, p.ry + Math.PI / 2 + (hsh(x, i) - 0.5) * 0.7, pose);
        for (let n = 0; n < 4; n++) local(-6 + n * 3.4 + hsh(i, n) * 2, 2.4, 0.75, hsh(n, i) < 0.4 ? 2 : 1); for (let n = 0; n < 5; n++) local(-6.4 + n * 2.4 + hsh(i, n + 4) * 1.2, 2.42, 1.9, 0);
        if (mast || kind === 'tribuneCanal' && k % 3 === 0) { const [lx, lz] = edgePt(p.s, -1, W + 2); h.emis(((i % N) + N) % N, lx, p.s.y + 20, lz, 0xfff0d8, 50, 0.5); } } }, VOILE = [];
      row('tribuneCanal', 2332, N + 104, { upper: [12, 13.4, 14.6] }); row('tribuneOuverte', 797, 972, { blue: 1, every: 5 }); row('tribuneVoile', 1732, 1952, { every: 2, blue: 1 }); row('tribuneArene', 2132, 2326, { every: 5, upper: [9, 11.4, 14.2] });
      row('tribuneOuverte', 1206, 1236, { every: 9 }); // a last short one before the fair

      // --- the places of the lap ---
      const ctx = { h, THREE, S, N, W, SEA, MAT, DS, PAVE, bake, g, hsh, ss, at, IDX, spot, put, add, person, folk, inner, bay, TINT, pt: k => pt(h, k) };
      const ticks = CANAL_PLACES.map(f => f(ctx)).filter(Boolean);

      // floodlight masts on the inside, where nothing taller stands: they light the roadway
      for (let i = 130; i < 2310; i += 62 + (hsh(i) * 26 | 0)) { const s = S[i], p = spot(i, 1, 9); if (g.dAt(p.x, p.z) < s.w + 7) continue; put('mastLighting', i, 1, 9, { s: 0.8 }); const [lx, lz] = edgePt(s, 1, W - 2); h.emis(i, lx, s.y + 16, lz, 0xfff0d8, 45, 0.6); }

      // --- the lists become meshes ---
      { const by = {}; for (const [shape, pose, e] of PEOPLE) (by[shape + '|' + pose] ||= { shape, a: [pose], l: [], small: 1 }).l.push(e); const jobs = [...LISTS.values(), ...Object.values(by), { geo: h.geo('voileCanal'), spec: SPEC.voile, l: VOILE }];
        for (const c of Object.values(CROWD)) { const { steps, people } = SHAPES.gradinsCanal(...c.a); c.people = people; jobs.push({ geo: steps, spec: { m: c.blue ? seatsB : seatsA }, l: c.l }, { geo: people, spec: { m: c.blue ? cardsB : cardsA }, l: c.l }); }
        bake(jobs, h.scene, 500); for (const { g, m, cast, keep, l } of LAID.values()) { const I = new THREE.InstancedMesh(g, m, l.length); l.forEach(([mx, c], i) => { I.setMatrixAt(i, mx); I.setColorAt(i, c); }); I.castShadow = cast; I.receiveShadow = true; I.userData.keep = keep; h.scene.add(I); } LAID.clear(); CUT.clear(); }
      const WAVE = [], RAISED = [cardsA, cardsB].map(m => { const up = m.clone(); up.map = m.map.clone(); up.map.offset.y = 0.5; up.map.needsUpdate = true; return up; });
      for (const { a, blue, l, people } of Object.values(CROWD)) if (a.length === 1) { const m = new THREE.InstancedMesh(people, RAISED[blue], 10); m.userData.dyn = 1; m.frustumCulled = false; h.scene.add(m); WAVE.push({ m, l: l.map(e => olaI.find(o => o[0] === e[0] && o[2] === e[2])) }); }

      // the crowd (arms raised, reactions to the race): src/render/crowd.js, shared with the stadium. Its wave is a plain slab made for sloped textures: here it stays under the floor (gap 0), the wave below lifts the cards themselves
      const crowdRig = PLACERS.crowd(h, { ola: { mods: olaI, wd: 14, profData: 13.5, slope: Math.atan2(0.45, 0.85), y: 5.5, z: 7.5, gap: () => 0 }, tiers: [{ mat: cardsA, f1: 0.0021, f2: 0.0057, ph: 0, cutoff: 0.9 }, { mat: cardsB, f1: 0.0017, f2: 0.0049, ph: 2, cutoff: 0.7 }],
        placards: { double: [['ALLEZ !', '#f4f0e0', '#e83f8c'], ['VAS-Y !', '#ffc04a', '#1a1420'], ['BRAVO !', '#2aa39a', '#f4f0e0']], headEl: [['N°1', '#ffc04a', '#1a1420'], ['EN TÊTE !', '#e83f8c', '#f4f0e0']], impact: [['AÏE !', '#f4f0e0', '#1a1420'], ['OUCH', '#1a1420', '#ffc04a']] } });
      const o4 = new THREE.Object3D(), wave = car => { for (const { m, l } of WAVE) { let n = 0; for (const e of l) { const k = Math.max(0, 1 - Math.abs((e[7] - car.idx + N * 1.5) % N - N / 2 - 16) / 30); if (!k || n > 9) continue; // centred 16 samples (32 m) ahead of the car: the rows stand up as it comes
          o4.position.set(e[0], e[1] + 0.35 * Math.min(1, k * 2), e[2]); o4.position.x -= Math.sin(e[3]) * 0.1; o4.position.z -= Math.cos(e[3]) * 0.1; o4.rotation.y = e[3]; o4.scale.set(e[4], 1, 1); o4.updateMatrix(); m.setMatrixAt(n++, o4.matrix); } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } };

      // the oil (M.oil, sim.js): a black film with the colours of petrol along its ragged edge and a few splashes around it, laid on the road; what one sees is what makes the tyres slip
      { const RIM = [[0, 0x0e0c16], [0.55, 0x15101f], [0.72, 0x3c2a6a], [0.8, 0x2a7a86], [0.87, 0xa8904a], [0.93, 0xa84a78], [1, 0x241a30]].map(([r, c]) => [r, new THREE.Color(c)]), P = [], C = [], X = [], lift = 0.05;
        const spot = (i, d0, l, w, key) => { const o = P.length / 3, m = 26; for (const [r, c] of RIM) for (let k = 0; k <= m; k++) { const a = k % m / m * 2 * Math.PI, e = r * (0.94 + 0.1 * Math.sin(a * 3 + key) + 0.07 * Math.sin(a * 5 + key * 2.3)), u = Math.cos(a) * l * e / 2, d = d0 + Math.sin(a) * w * e, j = Math.floor(u), s = S[(i + j + N) % N], q = S[(i + j + 1 + N) % N], f = u - j, at = v => s[v] + (q[v] - s[v]) * f; P.push(at('x') - at('tz') * d, at('y') + lift, at('z') + at('tx') * d); C.push(c.r, c.g, c.b); }
          for (let b = 0; b < RIM.length - 1; b++) for (let k = 0; k < m; k++) { const p = o + b * (m + 1) + k, t = p + m + 1; X.push(p, p + 1, t, p + 1, t + 1, t); } };
        T.oil.forEach((o, k) => { spot(o.i, o.d, o.l, o.w, k); for (let j = 0; j < 4; j++) { const a = k * 1.7 + j * 1.9; spot(o.i + Math.round(Math.cos(a) * o.l * 0.62), o.d + Math.sin(a) * o.w * 1.25, 1 + (j + k) % 3 * 0.35, 0.35 + (j * 2 + k) % 3 * 0.12, a); } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(X); g.computeVertexNormals();
        const film = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); film.name = 'oil'; film.userData.dyn = 1; h.scene.add(film); }

      pack({ plain: /enduit|palme/, skip: m => !m.isInstancedMesh || m.material.transparent }); window.CELLS.ground(h, g, 600);
      return (dt, now, car) => { crowdRig(dt, now, car); if (car) wave(car); for (const f of ticks) f(dt, now, car); };
    },
  });
})();
