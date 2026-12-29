// Shapes of "steam" (Indian Steam): the Himalayan landmarks, as assemblies { zone: geometry }: models of shapes-steam-himal-blender.js (tools/blender/steam-himal.py). Zones: skin-steam.js.
// Metres, Y up, origin at the foot, the front towards +Z. Over the road: X across it, origin on its axis at road level. far = 1: about a quarter of the triangles.
(function () {
  const TILE = Object.fromEntries('stone stoneGrey rock brick brickDark cream ochre maroon tin slate hill earth grass'.split(' ').map(z => [z, 4]));
  // The contact shadow is halved: on walls this large it greys the whole face. up: the height the model was exported at, so that its foot was on the ground
  const model = (label, up = 0) => { const m = window.STEAM_HIMAL_MODELS[label], o = SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])) }); for (const g of Object.values(o)) { g.translate(0, -up, 0); const C = g.attributes.color.array; for (let i = 0; i < C.length; i++) if (C[i] < 1) C[i] = 1 - (1 - C[i]) * 0.55; } return o; };
  window.MOULINS_STEAM = [-2.25, -0.75, 0.75, 2.25].map(x => [x, 0.8, -0.05]); // where the wheels of one gallery bay stand
  Object.assign(SHAPES, {
    monastereSteam: (far = 0) => model(far ? 'monasteryFar' : 'monastery', 2), // hill monastery, 46 x 28 m, 26 m high
    stupaSteam: (far = 0) => model(far ? 'stupaFar' : 'stupa', 2), // great stupa, 24 x 24 m, 28 m high, eyes on its four sides
    porteTempleSteam: () => model('gate', 1), // gate over the road: clear 27.6 m wide, 9.7 m high under the garlands
    galerieMoulinsSteam: () => model('gallery', 1), // 6 m along X of the prayer-wheel gallery, without the wheels: MOULINS_STEAM; lengths join
    moulinSteam: (k = 0) => model('wheel' + k % 2), // one wheel, on its axis: k 0 red and gold, 1 green and gold
    banniereSteam: (k = 0) => model('darchor' + k % 5, 0.6), // prayer banner on an 11 m pole, the cloth towards +X; k = blue, white, red, green, yellow
    drapeauxRouteSteam: (k = 0) => model('roadFlags' + k % 2, 1), // ropes of flags over the road between two 13 m poles: k 0 three crossing ropes, 1 a fan of five
    villageSteam: (k = 0, far = 0) => model('village' + k % 3 + (far ? 'Far' : ''), 6), // 70 x 45 m of hill town climbing 26 m towards -Z, open at the back: k 0 church, 1 white mansion, 2 houses
    rocherManiSteam: (k = 0) => model('mani' + k % 2, 0.6) // boulder with five painted panels, 8 m; k 0-1
  });
})();
