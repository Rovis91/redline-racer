// The Sherman seen in "berlin" (M.car.look.team = 'sherman'): the model of shapes-berlin-sculpt.js laid over the plain hull "sherman" of shapes-cars.js, which stays inside it for the physics, the lamps and the wear.
// Two meshes per tank, the armour and the two tracks; the tracks roll with the distance covered by the model on screen. Visual only.
// shortcut: the armour does not dent, only smoke, sparks and fire show the damage; to revisit if the tank must fall to pieces.
(function (G) {
  const TINT = { olive: 0x565a36, steel: 0x5c5c56, link: 0x4a463c, rubber: 0x2c2a28, canvas: 0x8c8258, lens: 0xefe6c0, stop: 0xb8362a, iron: 0x46484a, wood: 0x7a6248 }; // zones of the model, tones of SHAPES.peauBerlin
  const LINKS = 0.6; // metres of track in one drawing of chenilleBerlin
  (G.TEAMS = G.TEAMS || {}).sherman = Object.assign(({ models, mat, SHDC, shdM }) => {
    const weld = (zones, canvas) => { const n = zones.reduce((s, [, g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), c = new THREE.Color(); let i = 0;
      for (const [zn, g] of zones) { const q = g.attributes, k = q.position.count; P.set(q.position.array, i * 3); N.set(q.normal.array, i * 3); U.set(q.uv.array, i * 2); c.set(zn === 'track' ? 0xffffff : zn === 'canvas' ? canvas : TINT[zn] ?? 0x5c5c56); for (let e = 0; e < k; e++) { const s = q.color ? [q.color.getX(e), q.color.getY(e), q.color.getZ(e)] : [1, 1, 1]; C.set([c.r * s[0], c.g * s[1], c.b * s[2]], (i + e) * 3); } i += k; }
      const g = new THREE.BufferGeometry(); for (const [name, a, m] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.BufferAttribute(a, m)); return g; };
    const parts = Object.entries(SHAPES.shermanBerlin()).map(([zn, g]) => [zn, g.index ? g.toNonIndexed() : g]), armour = parts.filter(p => p[0] !== 'track'), belts = weld(parts.filter(p => p[0] === 'track')), paint = mat('matiereBerlin', { vertexColors: true });
    const all = models.map(([g, c], i) => { const map = paint && mat('chenilleBerlin', { vertexColors: true }); map.map = map.map.clone(); map.map.needsUpdate = true; // its own offset: each tank has its speed
      const o = new THREE.Group(); g.add(o); for (const [geo, m] of [[weld(armour, i ? c : TINT.canvas), paint], [belts, map]]) { const q = new THREE.Mesh(geo, m); q.userData.dyn = 1; o.add(q); // a rival carries its colour on its tarpaulins
        const sh = new THREE.Mesh(geo, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -16000 })); sh.layers.set(SHDC); sh.userData.dyn = 1; o.add(sh); shdM.push(sh); }
      return { g, o, map: map.map, x: NaN, z: 0 }; });
    return { flames: true, crack() { },
      frame() { for (const t of all) { if (!t.g.visible) { t.x = NaN; continue; } const p = t.g.position, d = Math.hypot(p.x - t.x, p.z - t.z), b = t.g.children[0]; t.x = p.x; t.z = p.z; if (d < 3) t.map.offset.y = (t.map.offset.y + d / LINKS) % 1; // (a tank put back on the road jumps: ignored)
        t.o.position.copy(b.position); t.o.quaternion.copy(b.quaternion); } } }; // it leans with the hull
  }, { box: new THREE.Box3(new THREE.Vector3(-2.15, 0.02, -1.06), new THREE.Vector3(2.35, 2, 1.06)) });
})(window);
