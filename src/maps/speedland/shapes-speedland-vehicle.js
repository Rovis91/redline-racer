// The cars of "speedland" (Speedland 1975): die-cast toys, drawn in place of the simple model named in M.car.look.type, which the physics and the damage keep (M.car.look.team = 'speedland'). Flat faces, one bright paint and one decal, dark windows one cannot see through, fat rear wheels with a red line round them. Each car of the grid has its own cast.
// Same contract as src/maps/extravaganza/yacht-extravaganza.js: TEAMS.speedland.box and .fit, and TEAMS.speedland(K) returning { crack(group), drive(group, nitro, slide, load), frame(dt) }. Metres, in the car's frame: x forward, y up, z to the right. Visual only.
// load = weight on the wheels in g: pressed, the body sits down on its tyres; light or in the air, it rises, bonnet up, wheels hanging.
(function (G) {
  const { PI, cos, sin, tanh, min, max } = Math, TAU = 2 * PI, SPIN = 34, SIDES = [-1, 1]; // SPIN: fastest turn of the wheels shown (rad/s): at the true rate they would seem to stand still
  const AXLES = [[-1.08, 0.37, 0.72, 0.37, 0.4], [1.1, 0.29, 0.7, 0.29, 0.28]]; // rear then front: x, y, z of the wheel on the right, its radius, its width
  const GLASS = 0x17242e, DARK = 0x1b1c20, METAL = 0xd4d8dc, TYRE = 0x1d1d20, REDLINE = 0xe0262a, LAMP = 0xfff0b0, TAIL = 0xff2a1c;
  // paint, decal; the cabin: [foot rear, foot front, roof rear, roof front, height of the roof]; what the mould adds. The player, ORANGE PRESSÉE (cream: an orange car is lost on the orange road), MADAME CHROME, LE BOURDON
  const CASTS = [[0x12b0ac, 0xfff2d0, [-1.35, 0.55, -0.8, 0, 1.04], 'blower wing'], [0xf6ead0, 0xf2701c, [-1.5, 0.35, -1.2, -0.2, 1.1], 'wing'], [0x3f7fe0, 0xe8eef4, [-0.95, 0.75, -0.5, 0.2, 0.98], 'blower'], [0xffc81e, 0x1c1c20, [-1.2, 0.3, -0.75, -0.2, 0.94], 'wing blower']];
  const HULL = [[-1.84, 0.74, 0.28, 0.6], [-1.68, 0.8, 0.17, 0.74], [-0.7, 0.82, 0.13, 0.72], [0.5, 0.8, 0.13, 0.66], [1.4, 0.76, 0.15, 0.48], [1.84, 0.62, 0.2, 0.34]]; // the body: [x, half-width at the waist, sill, top]

  // flat faces with their colour in the vertices, one geometry: one draw call
  const cast = () => { const P = [], C = [], c = new THREE.Color(), face = (hex, ...q) => { c.set(hex); for (let i = 2; i < q.length; i++) for (const v of [q[0], q[i - 1], q[i]]) { P.push(...v); C.push(c.r, c.g, c.b); } };
    const block = (hex, x0, x1, y0, y1, z0, z1, top = hex) => { const a = (x, y, z) => [x, y, z]; face(top, a(x0, y1, z0), a(x0, y1, z1), a(x1, y1, z1), a(x1, y1, z0)); face(hex, a(x1, y0, z0), a(x1, y1, z0), a(x1, y1, z1), a(x1, y0, z1)); face(hex, a(x0, y0, z1), a(x0, y1, z1), a(x0, y1, z0), a(x0, y0, z0)); face(hex, a(x0, y0, z1), a(x1, y0, z1), a(x1, y1, z1), a(x0, y1, z1)); face(hex, a(x1, y0, z0), a(x0, y0, z0), a(x0, y1, z0), a(x1, y1, z0)); };
    return { face, block, done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g; } }; };
  const body = (paint, decal, [f0, f1, r0, r1, roof], parts) => { const B = cast(), { face, block } = B, dark = new THREE.Color(paint).multiplyScalar(0.72).getHex();
    const ring = ([x, w, lo, hi]) => [[x, lo, -w * 0.9], [x, (lo + hi) / 2, -w], [x, hi, -w * 0.84], [x, hi, w * 0.84], [x, (lo + hi) / 2, w], [x, lo, w * 0.9]], R = HULL.map(ring), last = R.length - 1;
    for (let i = 0; i < last; i++) for (let k = 0; k < 5; k++) face(k === 0 || k === 4 ? dark : paint, R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k]); face(paint, ...[...R[last]]); face(DARK, ...[...R[0]].reverse());
    const top = x => { let i = 1; while (i < last && HULL[i][0] < x) i++; const [a, b] = [HULL[i - 1], HULL[i]], t = (x - a[0]) / (b[0] - a[0]); return a[3] + (b[3] - a[3]) * t; };
    const band = (x0, x1, w) => face(decal, [x0, top(x0) + 0.012, -w], [x0, top(x0) + 0.012, w], [x1, top(x1) + 0.012, w], [x1, top(x1) + 0.012, -w]); [-1.68, -0.7, 0.5, 1.4, 1.8].forEach((x, i, X) => i && band(X[i - 1], x, 0.24)); // the decal runs from nose to tail
    const q = (x, y, z) => [x, y, z], F = 0.64, T = 0.46, y0 = top(f0) - 0.03, y1 = top(f1) - 0.03; // the cabin, a block of dark glass under a painted roof
    face(GLASS, q(f1, y1, -F), q(r1, roof, -T), q(r1, roof, T), q(f1, y1, F)); face(GLASS, q(f0, y0, F), q(r0, roof, T), q(r0, roof, -T), q(f0, y0, -F)); for (const s of SIDES) { const l = [q(f0, y0, s * F), q(f1, y1, s * F), q(r1, roof, s * T), q(r0, roof, s * T)]; face(GLASS, ...(s > 0 ? l : l.reverse())); }
    block(paint, r0 - 0.05, r1 + 0.05, roof, roof + 0.05, -T - 0.03, T + 0.03); face(decal, q(r0 - 0.05, roof + 0.06, -0.2), q(r0 - 0.05, roof + 0.06, 0.2), q(r1 + 0.05, roof + 0.06, 0.2), q(r1 + 0.05, roof + 0.06, -0.2));
    if (/blower/.test(parts)) { block(METAL, 0.72, 1.16, 0.5, 0.74, -0.17, 0.17); block(REDLINE, 0.78, 1.12, 0.74, 0.86, -0.2, 0.2, DARK); } // the engine through the bonnet
    if (/wing/.test(parts)) { for (const s of SIDES) block(DARK, -1.72, -1.6, 0.7, 0.98, s * 0.55 - 0.03, s * 0.55 + 0.03); block(decal, -1.86, -1.5, 0.97, 1.03, -0.8, 0.8); }
    for (const s of SIDES) { block(METAL, -0.72, 0.72, 0.15, 0.25, s * 0.84 - 0.05, s * 0.84 + 0.05); block(DARK, -1.9, -1.8, 0.28, 0.36, s * 0.34 - 0.07, s * 0.34 + 0.07); }
    return B.done(); };
  const lamps = () => { const B = cast(); for (const s of SIDES) { B.block(LAMP, 1.72, 1.87, 0.28, 0.35, s * 0.42 - 0.13, s * 0.42 + 0.13); B.block(TAIL, -1.87, -1.8, 0.46, 0.57, s * 0.48 - 0.17, s * 0.48 + 0.17); } return B.done(); };
  // the wheel, radius 1 and width 1, its outer face to +z: tyre, red line, five bright spokes
  const wheel = () => { const B = cast(), n = 10, at = (k, r, z) => [cos(k / n * TAU) * r, sin(k / n * TAU) * r, z]; for (let k = 0; k < n; k++) { B.face(TYRE, at(k, 1, -0.5), at(k + 1, 1, -0.5), at(k + 1, 1, 0.5), at(k, 1, 0.5)); for (const [a, b, c] of [[1, 0.84, TYRE], [0.84, 0.72, REDLINE], [0.72, 0.6, TYRE]]) B.face(c, at(k, a, 0.5), at(k + 1, a, 0.5), at(k + 1, b, 0.5), at(k, b, 0.5)); B.face(k % 2 ? METAL : DARK, [0, 0, 0.5], at(k, 0.6, 0.5), at(k + 1, 0.6, 0.5)); B.face(DARK, [0, 0, -0.5], at(k + 1, 1, -0.5), at(k, 1, -0.5)); } return B.done(); };

  Object.assign(SHAPES, Object.fromEntries(Object.keys(G.SPEEDLAND_VEHICLE_MODELS).map(n => [n + 'Speedland', () => SHAPES.sculpt(G.SPEEDLAND_VEHICLE_MODELS[n], { tile: 2, s: [0.93, 0.93, 0.93] })]))); // the real coupé the toys are cast after, shown on the turntables of the park (shapes-speedland-living.js)
  Object.assign(TEXTURES, { lacquerSpeedland: () => [4, 4, (g, { R }) => R(g, '#fff', 0, 0, 4, 4), 2] });
  (G.TEAMS = G.TEAMS || {}).speedland = Object.assign(({ models, mat, softPuffs }) => {
    const scene = models[0][0].parent, cloth = mat('lacquerSpeedland', { vertexColors: true, side: THREE.DoubleSide }), lit = mat('lacquerSpeedland', { vertexColors: true, emis: 1, side: THREE.DoubleSide });
    const D = new THREE.Object3D(), E = new THREE.Object3D(), Q = new THREE.Matrix4(), P = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3(), rt = new THREE.Vector3(), V = new THREE.Vector3(), tip = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), jit = a => (Math.random() - 0.5) * a; E.rotation.order = 'YXZ';
    const crowd = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.userData.dyn = 1; scene.add(o); return o; }, n0 = models.length, wheels = crowd(wheel(), cloth, 4 * n0), lights = crowd(lamps(), lit, n0); wheels.castShadow = true; // one draw call for what every car has
    const smoke = softPuffs(300, [0.96, 0.92, 0.85], 0.3, 1, 2.6, 0.75, 1.5);
    const all = models.map(([g, c], i) => { for (const o of g.children[0].children) o.layers.mask = 0; for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const [paint, ...rest] = CASTS[i] || [c, ...CASTS[0].slice(1)], hull = new THREE.Mesh(body(paint, ...rest), cloth); hull.userData.dyn = 1; hull.castShadow = true; g.add(hull);
      return { g, hull, at: new THREE.Vector3(NaN), v: new THREE.Vector3(), turn: [0, 0], slide: false, want: 1, load: 1, rub: 0 }; });
    const find = g => all.find(t => t.g === g);
    return { flames: false,
      crack() { },
      drive(g, nitro, slide, load = 1) { const t = find(g); if (t) { t.slide = slide; t.want = load; } }, // load: g on the wheels, 0 in the air
      frame(dt) { all.forEach((t, n) => { const { g, hull } = t, on = g.visible ? 1 : 0, b = g.children[0], turned = g.children[3].rotation.y; // the steering the engine gives to the simple front wheels
          t.load += (t.want - t.load) * (1 - Math.exp(-dt / 0.12)); const heavy = min(1, max(0, t.load - 1) / 1.3), light = min(1, max(0, 1 - t.load));
          hull.position.copy(b.position); hull.position.y += 0.1 * light - 0.05 * heavy; hull.quaternion.copy(b.quaternion).multiply(tip.setFromAxisAngle(Z, 0.03 * light)); g.updateMatrix(); hull.updateMatrix(); // it leans with the simple body
          fwd.set(1, 0, 0).applyQuaternion(g.quaternion); up.set(0, 1, 0).applyQuaternion(g.quaternion); rt.set(0, 0, 1).applyQuaternion(g.quaternion);
          if (dt > 0) { V.copy(g.position).sub(t.at).divideScalar(dt); t.at.copy(g.position); if (V.length() < 160) t.v.lerp(V, min(1, dt * 10)); } // (a car put back on the track jumps: ignored)
          AXLES.forEach(([x, y, z, size, wide], a) => { t.turn[a] = (t.turn[a] + SPIN * tanh(t.v.dot(fwd) / size / SPIN) * dt) % TAU; SIDES.forEach((sd, j) => { D.position.set(x, y, sd * z); D.scale.setScalar(on); D.updateMatrix();
            E.rotation.set(0, (a ? turned : 0) + (sd < 0 ? PI : 0), sd < 0 ? t.turn[a] : -t.turn[a]); E.scale.set(size, size, wide); E.updateMatrix(); wheels.setMatrixAt(n * 4 + a * 2 + j, Q.multiplyMatrices(g.matrix, D.matrix).multiply(E.matrix)); }); });
          Q.multiplyMatrices(g.matrix, hull.matrix); if (!on) Q.makeScale(0, 0, 0); lights.setMatrixAt(n, Q);
          if (!(dt > 0) || !on) { if (!on) t.at.x = NaN; t.slide = false; t.want = 1; return; }
          if (t.slide) for (t.rub += dt * 75; t.rub > 1; t.rub--) { const sd = Math.random() < 0.5 ? -1 : 1, [x, , z] = AXLES[0], out = sd * (1 + Math.random() * 2); P.set(x - 0.3, 0.2, sd * z + jit(0.3)).applyMatrix4(g.matrix).addScaledVector(t.v, -Math.random() * dt); V.copy(t.v).multiplyScalar(0.62).addScaledVector(rt, out).addScaledVector(up, 0.5 + Math.random()); smoke.emit(P.x, P.y, P.z, V.x + jit(2.4), V.y, V.z + jit(2.4)); }
          t.slide = false; t.want = 1; }); // said again at every frame
        for (const o of [wheels, lights]) o.instanceMatrix.needsUpdate = true; smoke.step(dt); } };
  }, { box: new THREE.Box3(new THREE.Vector3(-1.87, 0.02, -0.92), new THREE.Vector3(1.87, 1.1, 0.92)), fit: { rear: [-1.08, 0.72], front: [1.1, 0.7], tail: [-1.84, 0.52, 0.48], fire: [-1.9, 0.32] } });
})(window);
