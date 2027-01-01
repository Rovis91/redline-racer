// Scenery placement for "paris": adds its function to SCENERY. The shared placers come from scenery.js.
(function () {
  const { inst, near, pt, indexed, insts, pigeons, GLOW, boxMesh, edgePt, marker, weld, terrain, limits, fence } = PLACERS;

  // the shops: [trade, sign (invented), woodwork, lettering]
  const GENRES = [['cafe', 'CAFE DU PONT', '#1e3a2a', '#e8c860'], ['bakery', 'AU FOURNIL DORE', '#5a2a1a', '#f0d890'], ['bookshop', 'LIVRES ANCIENS', '#1a2a4a', '#e8e0c8'],
    ['cafe', 'LE CHAT QUI GUETTE', '#6a1a1a', '#f0d070'], ['pharmacy', 'PHARMACIE DES LILAS', '#d4dcd4', '#1a7a4a'], ['florist', 'LE JARDIN BLEU', '#2a4a3a', '#f4f0e0'],
    ['cheeseShop', 'CREMERIE FROMAGERIE', '#d8cca0', '#4a3a1a'], ['mode', 'MODES ET CHAPEAUX', '#2a2a34', '#d8d0c0'], ['butcher', 'BOUCHERIE DU MARCHE', '#7a1a1a', '#f4f0e0'],
    ['cafe', 'BAR DES AMANDIERS', '#2a2a5a', '#f0c860'], ['bookshop', 'PAPETERIE DU COIN', '#5a1a2a', '#f0d890'], ['mode', "L'ATELIER ROSE", '#4a5a5a', '#f4f0e0']];

  Object.assign(SCENERY, {
    // ---------- First metro: the roadway width is the same everywhere (sim.js), but the street changes size: a grand boulevard with service roads
    // and a double row of trees, avenue, street, the lane of the butte's low houses built against the pavement, open quay on the Seine, square. ----------
    paris(h) {
      const pack = CELLS(h), { THREE, S, N, W, rnd, M } = h, quay = (x, z) => z > 250 && x > -170 && x < 1060; // the river side of the quays
      const PL = M.place, C = PL.c, RT = PL.r + 6, outsidePlace = (x, z) => (x - C[0]) ** 2 + (z - C[1]) ** 2 > (PL.r + 1) ** 2; // the square: centre, foot of the façades
      const IY = 1.5, WY = -8, shore = x => x > 180 && x < 770 ? 280 : 248; // the Seine's level; its bank: at the level of the expressway on the bank, set back from the tunnel that passes beneath it (it runs to z 272 at point 29)
      const g = terrain(h, { stepSec: 16, margin: 320, mat: h.mat('noise', {}, '#6e6a66', ['#7a7672', '#625e5a']), hollow: (x, z) => quay(x, z) ? Math.max(0, Math.min(9, (z - shore(x)) * 0.6)) : 0 });
      // the Seine: the engine's water without its mirror (a second draw of the whole scene: twice the triangles on the quays). It reflects the horizon's colour instead: mauve to blue here, the fog's peach would read as mud. depth: down to the dredged bed, otherwise the bridge above counts as land
      const seine = { mirror: 0, depth: 10, clarity: 1.2, shallow: 0x3f5a50, deep: 0x1a343c, wind: [0.4, 0.3], ripple: 7, rough: 0.55, foam: 0, sky: 0x2f4a78 };
      for (const [x0, x1, z0, z1] of [[-260, 1450, 280, 990], [-260, 180, 246, 280], [786, 1060, 246, 280]]) h.water(WY, { ...seine, size: [x1 - x0, z1 - z0], x: (x0 + x1) / 2, z: (z0 + z1) / 2 }).material.uniforms.uSkyH = { value: new THREE.Color(0xb098b8) };
      let rngSeed = 1; const al = () => (rngSeed = rngSeed * 16807 % 2147483647) / 2147483647; // randomness specific to the new placements: does not shift rnd
      // ---- materials of the built city: a tint is written in the vertex colours of each shape (shapes-paris-bati.js, peintParis), so that a material is one draw call for the whole street. SKIN is read by pages/gallery.html
      const DS = { side: THREE.DoubleSide }, glow = h.mat('lantern', GLOW), shopSheet = h.mat('devanturesParis', {}, GENRES), SKIN = { facade: h.mat('facadesParis'), pierre: h.mat('pierreParis'), toit: h.mat('toitParis'), fer: h.mat('gardeCorpsParis', { ...DS, alphaTest: 0.5 }), uni: h.mat('grainParis'), boiserie: shopSheet, vitrine: shopSheet.clone(),
        cloth: h.mat('clothStriped', DS), bois: h.mat('ecorcePlatane'), feuille: h.mat('feuillePlatane'), affiche: h.mat('posters'), presse: h.mat('kiosk'), livre: h.mat('livresParis'), lueur: glow };
      const quai = h.mat('quaiParis', DS), QUAI = { ...SKIN, pierre: quai }, MONU = { ...SKIN, pierre: h.mat('stone') };
      Object.assign(SKIN.facade, { emissive: new THREE.Color(0xffffff), emissiveMap: h.tx('facadesParis', 1), emissiveIntensity: 0.85 }); Object.assign(SKIN.vitrine, { emissive: new THREE.Color(0xffd8a0), emissiveMap: shopSheet.map, emissiveIntensity: 0.55 }); h.scene.userData.skin = SKIN;
      // put(shape, [x, y, z, ry, s], o): a { zone: geometry } shape on the ground; o.a = its settings (the geometry is made once per set of settings), o.skin, o.g = a geometry already made, o.shade = 0: casts no shadow (small things; nor do chimney pots and the plinths of the far blocks)
      // MADE: what the painted part of a shape is made of, for the destruction (damage-scenery.js reads it in the name of the zone)
      const MADE = { chaiseParis: 'caneWood', bancParis: 'benchWood', etalParis: 'crates', boiteParis: 'boxWood', nicheParis: 'doorWood', immeubleParis: 'flowerpot', penicheParis: 'coque', parisien: 'clothes' };
      const made = new Map(), CUT = [SKIN.fer, SKIN.cloth, glow], THIN = ['chaiseParis', 'gueridonParis', 'scooterParis', 'bancParis', 'bitteParis'], put = (label, [x, y, z, ry = 0, sc = 1], { a = [], skin = SKIN, g, shade = 1, to = h.scene } = {}) => { const k = label + JSON.stringify(a); if (!g && !(g = made.get(k))) made.set(k, g = SHAPES[label](...a)); for (const zn in g) Object.assign(g[zn].userData, { shape: label === 'parisien' ? 'passerbyParis' : label, zone: zn === 'uni' ? MADE[label] || 'ironwork' : zn, alone: Object.keys(g).length < 2 });
        return Object.entries(g).map(([zn, ge]) => { const m = new THREE.Mesh(ge, skin[zn]); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(sc); m.receiveShadow = true; m.castShadow = !!shade && !CUT.includes(m.material) && !THIN.includes(label) && !(label === 'immeubleParis' && zn === 'uni') && !(label === 'massifParis' && zn === 'pierre'); m.name = label; to.add(m); return m; }); };
      const FACE = [0xe6d8bc, 0xdccdb0, 0xd8c6a4, 0xeadfc8, 0xcfc2a8, 0xe0cfa8], KNOLL = [0xe8cfa0, 0xd9b8a0, 0xd4d2bc, 0xdcc8a0, 0xcdb6a4, 0xe4d9c4]; // limestone of the avenues; renders of the butte
      let nBati = 0; const immeuble = (x, y, z, ry, w, H, o = {}) => { const seed = ++nBati, low = o.low || 0, n = Math.max(2, Math.min(7, Math.round((H - 4.4) / 3.15))); put('immeubleParis', [x, y, z, ry], { g: SHAPES.immeubleParis({ w, n, seed, low, c: (o.knoll ? KNOLL : FACE)[seed * 5 % 6] }) }); };
      const massif = (x, y, z, ry, w, d, H) => { const seed = ++nBati; put('massifParis', [x, y, z, ry], { g: SHAPES.massifParis({ w, d, seed, n: Math.max(3, Math.round((H - 4.4) / 3.15)), c: FACE[seed * 5 % 6] }) }); };
      const CLOTHES = [[0x3a4a6a, 0x33323a], [0x8a3a30, 0x3a4050], [0xd8cdb4, 0x4a4438], [0x4a6a50, 0x2f3340], [0x6a4a6a, 0x3a3a3a], [0xb08a4a, 0x3a4860]]; let nPerson = 0;
      const person = (x, y, z, ry, sit = 0) => { const [d, q] = nearest(x, z); if (d < q.w + 12 || Math.hypot(x - C[0], z - C[1]) < PL.r + 12) return; /* nobody within reach of the cars */ const k = nPerson++, [t, b] = CLOTHES[k * 5 % 6]; put('parisien', [x, y, z, ry, 0.96 + (k * 7 % 5) * 0.02], { a: [sit ? 1 : k % 3 === 1 ? 2 : 0, t, b], shade: 0 }); };
      const beside = ([x, y, z, ry], a, b) => [x + Math.cos(ry) * a + Math.sin(ry) * b, y, z - Math.sin(ry) * a + Math.cos(ry) * b]; // from a piece at [x, y, z, ry]: a m along its X axis, b m along its Z axis (its front)
      // a strip along the track whose edges follow the local width: fa(s), fb(s) = offsets from the axis; flat, the texture is laid flat (one tile every `tile` m)
      // ya, yb = heights, numbers or functions (s, k) of the sample and of the row in the strip
      const ribbonFn = (i0, cnt, fa, ya, fb, yb, m) => {
        const t = m.userData.tile || 4, pos = [], uv = [], idx = [], Y = (v, s, k) => typeof v === 'function' ? v(s, k) : v;
        for (let k = 0; k <= cnt; k++) {
          const s = S[(i0 + k) % N], a = fa(s), b = fb(s), y1 = Y(ya, s, k), y2 = Y(yb, s, k), A = [s.x - s.tz * a, s.y + y1, s.z + s.tx * a], B = [s.x - s.tz * b, s.y + y2, s.z + s.tx * b];
          pos.push(...A, ...B); uv.push(...(ya === yb ? [A[0] / t, A[2] / t, B[0] / t, B[2] / t] : [k * 2 / t, y1 / t, k * 2 / t, y2 / t]));
          if (k < cnt) idx.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2);
        }
        return sheet(pos, uv, idx, m);
      };
      const sheet = (pos, uv, idx, m) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
        const me = new THREE.Mesh(ge, m); me.receiveShadow = true; h.scene.add(me); return me; };
      // horizontal crown centred on (cx, cz), from radius r0 to r1, at altitude y, in n sectors; retain(x, z) = false to skip a sector
      const crown = (cx, cz, r0, r1, y, n, m, retain = () => true) => {
        const t = m.userData.tile || 4, pos = [], uv = [], idx = [];
        for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, am = (a0 + a1) / 2, rm = (r0 + r1) / 2;
          if (!retain(cx + Math.cos(am) * rm, cz + Math.sin(am) * rm, a0, a1)) continue;
          const v = pos.length / 3; for (const [r, a] of [[r0, a0], [r1, a0], [r1, a1], [r0, a1]]) { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; pos.push(x, y, z); uv.push(x / t, z / t); }
          idx.push(v, v + 2, v + 1, v, v + 3, v + 2); }
        return sheet(pos, uv, idx, m);
      };
      const nearest = (x, z) => { let b = S[0], bd = 1e18; for (const s of S) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; b = s; } } return [Math.sqrt(bd), b]; }; // nearest sample and its distance
      // street types: setback = distance from the pavement to the façade, H = building height, trees = rows (distance to the edge), depot = parking
      const TYPES = { boulevard: { setback: 21, H: [26, 30], trees: [5.5, 15], depot: 2 }, avenue: { setback: 11, H: [22, 26], trees: [6], depot: 1 }, street: { setback: 3.2, H: [18, 22], trees: [], depot: 0 },
        alley: { setback: 1, H: [9, 15], trees: [], depot: 0 }, quay: { setback: 6.5, H: [20, 24], trees: [], depot: 1 }, riverbank: { setback: 16, H: [26, 30], trees: [], depot: 0 }, place: { setback: 6, H: [26, 28], trees: [], depot: 0 } };
      const type = new Array(N).fill('street'), streets = M.th.streets.map(([p, t]) => [pt(h, p), t]).sort((a, b) => a[0] - b[0]);
      streets.forEach(([i0, t], k) => { const i1 = k + 1 < streets.length ? streets[k + 1][0] : N; for (let i = i0; i < i1; i++) type[i] = t; });
      for (let i = 0; i < streets[0][0]; i++) type[i] = streets[streets.length - 1][1];
      const trees = [], lamps = [], shops = [], rings = [], tree = (x, y, z, isFar) => trees.push([x, y, z, isFar]);
      // the butte's descent (points 19 to 23): façades in other tints, the butte's staircase on the right at point 20 (one building fewer), the bakery on the left at point 21
      const iD0 = pt(h, 19), iD1 = pt(h, 23), iE = pt(h, 20) >> 3 << 3, iB = pt(h, 21) >> 3 << 3, sdE = 1, sdB = -1;
      // granite-kerbed pavements, and an asphalt parking strip, per stretch of the same type outside the tunnel; they follow the roadway width (the square widens)
      const slab = h.mat('slabs', { side: THREE.DoubleSide }), curb = h.mat('stone', { side: THREE.DoubleSide }), asphalt = h.mat('noise', { side: THREE.DoubleSide }, '#45454c', ['#4f4f56', '#3c3c42']);
      // the high quay wall, samples i to j, hq(s, k) = the level of the street above: a stone pier every 16 m, between them vaults with a door or an iron gate where the wall is high enough, one stair climbing to the street; booksellers' green boxes and strollers up on the parapet
      const dressQuay = (i, j, hq) => { let stair = 0; for (let k = i + 4, n = 0; k < j - 6; k += 8, n++) { const s = S[k], m = S[k + 4], ry = h.across(s) - Math.PI / 2, ht = hq(s, k - i) - 0.22, hm = hq(m, k + 4 - i) - 0.22, [x, z] = edgePt(s, 1, s.w + 1.22), [mx, mz] = edgePt(m, 1, m.w + 1.22), rm = h.across(m) - Math.PI / 2;
          if (ht > 1.6) put('pileParis', [x, s.y + 0.22, z, ry], { a: [Math.round(ht * 2) / 2 + 0.7], skin: QUAI });
          if (hm > 5 && n % 5 === 3 && stair < 2) { stair++; put('escalierParis', [mx, m.y + 0.22, mz, rm], { a: [Math.round(hm * 5) / 5], skin: QUAI }); } else if (hm > 4.4) put('nicheParis', [mx, m.y + 0.22, mz, rm], { a: [3.6, Math.min(2.6, hm - 2.9), [0x2f5a48, 0, 0x5a3426][n % 3]], skin: QUAI });
          if (hm > 1.6 && n % 3 !== 2) for (let e = 0; e < 6; e++) { if (e % 3 === 2) continue; const q = S[k + 1 + e], [bx, bz] = edgePt(q, 1, q.w + 1.3), y = q.y + hq(q, k + 1 + e - i); put('boiteParis', [bx, y + 1.0, bz, h.across(q) + Math.PI / 2, 0.9], { shade: 0 }); if ((e + n) % 2 === 0) { const [px, pz] = edgePt(q, 1, q.w + 2.4); person(px, y, pz, al() * 6.28); } } } };
      // between the square's circle and the first point of the avenue, the pavements are already those of the avenue: left out, the bare ground showed on both sides of the way out
      const pave = type.slice(); { const q = type.map((t, i) => i).filter(i => type[i] === 'place'), m = q[q.length >> 1]; for (const i of q) if (outsidePlace(S[i].x, S[i].z)) pave[i] = i < m ? type[q[0] - 1] : type[q[q.length - 1] + 1]; }
      for (let i = 0; i < N;) {
        let j = i; const tun = h.zone(i, 1) > 0.5; while (j < N && pave[j] === pave[i] && (h.zone(j, 1) > 0.5) === tun) j++;
        const t = TYPES[pave[i]], gb = t.depot ? 3.2 : 0;
        if (!tun && pave[i] === 'riverbank') { // quayside road (the Seine still on the left here): on the left a stone edging and the wall that dives into the water;
          // on the right a narrow pavement, the high quay wall (street 1.5 m above), its parapet; the wall rises for 50 m as you go down from the street, it is whole at the tunnel exit
          const full = h.zone(i - 1, 1) > 0.5, hq = (s, k) => 0.22 + Math.max(0, 1.28 - s.y) * (full ? 1 : Math.min(1, k / 25)), hp = (s, k) => hq(s, k) + 1;
          ribbonFn(i, j - i, s => s.w, 0.22, s => s.w + 1.2, 0.22, slab); ribbonFn(i, j - i, s => s.w, 0.22, s => s.w, -0.6, curb);
          ribbonFn(i, j - i, s => s.w + 1.2, 0.22, s => s.w + 1.2, hq, quai); ribbonFn(i, j - i, s => s.w + 1.2, hq, s => s.w + 18, hq, slab); ribbonFn(i, j - i, s => s.w + 1.2, hq, s => s.w + 1.2, hp, quai); ribbonFn(i, j - i, s => s.w + 1.0, hp, s => s.w + 1.6, hp, curb); ribbonFn(i, j - i, s => s.w + 1.0, (s, k) => hp(s, k) - 0.25, s => s.w + 1.0, hp, curb); ribbonFn(i, j - i, s => s.w + 1.6, hq, s => s.w + 1.6, hp, curb); // the parapet and its coping
          dressQuay(i, j, hq);
          ribbonFn(i, j - i, s => -s.w, 0.22, s => -s.w - 0.8, 0.22, curb); ribbonFn(i, j - i, s => -s.w, 0.22, s => -s.w, -0.6, curb); ribbonFn(i, j - i, s => -s.w - 0.8, 0.22, s => -s.w - 0.8, s => WY - s.y - 0.6, quai);
          for (let k = i; k < j; k++) { const s = S[k]; if (k % 12 === 3) { const [x, z] = edgePt(s, -1, s.w + 0.42); put('bitteParis', [x, s.y + 0.22, z], { shade: 0 }); } if (k % 6 === 0) { const [x, z] = edgePt(s, -1, s.w + 0.8); rings.push([x, s.y - 1.1, z, h.across(s) + Math.PI]); }
            if (k % 10 === 5) { const [x, z] = edgePt(s, 1, s.w + 9), y0 = s.y + hq(s, k - i); tree(x, y0, z); } }
        } else if (!tun && pave[i] !== 'place') for (const sd of [-1, 1]) {
          const within = s => !outsidePlace(...edgePt(s, sd, s.w + gb)), // within the square's circle: no kerb, one drives on it
            from = s => { let o = s.w + gb; while (o < s.w + t.setback + 0.5) { const [a, b] = edgePt(s, sd, o); if ((a - C[0]) ** 2 + (b - C[1]) ** 2 > (RT + 7) ** 2) break; o += 0.1; } return Math.min(o, s.w + t.setback + 0.5); }; // the pavement starts where the square's own paving stops, otherwise the ground stayed bare at the foot of the corner buildings
          ribbonFn(i, j - i, s => sd * from(s), 0.22, s => sd * (s.w + t.setback + 0.5), 0.22, slab); ribbonFn(i, j - i, s => sd * (s.w + gb), 0.22, s => sd * (s.w + gb), s => within(s) ? 0.22 : -0.6, curb);
          if (gb) ribbonFn(i, j - i, s => sd * s.w, 0.01, s => sd * (s.w + gb), 0.01, asphalt);
          const step = s => outsidePlace(...edgePt(s, sd, s.w)) ? 0.2 : -0.6; if (gb) ribbonFn(i, j - i, s => sd * s.w, step, s => sd * (s.w + 0.35), step, curb), ribbonFn(i, j - i, s => sd * s.w, step, s => sd * s.w, -0.6, curb), ribbonFn(i, j - i, s => sd * (s.w + 0.35), step, s => sd * (s.w + 0.35), 0, curb); // the parked cars stand in a service lane, behind a granite edging
        }
        i = j;
      }
      fence(h, limits(h, i => h.zone(i, 1) <= 0.5), 1.05, SKIN.fer, 2.1); // the railing of the pavements and of the square, on the very line where the cars stop: without it they hit nothing, in front of an open pavement
      // ---- the square: a large paved circle where one drives everywhere, the Arc de Triomphe in the middle: you go around it in a slide or drive under it
      const wide = S.map((s, i) => i).filter(i => S[i].w > W + 0.05), cobbles = h.mat('cobbles', { side: THREE.DoubleSide });
      ribbonFn(wide[0], wide[wide.length - 1] - wide[0], s => -s.w, 0.02, s => s.w, 0.02, cobbles);
      // the square's choice: the circuit's roadway (bitumen, sim.js: dry) makes the long way round; cutting through the arch, between the piers, is shorter but on the cobbles (surf.wide).
      // The game's roadway (same texture, same markings, in phase with its 32 m dashes) is relaid over the cobbles, from the arrival avenue to the departure one: no visible join
      { const within = S.map((s, i) => i).filter(i => S[i].w > W + 0.05 || (S[i].x - C[0]) ** 2 + (S[i].z - C[1]) ** 2 < (RT + 20) ** 2), a = within[0] - ((within[0] - h.T.t1 + 16 * N) % 16);
        const y = s => Math.max(0.07, 0.07 - s.y); // at least 5 cm above the cobbles, which are flat (0.02) whereas the road dips to -0.13 m toward the exit: the grazing crossing of the two planes made the join slide with the camera
        h.ribbon(a, within[within.length - 1] - a + 16, -W, y, W, y, h.mat('roadway', { side: THREE.DoubleSide, gloss: 0.08 }, ...M.th.road), 32); }
      // the square's ground in 2 m squares: cobbles everywhere in the circle one drives on, narrow pavement at the foot of the façades, except where the avenues leave
      { const nearby = S.filter(s => (s.x - C[0]) ** 2 + (s.z - C[1]) ** 2 < 260 ** 2), isFar = (x, z) => { let m = 1e9; for (const s of nearby) m = Math.min(m, Math.hypot(s.x - x, s.z - z) - s.w); return m; }; // distance to the roadway's edge
        const rolling = [[], [], []], foot = [[], [], []];
        for (let r = PL.island[0]; r < RT + 6; r += 2) { // (the central island has its own paving)
          const n = Math.max(6, Math.ceil(6.2832 * r / 2)); for (let k = 0; k < n; k++) {
          const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, P = [[r, a0], [r + 2, a0], [r + 2, a1], [r, a1]].map(([rr, a]) => [C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr]), e = r < PL.r - 2 ? 0 : Math.min(...P.map(q => isFar(...q)));
          const L = r < PL.r || e < 0.3 ? rolling : foot; P.forEach(([x, z]) => { L[0].push(x, 0, z); L[1].push(x / 4, z / 4); }); const v = L[0].length / 3 - 4; L[2].push(v, v + 2, v + 1, v, v + 3, v + 2); } }
        rolling[0].forEach((v, i) => { if (i % 3 === 1) rolling[0][i] = 0.02; }); foot[0].forEach((v, i) => { if (i % 3 === 1) foot[0][i] = 0.22; });
        sheet(...rolling, cobbles); sheet(...foot, slab); }
      // the arch in the middle, a large arch on the axis of the crossing; its piers are obstacles (sim.js). Its stone is lit up, golden, as at dawn: it can be seen from the end of the avenues,
      // it is the square's landmark (grey like the façades, it got lost)
      const golden = m => { m.emissive.setHex(0xffb860); m.emissiveMap = m.map; m.emissiveIntensity = 0.5; return m; };
      h.pose('arcParis', { stone: golden(h.mat('stone')), relief: golden(h.mat('basRelief')) }, h.scene, [C[0], 0.02, C[1]]).forEach(m => m.rotation.y = PL.a);
      { const G = new THREE.Group(), gold = { ...SKIN, pierre: golden(h.mat('stone')) }, carved = h.mat('stone'); carved.color.setRGB(1.65, 1.36, 0.95); carved.emissive.setHex(0xffb860); carved.emissiveMap = carved.map; carved.emissiveIntensity = 0.12; put('reliefsArcParis', [0, 0, 0], { skin: { pierre: carved }, to: G }); /* the sculpted parts: little light of their own, otherwise the shade of the relief is lost */ G.position.set(C[0], 0.02, C[1]); G.rotation.y = PL.a; h.scene.add(G); put('arcadeParis', [0, 22, 0], { a: [14.6, 7.3, 7.2, 21.9, 16, 0.9], skin: gold, to: G }); // the vaults: the great arch and the two side ones, their voussoirs
        for (const sx of [-1, 1]) { put('arcadeParis', [sx * 14.9, 14.5, 0, Math.PI / 2], { a: [8.4, 4.2, 7.6, 15.1, 12, 0.6], skin: gold, to: G }); for (const sz of [-1, 1]) put('tropheeParis', [sx * 14.9, 1.4, sz * 11.1, sz > 0 ? 0 : Math.PI], { skin: { pierre: carved }, to: G }); } }
      const grate = h.mat('grainParis', { c: 0x3a3c3c }); // cast-iron grate at the foot of a tree
      // ---- the arch's central island (sim.js: place.island): pale granite paving, a twelve-pointed star in pink cobbles, a hundred granite bollards linked by chains,
      // open on the axis of the great arch; under the arch, the slab and the flame; ten candelabra. The ring of roadway around it stays bare: that is where one slides.
      { const [RI, OUV] = PL.island, A0 = Math.PI / 2 - PL.a, cs = Math.cos(PL.a), sn = Math.sin(PL.a), P2 = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
        const closes = a => Math.abs(RI * (Math.cos(a) * cs - Math.sin(a) * sn)) > OUV; // outside the opening (same calculation as sim.js)
        crown(C[0], C[1], 0, RI, 0.02, 72, h.mat('granite', { side: THREE.DoubleSide }));
        const et = [[], [], []]; for (let k = 0; k < 12; k++) { const a = A0 + k * Math.PI / 6; for (const [r, b] of [[28, a - Math.PI / 12], [28, a + Math.PI / 12], [46, a]]) { const [x, z] = P2(r, b); et[0].push(x, 0.04, z); et[1].push(x / 4, z / 4); } et[2].push(3 * k, 3 * k + 1, 3 * k + 2); }
        sheet(...et, h.mat('cobbles', { c: 0xf0b0a0, side: THREE.DoubleSide }));
        const bollards = [], chains = [], n = 100, stepSec = 6.2832 / n;
        for (let k = 0; k < n; k++) { const a = A0 + (k + 0.5) * stepSec; if (!closes(a)) continue; const [x, z] = P2(RI, a); bollards.push([x, 0.02, z, -a]);
          if (closes(a + stepSec)) { const [mx, mz] = P2(RI * Math.cos(stepSec / 2), a + stepSec / 2); chains.push([mx, 0.62, mz, Math.PI / 2 - a - stepSec / 2, 2 * RI * Math.sin(stepSec / 2), 0.07, 0.07]); } }
        insts(h, 'bollard', { stone: h.mat('stone') }, bollards); inst(h, h.geo('blk'), h.mat('castiron'), chains);
        h.pose('flame', { bronze: h.mat('paint', { c: 0x4a3c22 }), fire: h.mat('paint', { emis: 1, c: 0xffa030 }) }, h.scene, [C[0], 0.02, C[1]]).forEach(m => m.rotation.y = PL.a);
        const iP = wide[wide.length >> 1]; h.emis(iP, C[0], 2.5, C[1], 0xff8a30, 34, 2); // the flame lights the underside of the vault
        for (const sd of [-1, 1]) for (let k = 1; k <= 5; k++) { const [x, z] = P2(RI - 2.5, A0 + sd * k * Math.PI / 6); lamps.push([x, 0.02, z, -A0]); if (k % 2 === 0) h.emis(iP, x, 6.6, z, 0xffd05a, 15, 1.6); } }
      // ---- the square's pavement, between the wall and the façades: plane trees, benches, Morris columns, metro entrances, a kiosk; nothing where the avenues leave
      const stand = (label, P, n = 0) => { put(label, P); if (label === 'metroParis') h.pose('boxMesh', metroSign, h.scene, P, 0.16, 0.46, 2.3).geometry.translate(2.32, 2.78, 0), h.scene.children[h.scene.children.length - 1].rotation.y = P[3]; for (let k = 0; k < n; k++) person(...beside(P, (al() - 0.5) * 4, 1.6 + al()), al() * 6.28); }; // a piece of street furniture and n people around it
      const metroSign = h.mat('written', GLOW, 128, 26, '#1d4a34', '#f4d878', 'METRO', 22);
      { let n = 0; const stepSec = 9 / (PL.r + 2.2);
        for (let a = stepSec / 2; a < 6.2832; a += stepSec) { const x = C[0] + Math.cos(a) * (PL.r + 2.2), z = C[1] + Math.sin(a) * (PL.r + 2.2), [d, s] = nearest(x, z); if (d < s.w + 1.5) continue; // (on an avenue's roadway)
          const P2 = (r, b = a) => [C[0] + Math.cos(b) * r, 0.22, C[1] + Math.sin(b) * r, -b - Math.PI / 2], k = n++; // placed on the pavement, facing the arch
          if (k % 27 === 13 && nearest(x, z)[0] > W + 8) stand('metroParis', P2(PL.r + 3), 3); else if (k % 20 === 8) stand('colonneParis', P2(PL.r + 2.2), 1); else if (k % 40 === 5) stand('kiosqueParis', P2(PL.r + 3), 2); else if (k % 20 === 18) stand('fontaineParis', P2(PL.r + 2.2)); else tree(x, 0.22, z);
          if (k % 5 === 2) { const P = P2(PL.r + 3.4, a + stepSec / 2); stand('bancParis', P); if (k % 2) person(...beside(P, 0.4, 0.05), P[3] - Math.PI / 2, 1); } } }
      // what stands on the pavements, one group every 20 m and per side, between two trees: on the boulevard and the avenues metro, kiosk, column, fountain, benches in turn, 8 m from the kerb; in the streets scooters and passers-by
      const furnish = (i, sd, t) => { const s = S[i], n = (i / 10 | 0) + (sd > 0 ? 3 : 0), off = t.setback > 15 ? 9.4 : t.setback > 8 ? 6 : 1.1, [x, z] = edgePt(s, sd, s.w + off), y = s.y + 0.22, face = h.across(s) - sd * Math.PI / 2; if (!outsidePlace(...edgePt(s, sd, s.w + off - 6))) return;
        if (t.setback > 8) { const k = n % 9, P = [x, y, z, face], [d, q] = nearest(x, z); if (d < q.w + 3.4) return; if (k === 1 && n % 2) stand('metroParis', [x, y, z, Math.atan2(s.tz, -s.tx)], 3); else if (k === 3) stand('kiosqueParis', P, 2); else if (k === 5) stand('colonneParis', P, 1); else if (k === 7) stand('fontaineParis', P, 1); else { stand('bancParis', P); person(...beside(P, 0.4, 0.05), face - Math.PI / 2, 1); if (k === 0) person(...beside(P, 2.4, 0.6), al() * 6.28); } }
        else if (t.setback > 3 && t.setback < 4) { if (n % 3 === 0) put('scooterParis', [x, y, z, face + (n & 1 ? 0.5 : 2.6)], { a: [[0x7aa79a, 0xc8b88a, 0xa8483a][n % 9 / 3 | 0]] }); else if (n % 3 === 1) person(x, y, z, Math.atan2(-s.tz, s.tx) + (n & 1 ? Math.PI : 0)); } };
      for (let i = 0; i < N; i += 2) {
        const s = S[i], t = TYPES[type[i]], ry = h.across(s), tun = h.zone(i, 14) > 0;
        for (const sd of [-1, 1]) {
          const [qx, qz] = edgePt(s, sd, W + 12), river = quay(qx, qz) || quay(qx, qz + 14);
          const alley = type[i] === 'alley', tight = alley || Math.abs(s.k || 0) > 1 / 75, half = tight ? 2 : 4; // a building every 16 m, every 8 m in the lane of the butte and in the tight bends
          if (i % (2 * half) === 0 && !tun && !river) { // set back from the street; not on the trench, nor on the river side, nor where another street passes
            const off = s.w + (alley ? 0.85 : t.setback - 1.05), A = edgePt(S[(i - half + N) % N], sd, off - s.w + S[(i - half + N) % N].w), B = edgePt(S[(i + half) % N], sd, off - s.w + S[(i + half) % N].w), w = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / w, tz = (B[1] - A[1]) / w; // the façade joins the two edge points: no gap between neighbours, even in a bend
            const [ex, ez] = edgePt(s, sd, off), sag = Math.max(0, ((ex - (A[0] + B[0]) / 2) * -tz + (ez - (A[1] + B[1]) / 2) * tx) * sd), fx = (A[0] + B[0]) / 2 - tz * sd * sag, fz = (A[1] + B[1]) / 2 + tx * sd * sag, th = Math.atan2(tz * sd, -tx * sd); // outside a bend the chord cuts towards the road: the building steps back by that much
            const at = (a, b) => [fx + tx * a - tz * sd * b, fz + tz * a + tx * sd * b], clear = [[0, 7], [-w / 2, 0.3], [w / 2, 0.3], [-w / 2, 12], [w / 2, 12]].every(([a, b]) => { const [d, q] = nearest(...at(a, b)); return d > q.w + (b > 1 ? 3 : 0.4); }), [cx, cz] = at(0, 7);
            if (w > 3.5 && w < 26 && clear && (cx - C[0]) ** 2 + (cz - C[1]) ** 2 > (RT + 14) ** 2) { const H = t.H[0] + al() * (t.H[1] - t.H[0]), desc = i >= iD0 && i <= iD1, y = type[i] === 'riverbank' ? 1.5 : s.y + 0.22;
              if (!(i === iE && sd === sdE)) immeuble(fx, y, fz, th, w + 0.1, H - (desc ? al() * 5 : 0), { low: alley && al() < 0.8, knoll: alley || desc });
              if (w > 13.6 && type[i] !== 'riverbank' && !alley && al() < (i >= h.T.sp[0] && i < h.T.sp[1] ? 0.7 : 0.5) && !(i === iB && sd === sdB) && !(i === iE && sd === sdE)) shops.push([fx, y, fz, th, t.setback]); } // a ground-floor shop: about one house in two, more in sector 2
          }
          if (i % 10 === 0 && !tun && type[i] !== 'riverbank') for (const off of river ? [2.4] : t.trees) { const [x, z] = edgePt(s, sd, s.w + off); if (g.dAt(x, z) > s.w + off - 1.5 && (x - C[0]) ** 2 + (z - C[1]) ** 2 > (RT + 4) ** 2) tree(x, s.y + 0.1, z, off > 10); } // plane trees: in rows along the main axes, along the river on the quay
          if (t.depot && !tun && !river && s.w < W + 0.3 && i > 30 && i < N - 34 && i % 4 === 0 && al() < (t.depot > 1 ? 0.8 : 0.55)) { const [x, z] = edgePt(s, sd, s.w + 1.7), k = al() * 12 | 0, kind = [0, 1, 0, 1, 2, 0][k % 6]; if (Math.hypot(x - C[0], z - C[1]) > PL.r + 18 && [-2, 0, 2].every(e => { const [d, q] = nearest(x + s.tx * e, z + s.tz * e); return d > q.w + 0.9; })) put('voitureParis', [x, s.y + 0.02, z, Math.atan2(-s.tz, s.tx) + (sd < 0 ? Math.PI : 0)], { a: [kind, kind === 2 ? [0xd8d4c4, 0x5a7a94][k % 2] : [0x2f4c78, 0xa8acb2, 0x7c2a24, 0xe0dac8, 0x3f6a5a, 0xc08a34, 0x4a4c56][al() * 7 | 0]] }); } // parked cars, facing the way their side drives
          if (i % 10 === 4 && !tun && !river) furnish(i, sd, t);
        }
        if (i % 10 === 0 && h.zone(i, 6) === 0) { const sd = (i / 10) & 1 ? 1 : -1, [x, z] = edgePt(s, sd, s.w + (t.depot ? 3.6 : 0.6)); if (outsidePlace(x, z)) { lamps.push([x, s.y + 0.1, z, ry]); h.emis(i, x, s.y + 6.5, z, 0xffd05a, 15, 1.6); } } // street lamps, lit until dawn
      }
      // the ring of buildings closing the square, façades turned toward the arch; an avenue leaves where the track passes
      for (let k = 0; k < 46; k++) { const a = (k + 0.5) * 6.2832 / 46, w = 2 * RT * Math.tan(Math.PI / 46), at = (o, r) => [C[0] + Math.cos(a) * r - Math.sin(a) * o, C[1] + Math.sin(a) * r + Math.cos(a) * o];
        if ([[0, RT + 7, 10], [-w / 2, RT + 1, 1.5], [w / 2, RT + 1, 1.5], [-w / 2, RT + 13, 1.5], [w / 2, RT + 13, 1.5]].some(([o, r, m]) => { const [d, s] = nearest(...at(o, r)); return d < (m > 9 || s.w < 12 ? s.w : W) + m; })) continue; const [x, z] = at(0, RT), th = Math.atan2(-Math.cos(a), -Math.sin(a)); immeuble(x, 0.22, z, th, w, 26.5); if (al() < 0.45) shops.push([x, 0.22, z, th, 6]); }
      for (let k = 0; k < 420; k++) { // and the city behind: rooftops as far as the eye can see
        const x = g.box[0] + rnd() * (g.box[2] - g.box[0]), z = g.box[1] + rnd() * (g.box[3] - g.box[1]), d = g.dAt(x, z);
        if (d > 52 && !quay(x, z - 30) && (x - C[0]) ** 2 + (z - C[1]) ** 2 > (RT + 22) ** 2) { const H = 18 + rnd() * 8; massif(x, g.hAt(x, z), z, (rnd() * 4 | 0) * 1.5708 + rnd() * 0.3, 16 + rnd() * 14, 14 + rnd() * 10, H); }
      }
      // the Île de la Cité, on the left at the tunnel exit: stone quays, the cathedral (apse turned toward the arrival, south flank and its rose window facing the road, towers at the end),
      // a planted square behind the apse, buildings at the western tip
      const IX = 30, IZ = 318;
      h.pose('island', { quay: quai, ground: slab }, h.scene, [IX, 0, IZ], 380, 96, WY - 1, IY);
      put('cathedraleParis', [IX + 10, IY, IZ], { skin: { pierre: h.mat('stone', {}, '#e0d4bc'), vitrail: h.mat('wallGothic'), rose: h.mat('pink'), toit: h.mat('lead'), uni: SKIN.uni } });
      for (let x = 120; x <= 200; x += 16) for (let z = IZ - 30; z <= IZ + 30; z += 15) tree(x, IY, z, 1);
      for (let x = -150; x <= 110; x += 18) for (const z of [IZ - 43, IZ + 43]) tree(x, IY, z, 1);
      for (const x of [-140, -112]) for (const z of [IZ - 26, IZ + 26]) { const H = 20 + al() * 4; massif(x, IY, z, 0, 26, 22, H); }
      // its quay walls seen from the road, and those of the opposite bank: piers, vaults at the water's edge, booksellers on the parapet
      const farQuay = (x0, x1, z) => { for (let x = x0, k = 0; x <= x1; x += 15, k++) { put('pileParis', [x, WY - 0.3, z, Math.PI], { a: [IY - WY + 0.9], skin: QUAI, shade: 0 }); if (k % 2) put('nicheParis', [x + 7.5, WY - 0.2, z, Math.PI], { a: [4.6, 2.8, 0], skin: QUAI, shade: 0 }); if (k % 4 === 1) for (let e = 0; e < 4; e++) put('boiteParis', [x + 3 + e * 2.2, IY + 0.7, z + 0.6, 0], { shade: 0 }); } boxMesh(h, curb, x1 - x0, 0.9, 0.5, (x0 + x1) / 2, IY + 0.45, z + 0.4); };
      farQuay(-155, 215, IZ - 48);
      // over the first metres of the tunnel, the bank it runs under: a stone quay whose end closes the view under the bridge
      { const X = 787, Z = 281, y1 = 2.6, low = WY - 1; sheet([X, low, Z, X, low, 249, X, y1, 249, X, y1, Z, 180, low, Z, X, low, Z, X, y1, Z, 180, y1, Z], [[249, low], [Z, low], [Z, y1], [249, y1], [180, low], [X, low], [X, y1], [180, y1]].flatMap(([a, b]) => [a / 4, b / 4]), [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], quai); boxMesh(h, curb, 0.6, 0.9, 32, X, y1 + 0.45, 265); boxMesh(h, curb, X - 180, 0.9, 0.6, (X + 180) / 2, y1 + 0.45, Z); for (const z of [257, 273]) put('nicheParis', [X, WY - 0.2, z, Math.PI / 2], { a: [4.6, 2.8, 0], skin: QUAI, shade: 0 }); }
      // the opposite bank: stone quay, plane trees, three rows of buildings facing the river
      for (const [x0, x1, z0] of [[300, 1450, 400], [-260, 300, 425]]) {
        farQuay(x0 + 5, Math.min(x1, 900) - 5, z0); h.pose('shore', { quay: quai, ground: slab }, h.scene, [(x0 + x1) / 2, 0, (z0 + 990) / 2], x1 - x0, 990 - z0, WY - 1, IY);
        for (let x = x0 + 10; x < x1 - 8; x += 17.5) { for (let r = 0; r < 3; r++) if (!r || al() < 0.8) { const H = 20 + al() * 6; massif(x + (r ? al() * 4 - 2 : 0), IY, z0 + 16 + r * 24, 0, 17.4, 14, H); }
          if ((x - x0) % 35 < 17.5) tree(x, IY, z0 + 5, 1); }
      }
      for (const P of lamps) put('lampadaireParis', P);
      // the shops (GENRES, at the top): a shopfront each; awning on the cafés, bakeries, cheese shops, florists; terrace and guests in front of the cafés, stalls in front of the food and flower shops;
      // green cross as a flag on the pharmacy
      const crossSign = [], STORE = { cafe: 0xc23a30, bakery: 0x2f68a0, cheeseShop: 0x4a7a40, florist: 0x2f7a56 }, STALL = { cheeseShop: [0xe8c850, 0xf0ead0, 0xd8402e, 0x6a9a3a], florist: [0xe8506a, 0xf0c040, 0xf0eef0, 0xb060c0, 0xf08040], bookshop: [0xb8402e, 0xe8dcc0, 0x2f5a86] };
      const cafes = []; if (window.SOUND) SOUND.spots(h.M.id, [{ along: cafes, sound: 'murmurEgee', r: 55, vol: 0.45 }, { along: cafes, hit: 'cheer', every: [5, 12], r: 55, vol: 0.8 }]); // the terraces
      const terrace = (P, rows, cols) => { cafes.push([P[0], P[1] + 1, P[2]]); for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const a = (k - (cols - 1) / 2) * 2.7, b = 1.25 + r * 1.7; put('gueridonParis', [...beside(P, a, b), P[3]], { shade: 0 }); // a table, two chairs, guests on about half of them
          for (const s of [-1, 1]) { const q = beside(P, a + s * 0.72, b), ry = P[3] + (s > 0 ? Math.PI : 0); put('chaiseParis', [...q, ry + Math.PI / 2 * -1], { a: [k & 1 ? 0xc09a5c : 0xb8584a], shade: 0 }); if (al() < 0.5) person(...q, ry, 1); } } };
      const shop = (P, gi, setback) => { const [genre] = GENRES[gi], wide = setback > 5; put('devantureParis', P, { a: [gi, GENRES.length] }); if (STORE[genre]) put('banneParis', P, { a: [wide ? 2.4 : 1.35, STORE[genre]] }); if (genre === 'pharmacy') crossSign.push(P);
        if (genre === 'cafe') terrace(P, setback > 8 ? 2 : 1, setback > 8 ? 4 : 3); else if (STALL[genre]) put('etalParis', [...beside(P, -2.6, 1.0), P[3]], { a: [STALL[genre]], shade: 0 }); if (al() < 0.5) person(...beside(P, al() * 8 - 4, wide ? 2.2 : 1.3), al() * 6.28); };
      shops.forEach(([x, y, z, ry, setback], k) => shop([x, y, z, ry], (k * 7 + (al() * 2 | 0)) % GENRES.length, setback));
      insts(h, 'crossPharmacy', { iron: h.mat('castiron'), crossSign: h.mat('paint', { emis: 1, c: 0x2aff7a }) }, crossSign);
      // the end of the island road, where the river leaves it: a planted square with benches on the bare ground, on the left before the boulevard
      for (let i = pt(h, 31) + 34, k = 0; i < pt(h, 32) + 34; i += 6) for (const off of [5, 13, 22, 32]) { const [x, z] = edgePt(S[i], -1, S[i].w + off + (k++ & 1)), [d, q] = nearest(x, z), y = g.hAt(x, z); if (d < q.w + 4 || y < -1.2 || trees.some(t => Math.hypot(t[0] - x, t[2] - z) < 7)) continue; tree(x, y, z); if (k % 3 === 0) { const P = [x + 2.4, y, z, al() * 6.28]; put('bancParis', P); person(...beside(P, 0.4, 0.05), P[3] - Math.PI / 2, 1); } }
      for (const [x, y, z, isFar] of trees) { const v = isFar ? 2 : al() * 2 | 0, k = 0.92 + al() * 0.18; put('platane', [x, y, z, al() * 6.28, k], { a: [v] }); if (!isFar) boxMesh(h, grate, 1.5, 0.04, 1.5, x, y + 0.13, z); }
      // quayside roads: mooring rings, barges along the quay; the stone bridge over the tunnel entrance crosses the Seine
      insts(h, 'annulus', { iron: h.mat('castiron') }, rings);
      [1432, 1482, 1846, 1886, 1950].forEach((i, k) => { const s = S[i], [x, z] = edgePt(s, -1, s.w + 4.2); put('penicheParis', [x, WY, z, Math.atan2(-s.tz, s.tx) + (k & 1 ? Math.PI : 0)], { a: [[0x2a2a30, 0x2a4a6a, 0x6a2620, 0x2a4a38, 0x33333c][k]] }); }); // alongside the quay wall
      for (const [x, k] of [[330, 1], [470, 0], [640, 2], [-60, 3]]) put('penicheParis', [x, WY, x < 0 ? 262 : 392, k & 1 ? Math.PI : 0], { a: [[0x2a2a30, 0x2a4a6a, 0x6a2620, 0x2a4a38][k]] });
      const tray = h.mat('matGray', { side: THREE.DoubleSide }); { const s = S[h.T.t0], gp = marker(h, s); h.pose('bridge', { stone: h.mat('stone'), deck: h.mat('cobbles'), iron: h.mat('castiron'), lampObj: h.mat('lantern', GLOW) }, gp, [0, 0, 0], 170, WY - s.y);
        for (const [x, w, y] of [[-1.25, 19.5, 5], ...[-14, -56, -98].map(x => [x - 21, 36, 5])]) put('arcadeParis', [x, 7, 10], { a: [w, y, 5.2, 15.96, 16, 0.8], skin: MONU, to: gp }); // its arches
        // the two heads of the tunnel: vaulted opening with voussoirs between pilasters (th.tun.vault gives its curve), a plaque at the entrance; inside, a stone rib every 16 m and a cable tray on brackets
        const u = M.th.tun, spring = 8 - u.vault, plaque = h.pose('boxMesh', h.mat('written', {}, 128, 16, '#1d2f6f', '#f4f0e0', 'SOUTERRAIN DES QUAIS', 13), gp, [0, 0, 0], 8, 1, 0.15); plaque.geometry.translate(0, 10.45, 3.2);
        put('porteSouterrainParis', [0, 0, 2.4], { a: [W, spring, u.vault, WY - s.y], skin: MONU, to: gp }); const e = marker(h, S[h.T.t1]); put('porteSouterrainParis', [0, 0, -0.5, Math.PI], { a: [W, spring, u.vault, -3], skin: MONU, to: e });
        for (let i = h.T.t0 + 5; i < h.T.t1 - 3; i += 8) put('nervureParis', [S[i].x, S[i].y, S[i].z, h.across(S[i])], { a: [W, spring, u.vault], skin: MONU, shade: 0 });
        for (const sd of [-1, 1]) for (const [a, ya, b, yb] of [[0.02, 4.95, 0.34, 4.95], [0.34, 4.95, 0.34, 5.15]]) ribbonFn(h.T.t0 + 1, h.T.t1 - h.T.t0 - 2, () => sd * (W - a), ya, () => sd * (W - b), yb, tray); }
      // the white dome at the top of the butte
      const chalk = h.mat('chalk'), yb = g.hAt(935, -598);
      h.pose('basilica', { chalk }, h.scene, [935, yb, -598]);
      h.pose('dome', chalk, h.scene, [935, yb + 24, -596], 13, 8, 5).scale.y = 1.5;
      for (const sx of [-15, 15]) h.pose('dome', chalk, h.scene, [935 + sx, yb + 24, -588], 5, 6, 4).scale.y = 1.5;
      // ---- the butte's landmarks (descent, points 19 to 23)
      // the butte's staircase climbing between two buildings, a lamp post at the bottom and one at the top
      { const s = S[iE], ox = -s.tz * sdE, oz = s.tx * sdE, [x, z] = edgePt(s, sdE, s.w + 3.7), rv = [];
        put('escalierButte', [x, s.y + 0.22, z, Math.atan2(-ox, -oz)], { skin: MONU });
        for (const [k, dy] of [[-0.6, 0], [5.6, 1.87]]) { const px = x + ox * k + s.tx * 2.3, pz = z + oz * k + s.tz * 2.3; rv.push([px, s.y + 0.22 + dy, pz]); h.emis(iE, px, s.y + dy + 6.5, pz, 0xffd05a, 15, 1.6); }
        for (const P of rv) put('lampadaireParis', P); }
      // the bakery raising its shutter as one arrives: frontage, awning, the light of the bakehouse
      const curtain = (() => { const s = S[iB], [fx, fz] = edgePt(s, sdB, s.w + TYPES.street.setback - 1.05), ry = h.across(s) - sdB * 1.5708, P = [fx, s.y + 0.22, fz, ry], sn = Math.sin(ry), cs = Math.cos(ry);
        shop(P, 1, 3);
        const tin = h.mat('tin'), r = new THREE.Mesh(h.clothe(h.geo('curtain'), tin), tin); r.userData.dyn = 1; r.position.set(fx + sn * 0.55, s.y + 0.22 + 3.5, fz + cs * 0.55); r.rotation.y = ry; h.scene.add(r);
        h.emis(iB, fx + sn * 1.5, s.y + 2.5, fz + cs * 1.5, 0xffc070, 10, 1.4); return r; })();
      // ---- the quay: pigeons perched on the roadway that fly off as one arrives, before the underpass (points 26-27) and at its exit (30-31)
      const flyOff = pigeons(h, [pt(h, 26) + 55, h.T.t1 + 30, h.T.t1 + 75], al);
      // ---- the delivery truck parked double-parked at the underpass exit (sim.js obstacle: T.cam), on one side at the odd towers, on the other at the even towers; hazard lights
      const cam = h.T.cam, sCam = S[cam.i], distress = h.mat('paint', { emis: 1, c: 0xffa020 }), sign = h.mat('written', {}, 128, 32, '#e6e8ea', '#23523e', 'PRIMEURS', 22);
      const truck = orange => { const g = new THREE.Group(); h.scene.add(g); g.userData.dyn = 1; put('camionParis', [0, 0, 0], { to: g, skin: { ...SKIN, orange } }); for (const sz of [-1, 1]) h.pose('boxMesh', sign, g, [-1.35, 2.35, sz * 1.25], 4.6, 1.1, 0.04); return g; };
      const gc = truck(distress); gc.position.y = sCam.y; gc.rotation.y = Math.atan2(-sCam.tz, sCam.tx);
      const moving = h.T.trucks.map(() => { const g = truck(distress); g.rotation.order = 'YZX'; return g; }); // the same truck on the move (traffic of sim.js), its hazard lights on too: it crawls through the underpass
      { const live = new Set([distress]); pack({ plain: /grainParis|ecorcePlatane|feuillePlatane|toitParis|quaiParis|lead/, drawn: /facadesParis|pierreParis|devanturesParis|quaiParis|stone/, block: 300, skip: m => live.has(m.material) || /^(etal|metro|pile|niche)Paris/.test(m.name) }); CELLS.ground(h, g, 520); } // src/render/cells.js; the four shapes are open at the back: the destruction weighs them wrong once merged in world coordinates
      return (dt, now, car) => {
        traffic(h.T, h.time()).forEach((k, i) => { moving[i].position.set(k.x, k.y, k.z); moving[i].rotation.set(0, -k.th, Math.atan(k.sl)); });
        if (!car) return;
        const [cx, cz] = edgePt(sCam, Math.floor(car.dist / N) & 1 ? 1 : -1, cam.d); gc.position.x = cx; gc.position.z = cz; // same rule as lorry() in sim.js, for the followed car
        distress.color.setHex(now % 800 < 400 ? 0xffa020 : 0x3a2008);
        const a = (iB - car.idx + N) % N; curtain.scale.y = a < 80 ? Math.max(0.06, a / 80) : a > N - 200 ? 0.06 : 1; // it rises on approach, stays raised after the pass
        flyOff(dt, car);
      };
    },
  });
})();
