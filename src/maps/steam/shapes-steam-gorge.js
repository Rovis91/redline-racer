// The jungle gorge and the fires of the works of "steam" (Indian Steam): models of shapes-steam-gorge-blender.js (tools/blender/steam-gorge.py) as assemblies { zone: geometry }.
// Metres, origin at the foot, Y up. What spans the road: X across it, Z along it, clear under 9.5 m for |X| < 13.6. The cliff bays: Z along the road, the face at X = 0, the body towards +X. Buildings: front towards +Z. far = 1: few faces.
(function () {
  const TILE = Object.fromEntries('stone stoneGrey rock brick brickDark cream ochre tin slate hill earth grass'.split(' ').map(z => [z, 4])); // metres per tile, 2 for the other zones
  const model = label => { const m = window.STEAM_GORGE_MODELS[label]; return SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])) }); };
  const at = (name, k, far) => model(name + Math.abs(Math.floor(k)) % 3 + (far ? 'Far' : ''));
  window.CHEMINEES_STEAM = [[-6.4, 30, -0.8], [0.2, 36, -0.8], [6.6, 26, -0.8]]; // the mouths of the three stacks: the smoke leaves there
  Object.assign(SHAPES, {
    banianSteam: (far = 0) => model(far ? 'banyanFar' : 'banyan'), // over the road, 56 x 26 x 24 m: the race drives through the tree
    arbreGeantSteam: (k = 0, far = 0) => at('giant', k, far), // rainforest tree, 26 to 32 m
    porteRuineSteam: () => model('gate'), // over the road: ruined gateway held by roots
    paroiSteam: (k = 0, far = 0) => at('bay', k, far), // 16 m of cliff along Z; all the ends have the same section
    paroiCascadeSteam: () => model('falls'), // 32 m of the same cliff, with a waterfall in two leaps; pool at y = 0.55
    pontCordesSteam: () => model('ropes'), // over the road: rope bridge, 60 m, its rocks go down to y = -6
    chemineesSteam: () => model('stacks'), // boiler house 20 x 10 m under three stacks, see CHEMINEES_STEAM
    hautFourneauSteam: () => model('furnace'),
    portiqueCharbonSteam: () => model('tipple'), // over the road: wagons of coal on a riveted bridge
    grueLevageSteam: () => model('gantry'), // over the road: slings at 10 m, for a coach
    couleeSteam: () => model('casting'), // 12 m along X, the moulds towards +Z
  });
})();
