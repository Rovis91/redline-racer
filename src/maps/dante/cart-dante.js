// The ore cart the cars of "dante" (Dante's Descent) are drawn as (M.car.look.team = 'cartDante'), over the simple model named in M.car.look.type, which the physics and the damage keep: modelled tub, turning wheels. Same contract as loco-steam.js. Visual only.
// Metres, in the car's frame: x forward, y up, z to the right.
(function (G) {
  const SPIN = 34, R = 0.42; // fastest turn of the wheels shown (rad/s), as in loco-steam.js; radius of a wheel
  (G.TEAMS = G.TEAMS || {}).cartDante = Object.assign(({ models, mat }) => {
    const skin = models[0][0].parent.userData.skin, m = SKIN_DANTE.mat({ mat }), D = new THREE.Object3D(), wheel = SKIN_DANTE.solid(SHAPES.cartwheelDante(), skin); D.rotation.order = 'ZYX';
    const all = models.map(([g, c]) => { for (const o of g.children[0].children) o.layers.mask = 0; for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const add = o => { o.castShadow = true; o.userData.dyn = 1; g.add(o); return o; }, body = add(new THREE.Mesh(SKIN_DANTE.solid(SHAPES.cartDante(), skin, { tub: c }), m)), W = add(new THREE.InstancedMesh(wheel, m, 4)); W.frustumCulled = false; return { g, body, W, a: 0, x: NaN, z: 0 }; });
    const pose = t => { let k = 0; for (const s of [-1, 1]) for (const x of [-1.12, 1.12]) { D.position.set(x, R, s * 0.85); D.rotation.set(0, s > 0 ? Math.PI : 0, -t.a); D.updateMatrix(); t.W.setMatrixAt(k++, D.matrix); } t.W.instanceMatrix.needsUpdate = true; };
    all.forEach(pose);
    return { flames: true, crack() { }, frame(dt) { for (const t of all) { const { g, body } = t, b = g.children[0], p = g.position; body.position.copy(b.position); body.quaternion.copy(b.quaternion); // it leans with the hull
      if (!(dt > 0)) continue; const th = -g.rotation.y, v = ((p.x - t.x) * Math.cos(th) + (p.z - t.z) * Math.sin(th)) / dt; t.x = p.x; t.z = p.z; if (Math.abs(v) < 160) { t.a = (t.a + SPIN * Math.tanh(v / R / SPIN) * dt) % 6.2832; pose(t); } } } }; // a cart put back on the track jumps: ignored
  }, { box: new THREE.Box3(new THREE.Vector3(-2.15, 0, -1.05), new THREE.Vector3(2.15, 2.2, 1.05)), tail: [-2.42, 0.6, 0.45] }); // tail: the mouths of the two pipes under the tub (cart() in tools/blender/dante.py)
})(window);
