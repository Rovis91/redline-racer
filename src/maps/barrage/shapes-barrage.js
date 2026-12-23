// Shapes specific to "barrage": completes the shapes.js catalog (same conventions: simple shape = geometry, assembly = list of boxes with zones). See docs/methods/SCENERY.md.
// Each shape states the reference sheet it follows (REFS n°).
(function () {
  const B = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.userData.dim = [w, h, d]; return g; }, pair = f => [-1, 1].map(f);
  const backdrop = (g, y) => { g.translate(0, y, 0); return g; };
  Object.assign(SHAPES, {
    // REFS 2 — spray cloud: three crossed 1 m planes (scaled per instance), centered on the origin
    haze: () => { const gs = [0, 1, 2].map(k => { const p = new THREE.PlaneGeometry(1, 1); p.rotateY(k * Math.PI / 3); return p; });
      const P = [], UV = [], I = []; gs.forEach(p => { const b = P.length / 3; P.push(...p.attributes.position.array); UV.push(...p.attributes.uv.array); I.push(...Array.from(p.index.array, i => i + b)); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g; },
    necklace: () => backdrop(new THREE.CylinderGeometry(5.3, 5.3, 0.6, 16), 0.3),
    exciter: () => backdrop(new THREE.CylinderGeometry(1.6, 1.6, 2.4, 10), 1.2),
    // REFS 3 — lid of a unit at standstill, flush with the ground (driven over): 9 m disc
    lid: () => backdrop(new THREE.CylinderGeometry(4.5, 4.5, 0.12, 16), 0.06),
    // REFS 3 — hall overhead crane (X across the hall, L = span): double girder, trolley, hanging cab, hook
    overheadCrane: (L = 50) => [['steelMat', L, 1.8, 1.2, 0, 0, -1.6, null, 1], ['steelMat', L, 1.8, 1.2, 0, 0, 1.6], ...pair(sd => ['steelMat', 2, 1.6, 8, sd * L / 2, 0, 0]),
      ['trolley', 6, 1.8, 5, -8, 1.8, 0], ['cabin', 3, 2.4, 3, L / 2 - 4, -2.4, 0], ['cable', 0.25, 9, 0.25, -8, -4.5, 0], ['hook', 1.4, 1.2, 0.7, -8, -9.5, 0]],
    // REFS 7 — khrushchevka: 5-storey bar block (w × 15 × 12 m), flat roof, entrance canopies on the +Z side; the facade is one 15 m texture
    barLine: (w = 60, H = 15) => [['facade', w, H, 12, 0, H / 2, 0, null, 1], ['roofM', w + 0.6, 0.3, 12.6, 0, H + 0.15, 0]],
    // pioneer camp hut (X = along): plinth, painted plank walls, pitched roof, gables, two windows
    hutPio: () => [['plinth', 9, 4, 6, 0, -1.9, 0], ['intoWall', 8.4, 2.8, 5.4, 0, 1.4, 0, null, 1], ...pair(sd => ['roofM', 9.4, 0.25, 3.7, 0, 3.55, sd * 1.5, [sd * 0.52, 0, 0], 1]), ...pair(sd => ['intoWall', 0.2, 1.5, 3.2, sd * 4.1, 3.2, 0]), ...pair(sd => ['pane', 1.4, 1, 0.1, sd * 2, 1.7, 2.72])],
    // above-ground heating pipe: an eight-sided tube 0.56 m across, one metre long, lying along X (scaled per instance) or upright
    tubeGES: () => { const g = new THREE.CylinderGeometry(0.28, 0.28, 1, 8); g.rotateZ(Math.PI / 2); return g; }, tubeGESv: () => new THREE.CylinderGeometry(0.28, 0.28, 1, 8),
    // REFS 7 — concrete bus shelter, mosaic at the back (face toward +Z)
    shelterBus: () => [['concretePart', 7, 0.4, 3, 0, 3, 0], ['mosaic', 7, 2.8, 0.3, 0, 1.4, -1.3], ...pair(sd => ['concretePart', 0.3, 2.8, 2.6, sd * 3.4, 1.4, 0]), ['bench', 4, 0.5, 0.6, 0, 0.5, -0.8]],
    // REFS 5 — control tower on the abutment: shaft with slit windows, a bracketed gallery and its rail, glazed room with mullions, overhanging roof, aerials
    controlTower: () => [['concretePart', 7, 25, 7, 0, 11.5, 0, null, 1], ['concretePart', 9, 0.8, 9, 0, 22.6, 0], ['concretePart', 12.4, 0.5, 12.4, 0, 23.6, 0], ['concretePart', 10, 0.9, 10, 0, 24.2, 0], ['pane', 9.6, 2.9, 9.6, 0, 26, 0], ['concretePart', 11.6, 0.8, 11.6, 0, 27.9, 0], ['concretePart', 8, 0.8, 8, 0, 28.6, 0],
      ...[-1, 1].flatMap(e => [-4.8, -1.6, 1.6, 4.8].flatMap(u => [['steelMat', 0.2, 3, 0.2, u, 26, e * 4.86], ['steelMat', 0.2, 3, 0.2, e * 4.86, 26, u]])), ...pair(e => ['steelMat', 12.4, 0.12, 0.12, 0, 24.9, e * 6.1]), ...pair(e => ['steelMat', 0.12, 0.12, 12.4, e * 6.1, 24.9, 0]), ...[-6.1, -2, 2, 6.1].flatMap(u => pair(e => ['steelMat', 0.12, 1.1, 0.12, u, 24.4, e * 6.1])),
      ...[5, 10, 15].flatMap(y => pair(e => ['pane', 0.9, 2.2, 0.2, 0, y, e * 3.5])), ...[5, 10, 15].map(y => ['pane', 0.2, 2.2, 0.9, -3.5, y, 0]), ['steelMat', 0.3, 12, 0.3, 2, 35, 2], ['steelMat', 3, 0.16, 0.16, 2, 38, 2], ['steelMat', 2.2, 0.16, 0.16, 2, 36.5, 2], ['steelMat', 0.2, 7, 0.2, -2.5, 32.4, -2]],
  });
})();
