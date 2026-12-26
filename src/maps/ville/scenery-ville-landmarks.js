// Landmarks of "ville", placed before the street so that it leaves them their ground: night market behind its dragon gate, lucky cat at the tunnel exit, guardian robot in the big bend, elevated train, footbridges, tunnel mouth in a block of flats, tunnel fittings.
(function () {
  const { pt, edgePt } = PLACERS;
  VILLE.landmarks = ctx => {
    const { h, rnd, MAT, put, TAKEN, ticks, signMats, GROUND, dir } = ctx, { THREE, scene, S, N, W, T, box, emis } = h, UP = VILLE.UP, look = (x, z, s) => Math.atan2(-(s.z - z), s.x - x); // look: turns the front (+X) of a sculpted model towards sample s
    ctx.keep = []; const keep = (a, b, sd = 0) => ctx.keep.push([a, b, sd]); // samples where the street puts no furniture
    const claim = (x, z, w, d, ry) => TAKEN.push([x, z, w / 2, d / 2, ry]);
    keep(0, 3); keep(N - 3, N); // legs of the start gantry
    { // ---------- night market (points 13 to 16): dragon gate, two rows of stalls smoking, lanterns across the street ----------
      const i0 = pt(h, 13), i1 = pt(h, 16) - 10, s0 = S[i0 + 2]; let k = 0;
      put('marketGateVille', s0.x, s0.y, s0.z, h.across(s0), 1, W); put('dragonVille', s0.x, s0.y + 13.8, s0.z, h.across(s0) - Math.PI / 2, 1.5);
      box(2 * W - 1, 2.5, 0.4, h.mat('written', { emis: 1 }, 224, 40, '#2a0408', '#ffd05a', '夜市 MARCHE DE NUIT', 26), s0.x + s0.tx * -0.3, s0.y + 9.95, s0.z + s0.tz * -0.3).rotation.y = h.across(s0); // the sign between the two beams
      emis(i0 + 2, s0.x, s0.y + 6.5, s0.z, 0xffd05a, 18, 1.4); emis(i0, s0.x - s0.tx * 7, s0.y + 13, s0.z - s0.tz * 7, 0xffe0b0, 16, 1.8); // the sign lights the road under it, a spotlight the dragon
      for (let i = i0 + 6; i < i1 - 2; i += 3, k++) for (const sd of [-1, 1]) { if ((k + (sd > 0 ? 1 : 0)) % 5 === 4) continue; // gaps between the stalls
        const s = S[i], [x, z] = edgePt(s, sd, W + 6.6); put('marketStallVille', x, s.y + UP, z, dir(s, sd), 1, (k * 3 + (sd > 0 ? 1 : 0)) % 30); if (k % 4 === 1) h.steam(x, s.y + 2, z); }
      if (window.SOUND) SOUND.spots(h.M.id, [{ along: S.slice(i0 + 6, i1 - 2).filter((s, k) => k % 6 === 0).map(s => [s.x, s.y + 6, s.z]), sound: 'murmurEgee', r: 90, vol: 0.45 }, { p: { x: S[i0 + 6].x, y: S[i0 + 6].y + 6, z: S[i0 + 6].z }, hit: 'cheer', every: [4, 9], r: 110, vol: 0.8 }]); // the market's bustle, on both sides
      for (let i = i0 + 8, j = 0; i < i1 - 4; i += 12, j++) { const s = S[i], [x, z] = edgePt(s, j & 1 ? 1 : -1, W + 4.4); emis(i, x, s.y + 2.8, z, 0xff9a40, 14, 2.2); } // stoves and bulbs spill onto the pavement and the road edge: one side then the other
      for (let j = 0; j < 90; j++) { for (let q = 0; q < 4; q++) rnd(); const pose = rnd() * 3 | 0; if (rnd() >= 0.5) rnd(); rnd(); if (pose === 2) rnd(); } // the draws of the former crowd: without them the whole street after it moves
      // a cable every 7 samples between two masts, seven lanterns hanging with its sag; one line in three lights the street
      const L = [0xff2a30, 0xff2a30, 0xffb030, 0xff2a30, 0xff4a7a]; for (let i = i0 + 9, q = 0; i < i1; i += 7, q++) { const s = S[i], ry = h.across(s), sag = o => 7.7 - 0.9 * (1 - (o / (W + 2)) ** 2); for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, W + 2); box(0.22, 8.2, 0.22, MAT.mast, x, s.y + 3.9, z); }
        for (let j = 0; j < 8; j++) { const a = -(W + 2) + j / 8 * 2 * (W + 2), b = a + (W + 2) / 4, [x, z] = edgePt(s, 1, (a + b) / 2), m = box(Math.hypot(b - a, sag(b) - sag(a)) + 0.05, 0.1, 0.1, MAT.mast, x, s.y + (sag(a) + sag(b)) / 2, z); m.rotation.set(0, ry, Math.atan2(sag(b) - sag(a), b - a), 'YXZ'); }
        for (let j = 0; j < 7; j++) { const o = (j - 3) / 3 * (W - 1), [x, z] = edgePt(s, 1, o); put('lanternVille', x, s.y + sag(o) + 0.08, z, ry, 1, L[(j + q) % 5]); } if (q % 3 === 1) emis(i, s.x, s.y + 6.5, s.z, 0xff2a30, 18, 0.7); }
      // two food shops of the back row carry a giant octopus and a noodle bowl, seen from far through the bend
      for (const [i, sd, label, sc, shop] of [[974, -1, 'octopusVille', 1.75, 5], [1036, -1, 'bowlVille', 2.3, 0]]) { const s = S[i], [x, z] = edgePt(s, sd, W + 21.5), ry = dir(s, sd); claim(x, z, 16, 13, ry); const [fx, fz] = edgePt(s, sd, W + 15); put('streetBuildingVille', fx, s.y + UP + 0.2, fz, ry, 1, 16, 1, 13, 41, [shop, 10], 2); const [ox, oz] = edgePt(s, sd, W + 19.5); put(label, ox, s.y + UP + 8.1, oz, look(ox, oz, S[i - 32]), sc); emis(i, ...(([a, b]) => [a, s.y + 11, b])(edgePt(s, sd, W + 12)), 0xfff0d0, 18, 2); }
    }
    { // ---------- lucky cat, 11 m, on its plinth in the axis of the tunnel exit: it waves at the cars that come out ----------
      const i = 881, s = S[i], [x, z] = edgePt(s, -1, W + 13.5), e = S[T.t1 - 6], ry = look(x, z, e), y = s.y + 3.4, k = 3.3; claim(x, z, 14, 14, ry); keep(i - 5, i + 5, -1);
      put('plinthVille', x, y, z, ry, 1, 12, 12); put('catVille', x, y, z, ry, k);
      const g = new THREE.Group(), c = Math.cos(ry), sn = Math.sin(ry), px = 0.05 * k, pz = 0.72 * k; g.position.set(x + px * c + pz * sn, y + 1.75 * k, z - px * sn + pz * c); g.rotation.set(0, ry, 0, 'YXZ'); g.userData.dyn = 1; scene.add(g); for (const m of put('catPawVille', 0, 0, 0, 0, k)) g.add(m); ticks.push((dt, now) => { g.rotation.z = -0.25 - 0.45 * Math.abs(Math.sin(now * 0.0022)); });
      const [lx, lz] = edgePt(s, -1, W + 4); emis(i, lx, s.y + 8, lz, 0xfff0d8, 22, 2.4);
    }
    { // ---------- guardian robot in the longest gap of the big bend, on a plinth rising from the lower city; its visor and its baton light the pavement ----------
      const i = 324, s = S[i], [x, z] = edgePt(s, -1, W + 17), ry = look(x, z, S[i - 40]), y = s.y + 0.5; claim(x, z, 15, 17, ry); keep(i - 9, i + 6, -1); put('plinthVille', x, y, z, ry, 1, 13, 15); put('robotVille', x, y, z, ry, 1.15);
      const [lx, lz] = edgePt(S[i - 7], -1, W + 5); emis(i - 7, lx, y + 9, lz, 0xa8e8ff, 26, 2.6);
    }
    { // ---------- elevated train: a straight beam 17 m above the expressway, which it crosses twice (start straight and approach to the tunnel); a pier every 40 m, none near the road; four cars go by, then come back ----------
      const X = 372, Y = 23, Z0 = -520, Z1 = 760; claim(X, (Z0 + Z1) / 2, 7, Z1 - Z0, 0);
      for (let z = Z0; z < Z1; z += 40) { put('trainBeamVille', X, Y, z + 20, Math.PI / 2, 1, 40); if (S.every(s => Math.hypot(s.x - X, s.z - z) > W + 20)) put('trainPierVille', X, GROUND, z, Math.PI / 2, 1, Y - 1.8 - GROUND); }
      const cars = [0, 1, 2, 3].map(() => put('trainVille', X, Y + 0.85, 0, Math.PI / 2)), L = Z1 - Z0; cars.flat().forEach(m => { m.userData.dyn = 1; }); let u = 380, dirn = 1; const ear = { x: X, y: Y, z: 0 }, noise = { p: ear, sound: 'train', r: 260, vol: 0 }; if (window.SOUND) SOUND.spots(h.M.id, [noise]); ticks.push(dt => { ear.z = Z0 + u - 25; noise.vol = ear.z > Z0 && ear.z < Z1 ? 0.45 : 0; u += dirn * 26 * dt; if (u > L + 200 || u < -200) dirn = -dirn; cars.forEach((c, k) => { const z = Z0 + u - k * 16.4; c.forEach(m => { m.position.z = z; m.visible = z > Z0 && z < Z1; }); }); });
    }
    for (const i of [112, 398]) { const s = S[i], ry = h.across(s); put('footbridgeVille', s.x, s.y, s.z, ry, 1, W); for (const sd of [-1, 1]) { const [x, z] = edgePt(s, sd, W + 8.5); claim(x, z, 4.6, 5.4, ry); } keep(i - 3, i + 3); emis(i, s.x, s.y + 7, s.z, i < 200 ? 0xff60d0 : 0x60e0ff, 16, 0.9); }
    { // ---------- tunnel mouth in a block of flats: the expressway enters through a hole in the middle of the floors ----------
      const K = 15, a = S[T.t0], b = S[T.t0 + K], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; // axis: the chord of the tunnel's first 30 m, which turns
      let dev = 0; for (let k = 0; k <= K; k++) { const s = S[T.t0 + k]; dev = Math.max(dev, Math.abs((s.z - a.z) * ux - (s.x - a.x) * uz)); }
      const tr = W + 2 + dev, w = 2 * tr + 28, d = L + 1, yl = b.y - 0.3, yh = a.y + 10.3, ry = Math.atan2(-ux, -uz), c = (L - 1) / 2; // the hole lets the road through without touching the walls despite the bend and the descent; x across, front towards the cars
      claim(a.x + ux * c, a.z + uz * c, w + 1, d + 1, ry); put('tunnelBlockVille', a.x + ux * c, 0, a.z + uz * c, ry, 1, w, tr, d, yl, yh, a.y + 1);
      box(2 * tr, 4, 0.5, signMats[4], a.x - ux * 2.2, yh + 3, a.z - uz * 2.2).rotation.y = ry; // sign above the hole
      emis(T.t0, a.x - ux * 3, a.y + 8, a.z - uz * 3, 0xff003c, 14, 0.9); // its red falls on the road in front of the mouth
    }
    { // ---------- tunnel: posters on the inner wall (the chevrons are on the outer one), way-out doors, jet fans in pairs ----------
      const wall = (label, i, sd, ...q) => { const s = S[i], [x, z] = edgePt(s, sd, W - 0.02); put(label, x, s.y, z, dir(s, sd), 1, ...q); }, side = i => S[i].k > 0 ? 1 : -1; let k = 0;
      for (let i = T.t0 + 22; i < T.t1 - 14; i += 17 + (k * 7 % 9), k++) wall('tunnelPosterVille', i, side(i), (k * 3 + 1) % 8); for (let i = T.t0 + 32, j = 0; i < T.t1 - 10; i += 46, j++) wall('tunnelDoorVille', i, side(i));
      for (let i = T.t0 + 16; i < T.t1 - 8; i += 24) { const s = S[i]; put('jetFansVille', s.x, s.y, s.z, h.across(s), 1); }
    }
  };
})();
