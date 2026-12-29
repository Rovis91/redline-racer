// The tank engine the cars of "steam" (Indian Steam) are drawn as (M.car.look.team = 'steam'), in place of the simple model "steamloco" of shapes-cars.js, which the physics and the damage keep: turning wheels, working rods, chimney smoke, steam from the cylinder drains.
// TEAMS.steam.box: the size of the engine; TEAMS.steam(K) returns { crack(group), frame(dt) }, called by game.js. Everything is read from the way the model moves on screen, so it works alike for the player, the rivals and online. Visual only.
// Metres, in the car's frame: x forward, y up, z to the right.
(function (G) {
  const SPIN = 34; // fastest turn of the wheels shown (rad/s): at the true rate of a race they would seem to stand still or turn backwards
  (G.TEAMS = G.TEAMS || {}).steam = Object.assign(({ models, mat, softPuffs }) => {
    const L = LOCO_STEAM, skin = models[0][0].parent.userData.skin, m = SKIN_STEAM.mat({ mat }), D = new THREE.Object3D(), P = new THREE.Vector3(), TURN = new THREE.Matrix4().makeRotationY(Math.PI), jit = a => (Math.random() - 0.5) * a; D.rotation.order = 'ZYX';
    const solid = (o, paint) => SKIN_STEAM.solid(o, skin, paint), wheel = solid(SHAPES.locoWheelSteam()), rod = solid(SHAPES.locoRodSteam()), driver = solid(SHAPES.locoDriverSteam());
    const smoke = softPuffs(420, [0.74, 0.72, 0.69], 0.5, 1.5, 1.1, 0.75, 3), soot = softPuffs(260, [0.17, 0.16, 0.16], 0.75, 1.3, 1, 0.9, 3), steam = softPuffs(260, [0.95, 0.95, 0.93], 0.55, 0.7, 3, 0.4, 2), sparks = softPuffs(120, [1, 0.6, 0.16], 1, 0.5, 0.4, 0.1);
    const all = models.map(([g, c], i) => { for (const o of g.children[0].children) o.layers.mask = 0; // the simple body stays for the damage, never drawn
      for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // nor its four wheels
      const paint = new THREE.Color(c); if (i) paint.lerp(new THREE.Color(0x30302c), 0.35); const add = o => { o.castShadow = true; o.userData.dyn = 1; g.add(o); return o; };
      add(new THREE.Mesh(solid(SHAPES.locoSteam(), { paintGreen: paint, bottle: paint }), m)); add(new THREE.Mesh(driver, m)).position.set(...L.driver);
      const W = add(new THREE.InstancedMesh(wheel, m, 2 * L.axles.length)), R = add(new THREE.InstancedMesh(rod, m, 2)); W.frustumCulled = R.frustumCulled = false; return { g, W, R, a: 0, x: NaN, z: 0, vx: 0, vz: 0, boost: 0, due: 0, wet: 0 }; });
    const pose = t => { let k = 0; for (const [s, a0, r] of [[1, -0.6, 0], [-1, 0.97, 1]]) { const a = a0 - t.a; // the two sides a quarter turn apart
        for (const x of L.axles) { D.position.set(x, L.axleY, s * L.wheelZ); D.rotation.set(0, 0, a); D.updateMatrix(); if (r) D.matrix.multiply(TURN); t.W.setMatrixAt(k++, D.matrix); }
        D.position.set(L.axles[1] + s * L.crank * Math.cos(a) * (r ? -1 : 1), L.axleY + L.crank * Math.sin(a) * (r ? -1 : 1), s * L.rodZ); D.rotation.set(0, 0, 0); D.updateMatrix(); if (r) D.matrix.multiply(TURN); t.R.setMatrixAt(r, D.matrix); }
      t.W.instanceMatrix.needsUpdate = t.R.instanceMatrix.needsUpdate = true; };
    all.forEach(pose);
    return { crack: g => { const t = all.find(t => t.g === g); if (t) t.boost = 1; },
      frame(dt) { if (!(dt > 0)) return;
        for (const t of all) { if (!t.g.visible) { t.x = NaN; continue; } const p = t.g.position, vx = (p.x - t.x) / dt, vz = (p.z - t.z) / dt; t.x = p.x; t.z = p.z; if (Math.hypot(vx, vz) < 160) { const k = Math.min(1, dt * 10); t.vx += (vx - t.vx) * k; t.vz += (vz - t.vz) * k; } // (a car put back on the track jumps: ignored)
          const v = Math.hypot(t.vx, t.vz), th = -t.g.rotation.y, fwd = t.vx * Math.cos(th) + t.vz * Math.sin(th) < 0 ? -1 : 1, rate = fwd * SPIN * Math.tanh(v / L.wheelR / SPIN); t.a = (t.a + rate * dt) % 6.2832; pose(t); t.boost = Math.max(0, t.boost - dt * 0.9); t.g.updateMatrix();
          // the chimney beats at slow speed, streams at full speed; it throws black smoke and embers on the nitro. A puff keeps part of the engine's speed, or it would be gone before it has swelled
          t.due += dt * (7 + Math.min(1, v / 25) * 26 + t.boost * 45); const beat = v > 1 && v < 14 ? 0.35 + 0.65 * Math.max(0, Math.sin(4 * t.a)) : 1;
          for (; t.due > 1; t.due--) { if (Math.random() > beat) continue; P.set(...L.chimney).applyMatrix4(t.g.matrix); const k = 0.72 + Math.random() * 0.1, b = Math.random() * dt; (t.boost > 0.1 ? soot : smoke).emit(P.x - t.vx * b, P.y, P.z - t.vz * b, t.vx * k + jit(1.2), 4.2 + Math.random() * 2, t.vz * k + jit(1.2));
            if (t.boost > 0.3) sparks.emit(P.x, P.y, P.z, t.vx * 0.85 + jit(5), 4 + Math.random() * 5, t.vz * 0.85 + jit(5)); }
          t.wet += v < 13 ? dt * 26 : 0; for (; t.wet > 1; t.wet--) { const d = L.drains[Math.random() * L.drains.length | 0], s = Math.sign(d[2]), l = 3 + Math.random() * 2; P.set(...d).applyMatrix4(t.g.matrix); steam.emit(P.x, P.y, P.z, t.vx * 0.8 - Math.sin(th) * s * l, 0.3 + Math.random(), t.vz * 0.8 + Math.cos(th) * s * l); } }
        for (const f of [smoke, soot, steam, sparks]) f.step(dt); } };
  }, { box: new THREE.Box3(new THREE.Vector3(-2.38, 0.05, -1), new THREE.Vector3(2.34, 2.62, 1)) });
})(window);
