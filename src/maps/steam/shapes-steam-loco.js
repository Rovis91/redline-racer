// The playable tank engine of "steam" (Indian Steam), sculpted in Blender (tools/blender/steam-loco.py): engine, driving wheel, side rod and driver apart, so that they can be animated, and all of it assembled.
// Metres, front towards +X, y up, z to the right, origin on the ground at the middle. The crank pin of a wheel is at +X in its own frame, LOCO_STEAM.crank from the axle; a wheel of the left side (z < 0) is turned half round Y.
(function () {
  const L = window.LOCO_STEAM = { axles: [-1.3, -0.15, 1], axleY: 0.42, wheelR: 0.42, wheelZ: 0.78, rodZ: 0.885, crank: 0.17, driver: [-1.17, 0.912, 0.28], chimney: [1.68, 2.62, 0], drains: [[1.56, 0.37, 0.79], [1.9, 0.37, 0.79], [1.56, 0.37, -0.79], [1.9, 0.37, -0.79]] };
  const part = label => SHAPES.sculpt(window.STEAM_LOCO_MODELS[label], { tile: 2, s: [0.1, 0.1, 0.1] }); // the model is written 10 times too big (see the script)
  // parts [{ zone: geometry }, x, y, z, turn round Z, left side] joined zone by zone
  const joined = parts => { const Z = {}; for (const [o, x, y, z, a = 0, left] of parts) for (const [zn, g] of Object.entries(o)) { if (left) g.rotateY(Math.PI); g.rotateZ(a); g.translate(x, y, z); (Z[zn] = Z[zn] || []).push(g); }
    return Object.fromEntries(Object.entries(Z).map(([zn, G]) => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(G.flatMap(q => [...q.attributes[k].array]), n)); return [zn, g]; })); };

  Object.assign(SHAPES, {
    locoSteam: (far = 0) => part(far ? 'engineFar' : 'engine'), // without wheels, rods and driver
    locoWheelSteam: (far = 0) => part(far ? 'wheelFar' : 'wheel'), // centred on its axle, along Z, the crank side towards +Z
    locoRodSteam: () => part('rod'), // centred on its middle bush
    locoDriverSteam: () => part('driver'), // origin under the feet: LOCO_STEAM.driver in the engine
    locoFullSteam: (far = 0) => joined([[SHAPES.locoSteam(far), 0, 0, 0], [SHAPES.locoDriverSteam(), ...L.driver], ...[[1, -0.6], [-1, 0.97]].flatMap(([s, a]) => // the two sides a quarter turn apart
      [...L.axles.map(x => [SHAPES.locoWheelSteam(far), x, L.axleY, s * L.wheelZ, a, s < 0]), [SHAPES.locoRodSteam(), L.axles[1] + s * L.crank * Math.cos(a), L.axleY + s * L.crank * Math.sin(a), s * L.rodZ, 0, s < 0]])])
  });
})();
