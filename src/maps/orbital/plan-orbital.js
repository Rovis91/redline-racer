// The plan of "orbital" (Orbital Junk 2186): what stands beside the road, on the floor of the ring, and never stops a car. Places are those of ORBITAL in src/data/maps.js: u, metres round the ring from the start, y, metres across it (+ = right).
// What one drives round (beds, trees, houses) is in BLOCKS there. Read by the scenery-orbital files and by tests/test-orbital.js. No rendering here.
(function (G) {
  // landmarks, which have the size of their model: [kind, u, y, scale, length, width]; they turn their front to the road
  const PROPS = [
    // the quay: what comes back to the station is sorted here
    ['REC_GATE', 14, 0, 1.12, 4, 30], ['REC_TRIBUNE', -46, 34, 1, 60, 10], ['REC_STARTWALL', -44, -34, 1, 47, 15], ['REC_CRANE', 96, -50, 1, 46, 30], ['REC_BALES', 120, 40, 1, 75, 12], ['REC_MAGNET', 214, 62, 1, 30, 27],
    ['REC_COMPACTOR', 190, -46, 1, 34, 16], ['REC_HOPPERS', 470, 92, 1, 83, 19], ['REC_LAUNDRY', 560, -50, 1, 34, 22], ['REC_DOCK', 5540, 64, 1, 92, 20],
    // under the glass bay: nothing but the view, and a dish that looks for someone
    ['EVA_DISH', 3120, 66, 1, 25, 25], ['EVA_MASTS', 3400, -66, 1, 40, 14],
    // the breach: what holds the torn ends together
    ['EVA_TRUSS', 3690, 76, 1, 190, 18], ['EVA_TRUSS', 4130, -76, 1, 190, 18], ['EVA_ARM', 3740, -52, 1, 70, 13], ['EVA_BOTTLES', 4080, 40, 1, 40, 12],
    // the mass driver
    ['MD_BANK', 4690, -44, 1, 131, 22], ['RX_TOKAMAK', 5050, 50, 0.85, 114, 114], ['MD_BANK_B', 5240, -66, 1, 121, 22], ['MD_SHIP', 5330, 62, 1, 110, 32],
  ];
  // rows of small things on both sides: [kind, from u, to u, y, metres from one to the next, length, width, height]; one is left out where a landmark or the road takes its place
  const ROWS = [
    ['REC_CONTAINER', -190, 680, 36, 29, 12.6, 7.6, 8.6], ['REC_CONTAINER', -200, 680, 78, 23, 12.6, 7.8, 14], ['REC_MACHINE', -190, 680, 99, 47, 24, 11, 13], ['REC_BIN', -170, 680, 22, 41, 8.3, 3.8, 2.5],
    ['EVA_PALLET', 3610, 4420, 46, 61, 22, 14, 6], ['EVA_TANK', 3640, 4420, 96, 83, 28, 13, 12], ['MD_CASE', 4460, 5430, 36, 67, 15, 10, 9], ['MD_TANK', 4460, 5430, 94, 71, 36, 16, 15],
  ];
  // coils: the places of the open hoops of the mass driver over the road; EARTH: degrees from the east and under the horizon of the start, half-width: it stands under the glass bay and under the breach
  G.ORBITAL_PLAN = { PROPS, ROWS, COILS: Array.from({ length: 10 }, (_, i) => 4560 + i * 92), EARTH: { east: 180, down: -24, radius: 60 } };
})(typeof window !== 'undefined' ? window : globalThis);
