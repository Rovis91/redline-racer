// The trains and ships of "london" (Black Smoke): the parts of tools/blender/london-fleet.py on their wheels, with their crews and passengers.
// Metres, front towards +X; origin on the rail, or at the waterline.
(function () {
  const { shape } = LONDON_KIT, { PI } = Math, SIDES = [-1, 1], part = (K, n, x = 0, y = 0, z = 0, to, s) => K.part(LONDON_FLEET_MODELS, n, { x, y, z, to, s });
  const wheels = (K, list, spoke = 'ironDark') => { for (const [x, r] of list) for (const s of SIDES) part(K, 'tyre', x, r, s * 0.95, { spoke }, [r, r, 1]); };
  Object.assign(window.SHAPES, {
    locomotiveLondon: () => shape(4.4, K => { part(K, 'loco'); wheels(K, [[-3.4, 0.52], [-1.5, 0.8], [0.4, 0.8], [3.1, 0.5]], 'maroon'); }),
    wagonLondon: (k = 0) => shape(3.6, K => { part(K, 'truck' + k % 3); wheels(K, [[-2.2, 0.48], [2.2, 0.48]]); }), // coal, coke, covered van
    voitureLondon: () => shape(4, K => { part(K, 'coach'); wheels(K, [[-2.4, 0.48], [2.4, 0.48]]); }),
    vapeurLondon: (L = 80) => shape(28, K => part(K, 'steamer', 0, 0, 0, {}, [L / 84, 1, 1])), // L m long
    bargeLondon: (sail = 1) => shape(16, K => part(K, 'barge' + sail)), // under her tan sails, or a lighter loaded with coal
    voilierLondon: (k = 0) => shape(38, K => part(K, 'clipper', 0, 0, 0, { paint: ['hull', 'bottle', 'hullRed'][k % 3] })),
    aubesLondon: () => shape(17, K => { const { person } = LONDON_KIT; part(K, 'paddler'); for (let i = 0; i < 12; i++) K.at(-15 + i % 6 * 1.7, 4.58, i < 6 ? 1.9 : -1.9, i < 6 ? -PI / 2 : PI / 2, () => person(K, i % 6, 'walk', 'Far')); for (let i = 0; i < 4; i++) K.at(8.6 + i, 4.58, 1.6 - i, -1, () => person(K, (i + 2) % 6, 'walk', 'Far')); }),
    // a racing eight: crew and cox, k = colour of the club; its oars are separate
    huitLondon: (k = 0) => shape(2, K => { part(K, 'eight'); for (let i = 0; i < 9; i++) K.at(-5.6 + i * 1.3, 0, 0, i ? 0 : PI, () => part(K, 'rower', 0, 0, 0, { skin: 'skinTone', club: k ? 'maroon' : 'blue' })); }),
    rameLondon: () => shape(1, K => part(K, 'oar', 0, 0, 0, { club: 'maroon' }))
  });
})();
