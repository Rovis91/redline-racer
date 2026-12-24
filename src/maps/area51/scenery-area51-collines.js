// "area51", zone 4: Crête & périmètre (west up the ridge to +38 m, hairpin round the telemetry pad, down through a road cut, munitions depot, perimeter fence, main gate; 20 m wide). Real scenery (V2).
// The placers are described in scenery-area51.js; the shapes are in shapes-area51-relief.js, -perimetre.js, -radio.js and -dish.js. Why this sector exists: it is the security side of the base.
// The ridge carries the telemetry dish and its relay mast for line of sight over the range (passive: a radar there would deafen D1); the munitions igloos are near the gate, so convoys never cross the base,
// and in the lee of the spur, so the relief shields the hangars; the fence and its watchtowers close the basin; the main gate is where the access road from outside comes in, clear of the lake bed.
(window.AREA51 = window.AREA51 || {}).collines = ({ h, g, S, MAT, set, put, people, on, side, along, surf, smp, edgePt, inside, dish, pk, THREE, k, reg }) => {
  [[520, 472], [295, 425]].forEach(([x, z], i) => side('rocherArea51', pk(x, z), inside(pk(x, z)), 6, 9, { a: [16, 10, 22, i + 2] })); // outcrops the climb and the descent bend round
  surf('concrete', 318, 565, 44, 36, null, 9); dish(310, 560, 0.1); set('mastRelaisArea51', 332, 576); set('gueriteArea51', 322, 580, { ry: 1.2, y: g.hAt(318 * k, 565 * k) + 0.15 }); // the telemetry pad fills the inside of the hairpin: the road is its access loop
  // capped mesas: three far from the edges, the group the road sees between the arm and the airfield, two behind the climb to B1. Each is set on the lowest ground under it
  [[110, 420, 90, 46, 140], [330, 180, 120, 36, 80], [860, 90, 160, 32, 70], [980, 880, 74, 40, 52], [1052, 962, 46, 30, 58], [902, 964, 34, 34, 26], [330, 760, 60, 30, 84], [1180, 900, 60, 24, 40]].forEach(([x, z, w, ht, d], i) => { let y = 1e9; for (let a = 0; a < 6.2; a += 0.7) y = Math.min(y, g.hAt((x + Math.cos(a) * w * 0.6) * k, (z + Math.sin(a) * d * 0.6) * k)); set('mesaArea51', x, z, { a: [w, ht, d, i], skin: MAT.cliff, y: y + 1 }); });
  // rock beside the road, where the relief is cut: ridges of tilted beds, their cliff to the road, broken by gaps. [chainage, side, distance from the wall, length, height, width]
  [[760, 1, 13, 56, 8, 14], [840, -1, 16, 40, 6, 12], [2830, -1, 16, 60, 8, 16], [2990, -1, 20, 44, 7, 14], [3140, 1, 18, 60, 9, 16], [3290, 1, 14, 70, 11, 18], [3380, -1, 18, 56, 8, 15], [3455, 1, 12, 52, 10, 15], [3530, -1, 13, 40, 6, 12], [3860, 1, 14, 46, 9, 14], [3930, -1, 13, 50, 11, 15]].forEach(([p, sd, off, len, ht, w], i) => { side('areteArea51', p, sd, off, w * 0.5, { a: [len, ht, w, i], skin: MAT.cliff, tilt: 1, dy: -0.6 });
    for (let j = 0; j < 4; j++) side('caillouArea51', p - len * 0.5 + j * len / 3.2, sd, off - 4 - j % 2 * 2, 1.2, { s: 0.7 + (i * 7 + j * 5) % 6 * 0.22 }); });
  // Munitions depot, on the slope the road runs down to the airfield. Its logic is the one of a real ammunition supply point:
  // - north of the road, two rows of earth-covered magazines, all doors facing the same way (south, to the road) so no door ever looks into another; 42 m from axis to axis, 18 m of clear ground between two mounds;
  //   the back row is 62 m behind and shifted half a pitch, so each of its doors looks through a gap of the front row;
  // - each row is served by its own lane behind the guardrail, the two lanes tied at both ends: a truck loads at an apron without ever stopping on the through road;
  // - south of the road, in the strip between it and the climb, the lesser hazard: three open pads, each in a three-sided earth revetment open to the road, 64 m apart, with a floodlight mast between two
  //   (the car climbing to the ridge passes behind their banks: it sees the depot once from outside before it drives through it);
  // - lightning masts and catenaries on every magazine, a fire-water tank and the guard post at the uphill entry, the fence 12 m beyond the last row with a watchtower at each far corner.
  const d0 = pk(440, 380), PITCH = 42, N1 = 7, d1 = d0 + N1 * PITCH, piece = (shape, p, sd, off, half, turn, o) => { const q = side(shape, p, sd, off, half, o); q.rotation.y += turn; return q; };
  const mag = (p, off) => { const q = side('iglooArea51', p, -1, off, 13); q.rotation.y -= 0.45; h.pose('butteArea51', MAT.sol, q, [0, 0, 0]); }; // en echelon: every front is turned 25 degrees up the road, toward the car that comes down
  for (let i = 0; i < N1; i++) { mag(d0 + 20 + i * PITCH, 22); if (i < N1 - 1) mag(d0 + 41 + i * PITCH, 84); }
  // a lane: 7 m of tarmac in 8 m pieces laid on the ground, each tilted to the slope it lies on
  const lane = (p0, p1, off) => { for (let p = p0; p < p1; p += 8) { const s = smp(p), at = q => { const [x, z] = edgePt(smp(q), -1, smp(q).w + off); return [x, g.hAt(x, z), z]; }, [x, y, z] = at(p), a = at(p - 4), b = at(p + 4), ry = h.across(s);
    const m = on('boxMesh', x, y - 0.1, z, ry, { a: [7, 0.5, 8.6], skin: MAT.tarmac }); m.rotation.order = 'YXZ'; m.rotation.x = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])) * (Math.sin(ry) * (b[0] - a[0]) + Math.cos(ry) * (b[2] - a[2]) > 0 ? -1 : 1); } };
  lane(d0 - 4, d1 + 8, 9); lane(d0 - 4, d1 + 8, 71);
  for (const p of [d0 - 8, d1 + 8]) { const s = smp(p), [x, z] = edgePt(s, -1, s.w + 40); on('boxMesh', x, g.hAt(x, z) - 0.1, z, h.across(s), { a: [69, 0.5, 7], skin: MAT.tarmac }); }
  for (let j = 0; j < 3; j++) { const p = d0 + 124 + j * 64; side('alveoleArea51', p, 1, 14, 8); side('merlonArea51', p, 1, 31, 6, { a: [12, 5.5, 32, j], skin: MAT.sol });
    for (const e of [-1, 1]) piece('merlonArea51', p + e * 15, 1, 11, 11, Math.PI / 2, { a: [10, 5, 24, j + 3 + e], skin: MAT.sol }); if (j) side('mastLighting', p - 32, 1, 8, 2.5, { s: 0.5 }); }
  side('gueriteArea51', d0 - 30, 1, 4, 2.2); side('personneArea51', d0 - 25, 1, 2.6, 0.4, { a: ['guard', 1], s: 1.1 }); for (const sd of [-1, 1]) side('barriereArea51', d0 - 22, sd, 0.6, 0.5);
  side('reservoirArea51', d0 + 50, 1, 10, 7.6, { a: [6, 7, 0xb8402f] });                                    // fire-water tank, uphill of everything it must reach
  side('panneauArea51', d0 - 60, 1, 3, 2, { keep: 1, a: [3, 4, 2] }); side('panneauArea51', d0 - 60, -1, 3, 2, { keep: 1, a: [4, 4, 2] });
  // the depot at work: a low-loader and its crew at an apron, a sentry at each lane end, a patrol car by the tank
  side('convoiArea51', d0 + 152, -1, 6, 2.6, { tilt: 1 }).rotation.y += Math.PI / 2; for (const [p, off, kind] of [[d0 + 141, 11, 'tech'], [d0 + 145, 13, 'tech'], [d0 + 164, 11.6, 'guard'], [d0 + 2, 4, 'guard'], [d1 + 4, 5, 'guard'], [d0 + 66, 12, 'guard']]) side('personneArea51', p, -1, off, 0.4, { a: [kind, p & 3], s: 1.1 });
  side('patrouilleArea51', d0 + 30, 1, 5, 1.2, { s: 1.15 }).rotation.y += Math.PI / 2; for (const j of [0, 1, 2]) side('caissesArea51', d0 + 118 + j * 64, 1, 11, 1.4, { a: [j], s: 1.3 });
  along('clotureArea51', d0 - 20, d1 + 20, -1, 124, 0.5, 10, { tilt: 1 });
  for (const p of [d0 - 20, d1 + 20]) { for (let off = 9; off < 124; off += 10) piece('clotureArea51', p, -1, off, 5, Math.PI / 2, { a: [10.3] }); side('miradorArea51', p, -1, 118, 2); }
  // the perimeter fence goes on to the main gate in two lines 7 m apart, a warning board every 40 m; past the gate it follows the road, and what is behind it is outside
  const gate = pk(870, 380); along('clotureArea51', d1 + 30, gate - 6, -1, 26, 0.5, 10, { tilt: 1 }); along('clotureArea51', d1 + 30, gate - 6, -1, 33, 0.5, 10, { tilt: 1 }); along('clotureArea51', gate + 22, pk(1000, 405), -1, 13, 0.5, 10); along('clotureArea51', d1 + 30, gate - 14, 1, 22, 0.5, 10, { tilt: 1 });
  for (let p = d1 + 50; p < gate - 20; p += 40) side('panneauArea51', p, -1, 24.6, 0.6, { a: [4, 2.4, 1.2], s: 0.75 });
  side('miradorArea51', gate - 34, -1, 40, 2.6); side('miradorArea51', gate - 20, 1, 27, 2.6);
  // main gate, at the foot of the descent, between the depot and the airfield: the guard house under its canopy on the left, a booth on the right, a raised striped barrier on each side, no narrowing; a jeep, a dog-leg of blocks, guards
  side('porteArea51', gate, -1, 3, 2.2); side('gueriteArea51', gate, 1, 3, 2.2); for (const sd of [-1, 1]) side('barriereArea51', gate + 9, sd, 0.6, 0.5);
  side('patrouilleArea51', gate + 14, 1, 5, 1.2, { s: 1.15 }).rotation.y += 1.2; side('patrouilleArea51', gate - 16, -1, 7, 2.4, { s: 1.15 }); side('projecteurArea51', gate - 10, 1, 3, 1.3); for (const [p, sd, off, kind] of [[-3, -1, 1.6, 'guard'], [4, -1, 1.8, 'look'], [-4, 1, 1.6, 'guard'], [12, 1, 3, 'guard']]) side('personneArea51', gate + p, sd, off, 0.4, { a: [kind, sd + 1], s: 1.1 });
  // the signal: a still, soft amber glow behind the western crest, never an object (its pulse is for V3). A half disc whose light falls off from its centre to nothing at its rim: no edge shows
  const gl = new THREE.CircleGeometry(1, 24, 0, Math.PI), uv = gl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, Math.min(1, Math.hypot(uv.getX(i) - 0.5, uv.getY(i) - 0.5) * 2));
  const glow = new THREE.Mesh(gl, h.addMat(h.tx('gradient', '#b8824e', 1))); glow.scale.set(420, 300, 1); glow.position.set(-470 * k, 120, 480 * k); glow.rotation.y = Math.PI / 2; glow.userData.dyn = 1; h.scene.add(glow); reg('glow', glow); // its pulse: scenery-area51-vie.js
  // the horizon of the basin: far ranges beyond the playa to the north and behind the near range on the other sides
  [[650, -520, 1100, 150, 0], [1900, -560, 1300, 190, 0], [-330, 700, 900, 150, 1], [1100, 1720, 1400, 160, 0], [2850, 700, 900, 130, 1]].forEach(([x, z, L, ht, turn], i) => set('criteArea51', x, z, { a: [L, ht, 140, i], ry: turn * Math.PI / 2, skin: MAT.far }));
};
