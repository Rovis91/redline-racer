// The engineering works of "steam" (Indian Steam) as assemblies { zone: geometry }: models of shapes-steam-structures-blender.js (tools/blender/steam-structures.py). Zones: skin-steam.js.
// Metres, Y up. What carries or spans the road: X across it, Z along it (+Z against the race once turned by h.across), origin on its axis at road level. The rest: origin at the foot, the front towards +Z.
// R and p lay a bay on the road: R = its radius there, 1 / s.k (0 = straight), p = its climb towards +Z, in metres per metre; the piers stay upright.
(function () {
  const TILE = Object.fromEntries('stone stoneGrey rock brick brickDark cream ochre tin slate hill earth grass'.split(' ').map(z => [z, 4]));
  const each = (o, f) => { for (const g of Object.values(o)) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) f(P, i, g); g.computeVertexNormals(); } return o; };
  // `up`: the height the model was exported at, so that its foot was on the ground
  const model = (label, up = 0) => { const m = window.STEAM_STRUCTURES_MODELS[label], o = SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, TILE[z] || 2])) }); return up ? each(o, (P, i) => P.setY(i, P.getY(i) - up)) : o; };
  const lay = (o, R, p) => R || p ? each(o, (P, i) => { const x = P.getX(i), z = P.getZ(i), a = R ? z / R : 0; P.setXYZ(i, R ? R - (R - x) * Math.cos(a) : x, P.getY(i) + p * z, R ? (R - x) * Math.sin(a) : z); }) : o;
  // a pier H m high: only the shaft stretches, between the impost and the plinth; the stones keep their size
  const TOP = -11.3, FOOT = -32, tall = (o, H) => each(o, (P, i, g) => { const y = P.getY(i), h = Math.max(H, 15), v = y > TOP - 0.01 ? y : y < FOOT + 0.01 ? y + 34 - h : TOP + (y - TOP) * (h - 2 + TOP) / (TOP - FOOT); P.setY(i, v); if (v !== y && Math.abs(g.attributes.normal.getY(i)) < 0.7) g.attributes.uv.setY(i, v / 4); });
  Object.assign(SHAPES, {
    viaducBaySteam: (H = 34, far = 0, R = 0, p = 0) => lay(tall(model(far ? 'bayFar' : 'bay', 34), H), R, p), // one bay of the viaduct, 22 m: a pier in the middle, half an arch on each side; H = depth of its foot under the road, 15 at least
    viaducCuleeSteam: (H = 34, R = 0, p = 0) => lay(tall(model('abutment', 34), H), R, p), // its abutment, 12 m: the last half arch at +Z, towards the gorge, wing walls at -Z
    pontSpiraleSteam: (far = 0, R = 0, p = 0) => lay(model(far ? 'bridgeFar' : 'bridge', 28.5), R, p), // the bridge over the lower road, 40 m: one arch, 31 m wide
    pontCuleeSteam: (R = 0, p = 0) => lay(model('approach', 26), R, p), // solid block before and after it, 10 m, 26 m high
    trancheeSteam: (k = 0) => model('cutting' + k, 2), // 9 m of rock cutting, the face at X = 0, the body towards +X; k = 0..2
    trancheeMurSteam: () => model('cuttingWall', 2), // the same behind a masonry wall 5 m high
    portailSteam: () => model('portal', 2), // the mouth of the cutting: opening 26 m wide, 10 m clear at the sides, 12.8 m in the middle
    passerelleSteam: () => model('footbridge'), // footbridge: clear 27 m wide, 9 m high; roofed towers, stairs outside
    murSoutenementSteam: () => model('retaining', 2), // 12 m along X, 8 m high; lengths join
    murBasSteam: () => model('drystone'), // 6 m along X, 1.1 m high
    teteViaducSteam: () => model('lodge'), // the engineers' lodge at the head of the viaduct
    ponceauSteam: () => model('culvert', 1.5), // small arch, 6 m along X, the stream along Z
    bouteRoueSteam: () => model('bollard', 0.4), // whitewashed stone
    borneKmSteam: () => model('milestone', 0.4) // milestone, its figure towards +X
  });
})();
