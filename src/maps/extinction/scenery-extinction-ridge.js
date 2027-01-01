// Extinction '66, the ridge of the giants: what stands round the start and finish, which the track passes three times. Rock steps, dry ferns, pines twisted by the wind, woods whose crowns show over both slopes.
(window.EXTINCTION_ZONES = window.EXTINCTION_ZONES || []).push(c => {
  const { put, rnd, surface, roadAway, LEE, pick } = c, { PI, max, round } = Math, R = v => Math.round(v * 2) / 2; // (sizes by half metres: the same stone serves several times)
  for (const id of ['Z00_GATE', 'Z00_ROOST', 'Z00_LEDGE_W', 'Z00_SHOULDER_E', 'Z00_TWOROCKS', 'Z00_SPLITROCK', 'Z00_BOULDERS_S']) c.lay(id, id === 'Z00_GATE' ? c.S[c.near(c.MARKS[id].x, c.MARKS[id].z)].y - 0.3 : undefined);
  c.mark('Z00_LASTPINE', v => { put('lastPine', [0], v.x, surface(v.x, v.z) - 0.3, v.z, LEE); for (let i = 0; i < 9; i++) { const a = i * 0.7; c.low('dry', v.x + Math.cos(a) * (2 + rnd() * 2), v.z + Math.sin(a) * (2 + rnd() * 2)); } });
  c.mark('Z00_SKULL', v => { put('skullTriceratops', [], v.x, surface(v.x, v.z) - 0.5, v.z, c.facing(v) + 0.5); for (let i = 0; i < 7; i++) c.low('dry', ...v.on((rnd() - 0.5) * 9, (rnd() - 0.5) * 7), 0.9); });
  // the three giants on the perches of their rock, feathers and white below
  { const v = c.MARKS.Z00_ROOST; [[-2.4, 19, -1.9, 0], [6.7, 14.2, 0.5, 1], [-8.6, 8.4, 3.4, 2]].forEach(([a, y, b, k]) => { const [x, z] = v.on(a, b); c.cast.roost[k] = [x, surface(v.x, v.z) + y, z, v.ry + PI * 0.8 + k * 0.5, 1.9]; }); for (let i = 0; i < 9; i++) { const [x, z] = v.on((rnd() - 0.5) * 30, (i % 2 ? 1 : -1) * (9 + rnd() * 2)); if (roadAway(x, z) > 2) put('feathers', [], x, surface(x, z) + 0.03, z, rnd() * 6); } }
  let n = 0; c.row('Z00_ROCK', (v, i) => { const long = v.l > 11, y = surface(v.x, v.z) - 0.2; put(long && ++n % 4 ? 'rockStep' : long || i % 4 ? 'rockBlock' : 'rockSlab', [long ? n % 5 : i % 5, R(v.l), R(v.ht), R(v.w)], v.x, y, v.z, c.facing(v) + (long && n % 11 > 5 ? PI : 0), 1, c.grade(v.d)); for (let k = 0; k < v.l / 4; k++) c.low('dry', ...v.on((rnd() - 0.5) * v.l * 1.15, (k % 2 ? 1 : -1) * (v.w / 2 + 0.4 + rnd())), 0.8); });
  c.row('Z00_FERN', v => c.fill(v, v.ht > 2 ? 'fern' : 'dry', v.l * v.w / 6 | 0, 0.95));
  c.row('Z00_PINE', v => { const n = max(2, round(v.l / 5)); for (let k = 0; k < n; k++) { const [x, z] = v.on(((k + 0.3 + 0.4 * rnd()) / n - 0.5) * v.l, (rnd() - 0.5) * v.w * 0.5); put('pineTwisted', [pick([0, 1, 2]), 0], x, surface(x, z) - 0.25, z, LEE + (rnd() - 0.5) * 0.9, v.ht / 12.5 * (0.75 + 0.4 * rnd()), c.grade(roadAway(x, z))); } c.fill(v, 'dry', 5, 0.9); });
  c.row('Z00_WOOD', (v, i) => c.wood(v, i % 3 ? 'pine' : 'slope', 9, { floor: 'fern' }));
  // the banks: tufts and stones, never at even steps
  c.along(4102, 5012, 1.9, () => 0.5 + rnd() * 1.6, (x, z, i, sd, k) => { if (c.hash(i >> 3, sd) < 0.18) return; if (k % 9 === 4) put('pebbles', [k % 2], x, surface(x, z), z, rnd() * 6, 0.9); else c.low('dry', x, z, 0.72); });
  // between the volumes: pines in groups, bushes, dead wood, stones on the slopes
  const B = [-420, -330, 560, 1180];
  c.scatter(B, 1500, ['Ridge'], 9, 150, 2.6, (x, z, d, k) => { if (c.noise(x / 46, z / 46) > 0.46) c.tree(d < 40 ? 'slope' : 'pine', x, z, (d < 40 ? 10 : 17) * (0.75 + 0.6 * rnd())); else if (k % 9 === 0) put('log', [k % 3, 0], x, surface(x, z) + 0.1, z, rnd() * 6, 0.8, c.grade(d)); else if (k % 4 === 0) put('rockBlock', [k % 5, 3 + k % 3, 1.5 + k % 2, 3], x, surface(x, z) - 0.4, z, rnd() * 6, 1, c.grade(d)); else for (let j = 0; j < 4; j++) c.low('dry', x + rnd() * 4 - 2, z + rnd() * 4 - 2, 1.1); });
  c.scatter(B, 1300, ['Ridge'], 2.4, 30, 1, (x, z, d, k) => k % 23 === 0 ? put('cones', [], x, surface(x, z) + 0.03, z, rnd() * 6) : c.low(k % 3 ? 'dry' : 'fern', x, z, 0.9));
});
