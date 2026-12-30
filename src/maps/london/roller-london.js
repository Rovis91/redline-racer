// The steamroller the cars of "london" (Black Smoke) are drawn as (M.car.look.team = 'london'), in place of the simple model "steamloco" of shapes-cars.js, which the physics and the damage keep: rolling drum and wheels, flywheel, chimney smoke.
// Built with the kit of shapes-london-kit.js. Same contract as src/maps/steam/loco-steam.js: TEAMS.london.box, and TEAMS.london(K) returning { crack(group), frame(dt) }. Read from the way the model moves on screen; visual only.
// Metres, in the car's frame: x forward, y up, z to the right. Modelled at full size, drawn SIZE times smaller: at full size it hid the road.
(function (G) {
  const { shape } = LONDON_KIT, TAU = 2 * Math.PI, SPIN = 26, SIZE = 0.74; // fastest turn of the wheels shown (rad/s): at the true rate they would seem to stand still
  const DRUM = [1.62, 0.6], WHEEL = [-1.05, 0.82], FLY = [-0.15, 1.72, 0.42], CHIMNEY = [1.42, 2.95, 0]; // [x, radius] of the drum and of the rear wheels; [x, y, radius] of the flywheel
  const disc = (r, x = 0, y = r, n = 16) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]), centred = (g, r) => { for (const q of Object.values(g)) q.translate(0, -r, 0); return g; };
  const spokes = (K, r, z, n, c) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; K.beam(c, [0, r, z], [Math.cos(a) * r * 0.86, r + Math.sin(a) * r * 0.86, z], 0.09); } K.prism('gold', 'z', disc(r * 0.2, 0, r, 8), z - 0.07, z + 0.07); };
  const rim = (K, zone, r, w, z0, z1) => { const n = 18; for (let i = 0; i < n; i++) { const p = (k, q) => [Math.cos(k / n * TAU) * q, r + Math.sin(k / n * TAU) * q], [a, b, c, d] = [p(i, r), p(i + 1, r), p(i + 1, r - w), p(i, r - w)]; K.prism(zone, 'z', [a, b, c, d], z0, z1); } };
  Object.assign(window.SHAPES, {
    rollerLondon: () => shape(3, K => {
      const b = (r, y = 1.42) => Array.from({ length: 12 }, (_, i) => [Math.cos((i + 0.5) / 12 * TAU) * r, y + Math.sin((i + 0.5) / 12 * TAU) * r]);
      K.prism('bottle', 'x', b(0.46), -0.3, 1.2); K.prism('black', 'x', b(0.5), 1.2, 1.72); K.prism('ironDark', 'x', b(0.36), 1.72, 1.79); for (const x of [0.05, 0.55, 1.02]) K.prism('gold', 'x', b(0.485), x, x + 0.06); // boiler, smokebox, brass bands
      K.box('bottle', -0.95, -0.25, 0.75, 1.95, -0.48, 0.48); K.box('gold', -0.97, -0.23, 1.86, 1.94, -0.5, 0.5); K.box('black', -0.3, 1.3, 1.86, 1.94, -0.2, 0.2, 'b'); K.box('maroon', 0.05, 0.85, 1.94, 2.12, -0.17, 0.17); // firebox, cylinder block
      K.turn('black', [[0.2, 1.85], [0.15, 2.05], [0.13, 2.7], [0.13, 2.72]], 8, CHIMNEY[0]); K.turn('gold', [[0.14, 2.7], [0.22, 2.84], [0.2, 2.95], [0.1, 2.95]], 8, CHIMNEY[0]);
      K.box('ironDark', 1.3, 1.94, 1.28, 1.44, -0.2, 0.2); for (const s of [-1, 1]) K.beam('maroon', [1.62, 1.32, s * 0.2], [1.62, 1.32, s * 0.86], 0.14, 0.14, 3); for (const s of [-1, 1]) K.beam('maroon', [1.62, 1.38, s * 0.84], [1.62, 0.6, s * 0.84], 0.16, 0.08, 3); // the fork of the drum
      K.box('ironDark', -2.05, -0.9, 0.62, 0.74, -0.56, 0.56); for (const s of [-1, 1]) K.box('bottle', -2.1, -0.95, 0.74, 1.3, s * 0.56 - 0.04, s * 0.56 + 0.04); // footplate and its sides
      K.box('bottle', -2.36, -1.98, 0.5, 1.36, -0.56, 0.56); K.box('gold', -2.38, -2.36, 0.62, 0.68, -0.5, 0.5); K.box('gold', -2.38, -2.36, 1.2, 1.26, -0.5, 0.5); K.box('maroon', -2.385, -2.36, 0.76, 1.12, -0.34, 0.34); K.box('gold', -2.4, -2.38, 0.88, 1, -0.2, 0.2); K.turn('black', [[0.42, 1.34], [0.22, 1.52], [0, 1.58]], 6, -2.16); // coal bunker and its plate, what the player sees
      for (const [x, z] of [[-2.2, 0.62], [-2.2, -0.62], [0.35, 0.62], [0.35, -0.62]]) K.beam('ironDark', [x, z > 0 && x < 0 || x < 0 ? 1.2 : 1.5, z * (x < 0 ? 0.9 : 0.75)], [x, 2.5, z], 0.06);
      K.prism('black', 'x', [[-0.92, 2.46], [0.92, 2.46], [0.8, 2.56], [-0.8, 2.56]], -2.38, 0.55); K.prism('black', 'x', [[-0.8, 2.56], [0.8, 2.56], [0.3, 2.66], [-0.3, 2.66]], -2.38, 0.55); K.box('gold', -2.4, 0.57, 2.42, 2.48, -0.95, 0.95); // canopy
      K.at(-1.5, 0.78, 0.1, 0, () => LONDON_KIT.person(K, 1, 1)); K.beam('ironDark', [-1, 1.4, 0.1], [-1.15, 1.75, 0.1], 0.05); K.box('lampRed', -2.42, -2.36, 1.38, 1.52, 0.38, 0.52); K.box('lampRed', -2.42, -2.36, 1.38, 1.52, -0.52, -0.38); for (const s of [-1, 1]) K.box('lamp', 1.8, 1.9, 1.62, 1.8, s * 0.42 - 0.08, s * 0.42 + 0.08);
    }),
    rollerDrumLondon: () => centred(shape(1.2, K => { const r = DRUM[1]; rim(K, 'iron', r, 0.1, -0.76, -0.02); rim(K, 'iron', r, 0.1, 0.02, 0.76); for (const z of [-0.68, 0.68]) spokes(K, r, z, 6, 'maroon'); }), DRUM[1]),
    rollerWheelLondon: () => centred(shape(1.6, K => { const r = WHEEL[1]; for (const s of [-1, 1]) { rim(K, 'iron', r, 0.1, s * 0.82 - 0.17, s * 0.82 + 0.17); spokes(K, r, s * 0.86, 10, 'maroon'); } }), WHEEL[1]),
    rollerFlyLondon: () => centred(shape(0.8, K => { const r = FLY[2]; rim(K, 'maroon', r, 0.09, 0.56, 0.66); spokes(K, r, 0.61, 6, 'gold'); }), FLY[2])
  });
  (G.TEAMS = G.TEAMS || {}).london = Object.assign(({ models, mat, softPuffs }) => {
    const skin = models[0][0].parent.userData.skin, m = SKIN_LONDON.mat({ mat }), P = new THREE.Vector3(), jit = a => (Math.random() - 0.5) * a, solid = (label, paint) => SKIN_LONDON.solid(SHAPES[label](), skin, paint), parts = [[solid('rollerDrumLondon'), DRUM[0], DRUM[1], DRUM[1]], [solid('rollerWheelLondon'), WHEEL[0], WHEEL[1], WHEEL[1]], [solid('rollerFlyLondon'), FLY[0], FLY[1], -0.5]]; // [shape, x, y, metres rolled per radian]
    const smoke = softPuffs(420, [0.26, 0.25, 0.24], 0.22, 0.9, 1.1, 0.42, 3), sparks = softPuffs(120, [1, 0.6, 0.16], 1, 0.5, 0.4, 0.1);
    const all = models.map(([g, c], i) => { for (const o of g.children[0].children) o.layers.mask = 0; for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const paint = new THREE.Color(c), add = o => { o.scale.setScalar(SIZE); o.castShadow = true; o.userData.dyn = 1; g.add(o); return o; }; if (i) paint.lerp(new THREE.Color(0x30302c), 0.3); add(new THREE.Mesh(solid('rollerLondon', { bottle: paint }), m));
      const turning = parts.map(([geo, x, y, r]) => { const o = add(new THREE.Mesh(geo, m)); o.position.set(x * SIZE, y * SIZE, 0); return [o, r * SIZE]; }); return { g, turning, x: NaN, z: 0, vx: 0, vz: 0, boost: 0, due: 0 }; });
    return { crack: g => { const t = all.find(t => t.g === g); if (t) t.boost = 1; },
      frame(dt) { if (!(dt > 0)) return;
        for (const t of all) { if (!t.g.visible) { t.x = NaN; continue; } const p = t.g.position, vx = (p.x - t.x) / dt, vz = (p.z - t.z) / dt; t.x = p.x; t.z = p.z; if (Math.hypot(vx, vz) < 160) { const k = Math.min(1, dt * 10); t.vx += (vx - t.vx) * k; t.vz += (vz - t.vz) * k; } // (a car put back on the track jumps: ignored)
          const v = Math.hypot(t.vx, t.vz), th = -t.g.rotation.y, fwd = t.vx * Math.cos(th) + t.vz * Math.sin(th) < 0 ? -1 : 1; for (const [o, r] of t.turning) o.rotation.z = (o.rotation.z - Math.sign(r) * fwd * SPIN * Math.tanh(v / Math.abs(r) / SPIN) * dt) % TAU; t.boost = Math.max(0, t.boost - dt * 0.9); t.g.updateMatrix();
          for (t.due += dt * (7 + Math.min(1, v / 25) * 22 + t.boost * 40); t.due > 1; t.due--) { P.set(...CHIMNEY).multiplyScalar(SIZE).applyMatrix4(t.g.matrix); const k = 0.72 + Math.random() * 0.1, b = Math.random() * dt; smoke.emit(P.x - t.vx * b, P.y, P.z - t.vz * b, t.vx * k + jit(1.2), 4.4 + Math.random() * 2, t.vz * k + jit(1.2)); // a puff keeps part of the engine's speed
            if (t.boost > 0.3) sparks.emit(P.x, P.y, P.z, t.vx * 0.85 + jit(5), 4 + Math.random() * 5, t.vz * 0.85 + jit(5)); } }
        smoke.step(dt); sparks.step(dt); } };
  }, { box: new THREE.Box3(new THREE.Vector3(-2.42, 0.02, -1).multiplyScalar(SIZE), new THREE.Vector3(2.24, 2.95, 1).multiplyScalar(SIZE)) });
})(window);
