// Placement of the scenery for "wangan": adds its function to SCENERY. The shared placers come from scenery.js.
(function () {
  const { inst, near, pt, indexed, insts, GLOW, boxMesh, edgePt, marker, weld, terrain } = PLACERS;

  Object.assign(SCENERY, {
    // ---------- Wan-9: the city to the north, the channel, the port island to the south. Seafront expressway, cable-stayed bridge, container quays,
    // trench and submerged tunnel under the channel, back into the city. Water exists only where the road passes over it (bridge) or under it (tunnel). ----------
    wangan(h) {
      const { THREE, S, N, W, rnd, T } = h;
      // materials shared with equal settings, and one family per drawing, whatever its tint (game.js "merge"): fewer draw calls. h.mat is still called: its textures draw on rnd, the scenery must not move
      const mm = new Map(), METAL = { matGray: 0x545861, gantryGray: 0x666a73, castiron: 0x22412f }, M = (n, o = {}, ...a) => { if (METAL[n]) [n, o] = ['metalPale', { c: METAL[n], ...o }]; const m = h.mat(n, o, ...a), k = JSON.stringify([n, o, a]); m.userData.family = m.map ? JSON.stringify([n, { ...o, c: 0 }, a]) : 'plain' + (o.emis || 0); return mm.get(k) || mm.set(k, m).get(k); };
      // ---------- the shapes of the map (shapes-wangan-*.js): one geometry per zone, already shaded in its vertex colours. DSK: what each zone is made of; a number is a paint, multiplied into the vertex colours of the one white sheet metal (PAINT), so all the paints share a draw call; [paint, material]: the same on another drawing ----------
      const DOTS = [[[], []], [[], []]], dots = (P, C, noFog = 0) => { const [p, c] = DOTS[noFog]; for (let i = 0; i < P.length; i++) { p.push(P[i]); c.push(C.length > 3 ? C[i] : C[i % 3]); } }; // the small still lights: one draw call through the fog, one above it; C: a colour each, or one for all
      const PAINT = M('metalPale', { c: 0xffffff }), CONT = h.mat('conteneurWangan'), litMat = (n, ...a) => h.mat(n, { emissive: 0xffffff, emissiveMap: h.tx(n, 1, ...a) }, 0, ...a); // litMat: a surface that takes the light of the street, and its own lit windows
      const dyed = (g, c) => { const G = g.clone(), A = G.attributes.color.array, k = new THREE.Color(c); for (let i = 0; i < A.length; i += 3) { A[i] *= k.r; A[i + 1] *= k.g; A[i + 2] *= k.b; } return G; };
      const AUTO = [0xe8e4dc, 0x34343e, 0x9a9ea6, 0xc8302c, 0x34569a, 0xd8d4cc, 0x55555e, 0xb09a6a]; // paints of the parked cars
      const LEAF = h.mat('feuilleWangan', { side: THREE.DoubleSide }, '#2a4430', '#44664a', '#64864e'), HOUSES = litMat('cabinesWangan'), DSK = { structure: 0xe0b020, machinery: 0x9a9ea6, cabin: 0xe8e8e4, noir: 0x24262c, jante: 0xa8acb2, mat: 0x7c828c, steelMat: 0xc8ccd2, whiteN: 0xf2f0ea, craneEdge: 0xe0b020, chock: 0x8a3a2a, orange: 0xf06a1a, keel: 0x9a2c1e, hull: 0x1a2a4a, chimney: 0xc8442c, radiator: 0x3a3e46, vat: 0x9aa4ac, coil: 0x8a94a0, strap: 0xe08a1a, counterweight: 0x3a3e46, carBody: 0xe0a020, redTone: 0xc8202a, stripe: 0x1a2a4a, veil: 0x2a4a7a, peau: 0xd8a888, rimPart: 0xe8ecf4, arcRadius: 0xb8bcc8, hub: 0x5a5e66,
        concretePart: M('concretePart'), beton: M('concretePart'), quay: M('concreteGray'), plinth: M('concreteGray'), toit: M('concreteGray'), pane: 0x12161e, lampObj: M('lampObj', GLOW), headlight: M('lampObj', GLOW), lightWhite: 0xd8dce0, lightRed: M('lightRed', GLOW), fire: M('lightRed', GLOW), balise: M('lightRed', GLOW), blinker: M('blinker', GLOW), go: M('lampObj', { emis: 1, c: 0x3cff9a }), lightOrange: M('blinker', GLOW), striping: M('striping', GLOW),
        bridge: [0xc8a070, M('boards')], platform: M('boards'), house: HOUSES, portholes: M('lampObj', { emis: 1, c: 0xffd890 }), cargo: h.mat('cargaisonWangan', {}, 0), cargoEnd: h.mat('cargaisonWangan', {}, 1), trunk: 0x5a4636, leaf: LEAF, frond: LEAF, roche: M('concreteGray') };
      h.scene.userData.skin = Object.fromEntries(Object.entries({ ...DSK, facade: litMat('facadeWangan', 0), rez: litMat('rezWangan', 'SFHNG', '#1f8f5a'), carBody: CONT, front: litMat('entrepotWangan'), cote: h.mat('bardageWangan'), vitrine: h.mat('vitrineWangan', GLOW), enseigne: M('sodium', GLOW), hall: 0xe8e4dc, filet: 0x3a7a8a, chemise: 0x2c4a8a, pantalon: 0x4a4a52, cabine: 0xff4a8a, vitre: M('lampObj', GLOW), c: CONT }).map(([zn, m]) => [zn, typeof m === 'number' ? Object.assign(PAINT.clone(), { color: new THREE.Color(m), vertexColors: true }) : m.length ? m[1] : m])); // read by pages/gallery.html
      // dress(shape, skin, ...settings) → its [geometry, material] pairs; set(parts, list, parent): copies at [x, y, z, rotationY, scaleX, scaleY, scaleZ], one mesh each, merged in blocks by game.js
      const dress = (label, skin = {}, ...a) => Object.entries(SHAPES[label](...a)).map(([zn, g]) => { const m = skin[zn] ?? DSK[zn]; if (m === undefined) throw new Error(label + ': no material for ' + zn); if (typeof m === 'number' || Array.isArray(m)) { const [c, mt] = [].concat(m, PAINT); return [indexed(h, dyed(g, c)), mt]; } if (m.isMeshBasicMaterial) g.deleteAttribute('color'); return [indexed(h, g), m]; });
      const set = (parts, list, parent = h.scene) => { for (const p of list) for (const [g, m] of parts) { const o = new THREE.Mesh(g, m); o.position.set(p[0], p[1], p[2]); o.rotation.y = p[3] || 0; o.scale.set(p[4] || 1, p[5] || p[4] || 1, p[6] || p[4] || 1); parent.add(o); } };
      const sets = (label, zone, tints, list, skin = {}, a = []) => tints.forEach((c, i) => { const l = list.filter((p, k) => (p[7] ?? k) % tints.length === i); if (l.length) set(dress(label, { ...skin, [zone]: c }, ...a), l); }); // the same shape in several paints: element 7 picks the paint
      const CLOTHES = [[0xc8c4bc, 0x3a4256], [0x2c4a8a, 0x2a2a30], [0xb8323a, 0x4a4a52], [0x3a7a5a, 0xa89a80], [0xe0a030, 0x34405a]], crowd = (list, parent) => CLOTHES.forEach(([a, b], i) => [0, 2].forEach(pose => { const l = list.filter((p, k) => k % 5 === i && (k % 3 === 0) === (pose === 2)); if (l.length) set(dress('passantWangan', { chemise: a, pantalon: b }, pose), l, parent); }));
      const CH0 = 62, CH1 = 520, ISLAND = [-880, 1650, 1045], PH = [1568, 958]; // channel between z = CH0 and CH1; the island runs from x = ISLAND[0] to ISLAND[1], up to z = ISLAND[2]; PH: the lighthouse, at the tip of the island, in the hairpin (points 11 to 16)
      const sea = (x, z) => (z > CH0 && z < CH1) || (z >= CH1 && (x < ISLAND[0] || x > ISLAND[1] || z > ISLAND[2]));
      const tun = i => h.zone(i, 0) === 1;
      const CG0 = [880, -60], MQ = 22, basin = (x, z) => z > MQ && z <= CH0 && x > 30 && x < 1040 && Math.abs(x - 620) > 80; // marina basin, dug between the start road and the channel (the big wheel keeps its earth, at x = 620): seen from the road, the boats are 20 m away, not hidden behind the channel quay
      // above the tunnel, the ground stays at quay level: the tube passes beneath; in the access trenches, it follows the road as it descends
      const g = terrain(h, { stepSec: 16, margin: 330, ground: s => tun(S.indexOf(s)) ? 0 : Math.min(s.y, 0), hollow: (x, z) => sea(x, z) || basin(x, z) ? 13 : 0, mat: M('noise', {}, '#1a1c22', ['#22252c', '#14161a', '#2a2622']) });
      { // a 16 m grid ground cannot follow the tube (channel bed, ramps): the triangles that enter the tube or pass over the carriageway of the trenches are removed; from outside, the hull is visible
        const ge = h.scene.children[h.scene.children.length - 1].geometry, P = ge.attributes.position.array, I = ge.index.array, zs = [];
        for (let i = T.t0 - 120; i < T.t1 + 120; i++) { const k = (i + N) % N; if (tun(k) || S[k].y < -0.3) zs.push([S[k], tun(k)]); }
        const inner = (x, y, z, m) => { let b = zs[0], bd = 1e18; for (const e of zs) { const d = (e[0].x - x) ** 2 + (e[0].z - z) ** 2; if (d < bd) { bd = d; b = e; } }
          const [s, t] = b, l = Math.abs((s.x - x) * s.tz - (s.z - z) * s.tx) /* cross offset */, dy = y - s.y; return bd < (W + 30) ** 2 && l < W + 1.6 + m && (y === null || dy > -0.3 && (!t || dy < 8.5)); };
        for (let k = 0; k < I.length; k += 3) {
          const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
          if (!inner((P[a] + P[b] + P[c]) / 3, null, (P[a + 2] + P[b + 2] + P[c + 2]) / 3, 30)) continue; // far from the trenches and the tube: nothing to test
          let outOf = true;
          for (let u = 0; u <= 6 && outOf; u++) for (let v = 0; u + v <= 6; v++) { const w = 6 - u - v, f = j => (P[a + j] * u + P[b + j] * v + P[c + j] * w) / 6; if (inner(f(0), f(1), f(2), 0)) { outOf = false; break; } }
          if (!outOf) I[k] = I[k + 1] = I[k + 2] = 0;
        }
        ge.index.needsUpdate = true;
      }
      const water = M('noise', { emis: 1, rep: [300, 300] }, '#071824', ['#0f3b4a', '#0a2836', '#3a2c18']);
      // four water planes: the channel, and the sea to the west, east and south of the island
      boxMesh(h, water, 16000, 1, CH1 - CH0, 0, -3.5, (CH0 + CH1) / 2); boxMesh(h, water, 16000, 1, 8000, 0, -3.5, ISLAND[2] + 4000);
      boxMesh(h, water, 8000, 1, ISLAND[2] - CH1, ISLAND[0] - 4000, -3.5, (CH1 + ISLAND[2]) / 2); boxMesh(h, water, 8000, 1, ISLAND[2] - CH1, ISLAND[1] + 4000, -3.5, (CH1 + ISLAND[2]) / 2);
      // the land continues to the north, beyond the shaped terrain
      const plain = M('plain');
      boxMesh(h, plain, 16000, 1, 8000, 0, -1, g.box[1] - 4000); boxMesh(h, plain, 8000, 1, CH0 - g.box[1], g.box[0] - 4000, -1, (CH0 + g.box[1]) / 2); boxMesh(h, plain, 8000, 1, CH0 - g.box[1], g.box[2] + 4000, -1, (CH0 + g.box[1]) / 2);
      // streetlights: one every 40 m, on both sides; their steady passing gives the speed without any softPuffs.
      // Not in the marina (points 0 to 3: low bollards along the quay) nor in the port (points 9 to 29: the port's floodlight masts, a wild race, not a motorway)
      const masts = [], withoutLamp = i => i < pt(h, 3) || (i >= pt(h, 9) && i < pt(h, 29));
      for (let i = 0; i < N; i += 20) {
        if (h.zone(i, 0) === 1 || withoutLamp(i)) continue;
        const s = S[i];
        for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, W + 0.8); masts.push([x, s.y, z, Math.atan2(s.tx * sd, s.tz * sd)]); }
        { const [lx, lz] = edgePt(s, (i / 20) & 1 ? 1 : -1, W - 0.7); h.emis(i, lx, s.y + 9.6, lz, 0xffa040, 31, 3.2); } // sodium: one orange patch per streetlight, on one side then the other
      }
      set(dress('lampadaireWangan', { lampObj: M('sodium', GLOW) }), masts);
      // green retroreflective expressway signs: each announces what comes next (bridge, port, tunnel under the channel, center)
      const gray = M('gantryGray'), BOARDS = [[1, '湾岸線 ↑', '橋 BRIDGE 1km'], [3, '橋 BRIDGE', '港 PORT →'], [17, '港 PORT', '出口 EXIT'], [27, '海底トンネル', 'UNDERSEA 1.4km'], [29, '水深 -25m', '危険物 ✕ HAZMAT'], [39, '湾岸線 WAN-9', '都心 CENTER']], pan = M('panneauxWangan', { emis: 1, retroRefl: 0.7 }, BOARDS.flatMap(([, a, b]) => [a, b]));
      BOARDS.forEach(([ip], i) => { const p = dress('portiqueRoute', { structure: 0x8a9098, signLeft: pan, signRight: pan }, W); // one sheet for the twelve boards: each takes its cell
        p.filter(([, m]) => m === pan).forEach(([g], k) => { const u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (u.getX(j) + k) / 2, 1 - (i + 1 - u.getY(j)) / BOARDS.length); });
        set(p, [[0, 0, 0]], marker(h, S[pt(h, ip)])); });
      // cable-stayed bridge over the channel: two H-shaped pylons, cables running to the deck
      const wires = [], beaconList = [], pylon = dress('pyloneWangan', { concretePart: M('whiteBridge') }), legX = y => 11.6 - (y - 4) * 0.08, cableM = new THREE.MeshBasicMaterial({ color: 0x6e7480 }), cables = [];
      for (const [px, pz] of [[1407, 215], [1402, 430]]) {
        const i0 = near(h, px, pz), s = S[i0];
        set(pylon, [[0, -46, 0]], marker(h, s));
        for (const sd of [-1, 1]) {
          { const [ax, az] = edgePt(s, sd, 8.2); beaconList.push(ax, s.y + 51, az); }
          for (let j = 6; j <= 50; j += 4) for (const dir of [-1, 1]) { const y = 20 + (j - 6) * 0.58, [ax, az] = edgePt(s, sd, legX(y)), q = S[(i0 + dir * j + N) % N], [bx, bz] = edgePt(q, sd, W + 1); wires.push(ax, s.y + y, az, bx, q.y + 0.6, bz); cables.push([[ax, s.y + y, az], [bx, q.y + 0.6, bz]]); }
        }
      }
      // each stay is a bar 10 cm thick, and a line one pixel wide inside it: from afar the bar is thinner than a pixel and would break into dashes, the line holds
      const fgm = new THREE.BufferGeometry(); fgm.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); h.scene.add(new THREE.LineSegments(fgm, new THREE.LineBasicMaterial({ color: 0x8a909c })));
      { const g = SHAPES.forgeWangan(f => { for (const [a, b] of cables) f.beam('c', a, b, 0.1, 0.1, 1, { skip: 'xX' }); }).c; g.deleteAttribute('color'); h.scene.add(new THREE.Mesh(g, cableM)); }
      { const i0 = near(h, 1340, 150), n = (near(h, 1410, 640) - i0 + N) % N, steel = h.mat('metalPale', { c: 0x8a929c, side: THREE.DoubleSide }), lamps = []; // the deck: steel box girder under the road, walkway along each wall, a row of small lamps on its edge
        for (const sd of [-1, 1]) { h.ribbon(i0, n, sd * W, 0.25, sd * (W + 1.6), 0.25, steel, 8); h.ribbon(i0, n, sd * (W + 1.6), 0.45, sd * (W + 1.3), -1.4, steel, 8); h.ribbon(i0, n, sd * (W + 1.3), -1.4, sd * (W - 2.4), -3.2, steel, 8); for (let k = 0; k < n; k += 4) { const s = S[(i0 + k) % N], [x, z] = edgePt(s, sd, W + 1.65); lamps.push(x, s.y + 0.2, z); } }
        h.ribbon(i0, n, -(W - 2.4), -3.2, W - 2.4, -3.2, steel, 8);
        dots(lamps, [1, 0.88, 0.69]); }

      // ---------- the submerged tunnel: access trenches, tunnel portals, ventilation towers, buoys marking the tube across the channel ----------
      const concretePart = M('concretePart'), berm = [];
      for (let i = 0; i < N; i += 4) { // trench retaining walls: from the foot of the road to quay level, topped by a 30 m flat area
        const s = S[i]; if (tun(i) || s.y > -0.3 || s.y < -20) continue;
        for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, W + 15.6), ht = 1.4 - s.y; berm.push([x, s.y - 1 + ht / 2, z, h.across(s), 1, ht, 1]); }
      }
      inst(h, h.geo('berm'), M('concreteGray'), berm);
      { // what the driver sees of them: ribbed panels hung from the quay level, a pale coping, a pillar every 8 m and, on every other one, a lamp
        const TOP = 1.45, cut = i => !tun(i) && S[i].y < -0.3 && S[i].y > -20, P = [], U = [], C = [], pillars = [], lampsT = [], quad = (q, u, k) => { for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...q[j]); U.push(...u[j]); C.push(k, k, k); } };
        for (let i = 0; i < N; i++) { if (!cut(i) || !cut((i + 1) % N)) continue; const a = S[i], b = S[(i + 1) % N];
          for (const sd of [-1, 1]) { const v = (s, o, y) => { const [x, z] = edgePt(s, sd, W + o); return [x, y, z]; }, u = i / 4, u1 = u + 0.25, line = (o0, y0, o1, y1, k) => quad([v(a, o0, y0(a)), v(b, o0, y0(b)), v(b, o1, y1(b)), v(a, o1, y1(a))], [y0(a), y0(b), y1(b), y1(a)].map((y, j) => [j === 1 || j === 2 ? u1 : u, (y - TOP) / 8]), k), at = y => () => y;
            line(0.52, s => s.y - 0.5, 0.52, at(TOP), 1); line(0.24, at(TOP - 0.1), 0.24, at(TOP + 0.3), 1.5); line(0.24, at(TOP + 0.3), 0.9, at(TOP + 0.3), 1.7); line(0.24, at(TOP - 0.1), 0.52, at(TOP - 0.1), 0.4);
            if (i % 4 === 0) { const [x, z] = edgePt(a, sd, W + 0.45), ht = TOP - a.y + 0.4; pillars.push([x, a.y - 0.5 + ht / 2, z, h.across(a), 0.3, ht, 0.7]); if (i % 8 === 0 && ht > 3) { const [lx, lz] = edgePt(a, sd, W + 0.24); lampsT.push([lx, TOP - 0.45, lz, h.across(a), 0.14, 0.24, 1.1]); } } } }
        const G = new THREE.BufferGeometry(); for (const [n, A, k] of [['position', P, 3], ['uv', U, 2], ['color', C, 3]]) G.setAttribute(n, new THREE.Float32BufferAttribute(A, k)); G.computeVertexNormals();
        h.scene.add(new THREE.Mesh(G, h.mat('murTranchee', { side: THREE.DoubleSide, vertexColors: true }))); inst(h, h.geo('blk'), concretePart, pillars); inst(h, h.geo('blk'), M('sodium', GLOW), lampsT); }
      const SIGNS = { sign: M('ecriteauxWangan', GLOW), light: M('sodium', GLOW), nose: M('striping', GLOW), pink: M('lampObj', { emis: 1, c: 0xff3a8a }), green: 0x1f8f5a, gold: 0xe8c040, chestnut: 0x7a4428, concreteGray: M('concreteGray'), boards: M('boards', { c: 0xd8b07a }) }, on = (label, i, rv = 0, x = 0, ...a) => { const r = marker(h, S[(i + N) % N]); r.rotation.y += rv; set(dress(label, SIGNS, ...a), [[x, 0, 0]], r); };
      on('teteTunnelWangan', T.t0, 0, 0, W); on('teteTunnelWangan', T.t1, Math.PI, 0, W); on('gabaritWangan', T.t0 - 13, 0, 0, W); on('gabaritWangan', T.t1 + 13, Math.PI, 0, W);
      // inside: a ring at the joint of the tube elements every 100 m, jet fans between them, an emergency station on one side then the other
      for (let i = T.t0 + 24, k = 0; i < T.t1 - 8; i += 25, k++) { if (k % 2 === 0) { on('anneauWangan', i, 0, 0, W); continue; } if (k % 4 === 1) on('ventilateurWangan', i); const s = S[i % N], sd = k % 4 === 1 ? 1 : -1, [x, z] = edgePt(s, sd, W - 0.02); set(dress('secoursWangan', SIGNS), [[x, s.y, z, Math.atan2(s.tz * sd, -s.tx * sd)]]); h.emis(i % N, x + s.tz * sd * 1.2, s.y + 4, z - s.tx * sd * 1.2, 0x50ff90, 12, 1.4, 1); }
      const shutters = M('shutters'), quay = M('asphalt'), lightsRed = [];
      { const s = S[T.t0], [x, z] = edgePt(s, 1, W + 46), r = marker(h, s); r.position.set(x, g.hAt(x, z), z); h.pose('ventilationTower', { shutters, concretePart }, r, [0, 0, 18], 24); lightsRed.push(x, 46, z); }
      { const s = S[T.t1], [x, z] = edgePt(s, -1, W + 40), r = marker(h, s); r.position.set(x, g.hAt(x, z), z); h.pose('ventilationTower', { shutters, concretePart }, r, [0, 0, -18], 20); lightsRed.push(x, 42, z); }
      // in the middle of the channel, on the tube's axis: the ventilation tower's island, and two rows of yellow buoys forbidding mooring above the tunnel
      const iv = S[near(h, -615, 300)], island = new THREE.Group(); island.position.set(iv.x, 0, iv.z); island.rotation.y = h.across(iv) + Math.PI / 2; h.scene.add(island);
      h.pose('islandVentilation', { quay, defense: M('defense') }, island); h.pose('ventilationTower', { shutters, concretePart }, island, [0, 0, 0], 34); lightsRed.push(iv.x, 50, iv.z);
      const buoys = [], lightsBuoys = [];
      for (let i = T.t0; i < T.t1; i += 10) { const s = S[i]; if (!sea(s.x, s.z)) continue; for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, 60); buoys.push([x, -3.2, z]); lightsBuoys.push(x, -0.6, z); } }
      inst(h, h.geo('buoy'), M('metalPale', { c: 0xffc81a }), buoys);
      const fb = new THREE.BufferGeometry(); fb.setAttribute('position', new THREE.Float32BufferAttribute(lightsBuoys, 3));
      const ptsBuoys = new THREE.Points(fb, new THREE.PointsMaterial({ color: 0xffc81a, size: 3, sizeAttenuation: false })); ptsBuoys.frustumCulled = false; h.scene.add(ptsBuoys);

      // ---------- the port island: quay, container yards in uneven blocks, machinery, lighting masts ----------
      // spots kept free (x, z, radius): under the gantries spanning the road (points 18 to 28; the one at j = 140 runs ±20 m)
      const i0E = pt(h, 18), nE = (pt(h, 28) - i0E + N) % N, jCranes = [], iPm = (i0E + 142) % N, boreHoles = [[S[iPm].x, S[iPm].z, 38]];
      for (let j = 420; j < nE - 40; j += 280) { jCranes.push(j); const q = S[(i0E + j) % N]; boreHoles.push([q.x, q.z, 24]); }
      const axis = S[near(h, -615, 560)].x, free = (x, z, m = 14) => g.dAt(x, z) > W + m && (z > 700 || Math.abs(x - axis) > 90) && Math.hypot(x - PH[0], z - PH[1]) > 30 && // nothing on the tunnel's axis: from the trench, the channel can be seen; nothing against the lighthouse
         g.hAt(x, z) > -1.5 && z > CH1 + 4 && z < ISLAND[2] - 12 && x > ISLAND[0] + 10 && x < ISLAND[1] - 10 && boreHoles.every(([tx, tz, r]) => Math.hypot(x - tx, z - tz) > r);
      // the port ground: concrete slabs, sunken rails, a yellow lane, storage bays, puddles (textures-wangan.js); west of the tunnel trench, the old quay platform
      boxMesh(h, M('groundPort'), ISLAND[1] + 500, 0.3, ISLAND[2] - CH1 - 2, (ISLAND[1] - 500) / 2, -0.2, (CH1 + 2 + ISLAND[2]) / 2);
      boxMesh(h, M('park'), 360, 0.3, 74, ISLAND[0] + 200, -0.2, CH1 + 37);
      const cols = [0xb8442c, 0x2c6ab8, 0xc9a02c, 0x3a8a5a, 0xd8d4cc, 0x7a3a6a, 0x1a4a5a], piers = cols.map(() => []), riders = [], gantries = [];
      // a block = rows of containers (along X) over several lanes (Z); each block has its dominant company, its filling, its gaps
      const blocks = [], blk = (x0, z0, C, R, fill) => { blocks.push([x0 - 1, z0 - 1, x0 + C * 12.8 + 1, z0 + R * 2.9 + 1]);
        const dom = rnd() * cols.length | 0;
        const H = [], hAt = (c, r) => (H[c] && H[c][r]) || 0;
        for (let c = 0; c < C; c++) { H[c] = []; for (let r = 0; r < R; r++) { const curb = Math.min(c, C - 1 - c, r, R - 1 - r) === 0 ? 1 : 0; H[c][r] = Math.max(1, Math.min(5, Math.round(fill - curb + (rnd() - 0.5) * 2.6))); } } // the block already arrives cut to the road: no hole
        for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
          const x = x0 + c * 12.8 + 6, z = z0 + r * 2.9 + 1.25, n = H[c][r], vu = Math.min(hAt(c - 1, r), hAt(c + 1, r), hAt(c, r - 1), hAt(c, r + 1)); // below this level, the container is buried between its neighbours: we do not draw it
          const pier = [], k0 = Math.max(0, Math.min(vu, n - 1));
          for (let k = k0; k < n; k++) { const high = k === n - 1, col = rnd() < 0.55 ? dom : rnd() * cols.length | 0; pier.push([col, [x + (high ? (rnd() - 0.5) * 0.5 : 0), g.hAt(x, z) + 1.3 + k * 2.6, z, high ? (rnd() - 0.5) * 0.05 : 0, rnd() < 0.15 ? 0.5 : 1, 1, 1]]); }
          // hidden faces (8th value): 1 = underside (on the ground, or on a whole container), 2 = top (under a whole container that is not the last one, standing upright)
          pier.forEach(([col, p], j) => { p[7] = (k0 + j === 0 || j > 0 && pier[j - 1][1][4] === 1 ? 1 : 0) | (j < pier.length - 2 && pier[j + 1][1][4] === 1 ? 2 : 0); piers[col].push(p); });
        }
        if (rnd() < 0.5 && R <= 7 && free(x0 + C * 6.4, z0 + R * 1.45, 6)) gantries.push([x0 + (0.2 + rnd() * 0.6) * C * 12.8, g.hAt(x0, z0), z0 + R * 1.45, Math.PI / 2]);
      };
      // rows of blocks across the whole island, from the back of the quay gantries to the south edge; a block stops dead 4 m behind the low wall (its columns that a container would hit on the road are removed)
      const freeCol = (x0, z0, c, R) => { for (let r = 0; r < R; r++) for (const dx of [-6.4, 6.4]) for (const dz of [-1.45, 1.45]) if (!free(x0 + c * 12.8 + 6 + dx, z0 + r * 2.9 + 1.25 + dz, 4)) return false; return true; };
      for (let z0 = 580; z0 < ISLAND[2] - 34; z0 += 40 + (rnd() * 10 | 0)) for (let x0 = ISLAND[0] + 20 + rnd() * 30; x0 < ISLAND[1] - 40;) {
        const C0 = 4 + (rnd() * 7 | 0), R = 4 + (rnd() * 4 | 0), t = rnd(), L = C0 * 12.8;
        let c0 = 0; while (c0 < C0 && !freeCol(x0, z0, c0, R)) c0++; let c1 = c0; while (c1 < C0 && freeCol(x0, z0, c1, R)) c1++;
        const C = c1 - c0; if (C < 2) { x0 += L + 14; continue; } // block eaten by the road: the verge stays empty, filled lower down (machines, pallets)
        if (t < 0.15) { // empty zone: a few containers set askew, a rider waiting
          for (let k = rnd() * 4 | 0; k > 0; k--) { const x = x0 + rnd() * L, z = z0 + rnd() * 20; if (free(x, z)) piers[rnd() * cols.length | 0].push([x, g.hAt(x, z) + 1.3, z, rnd() * 3.14, 1, 1, 1, 1]); }
          const x = x0 + rnd() * L, z = z0 + 10; if (free(x, z, 18)) riders.push([x, g.hAt(x, z), z, rnd() < 0.5 ? 0 : 0.2]);
        } else blk(x0 + c0 * 12.8, z0, C, R, t < 0.4 ? 1.5 : t < 0.85 ? 3 : 4.2);
        const walkway = 14 + rnd() * 22, x = x0 + L + walkway / 2, z = z0 + 9; // the aisle that follows: a rider sometimes passes through it
        if (rnd() < 0.45 && free(x, z, 18)) riders.push([x, g.hAt(x, z), z, Math.PI / 2 + (rnd() - 0.5) * 0.2]);
        x0 += L + walkway;
      }
            const lodOf = p => g.dAt(p[0], p[2]) > 45 ? 1 : 0; // the machines deep in the yard: few faces
      for (const lo of [0, 1]) { [0, 1].forEach(v => set(dress('cavalierWangan', { carBody: [cols[v ? 1 : 0], CONT] }, v, lo), riders.filter((p, k) => k % 2 === v && lodOf(p) === lo))); set(dress('portiqueParc', { structure: 0x2c6ab8 }, 24, 1, lo), gantries.filter(p => lodOf(p) === lo)); }
      // the quay: gantries over the moored ships, quay tractors waiting under the gantries
      const crane = [0, 1].map(v => dress('portiqueQuai', { structure: 0xd0482e, carBody: [cols[2], CONT] }, v));
      for (const cx of [-150, -40, 70, 620, 740, 930]) { set(crane[cx % 20 ? 1 : 0], [[cx, 0, CH1]]); beaconList.push(cx, 70.5, CH1 + 26); }
      const tractors = [];
      for (let k = 0; k < 16; k++) { const x = -260 + rnd() * 1250, z = CH1 + 8 + rnd() * 14; if (Math.abs(x - 280) > 180) tractors.push([x, 0, z, (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.3]); }
      // ---------- the port verges (points 9 to 29), between the low wall and the blocks: the port is working, the race passes at the midpoint. Parked trucks, forklifts, pallets, site barriers ----------
      { const outsideBlock = (x, z) => !blocks.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]), carts = [], pallet = [[], []], barr = []; let hz = 11; const al = () => (hz = hz * 16807 % 2147483647) / 2147483647; // hasard propre
        const i09 = pt(h, 9), n9 = (pt(h, 29) - i09 + N) % N;
        for (let j = 4; j < n9; j += 5) { const s = S[(i09 + j) % N], ry = h.across(s) + Math.PI / 2;
          for (const sd of [-1, 1]) { const u = al(), [x, z] = edgePt(s, sd, W + 4 + al() * 14); if (!free(x, z, 3) || !outsideBlock(x, z)) continue;
            if (u < 0.1) { const [x2, z2] = edgePt(s, sd, W + 6); if (free(x2, z2, 5) && outsideBlock(x2 + s.tx * 10, z2 + s.tz * 10) && outsideBlock(x2 - s.tx * 10, z2 - s.tz * 10)) tractors.push([x2, 0, z2, ry + (sd > 0 ? 0 : Math.PI)]); } // a truck parked alongside, waiting
            else if (u < 0.2) carts.push([x, 0, z, al() * 6.3]);
            else if (u < 0.48) { const n = 1 + (al() * 4 | 0); for (let k = 0; k < n; k++) { const f = al() < 0.5 ? 1 : 0; pallet[f].push([x + (al() - 0.5) * 3, 0, z + (al() - 0.5) * 3, al() * 0.4, 1, f ? 1 : 1 + (al() * 6 | 0), 1]); } } // stacks of empty pallets (stretched upward) or wrapped
            else if (u < 0.56) for (let k = -1; k <= 1; k++) barr.push([x + s.tx * k * 2.7, 0, z + s.tz * k * 2.7, h.across(s)]); } }
        set(dress('chariotWangan', { steelMat: 0x6a6e76 }), carts);
        // larger groups behind the verge, in turn: a reach stacker setting a container down, refrigerated containers behind their walkways, a pair of fuel tanks, the site offices (containers with windows, their stair), chassis in a row
        { const taken = [], room = (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].every(([a, b]) => free(x + a, z + b, 4) && outsideBlock(x + a, z + b)) && taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > r + q), KIND = [['s', 10, 14], ['r', 9, 12], ['o', 9, 13], ['c', 9, 12], ['t', 18, 26]], G = { s: [[], []], r: [], o: [], t: [], c: [] }, boxes = [[], [], []]; let q = 0;
          for (let j = 10; j < n9; j += 9) for (const sd of j % 2 ? [-1, 1] : [1, -1]) { const s = S[(i09 + j) % N], [kd, r, off] = KIND[q % KIND.length], [x, z] = edgePt(s, sd, W + off), ry = Math.atan2(-s.tz, s.tx), at = (a, b) => [x + s.tx * a - s.tz * sd * b, z + s.tz * a + s.tx * sd * b]; // at(along the road, away from it)
            if (!room(x, z, r)) continue; taken.push([x, z, r]); q++;
            if (kd === 's') { G.s[0].push([x, 0, z, ry]); boxes[q % 3].push([x + Math.cos(ry) * 7.4, 3.85, z - Math.sin(ry) * 7.4, ry + Math.PI / 2]); }
            else if (kd === 'r') { const [px, pz] = at(0, -2.2), face = Math.atan2(s.tz * sd, -s.tx * sd); G.r.push([px, 0, pz, face]); for (let k = 0; k < 3; k++) { const [bx, bz] = at(0, 0); boxes[2].push([bx, 1.3 + k * 2.6, bz, ry]); } h.emis((i09 + j) % N, px, 5, pz, 0xe8f0ff, 24, 1.6); }
            else if (kd === 'o') { const [bx, bz] = at(0, 2); G.o.push([bx, 0, bz, Math.atan2(s.tz * sd, -s.tx * sd)]); h.emis((i09 + j) % N, x, 4, z, 0xffe0a8, 24, 0.9); }
            else if (kd === 't') for (const a of [-8.6, 8.6]) { const [bx, bz] = at(a, 0); G.t.push([bx, 0, bz, a]); }
            else for (const b of [-4, 0, 4]) { const [bx, bz] = at(b, b); G.c.push([bx, 0, bz, ry]); } }
          set(dress('stackerWangan', { structure: 0xd8402a }), G.s[0]); set(dress('passerelleReefer'), G.r); set(dress('bureauxWangan', { front: litMat('bureauxWangan') }), G.o); set(dress('cuveWangan', { structure: 0x7a828c }), G.t); set(dress('remorquePlateau', {}, 0), G.c);
          boxes.forEach((l, i) => { if (l.length) set([[dyed(SHAPES.conteneurWangan(12.2, ''), [cols[1], cols[3], 0xa8b0b6][i]), CONT]], l); }); }
        insts(h, 'pallets', { wood: M('boards', { c: 0xc8a878 }) }, pallet[0], { a: [1, false] }); insts(h, 'pallets', { wood: M('boards', { c: 0xc8a878 }), film: M('metalPale', { c: 0xc8d4dc }) }, pallet[1], { a: [1, true] });
        insts(h, 'barrierRail', { striping: M('striping', GLOW), blinker: M('blinker', GLOW) }, barr); }
      sets('tracteurWangan', 'cabin', [0xe0b020, 0xe8e4dc, 0x2c6ab8], tractors);
      sets('remorqueConteneur', 'carBody', cols.slice(0, 5).map(c => [c, CONT]), tractors.filter((p, k) => k % 3));
      // lighting masts: white light over the parks; those along the road light it
      const masts35 = [];
      for (let x = ISLAND[0] + 60; x < ISLAND[1] - 40; x += 130) for (const z of [CH1 + 30, 700, 818, 1000]) {
        const xx = x + (z % 3) * 20; if (!free(xx, z, 6)) continue; masts35.push([xx, g.hAt(xx, z), z]);
        if (g.dAt(xx, z) < 60) h.emis(near(h, xx, z), xx, 33, z, 0xe8f0ff, 70, 1.6);
      }
      // ---------- crossing the port (points 9 to 29): no container walls along the road, the park blocks stop dead behind the low wall;
      // two park gantries straddle the road (a third one rolls, lower down), low white floodlight masts (the hard white of the quays against the orange of the sodium)
      { const cranes = jCranes.map(j => { const s = S[(i0E + j) % N]; return [s.x, s.y, s.z, h.across(s)]; });
        set(dress('portiqueParc', {}, 32), cranes);
        const i09 = pt(h, 9), n9 = (pt(h, 29) - i09 + N) % N;
        for (let j = 18; j < n9; j += 36) { const i = (i09 + j) % N, s = S[i], sd = (j / 36) & 1 ? 1 : -1, [x, z] = edgePt(s, sd, W + 2.5); // one floodlight every 72 m, alternating sides
          masts35.push([x, g.hAt(x, z), z]); h.emis(i, x - s.tz * sd * -4, s.y + 20, z + s.tx * sd * -4, 0xe8f0ff, 48, 2.2); } }
      // the containers: one mesh each, which the merge cuts into slabs (those out of view are no longer drawn), without the faces a neighbour hides; one drawing for all, the company's paint goes into the vertices. A half (p[4] = 0.5) is a pair of 6.1 m boxes, the second in the next paint
      cols.forEach((c, i) => ['', 'y', 'Y', 'yY'].forEach((skip, v) => { const l = piers[i].filter(p => (p[7] || 0) === v); if (!l.length) return; const full = [[dyed(SHAPES.conteneurWangan(12.2, skip), c), CONT]], half = [c, cols[(i + 2) % cols.length]].map(q => [[dyed(SHAPES.conteneurWangan(6.06, skip), q), CONT]]);
        for (const p of l) if (p[4] !== 0.5) set(full, [p.slice(0, 4)]); else half.forEach((q, k) => { const d = k ? 3.07 : -3.07; set(q, [[p[0] + Math.cos(p[3]) * d, p[1], p[2] - Math.sin(p[3]) * d, p[3]]]); }); }));
      set(dress('matPort', { mat: 0x9aa0a8 }), masts35);

      // ---------- ships: two container ships at the quay, tugs, ships at anchor offshore, and two passing through the channel above the tunnel ----------
      const nav = (hull, chimney) => ({ hull, chimney, whiteN: 0xe8e8e4 });
      const bays = (L, f) => Array.from({ length: Math.floor((L - 48) / 13.2) }, () => Math.max(1, Math.min(6, Math.round(f + (rnd() - 0.5) * 3))));
      const lightsNav = [], ship = (L, type, hull, funnel, x, z, ry, f = 4, dyn) => { const p = new THREE.Group(); p.userData.dyn = dyn; p.position.set(x, -3, z); p.rotation.y = ry; h.scene.add(p); set(dress('navireWangan', nav(hull, funnel), L, type, type === 'containers' ? bays(L, f) : []), [[0, 0, 0]], p); if (dyn) weld(h, p); return p; }; // only the passing ships move: the others are merged into the scenery
      for (const [L, x, hull, funnel, f] of [[250, -40, 0x1a2a4a, 0xc8442c, 4.5]]) { ship(L, 'containers', hull, funnel, x, CH1 - 16, 0, f); lightsNav.push(x + L / 2 - 6, 19, CH1 - 16, x - L / 2 + 14, 36, CH1 - 16); }
      // ---------- the coaster that moves on from lap to lap (3-lap cycle): at the quay on lap 1, it passes under the cable-stayed bridge on lap 2 (seen from the road, on the approach and on the bridge),
      // offshore on lap 3; back at the quay during the lap-3 tunnel, where no one sees it. Its position depends only on the laps of the car the view follows (tick.view, below):
      // nothing changes for the physics or for the ghost. It stays in the channel, under the bridge between two piers (z = 342: piers at 312 and 372) ----------
      const cabo = new THREE.Group(); cabo.userData.dyn = 1; h.scene.add(cabo); cabo.position.y = -3;
      set(dress('navireWangan', nav(0x2e5a3a, 0xe8e4dc), 170, 'containers', bays(170, 3).map(n => Math.min(4, n)), 24 / 26, 0.68), [[0, 0, 0]], cabo); weld(h, cabo);
      if (window.SOUND) SOUND.spots(h.M.id, [{ p: cabo.position, sound: 'dieselArea51', r: 260, vol: 0.45 }, { p: { x: 620, y: 3, z: 30 }, sound: 'fans', r: 160, vol: 0.4 }, { p: { x: 620, y: 3, z: 30 }, hit: 'cheer', every: [4, 9], r: 160, vol: 0.9 }]); // its engine, felt on the bridge; the people at the foot of the wheel
      { const lp = [79, 16, 0, -73, 25.5, 0, -85, 9, 0]; for (let x = -60; x <= 70; x += 6) lp.push(x, 8.2, -12.2, x, 8.2, 12.2); // masthead and stern lights, bridge ramps: the coaster is seen at night, from afar
        const fc = new THREE.BufferGeometry(); fc.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
        const pc = new THREE.Points(fc, new THREE.PointsMaterial({ color: 0xfff2d0, size: 2.5, sizeAttenuation: false, fog: false })); pc.frustumCulled = false; cabo.add(pc);
        const fv = new THREE.BufferGeometry(); fv.setAttribute('position', new THREE.Float32BufferAttribute([-82, 17, 12.5, -82, 17, -12.5], 3)); fv.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.1, 0.1, 0.1, 1, 0.3], 3)); // port red, starboard green
        const pv = new THREE.Points(fv, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, fog: false })); pv.frustumCulled = false; cabo.add(pv); }
      const PATH = [[690, CH1 - 16], [1050, 490], [1250, 420], [1405, 342], [1700, 330], [2300, 300], [2600, 290]], CL = [0];
      for (let k = 1; k < PATH.length; k++) CL.push(CL[k - 1] + Math.hypot(PATH[k][0] - PATH[k - 1][0], PATH[k][1] - PATH[k - 1][1]));
      const overPath = d => { d = Math.max(0, Math.min(CL[CL.length - 1], d)); let k = 1; while (k < CL.length - 1 && CL[k] < d) k++; const f = (d - CL[k - 1]) / (CL[k] - CL[k - 1]), a = PATH[k - 1], b = PATH[k]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
      const sP = CL[3], sL = CL[5], sF = CL[6], smooth = t => t * t * (3 - 2 * t), between = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
      const trackPath = u => { const f = ((u % 3) + 3) % 3; // u: car laps, along the lap (1.5 = mid lap 2) → distance travelled on the path
        if (f < 0.75 || f >= 2.85) return 0; // at the quay (lap 1, and back at the exit of the lap-3 tunnel)
        if (f < 1.1) return smooth(between(f, 0.75, 1.1)) * (sP - 100); // it casts off during the tunnel and the city: seen from afar, it glides
        if (f < 1.45) return sP - 100 + (f - 1.1) / 0.35 * 320; // passing under the bridge, at ship speed (9 m/s): the car approaches the bridge around 1.15 and crosses it around 1.25
        if (f < 2) return sP + 220 + smooth(between(f, 1.45, 2)) * (sL - sP - 220); // it gains open water while the car is in the port and the tunnel
        return sL + (f - 2) / 0.85 * (sF - sL); }; // offshore, it slowly moves away
      const lapCount = new WeakMap(), placeCabo = car => { // counts the laps of each car: in a race, dist accumulates; in solo, the session brings it back to 0 at each lap
        let e = lapCount.get(car); if (!e) lapCount.set(car, e = { n: 0, prev: car.dist }); if (car.dist < e.prev - N / 2) e.n++; e.prev = car.dist;
        const d = trackPath(Math.max(0, e.n + car.dist / N)), [x, z] = overPath(d), [x2, z2] = overPath(d + 30), [x1, z1] = overPath(d - 30);
        cabo.position.x = x; cabo.position.z = z; cabo.rotation.y = d > 0 ? Math.atan2(-(z2 - z1), x2 - x1) : 0; };
      const tug = (x, z, ry, dyn) => { const p = new THREE.Group(); p.userData.dyn = dyn; p.position.set(x, -3, z); p.rotation.y = ry; h.scene.add(p); set(dress('remorqueurWangan', nav(0xc8302c, 0x3a3a44)), [[0, 0, 0]], p); if (dyn) weld(h, p); return p; };
      tug(330, CH1 - 22, 0.3); tug(360, CH1 - 40, -0.2); // away from the coaster's path (below)
      for (let k = 0; k < 7; k++) { // at anchor, south of the island: the bow faces the current, anchor lights
        const L = 160 + rnd() * 110, x = -900 + k * 420 + rnd() * 150, z = ISLAND[2] + 260 + rnd() * 900, ry = 0.6 + (rnd() - 0.5) * 0.3;
        ship(L, k % 3 ? 'bulk' : 'containers', [0x2a1a1a, 0x1a2a4a, 0x3a3a40][k % 3], [0xe8e4dc, 0xc8442c, 0x2c6ab8][k % 3], x, z, ry, 2.5);
        lightsNav.push(x + Math.cos(ry) * L / 2, 12, z - Math.sin(ry) * L / 2, x, 30, z);
      }
      // in the channel, on a loop: heading east in the north, turn around, heading west in the south; the tug follows the first
      const passers = [[ship(170, 'containers', 0x3a1a2a, 0xf4f0e0, 0, 0, 0, 3.5, 1), 0], [ship(150, 'bulk', 0x1a3a3a, 0xc8442c, 0, 0, 0, 4, 1), 0.25], [ship(190, 'containers', 0x1a2a4a, 0xe8b02c, 0, 0, 0, 4, 1), 0.5], [ship(140, 'ferry', 0xe8e8e4, 0x2c6ab8, 0, 0, 0, 4, 1), 0.75], [tug(0, 0, 0, 1), 0.04]];
      // opposite the entrance, at the quay on the city bank: a night ferry, fully lit, beside the tube (its hull would drop into the tunnel)
      ship(180, 'ferry', 0xe8e8e4, 0xc8302c, axis + 110, CH0 + 15, Math.PI);
      const BX0 = -1500, BX1 = 1000, BR = 110, BZ = 310, LB = 2 * (BX1 - BX0) + 2 * Math.PI * BR;
      const loopSec = (u, p) => { // u from 0 to 1 along the loop
        let d = (u % 1) * LB; const dr = BX1 - BX0, dc = Math.PI * BR;
        if (d < dr) { p.position.set(BX0 + d, -3, BZ + BR); p.rotation.y = 0; return; } d -= dr;
        if (d < dc) { const a = d / BR; p.position.set(BX1 + Math.sin(a) * BR, -3, BZ + Math.cos(a) * BR); p.rotation.y = a; return; } d -= dc;
        if (d < dr) { p.position.set(BX1 - d, -3, BZ - BR); p.rotation.y = Math.PI; return; } d -= dr;
        const a = d / BR; p.position.set(BX0 - Math.sin(a) * BR, -3, BZ - Math.cos(a) * BR); p.rotation.y = Math.PI + a;
      };
      dots(lightsNav, [1, 0.95, 0.82], 1);

      // ---------- the city, to the north: towers with lit windows lining the expressway, taller toward the inside ----------
      const FACADES = [0, 1, 2].map(k => litMat('facadeWangan', k)), REZ = [['SFHNG', '#1f8f5a'], ['BFNFBG', '#3a7ac8'], ['HFFSG', '#e07a1a']].map(a => litMat('rezWangan', ...a)), tl = [[], [], []], signs = [];
      const tower = (x, y, z, w, d, n, kind, seed, near) => set(dress('tourWangan', { facade: FACADES[kind], rez: REZ[seed % 3], beton: [[0xc8c4c0, 0x8a96a6, 0xb8a090][kind], M('concretePart')] }, w, d, n, kind, seed, near), [[x, y, z]]);
      for (let gx = g.box[0] + 30; gx < g.box[2] - 30; gx += 58) for (let gz = g.box[1] + 30; gz < CH0 - 60; gz += 58) {
        const x = gx + rnd() * 16, z = gz + rnd() * 16, d = g.dAt(x, z);
        if (d < W + 26 || g.hAt(x, z) < -1.5 || Math.hypot(x - 860, z + 70) < 70) continue; // the crane worksite square (lower down)
        const hh = 26 + rnd() * 40 + Math.min(120, d * 0.35) * rnd(), w = 24 + 6 * Math.round(rnd() * 3), k = rnd() * 3 | 0, seed = rnd() * 97 | 0, n = Math.round((hh - 4.5) / 3), nearby = d < 85; // whole bays of 3 m and storeys of 3 m
        if (d < W + 4 + w * 0.75) continue; tl[k].push([x, hh / 2, z, 0, w, hh, w]); tower(x, -0.4, z, w, w, n, k, seed, nearby ? 1 : 0);
        if (nearby) { const s = S[near(h, x, z)], dx = s.x - x, dz = s.z - z, ax = Math.abs(dx) > Math.abs(dz), ox = ax ? Math.sign(dx) : 0, oz = ax ? 0 : Math.sign(dz), e = (seed & 1 ? 1 : -1) * w * 0.38; signs.push([x + ox * (w / 2 + 2.1) + (ax ? 0 : e), 5.4 + seed % 3, z + oz * (w / 2 + 2.1) + (ax ? e : 0), Math.atan2(-oz, ox), seed]); }
      }
      // vertical shop signs across the pavement of the towers along the road: common words only (sushi, pharmacy, karaoke, parking, bath house, coffee)
      { const board = h.mat('enseignesWangan', GLOW); [2, 2, 4, 3, 3, 2].forEach((n, i) => { const l = signs.filter(p => p[4] % 6 === i).map(p => p.slice(0, 4)); if (l.length) set(dress('enseigneWangan', { enseigne: board }, i, n), l); }); }
      // ---------- at ground level between the towers, now that the road runs there (points 36 to 3: tunnel return and straight): kerbed pavements, parked cars, pallets, trolleys, site barriers ----------
      { const i0 = pt(h, 36), n = (pt(h, 3) - i0 + N) % N, walk = M('slabsQuay', { c: 0x8c909a, rep: [0.55, 1] });
        for (const sd of [-1, 1]) { h.ribbon(i0, n, sd * (W + 0.6), 0.15, sd * (W + 5), 0.15, walk, 8); h.ribbon(i0, n, sd * (W + 5), 0.15, sd * (W + 5), -2, concretePart, 8); } // the pavement and its kerb, down to the ground
        const insideTower = (x, z, m) => tl.some(l => l.some(t => Math.abs(x - t[0]) < t[4] / 2 + m && Math.abs(z - t[2]) < t[6] / 2 + m)),
          avoid = [[-450, -245, 45], [-175, -95, 30], [CG0[0] - 20, CG0[1], 50]], // toll, hotel sign, crane worksite
          ok = (x, z, m) => z < -2 && g.hAt(x, z) > -1.5 && !insideTower(x, z, m) && avoid.every(([ex, ez, r]) => Math.hypot(x - ex, z - ez) > r);
        const autoList = [], carts = [], pallet = [], barr = [], tints = AUTO; let hz = 23; const al = () => (hz = hz * 16807 % 2147483647) / 2147483647;
        for (let k = 0; k < n; k += 3) { const s = S[(i0 + k) % N], ry = h.across(s) + Math.PI / 2;
          for (const sd of [-1, 1]) { const u = al(), [x, z] = edgePt(s, sd, W + 7.2); if (!ok(x, z, 2.5)) continue;
            if (u < 0.5) autoList.push([x, g.hAt(x, z), z, ry + (al() < 0.5 ? 0 : Math.PI) + (al() - 0.5) * 0.06, 1, 1, 1, al() * tints.length | 0]); // parked along, in a line
            else if (u < 0.56) { const [x2, z2] = edgePt(s, sd, W + 11 + al() * 6); if (ok(x2, z2, 1.5)) { const nbr = 1 + (al() * 3 | 0); for (let q = 0; q < nbr; q++) pallet.push([x2 + (al() - 0.5) * 3, g.hAt(x2, z2), z2 + (al() - 0.5) * 3, al() * 0.5, 1, 1 + (al() * 5 | 0), 1]); } } // in front of the warehouses
            else if (u < 0.58) { const [x2, z2] = edgePt(s, sd, W + 12); if (ok(x2, z2, 3)) carts.push([x2, g.hAt(x2, z2), z2, al() * 6.3]); }
            else if (u < 0.62) for (let q = -1; q <= 1; q++) barr.push([x + s.tx * q * 2.7, g.hAt(x, z), z + s.tz * q * 2.7, h.across(s)]); } } // a hole in the pavement, blocked off
        sets('autoWangan', 'carBody', AUTO, autoList, { lightRed: 0x8a1a20 });
        insts(h, 'pallets', { wood: M('boards', { c: 0xc8a878 }) }, pallet, { a: [1, false] });
        set(dress('chariotWangan', { steelMat: 0x6a6e76 }), carts);
        insts(h, 'barrierRail', { striping: M('striping', GLOW), blinker: M('blinker', GLOW) }, barr);
        // street furniture: lit drink vending machines, bins, benches, turned toward the road; 6 m street lamps on the straight (city side), no motorway lamps
        { const l = []; for (let k = 9; k < n; k += 9) { if (k % 15 === 0 || k % 12 === 6) continue; const s = S[(i0 + k) % N]; for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, W + 4); if (ok(x, z, 2)) l.push([x, s.y + 0.15, z, k, 0.85 + k % 4 * 0.08]); } } set(dress('arbreWangan'), l); inst(h, h.geo('blk'), M('concreteDark'), l.map(([x, y, z, r]) => [x, y + 0.5, z, r, 1.4, 1, 1.4])); } // street trees along the kerb, between the lamps and the furniture, each in a dark tub that shows over the low wall
        const dis = [], binList = [], benches = [], rev = [], face = (s, sd) => Math.atan2(s.tz * sd, -s.tx * sd);
        for (let k = 6; k < n; k += 12) { const s = S[(i0 + k) % N];
          for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, W + 3.6), u = al(); if (!ok(x, z, 1)) continue; const y = s.y + 0.15, r = face(s, sd);
            if (u < 0.35) for (let q = 0; q < 2 + (al() * 2 | 0); q++) dis.push([x + s.tx * q * 1.05, y, z + s.tz * q * 1.05, r]);
            else if (u < 0.6) binList.push([x, y, z, r]); else if (u < 0.85) benches.push([x, y, z, r + Math.PI]); } }
        for (let k = 0; k < n; k += 15) { const i = (i0 + k) % N, s = S[i]; for (const sd of [-1, 1]) { if (i >= pt(h, 36) || i < pt(h, 3) && sd > 0) continue; // the motorway lamps already light the return (points 36 to 40); the marina only has its bollards
          const [x, z] = edgePt(s, sd, W + 4.8); if (!ok(x, z, 0.5)) continue; rev.push([x, s.y + 0.15, z, Math.atan2(s.tx * sd, s.tz * sd)]); const [lx, lz] = edgePt(s, sd, W + 3.7); h.emis(i, lx, s.y + 6, lz, 0xffd8a0, 24, 1.6); } }
        // what the lit fronts spill at street level: the ground-floor windows of the towers nearest the road, in the colour of their panes, then a cold pool in front of each group of vending machines; never two within 12 samples
        { const lit = [], spill = (x, y, z, c, r, k) => { const i = near(h, x, z); if (lit.some(j => Math.min((i - j + N) % N, (j - i + N) % N) < 12)) return; lit.push(i); h.emis(i, x, y, z, c, r, k); };
          tl.forEach((l, q) => l.forEach(([x, , z, , w]) => { const s = S[near(h, x, z)], dx = s.x - x, dz = s.z - z, ax = Math.abs(dx) > Math.abs(dz), o = w / 2 + 5, lx = x + (ax ? Math.sign(dx) * o : 0), lz = z + (ax ? 0 : Math.sign(dz) * o);
            if (Math.hypot(dx, dz) < W + 46 && Math.abs(s.y - g.hAt(lx, lz)) < 2.5) spill(lx, g.hAt(lx, lz) + 2.5, lz, [0xffc070, 0xcfe0ff, 0xffb070][q], 18, 1.1); }));
          dis.forEach(([x, y, z, r], q) => { if (!q || dis[q - 1][3] !== r || Math.hypot(x - dis[q - 1][0], z - dis[q - 1][2]) > 3) spill(x + Math.sin(r) * 1.4, y + 1.6, z + Math.cos(r) * 1.4, 0xcfe4ff, 10, 1.3); }); }
        insts(h, 'dispenser', { carBody: M('metalPale', { c: 0xe8e8ec }), facade: M('dispenser', GLOW) }, dis);
        insts(h, 'trashcan', { binOf: M('metalPale', { c: 0x2a6a3a }), bin2: M('metalPale', { c: 0x2a4a8a }) }, binList);
        insts(h, 'bench', { vert: M('boards', { c: 0x9a7a5a }), iron: M('matGray') }, benches);
        insts(h, 'streetlampStreet', { shaft: M('matGray'), lampObj: M('lampObj', GLOW) }, rev); }
      // the ground between the towers: streets (asphalt, pavements, pedestrian crossings) aligned to the tower grid; east of the tunnel trench, under the road (higher up), above the terrain
      { const x0 = g.box[0] + 67 + 58 * Math.ceil((-560 - g.box[0] - 67) / 58), z0 = g.box[1] + 9, nx = Math.floor((g.box[2] - x0) / 58); let nz = Math.ceil((-14 - z0) / 58); if (z0 + nz * 58 > 12) nz--;
        boxMesh(h, M('streetVille'), nx * 58, 0.3, nz * 58, x0 + nx * 29, -0.45, z0 + nz * 29);
        const rv = []; // street lamps at the crossroads, near the road
        for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz; b++) for (const [dx, dz] of [[-9, -9], [9, 9]]) { const x = x0 + a * 58 + dx, z = z0 + b * 58 + dz, d = g.dAt(x, z);
          if (d < W + 4 || d > 150 || tl.some(l => l.some(t => Math.abs(x - t[0]) < t[4] / 2 + 1 && Math.abs(z - t[2]) < t[6] / 2 + 1))) continue; const y = x > x0 && x < x0 + nx * 58 && z > z0 && z < z0 + nz * 58 ? -0.3 : Math.min(-0.3, g.hAt(x, z)); /* past the edge of the streets: on the terrain */ rv.push([x, y, z, Math.atan2(-dz, dx)]); if (d < 60) h.emis(near(h, x, z), x, y + 6.3, z, 0xffd8a0, 26, 1.4); }
        insts(h, 'streetlampStreet', { shaft: M('matGray'), lampObj: M('lampObj', GLOW) }, rv); }
      // ---------- noise barriers, where the road passes closest to the flats: the left side of the climb to the bridge, then both ends of the last bend. Perforated panels, tinted glazing, leaning posts every 4 m ----------
      { const panel = h.mat('ecranWangan', { side: THREE.DoubleSide }), posts = [], span = (a, b, sd) => { const i0 = near(h, ...a), n = (near(h, ...b) - i0 + N) % N; h.ribbon(i0, n, sd * (W + 1.2), 0, sd * (W + 1.2), 3, panel, 4); h.ribbon(i0, n, sd * (W + 1.2), 3, sd * (W + 0.6), 3.9, h.mat('metalPale', { c: 0x9aa4ac, side: THREE.DoubleSide }), 4); for (let k = 0; k <= n; k += 2) { const s = S[(i0 + k) % N], [x, z] = edgePt(s, sd, W + 1.35); posts.push([x, s.y, z, Math.atan2(s.tx * sd, s.tz * sd)]); } };
        span([1090, 22], [1260, 86], -1); span([-350, -245], [-255, -190], -1); span([-130, -52], [-40, -14], -1); set(dress('poteauEcran'), posts); }
      // ---------- the boatyard, between the city and the marina (right of the last straight): a shed, boats on their cradles, the travel lift with its boat, low lamps ----------
      { const X = -62, lampY = []; boxMesh(h, M('slabsQuay', { c: 0x8c909a }), 150, 0.3, 48, X + 5, -0.12, 36);
        set(dress('hangarWangan', { front: litMat('entrepotWangan'), cote: h.mat('bardageWangan', { c: 0x9ab0c0 }) }, 32, 9, 20), [[X - 30, 0, 46, Math.PI]]);
        const hulls = [[-32, 24, 0.2], [-20, 24, 1], [-8, 25, 0], [4, 24, 1], [-20, 44, 0], [-6, 45, 1]]; set(dress('berWangan', { structure: 0x4a6a8a }), hulls.map(([x, z]) => [x, 0, z, -Math.PI / 2]));
        for (const v of [0, 1]) set(dress(v ? 'vedetteWangan' : 'voilierWangan', { hull: v ? 0xe8e4dc : 0x24406e }), hulls.filter(p => (p[2] === 1) === !!v).map(([x, z]) => [x, 1.75, z, -Math.PI / 2]));
        set(dress('cavalierWangan', { structure: 0x2c6ab8 }, 0), [[16, 0, 42, Math.PI / 2, 0.8]]); set(dress('vedetteWangan', { hull: 0x9a2430 }), [[16, 2.6, 42, Math.PI / 2, 0.95]]);
        for (const x of [-100, -44, -14, 12]) { lampY.push([x, 0, 15.5, -Math.PI / 2]); h.emis(near(h, x, -20), x, 6, 18, 0xffd8a0, 30, 1.8); } insts(h, 'streetlampStreet', { shaft: M('matGray'), lampObj: M('lampObj', GLOW) }, lampY); }
      // ---------- the east seafront, from the marina to the bridge (under the big climbing bend, points 3 to 5): seen from above, it was a large flat black area between the road and the lapCount.
      // Quay and lit promenade along the channel, palm trees, and behind, plots: terrace restaurants, low warehouses, car parks ----------
      { const X0 = 1040, X1 = 1720, ZQ = CH0 - 2; let hz = 31; const al = () => (hz = hz * 16807 % 2147483647) / 2147483647;
        const insideTower = (x, z, m) => tl.some(l => l.some(t => Math.abs(x - t[0]) < t[4] / 2 + m && Math.abs(z - t[2]) < t[6] / 2 + m));
        const terre = (x, z, m = 6) => g.dAt(x, z) > W + m && g.hAt(x, z) > -1.5 && z < ZQ - 1 && !insideTower(x, z, 2);
        boxMesh(h, M('slabsQuay', { c: 0x8c909a }), X1 - X0, 0.3, ZQ + 230, (X0 + X1) / 2, -0.4, (ZQ - 230) / 2); // light slabs across the whole district (above the streets, under the rising road)
        boxMesh(h, concretePart, X1 - X0, 4, 3, (X0 + X1) / 2, -2, ZQ + 1.5); // the quay
        const palmT = [], benches = [], rev = [], bollards = [], lights = [], autoList = [], awnings = [], terr = [], people = [], brightF = [], brightC = [];
        for (let x = X0 + 8; x < X1; x += 16) { if (!terre(x, ZQ - 4, 3)) continue; bollards.push([x, -0.25, ZQ - 2]); lights.push(x, 0.8, ZQ - 2); // quay bollards, as at the marina
          if (x % 32 < 16 && terre(x, ZQ - 12)) { const ht = 9 + al() * 4; palmT.push([x, -0.25, ZQ - 12, al() * 6.3, ht / 9.5]); }
          if (x % 48 < 16 && terre(x, ZQ - 20)) { rev.push([x, -0.25, ZQ - 20, 0]); h.emis(near(h, x, ZQ - 20), x, 6, ZQ - 19, 0xffd8a0, 30, 1.6); }
          else if (terre(x, ZQ - 18)) benches.push([x, -0.25, ZQ - 18, Math.PI]); }
        let plots = 0; const halls = [], warehouses = [], signboards = [], parks = [];
        for (let lz = ZQ - 64; lz > -230; lz -= 44) for (let lx = X0 + 4 + al() * 10; lx < X1 - 40; lx += 52) { // plots of 44 × 34 m, facade toward the channel (+z)
          if (![[0, 0], [44, 0], [0, 34], [44, 34], [22, 17]].every(([dx, dz]) => terre(lx + dx, lz + dz))) continue;
          al(); const u = [0.2, 0.5, 0.9][plots++ % 3], cx = lx + 22, cz = lz + 17; // restaurant, warehouse, car park in turn
          if (u < 0.38) { // restaurant: hall with warm windows, striped awning, terrace and its garland, customers
            al(); halls.push([cx, -0.25, cz - 4]); awnings.push([cx, -0.25, cz + 2, 0, 1, 1, 1, [0xc8304a, 0x2a6a4a, 0xe8a020][al() * 3 | 0]]);
            for (const dz of [4, 7.5]) terr.push([cx, -0.25, cz + dz, 0]);
            for (let k = 0; k < 6; k++) people.push([cx - 6 + al() * 12, -0.25, cz + 4 + al() * 6, al() * 6.3, 0.95 + al() * 0.1]);
            for (let x = cx - 11; x <= cx + 11; x += 1) { brightF.push(x, 4.2 - Math.abs(Math.sin((x - cx) / 5.5 * Math.PI)) * 0.6, cz + 9); brightC.push(...[[1, 0.85, 0.4], [1, 0.5, 0.3]][x & 1]); }
            h.emis(near(h, cx, cz), cx, 4, cz + 6, 0xffb860, 28, 1.8); }
          else if (u < 0.72) { // low warehouse: cladding, illuminated sign, lamp above the doors
            warehouses.push([cx, -0.25, cz - 2]); signboards.push([cx, 7.6, cz + 11.1]); h.emis(near(h, cx, cz), cx, 6, cz + 13, 0xe8f0ff, 22, 1.2); }
          else { parks.push([cx, cz]); for (const dz of [-8, 8]) for (let x = lx + 3; x < lx + 42; x += 3) if (al() < 0.65) autoList.push([x, -0.25, cz + dz, Math.PI / 2 + (al() < 0.5 ? 0 : Math.PI), 1, 1, 1, al() * 6 | 0]);
            rev.push([lx + 1, -0.25, cz, 0]); h.emis(near(h, lx, cz), lx + 2, 6, cz, 0xffd8a0, 26, 1.2); } }
        for (const [cx, cz] of parks) boxMesh(h, M('park'), 44, 0.3, 34, cx, -0.3, cz);
        set(dress('restoWangan', { front: litMat('restoWangan'), enseigne: h.mat('written', GLOW, 80, 14, '#3a0e14', '#ffd070', '海鮮 SEAFOOD', 10) }), halls);
        set(dress('hangarWangan', { front: litMat('entrepotWangan'), cote: h.mat('bardageWangan') }, 40, 9, 26), warehouses);
        inst(h, h.geo('boxMesh', 14, 1.6, 0.3), M('written', GLOW, 96, 12, '#0e3a5a', '#f4f1e0', '湾岸倉庫  BAY WAREHOUSE', 9), signboards);
        set(dress('palmierWangan'), palmT);
        insts(h, 'store', { cloth: M('clothStriped', { side: THREE.DoubleSide }), iron: M('castiron') }, awnings, { tintMat: 'cloth' });
        insts(h, 'terrace', { platform: M('chalk'), iron: M('castiron'), cane: M('noise', {}, '#b8925a', ['#8a6a3a', '#d0b080']) }, terr);
        crowd(people);
        insts(h, 'bench', { vert: M('boards', { c: 0x9a7a5a }), iron: M('matGray') }, benches);
        insts(h, 'bollardQuay', { shaft: M('matGray'), lampObj: M('lampObj', GLOW) }, bollards);
        insts(h, 'streetlampStreet', { shaft: M('matGray'), lampObj: M('lampObj', GLOW) }, rev);
        sets('autoWangan', 'carBody', AUTO, autoList, { lightRed: 0x8a1a20 });
        dots(lights, [1, 0.88, 0.66]); dots(brightF, brightC); }
      // in the distance, beyond the fog: the city behind, a headland across the bay, the industrial zone to the east, a large suspension bridge to the west
      const fars = [['#0a1020', ['#ffb85a', '#f4f1e0', '#ffd27a'], 90], ['#0c0e18', ['#9fd0ff', '#f4f1e0'], 60], ['#140c10', ['#ff9a5a', '#ffd27a'], 40]].map(([f, c, n]) => M('towerFar', { emis: 1, fog: false }, f, c, n)), ll = fars.map(() => []);
      const heapFn = (cx, cz, n, rx, rz, hmin, hmax, wmin) => { for (let i = 0; i < n; i++) { const hh = hmin + rnd() * rnd() * (hmax - hmin), w = wmin + rnd() * wmin; ll[i % 3].push([cx + (rnd() - 0.5) * rx, hh / 2 - 4, cz + (rnd() - 0.5) * rz, 0, w, hh, w]); } };
      for (let i = 0; i < 60; i++) { const a = 3.3 + rnd() * 2.8, r = 1900 + rnd() * 900, hh = 120 + rnd() * rnd() * 420, w = 60 + rnd() * 110; ll[0].push([500 + Math.cos(a) * r * 1.4, hh / 2 - 1, -100 + Math.sin(a) * r, 0, w, hh, w]); }
      heapFn(600, 3600, 70, 4200, 500, 30, 180, 40); heapFn(-1600, 3000, 30, 1200, 600, 20, 90, 40); heapFn(3900, 800, 40, 500, 2600, 20, 120, 50); heapFn(-3300, -300, 40, 600, 2200, 30, 200, 50);
      ll.forEach((l, i) => inst(h, h.geo('blk'), fars[i], l));
      const farAway = [], cFar = [], fire = (x, y, z, c) => { farAway.push(x, y, z); cFar.push(...c); };
      for (let i = 0; i < 700; i++) { const x = -1600 + rnd() * 5000, z = 3300 + rnd() * rnd() * 900; fire(x, -2, z, rnd() < 0.7 ? [1, 0.72, 0.4] : [0.9, 0.95, 1]); } // the opposite headland: a ribbon of lights
      for (let i = 0; i < 18; i++) { const x = 3600 + rnd() * 600, z = -1000 + rnd() * 2600, hh = 40 + rnd() * 80; fire(x, hh, z, [1, 0.1, 0.15]); ll[1].push([x, hh / 2, z, 0, 6, hh, 6]); } // factory chimneys with red lights
      for (let i = 0; i < 4; i++) fire(3500 + i * 60, 60 + i * 5, 300 + i * 220, [1, 0.6, 0.1]); // flare stacks
      for (let k = 0; k <= 80; k++) { const t = k / 80, x = -2600 + t * 1500, z = 1700 + t * 1900, cat = Math.abs(t - 0.5) < 0.25 ? 1 - ((t - 0.5) / 0.25) ** 2 : ((Math.abs(t - 0.5) - 0.25) / 0.25) ** 2 * 0.6; fire(x, 40, z, [1, 0.85, 0.5]); if (k % 2 === 0) fire(x, 40 + 130 * (1 - cat), z, [0.9, 0.95, 1]); } // suspension bridge: deck and main cable
      for (const t of [0.25, 0.75]) ll[1].push([-2600 + t * 1500, 85, 1700 + t * 1900, 0.67, 8, 180, 8]);
      dots(farAway, cFar, 1);
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(beaconList.concat(lightsRed), 3));
      const bp = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xff2030, size: 2, sizeAttenuation: false, fog: false })); bp.frustumCulled = false; h.scene.add(bp);

      // ---------- Ferris wheel on the seafront: A-frame support, rotor (double rim, spokes, hub) carrying the lights, gondolas that stay plumb ----------
      const HR = 80, RR = 70, wheelG = new THREE.Group(); wheelG.userData.dyn = 1; wheelG.position.set(620, g.hAt(620, 40) + HR, 40); wheelG.rotation.y = 0.5; h.scene.add(wheelG);
      set(dress('supportWangan', { steelMat: 0xe8ecf4, hall: 0xe8e4dc, vitrine: h.mat('vitrineWangan', GLOW) }, HR), [[0, -HR, 0]], wheelG); weld(h, wheelG);
      const rotor = new THREE.Group(); wheelG.add(rotor); set(dress('rotorWangan', {}, RR), [[0, 0, 0]], rotor); weld(h, rotor);
      const rp = [], rc = [];
      for (const z of [-4.2, 4.2]) for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; rp.push(Math.cos(a) * RR, Math.sin(a) * RR, z); rc.push(...[[1, 0.3, 0.6], [0.3, 0.9, 1], [1, 0.9, 0.3]][i % 3]); if (i % 6 === 0) for (let r = 10; r < RR; r += 12) { rp.push(Math.cos(a) * r, Math.sin(a) * r, z); rc.push(1, 1, 1); } }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
      const wheel2 = new THREE.Points(rg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false })); wheel2.frustumCulled = false; rotor.add(wheel2);
      // the foot of the wheel: paved esplanade, ticket booths, a turning carousel, a queue, garlands; the wheel rises from the ground kept between the two basins of the marina
      const carousel = new THREE.Group(); carousel.userData.dyn = 1; carousel.position.set(672, 0.05, 46); h.scene.add(carousel);
      { boxMesh(h, M('slabsQuay', { c: 0x8c909a }), 150, 0.3, 46, 620, -0.1, 37);
        set(dress('manegeWangan', SIGNS), [[0, 0, 0]], carousel); weld(h, carousel);
        const lm = [], lc = []; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; lm.push(Math.cos(a) * 8, 6.4, Math.sin(a) * 8); lc.push(...[[1, 0.85, 0.3], [1, 0.3, 0.6], [0.3, 0.9, 1]][k % 3]); }
        const mg2 = new THREE.BufferGeometry(); mg2.setAttribute('position', new THREE.Float32BufferAttribute(lm, 3)); mg2.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
        const pm2 = new THREE.Points(mg2, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true })); pm2.frustumCulled = false; carousel.add(pm2);
        const gu = [[562, 20], [574, 20], [666, 22], [678, 22]].map(([x, z]) => [x, 0.05, z, Math.PI]);
        insts(h, 'ticketDesk', { hut: M('metalPale', { c: 0xf4ece0 }), pane: M('towerWindows', GLOW, ['#ffe2a0']), awning: M('striping', GLOW), signboard: M('written', GLOW, 64, 14, '#c8304a', '#ffffff', 'TICKETS', 9) }, gu);
        for (let k = 0; k < 42; k++) rnd(); // the draws of the former queue: without them the scenery after it moves
        const gl = [], gc = []; for (let x = 548; x <= 692; x += 2) { gl.push(x, 4 - Math.abs(Math.sin((x - 548) / 12 * Math.PI)) * 1.2, 15); gc.push(...[[1, 0.85, 0.3], [1, 0.4, 0.7]][(x / 2) & 1]); } // scalloped garland along the esplanade
        dots(gl, gc);
        for (const x of [560, 620, 680]) h.emis(near(h, x, 0), x, 5, 24, x === 620 ? 0xff6ab0 : 0xffd890, 30, 1.8); }
      const NN = 24, dn = new THREE.Object3D(), cabM = new THREE.MeshBasicMaterial({ vertexColors: true }), gondolas = Object.entries(SHAPES.nacelleWangan()).map(([zn, g]) => { const m = new THREE.InstancedMesh(g, zn === 'vitre' ? M('lampObj', { emis: 1, c: 0xffe6b8 }) : cabM, NN); m.frustumCulled = false; wheelG.add(m); return m; }); // the lit panes, and the painted cabin that carries its colour
      for (let k = 0; k < NN; k++) for (const m of gondolas) if (m.material === cabM) m.setColorAt(k, new THREE.Color([0xff4a8a, 0x4ac8ff, 0xffd84a, 0x6aff8a][k % 4]));

      // ---------- the red and white lighthouse at the tip of the island, at the water's edge: the hairpin (points 11 to 16) goes round it; its beam turns, short and discreet ----------
      const yPH = g.hAt(PH[0], PH[1]);
      set(dress('phareWangan'), [[PH[0], yPH, PH[1], 0.6]]);
      for (let k = 0; k < 15; k++) { const a = k * 2.4, r = 7 + k % 4 * 2.6, q = 1.6 + k * 7 % 5 * 0.5; if (Math.abs(a % 6.283 - 3.7) > 0.7) set(dress('enrochementWangan', {}, q * 1.7, q, q * 1.4), [[PH[0] + Math.cos(a) * r, yPH - 0.1, PH[1] + Math.sin(a) * r, a * 3]]); } // riprap around its base, open on the side of the cottage
      const lightHeadlight = new THREE.Group(); lightHeadlight.userData.dyn = 1; lightHeadlight.position.set(PH[0], yPH + 27.8, PH[1]); h.scene.add(lightHeadlight);
      const mBeam = h.addMat(h.tx('gradient', '#fff2c0', true), { opacity: 0.18 });
      for (const sd of [-1, 1]) { const b = new THREE.Mesh(h.geo('beam'), mBeam); b.rotation.z = sd * Math.PI / 2; b.scale.set(0.1, 0.15, 1); lightHeadlight.add(b); } // two opposed beams of 135 m, one vertical plane each: crossed, they covered the screen when passing over the hairpin (bench: worst frames at 60 ms)
      h.emis(near(h, PH[0], PH[1]), PH[0], yPH + 6, PH[1], 0xfff2d0, 40, 1.2); // the foot of the lit lighthouse: visible from the hairpin

      // ---------- the marina, along the start straight (points 0 to 3, at water level): promenade, quay with low lit bollards (no lamp posts),
      // main pontoon along the quay and comb pontoons, sailing boats and motor boats in place, and a yacht at the quay at the end of the basin, where the party is in full swing ----------
      const yacht = new THREE.Group(), party = []; // yacht garland groups, which tick makes blink in turn
      { const edges = [[30, 540], [700, 1040]], boards = M('boards', { c: 0xb89a70 });
        for (const [x0, x1] of edges) { boxMesh(h, water, x1 - x0, 1, CH0 - MQ, (x0 + x1) / 2, -3.5, (MQ + CH0) / 2); boxMesh(h, concretePart, x1 - x0, 4, 3, (x0 + x1) / 2, -2, MQ); // the basin water and its quay
          boxMesh(h, M('slabsQuay', { c: 0x8c909a }), x1 - x0, 0.3, MQ - W - 6.5, (x0 + x1) / 2, -0.1, (MQ - 1.5 + W + 5) / 2); } // the promenade, from the road to the quay
        { const l = []; for (const [x0, x1] of edges) for (let x = x0 + 14, k = 0; x < x1 - 4; x += 28, k++) { const s = S[near(h, x, 19)]; if (Math.hypot(s.x - x, s.z - 19) > W + 4.5) l.push([x, 0, 19, k * 1.7, 0.78 + k % 3 * 0.1]); } set(dress('palmierWangan'), l); } // palms along the promenade, the boats show between them
        const bollards = [], lights = [], pontoons = [], sailboats = [], motorboats = [];
        for (const [x0, x1] of edges) {
          for (let x = x0 + 6; x < x1; x += 15) { bollards.push([x, 0, MQ - 2]); lights.push(x, 1.05, MQ - 2); if ((x - x0) % 30 < 15) h.emis(near(h, x, 0), x, 3, MQ + 4, 0xffe0a8, 36, 2.2); } // quay bollards; one in three lit (up to the road)
          pontoons.push([(x0 + x1) / 2, -3.55, MQ + 3.5, 0, x1 - x0 - 4, 1, 1]); // the main pontoon, along the quay
          for (let fx = x0 + 8; fx < x1 - 6; fx += 24) { if (fx > 410 && fx < 540) continue; // the yacht's square
            pontoons.push([fx, -3.55, MQ + 30, Math.PI / 2, 50, 1, 1]); bollards.push([fx, -2.98, MQ + 54]); lights.push(fx, -1.93, MQ + 54); // a comb pontoon, the same bollard at its end
            if (fx + 24 >= x1 - 6) continue;
            // the berths: along each pontoon, on both sides of the water lane (16 m in the middle), from the quay to the end; one in four free, at random
            for (const [cx, direction] of [[fx + 3.4, 1], [fx + 20.6, -1]]) for (let bz = MQ + 8; bz < MQ + 52;) { const L = 8 + rnd() * 8; if (bz + L > MQ + 54) break;
              if (rnd() > 0.26) { const v = rnd() < 0.55; (v ? sailboats : motorboats).push([cx + direction * (L * 0.16 - 2.4), -3.02, bz + L / 2, (rnd() < 0.7 ? -1 : 1) * Math.PI / 2 + (rnd() - 0.5) * 0.04, L / 10, L / 10, L / 10]); }
              bz += L + 1.5; } } }
        insts(h, 'bollardQuay', { shaft: M('matGray'), lampObj: M('lampObj', GLOW) }, bollards);
        insts(h, 'pontoon', { boards, floater: M('matGray') }, pontoons, { a: [1] }); // 1 m pontoon stretched to its length (the planks follow)
        for (const [label, l, tints] of [['voilierWangan', sailboats, [0xf2f0ea, 0xf2f0ea, 0x24406e, 0xe8e4dc]], ['vedetteWangan', motorboats, [0xf2f0ea, 0xe8e4dc, 0x9a2430]]]) [0, 1].forEach(lo => sets(label, 'hull', tints, l.map((p, k) => [...p, k]).filter(p => (p[2] > MQ + 28 ? 1 : 0) === lo), { mat: 0xc8ccd2 }, [lo])); // simpler ones beyond 28 m of the quay
        // the party yacht: at the quay at the end of the west main pontoon, parallel to the quay; partygoers on the aft deck and on the flybridge, garlands flashing, pink and cyan light
        const YX = 470, YZ = MQ + 14; yacht.position.set(YX, -3, YZ); yacht.rotation.y = Math.PI; h.scene.add(yacht);
        set(dress('yachtWangan', { hull: 0xf2f0ea, keel: 0x1a2a4a, portholes: M('lampObj', { emis: 1, c: 0xffc8d8 }) }), [[0, 0, 0]], yacht); weld(h, yacht);
        const people = []; for (let k = 0; k < 34; k++) { const fly = k > 20, x = fly ? -12 + rnd() * 8 : -20 + rnd() * 10, z = (rnd() - 0.5) * (fly ? 5.6 : 6.8); people.push([x, fly ? 7.65 : 2.52, z, rnd() * 6.3, 0.9 + rnd() * 0.2]); }
        { const hands = new THREE.Group(); yacht.add(hands); crowd(people, hands); weld(h, hands); } // in the yacht's frame
        for (const [cols2, y, x0, x1, zz] of [[[1, 0.2, 0.7], 3.3, -21, -1, 4], [[0.2, 0.9, 1], 8.4, -14, 8, 3.5], [[1, 0.85, 0.2], 3.3, -21, -1, -4], [[1, 0.2, 0.7], 8.4, -14, 8, -3.5]]) { // garlands along the railings
          const lp = []; for (let x = x0; x <= x1; x += 0.8) lp.push(x, y + Math.sin(x * 0.7) * 0.15, zz);
          const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
          const pg = new THREE.Points(gg, new THREE.PointsMaterial({ color: new THREE.Color(...cols2), size: 3, sizeAttenuation: false })); pg.frustumCulled = false; yacht.add(pg); party.push(pg); }
        yacht.userData.dyn = 1;
        h.emis(near(h, YX, 0), YX - 6, 8, YZ, 0xff3ab0, 40, 3.2); h.emis(near(h, YX + 20, 0), YX + 12, 11, YZ, 0x3ad0ff, 36, 2.4);
        dots(lights, [1, 0.91, 0.78]); }

      // ---------- opposite the marina, city side: a lit construction crane ----------
      const CG = CG0, craneC = new THREE.Group(); craneC.userData.dyn = 1; craneC.position.set(CG[0], g.hAt(CG[0], CG[1]), CG[1]); h.scene.add(craneC);
      set(dress('grueWangan'), [[0, 0, 0]], craneC); weld(h, craneC);
      set(dress('chantierWangan', { filet: M('metalPale', { c: 0x3a7a8a }) }), [[CG[0] - 34, g.hAt(CG[0], CG[1]), CG[1] - 10]]); // the tower under construction: bare storeys, no facade yet
      { const l = []; for (let x = CG[0] - 62; x < CG[0] + 24; x += 4) l.push([x, g.hAt(x, -19) - 0.1, -19]); set(dress('palissadeWangan'), l); h.emis(near(h, CG[0] - 40, 0), CG[0] - 40, 4, -16, 0xfff0d0, 26, 1.6); h.emis(near(h, CG[0] + 4, 0), CG[0] + 4, 4, -16, 0xfff0d0, 26, 1.6); } // hoarding of the worksite along the pavement
      { const lp = [], lc = []; // lamp garland along the mast and the jib (white), red lamps at the tip and end of the jib
        for (let y = 3; y < 60; y += 2.5) lp.push(1, y, 1), lc.push(1, 0.95, 0.85);
        for (let x = -16; x <= 50; x += 2) lp.push(x, 62, 0), lc.push(1, 0.95, 0.85);
        for (const p of [[0, 69, 0], [50, 62.5, 0], [-17, 62.5, 0]]) lp.push(...p), lc.push(1, 0.1, 0.15);
        const lg2 = new THREE.BufferGeometry(); lg2.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg2.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
        const pg = new THREE.Points(lg2, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, fog: false })); pg.frustumCulled = false; craneC.add(pg); }

      // ---------- the moving gantry of the straddle: one of the park gantries rolls over the road, back and forth (see the straddle, above) ----------
      const gantryM = new THREE.Group(); gantryM.userData.dyn = 1; h.scene.add(gantryM);
      set(dress('portiqueParc', {}, 36), [[0, 0, 0]], gantryM); weld(h, gantryM);
      { const s = S[iPm], [x, z] = edgePt(s, 1, 18); h.emis(iPm, x, s.y + 22, z, 0xffc040, 40, 1.4); } // beacon and gantry lighting

      // ---------- the abandoned toll (points 30 to 31): platform on a slab on each side of the viaduct, booths switched off but with sodium-lit glass, canopy across the full width ----------
      { const s = S[near(h, -450, -245)], r = marker(h, s), slab = M('asphalt'), L = 2 * W + 44;
        set(dress('auventWangan', SIGNS, L, W), [[0, 0, 0]], r);
        for (const sd of [-1, 1]) { h.pose('boxMesh', slab, r, [sd * (W + 11.5), -0.6, 0], 21, 1, 36); // the slab of the closed lanes, at carriageway level
          for (const sz of [-12, 12]) h.pose('boxMesh', concretePart, r, [sd * (W + 11.5), -s.y / 2 - 1, sz], 3, s.y, 3); // ses piles
          set(dress('guichetWangan', SIGNS), [5, 11, 17].map(e => [sd * (W + e), 0, 0]), r); }
        h.emis(near(h, -450, -245), s.x, s.y + 7, s.z, 0xffa040, 36, 2.6); }

      // ---------- the love hotel sign (point 32): the city's first pink light, on a mast at the viaduct edge, in front of the hotel ----------
      { const i = near(h, -175, -95), s = S[i], [x, z] = edgePt(s, -1, W + 9), r = marker(h, s); r.position.set(x, s.y - 2, z);
        set(dress('enseigneHotelWangan', SIGNS), [[0, 0, 0]], r);
        const [hx, hz] = edgePt(s, -1, W + 40); tower(hx, g.hAt(hx, hz), hz, 24, 24, 9, 2, 5, 1);
        h.emis(i, x, s.y + 14, z, 0xff4ab0, 30, 1.8); }

      // ---------- trucks: a cab-forward tractor and a trailer (container, tank or reel flatbed), or a car carrier whose flap folds up where it is no ramp (k.ramp), following the traffic of sim.js ----------
      const rig = [], carr = []; T.trucks.forEach((k, i) => (k.carrier ? carr : rig).push(i)); const nt = rig.length, nc = carr.length, dc = new THREE.Object3D(), flapM = new THREE.Matrix4(), types = ['remorqueConteneur', 'remorqueCiterne', 'remorquePlateau'];
      const LAMPS = new THREE.MeshBasicMaterial({ vertexColors: true }), lamps = (g, c) => { g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); return g; }; // the lights of a truck in one draw call, their colours in the vertices
      const fleet = (label, skin, n, load) => { const grp = new THREE.Group(); if (load) set(dress(load), [[1.7, 0.95, 0]], grp); set(dress(label, skin).map(([g, m]) => m.isMeshBasicMaterial && !m.map ? [lamps(g, m.color), LAMPS] : [g, m]), [[0, 0, 0]], grp); weld(h, grp); return grp.children.map(({ geometry: geo, material: mt }) => { const m = new THREE.InstancedMesh(geo, mt, Math.max(1, n)); m.count = n; m.frustumCulled = false; m.userData.dyn = 1; h.scene.add(m); return m; }); }; // zones of one material welded: one draw call per material
      const cabinC = h.mat('metalPale'), bodyC = CONT.clone(); // their own materials: each truck has its paint, instance by instance
      const tractorsC = fleet('tracteurWangan', { cabin: cabinC }, nt);
      const trailers = types.map((label, t) => fleet(label, { carBody: bodyC, vat: M('stainless'), coil: M('coil') }, Math.ceil((nt - t) / 3)));
      const carriers = fleet('porteVoituresWangan', { cabin: cabinC }, nc, 'autoWangan'), flaps = fleet('rampeWangan', {}, nc);
      const tintsCab = [0x2c6ab8, 0xe8e4dc, 0xc8302c, 0x1f8f5a, 0xd8a02c, 0x5a5e66, 0xe86a1a, 0x2a2a34, 0x7a9ac8].map(c => new THREE.Color(c));
      for (let i = 0; i < nt; i++) {
        for (const m of tractorsC) if (m.material === cabinC) m.setColorAt(i, tintsCab[i % tintsCab.length]);
        if (i % 3 === 0) for (const m of trailers[0]) if (m.material === bodyC) m.setColorAt(i / 3, new THREE.Color(cols[(i * 5) % cols.length]));
      }
      for (let i = 0; i < nc; i++) for (const m of carriers) if (m.material === cabinC) m.setColorAt(i, tintsCab[(i * 2 + 2) % tintsCab.length]);
      const viewed = [...tractorsC, ...trailers.flat(), ...carriers, ...flaps];
      for (const m of viewed) if (m.instanceColor) m.instanceColor.needsUpdate = true;
      const tick = (dt, now) => {
        party.forEach((p, k) => { p.visible = ((now / 469 | 0) + k) % 3 !== 0; }); // the yacht garlands to the tempo (128 bpm)
        lightHeadlight.rotation.y = now * 0.0009; craneC.rotation.y = Math.sin(now * 0.00007) * 0.8; // one lighthouse turn every 7 s; the crane slowly pivots
        { const u = iPm + N + Math.sin(now * 0.00025) * 10, j = Math.floor(u), f = u - j, a = S[j % N], b = S[(j + 1) % N]; // ±20 m along the road, one round trip in 25 s
          gantryM.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); gantryM.rotation.y = h.across(a); }
        carousel.rotation.y = now * 0.0006; rotor.rotation.z = now * 0.00012; bp.visible = (now / 700 & 1) === 1; ptsBuoys.visible = (now / 1100 & 3) === 0;
        for (let k = 0; k < NN; k++) { const a = k / NN * 6.2832 + rotor.rotation.z; dn.position.set(Math.cos(a) * RR, Math.sin(a) * RR - 0.4, 0); dn.updateMatrix(); for (const m of gondolas) m.setMatrixAt(k, dn.matrix); } // the gondola hangs below the rim, always plumb
        for (const m of gondolas) m.instanceMatrix.needsUpdate = true;
        for (const [p, ph] of passers) loopSec(now * 0.007 / LB + ph, p); // 7 m/s
        const q = traffic(T, h.time()), place = k => { dc.position.set(k.x, k.y, k.z); dc.rotation.set(0, -k.th, Math.atan(k.sl), 'YZX'); dc.updateMatrix(); };
        rig.forEach((k, i) => { place(q[k]);
          for (const m of tractorsC) m.setMatrixAt(i, dc.matrix);
          for (const m of trailers[i % 3]) m.setMatrixAt(i / 3 | 0, dc.matrix);
        });
        carr.forEach((k, i) => { place(q[k]); const { half, len, top, end } = RAMP_TRUCK;
          for (const m of carriers) m.setMatrixAt(i, dc.matrix);
          flapM.makeRotationZ((q[k].ramp - 1) * 1.76).setPosition(-half, len * top / (half + len + end), 0).premultiply(dc.matrix); for (const m of flaps) m.setMatrixAt(i, flapM);
        });
        for (const m of viewed) m.instanceMatrix.needsUpdate = true;
      };
      DOTS.forEach(([p, c], i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: i ? 1.6 : 2.2, sizeAttenuation: false, vertexColors: true, fog: !i })); m.frustumCulled = false; h.scene.add(m); });
      // the props placed in number become plain meshes: only those merge by family (game.js "merge")
      { const l = []; h.scene.traverse(o => { let p = o; while (p && !p.userData.dyn) p = p.parent; if (o.isInstancedMesh && !p && !o.instanceColor && o.material.userData.family) l.push(o); });
        for (const o of l) { for (let k = 0; k < o.count; k++) { const m = new THREE.Mesh(o.geometry, o.material); o.getMatrixAt(k, m.matrix); m.matrix.decompose(m.position, m.quaternion, m.scale); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; o.parent.add(m); } o.parent.remove(o); } }
      // what moves far from the followed car is not drawn: [group, metres]
      const nearby = [[carousel, 500], [yacht, 600], [craneC, 1100], [gantryM, 1000], ...passers.map(([p]) => [p, 650])];
      tick.view = car => { placeCabo(car); for (const [p, d] of nearby) p.visible = Math.hypot(p.position.x - car.x, p.position.z - car.z) < d; }; return tick;
    },
  });
})();
