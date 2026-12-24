// Scenery placement for "autoroute" (Sunken Highway, layout 7): a city on a street grid of 110 m, of which the route is what is left open.
// This file: the ground of the whole city (the streets are the terrain itself: the engine only lays 14 m of roadway down the axis of the lane), the water, the far city, the shared materials (MAT), the placers,
// and real(): the scenery of every solid box of the map. Collision follows the objects: M.obst (src/data/maps.js) lists the boxes the cars hit, each with the name of what stands there,
// and real() builds that thing inside the footprint. Nothing the car can reach is placed any other way: what the zone files add stands out of reach (behind a box, above the lane, under the deck).
// The city itself is scenery-autoroute-ville.js; each zone file builds its own structure (deck, cave, tram line); shapes and textures are shapes-autoroute-*.js and textures-autoroute*.js.
// See docs/methods/NEW-MAP.md, phase 3, and docs/proposals/sunken-highway/AMBIANCE-V2.html.
(function () {
  const { near, terrain, weld } = PLACERS, KIT = window.AUTOROUTE_KIT;
  const ZONES = ['ville', 'boulevard', 'quartier', 'pont', 'trou', 'metro'], G = 110; // G: grid pitch, node (i, j) is at (i * G, j * G), j grows to the south
  // the city slopes down to the river in the east: dry at 2.5 m west of the motorway, under 32 cm of water (level 0) from x = 320 on
  const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, cityY = x => 2.5 - 1.8 * ss((x - 180) / 140), groundY = x => x > 560 ? -3 : cityY(x) + (-0.32 - cityY(x)) * ss((x - 290) / 30);
  // half-widths from a street's axis to its facades: the boulevard is row 0, the motorway runs above column 2 (its slip road on the east side). Same figures as the map's block in maps.js
  const colL = i => i === 2 ? 20 : 11, colR = i => i === 2 ? 38 : 11, row = j => j === 0 ? 17 : 11;
  const HH = (v, k) => { const x = Math.sin(v * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; // 0..1, fixed by v and k: variety without touching the shared randomness

  Object.assign(SCENERY, {
    autoroute(h) {
      const { THREE, S, N, T } = h, M = T.mapDef, I = Object.fromEntries(Object.entries(M.key).map(([k, i]) => [k, near(h, M.pts[i][0], M.pts[i][1])]));
      // zone(i): what the lane is at sample i. 'rue': laid on the ground of the city; 'pont': slip road, deck and fallen span; 'cave': the hole, from the ledge to the mouth of the tram line's box; 'tube': the line under cover; 'tremie': its open trench
      const zone = i => i < I.rampe ? 'rue' : i < I.sol ? 'pont' : i < I.bord ? 'rue' : i < T.t0 ? 'cave' : i < T.t1 ? 'tube' : i < I.tremie ? 'tremie' : 'rue';
      // KM: the materials of the sculpted things and of the buildings, whose tints are in the vertex colours (keys: shapes-autoroute-sculpt.js and -batiments.js). MAT: those of what is laid out here from boxes and ribbons, merged at the end
      // (its plain tints share one drawing, grainAutoroute, hence one draw pass: a material family)
      const DS = { side: THREE.DoubleSide }, LAID = { ...DS, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, CUT = { ...LAID, alphaTest: 0.5 }, V = { vertexColors: true }, GRAIN = new Map(),
        gr = c => { if (!GRAIN.has(c)) { const m = h.mat('grainAutoroute', { c }); m.userData.family = 'grainAutoroute'; GRAIN.set(c, m); } return GRAIN.get(c); };
      const KM = { grain: h.mat('grainAutoroute', { ...V, ...DS }), tole: h.mat('carrosserieAutoroute', V), leaf: h.mat('feuilleAutoroute', { ...V, ...DS }), sign: h.mat('enseignesAutoroute', V), brique: h.mat('briqueAutoroute', V), bureau: h.mat('bureauAutoroute', V), verre: h.mat('verreAutoroute', V), vitrine: h.mat('vitrineAutoroute', V), tin: h.mat('toleAutoroute', { ...V, ...DS }), interieur: h.mat('interieurAutoroute', V) };
      const MAT = {
        asphalt: h.mat('asphalteAutoroute', DS), pave: h.mat('trottoirAutoroute', DS), grass: h.mat('herbeAutoroute'),
        water: h.mat('eauAutoroute', { rep: [112, 250], transparent: true, opacity: 0.5, c: 0x9ab0a0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
          blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor }), // the blend: the colour as usual, and its own alpha (0.5) left in the target, which the engine's reflection pass reads as a soaked surface: the whole flood mirrors the blocks, not only the lane // (the offset: the lane lies 30 cm under it, and would show through at a distance)
        tunnel: h.mat('tunnelAutoroute', { ...DS, c: 0xb4b4ac }), rib: h.mat('tunVouteAutoroute', { ...DS, emis: 1, c: 0x7c7c76 }),
        earth: h.mat('terreAutoroute', DS), moss: h.mat('mousseAutoroute', { ...CUT, c: 0xa09a84 }), crack: h.mat('fissureAutoroute', CUT), mark: h.mat('marquageAutoroute', CUT), leaves: h.mat('feuillesAutoroute', CUT),
        plaque: h.mat('plaqueAutoroute', { emis: 1 }, 'PLACE ORPHEA'), stripe: gr(0x2f7a70), far: h.mat('bureauAutoroute', { c: 0xa88e80 }),
        concrete: h.mat('concretePart', DS), dark: h.mat('concreteDark', DS), yellow: gr(0xc0a850), steel: gr(0x77756e), rubble: gr(0xa09888), tile: h.mat('carrelageAutoroute', { ...DS, c: 0xa0a69c }), stone: gr(0xa89e8c), wood: gr(0x9a7a54), slime: gr(0x38502c), rust: gr(0x9a5230), olive: gr(0x6a7248), canvas: gr(0x8a8458), paveWet: gr(0xe0dcc8), 
        pane: h.mat('paneDark'), lamp: h.mat('lampObj', { emis: 1 }), sign: h.mat('panneauAutoroute', {}, 'CENTRE VILLE'), chevron: h.mat('chevronAutoroute', DS), arrowG: h.mat('flecheAutoroute', CUT, 0), arrowD: h.mat('flecheAutoroute', CUT, 1) };
      MAT.kerb = h.mat('grainAutoroute', { ...DS, c: 0xe8e0c8 }); MAT.tyre = MAT.dark; h.scene.userData.skin = { ...MAT, ...KM }; // (read by pages/gallery.html)
      const BODIES = [0x9a5230, 0xc4c0b4, 0x7a90a4, 0x8a3e36, 0xc4b89c, 0x86946e], kit = new THREE.Group(); h.scene.add(kit);
      // the ground. Within 22 m of the lane where it is laid on the city, the ground is the lane's own altitude (6 cm under the engine's roadway); elsewhere the city's slope (groundY).
      // Dug out: the cave the street fell into, and the open trench of the tram line. Their slopes (a vertex every 10 m) lie under what covers them: buildings, the slabs left of the street, the lids of the trench
      const RUE = S.filter((s, i) => zone(i) === 'rue' && i % 2 === 0), lane = (x, z) => { let b = null, bd = 1600; for (const s of RUE) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; b = s; } } return b && [b.y, Math.sqrt(bd)]; };
      // (the open trench of the tram line: dug within 13 m of its axis, deep enough that the slope back up to the street, one vertex further out, passes under its floor at the walls; its file puts lids back over the slopes)
      const OPEN = S.filter((s, i) => i >= T.t1 - 2 && i < I.tremie - 2), level = (x, z) => { if (x > 62 && x < 146 && z > 205 && z < 235) return -12;
        { let b = null, bd = 169; for (const s of OPEN) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; b = s; } } if (b) return b.y - 0.3 - 1.2 * (2.5 - b.y); }
        const l = lane(x, z), y0 = groundY(x); return l ? l[0] - 0.06 + (y0 - l[0] + 0.06) * ss((l[1] - 22) / 18) : y0; };
      const park = (x, z) => ss((x + 215) / 8) * ss((-115 - x) / 8) * ss((z + 99) / 8) * ss((-11 - z) / 8), wild = (x, z) => Math.max(0, Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.052 + 0.4) + Math.sin(x * 0.11 + z * 0.07) * 0.5 - 0.55) * 2.2;
      // (two coats on the asphalt: grass where the park was, and grass that has broken through here and there, away from the axis of the streets)
      const g = terrain(h, { stepSec: 10, margin: 300, hollow: (x, z, y) => y - level(x, z), mat: h.mat('asphalteAutoroute'), layerSet: [{ tex: ['herbeAutoroute'], weight: park }, { tex: ['herbeAutoroute'], weight: (x, z) => { const l = lane(x, z); return Math.min(0.7, wild(x, z)) * (l ? ss((l[1] - 5) / 6) : 1); } }] });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 2000), MAT.water); water.rotation.x = -Math.PI / 2; water.position.set(725, 0, 0); water.renderOrder = 2; water.receiveShadow = true; h.scene.add(water); // east of x = 275: the shore is where the streets dip under it, around x = 312
      // one street asphalt over the engine's own roadway (14 m down the axis of the lane), the same as the ground beside it: the street is one surface from facade to facade
      { const m = h.mat('asphalteAutoroute', { ...DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, rep: [1.4, 1] }); for (const [a, b] of [[0, I.eauA + 10], [I.eauB - 10, I.rampe], [I.sol, I.bord], [I.tremie, N]]) h.ribbon(a, b - a, -7.05, 0.01, 7.05, 0.01, m, 10); }
      // the far city: the terrain stops 300 m from the road. A ground slab under the horizon (in four pieces: the cave and the trench lie lower), then a ring of towers in the haze, lower across the river
      for (const [x0, x1, z0, z1] of [[-2600, -480, -2600, 2600], [180, 2600, -2600, 2600], [-480, 180, -2600, 0], [-480, 180, 255, 2600]]) h.pose('boxMesh', MAT.dark, kit, [(x0 + x1) / 2, -2.2, (z0 + z1) / 2], x1 - x0, 1, z1 - z0);
      for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, r = 860 + 420 * HH(i, 1), x = Math.cos(a) * r * 1.25, z = Math.sin(a) * r, e = x > 700, w = 50 + 60 * HH(i, 2), ht = e ? 25 + 40 * HH(i, 3) : 70 + 150 * HH(i, 4) * HH(i, 3);
        const d = 50 + 40 * HH(i, 5), b = (k, a, c, f) => h.pose('boxMesh', MAT.far, kit, [x + a * w, ht * k / 2 - 2, z + c * d], w * f, ht * k, d * f); if (i % 3 === 0) b(1, 0, 0, 1); else { b(0.62 + 0.2 * HH(i, 6), 0, 0, 1); b(1, HH(i, 7) < 0.5 ? -0.22 : 0.22, HH(i, 8) < 0.5 ? -0.2 : 0.2, 0.55); b(0.82, HH(i, 7) < 0.5 ? 0.1 : -0.1, 0, 0.6); } } // (two in three have lost part of their top)

      // --- placers ---
      // mesh: a piece of the kit from its points. quad(m, a, b, c, d, tile): a four-sided face from its corners [x, y, z], the texture every `tile` metres
      const mesh = (m, pos, uv, ix) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); kit.add(new THREE.Mesh(q, m)); };
      const quad = (m, a, b, c, d, tile = 8) => { const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / tile, v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / tile; mesh(MAT[m] || m, [...a, ...b, ...c, ...d], [0, 0, u, 0, u, v, 0, v], [0, 1, 2, 0, 2, 3]); };
      // set(shape, x, z, { ry, y, a, skin, rz, rx, s, c }): a catalogue shape at a plan position, on the ground unless y is given, turned by ry (rz, rx: tipped), scaled by s (a number or [x, y, z]), with the shape settings a; c = a tint over its own.
      // An assembly of boxes becomes a group of the kit (returned); a model or a building goes to its cell (flush, below)
      const CELLS = new Map(), GEO = new Map(), LITE = { voitureAutoroute: 2, busAutoroute: 1, camionAutoroute: 2, blindeAutoroute: 1, tramAutoroute: 2, arbreAutoroute: 2, buissonAutoroute: 1, lierreReliefAutoroute: 2, eboulisAutoroute: 5, immeubleAutoroute: 8 }, BIG = /^(immeuble|entrepot)A/, KEEP = /^(ruine|dalle|barriere|arbreTombe|arbreMort|lampadaire|tente|sacs|entrepot)A/; // LITE: which setting asks a shape for its version seen from afar; KEEP: drawn whole at any distance; the rest is not drawn beyond
      const shape = (label, a) => { const k = label + JSON.stringify(a); if (!GEO.has(k)) GEO.set(k, SHAPES[label](...a)); return GEO.get(k); };
      const lay = (label, a, m, c, given) => { const big = BIG.test(label), w = big ? 330 : 220, e = m.elements, k = big + ':' + Math.floor(e[12] / w) + ':' + Math.floor(e[14] / w); if (!CELLS.has(k)) CELLS.set(k, { big, x: (Math.floor(e[12] / w) + 0.5) * w, z: (Math.floor(e[14] / w) + 0.5) * w, lv: [[], []] }); const { lv } = CELLS.get(k), t = c === undefined ? null : new THREE.Color(c);
        lv[0].push([given || shape(label, a), m, t]); if (given) { lv[1].push([given, m, t]); return; } const l = LITE[label]; if (l !== undefined) { const b = Array.from({ length: Math.max(a.length, l + 1) }, (_, i) => a[i]); b[l] = 1; lv[1].push([shape(label, b), m, t]); } else if (KEEP.test(label)) lv[1].push([shape(label, a), m, t]); };
      const set = (label, x, z, { ry = 0, y, a = [], skin = MAT, rz = 0, rx = 0, s = 1, c } = {}) => { const f = shape(label, a); y = y ?? g.hAt(x, z); if (!Array.isArray(f)) { lay(label, a, KIT.at({ x, y, z, ry, rx, rz, s }), c); return f; }
        const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(rx, ry, rz, 'YXZ'); grp.scale.set(...(s.length ? s : [s, s, s])); kit.add(grp); h.pose(label, skin, grp, [0, 0, 0], ...a); return grp; };
      // flush: everything laid is written into one mesh per material and per cell, buildings by cells of 330 m, the rest by cells of 190 m, in two versions, whole near the camera, light beyond (the paint of the wrecks and the papered rooms then take the plain grain: two draws less); nothing small beyond 480 m. The facades and signs, few triangles, are one mesh each for the whole map (WHOLE)
      const WHOLE = /^(brique|bureau|verre|vitrine|tin|sign)$/;
      const flush = () => { const all = { big: 1, x: 0, z: 0, lv: [[]] }; for (const { lv } of CELLS.values()) for (const L of lv) L.forEach((q, i) => { const f = {}, w = {}; for (const k in q[0]) (WHOLE.test(k) ? w : f)[k] = q[0][k]; L[i] = [f, q[1], q[2]]; if (L === lv[0]) all.lv[0].push([w, q[1], q[2]]); }); CELLS.set('all', all);
        const p3 = new THREE.Vector3(), n3 = new THREE.Matrix3(); for (const { big, x, z, lv } of CELLS.values()) { const lod = new THREE.LOD(); lod.position.set(x, 0, z); h.scene.add(lod); if (!big) lod.addLevel(new THREE.Group(), 480);
        lv.forEach((L, v) => { if (!L.length) return; const grp = new THREE.Group(), B = {}; lod.addLevel(grp, v * (big ? 235 : 160)); for (const [zs, m, t] of L) for (const k0 in zs) { const k = v && /tole|interieur/.test(k0) ? 'grain' : k0; (B[k] = B[k] || []).push([zs[k0], m, t]); }
          for (const k in B) { const n = B[k].reduce((q, [q2]) => q + q2.attributes.position.count, 0), P = new Float32Array(n * 3), U = new Float32Array(n * 2), N = new Int8Array(n * 3), C = new Uint8Array(n * 3); let o = 0;
            for (const [q, m, t] of B[k]) { const { position: a, normal: b, uv, color } = q.attributes; n3.getNormalMatrix(m); U.set(uv.array, o * 2); for (let i = 0; i < a.count; i++, o++) { p3.fromBufferAttribute(a, i).applyMatrix4(m); P[o * 3] = p3.x - x; P[o * 3 + 1] = p3.y; P[o * 3 + 2] = p3.z - z; p3.fromBufferAttribute(b, i).applyMatrix3(n3).normalize(); N[o * 3] = p3.x * 127; N[o * 3 + 1] = p3.y * 127; N[o * 3 + 2] = p3.z * 127;
              for (let e = 0; e < 3; e++) C[o * 3 + e] = Math.min(255, color.array[i * 3 + e] * (t ? e ? e > 1 ? t.b : t.g : t.r : 1) * 220); } }
            const G = new THREE.BufferGeometry(); for (const [at, A, e, u] of [['position', P, 3], ['uv', U, 2], ['normal', N, 3, 1], ['color', C, 3, 1]]) G.setAttribute(at, new THREE.BufferAttribute(A, e, !!u));
            const mt = KM[k].clone(); mt.userData = {}; mt.color.setScalar(255 / 220); const me = new THREE.Mesh(G, mt); me.name = k; me.castShadow = !v && k !== 'sign'; me.receiveShadow = true; grp.add(me); } }); } CELLS.clear(); GEO.clear(); }; // (a material of its own per mesh: the engine's merge, whose squares are 500 m wide, leaves it alone; colours are stored over 220 so that they may go a little above white)
      const slab = (m, x, y, z, wx, ht, dz, ry = 0) => { const b = h.pose('boxMesh', MAT[m], kit, [x, y + ht / 2, z], wx, ht, dz); b.rotation.y = ry; return b; }; // a plain box of a shared material, base at y
      // decal(m, x, y, z, w, d, ry): a flat drawing laid on the ground (cracks, moss, markings, dead leaves), w x d metres, shown once
      const decal = (m, x, y, z, w, d, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry), p = (u, v) => [x + u * c + v * s, y, z - u * s + v * c]; mesh(MAT[m], [...p(-w / 2, -d / 2), ...p(w / 2, -d / 2), ...p(w / 2, d / 2), ...p(-w / 2, d / 2)], [0, 0, 1, 0, 1, 1, 0, 1], [0, 2, 1, 0, 3, 2]); };
      // vegetation. tree: ht metres high, a crown r wide; the plane tree when broad, else the slender one or a small many-stemmed one, one in three turned gold. The crowns of the boulevard go to SWAY (they rock in the wind, scenery-autoroute-vie.js).
      // bush: two or three masses of uneven size and green filling w x ht x d. tuft: tall grass (the car drives through it). creeper(x, y, z, ry, w, ht): a wall face (ry: the way it faces) covered from its foot, taller towards the middle, never one sheet. vine: a curtain of it hanging from y
      const SWAY = [], LAMPS = [], REEDS = []; // LAMPS: [sample, x, y, z, kind] of every lamp drawn underground; REEDS: the reed beds (scenery-autoroute-vie.js lights the first and sways the second)
      const GREENS = [0x5e8c40, 0x6e9a44, 0x4e7c3a, 0x86a24a], GOLDS = [0xc89c40, 0xb88434], IVY = [0x48763a, 0x5a8a3e, 0x3e6a38, 0x708e40];
      const tree = (x, z, y, ht, r, v) => { v = Math.abs(v); const k = r > 4 ? 0 : ht < 9.5 ? 2 : HH(v, 1) < 0.45 ? 1 : 0, H0 = [12, 11.5, 6][k], w = r / [4.4, 2.6, 2.5][k], c = v % 3 ? GREENS[v % 4] : GOLDS[v % 2], o = { x, y, z, ry: HH(v, 2) * 6.3, s: [w, ht / H0, w] };
        if (Math.abs(z) < 19 && x > -320 && x < 330) { lay('', 0, KIT.at(o), undefined, KIT.model('tree' + k, { only: /bark/ })); SWAY.push([k, x, y, z, o.ry, w, ht / H0, c]); } else set('arbreAutoroute', x, z, { y, ry: o.ry, s: o.s, a: [k, c] }); };
      const bush = (x, z, y, w, ht, d, v = 0, lite = 0) => { const n = lite ? 1 : w * d > 9 ? 3 : 2; for (let i = 0; i < n; i++) { const f = i ? 0.5 + 0.25 * HH(v, 10 + i) : 0.85; set('buissonAutoroute', x + (i ? (HH(v, 20 + i) - 0.5) * w * 0.8 : 0), z + (i ? (HH(v, 30 + i) - 0.5) * d * 0.8 : 0), { y: y - 0.1, ry: HH(v, 40 + i) * 6, s: [w * f / 2.1, ht * f / 1.2, d * f / 2.1], a: lite ? [GREENS[Math.abs(v + i) % 4], 1] : [GREENS[Math.abs(v + i) % 4]] }); } };
      const tuft = (x, z, y, v = 0, s = 1) => { const q = s * (0.7 + 0.6 * HH(v, 2)); set('touffeAutoroute', x, z, { y, ry: HH(v, 1) * 6, s: [q * 1.1, q, q * 1.1], a: [HH(v, 5) < 0.6 ? 0 : 1, [0x8a9a48, 0xb0a458, 0x6e8c40, 0xc4b068][Math.floor(HH(v, 6) * 4)]] }); };
      const creeper = (x, y, z, ry, w, ht, v = 0) => { const c = Math.cos(ry), s = Math.sin(ry); for (let u = -w / 2 + 1.4, i = 0; u < w / 2 - 0.6; i++) { const step = 2.2 + 1.6 * HH(v, 300 + i), m = 1 - Math.abs(u / (w / 2)) * 0.55, top = Math.max(3.5, ht * m * (0.45 + 0.55 * HH(v, 330 + i))); if (HH(v, 360 + i) > 0.12) for (let yy = 0, q = 0; yy < top; q++) { const k = top - yy < 5 || HH(v + q, 370 + i) < 0.3 ? 1 : 0, sc = 0.85 + 0.45 * HH(v + q, 380 + i), o = (HH(v + q, 390 + i) - 0.5) * 1.6; set('lierreReliefAutoroute', x + (u + o) * c, z - (u + o) * s, { y: y + yy - 0.2, ry, s: [sc * 1.05, sc, 1], a: yy > 5 ? [k, IVY[Math.abs(v + q + i) % 4], 1] : [k, IVY[Math.abs(v + q + i) % 4]] }); yy += (k ? 5 : 4.2) * sc; } u += step; } };
      const vine = (x, y, z, ry, l = 3, v = 0, w = 1) => set('lianeAutoroute', x, z, { y, ry, s: [w * (0.8 + 0.4 * HH(v, 1)), l / 3.4, 1], a: [IVY[Math.abs(v) % 4]] });
      // real(label, w, ht, d, x, y, z, ry): the real scenery of a named footprint (w on its local X, d on its local Z, base at y). False when the name is unknown
      const real = (label, w, ht, d, x, y, z, ry = 0) => { const v = Math.round(x * 7 + z * 13), long = w >= d, L = Math.max(w, d), l = Math.min(w, d), ryL = ry + (long ? Math.PI / 2 : 0), is = r => r.test(label);
        const off = (t, u = 0) => { const dx = long ? t : u, dz = long ? u : t, c = Math.cos(ry), s = Math.sin(ry); return [x + dx * c + dz * s, z - dx * s + dz * c]; }; // a point t along the footprint's long side, u across it
        const along = (shape, t, o = {}, u = 0) => set(shape, ...off(t, u), { y, ry: ryL, ...o }), veh = (k, i) => ({ a: [k, BODIES[Math.abs(v + i) % BODIES.length]] });
        const cars = stack => { const m = Math.max(2, Math.floor(L / 4.8)); for (let i = 0; i < m; i++) { const t = -L / 2 + (i + 0.5) * L / m, k = Math.floor(HH(v, i) * 4); along('voitureAutoroute', t, { ...veh(k, i), ry: ryL + (HH(v, i + 9) - 0.5) * 1.6 }, (HH(v, i + 5) - 0.5) * Math.max(0, l - 4));
          if (stack && i % 3 === 1) along('voitureAutoroute', t + 1.5, { ...veh(0, i + 3), y: y + 1.5, ry: ryL + 1.1, rz: 0.35 }); } };
        const barriers = (u = 0, k = 0.2) => { for (let t = -L / 2 + 1.9; t < L / 2; t += 3.9) along('barriereAutoroute', t, { ry: ryL + (HH(v, t) - 0.5) * k }, u); };
        if (is(/IMMEUBLE EFFONDRE/)) { set('ruineAutoroute', x, z, { y, ry, a: [w, Math.max(14, ht * 1.7), d, v & 1 ? 'brick' : 'office', v & 1 ? 0xb06a50 : 0xb8ae98, v] }); set('eboulisAutoroute', x, z, { y, ry, a: [w, 2.4, d, v + 1, 1] }); // (the second heap: the blocks standing along the whole edge of the footprint, so that the car never stops against nothing)
          creeper(...(([a, b]) => [a, y, b])(off(...(long ? [-L * 0.3, d / 2 - 1] : [d / 2 - 1, 0]))), ry + Math.PI, Math.min(9, w * 0.3), 9, v); for (let i = 0; i < 4; i++) bush(...off((HH(v, i) - 0.5) * L * 0.8, (HH(v, i + 5) - 0.5) * l * 0.5), y + 1.6, 2.4, 1.6, 2.4, v + i); }
        else if (is(/EBOULEMENT|EBOULIS|GRAVATS|QUAI EFFONDRE/)) { set('eboulisAutoroute', x, z, { y: y - 0.1, ry, a: [w, Math.max(1.2, ht || 1.4), d, v, l > 4.5 ? 1 : 0], c: is(/EBOULIS/) ? 0xaca496 : undefined }); if (l > 2.5) for (let i = 0; i < L / 3; i++) tuft(...off((HH(v, i) - 0.5) * L, (HH(v, i + 5) - 0.5) * l), y + 0.5, v + i, 1.4); if (l > 4.5) for (let i = 0; i < 3; i++) bush(...off((HH(v, i + 60) - 0.5) * L * 0.7, 0), y + 0.7, 2.2, 1.4, 2, v + i); }
        else if (is(/RUE AFFAISSEE/)) { set('eboulisAutoroute', x, z, { y: y - 0.6, ry, a: [w, 1.6, d, v] }); for (const t of [-0.3, 0.1, 0.34]) along('dalleAutoroute', t * L, { a: [L * 0.22, l * 0.9, (HH(v, t) - 0.5) * 0.7] }); }
        else if (is(/TRAM EN TRAVERS/)) { along('tramAutoroute', -L * 0.22, { a: [0], ry: ryL + 0.3 }); along('tramAutoroute', L * 0.22, { a: [2], ry: ryL - 0.22 }, l * 0.1); barriers(-l * 0.38); }
        else if (is(/MAT TRAM/)) { slab('steel', x, y, z, 0.28, 7.4, 0.28); slab('concrete', x, y, z, 0.7, 0.4, 0.7); }
        else if (is(/TRAM [ABC]/)) set('tramAutoroute', x, z, { y: y + 0.02, ry, a: ['ABC'.indexOf(label.slice(-1))] });
        else if (is(/BALISE/)) { along('barriereAutoroute', 0, { s: [1.85, 1, 1] }); const [ax, az] = off(-L / 2 + 0.15), [bx, bz] = off(L / 2 - 0.15); quad('chevron', [ax, y + 0.98, az], [bx, y + 0.98, bz], [bx, y + 1.9, bz], [ax, y + 1.9, az], 0.92); for (const t of [-L / 2 + 0.5, L / 2 - 0.5]) slab('steel', ...[off(t)[0], y + 0.85, off(t)[1]], 0.08, 0.2, 0.08); }
        else if (is(/FLECHE CHANTIER/)) set('flecheChantierAutoroute', x, z, { y, ry }).scale.setScalar(1.4);                       // (a big one: it must be read from the top of the fallen span)
        else if (is(/BARRAGE MILITAIRE/)) { barriers(-l * 0.3); along('camionAutoroute', -L * 0.12, { a: [2], ry: ryL + 0.15 }, l * 0.15); along('sacsAutoroute', L * 0.28, { a: [Math.min(10, L * 0.3)] }, l * 0.1); }
        else if (is(/CONVOI MILITAIRE/)) { along('camionAutoroute', -L * 0.32, { a: [2] }); along('blindeAutoroute', -L * 0.05, { ry: ryL + 0.3 }); along('camionAutoroute', L * 0.24, { a: [2], ry: ryL - 0.1 }); barriers(-l * 0.4); }
        else if (is(/CAMION MILITAIRE/)) along('camionAutoroute', 0, { a: [2] });
        else if (is(/GUERITE/)) set('gueriteAutoroute', x, z, { y, ry });
        else if (is(/MIRADOR/)) set('miradorAutoroute', x, z, { y, ry });
        else if (is(/TENTE/)) along('tenteAutoroute', 0);
        else if (is(/SACS/)) along('sacsAutoroute', 0, { a: [L] });
        else if (is(/BARRIERES ECRASEES/)) { for (let i = 0; i < 5; i++) along('barriereAutoroute', (HH(v, i) - 0.5) * (L - 3), { y: y + (i > 2 ? 0.55 : 0), ry: ryL + (HH(v, i + 5) - 0.5) * 2.2, rz: i > 2 ? 0.5 : (HH(v, i + 9) - 0.5) * 0.5 }, (HH(v, i + 3) - 0.5) * Math.max(0, l - 2)); set('eboulisAutoroute', x, z, { y: y - 0.1, ry, a: [w * 0.7, 0.8, d * 0.7, v] }); }
        else if (is(/BARRIERES/)) barriers(0, 0.14);
        else if (is(/BUS RENVERSE/)) { along('busAutoroute', 0, { a: [BODIES[v & 1 ? 0 : 3]], y: y + 1.28, rz: Math.PI / 2 }, 1.5); if (L > 16) cars(0); }
        else if (is(/BUS/)) { along('busAutoroute', 0, { a: [0xa84430] }); tree(...off(-1.2), y + 0.4, 7.5, 2.6, 4); vine(...(([a, b]) => [a, y + 3.1, b])(off(3.2, 1.3)), ryL + Math.PI / 2, 2, 3); } // (a tree has grown through its floor and out of its roof)
        else if (is(/BARRICADE/)) { cars(0); barriers(-l * 0.35); }
        else if (is(/EPAVES|CARAMBOLAGE|TAXIS/)) cars(is(/EMPILEES/));
        else if (is(/VOITURE/)) { along('voitureAutoroute', 0, veh(Math.floor(HH(v, 1) * 3), v)); if (HH(v, 2) < 0.4 && y > 0.2) { bush(...off(-0.6), y + 0.55, 1.9, 1.3, 1.7, v); for (let i = 0; i < 4; i++) tuft(...off((HH(v, i + 3) - 0.5) * 5, i & 1 ? 1.1 : -1.1), y, v + i); } } // (two wrecks in five are overgrown, on dry ground)
        else if (is(/CAMION CITERNE/)) along('camionAutoroute', 0, { ...veh(1, 1), ry: ryL + 0.12 });
        else if (is(/CAMION RENVERSE/)) along('camionAutoroute', 0, { ...veh(0, 2), y: y + 1.25, rz: Math.PI / 2 });
        else if (is(/CAMION/)) along('camionAutoroute', 0, veh(0, 2));
        else if (is(/ARBRE TOMBE/)) set('arbreTombeAutoroute', x, z, { y, ry: ry + (long ? 0 : Math.PI / 2), a: [L * 0.9] });
        else if (is(/ARBRE/)) { tree(x, z, y, ht + 3, ht > 12 ? 5.5 : 2.8, v); decal('leaves', x, y + 0.1, z, 6, 6, HH(v, 5) * 6); }
        else if (is(/BUISSON/)) bush(x, z, y, w * 1.25, 1.5 + HH(v, 3), d * 1.25, v);
        else if (is(/LAMPADAIRE TOMBE/)) set('lampadaireAutoroute', ...off(-L / 2), { y: y + 0.25, ry: ryL - Math.PI / 2, rz: -1.52, s: [1, 0.7, 1] });
        else if (is(/LAMPADAIRE/)) { set('lampadaireAutoroute', x, z, { y, ry, a: [HH(v, 3) < 0.3 ? 0.2 : 0] }); slab('concrete', x, y, z, w, 0.5, d, ry); }
        else if (is(/BARGE/)) along('bargeAutoroute', 0, { y: -1.2, ry: ryL + 0.25 });
        else if (is(/ECHAFAUDAGE/)) { set('echafaudageAutoroute', x, z, { y, ry, a: [w, ht + 2, d, v] }); set('eboulisAutoroute', x, z, { y, ry, a: [w, 1.7, d, v, 1] }); }
        else if (is(/TRAVEE EFFONDREE|DALLE CASSEE/)) { set('dalleAutoroute', x, z, { y, ry, a: [w, d, 0.3] }); if (w > 12) set('eboulisAutoroute', x, z, { y, ry, a: [w, 2, d, v, 1] }); }
        else if (is(/ROSELIERE/)) { const n = Math.max(7, Math.min(46, Math.round(w * d / 2.6))), me = new THREE.Mesh(KIT.mix(Array.from({ length: n }, (_, i) => [shape('roseauAutoroute', [[0x8aa850, 0x9cb058, 0x74964a][i % 3]]), KIT.at({ x: (HH(v, i + 20) - 0.5) * l * 0.9, z: (HH(v, i + 40) - 0.5) * L * 0.92, ry: i * 2.4, s: 0.8 + 0.5 * HH(v, i + 60) })])).leaf, KM.leaf); me.position.set(x, -0.45, z); me.rotation.y = ryL; h.scene.add(me); REEDS.push(me);
          for (let i = 0; i < 2; i++) set('nenupharAutoroute', ...off((HH(v, i + 80) - 0.5) * L, (i ? 1 : -1) * (l / 2 + 0.5)), { y: 0.02, ry: i + v, s: 0.8 + 0.4 * HH(v, i + 82) }); }
        else if (is(/MUR TREMIE/)) slab('concrete', x, -4.6, z, w, 8, d, ry);                                                       // the walls of the tram trench, from under its floor to a parapet 0.9 m above the street
        else return false; return true; };
      // every solid box of the map with a name gets its scenery, on the lane's ground at that place (the lane's own altitude where one passes within 30 m at that level, the ground elsewhere)
      const NONE = /^(ILOT|PARC|TALUS|QUAI TRAM|TRAVEE TOMBEE)$/; // built by the city (ville), the hole (trou), the tram line (metro) and the bridge (pont), from the same boxes
      for (const [x, z, hx, hz, ry, oy, label, ht] of M.obst) { if (!label || NONE.test(label)) continue; let y = null, bd = 900; for (const s of S) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd && Math.abs(s.y - oy) < 4) { bd = d; y = s.y; } }
        if (!real(label, 2 * hx, ht, 2 * hz, x, y ?? g.hAt(x, z), z, ry)) console.warn('autoroute: nothing built for', label); }
      const O = M.obst.map(([x, z, hx, hz, ry, y, label, ht]) => ({ x, z, hx, hz, ry, y, label, ht }));
      for (const z of ZONES) AUTOROUTE[z]({ h, g, I, zone, O, MAT, KM, BODIES, LAMPS, kit, set, slab, quad, mesh, decal, real, tree, bush, tuft, creeper, vine, HH, cityY, groundY, G, colL, colR, row });
      const tick = AUTOROUTE.vie({ h, g, I, zone, O, MAT, BODIES, kit, set, slab, quad, mesh, HH, cityY, groundY, water, KM, SWAY, LAMPS, REEDS, tuft, bush, tree, vine }); // life and atmosphere, before the merge: what it animates stays out of the kit
      flush();
      weld(h, kit); // one mesh per material
      kit.traverse(o => { if (o.isMesh && !o.material.transparent && !o.material.alphaTest && o.material.isMeshLambertMaterial) o.castShadow = true; }); // low sun: the blocks shade the streets (and cut the sun's streak on the flood)
      return tick;
    },
  });
})();
