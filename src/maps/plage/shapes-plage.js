// Shapes specific to "plage" (Playa 307): completes the shapes.js catalogue (simple shape = geometry, assembly = list of boxes with zones). See docs/methods/SCENERY.md.
(function () {
  const pair = f => [-1, 1].map(f);
  Object.assign(SHAPES, {
    // palapa roof: eight-sided thatch cone, 1 m radius and height (to be scaled); origin at the base
    roofPalapa: () => { const g = new THREE.ConeGeometry(1, 1, 8, 1, true); g.translate(0, 0.5, 0); return g; },
    // round wooden post 1 m high (to be stretched); origin at the foot
    poleWood: () => { const g = new THREE.CylinderGeometry(0.1, 0.12, 1, 6); g.translate(0, 0.5, 0); return g; },
    // marker buoy: small sphere 1 m in diameter to be scaled; origin at the centre
    buoyPlage: () => new THREE.IcosahedronGeometry(0.5, 1),
    // rope stretched along X between two posts: thin tube 1 m long (to be stretched in X)
    racingLine: () => { const g = new THREE.CylinderGeometry(0.03, 0.03, 1, 4); g.rotateZ(Math.PI / 2); return g; },
    // scrub bush: low ball, 1 m radius; origin at ground level
    bush: () => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(1, 0.6, 1); g.translate(0, 0.35, 0); return g; },
    // dry-stone low wall, L m along X
    lowwall: (L = 6) => [['stone', L, 0.9, 0.7, 0, 0.45, 0, null, 1], ['stone', L, 0.15, 0.85, 0, 0.95, 0]],
    // vertical plane 1 m × 1 m (vines, light rays); origin at the top, middle: it hangs down
    pan: () => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -0.5, 0); return g; },
    // square pennant 0.4 × 0.5 m hanging from its string (string along X); origin at the string
    pennant: () => { const g = new THREE.PlaneGeometry(0.42, 0.52); g.translate(0, -0.26, 0); return g; },
    // pink flamingo (sheet 7): thin legs, body, S-shaped neck (two pieces), head and black beak; t = 1 head in the water (feeding); bow toward +X; origin at ground (under 0.2 m of water)
    flamingo: (t = 0) => [['paw', 0.04, 1.05, 0.04, 0, 0.5, -0.07], ['paw', 0.04, 1.05, 0.04, 0.05, 0.5, 0.07], ['feather', 0.75, 0.38, 0.34, 0, 1.2, 0, [0, 0, 0.1], 1], ['feather', 0.3, 0.2, 0.3, -0.42, 1.23, 0, [0, 0, -0.3]],
      ...(t ? [['feather', 0.09, 0.75, 0.09, 0.45, 0.95, 0, [0, 0, 0.6]], ['feather', 0.18, 0.12, 0.12, 0.62, 0.55, 0], ['beak', 0.14, 0.08, 0.07, 0.72, 0.48, 0]]
        : [['feather', 0.09, 0.55, 0.09, 0.38, 1.55, 0, [0, 0, -0.35]], ['feather', 0.09, 0.4, 0.09, 0.44, 1.95, 0, [0, 0, 0.3]], ['feather', 0.2, 0.13, 0.12, 0.5, 2.18, 0], ['beak', 0.14, 0.08, 0.07, 0.64, 2.12, 0, [0, 0, -0.5]]])],
    // wooden lagoon observation tower (sheet 7): four 9 m posts, two decks, railings; the palapa roof is placed separately; origin at ground
    obsTower: () => [...pair(a => pair(b => ['wood', 0.25, 9, 0.25, a * 1.8, 4.5, b * 1.8])).flat(), ['wood', 4.2, 0.2, 4.2, 0, 4, 0, null, 1], ['wood', 4.2, 0.2, 4.2, 0, 8, 0, null, 1],
      ...pair(sd => ['wood', 4.2, 0.9, 0.08, 0, 8.55, sd * 2.05]), ...pair(sd => ['wood', 0.08, 0.9, 4.2, sd * 2.05, 8.55, 0]), ['wood', 5.4, 0.12, 0.9, 0, 2, 2.6, [0, 0, 0.8]]],
    // rental kayak, bow toward +X; origin on the water
    kayak: () => [['hull', 3.6, 0.3, 0.7, 0, 0.1, 0], ['hull', 0.7, 0.24, 0.4, 2.0, 0.1, 0], ['seat', 0.5, 0.08, 0.5, -0.2, 0.28, 0], ['seat', 0.06, 0.06, 2.2, 0.2, 0.55, 0, [0, 0.5, 0.2]]],
    // parked bicycle, along X; origin at ground
    bike: () => [...pair(sd => ['wheelPart', 0.68, 0.68, 0.05, sd * 0.52, 0.34, 0]), ['rackFrame', 1.05, 0.05, 0.05, 0, 0.62, 0, [0, 0, 0.12]], ['rackFrame', 0.05, 0.55, 0.05, -0.15, 0.62, 0], ['rackFrame', 0.5, 0.05, 0.05, 0.42, 0.95, 0]],
    // disc laid flat, 1 m radius: ceiling light hole, sunspot on the ground; origin at center
    discPlage: () => { const g = new THREE.CircleGeometry(1, 16); g.rotateX(-Math.PI / 2); return g; },
    // Cozumel ferry, bow toward +X: white hull, stripe, two decks; origin at the waterline
    ferry: () => [['hull', 40, 4, 9, 0, 1, 0], ['bandStrip', 40.2, 0.8, 9.2, 0, 2.2, 0], ['hull', 26, 3, 8, -3, 4.5, 0], ['pane', 26.2, 1, 8.2, -3, 4.8, 0], ['hull', 12, 2.5, 6, -6, 7.2, 0]],
  });
})();

