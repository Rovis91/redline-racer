// Relief of "touge": the stretches where the road is cut into the mountain. The hillside rises behind a cut face: split rock, squared stones or a concrete grid.
(function () {
  const { near, inst } = PLACERS, edge = h => (s, sd, off) => PLACERS.edgePt(s, sd, off + roadEdge(s, sd) - h.W), ss = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  // [first sample, last sample, side, face, height of the face, height of the hill, (metres it keeps behind)]. The faces change along the lap, each stretch has its own
  const CUTS = [[172, 282, 1, 'rock', 6.5, 17], [334, 392, 1, 'grid', 6, 15], [600, 688, -1, 'stone', 5, 24, 110], [688, 762, -1, 'rock', 6.5, 26, 110],
    [1042, 1115, -1, 'grid', 6.5, 0], [1170, 1237, 1, 'rock', 6.5, 0], [1287, 1344, -1, 'stone', 5.5, 0], [1395, 1464, 1, 'rock', 6.5, 0], [1488, 1524, 1, 'stone', 3, 10]];
  const FIELDS = [[1617, 1731, 1, 0.24], [1617, 1731, -1, 0.02]]; // tea gardens: [first sample, last sample, side, slope]
  const SLOPES = [...FIELDS, [284, 322, 1, 0.44, 9, 1]]; // and the slope of the shrine: shorter fades, a flat terrace from 22 to 31 m from the axis
  const FOOT = 12; // metres from the axis to the foot of the face where the road is W wide: 4 m behind the guardrail
  // edge(h): the edgePt of the map, whose offsets are given for a road W wide and follow the wall of that side (M.wide in the hairpins, M.shoulder)
  window.TOUGE = { CUTS, FIELDS, FOOT, edge,
    // (d: the distance to the edge of the road, plus 6 m)
    // hollow(x, z, y) for terrain(): lowers the ground to the road in front of the face, raises it behind. Only where this stretch is the nearest road, so no other lane is ever covered
    relief: h => { const { S, N } = h, L = { 1: [], '-1': [] }; for (const c of CUTS) for (let i = c[0]; i <= c[1]; i++) L[c[2]][i % N] = [c, ss(Math.min(i - c[0], c[1] - i) / 12)];
      return (x, z, y) => { const n = near(h, x, z), s = S[n], side = (z - s.z) * s.tx - (x - s.x) * s.tz > 0 ? 1 : -1, d = Math.hypot(x - s.x, z - s.z) - roadEdge(s, side) + 6, l = L[side][n], f = SLOPES.find(f => f[2] === side && n > f[0] && n < f[1]); if (d > 200) return 0;
        if (f) return -(Math.max(0, Math.min(d, f[5] ? 22 : 48) - 12) + (f[5] ? Math.max(0, Math.min(d, 48) - 31) : 0)) * f[3] * ss(Math.min(n - f[0], f[1] - n) / (f[4] || 20)) * (1 - ss((d - 60) / 40)); if (!l) return 0;
        const [[, , , , ht, top, keep = 44], k] = l, y0 = s.y - 0.5; if (d < 18) return Math.max(0, y - y0); // flat verge up to the face (the grid of the ground is 7 m wide: 18 m keeps its slope behind the face)
        const up = d < 45 ? ht + 0.4 + Math.max(0, top - ht) * ss((d - 18) / 27) : Math.max(top, ht), r = up * k * (1 - ss((d - keep) / 40)); return y - Math.max(y, y0 + r); }; },
    cutAt: (i, side) => CUTS.find(c => c[2] === side && i >= c[0] - 3 && i <= c[1] + 3),
    // the faces. MAT: rock, kenchi, crete, beam, cap, steel, nature
    faces(h, g, MAT, put) { const { THREE, S, N } = h, edgePt = edge(h), at = j => S[(j + N) % N], rocks = [[], [], []], ribs = [], drains = [], ends = [], posts = [], rails = [];
      // a frame between samples a and b at `off` metres on side sd: middle, heading (local X away from the road), length
      const span = (a, b, sd, off) => { const [x0, z0] = edgePt(at(a), sd, off), [x1, z1] = edgePt(at(b), sd, off), m = at((a + b) / 2 | 0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; let ry = Math.atan2(x1 - x0, z1 - z0); if (Math.cos(ry) * (x - m.x) - Math.sin(ry) * (z - m.z) < 0) ry += Math.PI; return { x, z, y: (at(a).y + at(b).y) / 2, ry, l: Math.hypot(x1 - x0, z1 - z0) }; };
      // a continuous band along the road: profile = [[off, height above the road], ...] scaled in height by k(j); texture in metres
      const band = (a, b, sd, prof, k, mat, tile) => { const P = [], U = [], I = [], w = prof.length; let run = 0, last = null; for (let j = a, r = 0; j <= b; j += 2, r++) { const s = at(j), q = edgePt(s, sd, prof[0][0]); if (last) run += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q; let v = 0;
          prof.forEach(([off, y], c) => { const [x, z] = edgePt(s, sd, off); if (c) v += Math.hypot(off - prof[c - 1][0], y - prof[c - 1][1]); P.push(x, s.y - 0.6 + (y > 0 ? y * k(j) : y), z); U.push(run / tile, v / tile); if (r && c) { const e = r * w + c, A = e - w - 1, B = e - w, C = e - 1; I.push(A, B, C, B, e, C); } }); }
        let G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G = G.toNonIndexed(); G.computeVertexNormals(); const m = new THREE.Mesh(G, mat); h.scene.add(m); return m; };
      for (const [a, b, sd, kind, ht] of CUTS) { const k = j => 0.3 + 0.7 * ss(Math.min(j - a, b - j) / 10);
        if (kind === 'rock') for (let j = a, n = 0; j < b; n++) { const e = Math.min(b, j + 5), p = span(j, e, sd, FOOT + (n % 3) * 0.5), v = k((j + e) / 2) < 0.8 ? 2 : n * 7 % 2; rocks[v].push([p.x, p.y - 0.8, p.z, p.ry, 1.15, k((j + e) / 2) < 0.6 ? 0.7 : 0.95 + (n * 5 % 4) * 0.08, p.l / 9.3]); j = e; }
        else { for (const j of [a, b]) { const p = span(j, j + 1, sd, FOOT + 0.6); ends.push([p.x, p.y - 0.9, p.z, j, 1.25, 1.35, 1.5]); } // a boulder closes each end
          const batter = ht * 0.28, off = y => FOOT + 0.28 * y;
          band(a, b, sd, [[FOOT - 0.1, -2], [FOOT, 0], [off(ht), ht]], k, kind === 'stone' ? MAT.kenchi : MAT.crete, kind === 'stone' ? 4.5 : 8);
          band(a, b, sd, [[off(ht) - 0.18, ht - 0.05], [off(ht) - 0.18, ht + 0.4], [off(ht) + 0.9, ht + 0.4], [off(ht) + 0.9, ht - 1]], k, MAT.beam, 8); // coping
          band(a, b, sd, [[FOOT - 1, -0.4], [FOOT - 1, 0.35], [FOOT - 0.65, 0.35], [FOOT - 0.6, 0.02]], () => 1, MAT.beam, 8); // gutter at the foot
          if (kind === 'grid') { for (const y of [0.2, ht / 3, ht * 2 / 3]) band(a, b, sd, [[off(y) + 0.1, y - 0.22], [off(y) - 0.38, y - 0.2], [off(y) - 0.3, y + 0.22], [off(y) + 0.2, y + 0.24]], k, MAT.beam, 8);
            for (let j = a + 1; j < b; j += 1.5) { const i = Math.round(j), p = span(i, i + 1, sd, FOOT + batter / 2); ribs.push([p.x, p.y - 0.6 + ht * k(i) / 2, p.z, p.ry, 1, k(i), 1]); } }
          for (let j = a + 4, n = 0; j < b - 3; j += 3, n++) { const y = (kind === 'stone' ? [1.3, 3.1][n % 2] : ht * [1, 3][n % 2] / 6) * Math.min(1, ht / 5); if (k(j) < 0.95) continue; const p = span(j, j + 1, sd, off(y)); drains.push([p.x, p.y - 0.6 + y, p.z, p.ry]); } }
        if (kind !== 'stone') for (let j = a + 8; j + 2 <= b - 8; j += 2) { const p = span(j, j + 2, sd, FOOT + ht * 0.28 + (kind === 'rock' ? 3.4 : 0.5)), y = p.y - 0.4 + ht; if ((j - a) % 48 < 24) posts.push([p.x, y, p.z, p.ry, 1, 1, p.l / 4]); } } // rock-fall fence above the face, in lengths of 48 m
      put(h.geo('boulderTouge', 3.4, 2.4, 3, 1), MAT.nature, ends); rocks.forEach((l, v) => put(h.geo('ledgeTouge', v), MAT.rock, l)); put(h.geo('ribTouge', CUTS[1][4]), MAT.beam, ribs); PLACERS.insts(h, 'drainTouge', { pipe: MAT.beam, hole: MAT.dark, wet: MAT.dark }, drains); PLACERS.insts(h, 'fenceTouge', { steelMat: MAT.steel }, posts); },
  };
})();
