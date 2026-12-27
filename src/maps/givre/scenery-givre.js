// Scenery placement for "givre" (Nuit Blanche): ground, roadway, ice, signs, sky, then the places of the lap (scenery-givre-lap.js) and the trees.
// The loop is run clockwise: the left of the road (side -1) is the outside, the right (side 1) the inside. Positions are track samples (2 m each, 0 to 1641). In lap order: the village (1600-130), the frozen cliff and its waterfall (150-262),
// the larch pastures (270-520), the switchbacks under the avalanche racks (540-820), the pass and its refuge (820-1030), the gorge bridge (1086-1162), the ski slope (1165-1235), the fir wood and its stave church (1240-1460), the frozen lake (1470-1598).
(function () {
  const { inst, near, pt, insts, edgePt, marker, terrain } = PLACERS;
  const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, win = (i, a, b, r) => ss((i - a) / r) * ss((b - i) / r); // win: 1 between samples a and b, fading over r samples inside them
  const hsh = (i, j = 0) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); }; // fixed pseudo-random: the scenery never calls the shared rnd
  const blot = (x, z, f, ph) => Math.sin(x * f + ph) * Math.sin(z * f * 1.27 + ph * 1.7) + 0.55 * Math.sin(x * f * 2.3 - z * f * 1.9 + ph * 0.6) + 0.3 * Math.sin(x * f * 4.7 + z * f * 5.3 + ph); // fixed blotches, -1.8 to 1.8, about 3 / f metres across
  const LAKE = 1.2, CLIFF = [160, 256, 206]; // level of the frozen lake; first and last sample of the departure cliff, and its waterfall

  Object.assign(SCENERY, {
    givre(h) {
      const pack = CELLS(h), { THREE, S, N, W, T } = h, DS = { side: THREE.DoubleSide }, village = i => Math.max(ss((i - 1594) / 8), ss((134 - i) / 14));
      // MAT: the shared materials, one draw pass each; the keys are the zone names of the givre shapes. nature: trees, animals, people, their colours in the vertices
      const vc = { vertexColors: true }, MAT = { nature: h.mat('natureGivre', DS), snow: h.mat('snowVirgin', DS), paint: h.mat('paintGivre', DS), logs: h.mat('logsGivre', DS), planks: h.mat('planksGivre', DS), shingles: h.mat('shinglesGivre', DS), masonry: h.mat('masonryGivre', DS), rock: h.mat('rocGivre', DS),
        ice: h.mat('fallGivre', { ...DS, emissive: 0x1c3a58 }), glow: h.mat('paint', { emis: 1, c: 0xffffff, ...DS, ...vc }), pane: h.mat('paneGivre', { emis: 1, ...vc }) };
      h.scene.userData.skin = { ...MAT, pierre: MAT.nature }; // read by pages/gallery.html (pierre: its material for simple shapes)
      // ---------- ground ----------
      // what the road does not make: the gorge under the bridge (between points 22 and 23, open downstream), the flat of the lake, the shoulder that carries the cliff, and beyond 45 m spurs and gullies that grow with the distance
      const xG = (S[pt(h, 22)].x + S[pt(h, 23)].x) / 2, gorge = (x, z) => 30 * Math.max(0, 1 - ((x - xG) / 50) ** 2) * Math.min(1, Math.max(0, (z - 330) / 70));
      const sideOf = (s, x, z) => (z - s.z) * s.tx - (x - s.x) * s.tz > 0 ? 1 : -1, cliffH = i => 6 + 13 * Math.max(0, 1 - ((i - CLIFF[2]) / 52) ** 2);
      const lake = (i, s, d, sd) => win(i, 1474, 1597, 8) * (1 - ss((d - (sd < 0 ? 122 + 22 * Math.sin(i * 0.11) : 58 + 7 * Math.sin(i * 0.17))) / 14));
      const lakeAt = (x, z) => { const i = near(h, x, z), s = S[i]; return lake(i, s, Math.hypot(s.x - x, s.z - z), sideOf(s, x, z)); };
      const relief = (x, z, y) => { const i = near(h, x, z), s = S[i], d = Math.hypot(s.x - x, s.z - z), sd = sideOf(s, x, z), l = lake(i, s, d, sd), off = d - roadEdge(s, sd); let f = gorge(x, z);
        if (sd > 0) f -= cliffH(i) * win(i, CLIFF[0] - 8, CLIFF[1] + 8, 9) * ss((off - 7) / 7) * (1 - 0.6 * ss((d - 50) / 70));
        const piste = sd < 0 ? win(i, 1166, 1226, 6) : 0, amp = ss((d - 45) / 110) * (1 - 0.85 * piste), rid = 1 - Math.abs(Math.sin(x * 0.021 + 1.4 * Math.sin(z * 0.009)) * Math.cos(z * 0.018 + 1.1 * Math.sin(x * 0.011)));
        f -= amp * (30 * rid - 17 + 5 * blot(x, z, 0.05, 2)) + 0.9 * ss((off - 9) / 14) * (1 - piste) * (1 - village(i)) * blot(x, z, 0.09, 5);
        return l > 0 ? f + (y - f - LAKE) * l : f; };
      const wood = (x, z) => ss((-88 - x) / 14) * ss((z - 88) / 20);
      const g = terrain(h, { stepSec: 8, margin: 420, isFar: 80, waterfall: -0.25, hollow: relief, mat: h.mat('snowVirgin', { c: 0xc6d0ea }), // a little darker than the drifts: the edges of the road stay the lightest thing on the ground
        layerSet: [{ tex: ['floorGivre'], weight: (x, z, y, p, d) => d < 9 ? 0 : wood(x, z) * 0.9 + 0.6 * ss((blot(x, z, 0.035, 1.3) - 0.35) / 0.6) }, { tex: ['rocGivre'], rep: 1.2, side: 1, weight: (x, z, y, p) => ss((p - 0.17 + 0.05 * blot(x, z, 0.08, 2.2)) / 0.12) }, { tex: ['lakeGivre'], weight: (x, z) => ss((lakeAt(x, z) - 0.6) / 0.3) }] });
      // ---------- roadway, walls, drifts ----------
      // the drawn edge = real wall: the game draws the roadway and its wall at a constant ±W, whereas the walls are at the variable half-width of their side (M.wide: lake, village, snowfield, pass; M.shoulder: the strips of deep snow). th.wallH = 0 buries its wall; this scenery lays the roadway
      // at ±s.a and each wall at roadEdge(s, side), same materials and texture coordinates (a single ribbon from T.t1), the roadway a little above the game's, the ice still above
      h.ribbon(T.t1, N, s => -s.a, 0, s => s.a, 0, h.mat(h.TH.roadTex, { ...DS, gloss: 0.08, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, ...h.TH.road), 32);
      const wallM = h.mat(h.TH.wall[0], DS, ...h.TH.wall.slice(1)); for (const sd of [-1, 1]) h.guardM(sd, T.t1, N, s => sd * roadEdge(s, sd), 1.4, s => sd * roadEdge(s, sd), -2, wallM); // walls of cut snow; h.guardM: wears down on impacts
      const iG = S.findIndex(s => gorge(s.x, s.z) > 1), nG = S.filter(s => gorge(s.x, s.z) > 1).length, concretePart = h.mat('concretePart');
      h.ribbon(iG, nG, s => -s.w, -2, s => s.w, -2, concretePart, 8); // the deck, on two piers
      inst(h, h.geo('pierViaduct'), concretePart, [1, 2].map(k => { const s = S[iG + Math.round(nG * k / 3)], y0 = g.hAt(s.x, s.z) - 2; return [s.x, (s.y - 2 + y0) / 2, s.z, h.across(s), 1, s.y - 2 - y0, 0.5]; }));
      // the drifts: snow thrown by the plough on each side, lumpy, higher than the wall in the open, low in the village, on the lake and in front of the refuge (one sees what lies behind), cleared for the parked plough, none on the bridge
      const iN = (pt(h, 23) + 20) % N, iR = pt(h, 19), wave = (i, k) => Math.sin(i * 0.31 + k) * 0.5 + Math.sin(i * 0.83 + k * 2.3) * 0.3 + Math.sin(i * 1.9 + k * 0.7) * 0.2, IX = new Map(S.map((s, i) => [s, i]));
      const drift = (i, sd) => { const low = Math.max(village(i), win(i, 1470, 1600, 8), sd < 0 ? win(i, iR - 26, iR + 32, 8) : win(i, iN - 12, iN + 13, 4) * 1.5); return (1 - 0.72 * Math.min(low, 1.3)) * (2.5 + 0.8 * wave(i, sd * 4)); };
      const heaped = h.mat('snowVirgin', DS, '#fbf7f0', '#dedad6', '#c6c2c2'); const VERGE = {}; for (const sd of [-1, 1]) { const a0 = (iG + nG) % N, n = N - nG, P = [[() => 0.1, () => 1.2], [(s, i) => 1.5 + 0.3 * wave(i, 9 + sd), (s, i) => Math.max(0.5, drift(i, sd))], [(s, i) => 3.9 + 0.5 * wave(i, 5 - sd), (s, i) => Math.max(-0.2, drift(i, sd) * 0.86 - 0.2)], [() => 8.4, (s, i) => { const [x, z] = edgePt(s, sd, roadEdge(s, sd) + 8.4); return Math.min(0.4, g.hAt(x, z) - s.y - 0.4); }]]; VERGE[sd] = P;
        for (let k = 0; k < 3; k++) { const [A, B] = [P[k], P[k + 1]], q = ([o, y]) => [s => sd * (roadEdge(s, sd) + o(s, IX.get(s))), s => y(s, IX.get(s))], [u, v] = sd < 0 ? [q(B), q(A)] : [q(A), q(B)]; h.ribbon(a0, n, ...u, ...v, heaped, 10); } }
      // ---------- the ice ----------
      // wherever the road has it (T.surf, the physics table), a dark glossy plate laid on the packed snow, both ends rounded off.
      // Threshold 0.33 (the snow is at 0.3): the frozen lake, less slippery than bare ice so that the slide pays off there (force 0.2 in maps.js), is also visible
      const opt = { alphaTest: 0.1, gloss: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, lively = i => T.surf[(i + N) % N].corner > 0.33, plates = [];
      const plate = h.mat('iceVivid', opt, 0), startMat = h.mat('iceVivid', opt, 1), ending = h.mat('iceVivid', { ...opt, rep: [1, -1] }, 1), B = 5; // B samples (10 m) per end
      for (let i = 0; i < N; i++) if (lively(i) && !lively(i - 1)) { let n = 1; while (lively(i + n)) n++;
        const pose = (i0, cnt, m, v) => h.ribbon((i0 + N) % N, cnt, s => 0.3 - s.a, 0.03, s => s.a - 0.3, 0.03, m, v);
        pose(i, B, startMat, 2 * B); pose(i + B, n - 2 * B, plate, 32); pose(i + n - B, B, ending, 2 * B); plates.push(i); }
      // each plate is announced at 150 m (75 samples) then at 40 m (20, a reminder at the exit of the hairpins, where the first is hidden by the bend): a VERGLAS sign on each side, blue light lit; a cold glow above its entrance makes the ice shine from afar
      const skinV = { pole: h.mat('steelMat'), plate: h.mat('written', { emis: 1 }, 128, 48, '#f4f8ff', '#c81e1e', '▲ VERGLAS', 24), fire: h.mat('paint', { emis: 1, c: 0x40a0ff }) };
      insts(h, 'signBlackIce', skinV, plates.flatMap(i => [75, 20].map(d => S[(i - d + N) % N])).flatMap(s => [-1, 1].map(sd => { const [x, z] = edgePt(s, sd, roadEdge(s, sd) + 1.8); return [x, s.y + 0.6, z, Math.atan2(s.tz, -s.tx)]; })));
      for (const i of plates) { const e = S[(i + 8) % N]; h.emis((i + 8) % N, e.x, e.y + 7, e.z, 0x9fd0ff, 32, 0.9); }
      // snow markers at the level of the drifts, every 24 m, every 12 m in bends; on the ice, every 12 m with a blue collar: the plate reads from afar as a corridor of blue lights
      const waymarks = [], waymarksG = []; for (let i = 0; i < N; i += lively(i) || Math.abs(S[i].k) > 0.008 ? 6 : 12) for (const sd of [-1, 1]) { const [x, z] = edgePt(S[i], sd, roadEdge(S[i], sd) + 0.5); (lively(i) ? waymarksG : waymarks).push([x, S[i].y, z]); }
      const sC = S[(pt(h, 25) + 3) % N], [ox, oz] = edgePt(sC, -1, roadEdge(sC, -1) + 0.5); waymarks.push([ox, sC.y, oz]); // the owl's marker
      insts(h, 'milestone', { stake: h.mat('cone'), collar: h.mat('reflector', { emis: 1, retroRefl: 2.5 }) }, waymarks); insts(h, 'milestone', { stake: h.mat('cone'), collar: h.mat('paint', { emis: 1, c: 0x50b0ff }) }, waymarksG);
      // bend markers on the outside of the curves, fixed in front of the markers: 1.2 × 0.6 m (the common chevrons, 5 × 2.5 m, crush the pass road); without retro, which darkens them at dawn
      const chev = [[], []]; for (let i = 0; i < N; i += 6) { const s = S[i]; if (Math.abs(s.k) <= 0.006) continue; const f = s.k > 0 ? 0 : 1, sd = f ? 1 : -1, [x, z] = edgePt(s, sd, roadEdge(s, sd) + 0.35); chev[f].push([x, s.y + 1.9, z, Math.atan2(s.x - x, s.z - z), 0.24]); }
      chev.forEach((l, f) => inst(h, h.geo('chevron'), h.mat('chevron', { emis: 1, side: THREE.DoubleSide }, f), l));

      // ---------- placing tools, passed to the places of the lap ----------
      const kit = new THREE.Group(); h.scene.add(kit);
      const KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r = 0) => KEEP.every(k => (k[0] - x) ** 2 + (k[1] - z) ** 2 > (k[2] + r) ** 2), smp = i => S[((Math.round(i) % N) + N) % N]; // KEEP: circles where no tree or rock may grow
      // onDrift: altitude of the drift `off` metres beyond the wall (its profile VERGE); what stands on the verge stands on it, not buried in it. Under 2.2 m, posts planted through it keep the ground
      const onDrift = (s, sd, off) => { const i = IX.get(s), Q = VERGE[sd].map(([o, y]) => [o(s, i), y(s, i)]); if (off < 2.2 || off > 8.4 || (i - iG + N) % N < nG) return -1e9; const k = off < Q[2][0] ? 1 : 2, f = (off - Q[k][0]) / (Q[k + 1][0] - Q[k][0]); return s.y + Q[k][1] + (Q[k + 1][1] - Q[k][1]) * f; };
      // pos(i, sd, off): the point `off` metres beyond the road wall at sample i, side sd: its ground altitude and the rotation that turns a shape's front (+X) to the road
      const pos = (i, sd, off) => { const s = smp(i), [x, z] = edgePt(s, sd, roadEdge(s, sd) + off); return { s, x, z, y: Math.max(g.hAt(x, z), onDrift(s, sd, off)), ry: h.across(s) + (sd > 0 ? Math.PI : 0) }; };
      const skinOf = f => f.isBufferGeometry ? MAT.nature : MAT, CACHE = new Map();
      // spot(name, i, sd, off, { ry, y, dy, s, r }): an empty group placed like a shape (see set), to pose loose parts in
      const spot = (name, i, sd, off, { ry = 0, y, dy = 0, s = 1, r = 0 } = {}) => { const p = pos(i, sd, off), G = new THREE.Group(); G.position.set(p.x, (y ?? p.y) + dy, p.z); G.rotation.y = p.ry + ry; G.scale.set(...(s.length ? s : [s, s, s])); G.name = name + ' @' + Math.round(i); kit.add(G); if (r) keep(p.x, p.z, r); return G; };
      // set(shape, i, sd, off, { a, ry, y, dy, s, r, m }): a catalogue shape on the ground (or at altitude y), front to the road, turned by ry, scaled by s (a number or [x, y, z]); a = its settings, r = radius kept clear of trees, m = its material when it is a simple shape. Returns its group
      const set = (shape, i, sd, off, { a = [], m, ...o } = {}) => { const G = spot(shape, i, sd, off, o), k = shape + JSON.stringify(a), f = CACHE.get(k) || CACHE.set(k, PLACERS.named(shape, SHAPES[shape](...a))).get(k);
        for (const [zn, q] of f.isBufferGeometry ? [[0, f]] : Object.entries(f)) { const mt = zn === 0 ? m || skinOf(f) : MAT[zn]; if (!mt) throw new Error('givre: no material for zone ' + zn + ' of ' + shape); G.add(new THREE.Mesh(q, mt)); } return G; };
      const lamp = (i, sd, off, dy, c = 0xffb868, range = 26, k = 1.1) => { const p = pos(i, sd, off); return h.emis(((Math.round(i) % N) + N) % N, p.x, p.y + dy, p.z, c, range, k); };
      const SMOKE = [], smoke = (G, x, y, z, s = 1) => { const v = new THREE.Vector3(x, y, z).applyEuler(G.rotation).multiplyScalar(G.scale.x).add(G.position); SMOKE.push([v.x, v.y, v.z, s]); }; // a chimney that smokes, in the frame of the group G
      const PLANTS = {}, plant = (kind, x, z, sc = 1, far) => { const d = g.dAt(x, z), k = kind + '|' + (far ?? (d > 34 ? 1 : 0)); (PLANTS[k] = PLANTS[k] || []).push([x, g.hAt(x, z) - 0.15, z, hsh(x, z) * 6.28, sc, sc * (0.88 + 0.26 * hsh(z, x)), sc]); };
      const ctx = { h, THREE, S, N, T, g, MAT, kit, pos, spot, set, lamp, smoke, plant, keep, free, hsh, ss, win, smp, marker, edgePt, cliffH, CLIFF, LAKE, iG, nG, iN, iR, pt: k => pt(h, k), owl: [ox, sC.y + 2.72, oz, Math.atan2(-sC.tx, -sC.tz) - 0.6] };
      const ticks = GIVRE.places.map(f => f(ctx)).filter(Boolean);
      // nothing over the road: a piece whose footprint comes within 0.6 m of the walls at road height is taken out, whatever placed it (a long piece can reach another stretch of the lap)
      { const B3 = new THREE.Box3(), b = new THREE.Box3(), v = new THREE.Vector3(), out = []; for (const G of [...kit.children]) { G.updateMatrixWorld(true); B3.makeEmpty(); for (const m of G.children) { if (!m.isMesh) continue; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); B3.union(b.copy(m.geometry.boundingBox).translate(m.position)); } if (B3.isEmpty()) continue;
          const nx = Math.max(1, Math.ceil((B3.max.x - B3.min.x) / 3)), nz = Math.max(1, Math.ceil((B3.max.z - B3.min.z) / 3)); let hit = false;
          for (let i = 0; i <= nx && !hit; i++) for (let j = 0; j <= nz && !hit; j++) { v.set(B3.min.x + (B3.max.x - B3.min.x) * i / nx, 0, B3.min.z + (B3.max.z - B3.min.z) * j / nz).applyMatrix4(G.matrixWorld); const s = S[near(h, v.x, v.z)]; hit = Math.hypot(s.x - v.x, s.z - v.z) < roadEdge(s, sideOf(s, v.x, v.z)) + 0.6 && v.y + B3.max.y * G.scale.y > s.y - 1 && v.y + B3.min.y * G.scale.y < s.y + 8; }
          if (hit) { kit.remove(G); out.push(G.name); } } if (out.length) console.info('givre: ' + out.length + ' pieces taken out, too close to the road: ' + out.join(', ')); }

      // ---------- trees, drifts and rocks, placed in number ----------
      const sow = (x, z) => { const i = near(h, x, z), s = S[i], d = Math.hypot(s.x - x, s.z - z), sd = sideOf(s, x, z), off = d - roadEdge(s, sd), y = g.hAt(x, z); if (off < 6 || gorge(x, z) > 0.5 || lakeAt(x, z) > 0.02 || !free(x, z, 2)) return;
        const climb = win(i, 262, 520, 14), r = hsh(x * 1.7, z), q = hsh(z * 1.3, x), w = wood(x, z), clump = blot(x, z, 0.03, 3.1);
        if (sd > 0 && i > CLIFF[0] - 10 && i < CLIFF[1] + 10 && off < 17) return; if (sd < 0 && i > 1164 && i < 1228 && d < 300) return; // the cliff, the ski slope
        if (w > 0.5) { if (r < 0.95) plant(q < 0.46 ? 'firA' : q < 0.72 ? 'firB' : q < 0.9 ? 'firC' : 'ghost', x, z, 0.85 + 0.45 * hsh(x, z * 1.1)); return; }
        if (climb > 0.3 && d < 75) { if (r < 0.34 && clump > -0.5) plant(q < 0.6 ? 'larch' : q < 0.85 ? 'birch' : 'firB', x, z, 0.8 + 0.4 * hsh(x, z * 1.1)); return; }
        const line = y - 0.22 * Math.max(0, d - 80); // above the tree line (about 85 m) only young firs buried by the storm
        if (line > 84) { if (r < 0.1 && d < 120) plant('ghost', x, z, 0.5 + 0.5 * q); return; }
        if (clump + r * 0.9 > (d > 60 ? 0.35 : 0.75)) plant(q < 0.55 ? 'firA' : q < 0.85 ? 'firB' : 'firC', x, z, 0.75 + 0.5 * hsh(x, z * 1.1)); };
      const X0 = g.box[0], Z0 = g.box[1], WX = g.box[2] - X0, WZ = g.box[3] - Z0; for (let k = 0; k < 2600; k++) sow(X0 + hsh(k, 1) * WX, Z0 + hsh(k, 2) * WZ);
      for (let i = 1238; i < 1462; i += 3) for (const sd of [-1, 1]) for (const o of [6.5, 15]) { const p = pos(i + hsh(i, sd + o) * 3, sd, o + hsh(sd, i + o) * 6); sow(p.x, p.z); } // the wood presses against the road
      const flip = { firA: 0, firB: 0, firC: 0, ghost: 0, larch: 0, birch: 0, shrub: 0, stump: 0 }; for (const k in PLANTS) { const [kind, far] = k.split('|'); if (!(kind in flip)) throw new Error('givre: plant ' + kind); inst(h, kind === 'shrub' ? h.geo('shrubGivre') : kind === 'stump' ? h.geo('stumpGivre') : h.geo('treeGivre', kind, +far), MAT.nature, PLANTS[k]); }
      const dunes = [[], []], crags = [[], [], []]; for (let k = 0; k < 900; k++) { const i = hsh(k, 7) * N | 0, sd = hsh(k, 8) < 0.5 ? -1 : 1, off = 9 + 40 * hsh(k, 9) ** 1.6, p = pos(i, sd, off), l = 5 + 9 * hsh(k, 10), hi = p.y; if (g.dAt(p.x, p.z) < roadEdge(p.s, sd) + 4 + l * 0.7 || gorge(p.x, p.z) > 0.5 || lakeAt(p.x, p.z) > 0.02 || !free(p.x, p.z, l * 0.5) || (sd > 0 && i > CLIFF[0] - 10 && i < CLIFF[1] + 10)) continue;
        if (k < 420) { if (village(i) < 0.5) dunes[k & 1].push([p.x, hi - 0.25, p.z, 0.7 + hsh(k, 11) * 0.7, l, 0.6 + 1.1 * hsh(k, 12), l * 0.55]); } // all the dunes lie to the same wind
        else if (off > 12 && hsh(k, 13) < (hi > 74 ? 0.75 : i > 262 && i < 520 ? 0.3 : 0.12)) crags[k % 3].push([p.x, hi - 0.6, p.z, hsh(k, 14) * 6.28, (l + (hi > 74 ? 2 : -2)) / 8, (l * 0.8 + (hi > 74 ? 3 : -1)) / 8]); }
      dunes.forEach((l, v) => inst(h, h.geo('duneGivre', v), MAT.snow, l)); crags.forEach((l, v) => insts(h, 'cragGivre', MAT, l, { a: [8, 6, 8, v] }));
      // ---------- the mountains ----------
      // three sculpted shapes in two crowns around the valley, their long face towards it, moonlit; the far crown paler
      const far = new THREE.Group(); h.scene.add(far); const tone = (r, s, c) => ({ rock: h.mat('flankGivre', { fog: false, c: r }), snow: h.mat('flankGivre', { fog: false, c: s }), ice: h.mat('flankGivre', { fog: false, c }) }), NEAR = tone(0x5a688e, 0xb4c4ee, 0x7fb4e0), FAR = tone(0x5c6a98, 0x93a5d8, 0x7fa4d8);
      for (const [n, r0, s0, m, off] of [[10, 1180, 960, NEAR, 0], [9, 1850, 1450, FAR, 0.4]]) for (let k = 0; k < n; k++) { const a = (k + off) / n * 6.283 + hsh(k, n) * 0.22, r = r0 + 170 * hsh(k, n + 1), v = [1, 2, 0, 1, 0, 2, 1, 0, 1, 2][k], s = s0 * (v ? 0.85 : 1.05) * (0.85 + 0.3 * hsh(k, n + 2)); for (const q of h.pose('peakGivre', m, far, [250 + Math.cos(a) * r, -20, 250 + Math.sin(a) * r], v, s, 0.8 + 0.3 * hsh(k, n + 3))) q.rotation.y = -a - Math.PI / 2 + (hsh(k, 21) - 0.5) * 0.7; }
      const sky = GIVRE.sky(ctx, SMOKE);
      pack({ plain: /nature|snow|paintGivre/, drawn: /roc|fall/, block: 300, skip: m => m.material.fog === false }); // blocks with light versions (src/render/cells.js); not the mountains
      CELLS.ground(h, g, 600);
      return (dt, now) => { for (const f of ticks) f(dt, now); sky(dt, now); };
    },
  });
})();
