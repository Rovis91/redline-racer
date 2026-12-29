// The ore cart the cars of "dante" (Dante's Descent) are drawn as (M.car.look.team = 'cartDante'), over the simple model named in M.car.look.type, which the physics and the damage keep.
// shortcut: plain boxes that do not dent, nor do the wheels turn; replaced by the modelled cart once the layout is accepted.
(function (G) {
  (G.TEAMS = G.TEAMS || {}).cartDante = Object.assign(({ models, mat }) => {
    const T = G.THREE, iron = mat('paint', { c: 0x4a4644 }), ore = mat('paint', { c: 0x8f8574 }), lamp = mat('paint', { c: 0xffc070, emis: 1 }), box = (g, m, w, h, d, x, y, z, rz = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = rz; o.userData.dyn = 1; g.add(o); return o; };
    const all = models.map(([g, c]) => { for (const o of g.children[0].children) o.layers.mask = 0; for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const o = new T.Group(), tub = mat('paint', { c }); g.add(o); box(o, iron, 3.9, 0.25, 1.3, 0, 0.62, 0); // x forward, z to the right
      for (const s of [-1, 1]) { box(o, tub, 3.6, 1.05, 0.12, 0, 1.3, s * 0.92); box(o, iron, 3.8, 0.12, 0.2, 0, 1.86, s * 0.94); box(o, tub, 0.12, 1.15, 1.8, s * 1.85, 1.3, 0, -s * 0.22); box(o, lamp, 0.12, 0.22, 0.26, 2.05, 1.05, s * 0.6);
        for (const x of [-1.15, 1.15]) { const w = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.2, 14), iron); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, s * 0.85); w.userData.dyn = 1; o.add(w); } }
      box(o, ore, 3.4, 0.5, 1.7, 0, 1.45, 0); box(o, iron, 0.1, 1.3, 0.1, -1.6, 1.7, 0.75, 0.3); return { g, o }; });
    return { crack() { }, frame() { for (const { g, o } of all) { const b = g.children[0]; o.position.copy(b.position); o.quaternion.copy(b.quaternion); } } }; // it leans with the hull
  }, { box: new THREE.Box3(new THREE.Vector3(-2.1, 0, -1.05), new THREE.Vector3(2.15, 2, 1.05)) });
})(window);
