// The Iron Works of "steam" (Indian Steam): models of shapes-steam-works-blender.js (tools/blender/steam-works.py) as assemblies { zone: geometry }.
// Metres, origin at the foot, Y up. Hall: X across the road, Z along it. Buildings: front towards +Z. Vehicles, people, tools: front towards +X. far = 1: few faces, away from the road.
(function () {
  const TILE = Object.fromEntries('stone stoneGrey rock brick brickDark cream ochre tin slate hill earth grass'.split(' ').map(z => [z, 4])); // metres per tile, 2 for the other zones
  const works = label => { const m = window.STEAM_WORKS_MODELS[label]; return SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])) }); };
  Object.assign(SHAPES, {
    atelierBaySteam: (far = 0) => works(far ? 'bayFar' : 'bay'), // one bay of the hall, 12 m along Z, over the road: 30.4 m clear, 10.5 m high
    atelierPignonSteam: () => works('gable'), // its end wall: arch 28.4 m wide, 11.9 m high
    pontRoulantSteam: () => works('crane'), // travelling crane, at z = 0 of a bay (between two trusses)
    depotCharbonSteam: (far = 0) => works(far ? 'coalStageFar' : 'coalStage'),
    grueSteam: () => works('coalCrane'), // jib to +X
    remiseSteam: (far = 0) => works(far ? 'shedFar' : 'shed'), // great doors at +X, windows on +Z
    tourEauSteam: (far = 0) => works(far ? 'towerFar' : 'tower'),
    hangarMaterielSteam: (far = 0) => works(far ? 'storeFar' : 'store'), // open towards +Z
    chemineeSteam: () => works('chimney'), // its mouth at 26 m
    locoStatiqueSteam: (k = 0, far = 0) => works((far ? 'engineFar' : 'engine') + k), // k: 0 black, 1 dark red
    wagonTheSteam: () => works('van'),
    wagonCharbonSteam: () => works('coalWagon'),
    voitureSteam: (far = 0) => works(far ? 'coachFar' : 'coach'),
    rouesSteam: () => works('wheelsets'),
    chaudiereSteam: () => works('boiler'),
    forgeSteam: () => works('forge'),
    tourMecaSteam: () => works('lathe'),
    etabliSteam: () => works('bench'),
    caisseOutilsSteam: () => works('crates'),
    tasCharbonSteam: () => works('coalHeap'),
    butoirSteam: () => works('bufferStop'), // stops what comes from +X
    aiguillageSteam: () => works('pointLever'),
    reservoirSteam: () => works('tank'),
    lampeAtelierSteam: () => { const g = works('lamp'); for (const z in g) g[z].translate(0, -5, 0); return g; }, // hangs from y = 0 down to -2
    gardeCorpsSteam: () => works('railing'), // 6 m along X
    ouvrierSteam: (k = 0) => works('worker' + k), // 0 smith, 1 fireman, 2 fitter
  });
})();