// Shapes from the redesign. Facades face -Z (toward the road), X along the road. Origin at ground, at the midpoint.
(function () {
  const pair = f => [-1, 1].map(f), runSuite = (n, f) => Array.from({ length: n }, (_, k) => f(k, _));
  Object.assign(SHAPES, {
    // resort pool: light coping and turquoise water flush with the ground
    pool: (L = 14, P = 7) => [['slab', L + 1.6, 0.25, P + 1.6, 0, 0.12, 0], ['water', L, 0.1, P, 0, 0.24, 0]],
    // feria Ferris wheel (D-1), 24 m diameter, at rest: two 20-segment rims, spokes, ten gondolas in the festival's three colors, A-frame legs. In the XY plane
    bigWheel: () => {
      const R = 11, Y = 13.5, n = 20, l = 2 * R * Math.sin(Math.PI / n) + 0.1, cab = ['cabA', 'cabB', 'cabC'];
      return [...pair(sz => runSuite(n, k => { const a = (k + 0.5) / n * 6.2832; return ['iron', l, 0.22, 0.22, Math.cos(a) * R * Math.cos(Math.PI / n), Y + Math.sin(a) * R * Math.cos(Math.PI / n), sz * 1.1, [0, 0, a + 1.5708]]; })).flat(),
        ...pair(sz => runSuite(10, k => { const a = k / 10 * 6.2832; return ['iron', R, 0.1, 0.1, Math.cos(a) * R / 2, Y + Math.sin(a) * R / 2, sz * 1.1, [0, 0, a]]; })).flat(),
        ...runSuite(10, k => { const a = k / 10 * 6.2832; return [cab[k % 3], 1.5, 1.3, 1.8, Math.cos(a) * R, Y + Math.sin(a) * R - 0.9, 0, null, 1]; }), ['iron', 0.6, 0.6, 3, 0, Y, 0],
        ...pair(sx => pair(sz => ['foot', 0.4, 15.2, 0.4, sx * 3.6, Y / 2 - 0.3, sz * 1.6, [0, 0, sx * 0.26], 1])).flat(), ['foot', 12, 0.5, 5, 0, 0.25, 0]];
    },
    // village water tower (D-1): tank on four braced legs, 18 m; text zone = the painted name
    waterTowerPlage: () => [['vat', 7, 5, 7, 0, 15.5, 0, null, 1], ['vat', 7.6, 0.4, 7.6, 0, 18.2, 0], ['plainText', 6.2, 1.8, 0.1, 0, 15.6, -3.56], ...pair(a => pair(b => ['foot', 0.6, 13, 0.6, a * 2.8, 6.5, b * 2.8, null, 1])).flat(),
      ...pair(b => ['foot', 6, 0.25, 0.25, 0, 5, b * 2.8, [0, 0, 0.6]]), ...pair(b => ['foot', 6, 0.25, 0.25, 0, 9.5, b * 2.8, [0, 0, -0.6]])],
    // red and white antenna, 30 m
    antenna: () => runSuite(6, k => [k % 2 ? 'whiteN' : 'redTone', 0.7, 5, 0.7, 0, 2.5 + k * 5, 0]),
    // square's bandstand: approximated octagonal base, eight posts, railing; the roof (cone) is placed separately
    kioskPlage: () => [['slab', 8, 1.1, 8, 0, 0.55, 0, null, 1], ['slab', 9.6, 0.5, 2.4, 0, 0.25, -4.6], ...runSuite(8, k => { const a = (k + 0.5) / 8 * 6.2832; return ['iron', 0.2, 3.6, 0.2, Math.cos(a) * 3.7, 2.9, Math.sin(a) * 3.7]; }), ['iron', 7.8, 0.12, 7.8, 0, 4.7, 0]],
    // feria stage: platform, tube gantry, roof, two speaker walls, backdrop (text zone)
    scene: () => [['blackM', 14, 1.3, 8, 0, 0.65, 0, null, 1], ...pair(a => pair(b => ['iron', 0.3, 7, 0.3, a * 6.8, 4.8, b * 3.8])).flat(), ['iron', 14.4, 0.5, 8.4, 0, 8.4, 0, null, 1], ['plainText', 12.4, 4.4, 0.2, 0, 5, 3.6], ...pair(a => ['blackM', 1.8, 4.2, 1.6, a * 8.4, 2.1, -2.6, null, 1])],
    // carousel (merry-go-round) at rest: base, mast, upper platform; the striped roof (cone) is placed separately
    carousel: () => [['slab', 10, 0.6, 10, 0, 0.3, 0], ['iron', 0.8, 5, 0.8, 0, 2.8, 0], ['cabA', 10, 0.5, 10, 0, 5.2, 0, null, 1], ...runSuite(8, k => { const a = k / 8 * 6.2832; return [['cabA', 'cabB', 'cabC'][k % 3], 0.9, 1.3, 1.8, Math.cos(a) * 3.6, 1.6, Math.sin(a) * 3.6, [0, -a, 0]]; })],
    // ---------- life: everything faces +X ----------
    // bird in flight: slim body and two wings raised in a V, 2 m wingspan, a single tinted zone (gull, frigate, pelican, zopilote, swallow depending on tint and scale).
    // A negative Y scale folds the wings down under the body: that is the flap
    bird: () => [['plumage', 0.9, 0.16, 0.2, 0, 0, 0], ['plumage', 0.3, 0.1, 0.1, 0.55, 0.02, 0], ...pair(sd => ['plumage', 0.36, 0.05, 1.0, 0.05, 0.16, sd * 0.52, [sd * -0.32, 0, 0]])],
    // perched bird: body, head, beak, legs; origin at the feet
    birdPerched: () => [['plumage', 0.36, 0.18, 0.18, 0, 0.22, 0], ['plumage', 0.13, 0.13, 0.12, 0.2, 0.36, 0], ['beak', 0.12, 0.04, 0.04, 0.31, 0.35, 0], ['beak', 0.03, 0.14, 0.1, 0, 0.07, 0]],
    // parked pickup (cab toward +X); tinted body zone
    pickup: () => [['carBody', 5.2, 0.55, 1.9, 0, 0.78, 0, null, 1], ['carBody', 1.5, 0.32, 1.8, 1.8, 1.2, 0], ['carBody', 1.7, 0.72, 1.76, 0.3, 1.42, 0, null, 1], ['pane', 1.74, 0.42, 1.62, 0.3, 1.52, 0], ['pane', 0.1, 0.5, 1.56, 1.18, 1.5, 0, [0, 0, -0.4]], ...pair(a => ['carBody', 2.15, 0.42, 0.1, -1.5, 1.24, a * 0.9]), ['carBody', 0.1, 0.42, 1.9, -2.55, 1.24, 0], ['blackM', 2, 0.05, 1.7, -1.5, 1.07, 0],
      ...pair(a => ['pare', 0.16, 0.22, 1.94, a * 2.66, 0.62, 0]), ...pair(a => ['lampObj', 0.06, 0.18, 0.42, 2.62, 0.98, a * 0.62]), ...pair(a => ['redTone', 0.06, 0.22, 0.26, -2.62, 0.98, a * 0.76]), ...pair(a => pair(b => ['blackM', 0.74, 0.74, 0.3, a * 1.68, 0.37, b * 0.86])).flat()],
    // black lamppost of the Quinta and the muelle, 5 m, lantern
    lamppost: () => [['iron', 0.16, 5, 0.16, 0, 2.5, 0], ['iron', 0.5, 0.12, 0.5, 0, 5.05, 0], ['lampObj', 0.36, 0.5, 0.36, 0, 4.7, 0]],
    // concrete electric pole on the 307, 9 m, crossarm
    poleElec: () => [['concretePart', 0.3, 9, 0.3, 0, 4.5, 0], ['concretePart', 2.2, 0.14, 0.14, 0, 8.4, 0]],
    // banc de bois
    benchPlage: () => [['wood', 1.8, 0.1, 0.5, 0, 0.45, 0], ['wood', 1.8, 0.5, 0.08, 0, 0.75, 0.24], ...pair(a => ['iron', 0.08, 0.45, 0.5, a * 0.8, 0.22, 0])],
    // ceiba (REFS §5, Quintana Roo jungle): straight trunk with buttresses, horizontal branches, flat parasol crown made of stepped foliage plates; 14 m, to be scaled. Tinted leaf zone
    ceiba: () => [['trunk', 0.9, 9.4, 0.9, 0, 4.7, 0, null, 1], ['trunk', 1.7, 1.5, 1.7, 0, 0.75, 0], ...pair(a => ['trunk', 5.2, 0.34, 0.34, a * 2.3, 9.7, 0, [0, 0, a * 0.32]]), ...pair(a => ['trunk', 0.34, 0.34, 5.2, 0, 9.9, a * 2.3, [-a * 0.32, 0, 0]]),
      ['leafKey', 11, 1.3, 9, 0, 11.3, 0, [0, 0.3, 0], 1], ['leafKey', 8, 1.1, 10, 1, 12.3, -0.5, [0, 1.1, 0], 1], ['leafKey', 6, 1, 5, -1.5, 13.2, 1, [0, 0.6, 0]], ['leafKey', 4, 1.5, 4, 5, 10.5, 2, [0, 0.4, 0.1]], ['leafKey', 4, 1.4, 4.4, -5, 10.6, -2.5, [0, 0.9, -0.1]]],
    // four-faced cone of palm leaves (kiosk, bar, carousel roof): radius 1, height 1, base at y = 0
    roof4: () => { const g = new THREE.ConeGeometry(1, 1, 4, 1, true); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; },
  });
})();
