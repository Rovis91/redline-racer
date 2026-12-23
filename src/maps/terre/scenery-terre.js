// Placement of the scenery for "terre": adds its function to SCENERY. This file: materials, placing tools, ground, banks along the road, ford, cliffs. The rest in scenery-terre-nature.js (plants, fields, stones),
// scenery-terre-village.js (hamlet, perched village, mill, pasture, farms) and scenery-terre-rallye.js (service park, spectators, cars, helicopter). See docs/methods/SCENERY.md.
(function () {
  const { near, pt, edgePt, marker, terrain } = PLACERS;
  window.TERRE = window.TERRE || {}; // one function per file, called with the shared context below
  // zone of a shape → [material, colour]: the vertex colours carry the tint, so all the zones of a material share one draw pass per cell. A placement changes a colour with o.c = { zone: 0x… }
  const SKIN = { tronc: ['nature', 0x6a4c36], pin: ['nature', 0x5e7c34], cypres: ['nature', 0x36562e], olivier: ['nature', 0x93a276], ecorce: ['nature', 0xc4b494], platane: ['nature', 0x7c9a44], buisson: ['nature', 0x6c7a3c], vigne: ['nature', 0x76983a], tige: ['nature', 0x6c7a58], lavande: ['nature', 0x8a66d0], rang: ['nature', 0x8a66d0], herbe: ['nature', 0xc8ac62],
    gres: ['nature', 0xc07a4c], mousse: ['nature', 0x6a8a3c], laine: ['nature', 0xe4dcc8], paille: ['nature', 0xe8c464], ocre: ['ocre', 0xffffff], dessus: ['sol', 0xffffff], seche: ['seche', 0xf0e4cc], claire: ['matiere', 0xe2d2ac], calade: ['calade', 0xffffff], crepi: ['crepi', 0xe8c894], genoise: ['matiere', 0xd8a274], tuile: ['tuile', 0xffffff], loin: ['matiere', 0x9a94a8],
    pantalon: ['matiere', 0x3a4658], chemise: ['matiere', 0xe8482a], peau: ['matiere', 0xd29c74], noir: ['matiere', 0x24222a], chapeau: ['matiere', 0xf0dca0], coque: ['matiere', 0xf4f0e0], boue: ['matiere', 0xb4824e], verre: ['matiere', 0x3a5468], jante: ['matiere', 0xb8b8b4], phare: ['matiere', 0xfff6d0], feuArriere: ['matiere', 0xc02418], blanc: ['matiere', 0xf4f0e4], bande: ['matiere', 0xf4c020], rouge: ['matiere', 0xd8301c],
    caisse: ['matiere', 0x9a6a3a], bois: ['matiere', 0x7a5434], wood: ['matiere', 0x6e5038], volet: ['matiere', 0x7c98b4], vitre: ['matiere', 0x2e3c48], store: ['matiere', 0xc8321c], etal: ['matiere', 0xc09a5c], gonfle: ['matiere', 0xe8482a], eau: ['matiere', 0x7ca4a4], jet: ['matiere', 0xdcecf0] };

  Object.assign(SCENERY, {
    // ---------- Spéciale des Ocres: an end-of-day rally special in the ochre hills of Provence. Fluted cliffs, pinnacles and an arch outside the bends, umbrella pines, vines and lavender; start service park, spectators on the banks behind their tape,
    // the ford, the hamlet and its patch of tarmac, a village perched on its red cliffs in the middle of the loop ----------
    terre(h) {
      const { THREE, S, N, W } = h, [[g0, g1], [b0, b1]] = h.M.surf.zones, between = (i, a, n) => (i - a + 2 * N) % N <= n, m = i => S[(Math.round(i) + 2 * N) % N], D2 = { side: THREE.DoubleSide };
      let sd0 = 20260; const al = () => (sd0 = sd0 * 16807 % 2147483647) / 2147483647, hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }; // al: the randomness of the scenery (its own: it does not shift h.rnd)
      const iG0 = pt(h, g0), nG = (pt(h, g1) - iG0 + N) % N, iG = (iG0 + (nG >> 1)) % N, iB = pt(h, b0), nB = (pt(h, b1) - iB + N) % N; // the ford; the hamlet
      const V2 = { vertexColors: true }, MAT = { nature: h.mat('natureTerre', V2), matiere: h.mat('matiereTerre', V2), ocre: h.mat('ocresTerre', V2), sol: h.mat('terreOchre', V2), seche: h.mat('secheTerre', V2), crepi: h.mat('crepiTerre', V2), tuile: h.mat('tilesCanal', V2), panneau: h.mat('panneauxTerre', { ...V2, ...D2 }), calade: h.mat('calade', V2) };
      const ZMAT = Object.fromEntries(Object.entries(SKIN).map(([z, [k]]) => [z, MAT[k]])); h.scene.userData.skin = ZMAT; // read by pages/gallery.html

      // ---- placing: everything fixed is copied into one mesh per material and per cell of 420 m (one draw pass each, culled off-screen); small things (o.near) go into cells of 150 m, hidden beyond 210 m of the camera; the horizon (o.horizon) is one cell
      const cells = new Map(), GEO = new Map(), white = new THREE.Color(1, 1, 1), COL = new Map(), col = c => COL.get(c) || COL.set(c, new THREE.Color(c)).get(c);
      const zonesOf = (name, a) => { const k = name + JSON.stringify(a); if (!GEO.has(k)) { const f = SHAPES[name](...a); GEO.set(k, Object.entries(Array.isArray(f) ? h.zones(name, ZMAT, ...a) : f).map(([z, g]) => [z, g.index ? g.toNonIndexed() : g])); } return GEO.get(k); };
      const lay = (key, g, p, c, near, cast, horizon) => { const w = horizon ? 1e6 : near ? 150 : 420, k = [key, Math.floor(p[0] / w + 0.5), Math.floor(p[2] / w + 0.5), +near, +cast].join(); if (!cells.has(k)) cells.set(k, { key, near, cast, l: [], n: 0 }); const b = cells.get(k); b.l.push([g, p, c]); b.n += g.attributes.position.count; };
      // put(shape, x, y, z, ry, { s: size or [x, y, z], a: settings of the shape, c: { zone: colour }, near: 1 small thing, flat: 1 no cast shadow, horizon: 1 }). A sculpted model is written '@name' (SHAPES.modeleTerre)
      const put = (name, x, y, z, ry = 0, { s = 1, a = [], c, near = 0, flat = 0, horizon = 0 } = {}) => { const [sx, sy, sz] = s.length ? s : [s, s, s], p = [x, y, z, ry, sx, sy, sz];
        for (const [zn, g] of name[0] === '@' ? zonesOf('modeleTerre', [name.slice(1)]) : zonesOf(name, a)) { const q = SKIN[zn]; if (!q) throw new Error('terre: zone ' + zn + ' of ' + name + ' has no skin'); lay(q[0], g, p, col(c && c[zn] !== undefined ? c[zn] : q[1]), near, !flat, horizon); } };
      // board(row of PANNEAUX_TERRE, x, y, z, ry, w, ht): a written board, both faces, centre at y, facing +X
      const board = (() => { const via = new Map(); return (k, x, y, z, ry, w = 3.8, ht = 0.8, near = 1) => { if (!via.has(k)) { const u = (k & 1) / 2, v = 1 - ((k >> 1) + 1) / 12, g = new THREE.BufferGeometry(), P = [], U = [], q = (s, a, b) => { P.push(s * 0.5, b - 0.5, (a - 0.5) * -s); U.push(u + a / 2, v + b / 12 * 0.95 + 0.004); };
          for (const s of [1, -1]) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) q(s, a, b); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); via.set(k, g); }
        lay('panneau', via.get(k), [x, y, z, ry, 0.08, ht, w], white, near, false); }; })();
      // solid('@name', { zone: colour }): a sculpted model in one coloured geometry, for what moves (worn by MAT.matiere)
      const solid = (name, c = {}) => { const l = zonesOf('modeleTerre', [name.slice(1)]), n = l.reduce((q, [, G]) => q + G.attributes.position.count, 0), G = new THREE.BufferGeometry(); for (const [k, e] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const A = new Float32Array(n * e); let o = 0; for (const [z, q] of l) { const B = q.attributes[k].array, t = col(c[z] !== undefined ? c[z] : SKIN[z][1]); if (k === 'color') for (let i = 0; i < B.length; i++) A[o + i] = B[i] * (i % 3 ? i % 3 > 1 ? t.b : t.g : t.r); else A.set(B, o); o += B.length; } G.setAttribute(k, new THREE.BufferAttribute(A, e)); } return G; };
      const NEAR = [], flush = () => { const nor = new THREE.Vector3(); for (const { key, near, cast, l, n } of cells.values()) { const P = new Float32Array(n * 3), Q = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
          for (const [g, [x, y, z, ry, sx, sy, sz], c] of l) { const a = g.attributes, p = a.position.array, q = a.normal.array, u = a.uv.array, k = a.color && a.color.array, cs = Math.cos(ry), sn = Math.sin(ry), nv = a.position.count;
            for (let i = 0; i < nv; i++) { const i3 = i * 3, j = (o + i) * 3, px = p[i3] * sx, pz = p[i3 + 2] * sz; P[j] = x + px * cs + pz * sn; P[j + 1] = y + p[i3 + 1] * sy; P[j + 2] = z - px * sn + pz * cs; nor.set(q[i3] / sx, q[i3 + 1] / sy, q[i3 + 2] / sz).normalize(); Q[j] = nor.x * cs + nor.z * sn; Q[j + 1] = nor.y; Q[j + 2] = -nor.x * sn + nor.z * cs;
              for (let e = 0; e < 3; e++) C[j + e] = (k ? k[i3 + e] : 1) * (e ? e > 1 ? c.b : c.g : c.r); U[(o + i) * 2] = u[i * 2]; U[(o + i) * 2 + 1] = u[i * 2 + 1]; } o += nv; }
          const G = new THREE.BufferGeometry(); for (const [t, A, e] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['uv', U, 2]]) G.setAttribute(t, new THREE.BufferAttribute(A, e)); G.computeBoundingSphere();
          const mt = MAT[key].clone(); mt.userData = {}; const me = new THREE.Mesh(G, mt); me.name = 'terre ' + key + (near ? ' near' : ''); me.castShadow = cast; me.receiveShadow = true; h.scene.add(me); if (near) NEAR.push(me); } }; // a material of its own per cell: the merge of game.js would join the cells of one material again

      // ---- the lay of the land. flatPart(i): the ground stays level with the road (ford, hamlet with its mill and pasture, service park); elsewhere the verges rise into banks
      const flatPart = i => between(i, iG - 14, 28) || between(i, iB - 70, nB + 118) || between(i, -50, 130), park = i => between(i, -50, 130);
      const sub = S.filter((_, i) => i % 4 === 0), nearby = (x, z) => { let b = 0, bd = 1e18; for (let k = 0; k < sub.length; k++) { const d = (sub[k].x - x) ** 2 + (sub[k].z - z) ** 2; if (d < bd) { bd = d; b = k; } } return [Math.sqrt(bd), b * 4]; };
      const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      // the perched village: on a flat-topped mound, at the point inside the loop farthest from the road
      let vx = 0, vz = 0, vd = 0, bx = [1e9, 1e9, -1e9, -1e9]; for (const s of S) bx = [Math.min(bx[0], s.x), Math.min(bx[1], s.z), Math.max(bx[2], s.x), Math.max(bx[3], s.z)];
      const inside = (x, z) => { let c = false; for (let i = 0, j = sub.length - 1; i < sub.length; j = i++) { const a = sub[i], b = sub[j]; if (a.z > z !== b.z > z && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; };
      for (let x = bx[0]; x <= bx[2]; x += 10) for (let z = bx[1]; z <= bx[3]; z += 10) { const d = inside(x, z) ? nearby(x, z)[0] : 0; if (d > vd) { vd = d; vx = x; vz = z; } }
      const relief = (x, z) => { const [d, i] = nearby(x, z), n1 = Math.max(0, Math.sin(x * 0.031 + 1) * Math.cos(z * 0.027) + 0.5 * Math.sin(x * 0.07 + z * 0.05)), n2 = 0.5 + 0.5 * Math.sin(x * 0.011 + 2) * Math.cos(z * 0.009 + 1), rv = Math.hypot(x - vx, z - vz);
        return (flatPart(i) ? 0 : 3.5 * n1 * ss(24, 46, d)) + 18 * n2 * ss(48, 200, d) + 26 * ss(190, 400, d) * (inside(x, z) ? 0 : 0.6 + 0.4 * Math.sin(x * 0.013 + z * 0.017)) * n2 + 30 * (1 - ss(44, 74, rv)) - 0.5 * (1 - ss(18, 26, d)) - (d > 12 && d < 60 ? 1.5 * (1 - ss(6, 13, Math.abs((x - S[iG].x) * S[iG].tx + (z - S[iG].z) * S[iG].tz))) : 0); }; // the last term: the bed of the stream
      const n3 = (x, z) => Math.sin(x * 0.043 + 2 * Math.sin(z * 0.021)) + Math.sin(z * 0.051 + 1.7 * Math.sin(x * 0.027)); // slow field: where the grass and the bare ochre lie
      const g = terrain(h, { stepSec: 8, margin: 420, isFar: 45, waterfall: -0.1, mat: h.mat('terreOchre'), hollow: (x, z) => -relief(x, z), layerSet: [
        { tex: ['herbeSeche'], weight: (x, z) => ss(0.5, 1.5, n3(x, z)), noise: 0.06 }, { tex: ['sableOcre'], weight: (x, z) => ss(0.6, 1.4, -n3(x, z)) * 0.9, noise: 0.06 }, { tex: ['sableOcre'], slope: [0.05, 0.16], side: 1, noise: 0.05 }] });

      // ---- the cliffs, [x, z, heading of the face (0 = +X, turning towards -Z), length, height, depth, seed, size of the ribs]: outside the bends and at the end of the straights, where the race camera looks. Pushed away from the road if a corner comes too close
      const side = (i, sd, off, al2 = 0) => { const s = m(i), [x, z] = edgePt(s, sd, s.w + off); return [x + s.tx * al2, z + s.tz * al2, h.across(s) + (sd > 0 ? Math.PI : 0), s]; }; // a point `off` metres beyond the wall, and the heading of a front that looks at the road
      const CL = [], ROCKS = [], cliff = (x, z, ry, L, H, D, seed, k = 1, gap = 5) => { const c = Math.cos(ry), sn = Math.sin(ry); for (let t = 0; t < 30; t++) { let lack = 0; for (let q = -L / 2; q <= L / 2; q += 5) for (const f of [D * 0.3 + H * 0.46, 0, -D]) { const X = x + f * c + q * sn, Z = z - f * sn + q * c, s = S[near(h, X, Z)]; lack = Math.max(lack, s.w + gap - Math.hypot(X - s.x, Z - s.z)); } if (lack <= 0) break; x -= c * (lack + 0.5); z += sn * (lack + 0.5); }
        let y = 1e9; for (const q of [-0.35, 0, 0.35]) y = Math.min(y, g.hAt(x + q * L * sn, z + q * L * c)); CL.push([x, z, ry, L, H, D, y - 0.6, zonesOf('falaiseTerre', [L, H, D, seed, k])[1][1]]); put('falaiseTerre', x, y - 0.6, z, ry, { a: [L, H, D, seed, k] }); };
      const wall = (i, sd, off, L, H, D, seed, turn = 0, k = 1, gap = 5) => { const [x, z, ry] = side(i, sd, off + D * 0.3 + H * 0.4); cliff(x, z, ry + turn, L, H, D, seed, k, gap); };
      const lone = (x, z, ht, seed) => { ROCKS.push([x, z, ht * 0.34]); put('chemineeTerre', x, g.hAt(x, z) - 0.4, z, seed, { a: [ht, seed] }); };
      { const V = (x, z, tx, tz) => Math.atan2(-(tz - z), tx - x); // heading from (x, z) towards (tx, tz)
        // the end of the start straight: the big arch in front of its cliff, pinnacles around
        cliff(478, -92, V(478, -92, 330, 0), 120, 36, 30, 3, 1.25); cliff(538, -72, V(530, -62, 540, 20), 70, 26, 24, 4); put('archeTerre', 436, g.hAt(436, 0) - 0.8, 0, V(436, 0, 300, 0), { a: [27, 25, 2] }); ROCKS.push([436, 0, 20]);
        [[462, 14, 17, 1], [470, 28, 11, 2], [418, -34, 13, 3], [452, 26, 8, 4], [430, -44, 9, 5]].forEach(q => lone(...q));
        wall(168, -1, 12, 64, 17, 18, 6); wall(236, 1, 16, 80, 24, 22, 7); wall(262, 1, 15, 46, 16, 16, 8); wall(312, -1, 15, 84, 27, 24, 9); wall(338, -1, 13, 56, 20, 20, 10);
        // the red cutting: the road runs between two walls of ochre
        wall(374, -1, 5, 66, 15, 16, 11, 0, 0.8, 3); wall(396, 1, 9, 48, 13, 15, 12, 0, 0.8, 3);
        wall(446, -1, 15, 78, 30, 26, 13); wall(466, -1, 15, 66, 25, 24, 14); for (const [i, o, ht, q] of [[438, 13, 10, 11], [455, 12, 13, 12], [474, 13, 9, 13]]) { const [x, z] = side(i, -1, o); lone(x, z, ht, q); }
        wall(582, 1, 16, 76, 28, 24, 15); wall(566, 1, 15, 54, 20, 20, 16); wall(612, -1, 6, 60, 16, 16, 17, 0, 0.8, 3); wall(644, -1, 16, 80, 27, 24, 18); wall(690, 1, 15, 66, 22, 20, 19); wall(738, -1, 16, 86, 30, 26, 20); wall(756, -1, 17, 50, 20, 20, 21);
        wall(890, -1, 15, 74, 28, 24, 22); wall(912, -1, 14, 50, 19, 18, 23); wall(944, 1, 15, 70, 23, 20, 24); wall(984, -1, 16, 78, 26, 24, 25); wall(1142, 1, 15, 64, 19, 18, 26); wall(1198, -1, 16, 82, 29, 25, 27); wall(1218, -1, 16, 50, 20, 20, 28);
        // the village stands on a crown of red cliffs
        for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + 0.3; cliff(vx + Math.cos(a) * 64, vz - Math.sin(a) * 64, a, 66, 15 + (k % 3) * 2, 16, 40 + k, 1.2); }
        // mid distance, then the crown on the horizon: other seeds, wide ribs
        for (let k = 0, n = 0; k < 500 && n < 15; k++) { const x = g.box[0] + al() * (g.box[2] - g.box[0]), z = g.box[1] + al() * (g.box[3] - g.box[1]), [d, i] = nearby(x, z); if (d < 110 || d > 330 || CL.some(c => Math.hypot(c[0] - x, c[1] - z) < 110) || Math.hypot(x - vx, z - vz) < 150) continue; n++; cliff(x, z, V(x, z, S[i].x, S[i].z) + (al() - 0.5) * 0.6, 90 + al() * 80, 30 + al() * 22, 40, 60 + k, 1.9); }
        const cx = (g.box[0] + g.box[2]) / 2, cz = (g.box[1] + g.box[3]) / 2; for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283 + al() * 0.25, r = 980 + al() * 260, s = 3.4 + al() * 1.8; put('falaiseTerre', cx + Math.cos(a) * r, 4, cz + Math.sin(a) * r, Math.PI - a + (al() - 0.5) * 0.7, { s: [s, s * (0.55 + al() * 0.35), s], a: [95, 34, 26, 80 + k % 6, 2.4], flat: 1, horizon: 1 }); }
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.4, r = 1500 + (k % 3) * 120; put('massifTerre', cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r, Math.PI - a, { a: [1150, 150 + (k * 47 % 90), k % 4], flat: 1, horizon: 1 }); } }
      const inCliff = (x, z, r) => CL.some(([a, b, ry, L, H, D]) => { const dx = x - a, dz = z - b, c = Math.cos(ry), s = Math.sin(ry), f = dx * c - dz * s, q = dx * s + dz * c; return Math.abs(q) < L / 2 + r && f > -D * 1.1 - r && f < D * 0.3 + H * 0.4 + r; }) || ROCKS.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r);

      // ---- the crowd's places, needed by the banks: [sample, side, number of 16 m stretches]: outside each bend, at the crest landings, along the straights
      const crest = h.M.jumps.map(([p]) => pt(h, p)), GR = [], taken = i => GR.some(t => between(i, t[0] - 30, 60)), free = i => !between(i, iG - 22, 44) && !between(i, iB - 14, nB + 64) && !park(i);
      const cut = i => between(i, 352, 62) || between(i, 592, 36); // the cuttings: no room between the road and the rock
      for (const i of crest) for (const sd of [-1, 1]) GR.push([i + 22, sd, 2]);
      for (let i = 0; i < N; i++) { const s = S[i], k = Math.abs(s.k); if (k >= 0.012 && k >= Math.abs(m(i + 1).k) && k >= Math.abs(m(i - 1).k) && free(i) && !taken(i) && !cut(i)) GR.push([i, s.k > 0 ? -1 : 1, k > 0.022 ? 3 : 2]); }
      for (let i = 0, sd = 1; i < N; i += 26) if (free(i) && !taken(i) && !cut(i)) GR.push([i, sd = -sd, 1]);

      // ---- the banks: one ribbon per side, from the edge of the drivable road (s.w, where sim.js stops the car) to the garrigue. A bank of earth that hides the wall of the engine, uneven, with dry grass on its crest; behind it the verge rises, higher where the public stands
      const HT = h.TH.wallH + 0.08, stream = i => between(i, iG - 4, 8), street = i => between(i, iB, nB), OFF = [-0.45, 0.03, 0.5, 1.3, 3.2, 6, 10, 15, 21];
      const rise = (i, sd) => { if (stream(i)) return -0.35; const q = Math.min(...[[iG - 14, 28], [iB - 70, nB + 118], [-50, 130]].map(([a, n]) => { const k = (i - a + 2 * N) % N; return k <= n ? 0 : Math.min(k - n, N - k); })), e = ss(0, 14, q), n = 0.5 + 0.5 * Math.sin(i * 0.11 + sd * 2) * Math.cos(i * 0.047 + sd); let b = 0.25 + 1.5 * n * n;
        for (const [c, s2, k] of GR) if (s2 === sd) { const d = Math.abs(((i - c + N * 1.5) % N) - N / 2); b = Math.max(b, 2.3 * (1 - ss(k * 4 + 1, k * 4 + 9, d))); } return b * e; };
      const RISE = { '-1': Array.from({ length: N }, (_, i) => rise(i, -1)), 1: Array.from({ length: N }, (_, i) => rise(i, 1)) };
      const bank = (i, sd, j) => { const b = RISE[sd][i], q = hsh(i, sd * 3 + j); if (j === 0) return 0.02; if (j === 1) return stream(i) ? -0.2 : HT - 0.02; if (j === 2) return stream(i) ? -0.35 : street(i) ? 0 : HT + 0.03 + q * q * 0.55; if (j === 3) return street(i) ? 0.05 : b < 0.02 && b >= 0 ? 0.1 : stream(i) ? -0.4 : 0.42 + b * 0.22 + q * 0.12; return [0, 0, 0, 0, 0.55, 0.9, 1, 0.8, 0][j] * b * (b < 0 ? 1.8 : 1) + (b > 0.05 ? 0.14 * Math.sin(i * 0.21 + j * 2 + sd) : 0); };
      // height of the ground anywhere: the banks up to 21 m beyond the wall, the terrain further on
      const ground = (x, z, dy = 0) => { const i = near(h, x, z), s = S[i], lat = -(x - s.x) * s.tz + (z - s.z) * s.tx, sd = lat < 0 ? -1 : 1, o = Math.hypot(x - s.x, z - s.z) - s.w, t = g.hAt(x, z); if (o >= 21) return t + dy; const e = i & ~1; let j = 3; while (j < 8 && OFF[j] < o) j++; if (o < 1.3) return s.y + 0.4 + dy;
        const [xe, ze] = edgePt(S[e], sd, S[e].w + 21), ye = k => k === 8 ? g.hAt(xe, ze) - 0.5 : S[e].y + bank(e, sd, k), f = (o - OFF[j - 1]) / (OFF[j] - OFF[j - 1]); return Math.max(t, ye(j - 1) * (1 - f) + ye(j) * f) + dy; };
      { const M2 = h.mat('vergeTerre', { ...V2, ...D2 }), TINT = [[0.44, 0.33, 0.23], [0.6, 0.48, 0.32], [0.92, 0.8, 0.5], [0.6, 0.48, 0.33], [0.72, 0.58, 0.41], [0.8, 0.65, 0.46], [0.78, 0.63, 0.44], [0.78, 0.63, 0.44], [0.78, 0.63, 0.44]], P = [], C = [], U = [], idx = [];
        for (const sd of [-1, 1]) { const b0 = P.length / 3, rows = (N >> 1) + 1; for (let r = 0; r <= rows; r++) { const i = Math.min(r * 2, N) % N, s = S[i]; OFF.forEach((o, j) => { const [x, z] = edgePt(s, sd, s.w + o); P.push(x, j === 8 ? g.hAt(x, z) - 0.5 : s.y + bank(i, sd, j), z); const q = (j < 3 ? 0.72 : 0.85) + (j < 3 ? 0.5 : 0.28) * hsh(i + 7, j + sd); C.push(...TINT[j].map(c => c * q)); U.push(r * 4 / 8, o < 1.3 ? o / 4 : o / 8); }); }
          for (let r = 0; r < rows; r++) for (let j = 0; j < 8; j++) { const i = r * 2; if (street(i) && j < 2) continue; const a = b0 + r * 9 + j, b = a + 9; idx.push(...(sd < 0 ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])); } }
        const G = new THREE.BufferGeometry(); for (const [k, A, n] of [['position', P, 3], ['color', C, 3], ['uv', U, 2]]) G.setAttribute(k, new THREE.Float32BufferAttribute(A, n)); G.setIndex(idx); const F = G.toNonIndexed(); F.computeVertexNormals(); const me = new THREE.Mesh(F, M2); me.receiveShadow = me.castShadow = true; h.scene.add(me); }

      // ---- the ford: the stream crosses the road at the low point. Over the whole wet area (sim.js: surf.zones, where the car skids), dark mud and ruts full of water, blended into dry earth at both ends; in the middle, brown-green water with a line of foam at the entry and the exit
      const glassMat = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, water = h.mat('waterGue', { ...glassMat, opacity: 0.92, rep: [4, 1] }), waterR = h.mat('waterGue', { ...glassMat, opacity: 0.92, rep: [18, 1] }), foam = h.mat('foam', { ...glassMat, rep: [6, 1] });
      h.ribbon((iG0 - 9 + N) % N, nG + 18, s => -s.w, 0.025, s => s.w, 0.025, h.mat('mudGue', glassMat), 2 * (nG + 18)).renderOrder = -3; // v from 0 to 1 along the full length: the texture fades out at both ends
      h.ribbon(iG0, nG, s => -s.w - 0.5, 0.07, s => s.w + 0.5, 0.07, water, 8).renderOrder = -2; // the sheet covers the full wet area: where game.js makes the burst start. negative renderOrder: the (transparent) water is drawn before the spray; otherwise it covered it
      for (const i of [iG0 - 1, iG0 + nG - 1]) h.ribbon((i + N) % N, 2, s => -s.w - 0.5, 0.08, s => s.w + 0.5, 0.08, foam, 4).renderOrder = -1;
      h.pose('boxMesh', waterR, marker(h, S[iG]), [0, -0.2, 0], 90, 0.3, 14); // the bed, 14 m wide, under the road sheet
      // the hamlet: the earth gives way to a stretch of tarmac between dry-stone walls with a pale coping; at both ends the wheels drag dirt onto it
      const lowwallM = h.mat('secheRuban', D2), cap = h.mat('matiereTerre', { ...D2, c: 0xe6d8b4 });
      for (const sg of [-1, 1]) { h.ribbon(iB, nB + 1, s => sg * (s.w - 0.1), 0, s => sg * s.w, HT, lowwallM, 4); h.ribbon(iB, nB + 1, s => sg * (s.w - 0.06), HT + 0.1, s => sg * (s.w + 0.62), HT + 0.1, cap, 4); h.ribbon(iB, nB + 1, s => sg * (s.w - 0.06), HT - 0.06, s => sg * (s.w - 0.06), HT + 0.1, cap, 4); h.ribbon(iB, nB + 1, s => sg * (s.w + 0.55), HT + 0.1, s => sg * (s.w + 0.55), -0.5, lowwallM, 4); }
      for (const sg of [-1, 1]) { h.ribbon(iB, nB + 1, s => sg * (s.w + 0.5), 0.15, s => sg * (s.w + 3.9), 0.15, h.mat('calade', D2), 4); h.ribbon(iB, nB + 1, s => sg * (s.w + 3.9), 0.15, s => sg * (s.w + 3.9), -0.6, cap, 4); } // the footways
      h.ribbon(iB, nB, -W + 0.2, 0.05, W - 0.2, 0.05, h.mat('roadwayFine', {}, '#4c4c52', '#5e5e64', '#e8e4d8', '#4c4c52', '#4c4c52', '#4c4c52', false), 32);
      const drag = h.mat('dragTerre', glassMat); h.ribbon(iB, 12, -W + 0.2, 0.065, W - 0.2, 0.065, drag, 24).renderOrder = -3; h.ribbon((iB + nB - 12 + N) % N, 12, W - 0.2, 0.065, -W + 0.2, 0.065, h.mat('dragTerre', glassMat, 1), 24).renderOrder = -3;

      // ---- what is already placed (nothing overlaps), then the other files
      const occ = [], empty = (x, z, r) => !inCliff(x, z, r) && occ.every(o => (o[0] - x) ** 2 + (o[1] - z) ** 2 > (o[2] + r) ** 2), takes = (x, z, r) => empty(x, z, r) && (occ.push([x, z, r]), true);
      // off-road test for a wide piece: every point of a disc of radius r stays 1.5 m outside the wall
      const clear = (x, z, r) => { const s = S[near(h, x, z)]; return Math.hypot(s.x - x, s.z - z) > s.w + r + 1; };
      const ctx = { h, THREE, S, N, W, g, m, al, hsh, ss, put, solid, board, side, ground, occ, empty, takes, clear, near, between, nearby, inside, n3, MAT, crest, GR, free, park, flatPart, stream, street, cut, CL, iG, iB, nB, vx, vz, SKIN };
      const ticks = [TERRE.village(ctx), TERRE.rallye(ctx), TERRE.nature(ctx)].filter(Boolean); flush();
      const eyes = []; g.mesh.onBeforeRender = (r, sc, cam) => eyes.push(cam.position.clone()); // every camera that drew the ground on the last frame
      return (dt, now, car) => { water.map.offset.y -= dt * 0.25; waterR.map.offset.x += dt * 0.08; for (const t of ticks) t(dt, now, car);
        if (eyes.length) { for (const me of NEAR) { const b = me.geometry.boundingSphere, d = 210 + b.radius; me.visible = eyes.some(p => p.distanceToSquared(b.center) < d * d); } eyes.length = 0; } };
    },
  });
})();
