// "piliers", zone 5: Descente dans la brume (PK 2826 to 4042, +215 to +150 m, 14 m wide, 16 at the line). Only the scenery of this zone; the helpers are described in scenery-piliers.js.
// Relief and rock (scenery-piliers.js): a 26 m bedded buttress wall on the inside (right) with tower P5 behind it, the retaining wall and the cliff edge 12 m from the left parapet: the sea of clouds under the road; HERO stands alone in the central ravine.
(window.PILIERS = window.PILIERS || {}).descente = ({ h: { across }, at, by, wood, tree, bush, grove, nz, needle, arch, clearing, MAT }) => {
  needle(760, 760, 40, 50, 250, 5); needle(960, 640, 40, 40, 230, 6); needle(720, 470, 35, 45, 220, 7); // needles of the central ravine, their feet lost in the cloud
  needle(1500, 150, 60, 60, 300, 8); needle(700, -160, 60, 70, 280, 9); needle(-120, 420, 60, 60, 320, 10); needle(400, 1080, 60, 60, 300, 11); // nearer skyline, outside the loop
  arch(1420, 195, 0.73, 130, 28, 335, 58, 292, 3); // the natural arch of the skyline, seen from the plateau and the top of the descent
  wood(2900, -1, 2, 9, 60, 0); wood(3150, -1, 2, 9, 80, 0); wood(3480, -1, 2, 9, 80, 0); // low growth on the bench between the parapet and the retaining wall
  // the plunge pool of the cascade (PK 3290; its water: scenery-piliers-vie.js): a rim of wet boulders, and the headwall of the culvert that takes the stream under the road at its downstream end; no water on the lane
  by('busePiliers', 3301, 1, 5.6, { s: 0.75, ry: across(at(3301)) - Math.PI / 2 });
  for (let k = 0; k < 17; k++) { const a = -0.35 + k / 16 * 3.84, big = nz(k, 81); by('rocherPiliers', 3290 - Math.cos(a) * 9.2, 1, 7.6 - Math.sin(a) * 5.2, { ry: k * 2.1, a: [1.7 + 1.5 * big, 0.9 + 0.9 * big, 1.6 + big, k], skin: { boulder: MAT.boulder } }); }
  for (const [d, o, w, ht] of [[-5.4, 7.8, 2.6, 2], [0.6, 7.6, 1.8, 1.3], [5.6, 7.7, 3, 2.3]]) by('rocherPiliers', 3290 + d, 1, o, { ry: d, a: [w, ht, w, Math.round(d + 9)], skin: { boulder: MAT.boulder } }); // the blocks the water breaks on
  { const s = at(3290), [x, z] = PLACERS.edgePt(s, 1, roadEdge(s, 1) + 7); for (const [dx, dz] of [[0, 0], [s.tx * 7, s.tz * 7], [-s.tx * 7, -s.tz * 7]]) clearing(x + dx, z + dz, 7); const [x2, z2] = PLACERS.edgePt(s, 1, roadEdge(s, 1) + 14); clearing(x2, z2, 7); }
  for (const p of [3740, 3840, 3930]) { wood(p, -1, 14, 50, 70, 1); wood(p + 40, 1, 8, 24, 40, 1); } // the woods close the horizon again before the line
  for (let p = 3700; p < 4040; p += 9) for (const sd of [-1, 1]) { const s = at(p), w = 4 + 4 * nz(sd, p), [x, z] = PLACERS.edgePt(s, sd, roadEdge(s, sd) + Math.max(3.5 + 5 * nz(p, sd), 0.8 * w)); bush(x, z, w, 1.5 + 2 * nz(p, 9)); } // undergrowth at the foot of the parapets, as in zone 1
  for (let j = 0; j < 30; j++) { const s = at(3950 + 9 * (j % 10) + 9 * nz(j, 71)), [x, z] = PLACERS.edgePt(s, 1, roadEdge(s, 1) + 48 + 30 * (j / 10 | 0) + 24 * nz(j, 72)), v = nz(j, 73); v > 0.4 ? tree(x, z, 9 + 9 * v, 1.1) : bush(x, z, 7 + 8 * v, 2.5 + 3 * v); } // an open wood on the slope behind the coach park
  grove(3790, 1, 6.5, 12); grove(3890, -1);
  for (let p = 3720, k = 0; p < 4030; p += 35, k++) { const s = at(p), [x, z] = PLACERS.edgePt(s, k % 2 ? 1 : -1, roadEdge(s, k % 2 ? 1 : -1) + 3); tree(x, z, 22, 1.15); } // the slalom between the trunks starts again and runs through the line into zone 1
};
