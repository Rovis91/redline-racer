// Shapes specific to "egee", family "harbour" (the boats and the plants are sculpted: shapes-egee-sculpt.js): completes the shapes.js catalogue. Metres, Y up.
// See docs/proposals/aegean-cliffs/AMBIANCE-V2.html, zones 1 and 5: small painted fishing boats, wooden pontoons; olive trees as round grey-green crowns. Not yachts, not cranes; not lush green.
(function () {
  Object.assign(SHAPES, {
    // pontoon, L m long along X, 3 m wide, origin at its centre on the deck top: boards on posts that go 5 m down into the water
    pontonEgee: (L = 40) => [['bois', L, 0.35, 3, 0, -0.18, 0, null, 1], ...Array.from({ length: Math.floor(L / 6) + 1 }, (_, i) => [-1, 1].map(k => ['tronc', 0.4, 6, 0.4, -L / 2 + 0.4 + i * (L - 0.8) / Math.floor(L / 6), -2.4, k * 1.35])).flat()],
  });
})();
