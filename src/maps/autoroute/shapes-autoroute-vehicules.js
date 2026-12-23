// Shapes specific to "autoroute", family "vehicles", the two assembled from boxes; the wrecks and the tram are sculpted (shapes-autoroute-sculpt.js). Metres, origin on the ground at the centre, Z = length (front toward -Z), X = width, Y up.
// Assemblies (lists of boxes [zone, w, h, d, x, y, z, rotation]); zones: the shared materials of the map (MAT in scenery-autoroute.js).
(function () {
  const wheels = (w, zs, r = 0.62) => zs.flatMap(z => [-1, 1].map(s => ['tyre', 0.28, r, r, s * (w / 2 - 0.1), r / 2 - 0.08, z]));
  Object.assign(SHAPES, {
    // road-works arrow board on its trailer, 2.6 × 1.7 m panel 3.85 m up, facing -Z (its lamps are lit by scenery-autoroute-vie.js)
    flecheChantierAutoroute: () => [['yellow', 1.7, 0.3, 1.3, 0, 0.6, 0], ...wheels(1.7, [0], 0.6), ['steel', 0.1, 0.1, 1.2, 0, 0.5, -1.1], ['steel', 0.16, 1.6, 0.16, 0, 1.5, 0], ['dark', 2.6, 1.7, 0.14, 0, 3, 0], ['yellow', 2.7, 0.1, 0.16, 0, 3.9, 0], ['yellow', 2.7, 0.1, 0.16, 0, 2.1, 0]],
    // river barge aground, 8 × 38 m: rusted hull, hatch covers, wheelhouse aft. Origin at its keel line
    bargeAutoroute: () => [['rust', 8, 3, 34, 0, 1.5, 2], ['rust', 5.6, 2.8, 5, 0, 1.7, -16.2], ['rust', 2.8, 2.4, 3, 0, 2, -18.6], ...[-12, -4, 4, 12].map(z => ['dark', 8.1, 2.2, 0.25, 0, 1.6, z]), ...[-1, 1].flatMap(s => [-14, -7, 0, 7].map(z => ['steel', 0.08, 1, 0.08, s * 3.9, 3.6, z])), ...[-1, 1].map(s => ['steel', 0.06, 0.06, 24, s * 3.9, 4, -2]), ['steel', 7.2, 0.6, 26, 0, 3.3, -3], ['steel', 8.3, 0.4, 38.4, 0, 2.9, 0], ['concrete', 6, 3, 5, 0, 4.5, 15], ['pane', 6.1, 0.9, 4.6, 0, 5.1, 15], ['steel', 6.6, 0.3, 5.6, 0, 6.15, 15], ['steel', 0.4, 4, 0.4, 0, 8, 14]],
  });
})();
