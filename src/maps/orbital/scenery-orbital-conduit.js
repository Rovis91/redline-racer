// The conduit of "orbital" (zone Z02): the tube as it is seen from outside and through its own windows, bay by bay, its ribs, and what hangs between two ribs. Context c: scenery-orbital.js.
(window.ORBITAL_ZONES = window.ORBITAL_ZONES || []).push(c => {
  const { K, ST, RQ, zoneOf, tube, windowAt, made, put, unit, ringOf, hash } = c, { floor } = Math;
  let last = 0; for (let k = 0; k + 3 <= K; k += 3) { const m = k * ST; if (zoneOf(m) !== 'Z02' || !tube(RQ[k]) || !tube(RQ[k + 3])) continue; const win = windowAt(k); last = (last + 1 + (hash(k, 1) < 0.5 ? 1 : 0)) % 3; // a bay: 12 m between two ribs
    put(PLACES_ORBITAL.bend(made(unit(win ? 'mTubeWindow' : ['mTubeA', 'mTubeB', 'mTubeC'][last], 1 + floor(hash(k, 2) * 4))), ringOf(m + 6, win || (hash(k, 3) < 0.5 ? 1 : -1)), 50)); if (k % 12) put(PLACES_ORBITAL.bend(made(unit(k % 2 ? 'mRibA' : 'mRibB')), ringOf(m), 50)); }
});
