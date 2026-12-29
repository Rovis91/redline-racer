// The grand station of "steam" (Indian Steam), sculpted in Blender: models of shapes-steam-station-blender.js (tools/blender/steam-station.py) as assemblies { zone: geometry }, zones of skin-steam.js.
// Metres, origin at the foot, Y up. Buildings: x along the front, the front towards +Z. Hall: x across the road, z along it, origin on the axis of the road. Things and people: front towards +X. far = 1: few faces, away from the road.
(function () {
  const TILE = Object.fromEntries(['stone', 'stoneGrey', 'brick', 'brickDark', 'cream', 'ochre', 'tin'].map(z => [z, 4])); // metres per tile, 2 for the other zones
  // the sheets of a roof run down its slope, whichever way it falls: u along the eaves, v up the slope
  const pans = g => { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), l = Math.hypot(x, z); if (l > 0.05 && l < 0.98) U.setXY(i, (P.getZ(i) * x - P.getX(i) * z) / l / TILE.tin, (P.getY(i) * l - (P.getX(i) * x + P.getZ(i) * z) / l * y) / TILE.tin); } };
  // a name board takes its picture once per face, read from left to right on both
  const board = g => { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; g.computeBoundingBox(); const { min, max } = g.boundingBox; for (let i = 0; i < P.count; i++) { const u = (P.getZ(i) - min.z) / (max.z - min.z); U.setXY(i, N.getX(i) > 0 ? 1 - u : u, (P.getY(i) - min.y) / (max.y - min.y)); } };
  const st = label => { const m = window.STEAM_STATION_MODELS[label], o = SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])) }); if (o.tin) pans(o.tin); if (o.sign) board(o.sign); return o; };
  Object.assign(SHAPES, {
    gareSteam: (far = 0) => st(far ? 'gareFar' : 'gare'), // passenger building, 72 x 17 m, its clock turret 14 m high
    colisSteam: (far = 0) => st(far ? 'colisFar' : 'colis'), // parcels office, 42 x 18 m, its loading dock in front
    chateauEauSteam: () => st('tower'), // water tower, 16 m, its water crane in front
    halleBaySteam: (far = 0) => st(far ? 'hallFar' : 'hall'), // one bay of the hall over the road, 12 m along Z: 28.4 m between the columns, 9 m clear
    halleGableSteam: () => st('hallEnd'), // the glazed screen of both its ends
    quaiSteam: () => st('quai'), // one length of platform, 10 m
    lampadaireSteam: () => st('lamp'), // gas lamp
    bancSteam: () => st('bench'),
    bagagesSteam: () => st('luggage'), // porter's trolley, trunks and tea chests
    semaphoreSteam: (up = 0) => st(up ? 'semaphore1' : 'semaphore0'), // its arm to +Z; up = 1: raised, the way is clear
    horlogeSteam: () => st('clock'), // platform clock, a dial on +X and on -X
    poteauTelegrapheSteam: () => st('pole'), // its crossarms along Z, the wires along X
    panneauGareSteam: () => st('nameboard'), // zone sign: one whole picture per face, 4.3 x 0.95 m
    cloisonSteam: () => st('fence'), // 6 m along X
    voyageurSteam: (k = 0) => st('traveller' + k), // 0 sari and shawl, 1 porter with a trunk, 2 tea merchant with an umbrella, 3 station master
  });
})();
