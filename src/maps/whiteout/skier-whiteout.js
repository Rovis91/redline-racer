// The plain skier of "whiteout", boxes at the right size (M.car.look.team = 'skierWhiteout'), over the simple model named in M.car.look.type, which the physics and the damage keep. Visual only.
// shortcut: a stand-in, until the modelled skier takes its name and its place in map-assets.js; pose() is the same.
// Metres, in the car's frame: x forward, y up, z to the right.
(function (G) {
  const PARTS = [ // [length, height, width, x, y, z, lean, colour: 0 the rider's own]
    [1.8, 0.04, 0.1, 0.05, 0.03, -0.17, 0, 0xff632c], [1.8, 0.04, 0.1, 0.05, 0.03, 0.17, 0, 0xff632c], [0.3, 0.28, 0.13, 0, 0.19, -0.17, 0, 0x18212b], [0.3, 0.28, 0.13, 0, 0.19, 0.17, 0, 0x18212b],
    [0.17, 0.42, 0.17, 0.08, 0.5, -0.17, 0.5, 0x666a72], [0.17, 0.42, 0.17, 0.08, 0.5, 0.17, 0.5, 0x666a72], [0.2, 0.44, 0.19, -0.02, 0.82, -0.14, -0.7, 0x666a72], [0.2, 0.44, 0.19, -0.02, 0.82, 0.14, -0.7, 0x666a72],
    [0.3, 0.6, 0.46, 0.08, 1.22, 0, 0.75, 0], [0.16, 0.4, 0.34, -0.1, 1.3, 0, 0.75, 0x18212b], [0.28, 0.28, 0.26, 0.4, 1.58, 0, 0, 0xf4f1ea], [0.06, 0.1, 0.22, 0.54, 1.56, 0, 0, 0x18212b],
    [0.12, 0.44, 0.12, 0.32, 1.2, -0.34, 1.1, 0], [0.12, 0.44, 0.12, 0.32, 1.2, 0.34, 1.1, 0], [1.1, 0.03, 0.03, 0, 0.98, -0.42, 0.25, 0x18212b], [1.1, 0.03, 0.03, 0, 0.98, 0.42, 0.25, 0x18212b], [0.05, 0.14, 0.14, -0.5, 0.86, -0.42, 0, 0xb9e83f], [0.05, 0.14, 0.14, -0.5, 0.86, 0.42, 0, 0xb9e83f]];
  const figure = own => { const P = [], N = [], C = [], U = [], c = new THREE.Color(); for (const [l, h, w, x, y, z, lean, col] of PARTS) { const g = new THREE.BoxGeometry(l, h, w).rotateZ(-lean).translate(x, y, z).toNonIndexed(), a = g.attributes; c.set(col || own); P.push(...a.position.array); N.push(...a.normal.array); U.push(...a.uv.array); for (let i = 0; i < a.position.count; i++) C.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; };
  (G.TEAMS = G.TEAMS || {}).skierWhiteout = Object.assign(({ models, mat }) => {
    const own = mat('paint', { vertexColors: true }), all = models.map(([g, c]) => { for (const o of g.children[0].children) o.layers.mask = 0; for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const turn = new THREE.Group(), body = new THREE.Mesh(figure(c), own); turn.userData.dyn = body.userData.dyn = 1; turn.position.y = 0.8; body.position.y = -0.8; body.castShadow = true; turn.add(body); g.add(turn); return { g, turn, s: {}, th: g.rotation.y, x: NaN, z: 0, lean: 0, low: 0, side: 0 }; });
    return { crack() { }, drive() { }, pose(g, car) { const t = all.find(q => q.g === g); if (t) t.s = car; },
      frame(dt) { if (dt > 0) for (const t of all) { const { g, s, turn } = t, p = g.position, k = Math.min(1, dt * 8), w = Math.atan2(Math.sin(g.rotation.y - t.th), Math.cos(g.rotation.y - t.th)) / dt, v = Math.hypot(p.x - t.x, p.z - t.z) / dt; t.th = g.rotation.y; t.x = p.x; t.z = p.z;
        t.lean += ((s.air || s.on || !(v < 160) ? 0 : Math.max(-0.75, Math.min(0.75, Math.atan(v * -w / 9.8) * 0.8))) - t.lean) * k; t.side += ((s.on ? 1.3 : 0) - t.side) * k; t.low += ((s.air ? 0.7 : 1) * (s.grab > 0.5 ? 0.6 : 1) - t.low) * k;
        turn.rotation.set(t.lean + 0.3 * (s.wob || 0) * Math.sin(p.x + p.z), t.side - (s.spin || 0), s.flip || 0, 'YXZ'); turn.scale.y = t.low; } } };
  }, { box: new THREE.Box3(new THREE.Vector3(-0.85, 0, -0.45), new THREE.Vector3(0.95, 1.75, 0.45)), fit: { rear: [-0.7, 0.17], front: [0.7, 0.17], tail: [-0.9, -60, 0.17], fire: [-0.9, 0.1] } }); // tail: far under the snow, a skier has no lamps to leave a trail
})(window);
