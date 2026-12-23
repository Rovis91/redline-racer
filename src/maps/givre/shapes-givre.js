// Shapes specific to "givre" (Nuit Blanche): complements the catalogue in shapes.js (simple shape = geometry, assembly = list of zoned boxes). See docs/methods/SCENERY.md.
(function () {
  Object.assign(SHAPES, {
    // snow marker: the stake poking out of the drifts at the edge of pass roads, topped with a retroreflective collar
    milestone: () => [['stake', 0.14, 2.8, 0.14, 0, 1.4, 0], ['collar', 0.2, 0.35, 0.2, 0, 2.45, 0]],
    // pass sign: two posts, one plate
    signCol: () => [...[-1, 1].map(sd => ['pole', 0.14, 3, 0.14, 0, 1.5, sd * 1.7]), ['plate', 0.1, 1.3, 4, 0, 2.9, 0]],
    // "verglas" sign (black ice) 150 m before each plate (plate facing X), a blue light on top, like the pass markers
    signBlackIce: () => [['pole', 0.14, 3.6, 0.14, 0, 1.8, 0], ['plate', 0.08, 1.1, 2.9, 0.08, 2.9, 0], ['fire', 0.45, 0.45, 0.45, 0, 3.8, 0]],
  });
})();
