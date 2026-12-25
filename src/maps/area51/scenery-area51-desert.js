// "area51", the high desert between the installations, and the visitors hidden in it. Runs last: it plants only where nothing else stands.
// The placers are described in scenery-area51.js; the shapes are in shapes-area51-desert.js.
// A Nevada basin, not a sand sea: sagebrush everywhere on the fan in loose patches, creosote on the lower ground and along the washes, Joshua trees in groves on the middle slopes, broken rock where it is steep,
// washed pebbles in the wash beds. Nothing on the graded airfield (strips are kept clear), on the dry lake (bare clay), inside the built-up row or where the underground rooms cut the mesa.
// Density follows the race camera: small and dense within 45 m of the road, larger and sparser to 160 m, only big rocks and trees beyond (a 1 m bush 200 m away is less than a pixel).
(window.AREA51 = window.AREA51 || {}).desert = ({ h, g, S, MAT, kit, set, side, seg, near, wash, FLATS, pk, idx, t0, t1, THREE, k, patch, hash, CRATER }) => {
  // what already stands: the footprint of every piece placed by the other zones, 3 m wider (the huge slabs and the far ranges are not obstacles)
  const taken = [], bx = new THREE.Box3(); kit.updateMatrixWorld(true);
  for (const o of kit.children) { bx.setFromObject(o); if (bx.max.x - bx.min.x < 500 && bx.max.z - bx.min.z < 500) taken.push([bx.min.x - 3, bx.max.x + 3, bx.min.z - 3, bx.max.z + 3]); }
  const BUILT = [[1380, 2620, 690, 1050]], inBox = (x, z, L) => L.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1); // the hangar row and its yards
  const occupied = PLACERS.boxMask(taken);
  // the plants, each in a few sizes and tints; far ones have few faces
  const SAGE = [0x8fa470, 0x7f9672, 0xa8a870], CREO = [0x7a8a48, 0x8a8a44, 0x6a7c4a], put = (shape, x, z, s, a = [], o = {}) => set(shape, x, z, { a, s: Math.round(s * 20) / 20, ry: hash(x, z, 6) * 6.28, ...o }), any = (L, x, z) => L[hash(x, z, 5) * L.length | 0];
  const sage = (x, z, s, far) => put('armoiseArea51', x, z, s, [any(SAGE, x, z), far ? 1 : 0]), creo = (x, z, s) => put('creosoteArea51', x, z, s, [any(CREO, x, z)]), stone = (x, z, s) => put('caillouArea51', x, z, s, [], { dy: -0.15 * s }), block = (x, z, w) => put('rocherArea51', x, z, w / 6, [6, 4.2, 5.4, hash(x, z, 9) * 4 | 0], { dy: -0.1 * w });
  const [X0, Z0, X1, Z1] = g.box, C = 8;
  for (let cz = Z0; cz < Z1; cz += C) for (let cx = X0; cx < X1; cx += C) { const x = (cx + hash(cx, cz, 1) * C) / k, z = (cz + hash(cx, cz, 2) * C) / k, i = near(h, x * k, z * k), s = S[i], d = Math.hypot(s.x - x * k, s.z - z * k) - s.w, u = hash(cx, cz, 3), v = hash(cx, cz, 4), q = hash(cx, cz, 7), n = hash(cx, cz, 8);
    if (d < 3.5 || d > 330 || (i > t0 - 25 && i < t1 + 25 && d < 150) || inBox(x, z, BUILT) || occupied(x * k, z * k) || Math.hypot(x - CRATER[0], z - CRATER[1]) < 48) continue;
    if (inBox(x, z, FLATS)) { if (z > 440 && z < 660 && x > 1150 && d > 14 && u < 0.05 * patch(x, z, 60, 3)) v < 0.3 ? stone(x, z, 0.35 + q * 0.3) : sage(x, z, 0.6 + q * 0.3); continue; }                          // the graded field between runway and taxiway: a little low scrub came back, nothing else
    const y = g.hAt(x * k, z * k), slope = (Math.abs(g.hAt(x * k + 3, z * k) - g.hAt(x * k - 3, z * k)) + Math.abs(g.hAt(x * k, z * k + 3) - g.hAt(x * k, z * k - 3))) / 6, w = wash(x, z), grove = patch(x, z, 140, 1), tuft = 0.3 + patch(x, z, 45, 2), field = patch(x, z, 80, 21);
    if (slope > 1.1) continue;
    if (w > 0.7) { if (u < 0.3) stone(x, z, 0.4 + v * 0.7); continue; }                                  // the bed: washed stones only
    const bank = w > 0.03 ? 2.4 : 1, low = y < 9 || w > 0.03;                                                                             // the banks of a wash hold the water longest: twice the brush, and creosote
    if (field > 0.74 && d > 5 && d < 130) { if (u < 0.3) v < 0.2 && d > 11 ? block(x, z, 3 + q * 5) : stone(x, z, 0.5 + q * 1.4); continue; }           // boulder fields: patches of 40 m where the rock has fallen apart, and no plant
    if (d < 45) { if (u > 0.46 * tuft * bank) continue;
      if (slope > 0.4 || v < 0.13) stone(x, z, 0.45 + q);
      else if (v < 0.19 && d > 7) grove > 0.5 ? put('yuccaArea51', x, z, 1.1 + q * 0.7) : put('tonneauArea51', x, z, 1 + q * 0.8);
      else if (v < 0.215) put('virevoltantArea51', x, z, 1 + q * 0.6);
      else if (v < (low ? 0.6 : 0.34)) creo(x, z, 0.8 + q * 0.6);
      else if (v > 0.965 && grove > 0.5 && d > 9) put('joshuaArea51', x, z, 1 + n * 0.5, [q * 2 | 0]);
      else sage(x, z, 0.8 + q * 0.8); }
    else if (d < 160) { if (u > 0.085 * tuft * bank) continue;
      if (slope > 0.3 || v < 0.24) stone(x, z, 1.2 + q * 1.8); else if (v < 0.27) block(x, z, 5 + n * 5);
      else if (grove > 0.56 && v < 0.75) put('joshuaArea51', x, z, 1.1 + n * 0.6, [d < 70 ? q * 2 | 0 : 2], { dim: d > 70 });
      else low && d < 80 ? creo(x, z, 1.3 + q * 0.7) : sage(x, z, 1.4 + q, 1); }
    else { if (u > 0.014) continue;
      if (grove > 0.56 && slope < 0.3) put('joshuaArea51', x, z, 1.6, [2], { dim: 1 }); else block(x, z, 6 + v * 7); } }
  for (const [p, sd, off, s] of [[2905, 1, 12, 3.4], [3340, -1, 11, 4], [4190, -1, 14, 3.2]]) side('equilibreArea51', p, sd, off, 2, { s, dy: -0.3 }); // three balanced rocks beside the road
  // an old gunnery hulk and its plywood targets outside the perimeter fence below the depot, left where the range was before the runways were built
  set('epaveArea51', 828, 296, { ry: 0.9, dy: -0.3 }); for (const [x, z] of [[856, 300], [872, 286], [862, 268]]) set('cibleArea51', x, z, { ry: Math.PI });
  // The visitors. Each stands in the open, in the field of the race camera, never behind anything opaque; it is small, so it is only recognised for the second before the car passes it.
    const P = { door: pk(1856, 881) + 8, radome: pk(700, 1185) + 9, rock: pk(295, 425), depot: pk(440, 380) + 20 + 42 * 3.5, board: pk(2250, 660) - 199 };
  const visitor = (p, sd, off, o = {}) => { const a = side('alienArea51', p, sd, off, 0.3, { a: [(o.s || 1.4) * 1.5, o.wave || 0], dy: o.dy || 0 }); a.rotation.y += sd * (o.turn || 0); return a; }; // turn: from the road (0) toward the car that arrives (1.57)
  visitor(P.door, 1, 2.5, { turn: 1.2 });                                    // 1. in the east doorway of hall H1, against the jamb, grey in the shadow of the hall
  visitor(P.radome, Math.sign(S[idx(700, 1185)].k) || 1, 3.5, { turn: 0.8, wave: 1 }); // 4. beside the fenced radome in the S down to the dish: in front of it, one arm raised
  visitor(P.rock, Math.sign(S[idx(295, 425)].k) || 1, 14.7, { dy: 9.4, s: 1.8 }); // 5. on top of the outcrop the descent bends round, against the sky
  visitor(P.depot, -1, 7, { turn: 0.6, wave: 1 });                                   // 6. between two magazines of the depot, on the service lane
  visitor(pk(870, 380), -1, 4.9, { dy: 4.05, turn: 0.8 });                     // 7. on the canopy of the main gate, against the sky
  visitor(P.board, 1, 4.7, { turn: 1.57 });                                  // 8. on runway A's exit, standing between the posts of the "200" board
  // five more at the places the eye goes, each ~25 m beside the road, standing, facing it (chainage = 2 x track sample): the end of the long straight past the dish, the exit of the right-hander, the end of the straight to the main gate, the brow on the lake side
  for (const [sm, sd] of [[1090, 1], [1500, 1], [1700, -1], [2330, 1], [2700, -1]]) visitor(sm * 2, sd, 2.5, { turn: 1.57, s: 1.1 });
  // 2. at the control-room window above the reactor gallery, a pale shape before the lit glass; 3. on the roof of the east portal of B1, seen as the road dives to it
  seg('alienArea51', S[idx(1210, 1324) + 3], -18.8, 7.3, { a: [2.1] }).rotation.y += Math.PI;
  seg('alienArea51', S[t0 - 6], 9, 19.8, { a: [3.2, 1] }).rotation.y += Math.PI / 2;
};
