// The city, the people and the things of "rome" sculpted in Blender, as assemblies { zone: geometry }: models of shapes-romecity-blender.js (tools/blender/romecity.py) and of shapes-rome-blender.js (rome.py). The quadriga is in shapes-rome-sculpt.js.
// Metres, origin at the foot, Y up. Buildings: x along the front, the front towards +Z; a bay repeats along X at its own width. People, statues, animals and street things: front towards +X. far = 1: few faces, away from the road.
(function () {
  const TILE = { trav: 8, marble: 8, frieze: 8, plaster: 4, plaster2: 4, dado: 4, brick: 4, dark: 4, water: 4 }; // metres per tile of textures-rome.js, 2 for the other zones
  // tiles run down the slope of their roof, whichever way it falls: u along the eaves, v down the slope
  const pans = g => { const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array; for (let i = 0; i < U.length / 2; i++) { const [x, y, z] = [0, 1, 2].map(k => N[i * 3 + k]), l = Math.hypot(x, z); if (l < 0.05 || l > 0.98) continue; const [px, py, pz] = [0, 1, 2].map(k => P[i * 3 + k]); U[i * 2] = (pz * x - px * z) / l / 2; U[i * 2 + 1] = (py * l - (px * x + pz * z) / l * Math.abs(y)) / 2; } return g; };
  // the row of figures of a frieze fills the height of each panel (a box, 36 vertices, or the whole ring), in one row per 1.5 m
  const rows = g => { const P = g.attributes.position.array, U = g.attributes.uv.array, n = U.length / 2, step = n % 36 ? n : 36; for (let a = 0; a < n; a += step) { let lo = 1e9, hi = -1e9; for (let i = a; i < a + step; i++) { lo = Math.min(lo, P[i * 3 + 1]); hi = Math.max(hi, P[i * 3 + 1]); } const k = Math.max(1, Math.round((hi - lo) / 1.5)) / (hi - lo); for (let i = a; i < a + step; i++) U[i * 2 + 1] = (P[i * 3 + 1] - lo) * k; } return g; };
  const model = SET => (label, o) => { const m = SET[label], g = SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])), ...o }); if (g.tile) pans(g.tile); if (g.frieze) rows(g.frieze); return g; }, city = model(window.ROMECITY_MODELS), life = model(window.ROME_MODELS);
  Object.assign(SHAPES, {
    coliseeRome: (far = 0) => city(far ? 'coliseumFar' : 'coliseum'), // one bay of the amphitheatre, 10.5 m along its curve, 50 m high
    arcadeRome: (far = 0) => city(far ? 'arcadeFar' : 'arcade'), // one bay of a theatre or a stadium, 8 m
    marcheRome: () => city('market'), // the same in brick, for the market halls
    gradinsRome: () => city('stand'), // one bay of the stands of the circus, 10 m wide, 34 m deep, the sand in front
    logeRome: () => city('pulvinar'), // the imperial box over the circus
    stalleRome: () => city('carcer'), // one starting stall, 7 m
    carceresRome: () => city('carceresGate'), // the arch of the starting gates, over the road: opening 25 m wide
    spinaRome: () => city('spina'), // one length of the low wall in the middle of the circus, 10 m
    dauphinsRome: () => city('dolphins'), // lap counter with seven dolphins
    oeufsRome: () => city('eggs'), // lap counter with seven eggs
    metaRome: () => city('meta'), // turning post
    obelisqueRome: () => city('obelisk'),
    templeCastorRome: () => city('templeCastor'), // eight columns, marble
    templeSaturneRome: () => city('templeSaturn'), // six columns, granite
    templePortunusRome: () => city('templePortunus'), // four columns, plastered
    templeRondRome: () => city('roundTemple'),
    pantheonRome: () => city('pantheon'), // its porch 24 m ahead of the drum
    arcTitusRome: () => city('archTitus'), // over the road: opening 22 m wide, 13 m clear
    arcTripleRome: () => city('archTriple'), // three openings, beside the road
    arcJanusRome: () => city('archJanus'), // four faces
    colonneRome: () => city('trajan'), // carved column, 38 m
    basiliqueRome: (far = 0) => city(far ? 'basilicaFar' : 'basilica'), // one bay of 10 m, front half: two back to back make the hall
    pignonBasiliqueRome: () => city('basilicaEnd'), // the gable that closes it
    vouteRome: () => city('vault'), // one of the three great vaults of the brick basilica, 24.6 m
    palaisRome: () => city('palace'), // one bay of the imperial palace, 15 m
    belvedereRome: () => city('belvedere'),
    nympheeRome: () => city('nymphaeum'),
    curieRome: () => city('curia'),
    rostresRome: () => city('rostra'),
    mausoleeRome: () => city('mausoleum'),
    thermesRome: () => city('thermae'), // one bay of the baths, 20 m, front half
    insulaRome: () => city('insula0'), // block of flats, 14 x 13 m, ochre plaster
    insulaBriqueRome: () => city('insula1'), // in brick, one storey more
    insulaTourRome: () => city('insula2'), // pink plaster, a turret on the roof
    domusRome: () => city('domus'),
    entrepotRome: () => city('horrea'), // warehouse of the port, 30 m
    portiqueRome: () => city('stoa'), // one bay of a portico, 6 m
    villaRome: () => city('villa'),
    moulinRome: () => city('mill'), // without its wheel
    roueMoulinRome: () => city('millWheel'), // turns about Z, origin at its hub
    aqueducRome: (far = 0) => city(far ? 'aqueductFar' : 'aqueduct'), // one span of 21 m
    pontRome: () => city('bridge'), // one arch of 18 m along X, its deck at y = 0
    proueRome: () => city('prow'), // the island cut like a ship, bow to +X
    quaiRome: () => city('quay'), // one length of 10 m, its top at y = 0
    grueRome: () => city('crane'),
    bargeRome: () => city('barge'), // bow to +X, origin at the waterline
    galereRome: () => city('galley'), // same, with oars and sail
    colosseRome: () => city('colossus'),
    fontaineConeRome: () => city('fountainCone'),
    // people (1.75 m), statues on their pedestals, animals, plants, street and port things
    senateurRome: () => life('senator'), // zones tunic and cloak of the people: their clothes, picked by the placement
    orateurRome: () => life('orator'),
    matroneRome: () => life('matron'),
    citoyenRome: () => life('citizen'),
    supporterRome: () => life('cheer'),
    vendeurRome: () => life('seller'),
    porteurRome: () => life('porter'),
    legionnaireRome: () => life('legionary'),
    fouleRome: () => life('crowd0'), // six spectators on 5 m of a tier (along Z), few faces
    fouleDeboutRome: () => life('crowd1'), // the same, other places
    empereurRome: () => life('emperor'),
    cavalierRome: () => life('rider'),
    victoireRome: () => life('victory'), // also the statues of the bridge
    lionRome: () => life('lion'),
    louveRome: () => life('wolf'),
    hermeRome: () => life('herm'),
    boeufRome: () => life('ox'),
    chienRome: () => life('dog'),
    pinRome: (far = 0) => life(far ? 'pineFar' : 'pine0'), // umbrella pine, 14 m
    pinJeuneRome: () => life('pine1'),
    cypresRome: (far = 0) => life(far ? 'cypressFar' : 'cypress'),
    haieRome: () => life('laurel'), // 4 m along X
    buissonRome: () => life('bush'),
    laurierRoseRome: () => life('oleander'),
    pergolaRome: () => life('pergola'),
    roseauxRome: () => life('reeds'),
    amphoresRome: () => life('amphoras'),
    doliumRome: () => life('dolium'),
    charretteRome: () => life('cart'), // pole towards +X
    etalRome: () => life('stall0'), // fruit and vegetables
    etalPotsRome: () => life('stall1'), // cloth and pots
    braseroRome: () => life('brazier'),
    torcheRome: () => life('torch'),
    etendardRome: () => life('vexillum'),
    aigleRome: () => life('eagle'),
    autelRome: () => life('altar'),
    bancRome: () => life('bench'),
    fontaineRome: () => life('lacus'),
    borneRome: () => life('milestone'),
    lingeRome: () => life('laundry'), // 9 m along Z, hung at y = 0 of the shape
    litiereRome: () => life('litter'),
    sacsRome: () => life('sacks'),
    caissesRome: () => life('crates'),
    epaveRome: () => life('wreck'), // a chariot broken in the sand
    rocherRome: (w = 3, ht = 2, d = 3) => life('rock0', { s: [w, ht, d], foot: Math.max(w, d) * 0.6 }),
    rocherDroitRome: (w = 3, ht = 2, d = 3) => life('rock1', { s: [w, ht, d], foot: Math.max(w, d) * 0.6 }),
  });
})();
