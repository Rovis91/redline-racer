// The bin every car of "orbital" is drawn as (M.car.look.team = 'binOrbital'), over the simple model named in M.car.look.type, which the physics and the damage keep: a ribbed steel bin on four magnetic pads, its open lid, its two side thrusters, and the man in it. Models of shapes-orbital-vehicle-blender.js (tools/blender/orbital-vehicle.py).
// Same contract as src/maps/extravaganza/yacht-extravaganza.js: TEAMS.binOrbital.box and .fit, and TEAMS.binOrbital(K) returning { crack(group), drive(group, nitro, slide, air), frame(dt) }. Visual only.
// Metres, in the car's frame: x forward, y up, z to the right. Everything is read from the world matrix of each group, whatever its up: speed, turning and accelerations are measured in the car's own frame, so it works on a wall and on a ceiling.
(function (G) {
  const M = G.ORBITAL_VEHICLE_MODELS, { PI, abs, min, max, sin, cos, random } = Math, SIDES = [-1, 1], clamp = (v, a) => max(-a, min(a, v));
  Object.assign(TEXTURES, { // pale wear, tinted by the vertices: grain, chips, a few scratches
    matterBinOrbital: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#fff', 0, 0, 32, 32); veil(g, 0.1, () => { for (let i = 0; i < 12; i++) R(g, '#000', rand() * 28 | 0, rand() * 28 | 0, 2 + rand() * 6 | 0, 1 + rand() * 4 | 0); }); veil(g, 0.2, () => { for (let i = 0; i < 60; i++) R(g, '#000', rand() * 32 | 0, rand() * 32 | 0, 1, 1); for (let i = 0; i < 6; i++) R(g, '#000', rand() * 26 | 0, rand() * 32 | 0, 2 + rand() * 5 | 0, 1); }); }, 1.6]
  });
  const part = n => () => SHAPES.sculpt(M[n], { tile: 1.6 }), BODIES = ['body', 'bodyDented', 'bodySquare'];
  Object.assign(SHAPES, { // each one with its origin where it turns, see PLACE; the body on the ground, under its axis
    binBodyOrbital: (k = 0) => part(BODIES[k])(), // 0 round, 1 dented, 2 square
    binLidOrbital: (square = 0) => part(square ? 'lidSquare' : 'lid')(), // shut, going from its hinge towards +x
    binTrunkOrbital: part('trunk'), binHeadOrbital: part('head'), binArmOrbital: (right = 0) => part(right ? 'armRight' : 'armLeft')(), binThrusterOrbital: part('thruster'), binGlowOrbital: part('padGlow')
  });
  const PLACE = { hinge: [0.34, 1.74, -0.81], hingeTurn: -1.97, out: [0.39, -0.92], open: 2.36, trunk: [-0.12, 1.2, 0], neck: [0, 0.8, 0], shoulder: [0.02, 0.62, 0.34], thruster: [0, 0.87, 0.98], nozzle: 0.38, pad: [0.4, 0.25, 0.4], square: 1.09 }; // out: the way the lid leans, [x, z]; neck and shoulder from the trunk; square: how much further out the lower band of the square body stands
  const INK = { paint: 0xffffff, inside: 0x2b3238, trim: 0xa4abae, dark: 0x2c3338, mark: 0xff8a24, tail: 0xff3524, lid: 0xffffff, lidIn: 0xd8d8d8, suit: 0xa0a0a0, suitDark: 0x585a5e, strap: 0xffffff, shell: 0xffffff, visor: 0x262c34, glow: 0xffffff };
  const LOOKS = [ // body (binBodyOrbital), its paint, lid, suit, helmet: the player, then TONTON, CONSIGNE, PILON, and CHROME for the other players, who take the lid of their own colour
    { body: 0, paint: 0x69747a, lid: 0xf47a1a, suit: 0xa8b0b8, shell: 0xf0ece0 }, { body: 1, paint: 0xa39f94, lid: 0x85837c, suit: 0x94704c, shell: 0xb86a48 },
    { body: 0, paint: 0xe8b420, mark: 0x2a3034, lid: 0x3c444a, suit: 0xd49a28, shell: 0xf0c440 }, { body: 2, paint: 0x5c9470, lid: 0x487c5c, suit: 0x5c7c94, shell: 0xd4dcd4 }, { body: 0, paint: 0xe6eef2, lid: 0xf4f6f4, suit: 0xd0d4d8, shell: 0xffffff }];
  const solid = (zones, paint = {}) => { const A = { position: [], normal: [], uv: [], color: [] }, c = new THREE.Color(), out = new THREE.BufferGeometry(); // one geometry, the colour of each zone in its vertices
    for (const [z, g] of Object.entries(zones)) { c.set(paint[z] ?? INK[z]); for (const k of ['position', 'normal', 'uv']) for (const v of g.attributes[k].array) A[k].push(v); const C = g.attributes.color.array; for (let i = 0; i < C.length; i += 3) A.color.push(C[i] * c.r, C[i + 1] * c.g, C[i + 2] * c.b); }
    for (const k in A) out.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); return out; };
  const flame = () => { const P = [], C = [], n = 8; for (const [r, l, tint] of [[0.13, 1, [0.2, 0.26, 0.75]], [0.085, 0.62, [0.55, 0.6, 0.85]]]) { const ring = [[r, 0, 1], [r * 1.25, -0.22 * l, 0.8], [r * 0.7, -0.62 * l, 0.4], [0, -l, 0]]; // two sheaths, 1 m long, blown along -x from the nozzle
      for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) for (const [j, e] of [[k, i], [k + 1, i], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k, i + 1]]) { const [q, x, b] = ring[j], a = e / n * 2 * PI; P.push(x, q * cos(a), q * sin(a)); C.push(...tint.map(v => v * b)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };

  (G.TEAMS = G.TEAMS || {}).binOrbital = Object.assign(({ models, mat, softPuffs }) => {
    const N = models.length, scene = models[0][0].parent, steel = mat('matterBinOrbital', { vertexColors: true }), lit = new THREE.MeshBasicMaterial({ vertexColors: true }), fire = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const D = new THREE.Object3D(), Q = new THREE.Matrix4(), H = new THREE.Matrix4(), B = new THREE.Matrix4(), OFF = new THREE.Matrix4().makeScale(0, 0, 0), P = new THREE.Vector3(), V = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), r2 = new THREE.Quaternion(), S = new THREE.Vector3(), INKC = new THREE.Color(); D.rotation.order = 'YXZ';
    const crowd = (geo, m, n, shadow) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.castShadow = !!shadow; o.userData.dyn = 1; for (let i = 0; i < n; i++) o.setMatrixAt(i, OFF); scene.add(o); return o; }; // one draw call for what every car has
    const look = i => LOOKS[min(i, 4)], only = (o, ...Z) => Object.fromEntries(Object.entries(o).filter(([z]) => Z.includes(z))), SHELLS = BODIES.map((_, k) => SHAPES.binBodyOrbital(k));
    const lids = [0, 1].map(k => crowd(solid(SHAPES.binLidOrbital(k)), steel, N, 1)), trunks = crowd(solid(SHAPES.binTrunkOrbital()), steel, N, 1), heads = crowd(solid(SHAPES.binHeadOrbital()), steel, N, 1), arms = [0, 1].map(k => crowd(solid(SHAPES.binArmOrbital(k)), steel, N)), jets = crowd(solid(SHAPES.binThrusterOrbital()), steel, 2 * N, 1);
    const pads = crowd(solid(SHAPES.binGlowOrbital()), lit, 4 * N), tails = crowd(solid(only(SHELLS[0], 'tail')), lit, N), flames = crowd(flame(), fire, 2 * N), ALL = [...lids, trunks, heads, ...arms, jets, pads, tails, flames];
    const sparks = softPuffs(300, [1, 0.72, 0.34], 1, 0.4, 0, 0.04), ions = softPuffs(320, [0.6, 0.68, 1], 0.7, 0.45, 0, 0.16);
    const all = models.map(([g, c], i) => { for (const o of g.children[0].children) o.layers.mask = 0; for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const L = look(i), { tail, ...shell } = SHELLS[L.body], hull = new THREE.Mesh(solid(shell, { paint: L.paint, mark: L.mark }), steel); hull.castShadow = true; hull.userData.dyn = 1; g.add(hull);
      lids.forEach(o => o.setColorAt(i, INKC.set(i > 3 ? c : L.lid))); heads.setColorAt(i, INKC.set(L.shell)); for (const o of [trunks, ...arms]) o.setColorAt(i, INKC.set(L.suit)); for (const k of [0, 1]) jets.setColorAt(2 * i + k, INKC.set(0xffffff)); for (let k = 0; k < 4; k++) pads.setColorAt(4 * i + k, INKC);
      return { g, hull, square: L.body === 2, fresh: true, at: new THREE.Vector3(), turned: new THREE.Quaternion(), v: new THREE.Vector3(), ax: 0, turn: 0, clock: i * 1.7, lean: 0, pitch: 0, look: 0, lid: PLACE.open, lidV: 0, load: 0, push: [0.3, 0.3], nitro: 0, slide: false, air: false, jet: 0, rub: 0 }; });
    const find = g => all.find(t => t.g === g), set = (o, i, base, [x, y, z], rx = 0, ry = 0, rz = 0, s = 1) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(s, 1, 1); D.updateMatrix(); o.setMatrixAt(i, Q.multiplyMatrices(base, D.matrix)); };
    const measure = (t, dt) => { // speed, acceleration and turning of the model, in its own frame
      t.g.matrixWorld.decompose(P, q, S); V.subVectors(P, t.at).divideScalar(dt); r.copy(t.turned).invert().multiply(q); t.at.copy(P); t.turned.copy(q);
      if (t.fresh || V.length() > 160) { t.fresh = false; return; } // (a car put back on the track, or across the seam of the plan, jumps: ignored)
      V.applyQuaternion(r2.copy(q).invert()); const k = min(1, dt * 10), ax = clamp((V.x - t.v.x) / dt, 60); t.ax += (ax - t.ax) * min(1, dt * 8); t.v.lerp(V, k); t.turn += (clamp(-2 * r.y * Math.sign(r.w || 1) / dt, 3) - t.turn) * k; }; // turn: rad/s, + to the right
    const move = (t, dt) => { const near = (k, a, b) => a + (b - a) * min(1, dt * k), steer = clamp(-t.g.children[3].rotation.y / 0.45, 1), fast = min(1, abs(t.v.x) / 45), side = t.v.x * t.turn; t.clock += dt; // side: the pull of the bend, m/s², + to the right
      const into = clamp(steer * 0.2 + t.turn * 0.14, 0.34); t.lean = near(5, t.lean, into); t.look = near(11, t.look, steer); t.pitch = near(6, t.pitch, clamp(t.ax * 0.012, 0.16) - 0.07 * fast); // the head goes first, the trunk follows
      t.lidV += (-70 * (t.lid - PLACE.open) - 4 * t.lidV - 0.9 * (PLACE.out[0] * t.ax + PLACE.out[1] * clamp(side, 30)) + 3 * fast * sin(t.clock * 19) * sin(t.clock * 7.3)) * dt; t.lid += t.lidV * dt; // the lid lags behind what the bin does
      if (t.lid < 2.05 || t.lid > 2.66) { t.lid = max(2.05, min(2.66, t.lid)); t.lidV *= -0.5; } // and claps on its stops
      t.load = near(8, t.load, clamp(side / 16 + (t.slide ? steer * 0.4 : 0), 1));
      SIDES.forEach((s, k) => { t.push[k] = near(12, t.push[k], (t.ax < -6 ? 0.12 : 0.3 + 0.5 * fast) + max(0, -s * (t.load * 0.6 + steer * 0.5)) + (t.nitro ? 0.6 + 0.6 * t.nitro : 0)); }); }; // the thruster outside the bend pushes longer
    const spray = (t, dt) => { const from = (pool, x, y, z, vx, vy, vz) => { const e = random() * dt; P.set(x, y, z).applyMatrix4(H); V.copy(t.v).applyQuaternion(q); P.addScaledVector(V, -e); V.set(vx, vy, vz).applyQuaternion(q); pool.emit(P.x, P.y, P.z, V.x, V.y, V.z); }, jit = a => (random() - 0.5) * a, [, ty, tz] = PLACE.thruster;
      if (t.nitro || t.jet > 1) for (t.jet += dt * 100 * t.nitro; t.jet > 1; t.jet--) from(ions, -0.9, ty, (random() < 0.5 ? -1 : 1) * tz, t.v.x * 0.55 + jit(6), jit(2), t.v.z * 0.5 + jit(2));
      if (t.slide) for (t.rub += dt * 90; t.rub > 1; t.rub--) { const s = -Math.sign(t.load || 1), [px, , pz] = PLACE.pad; from(sparks, (random() < 0.5 ? -1 : 1) * px, 0.1, s * (pz + 0.15), t.v.x * 0.7 + jit(3), 0.6 + random() * 2, t.v.z * 0.7 + s * random() * 3.5); } }; // from the pads that bear
    return { flames: false,
      crack: g => { const t = find(g); if (t) { t.jet = 24; t.lidV += 7; } }, // the nitro lights: a burst, and the lid claps
      drive(g, nitro, slide, air = false) { const t = find(g); if (t) { t.nitro = nitro; t.slide = slide; t.air = air; } }, // nitro: 0, 1, or 2 for the mega boost; air (optional): off the surface, its pads go out. Said again at every frame
      frame(dt) { all.forEach((t, n) => { const { g, hull } = t, b = g.children[0];
          if (!g.visible) { t.fresh = true; t.nitro = 0; t.slide = t.air = false; for (const o of ALL) for (let k = 0, m = o.count / N; k < m; k++) o.setMatrixAt(n * m + k, OFF); return; }
          g.updateWorldMatrix(true, false); if (dt > 0) { measure(t, dt); move(t, min(dt, 0.04)); }
          hull.position.copy(b.position); hull.position.y += 0.02 * sin(t.clock * 2.1); hull.quaternion.copy(b.quaternion); hull.updateMatrix(); H.multiplyMatrices(g.matrixWorld, hull.matrix); // it leans with the simple body, and floats
          const [x, y, z] = PLACE.trunk, [sx, sy, sz] = PLACE.shoulder, [tx, ty, tz] = PLACE.thruster, [px, py, pz] = PLACE.pad, beat = t.slide ? 0.012 * sin(t.clock * 47) : 0;
          D.position.set(...PLACE.hinge); D.rotation.set(0, PLACE.hingeTurn, t.lid); D.scale.setScalar(1); D.updateMatrix(); Q.multiplyMatrices(H, D.matrix); lids[+t.square].setMatrixAt(n, Q); lids[+!t.square].setMatrixAt(n, OFF);
          set(trunks, n, H, [x, y + (t.air ? 0.06 : 0), z], t.lean, 0, t.pitch + beat); B.copy(Q); set(heads, n, B, PLACE.neck, t.look * 0.16 + t.lean * 0.5, -t.look * 0.42, -t.pitch * 0.8);
          SIDES.forEach((s, k) => { set(arms[k], n, B, [sx - s * t.look * 0.07, sy, s * sz], 0, -t.look * 0.08, s * t.look * 0.07 + beat * 2); set(jets, 2 * n + k, H, [tx, ty, s * tz], 0, -t.look * 0.3, clamp(-t.ax * 0.01, 0.15)); D.position.set(-PLACE.nozzle, 0, 0); D.rotation.set(0, 0, 0); const w = t.nitro ? 1.35 : 1; D.scale.set(t.push[k] * (0.85 + random() * 0.3), w, w); D.updateMatrix(); flames.setMatrixAt(2 * n + k, Q.multiply(D.matrix));
            SIDES.forEach((a, j) => { const i = 4 * n + 2 * k + j; set(pads, i, H, [a * px, py, s * pz]); pads.setColorAt(i, INKC.setRGB(0.86, 0.94, 1).multiplyScalar(t.air ? 0.15 : 0.74 + 0.26 * clamp(-s * t.load * 1.5, 1))); }); }); // the pads of the side that bears are brighter
          D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); const e = t.square ? PLACE.square : 1; D.scale.set(e, 1, e); D.updateMatrix(); tails.setMatrixAt(n, Q.multiplyMatrices(H, D.matrix));
          if (dt > 0) { q.setFromRotationMatrix(H); spray(t, dt); t.nitro = 0; t.slide = t.air = false; } });
        for (const o of ALL) o.instanceMatrix.needsUpdate = true; pads.instanceColor.needsUpdate = true; for (const o of [sparks, ions]) o.step(dt); } };
  }, { box: new THREE.Box3(new THREE.Vector3(-0.92, 0.02, -1.15), new THREE.Vector3(0.92, 2.5, 1.15)),
    fit: { rear: [-0.4, 0.4], front: [0.4, 0.4], tail: [-0.6, 0.53, 0.43], fire: [-PLACE.nozzle, PLACE.thruster[1]], mark: { c: [0.05, 0.06, 0.08], a: 0.4, rolling: 0, w: 1 } } });
  G.VEHICLE_ORBITAL = { solid, LOOKS, PLACE, INK };
})(window);
