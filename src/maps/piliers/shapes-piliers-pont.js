// Shapes specific to "piliers", family "bridge": completes the shapes.js catalogue. Metres, Y up. Assemblies (lists of boxes [zone, w, h, d, x, y of the centre, z, rotation]); zones are names of the map's shared materials (MAT in scenery-piliers.js): steel, stone.
// See docs/proposals/sky-pillars/AMBIANCE-V2.html, zone 3: two dark steel towers, a portal each; massive stone anchor blocks set in the rock. Not a glass deck, not towers rising from the ravine floor.
// The cables and hangers are bars placed by the scenery (they follow the deck); the deck and its railing are ribbons.
(function () {
  const pair = f => [-1, 1].map(f);
  Object.assign(SHAPES, {
    // a tower in the road frame (X across, origin on the axis at deck level): two box-section legs w apart rising ht above the deck and going `below` metres under it to their stone footing, stiffener plates every 7 m,
    // a top beam with the two cable saddles, a portal beam 9 m above the roadway with haunches at its corners, two crosses of bracing above it
    pylonePiliers: (w = 21, ht = 50, below = 30) => { const mid = (ht + 10) / 2, half = (ht - 13) / 2, bx = Math.hypot(w - 2, half), an = Math.atan2(half, w - 2);
      return [...pair(sd => [['steel', 2.6, ht + below, 3.6, sd * w / 2, (ht - below) / 2, 0], ['steel', 3.4, ht * 0.4 + below, 2.4, sd * w / 2, (ht * 0.4 - below) / 2, 0], ['steel', 3.8, 1.2, 5, sd * w / 2, ht + 0.6, 0], ['steel', 1.6, 1.6, 6.5, sd * w / 2, ht + 1.9, 0], ['stone', 7, 6, 8, sd * w / 2, -below + 1, 0], ['stone', 5, 2, 6, sd * w / 2, -below + 5, 0],
          ...Array.from({ length: Math.floor(ht / 7) }, (_, k) => ['steel', 3, 0.35, 4.1, sd * w / 2, 4 + k * 7, 0]), ['steel', 2.6, 1.2, 2, sd * (w / 2 - 1.8), 8.9, 0, [0, 0, sd * 0.75]], ['steel', 4.6, 1.2, 2, sd * (w / 2 - 2.8), ht - 3.8, 0, [0, 0, sd * 0.75]]]).flat(),
        ['steel', w + 3, 2.6, 3, 0, ht - 1.4, 0], ['steel', w + 3.4, 0.4, 3.6, 0, ht + 0.1, 0], ['steel', w, 2.4, 2.6, 0, 10.4, 0], ['steel', w, 0.4, 3.4, 0, 11.7, 0], ['steel', w - 2, 0.9, 1.6, 0, mid + 0.8, 0],
        ...[0, 1].flatMap(k => pair(sd => ['steel', bx, 0.8, 0.8, 0, 11.6 + half * (k + 0.5), 0, [0, 0, sd * an]])), ...(below > 16 ? [['steel', w, 2, 3, 0, -below * 0.5, 0]] : [])]; }, // a strut between the legs where they go far down
    // a round bar t thick and l long along Z, centred: cables, hangers, ropes
    tigePiliers: (t = 0.5, l = 10, n = 6) => new THREE.CylinderGeometry(t / 2, t / 2, l, n, 1, true).rotateX(Math.PI / 2),
    // an anchor block beside the road (X away from the road, Z along it): a stepped mass of dressed stone w × ht × d, the steel shoe of the cable on its top
    culeePiliers: (w = 8, ht = 5, d = 26) => [['stone', w, ht + 6, d, 0, ht / 2 - 3, 0], ['stone', w * 0.7, 2, d * 0.55, 0, ht + 1, 0], ['steel', 2, 1.6, 4, 0, ht + 2.8, 0]],
  });
})();
