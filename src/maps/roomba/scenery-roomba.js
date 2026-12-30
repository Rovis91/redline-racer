// Scenery placement for "roomba" (Roomba Rush): the villa of 1973 on two floors, room by room. The shapes are in shapes-roomba*.js, the materials in skin-roomba.js.
// The plan itself (rooms, walls, furniture, open floor) is in plan-roomba.js, in metres of the villa.
(function () {
  const { roadEdge } = window; /* sim.js */ const { K, UP, SLAB, ROOF, PIT, FURNITURE, ON, WALLS, FLOORS, STAIRS, RAILS } = VILLA_ROOMBA;
  Object.assign(SCENERY, {
    roomba(h) {
      const { THREE, S, N } = h, { C, kit } = ROOMBA, SKIN = SKIN_ROOMBA(h), made = new Map(); h.scene.userData.skin = SKIN;
      const lay = (o, x, y, z, turn = 0, name, shade = 1) => { for (const [zn, g] of Object.entries(o)) { if (name) Object.assign(g.userData, { shape: name, zone: zn }); const m = new THREE.Mesh(g, SKIN[zn]); m.position.set(x * K, y * K, -z * K); m.rotation.y = turn * Math.PI / 2; m.castShadow = !!shade && !!g.userData.shadows; m.receiveShadow = zn !== 'lit'; h.scene.add(m); } };
      const put = (shape, x, z, y, turn, ...a) => { const name = shape + 'Roomba', key = name + JSON.stringify(a); if (!made.has(key)) made.set(key, SHAPES[name](...a)); lay(made.get(key), x, y, z, turn, name); };

      // ---------- floors, ceilings, slab ----------
      const SINK = 0.006, flat = kit({ dim: 1 }), low = kit({ foot: 0.3, dim: 0.7 }), up = kit({ foot: 0.3, dim: 0.7 }), bay = kit({ dim: 1 }); // the floors lie 12 cm of the game under the road: no flicker between the two. low, up: what stands on each floor, its shade starts from there
      const level = (z, c, y, x0, z0, x1, z1, down) => down ? flat.quad(z, c, [x0, y, -z0], [x0, y, -z1], [x1, y, -z1], [x1, y, -z0]) : flat.quad(z, c, [x0, y, -z0], [x1, y, -z0], [x1, y, -z1], [x0, y, -z1]);
      for (const [y, x0, z0, x1, z1, zone, c] of FLOORS) { level(zone, c, y - SINK, x0, z0, x1, z1); if (y > 0) { level('ceiling', C.white, UP - SLAB, x0, z0, x1, z1, 1); flat.box('wood', C.walnut, x1 - x0, SLAB - 0.03, z1 - z0, (x0 + x1) / 2, UP - SLAB + 0.01, -(z0 + z1) / 2); } }
      flat.box('matter', C.orange, 15.2, 0.05, 0.03, 11, UP - 0.12, -8.985); // the edge of the gallery
      const [px0, pz0, px1, pz1, py] = PIT; for (const [a, b, c, d] of [[px0, pz0, px0, pz1], [px0, pz1, px1, pz1], [px1, pz1, px1, pz0], [px1, pz0, px0, pz0]]) flat.quad('carpet', 0xb85a24, [a, py, -b], [c, py, -d], [c, -SINK, -d], [a, -SINK, -b]);
      level('wood', 0xb07a4c, ROOF, 0, 0, 22, 16, 1); for (let x = 1.375; x < 22; x += 1.375) flat.box('wood', C.walnut, 0.12, 0.2, 16, x, ROOF - 0.2, -8); // the roof only faces down and casts no shadow: the sun of the afternoon still reaches the rooms

      // ---------- walls: each face takes the paper of the room it looks into, a skirting board, a moulding ----------
      const roomAt = (x, z, y) => FLOORS.find(([f, x0, z0, x1, z1]) => (y > UP - 0.1 ? f > 1 : f < 1) && x > x0 && x < x1 && z > z0 && z < z1), cutX = [...new Set(FLOORS.flatMap(f => [f[1], f[3]]))], cutZ = [...new Set(FLOORS.flatMap(f => [f[2], f[4]]))];
      const face = (k, zone, c, along, a, b, at, sd, y0, y1, out = 0) => { const p = (t, y) => along ? [t, y, -(at + sd * out)] : [at + sd * out, y, -t], flip = along ? sd > 0 : sd < 0; flip ? k.quad(zone, c, p(b, y0), p(a, y0), p(a, y1), p(b, y1)) : k.quad(zone, c, p(a, y0), p(b, y0), p(b, y1), p(a, y1)); };
      for (const [x0, z0, x1, z1, y, ht, t, door] of WALLS) { const along = z0 === z1, A = along ? x0 : z0, B = along ? x1 : z1, mid = along ? z0 : x0, cuts = [A, ...(along ? cutX : cutZ).filter(q => q > A && q < B).sort((p, q) => p - q), B], top = y + ht;
        for (const sd of [-1, 1]) for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, side = mid + sd * 0.3, look = q => roomAt(along ? m : side, along ? side : m, q), at = mid + sd * t / 2, g = look(0), u = look(UP); if (!g && !u) continue;
          for (const [r, lo, hi, k, f] of [...(g && y < 2 ? [[g, 0, u ? Math.min(top, UP - SLAB) : top, low, 0]] : []), ...(u && top > 3 ? [[u, Math.max(y, UP), top, up, UP]] : [])]) { const [zone, c] = door ? ['wood', C.burnt] : [r[7], r[8]]; if (hi - lo < 0.1) continue;
            face(k, zone, c, along, a, b, at, sd, lo - f, Math.min(lo + 0.35, hi) - f); face(k, zone, c, along, a, b, at, sd, Math.min(lo + 0.35, hi) - f, hi - f); if (door) continue;
            for (const [h0, h1, o, q] of [[0, 0.13, 0.02, C.dark], [hi - lo - 0.07, hi - lo, 0.02, C.walnut]]) { face(k, 'wood', q, along, a, b, at, sd, lo - f + h0, lo - f + h1, o); const e = [at, at + sd * o].sort((p, q) => p - q); if (h0 === 0) along ? k.quad('wood', q, [a, h1, -e[0]], [b, h1, -e[0]], [b, h1, -e[1]], [a, h1, -e[1]]) : k.quad('wood', q, [e[0], h1, -a], [e[1], h1, -a], [e[1], h1, -b], [e[0], h1, -b]); } } }
        if (t < 0.15 && !door) { const k = y ? up : low; for (const e of [A, B]) k.box('wood', C.walnut, along ? 0.09 : t + 0.05, ht, along ? t + 0.05 : 0.09, along ? e : mid, 0, -(along ? mid : e)); } } // jambs
      flat.box('chrome', C.white, 0.05, 0.4, 0.06, 9.5, 0.95, -15.9); // the handle of the front door

      // ---------- the bay window, the balustrades, the stairs for people ----------
      bay.box('wood', C.walnut, 22, 0.62, 0.2, 11, -0.4, 0); bay.box('wood', C.walnut, 22, 0.35, 0.2, 11, ROOF - 0.35, 0); bay.box('wood', C.walnut, 22, 0.1, 0.14, 11, UP - 0.1, 0); for (let x = 0; x <= 22; x += 2.75) bay.box('wood', C.walnut, 0.14, ROOF, 0.16, x, 0, 0);
      const rail = (x0, z0, x1, z1, y0 = 0, y1 = 0) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2), P = (t, y) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + y, -(z0 + (z1 - z0) * t)]; up.tube('wood', C.walnut, [P(0, 0.9), P(1, 0.9)], 0.04, 6); up.tube('chrome', C.white, [P(0, 0.14), P(1, 0.14)], 0.016, 4); for (let i = 0; i <= n; i++) up.tube('chrome', C.white, [P(i / n, -0.1), P(i / n, 0.9)], 0.02, 5);
        for (let i = 0; i < n; i++) { const a = (i + 0.08) / n, b = (i + 0.92) / n; for (const s of [0, 1]) { const q = [P(a, 0.2), P(b, 0.2), P(b, 0.8), P(a, 0.8)]; if (s) q.reverse(); up.quad('glass', C.amber, ...q); } } }; // smoked panes
      for (const r of RAILS) rail(...r);
      for (const [x, w] of STAIRS) for (let i = 0; i < 16; i++) { const r = UP / 17, z = -(10.115 + 0.27 * i); low.box('stone', C.cream, w, r * (i + 1) - 0.05, 0.27, x, 0, z); low.box('carpet', i & 1 ? C.burnt : C.orange, w, 0.05, 0.3, x, r * (i + 1) - 0.05, z + 0.01); }

      // ---------- the painted bands of the two stairwells: they climb along the wall with the road ----------
      for (const [wall, sd] of [[22 - 0.09, -1], [0.09, 1]]) { const run = S.filter(s => Math.abs(s.x / K - wall) < 1.7 && -s.z / K > 1 && -s.z / K < 15.8).sort((a, b) => b.z - a.z); run.unshift({ y: run[0].y, z: -0.2 * K }); run.push({ y: run[run.length - 1].y, z: -15.9 * K });
        for (let i = 0; i < run.length - 1; i++) { const [p, q] = [run[i], run[i + 1]]; [[0.5, C.burnt], [0.72, C.orange], [0.94, C.mustard]].forEach(([o, c]) => { const P = (s, d) => [wall + sd * 0.006, s.y / K + o + d, s.z / K], f = [P(p, 0), P(q, 0), P(q, 0.17), P(p, 0.17)]; flat.quad('matter', c, ...(sd > 0 ? f : [f[1], f[0], f[3], f[2]])); }); } }

      // ---------- the garden: a terrace, a pool, the lawn ----------
      flat.box('stone', 0xd8c8a4, 26, 0.1, 4.5, 11, -0.5, 2.3); level('grass', C.white, -0.45, -160, -160, 180, -4.5); flat.plate('stone', C.ivory, ROOMBA.oval(9.4, 3.9, 30, 2.6).map(([x, z]) => [x, z]), 0.05, -0.45); lay(flat.done(), 0, 0, 0, 0, '', 0); lay(low.done(), 0, 0, 0, 0, '', 0); lay(up.done(), 0, UP, 0, 0, '', 0); lay(bay.done(), 0, 0, 0); // the walls cast no shadow: only the furniture and the frame of the bay draw on the floor
      const pool = kit({ dim: 1 }); pool.plate('matter', 0x4fa8a4, ROOMBA.oval(8.6, 3.1, 30, 2.6), 0.02, 0); lay(pool.done(), 8, -0.4, -7);

      // ---------- furniture ----------
      for (const [shape, x, z, y, w, d, ht, turn, , ...a] of FURNITURE) if (shape) Math.round(turn) & 1 ? put(shape, x, z, y, turn, d, ht, w, ...a) : put(shape, x, z, y, turn, w, ht, d, ...a);
      for (const [shape, x, z, y, turn, ...a] of ON) put(shape, x, z, y, turn, ...a);

      // ---------- what one drives on: the floor itself, and three things laid on it ----------
      // No road on the flat: the cars drive on the carpet, the parquet, the bed. Only the slopes are laid: a stair-runner between two skirting boards on the two long ones, a slope of carpet down into the lounge, and the orange track of a toy car set over the sofa, the bed and the bench
      const { lies, SOLID, SLOPE_IN, cross } = VILLA_ROOMBA, L = S.map(lies), wide = (s, sd) => sd * roadEdge(s, sd), Y = s => s.y / K, inPit = s => s.x / K > px0 && s.x / K < px1 && -s.z / K > pz0 && -s.z / K < pz1, floorOf = s => Y(s) > UP - 0.02 ? UP : inPit(s) ? py : 0;
      const wood = h.mat('woodRoomba', { c: C.walnut, side: THREE.DoubleSide }), runner = h.mat('runnerRoomba', { side: THREE.DoubleSide }, ...h.TH.road), skirting = h.mat('skirtingRoomba', { side: THREE.DoubleSide }), track = h.mat('trackRoomba', { side: THREE.DoubleSide, gloss: 0.25 }), lip = h.mat('matterRoomba', { c: 0xc4481a, side: THREE.DoubleSide }), pile = h.mat('carpetRoomba', { c: 0xe07a34, side: THREE.DoubleSide });
      const slopes = []; for (let i = 0; i < N; i++) if (L[i].y === null && L[(i - 1 + N) % N].y !== null) { let n = 0; while (L[(i + n) % N].y === null) n++; slopes.push([i, n]); }
      for (const [i, n] of slopes) { const l = Array.from({ length: n }, (_, k) => S[(i + k) % N]), long = Math.max(...l.map(Y)) - Math.min(...l.map(Y)) > 2, i0 = (i - 3 + N) % N, c = n + 6; // three samples of flat at each end
        if (l.some(SLOPE_IN.on)) { h.ribbon(i - 1, n + 2, s => -roadEdge(s, -1), 0, s => roadEdge(s, 1), 0, pile, 9); for (const sd of [-1, 1]) h.ribbon(i - 1, n + 2, s => wide(s, sd), 0, s => wide(s, sd), s => Math.min(-0.1, py * K - s.y), pile, 9); continue; }
        // the long ones are a deck 2 m thick, the rooms stay open under them; the short ones are a wedge down to the floor
        const down = s => Math.min(-0.1, Math.max(long ? -2 : -99, floorOf(s) * K - s.y)); h.ribbon(i0, c, s => -s.a, 0.02, s => s.a, 0.02, long ? runner : track, long ? 32 : 16); h.ribbon(i0, c, s => -s.a, down, s => s.a, down, wood);
        for (const sd of [-1, 1]) { const o = d => s => sd * (s.a + d); if (long) { h.ribbon(i0, c, o(0), 1.1, o(0), down, skirting); continue; } h.ribbon(i0, c, o(-0.35), 0.02, o(-0.35), 0.75, lip); h.ribbon(i0, c, o(-0.35), 0.75, o(0.1), 0.75, lip); h.ribbon(i0, c, o(0.1), 0.75, o(0.1), down, lip); }
        if (long) { const rods = kit({ k: 1, foot: 0.01 }); l.forEach((s, k) => { if (k % 3) return; const p = d => [s.x - s.tz * d, s.y + 0.1, s.z + s.tx * d]; rods.tube('chrome', C.brass, [p(-s.a + 0.4), p(s.a - 0.4)], 0.14, 5); }); for (const [z, g] of Object.entries(rods.done())) h.scene.add(new THREE.Mesh(g, SKIN[z])); } } // brass stair-rods

      // ---------- the limits of the open floor: where neither a wall nor a piece of furniture closes it, a line of skittles and a woollen yarn; on the bed and the bench, a bolster ----------
      const near = b => s => Math.abs(b.o[5] - s.y) < 4, reach = (s, d, what = () => 1) => Math.min(1, ...SOLID.filter(b => what(b) && near(b)(s)).map(b => cross(b, s.x, s.z, s.x - s.tz * d, s.z + s.tx * d))) * Math.abs(d), pins = kit({ k: 1, foot: 0.8 });
      const skittle = (x, y, z) => pins.at(x, y, z, () => { pins.lathe('matter', C.cream, [[0, 0], [0.34, 0], [0.42, 0.35], [0.36, 0.75]], 0, 0, 8); pins.lathe('matter', C.orange, [[0.36, 0.75], [0.3, 0.95], [0.21, 1.15]], 0, 0, 8); pins.lathe('matter', C.cream, [[0.21, 1.15], [0.2, 1.3], [0.3, 1.5], [0.24, 1.75], [0, 1.85]], 0, 0, 8); });
      const fence = P => { let last = null; P.forEach((p, i) => { const d = last ? Math.hypot(p[0] - last[0], p[2] - last[2]) : 1e9; if (d < 4.5 && i < P.length - 1) return; if (d < 1) return; skittle(...p); if (last) for (const y of [0.55, 1.2]) { const m = [(p[0] + last[0]) / 2, (p[1] + last[1]) / 2 + y - 0.13, (p[2] + last[2]) / 2]; pins.tube('cloth', C.burnt, [[last[0], last[1] + y, last[2]], m, [p[0], p[1] + y, p[2]]], 0.07, 4); } last = p; }); };
      const drawn = []; // the ends of the open floor already fenced from the other stretch of the lap
      for (const sd of [-1, 1]) { let run = [], roll = []; const close = () => { if (run.length > 1) { fence(run); drawn.push(...run); } run = []; if (roll.length > 1) pins.tube('cloth', C.mustard, roll, 0.42, 7); roll = []; };
        for (let i = 0; i <= N; i++) { const s = S[i % N], l = L[i % N], e = roadEdge(s, sd) - 0.1, p = [s.x - s.tz * sd * e, s.y, s.z + s.tx * sd * e]; if (l.y === null || i === N) { close(); continue; }
          if (l.top) { if (run.length) close(); roll.push([p[0], s.y + 0.3, p[2]]); continue; } if (roll.length) close();
          const own = Math.min(...S.map((q, j) => Math.abs(q.y - s.y) < 4 && Math.abs((j - i + N * 1.5) % N - N / 2) > 3 ? Math.hypot(q.x - p[0], q.z - p[2]) : 1e9)) > e - 1; // beyond the centre of a bend, the edge of a sample belongs to another one
          if (!own || reach(s, sd * e) < e - 0.01 || drawn.some(q => Math.abs(q[1] - p[1]) < 1 && Math.hypot(q[0] - p[0], q[2] - p[2]) < 3.5)) { if (!own) continue; close(); continue; } p[1] -= SINK * K; run.push(p); } }
      for (const b of SOLID.filter(b => b.kind === 'gate')) { const [x, z, hx, hz, , y] = b.o, n = Math.max(2, Math.round(2 * Math.max(hx, hz) / 4.5)); fence(Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return [x + (hx > hz ? hx * t : 0), y - SINK * K, z + (hx > hz ? 0 : hz * t)]; })); }
      for (const [z, g] of Object.entries(pins.done())) { const m = new THREE.Mesh(g, SKIN[z]); m.userData.keep = 1; m.receiveShadow = true; h.scene.add(m); }

      // ---------- the way: cards on the outside of the bends, against the first thing that stands there ----------
      const cards = [0, 1].map(f => h.mat('signRoomba', { emis: 1 }, f)); let gone = 0;
      for (let i = 0; i < N; i++) { const s = S[i], k = Math.abs(s.k); if (gone-- > 0 || k < 0.02 || L[i].y === null) continue; const sd = s.k > 0 ? -1 : 1, e = Math.min(reach(s, sd * 70), roadEdge(s, sd)) - 0.7; if (e < s.a) continue; gone = 12; const m = h.pose('chevron', cards[s.k > 0 ? 0 : 1], h.scene, [s.x - s.tz * sd * e, s.y + 3.1, s.z + s.tx * sd * e]); m.lookAt(s.x, s.y + 3.1, s.z); m.scale.setScalar(1 + Math.max(0, e - s.a) / 45); const back = h.pose('chevron', wood, h.scene, [m.position.x - s.tz * sd * 0.08, m.position.y, m.position.z + s.tx * sd * 0.08]); back.quaternion.copy(m.quaternion); back.scale.copy(m.scale);
        for (const u of [-1.7, 1.7]) h.box(0.16, 3.2, 0.16, wood, m.position.x + s.tx * u, s.y + 1.6, m.position.z + s.tz * u); }
      return ROOMBA.life(h, { SKIN, kit, C, K, UP });
    },
  });
})();
