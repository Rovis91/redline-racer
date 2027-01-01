// Scenery placement for "roomba" (Roomba Rush): the villa of 1973 on two floors, room by room. The shapes are in shapes-roomba*.js, the materials in skin-roomba.js.
// The plan itself (rooms, walls, furniture, open floor) is in plan-roomba.js, in metres of the villa.
(function () {
  const { roadEdge } = window; /* sim.js */ const { K, UP, SLAB, ROOF, WIDTH, DEEP, OVER, PIT, FURNITURE, ON, WALLS, FLOORS, STAIRS, RAILS } = VILLA_ROOMBA;
  Object.assign(SCENERY, {
    roomba(h) {
      const { THREE, S, N } = h, { C, kit, sculpt } = ROOMBA, SKIN = SKIN_ROOMBA(h), made = new Map(); h.scene.userData.skin = SKIN;
      const lay = (o, x, y, z, turn = 0, name, shade = 1) => { for (const [zn, g] of Object.entries(o)) { if (name) Object.assign(g.userData, { shape: name, zone: zn }); const m = new THREE.Mesh(g, SKIN[zn]); m.position.set(x * K, y * K, -z * K); m.rotation.y = turn * Math.PI / 2; m.castShadow = !!shade && !!g.userData.shadows; m.receiveShadow = zn !== 'lit'; h.scene.add(m); } };
      const put = (shape, x, z, y, turn, ...a) => { const name = shape + 'Roomba', key = name + JSON.stringify(a); if (!made.has(key)) made.set(key, SHAPES[name](...a)); lay(made.get(key), x, y, z, turn, name); };

      h.scene.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count === 2 * (N + 1)) o.visible = false; }); // the engine's guardrail, down to nothing (th.wallH: 0), would still draw a white thread on the floor along the limits

      // ---------- floors, ceilings, slab ----------
      const SINK = 0.006, flat = kit({ dim: 1 }), low = kit({ foot: 0.3, dim: 0.7 }), up = kit({ foot: 0.3, dim: 0.7 }), bay = kit({ dim: 1 }); // the floors lie 12 cm of the game under the road: no flicker between the two. low, up: what stands on each floor, its shade starts from there
      const level = (z, c, y, x0, z0, x1, z1, down) => down ? flat.quad(z, c, [x0, y, -z0], [x0, y, -z1], [x1, y, -z1], [x1, y, -z0]) : flat.quad(z, c, [x0, y, -z0], [x1, y, -z0], [x1, y, -z1], [x0, y, -z1]);
      for (const [y, x0, z0, x1, z1, zone, c] of FLOORS) { level(zone, c, y - SINK, x0, z0, x1, z1); if (y > 0) { level('ceiling', C.white, UP - SLAB, x0, z0, x1, z1, 1); flat.box('wood', C.walnut, x1 - x0, SLAB - 0.03, z1 - z0, (x0 + x1) / 2, UP - SLAB + 0.01, -(z0 + z1) / 2); } }
      flat.box('matter', C.orange, 16.4, 0.05, 0.03, WIDTH / 2, UP - 0.12, -8.985); // the edge of the gallery
      const [px0, pz0, px1, pz1, py] = PIT; for (const [a, b, c, d] of [[px0, pz0, px0, pz1], [px0, pz1, px1, pz1], [px1, pz1, px1, pz0], [px1, pz0, px0, pz0]]) flat.quad('carpet', 0xb85a24, [a, py - SINK, -b], [c, py - SINK, -d], [c, -SINK, -d], [a, -SINK, -b]);
      level('wood', 0xb07a4c, ROOF, 0, 0, WIDTH, OVER, 1); for (let i = 1; i < 16; i++) flat.box('wood', C.walnut, 0.12, 0.2, OVER, WIDTH * i / 16, ROOF - 0.2, -OVER / 2); // the roof only faces down and casts no shadow: the sun of the afternoon still reaches the rooms

      // ---------- walls: each face takes the paper of the room it looks into, a skirting board, a moulding ----------
      const roomAt = (x, z, y) => FLOORS.find(([f, x0, z0, x1, z1]) => (y > UP - 0.1 ? f > 1 : f < 1) && x > x0 && x < x1 && z > z0 && z < z1), cutX = [...new Set(FLOORS.flatMap(f => [f[1], f[3]]))], cutZ = [...new Set(FLOORS.flatMap(f => [f[2], f[4]]))];
      const face = (k, zone, c, along, a, b, at, sd, y0, y1, out = 0) => { const p = (t, y) => along ? [t, y, -(at + sd * out)] : [at + sd * out, y, -t], flip = along ? sd > 0 : sd < 0; flip ? k.quad(zone, c, p(b, y0), p(a, y0), p(a, y1), p(b, y1)) : k.quad(zone, c, p(a, y0), p(b, y0), p(b, y1), p(a, y1)); };
      const joinery = [], leaf = (name, W, H, x0, z0, x1, z1, y, ht, t, sd) => { const along = z0 === z1; joinery.push([name, (x0 + x1) / 2 + (along ? 0 : sd * t / 2), y, -(z0 + z1) / 2 - (along ? sd * t / 2 : 0), { ry: along ? (sd > 0 ? Math.PI : 0) : sd * Math.PI / 2, s: [Math.hypot(x1 - x0, z1 - z0) / W, ht / H, 1] }]); }; // the doors and the steps, sculpted
      for (const [x0, z0, x1, z1, y, ht, t, door] of WALLS) { if (door) { if (z0 === DEEP) leaf('frontDoor', 1.8, 2.3, x0, z0, x1, z1, y, UP - SLAB, t, -1); else for (const sd of [-1, 1]) leaf('door', 1, 2.5, x0, z0, x1, z1, y, ht, t, sd); continue; }
        const along = z0 === z1, A = along ? x0 : z0, B = along ? x1 : z1, mid = along ? z0 : x0, cuts = [A, ...(along ? cutX : cutZ).filter(q => q > A && q < B).sort((p, q) => p - q), B], top = y + ht;
        for (const sd of [-1, 1]) for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, side = mid + sd * 0.3, look = q => roomAt(along ? m : side, along ? side : m, q), at = mid + sd * t / 2, g = look(0), u = look(UP); if (!g && !u) continue;
          for (const [r, lo, hi, k, f] of [...(g && y < 2 ? [[g, 0, u ? Math.min(top, UP - SLAB) : top, low, 0]] : []), ...(u && top > 3 ? [[u, Math.max(y, UP), top, up, UP]] : [])]) { const [zone, c] = [r[7], r[8]]; if (hi - lo < 0.1) continue;
            face(k, zone, c, along, a, b, at, sd, lo - f, Math.min(lo + 0.35, hi) - f); face(k, zone, c, along, a, b, at, sd, Math.min(lo + 0.35, hi) - f, hi - f);
            for (const [h0, h1, o, q] of [[0, 0.13, 0.02, C.dark], [hi - lo - 0.07, hi - lo, 0.02, C.walnut]]) { face(k, 'wood', q, along, a, b, at, sd, lo - f + h0, lo - f + h1, o); const e = [at, at + sd * o].sort((p, q) => p - q); if (h0 === 0) along ? k.quad('wood', q, [a, h1, -e[0]], [b, h1, -e[0]], [b, h1, -e[1]], [a, h1, -e[1]]) : k.quad('wood', q, [e[0], h1, -a], [e[1], h1, -a], [e[1], h1, -b], [e[0], h1, -b]); } } }
        if (y < 2 && top < UP) { const e = t / 2 + 0.02, [ax, bx, az, bz] = along ? [A, B, mid - e, mid + e] : [mid - e, mid + e, A, B]; low.quad('wood', C.walnut, [ax, top, -az], [bx, top, -az], [bx, top, -bz], [ax, top, -bz]); } // the top of a wall of the ground floor shows from the stairs, beside the slab
        if (t < 0.15) { const k = y ? up : low; for (const e of [A, B]) k.box('wood', C.walnut, along ? 0.09 : t + 0.05, ht, along ? t + 0.05 : 0.09, along ? e : mid, 0, -(along ? mid : e)); } } // jambs

      // ---------- the bay window, the balustrades, the stairs for people ----------
      for (const [ht, d, y] of [[0.62, 0.2, -0.4], [0.35, 0.2, ROOF - 0.35], [0.1, 0.14, UP - 0.1]]) bay.box('wood', C.walnut, WIDTH, ht, d, WIDTH / 2, y, 0); for (let i = 0; i <= 8; i++) bay.box('wood', C.walnut, 0.14, ROOF, 0.16, WIDTH * i / 8, 0, 0);
      const rail = (x0, z0, x1, z1, y0 = 0, y1 = 0) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2), P = (t, y) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + y, -(z0 + (z1 - z0) * t)]; up.tube('wood', C.walnut, [P(0, 0.9), P(1, 0.9)], 0.04, 6); up.tube('chrome', C.white, [P(0, 0.14), P(1, 0.14)], 0.016, 4); for (let i = 0; i <= n; i++) up.tube('chrome', C.white, [P(i / n, -0.1), P(i / n, 0.9)], 0.02, 5);
        for (let i = 0; i < n; i++) { const a = (i + 0.08) / n, b = (i + 0.92) / n; for (const s of [0, 1]) { const q = [P(a, 0.2), P(b, 0.2), P(b, 0.8), P(a, 0.8)]; if (s) q.reverse(); up.quad('glass', C.amber, ...q); } } }; // smoked panes
      for (const r of RAILS) rail(...r);
      for (const [x, w] of STAIRS) for (let i = 0; i < 16; i++) { const r = UP / 17, z = -(10.115 + 0.27 * i); if (i) low.box('stone', C.cream, w, r * i, 0.27, x, 0, z); joinery.push(['step', x, r * i, z, { s: [w / 1.8, 1, 1], c1: i & 1 ? C.burnt : C.orange }]); }
      lay(sculpt(add => joinery.forEach(a => add(...a))), 0, 0, 0, 0, '', 0);

      // ---------- the painted bands of the two stairwells: they climb along the wall with the road ----------
      for (const [wall, sd] of [[WIDTH - 0.09, -1], [0.09, 1]]) { const run = S.filter(s => Math.abs(s.x / K - wall) < 1.7 && -s.z / K > 1 && -s.z / K < 16 && s.y < UP * K + 1).sort((a, b) => b.z - a.z); run.unshift({ y: run[0].y, z: -0.2 * K }); run.push({ y: run[run.length - 1].y, z: -(OVER - 0.1) * K });
        for (let i = 0; i < run.length - 1; i++) { const [p, q] = [run[i], run[i + 1]]; [[0.5, C.burnt], [0.72, C.orange], [0.94, C.mustard]].forEach(([o, c]) => { const P = (s, d) => [wall + sd * 0.02, s.y / K + o + d, s.z / K], f = [P(p, 0), P(q, 0), P(q, 0.17), P(p, 0.17)]; flat.quad('matter', c, ...(sd > 0 ? f : [f[1], f[0], f[3], f[2]])); }); } }

      lay(flat.done(), 0, 0, 0, 0, '', 0); lay(low.done(), 0, 0, 0, 0, '', 0); lay(up.done(), 0, UP, 0, 0, '', 0); lay(bay.done(), 0, 0, 0); // the walls cast no shadow: only the furniture and the frame of the bay draw on the floor
      ROOMBA.garden(h, { kit, C, put, lay });

      // ---------- furniture ----------
      for (const [shape, x, z, y, w, d, ht, turn, , ...a] of FURNITURE) if (shape) Math.round(turn) & 1 ? put(shape, x, z, y, turn, d, ht, w, ...a) : put(shape, x, z, y, turn, w, ht, d, ...a);
      for (const [shape, x0, z0, x1, z1, y, d, ht, ...a] of VILLA_ROOMBA.EDGES) put(shape, (x0 + x1) / 2, (z0 + z1) / 2, y, Math.atan2(z1 - z0, x1 - x0) / (Math.PI / 2), Math.hypot(x1 - x0, z1 - z0), ht, d, ...a);
      for (const [shape, x, z, y, turn, ...a] of ON) put(shape, x, z, y, turn, ...a);

      // ---------- what one drives on: the floor itself ----------
      // No road on the flat: the cars drive on the carpet, the parquet, the bed. The changes of level belong to the house (LEVELS of the plan); only the two long ramps, the cat's own beside the stairs, have something laid on them: sisal between two boards, battens across for its claws, and its burrow underneath
      const { lies, GATES, LEVELS, heightOf, levelAt } = VILLA_ROOMBA, L = S.map(lies), Y = s => s.y / K;
      const wood = h.mat('woodRoomba', { c: C.walnut, side: THREE.DoubleSide }), runner = h.mat('runnerRoomba', { side: THREE.DoubleSide }, ...h.TH.road), skirting = h.mat('skirtingRoomba', { side: THREE.DoubleSide });
      const slopes = []; for (let i = 0; i < N; i++) if (L[i].y === null && L[(i - 1 + N) % N].y !== null) { let n = 0; while (L[(i + n) % N].y === null) n++; slopes.push([i, n]); }
      for (const [i, n] of slopes) { const l = Array.from({ length: n }, (_, k) => S[(i + k) % N]), i0 = (i - 3 + N) % N, c = n + 6, down = s => Math.min(-0.1, (Y(s) > UP - 0.02 ? UP : 0) * K - s.y); // three samples of flat at each end; closed down to the floor on both sides, like the string of a staircase
        h.ribbon(i0, c, s => -s.a, 0.02, s => s.a, 0.02, runner, 32); h.ribbon(i0, c, s => -s.a, down, s => s.a, down, wood);
        const inner = l.findIndex(s => s.x < 9 * K && s.z > -4.95 * K); // before the last bend the inside of the ramp has no skirting board at its foot: one cuts the corner there
        for (const sd of [-1, 1]) { const o = s => sd * s.a, low = s => Math.max(-2, down(s)), m = sd < 0 && inner > 0 ? inner + 3 : c; h.ribbon(i0, m, o, 1.1, o, low, skirting); h.ribbon(i0, m, o, low, o, down, wood, 12); }
        const rods = kit({ k: 1, foot: 0.01 }); l.forEach((s, k) => { if (k % 3) return; const p = d => [s.x - s.tz * d, s.y + 0.1, s.z + s.tx * d]; rods.tube('matter', C.walnut, [p(-s.a + 0.4), p(s.a - 0.4)], 0.2, 5); });
          for (const s of l) for (const [z, r] of [[6.75, 0.1], [7.6, 0.17], [8.6, 0.21], [9.55, 0.21]]) if (Math.abs(-s.z / K - z) < 0.026 && Y(s) > r * 2 + 0.06) { const sd = s.x > 11 * K ? -1 : 1; rods.at(s.x + sd * (s.a + 0.03), (r + 0.05) * K, s.z, () => { rods.dial('matter', C.mustard, (r + 0.03) * K, 0, 0, 0, 0.05, 20); rods.dial('matter', C.black, r * K, 0, 0, 0.05, 0.05, 20); }, { ry: sd * Math.PI / 2 }); } for (const [z, g] of Object.entries(rods.done())) h.scene.add(new THREE.Mesh(g, SKIN[z])); }

      // ---------- the levels: a floor in strips that follows the road over it, walnut sides, a skirting board where a wall stands ----------
      { const k = kit({ dim: 1 }), STRIP = 0.1, cuts = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
        for (const l of LEVELS) { const [x0, z0, x1, z1, foot, zone, c, ...runs] = l, on = S.filter(s => { const x = s.x / K, z = -s.z / K; return (s.y > 50) === foot > 1 && x >= x0 && x <= x1 && z >= z0 && z <= z1; });
          const road = runs.map(r => { const t = s => r[0] === 'x' ? s.x / K : -s.z / K, lo = Math.min(r[1], r[3]), hi = Math.max(r[1], r[3]); return on.filter(s => t(s) >= lo && t(s) <= hi && Math.abs(heightOf([...l.slice(0, 7), r], s.x / K, -s.z / K) - Y(s)) < 0.05).map(s => [t(s), Y(s) - heightOf([...l.slice(0, 7), r], s.x / K, -s.z / K)]).sort((a, b) => a[0] - b[0]); });
          const H = (x, z) => { let v = heightOf(l, x, z); runs.forEach((r, q) => { const t = r[0] === 'x' ? x : z, R = road[q], i = R.findIndex(p => p[0] >= t); if (i > 0 && Math.abs(heightOf([...l.slice(0, 7), r], x, z) - v) < 1e-6) v += R[i - 1][1] + (R[i][1] - R[i - 1][1]) * (t - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); }); return v - SINK - (runs.length ? 0 : SINK); };
          const axis = a => runs.some(r => r[0] === a), X = cuts(x0, x1, axis('x') ? STRIP : 9), Z = cuts(z0, z1, axis('z') ? STRIP : 9), P = (x, z, y = H(x, z)) => [x, y, -z];
          for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) k.quad(zone, c, P(X[i], Z[j]), P(X[i + 1], Z[j]), P(X[i + 1], Z[j + 1]), P(X[i], Z[j + 1]));
          const rim = (ax, az, bx, bz, ox, oz) => { const mx = (ax + bx) / 2, mz = (az + bz) / 2, wall = foot > 1 && WALLS.some(([p, q, u, v, y, ht, , door]) => { const a = p === u ? 0.12 : 0, b = q === v ? 0.12 : 0; return !door && y + ht > 3 && mx + ox * 0.07 > Math.min(p, u) - a && mx + ox * 0.07 < Math.max(p, u) + a && mz + oz * 0.07 > Math.min(q, v) - b && mz + oz * 0.07 < Math.max(q, v) + b; }), lo = wall ? 0 : foot - H(mx, mz);
            if (!wall) { if (!levelAt(mx + ox * 0.05, mz + oz * 0.05, foot > 1)) k.quad('wood', C.walnut, P(ax, az, foot - SINK), P(bx, bz, foot - SINK), P(bx, bz), P(ax, az)); return; }
            const e = 0.02, A = [ax - ox * e, az - oz * e], B = [bx - ox * e, bz - oz * e], up = 0.13; k.quad('wood', C.dark, P(...B, H(bx, bz)), P(...A, H(ax, az)), P(...A, H(ax, az) + up), P(...B, H(bx, bz) + up)); k.quad('wood', C.dark, P(...B, H(bx, bz) + up), P(...A, H(ax, az) + up), P(ax, az, H(ax, az) + up), P(bx, bz, H(bx, bz) + up)); };
          for (let i = 0; i < X.length - 1; i++) for (const p of cuts(X[i], X[i + 1], 0.1).slice(1).map((b, n, a) => [n ? a[n - 1] : X[i], b])) { rim(p[0], z0, p[1], z0, 0, -1); rim(p[1], z1, p[0], z1, 0, 1); }
          for (let j = 0; j < Z.length - 1; j++) for (const p of cuts(Z[j], Z[j + 1], 0.1).slice(1).map((b, n, a) => [n ? a[n - 1] : Z[j], b])) { rim(x0, p[1], x0, p[0], -1, 0); rim(x1, p[0], x1, p[1], 1, 0); } }
        lay(k.done(), 0, 0, 0, 0, '', 0); }

      // ---------- thresholds: a bar of walnut wherever two different floors meet ----------
      { const k = kit({ dim: 1 }), T = 0.03; FLOORS.forEach((a, i) => FLOORS.slice(i + 1).forEach(b => { if (a[0] !== b[0] || a[5] === b[5] && a[6] === b[6]) return; for (const [u, v] of [[a, b], [b, a]]) {
          if (u[3] === v[1]) { const z0 = Math.max(u[2], v[2]), z1 = Math.min(u[4], v[4]); if (z1 > z0) k.box('wood', C.walnut, 2 * T, 0.006, z1 - z0, u[3], a[0] - SINK, -(z0 + z1) / 2); }
          if (u[4] === v[2]) { const x0 = Math.max(u[1], v[1]), x1 = Math.min(u[3], v[3]); if (x1 > x0) k.box('wood', C.walnut, x1 - x0, 0.006, 2 * T, (x0 + x1) / 2, a[0] - SINK, -u[4]); } } })); lay(k.done(), 0, 0, 0, 0, '', 0); }

      // ---------- the limits of the open floor: walls and furniture (EDGES of the plan). Skittles and a woollen yarn only at GATES; along the drop of the dance floor, a bolster ----------
      const pins = kit({ k: 1, foot: 0.8 }), SILL = 0.45; // SILL: the skittles stand on a bar of walnut: two floors never meet under a mere thread
      const stood = [], skittle = (x, y, z) => stood.push([x / K, y / K, z / K]);
      const fence = P => { let last = null; P.forEach((p, i) => { const d = last ? Math.hypot(p[0] - last[0], p[2] - last[2]) : 1e9; if (d < 4.5 && i < P.length - 1) return; if (d < 1) return; skittle(...p); if (last) for (const y of [0.55, 1.2]) { const m = [(p[0] + last[0]) / 2, (p[1] + last[1]) / 2 + y - 0.13, (p[2] + last[2]) / 2]; pins.tube('cloth', C.burnt, [[last[0], last[1] + y, last[2]], m, [p[0], p[1] + y, p[2]]], 0.07, 4); } last = p; }); };
      for (const roll of [[[6.9, 12.8], [6.9, 16.2], [4.75, 16.2], [4.75, 17.2]]]) pins.tube('cloth', C.burgundy, roll.map(([x, z]) => [x * K, (UP + VILLA_ROOMBA.LIFT) * K + 0.4, -z * K]), 0.6, 8);
      for (const [y, x0, z0, x1, z1] of GATES) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) * K / 4.5); fence(Array.from({ length: n + 1 }, (_, i) => [(x0 + (x1 - x0) * i / n) * K, (y - SINK) * K + SILL, -(z0 + (z1 - z0) * i / n) * K])); pins.at((x0 + x1) / 2 * K, (y - SINK) * K, -(z0 + z1) / 2 * K, () => pins.box('wood', C.walnut, Math.hypot(x1 - x0, z1 - z0) * K + 1.4, SILL, 1.4), { ry: Math.atan2(z1 - z0, x1 - x0) }); }
      for (const [z, g] of [pins.done(), sculpt(add => stood.forEach(p => add('skittle', ...p)))].flatMap(Object.entries)) { const m = new THREE.Mesh(g, SKIN[z]); m.userData.keep = 1; m.receiveShadow = true; h.scene.add(m); }

      // ---------- the way: a card only where the room is so open that nothing says which way it goes: leaving the dining table, in front of the foot of the east ramp, and on the landing at its top ----------
      for (const [x, z, y, look, left] of [[19.06, 6.1, 0, -Math.PI / 2, 1], [21.4, 0.3, 0, Math.PI, 1], [22.45, 18.8, UP, 0, 1]]) { const c = Math.cos(look), q = Math.sin(look), P = (u, w) => [x * K + u * c + w * q, -z * K - u * q + w * c]; for (const [m, w] of [[h.mat('signRoomba', { emis: 1 }, left), 0.08], [wood, 0]]) { const [X, Z] = P(0, w), o = h.pose('chevron', m, h.scene, [X, y * K + 11, Z]); o.rotation.y = look; o.scale.setScalar(1.8); } for (const u of [-2.6, 2.6]) { const [X, Z] = P(u, -0.05); h.box(0.2, 11, 0.2, wood, X, y * K + 5.5, Z); } }
      return ROOMBA.life(h, { SKIN, kit, C, K, UP });
    },
  });
})();
