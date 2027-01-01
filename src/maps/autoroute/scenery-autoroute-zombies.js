// "autoroute", the dead: packs of zombies that wait on the lane, turn towards the first car they hear and shamble at it, arms out. A car goes through them: they are thrown, tumble, lie there, and are back on their feet once everyone is gone.
// Drawing only: they never slow a car nor push it, so nothing of them is in sim.js and each screen of an online race has its own.
(window.AUTOROUTE = window.AUTOROUTE || {}).zombies = ({ h, I, KM }) => {
  const { THREE, S, N, T, M, scene } = h, HH = (v, k) => { const x = Math.sin(v * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, SIZE = 1.15, HEAR = 75, PACE = 1.5, GRAVITY = 14; // metres, m/s: slow, or one could not aim at them
  // packs: [sample, how many]. None on the grid, none where the road breaks off and the cars fly
  const L = T.t1 - T.t0, PACKS = [[75, 9], [I.eauA - 60, 9], [I.eauA + 50, 7], [I.eauB - 70, 7], [I.fusion + 40, 9], [I.travee - 25, 5], [I.sol + 30, 6], [T.t0 + Math.round(L * 0.25), 8], [T.t0 + Math.round(L * 0.6), 8], [I.tremie + 6, 7]];
  const solid = (x, z) => (M.obst || []).some(([ox, oz, hx, hz, a]) => { const c = Math.cos(a), s = Math.sin(a), dx = x - ox, dz = z - oz; return Math.abs(dx * c - dz * s) < hx + 0.8 && Math.abs(dx * s + dz * c) < hz + 0.8; });
  const Z = []; PACKS.forEach(([i0, n], p) => { for (let k = 0; k < n; k++) { const id = p * 10 + k, i = (i0 + Math.round((HH(id, 1) - 0.5) * 26) + N) % N, s = S[i], d = (HH(id, 2) * 1.7 - 0.85) * (s.a - 1), x = s.x - s.tz * d, z = s.z + s.tx * d; if (solid(x, z)) continue; Z.push({ id, i, x0: x, z0: z, a0: HH(id, 3) * 6.28, v: Z.length % 3 }); } });
  const back = q => Object.assign(q, { x: q.x0, z: q.z0, y: S[q.i].y, a: q.a0, step: HH(q.id, 4) * 2, down: 0, hit: 0, tumble: 0, vx: 0, vy: 0, vz: 0 }); Z.forEach(back);
  // two drawings, one for each foot forward: the second is the first in a mirror, its faces turned over again
  const mirrored = g => { const m = g.clone().applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); for (const a of Object.values(m.attributes)) for (let i = 0; i < a.count; i += 3) for (let e = 0; e < a.itemSize; e++) { const o = a.array, p = (i + 1) * a.itemSize + e, r = (i + 2) * a.itemSize + e, t = o[p]; o[p] = o[r]; o[r] = t; } return m; };
  const sets = [0, 1, 2].map(v => { const list = Z.filter(q => q.v === v); list.forEach((q, k) => { q.k = k; }); return [0, 1].map(foot => Object.entries(SHAPES.zombieAutoroute(v)).map(([key, g]) => { const m = new THREE.InstancedMesh(foot ? mirrored(g) : g, KM[key], list.length); m.userData.dyn = 1; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; })); });
  const o = new THREE.Object3D(); o.rotation.order = 'YZX'; let gore = null;
  const draw = q => { const foot = q.hit ? 0 : Math.floor(q.step) & 1, sway = q.hit ? 0 : Math.sin(q.step * Math.PI);
    for (const f of [0, 1]) { o.position.set(q.x, q.y + 0.75 * Math.sin(Math.min(q.tumble, 1) * Math.PI / 2) * (q.hit ? 0.3 : 0), q.z); o.rotation.set((f ? -1 : 1) * Math.abs(sway) * 0.14, -q.a, q.tumble * Math.PI / 2 - (q.hit ? 0 : 0.08)); o.scale.setScalar(f === foot ? SIZE : 1e-4); o.updateMatrix(); for (const m of sets[q.v][f]) m.setMatrixAt(q.k, o.matrix); } };
  const refresh = () => { for (const s of sets) for (const f of s) for (const m of f) m.instanceMatrix.needsUpdate = true; }; Z.forEach(draw); refresh();
  return (dt, car) => {
    const race = window.__g && window.__g.race, cars = race && race.cars || [car]; if (gore) gore.step(dt); let moves = 0;
    for (const q of Z) { let c = null, near = 1e9; for (const e of cars) { const l = Math.hypot(e.x - q.x, e.z - q.z); if (l < near && Math.abs(e.y - q.y) < 6) { near = l; c = e; } }
      if (q.hit) { q.hit += dt; moves = 1;
        if (!q.down) { q.vy -= GRAVITY * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.tumble += dt * q.spin; if (q.y < q.ground && q.vy < 0) { q.y = q.ground; q.vy *= -0.3; q.vx *= 0.5; q.vz *= 0.5; q.spin *= 0.5; if (Math.abs(q.vy) < 1.2) { q.down = 1; q.tumble = 1; } } }
        if (q.hit > 8 && near > 150) back(q); draw(q); continue; }
      if (!c || near > 260) continue; // too far to be seen moving
      if (near < HEAR && !c.air) { const to = Math.atan2(c.z + c.vz * 0.5 - q.z, c.x + c.vx * 0.5 - q.x), turn = Math.atan2(Math.sin(to - q.a), Math.cos(to - q.a)); q.a += Math.max(-1, Math.min(1, turn)) * 2.4 * dt; const x = q.x + Math.cos(q.a) * PACE * dt, z = q.z + Math.sin(q.a) * PACE * dt; q.step += dt * 2.4; if (Math.hypot(x - q.x0, z - q.z0) < 9 && !solid(x, z)) { q.x = x; q.z = z; } } else q.step += dt * 0.7;
      const ca = Math.cos(c.th), sa = Math.sin(c.th), dx = q.x - c.x, dz = q.z - c.z, sp = Math.hypot(c.vx, c.vz);
      if (sp > 3 && Math.abs(c.y - q.y) < 1.6 && Math.abs(dx * ca + dz * sa) < 2.7 && Math.abs(dz * ca - dx * sa) < 1.35) { const sd = Math.sign(dz * ca - dx * sa) || 1; q.hit = 1e-3; q.ground = q.y; q.spin = 2 + sp * 0.06; q.vx = c.vx * 0.8 - sa * sd * 3; q.vz = c.vz * 0.8 + ca * sd * 3; q.vy = 3 + sp * 0.11; q.tumble = 0.2;
        gore = gore || h.softPuffs(60, [0.36, 0.44, 0.16], 0.75, 0.7, 5, 0.22); for (let k = 0; k < 10; k++) gore.emit(q.x, q.y + 1.1, q.z, c.vx * 0.55 + (Math.random() - 0.5) * 7, 1 + Math.random() * 4, c.vz * 0.55 + (Math.random() - 0.5) * 7); if (window.SOUND) SOUND.brief('zombieAutoroute', q, 1.8, 120); }
      draw(q); moves = 1; }
    if (moves) refresh();
  };
};
