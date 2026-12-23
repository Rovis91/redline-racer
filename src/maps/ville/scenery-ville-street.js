// The upper street of "ville": pavement on both sides of the expressway, a front of shops with flats above, furniture and passers-by, and a few gaps where the lower city opens. Nothing stands nearer than 1.5 m behind the wall.
(function () {
  const { pt, edgePt } = PLACERS, UP = 0.45; // the pavement stands 0.45 m above the road, so that it shows over the wall
  VILLE.UP = UP;
  VILLE.street = ctx => {
    const { h, rnd, MAT, put, TAKEN, free, dir } = ctx, { S, N, W, T, ribbon, emis } = h, A = T.t1 + 3, B = N + T.t0 - 6, M0 = pt(h, 13), M1 = pt(h, 16) - 10, at = i => S[(i + N) % N]; // open road: samples A to B, past the line
    // gaps in the front, [first sample, last sample, side]: a railing, trees and benches, the towers behind. The robot of the big bend stands in the longest one, the cat in the one after the tunnel
    const GAPS = [[N + 62, N + 84, -1], [N + 122, N + 142, 1], [N + 188, N + 204, -1], [N + 276, N + 344, -1], [N + 372, N + 392, 1], [1098, 1114, 1], [849, 894, -1]], inGap = (i, sd) => GAPS.find(g => g[2] === sd && i >= g[0] && i <= g[1]), market = i => i >= M0 - 2 && i <= M1 + 2, F = i => W + (market(i % N) ? 15 : 8); // F = distance of the shop fronts from the axis
    for (const sd of [-1, 1]) { ribbon(A, B - A, sd * (W + 0.3), UP, sd * (W + 8), UP, MAT.pavement, 32); ribbon(A, B - A, sd * (W + 0.3), UP, sd * (W + 0.3), -2, h.concrete); ribbon(A, B - A, sd * (W + 8), UP, sd * (W + 8), -3, h.concrete); ribbon(M0 - 2, M1 - M0 + 4, sd * (W + 8), UP, sd * (W + 15), UP, MAT.pavement, 32); ribbon(M0 - 2, M1 - M0 + 4, sd * (W + 15), UP, sd * (W + 15), -3, h.concrete); }
    // point of the front line of side sd at fractional sample u
    const front = (u, sd, off) => { const i = Math.floor(u), t = u - i, p = at(i), q = at(i + 1), [x0, z0] = edgePt(p, sd, off), [x1, z1] = edgePt(q, sd, off); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, p.y + (q.y - p.y) * t]; };
    const TINT = [0xffa040, 0xa0e0ff, 0xff50c0, 0xf0ff80, 0xff40d0, 0xff9030, 0xffd040, 0, 0x60b0ff, 0xffb0d0, 0xffd090, 0x80f0ff, 0xff90c0, 0xffd890, 0xff80a0, 0], TOPS = [0xd04050, 0xf0d040, 0x3a6ad0, 0xf0ece4, 0x2a2838, 0x30a080], RAIN = [0xc8e8ff, 0xff5a7a, 0xfcee0a, 0x7ae0ff, 0xf4f0f8];
    for (const sd of [-1, 1]) { let u = A + 1, last = -1, lit = 0;
      while (u < B - 5) { const g = inGap(u, sd); if (g) { u = g[1] + 0.5; continue; }
        const off = F(Math.floor(u)), slope = Math.abs(at(Math.floor(u)).sl), p = front(u, sd, off), sizes = slope > 0.03 || rnd() < 0.55 ? [[8, 12], [8, 8]] : [[16, 13], [8, 12], [8, 8]]; let done = 0;
        for (const [w, d] of sizes) { let v = u; while (v < u + 16) { const q = front(v, sd, off); if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= w) break; v += 0.1; } if (v > B - 4 || inGap(v, sd) || F(Math.floor(v)) !== off) continue;
          const q = front(v, sd, off), ry = Math.atan2((q[1] - p[1]) * sd, -(q[0] - p[0]) * sd), ax = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), nx = Math.sin(ax) * -sd, nz = Math.cos(ax) * -sd, cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2; // (nx, nz) towards the road
          const r = [cx - nx * d / 2, cz - nz * d / 2, w / 2 - 0.15, d / 2 - 0.15, ax]; if (!free(r, 5)) continue; TAKEN.push(r);
          const shops = Array.from({ length: w / 8 }, () => { let k; do k = rnd() * 16 | 0; while (k === last || (k === 7 || k === 15) && last > 15); last = k; return k; }), n = (rnd() < 0.18 ? 1 : 2 + (rnd() * rnd() * 5 | 0)) + (w > 8 && rnd() < 0.4 ? 1 : 0), y = Math.max(p[2], q[2]) + UP + 0.02;
          const parts = put('streetBuildingVille', cx, y, cz, Math.atan2(nx, nz), 1, w, n, d, 1 + rnd() * 9000 | 0, shops, rnd() * 3 | 0); parts[0].castShadow = true;
          const k = shops[0], i = Math.round((u + v) / 2) % N; if (TINT[k] && u - lit > 11) { lit = u; const [x, z] = edgePt(S[i], sd, W + 4.5); emis(i, x, S[i].y + 3, z, TINT[k], 13, 1.5); } // the shop window lights the pavement and the edge of the road
          u = v + (rnd() < 0.2 ? 0.9 : 0.05); done = 1; break; }
        if (!done) u += 1; } }
    // furniture and people, group by group along the pavement; W + 1.9 to W + 3 beside the kerb, W + 6.4 against the fronts
    const set = (label, i, sd, off, { ry = 0, s = 1, y = 0, a = [] } = {}) => { const p = at(i), [x, z] = edgePt(p, sd, off); return put(label, x, p.y + UP + y, z, dir(p, sd) + ry, s, ...a); }; VILLE.set = set;
    const someone = (i, sd, off, pose = rnd() * 3 | 0) => set('passerVille', i, sd, off, { ry: (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.9, a: [pose, TOPS[rnd() * 6 | 0], pose === 2 ? RAIN[rnd() * 5 | 0] : 0], y: 0.01 }); VILLE.someone = someone;
    const GROUPS = [
      (i, sd) => { const n = 2 + (rnd() * 2 | 0); for (let k = 0; k < n; k++) set('vendingVille', i, sd, W + 7, { a: [rnd() * 8 | 0] }).forEach(m => { const s = at(i); m.position.x += s.tx * k * 1.25; m.position.z += s.tz * k * 1.25; }); someone(i + 1, sd, W + 5, 1); }, // vending machines, someone reading a phone
      (i, sd) => { for (let k = 0; k < 3; k++) set('scooterVille', i, sd, W + 3.1, { ry: -sd * 1.9 + (rnd() - 0.5) * 0.2, a: [[0xe02638, 0xf0ece4, 0x20a0a8, 0xf0c020][rnd() * 4 | 0]] }).forEach(m => { const s = at(i); m.position.x += s.tx * k * 0.95; m.position.z += s.tz * k * 0.95; }); set('boardVille', i + 2, sd, W + 5.8, { ry: 0.5, a: [rnd() * 16 | 0] }); }, // scooters in a row
      (i, sd) => { set('planterVille', i, sd, W + 3.2); set('cherryVille', i, sd, W + 3.2, { y: 0.55, ry: rnd() * 6, s: 0.9 + rnd() * 0.25, a: [rnd() * 2 | 0] }); if (rnd() < 0.5) someone(i + 1, sd, W + 5); }, // cherry tree in its planter
      (i, sd) => { set('lampVille', i, sd, W + 2.2, { ry: Math.PI / 2, a: [rnd() < 0.7 ? 0xffc878 : 0xc8e8ff] }); someone(i + 1, sd, W + 4 + rnd() * 2, 2); someone(i + 1, sd, W + 5 + rnd(), 0); },
      (i, sd) => { set('cratesVille', i, sd, W + 7, { a: [rnd() * 4 | 0] }); set('boardVille', i + 1, sd, W + 5.6, { ry: -0.4, a: [rnd() * 16 | 0] }); someone(i + 2, sd, W + 5); },
      (i, sd) => { set('poleVille', i, sd, W + 2.3); someone(i + 1, sd, W + 4.5 + rnd() * 1.5); },
      (i, sd) => { set('busShelterVille', i, sd, W + 3.6, { a: [rnd() * 7 | 0] }); for (let k = 0; k < 3; k++) someone(i + k - 1, sd, W + 5 + rnd() * 1.2, k); }], ORDER = [3, 0, 2, 1, 5, 3, 2, 4, 3, 6, 2, 0, 5, 3, 1, 2, 4];
    for (const sd of [-1, 1]) { let k = sd > 0 ? 5 : 0; for (let i = A + 3; i < B - 4; i += 3 + (rnd() * 3 | 0)) { if (market(i % N) || inGap(i, sd) || ctx.keep.some(([a, b, q]) => (!q || q === sd) && i % N >= a && i % N <= b)) continue; GROUPS[ORDER[k++ % ORDER.length]](i, sd); } }
    for (const [a, b, sd] of GAPS) { for (let i = a + 1; i < b; i += 2) set('railingVille', i, sd, W + 7.6); // the railing follows the road, 4 m per 2 samples
      for (let i = a + 4, k = 0; i < b - 2; i += 5, k++) { if (ctx.keep.some(([p, q, d]) => d === sd && i % N >= p && i % N <= q)) continue; if (k % 3 !== 2) { set('planterVille', i, sd, W + 4.6); set('cherryVille', i, sd, W + 4.6, { y: 0.55, ry: i, a: [k % 2] }); } else set('lampVille', i, sd, W + 2.4, { ry: Math.PI / 2 }); if (k % 2) someone(i + 2, sd, W + 5.8, 1); } }
    // sewer grates at the edge of the carriageway: a dark plate, from which game.js sends up a steam plume tinted by the nearest neon
    const plate = h.mat('paint', { c: 0x0e0e12 }); for (let i = 40; i < N; i += 140) { if (h.zone(i, 30) > 0) continue; const s = S[i], sd = (i / 140 | 0) & 1 ? 1 : -1, [x, z] = edgePt(s, sd, W - 1.6); h.box(1.1, 0.05, 1.1, plate, x, s.y + 0.03, z); h.steam(x, s.y + 0.1, z); }
  };
})();
