// The city, the people and the things of "rome" sculpted in Blender, as assemblies { zone: geometry }: models of shapes-romecity-blender.js (tools/blender/romecity.py) and of shapes-rome-blender.js (rome.py). The quadriga is in shapes-rome-sculpt.js.
// Metres, origin at the foot, Y up. Buildings: x along the front, the front towards +Z; a bay repeats along X at its own width. People, statues, animals and street things: front towards +X. far = 1: few faces, away from the road.
(function () {
  const TILE = { trav: 8, marble: 8, frieze: 8, plaster: 4, plaster2: 4, dado: 4, brick: 4, dark: 4, water: 4 }; // metres per tile of textures-rome.js, 2 for the other zones
  // tiles run down the slope of their roof, whichever way it falls: u along the eaves, v down the slope
  const pans = g => { const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array; for (let i = 0; i < U.length / 2; i++) { const [x, y, z] = [0, 1, 2].map(k => N[i * 3 + k]), l = Math.hypot(x, z); if (l < 0.05 || l > 0.98) continue; const [px, py, pz] = [0, 1, 2].map(k => P[i * 3 + k]); U[i * 2] = (pz * x - px * z) / l / 2; U[i * 2 + 1] = (py * l - (px * x + pz * z) / l * Math.abs(y)) / 2; } return g; };
  // the row of figures of a frieze fills the height of each panel (a box, 36 vertices, or the whole ring), in one row per 1.5 m
  const rows = g => { const P = g.attributes.position.array, U = g.attributes.uv.array, n = U.length / 2, step = n % 36 ? n : 36; for (let a = 0; a < n; a += step) { let lo = 1e9, hi = -1e9; for (let i = a; i < a + step; i++) { lo = Math.min(lo, P[i * 3 + 1]); hi = Math.max(hi, P[i * 3 + 1]); } const k = Math.max(1, Math.round((hi - lo) / 1.5)) / (hi - lo); for (let i = a; i < a + step; i++) U[i * 2 + 1] = (P[i * 3 + 1] - lo) * k; } return g; };
  // an unindexed geometry from its corners and their texture coordinates, white in the vertex colours but for a darker foot, `foot` m high
  const made = (P, U, foot = 0) => { const g = new THREE.BufferGeometry(), C = []; for (let i = 1; i < P.length; i += 3) { const c = P[i] < foot ? 0.72 : 1; C.push(c, c, c); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  // a bay of the circus bent round a centre R metres ahead of its front (z = 17): its width is kept at the front, and grows towards the back
  const bent = (o, R) => { if (R) for (const g of Object.values(o)) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const r = R + 17 - P.getZ(i), a = P.getX(i) / R; P.setXYZ(i, r * Math.sin(a), P.getY(i), 17 + R - r * Math.cos(a)); } g.computeVertexNormals(); } return o; };
  const model = SET => (label, o) => { const m = SET[label], g = SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])), ...o }); if (g.tile) pans(g.tile); if (g.frieze) rows(g.frieze); return g; }, city = model(window.ROMECITY_MODELS), life = model(window.ROME_MODELS);
  Object.assign(SHAPES, {
    coliseeRome: (far = 0) => city(far ? 'coliseumFar' : 'coliseum'), // one bay of the amphitheatre, 10.5 m along its curve, 50 m high
    arcadeRome: (far = 0) => city(far ? 'arcadeFar' : 'arcade'), // one bay of a theatre or a stadium, 8 m
    marcheRome: () => city('market'), // the same in brick, for the market halls
    gradinsRome: (R = 0) => bent(city('stand'), R), // one bay of the stands of the circus, 10 m wide, 34 m deep, the sand in front; R: bent round a centre R metres ahead of its front (the turn)
    publicRome: (R = 0) => { const P = [], U = []; let z = -15.6, y = 3.2, r = 0; // its spectators: one card standing on each tier, one part on each side of the stairs (zone public: texture publicRome)
      for (const [n, dy] of [[7, 0.62], [8, 0.68], [5, 0.74]]) { for (let k = 0; k < n; k++, r++) { y += dy; for (const [a, b] of [[-5, -4.25], [-3, 5]]) { const u = x => (x + 5 + r * 4.7) / 12.8, v = (r % 4) / 8 + 0.002, w = v + 0.121; for (const [x, h, q] of [[a, 0, v], [b, 0, v], [b, 1.55, w], [a, 0, v], [b, 1.55, w], [a, 1.55, w]]) { P.push(x, y + h, -z - 0.7); U.push(u(x), q); } } z += 1.05; } z += 1.3; }
      return bent({ public: made(P, U) }, R); },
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
    // what breaks the rows of flats
    galeriesRome: () => city('tenement'), // three storeys of wooden galleries, 20 x 11 m
    colombageRome: () => city('timbered'), // timber frame over a pillared passage, a vine on the roof, 13 x 12 m
    taverneRome: () => city('tavern'), // 14 x 13 m, its tables in front
    bainsRome: () => city('balnea'), // baths of the quarter, 20 x 17 m, domes
    teinturiersRome: () => city('dyers'), // dyers' yard, 18 x 14 m, cloths drying
    macellumRome: () => city('macellum'), // round market hall, 24 m
    laraireRome: () => city('shrine'), // crossroads shrine, 4 m
    chantierRome: () => city('scaffold'), // house being built, 20 x 17 m
    aqueducRueRome: () => city('aqueductStreet'), // over the road: opening 30 m wide, 17 m clear, 42 m along X; the spans of aqueducRome carry on beside it
    terrasseRome: () => city('terrace'), // one bay of a garden terrace, 12 m
    parterreRome: () => city('parterre'), // square of formal garden, 14 m
    // the far bank
    pyramideRome: () => city('pyramid'),
    tombeauRome: (v = 0) => city('tomb' + v), // 0: round tower, 11 m; 1: small temple, 7 x 9 m; 2: stele, 4 m
    fermeRome: () => city('farm'),
    vigneRome: () => city('vines'), // 12 x 9 m of vineyard
    bleRome: () => city('wheat'), // 12 x 10 m of wheat
    chantierNavalRome: () => city('shipshed'), // 26 x 30 m, open towards the water
    tenteRome: (v = 0) => city(v ? 'tentGeneral' : 'tent'),
    murailleRome: (v = 0) => city(v ? 'cityTower' : 'cityWall'), // 20 m of the city wall; 1: with a tower
    pecheurRome: () => city('fisher'),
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
    // ---------- what stands far or in number, in few faces ----------
    // house of the background, w x d m, n storeys of 4 m, its foot 3 m under the ground: painted walls (zone front: texture facadeRome) under a hipped roof
    fondRome: (w = 14, d = 12, n = 4) => { const H = n * 4, X = w / 2, Z = d / 2, P = [], U = [], Q = [], V = [], c = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], e = 0.7, top = H + Math.min(w, d) * 0.24, k = Math.max(0, w - d) / 2;
      c.forEach(([x, z], i) => { const [a, b] = c[(i + 1) % 4], l = Math.round((i % 2 ? d : w) / 8) || 1; for (const [p, q, y, u] of [[x, z, -3, 0], [a, b, -3, l], [a, b, H, l], [x, z, -3, 0], [a, b, H, l], [x, z, H, 0]]) { P.push(p, y, q); U.push(u, y / 4); } });
      const E = [[-X - e, Z + e], [X + e, Z + e], [X + e, -Z - e], [-X - e, -Z - e]], A = [-k, 0], B = [k, 0], roof = (...l) => l.forEach(([x, z, y], i) => { Q.push(x, y, z); V.push((l.length > 3 || Math.abs(l[0][0] - l[1][0]) > 0.1 ? x : z) / 2, (y === top) * Math.hypot(Z, top - H) / 2); }), lo = q => [...q, H - 0.1], hi = q => [...q, top];
      roof(lo(E[0]), lo(E[1]), hi(B)); roof(lo(E[0]), hi(B), hi(A)); roof(lo(E[1]), lo(E[2]), hi(B)); roof(lo(E[2]), lo(E[3]), hi(A)); roof(lo(E[2]), hi(A), hi(B)); roof(lo(E[3]), lo(E[0]), hi(A)); return { front: made(P, U, 0.1), tile: made(Q, V) }; },
    // a hill of the horizon, w x d m at its foot, ht m high (zone hill); .at gives its height over its foot at (x, z)
    collineRome: Object.assign((w = 300, ht = 50, d = 160) => { const P = [], U = [], n = 22, R = [0, 0.25, 0.45, 0.65, 0.82, 0.94, 1.04], at = SHAPES.collineRome.at, q = (r, a) => { const x = Math.cos(a) * r * w / 2, z = Math.sin(a) * r * d / 2; P.push(x, at(w, ht, d, x, z), z); U.push(x / 32, z / 32); };
      for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; R.slice(1).forEach((r, k) => { const s = R[k]; q(r, a); q(s, a); q(s, b); q(r, a); q(s, b); q(r, b); }); } return { hill: made(P, U) }; }, { at: (w, ht, d, x, z) => { const r = Math.hypot(x / w, z / d) * 2, a = Math.atan2(z, x); return ht * Math.max(0, 1 - r * r) ** 0.75 * (0.86 + 0.14 * Math.sin(a * 5 + r * 4 + w)) - 3 * Math.max(0, r - 0.9) * 10; } }),
    // a gull: two bent wings, 1.2 m across, flying to +X
    mouetteRome: () => ({ bird: made([0.3, 0, 0, -0.25, 0, 0, 0, 0.14, 0.34, 0, 0.14, 0.34, -0.25, 0, 0, -0.22, 0.02, 0.66, 0.3, 0, 0, 0, 0.14, -0.34, -0.25, 0, 0, 0, 0.14, -0.34, -0.22, 0.02, -0.66, -0.25, 0, 0], Array(24).fill(0)) }),
    // start gantry (th.startLine[3], the zones of "startLine" in shapes.js): two timber masts with their struts, a beam, the painted board with the name, the three signal lights
    departRome: (W = 12) => { const x = W + 2.4, both = f => [-1, 1].map(f).flat(), L = 2 * x + 2; return [['ground', 2 * W, 0.06, 4, 0, 0, 0], ...both(s => [['concretePart', 2.6, 1.6, 2.6, s * x, 0.8, 0], ['steelMat', 0.7, 11.4, 0.7, s * x, 6.4, 0], ['steelMat', 0.4, 4.4, 0.4, s * (x - 1.5), 6.6, 0, [0, 0, s * 0.8]], ['steelMat', 1, 0.4, 1, s * x, 12.2, 0], ['steelMat', 0.45, 0.9, 0.45, s * x, 12.8, 0]]),
      ['steelMat', L, 0.55, 0.55, 0, 8.2, 0, null, 1], ['steelMat', L, 0.45, 0.45, 0, 10.9, 0], ['label', 2 * W + 1, 1.9, 0.3, 0, 9.55, 0], ...both(z => [['casing', 5.6, 1.2, 0.25, 0, 7.4, z * 0.5], ...[-1, 0, 1].map(i => ['light' + (i + 1), 0.9, 0.9, 0.1, i * 1.7, 7.4, z * 0.66])])]; },
  });
})();
