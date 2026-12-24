// Shapes specific to "paris": complements the catalogue in shapes.js (same conventions: simple shape = geometry, assembly = list of zoned boxes). See docs/methods/SCENERY.md.
(function () {
  const pair = f => [-1, 1].map(f);
  Object.assign(SHAPES, {
    // edge of a round island: open cylinder of radius r and height hh, texture repeated every 8 m (the stone tile)
    cylinderOpen: (r, hh, n) => { const g = new THREE.CylinderGeometry(r, r, hh, n, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.2832 * r / 8, uv.getY(i) * hh / 8); return g; },
    // awning, X along the façade, Z toward the street
    store: () => [['cloth', 11.5, 0.08, 2.6, 0, 3.9, 1.2, [0.42, 0, 0]], ['cloth', 11.5, 0.4, 0.06, 0, 3.15, 2.42], ...pair(sx => ['iron', 0.06, 0.06, 2.6, sx * 5.6, 3.6, 1.2, [0.42, 0, 0]])],
    // café terrace: three marble tables on cast-iron pedestals, two cane chairs each, on 1.4 m of pavement
    terrace: () => [-1, 0, 1].flatMap(k => [['platform', 0.65, 0.04, 0.65, k * 3.6, 0.75, 1.0], ['iron', 0.08, 0.73, 0.08, k * 3.6, 0.37, 1.0], ['iron', 0.45, 0.04, 0.45, k * 3.6, 0.02, 1.0],
      ...pair(sx => [['cane', 0.45, 0.05, 0.42, k * 3.6 + sx * 0.75, 0.46, 1.0], ['cane', 0.06, 0.48, 0.42, k * 3.6 + sx * 0.97, 0.72, 1.0], ...pair(z => ['iron', 0.04, 0.46, 0.04, k * 3.6 + sx * 0.75, 0.23, 1.0 + z * 0.18])]).flat()]),
    // pharmacy cross as a flag: bracket, lit cross perpendicular to the façade (readable along the street)
    crossPharmacy: () => [['iron', 0.08, 0.08, 0.7, 0, 5.2, 0.35], ['crossSign', 0.22, 1.3, 0.42, 0, 5.2, 1.25], ['crossSign', 0.22, 0.42, 1.3, 0, 5.2, 1.25]],
    // stone bridge over the Seine, in the road frame at the tunnel entrance (X across, positive on the city side; Z toward the back of the course):
    // city-side abutment, piers with cutwaters all the way to the other bank (L m); deck at 12 m, parapets. The arches between them (arcadeParis) are placed by the scenery.
    // y0 = water level under the road (negative). Zones: stone, deck (roadway top), iron (railings, lamp posts)
    bridge: (L, y0) => {
      const Z = 10, D = 16, B = [['stone', 32, 13.5 - y0, D, 24.5, (13.5 + y0) / 2, Z, null, 1], ['deck', L + 40, 0.3, D - 1.2, 40 - (L + 40) / 2, 13.65, Z], ['stone', L + 40, 1.6, D, 40 - (L + 40) / 2, 12.7, Z, null, 1],
        ...pair(sz => ['stone', L + 40, 1.1, 0.6, 40 - (L + 40) / 2, 14.3, Z + sz * (D / 2 - 0.3)]), ['stone', L + 41, 0.4, D + 0.8, 40 - (L + 40) / 2, 13.4, Z]];
      for (let x = -14, k = 0; x > -L; x -= 42, k++) {
        B.push(['stone', 6, 12 - y0 + 2, D, x, (12 + y0 - 2) / 2, Z, null, 1], ...pair(sz => ['stone', 4.2, 7 - y0 + 2, 4.2, x, (7 + y0 - 2) / 2, Z + sz * (D / 2 + 1.4), [0, 0.785, 0]])); // pier up to the deck, cutwaters
        if (x - 42 <= -L) B.push(['stone', 26, 13.5 - y0, D, -L - 4, (13.5 + y0) / 2, Z, null, 1]); // abutment on the other bank
        B.push(...pair(sz => ['iron', 0.3, 5, 0.3, x, 16.5, Z + sz * (D / 2 - 0.3)]), ...pair(sz => ['lampObj', 0.7, 0.8, 0.7, x, 19.2, Z + sz * (D / 2 - 0.3)]));
      }
      return B;
    },
    // bronze mooring ring set into the quay wall, origin at the setting, the wall is the plane X = 0, the ring hangs toward -Y
    annulus: () => [['iron', 0.25, 0.25, 0.25, 0, 0, 0], ...pair(sz => ['iron', 0.08, 0.5, 0.08, 0.12, -0.35, sz * 0.22]), ['iron', 0.08, 0.08, 0.5, 0.12, -0.6, 0]],
    // island in the river, long along the X axis: stone quay walls from the water (y0) to the ground (y1), cutwaters at both ends; zones: quay (stone), ground (top)
    island: (L, D, y0, y1) => { const h = y1 - y0, c = (y0 + y1) / 2, p = D / Math.SQRT2; return [['quay', L, h, D, 0, c, 0, null, 1], ...pair(sx => ['quay', p, h, p, sx * L / 2, c, 0, [0, 0.785, 0]]),
      ['ground', L, 0.1, D - 0.4, 0, y1 + 0.05, 0], ...pair(sx => ['ground', p - 0.3, 0.1, p - 0.3, sx * L / 2, y1 + 0.05, 0, [0, 0.785, 0]])]; },
    // river bank, long along the X axis: quay wall from the water (y0) to the ground (y1); zones: quay, ground
    shore: (L, D, y0, y1) => [['quay', L, y1 - y0, D, 0, (y0 + y1) / 2, 0, null, 1], ['ground', L, 0.1, D, 0, y1 + 0.05, 0]],
    // square furniture. Granite bollard of the central island (chains are placed separately); bronze slab and flame under the arch, flat: one drives over them
    bollard: () => [['stone', 0.55, 0.75, 0.55, 0, 0.375, 0], ['stone', 0.4, 0.18, 0.4, 0, 0.84, 0]],
    flame: () => [['bronze', 2.6, 0.05, 1.6, 0, 0.025, 0], ['bronze', 0.9, 0.1, 0.9, 0, 0.1, 0], ['fire', 0.3, 0.3, 0.3, 0, 0.3, 0], ['fire', 0.16, 0.22, 0.16, 0, 0.55, 0]],
    // on the pavement, origin at the ground, Z toward the roadway: slatted public bench
    bench: () => [['vert', 1.8, 0.06, 0.5, 0, 0.45, 0], ['vert', 1.8, 0.4, 0.06, 0, 0.75, -0.25], ...pair(sx => ['iron', 0.08, 0.45, 0.5, sx * 0.8, 0.225, 0])],
    // Arc de Triomphe: 45 m wide (X), 22 deep (Z), 50 high. Great arch 14.6 m under 29 m along the Z axis, side arches 8.4 m under 18.7 m along the X axis;
    // four piers with plinths; the vaults (arcadeParis) and the sculpted groups (tropheeParis) are placed by the scenery; cornice, frieze, attic with escutcheons. Zones: stone, relief (sculpted parts)
    arcParis: () => {
      const L = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(['stone', 15.2, 22, 6.8, sx * 14.9, 11, sz * 7.6, null, 1], ['stone', 16, 1.4, 7.6, sx * 14.9, 0.7, sz * 7.6], ['stone', 15.8, 0.7, 7.4, sx * 14.9, 22.2, sz * 7.6]);
      for (const sx of [-1, 1]) L.push(['stone', 15.2, 7.2, 22, sx * 14.9, 25.6, 0, null, 1]);
      L.push(['stone', 45, 19.8, 22, 0, 39.1, 0, null, 1], ['relief', 45.4, 2.6, 22.4, 0, 34.6, 0], ['stone', 46.6, 1.2, 23.6, 0, 37.5, 0], ['stone', 46, 1, 23, 0, 49.5, 0], ['stone', 45.6, 0.6, 22.6, 0, 29.6, 0]);
      for (const x of [-18, -9, 0, 9, 18]) L.push(...pair(sz => ['relief', 3, 3, 0.4, x, 43.5, sz * 11.2]));
      return L;
    },
    // perched pigeon, origin at the ground, head toward +X (instanced by the dozens: a single grey block, darker head)
    pigeon: () => [['feather', 0.3, 0.16, 0.15, 0, 0.14, 0], ['feather', 0.12, 0.03, 0.14, -0.2, 0.18, 0], ['headEl', 0.09, 0.1, 0.08, 0.17, 0.26, 0]],
    // shutter of a shopfront, origin at the top of the opening, hangs toward -Y; scaled in height as it rises
    curtain: () => { const g = new THREE.BoxGeometry(11.5, 3, 0.08); g.translate(0, -1.5, 0); return g; },
  });
})();
