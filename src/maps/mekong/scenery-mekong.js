// Scenery placement for "mekong" (Mekong Rush): the river and its banks, then everything the layout of maps.js (M.decor) sets on and beside the water, sector by sector, and the crocodiles.
// M.decor: [kind, x, z, turn, half-length, half-depth, solid, variant]. KINDS says which shape a kind is, in how many variants, and which light version stands for it from afar. The kind '' is a solid part of another thing: nothing to draw.
(function () {
  const { near, terrain, inst, pt } = PLACERS;
  const LAND = 1.4, BED = -3.5, ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const FRUIT = ['melon', 'pineapple', 'banana', 'pumpkin'];
  // kind: [shape, variants, v => its arguments, size, height of the foot]
  const house = (shape, ...a) => [shape, 3, v => [...a, v], 1, 0], plant = (shape, n, far = 0, size = 1, y = LAND) => [shape, n, v => [v, far], size, y];
  const KINDS = {
    gate: ['finishGateMekong', 1, () => [50]], bridge: ['footbridgeMekong', 1, () => [70, 33]], arch: ['canalBridgeMekong', 1, () => [9.6]], line: ['canalLineMekong', 6, v => [14, v]], fender: ['quayFenderMekong', 4, v => [v]], tube: house('houseTubeMekong', 5.2, 11), lift: ['liftNetMekong', 1, () => [12, 5]], nets: ['netRackMekong', 1, () => [10]], dry: ['dryRackMekong', 1, () => [8], 1, LAND],
    tin: house('houseTinMekong', 16, 12), thatch: house('houseThatchMekong', 15, 12), row: house('houseRowMekong', 24, 14), teak: house('houseTeakMekong', 18, 14), plaster: house('housePlasterMekong', 14, 13), shed: ['fishShedMekong', 1, () => [20, 12]],
    fisher: ['fishingBoatMekong', 3, v => [18, v]], sampan: ['sampanMekong', 8, v => [5, v, FRUIT[v % 4], v % 3 ? 1 : 0]], cargo: ['cargoBoatMekong', 4, v => [36, FRUIT[v], v]], barge: ['riceBargeMekong', 2, v => [24, v]],
    quay: ['quayMekong', 1, () => [12, 8]], conveyor: ['conveyorMekong', 1, () => [16, 6.5]], warehouse: ['warehouseMekong', 4, v => [38, 24, v % 2, v]], mill: ['riceMillMekong', 1, () => [42, 26]], temple: ['templeMekong', 1, () => [], 1.8],
    nipa: plant('nipaMekong', 3, 0, 1, 0), mangrove: plant('mangroveMekong', 3, 0, 0.9, 0), hyacinth: plant('hyacinthMekong', 3, 0, 1.3, 0), paddy: ['paddyMekong', 3, v => [v], 1, LAND], lotus: plant('lotusMekong', 3, 0, 1.4, 0), reed: plant('reedMekong', 2, 0, 1.4, 0.6),
    coco: ['coconutMekong', 4, v => [v, 0, 5], 1.15, LAND], cocoFar: ['coconutMekong', 2, v => [v, 1], 1.6, LAND], areca: plant('arecaMekong', 2), banana: plant('bananaMekong', 2, 0, 1.2), bamboo: plant('bambooMekong', 2, 0, 1.2), bambooFar: plant('bambooMekong', 2, 1, 1.4)
  };
  // the light of each sector: shallow and deep water, haze
  const MOOD = [[0, 0x8fa098, 0x5a7470, 0xdcc8b0], [638, 0xb08a58, 0x7c5c3c, 0xecc48c], [1442, 0xa88468, 0x6c5448, 0xe8bca0], [2216, 0x6c8a4c, 0x34502c, 0xc8cc98], [3811, 0x9a8c78, 0x625c54, 0xd8ccb4], [4942, 0xc89c6c, 0x7c6858, 0xf4c890], [5600, 0x8fa098, 0x5a7470, 0xdcc8b0]];

  Object.assign(SCENERY, {
    mekong(h) {
      const { THREE, S, N, M, T } = h, pack = CELLS(h), metres = i => i * T.len / N, V = [0, 1, 2, 3].map(() => new THREE.Color());
      const shore = (x, z) => { const s = S[near(h, x, z)], d = (z - s.z) * s.tx - (x - s.x) * s.tz; return Math.min(Math.hypot(s.x - x, s.z - z) - (d < 0 ? s.wl : s.wr), ...M.canals.map(([cx, cz, a, l, w]) => { const u = (x - cx) * Math.cos(a) - (z - cz) * Math.sin(a), v = (x - cx) * Math.sin(a) + (z - cz) * Math.cos(a); return Math.max(-u - 20, u - l, Math.abs(v) - w); })); }; // metres from the edge of the water, negative over it: the river, or a canal
      const within = (a, b, x, z) => { const m = metres(near(h, x, z)); return ss((m - a) / 60 + 0.5) * ss((b - m) / 60 + 0.5); }, soil = (...c) => ['shoulder', ...c];

      // ---------- ground and water ----------
      // limestone hills far behind the fields, inside the loop as well as around it: something to see over the palms that does not turn with the river. Laid by turns of the golden angle, kept where there is room
      const HILLS = [], mid = [600, -700]; for (let k = 1; k < 150; k++) { const a = k * 2.39996, d = 125 * Math.sqrt(k), x = mid[0] + Math.cos(a) * d, z = mid[1] + Math.sin(a) * d, r = 45 + 55 * (k * 0.618 % 1), out = shore(x, z); if (out > 240 + r && out < 640 && HILLS.every(q => Math.hypot(q[0] - x, q[1] - z) > 0.8 * (q[2] + r))) HILLS.push([x, z, r, r * (0.8 + 0.7 * (k * 0.377 % 1))]); }
      const hill = (x, z) => HILLS.reduce((y, [a, b, r, t]) => { const d = Math.hypot(x - a, z - b) / r * (1 + 0.14 * Math.sin(3 * Math.atan2(z - b, x - a) + a)); return d < 1.3 ? Math.max(y, t * (1 - ss((d - 0.2) / 1.1)) * (1 + 0.1 * Math.sin(x * 0.21) * Math.sin(z * 0.19))) : y; }, 0);
      terrain(h, { stepSec: 12, margin: 700, mat: h.mat('shoulder', {}, '#6c7c44', '#5a6c38', '#7c8c50', '#6c7c44'), hollow: (x, z, y) => y - (BED + (LAND - BED) * ss((shore(x, z) + 9 - 6 * within(1450, 2220, x, z)) / 12)) /* the town stands on quays: its ground starts behind their wall */ - hill(x, z),
        layerSet: [{ tex: soil('#a08a5c', '#8a7549', '#b09a6c', '#a08a5c'), weight: (x, z) => 1 - ss((shore(x, z) - 4) / 14) }, // silt along the water
          { tex: soil('#34482a', '#263a20', '#425832', '#34482a'), weight: (x, z, y) => Math.max(0.5 * ss((y - 4) / 10), shore(x, z) < 330 ? within(2216, 3811, x, z) : 0) }, { tex: soil('#a49a88', '#8e8474', '#b4aa98', '#a49a88'), weight: (x, z) => within(3811, 4942, x, z) * (1 - ss((shore(x, z) - 50) / 20)) }, // under the palms and on the hills; the yards of the port
          { tex: soil('#d8bc88', '#c8a874', '#e4cc9c', '#d8bc88'), weight: (x, z) => within(4942, 5595, x, z) * (1 - ss((shore(x, z) - 14) / 16)) }] }); // the beaches of the great river
      const water = h.water(0, { depth: 4, clarity: 0.7, foam: 0, ripple: 7, rough: 0.28, glitter: 0.12, shine: 0.4, wind: [0.5, 0.3], order: -1 }).material.uniforms; // order: drawn before the spray, or it would paint over it

      // the quays of the town: a wall in the water, a boarded walk, the ground of the street behind
      const QUAY = 1.6, q0 = Math.round(1390 / T.len * N), qn = Math.round(870 / T.len * N), wall = h.mat('plasterMekong', { c: 0x9c8c74, side: THREE.DoubleSide }), boards = h.mat('plankMekong', { side: THREE.DoubleSide }, '#c0a684'), street = h.mat('plasterMekong', { c: 0xb8a078, side: THREE.DoubleSide });
      for (const sd of [-1, 1]) { const at = d => s => sd * ((sd < 0 ? s.wl : s.wr) + d); h.ribbon(q0, qn, at(0), -3, at(0), QUAY, wall, 4); h.ribbon(q0, qn, at(0), QUAY, at(3), QUAY, boards, 4); h.ribbon(q0, qn, at(3), QUAY, at(9), QUAY, street, 4); }

      // ---------- everything the layout lists ----------
      const skin = Object.assign({}, ...Object.values(window.MEKONG).map(f => f(h))), sets = new Map();
      for (const [kind, x, z, turn, , , , v] of M.decor) { if (!KINDS[kind]) continue; const [, n, , size = 1, y = 0] = KINDS[kind], k = kind + '|' + v % n, grown = kind !== 'paddy' && !/house/i.test(KINDS[kind][0]) && (y === LAND || size !== 1) ? size * (0.85 + (v * 7 % 12) / 40) : 1; if (!sets.has(k)) sets.set(k, []); sets.get(k).push([x, y, z, turn, grown]); }
      for (const [k, list] of sets) { const [kind, v] = k.split('|'), [shape, , args] = KINDS[kind], a = args(+v), light = /Boat|sampan|Barge/.test(shape) ? null : /nipa|coconut|areca|banana|bamboo|mangrove|reed|lotus|hyacinth/.test(shape) ? SHAPES[shape](a[0], 1, ...a.slice(2)) : SHAPES.liteMekong(shape, ...a);
        for (const [zone, g] of Object.entries(h.zones(shape, skin, ...a))) { if (light && light[zone]) g.userData.far = light[zone]; inst(h, g, skin[zone], list); } }

      pack({ drawn: /plaster|tileRoof|tin/i, breaks: false, block: 300 });
      h.scene.userData.skin = skin;

      // ---------- the crocodiles: each view shows those that attack its own car (crocAt in sim.js) ----------
      const wake = h.mat('paint', { c: 0xf4f0e4, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }), wash = h.mat('paint', { c: 0xfffaf0, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }), foam = new THREE.RingGeometry(0.88, 1, 18, 1).rotateX(-Math.PI / 2);
      const crocs = T.crocs.map(k => { const G = new THREE.Group(), body = new THREE.Group(), jaw = new THREE.Group(), tail = new THREE.Group(), ring = new THREE.Mesh(foam, wake); G.userData.dyn = 1; G.add(body, ring); body.add(jaw, tail); jaw.position.set(2, 0.06, 0); tail.position.set(-1.6, 0, 0); ring.position.y = 0.06;
        for (const [part, to] of [['body', body], ['jaw', jaw], ['tail', tail]]) for (const [zone, g] of Object.entries(SHAPES.crocodileMekong(part))) { const m = new THREE.Mesh(h.clothe(g, skin[zone]), skin[zone]); m.castShadow = true; to.add(m); } const s = S[k.i], trail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wash); trail.userData.dyn = 1; trail.rotation.y = Math.atan2(-s.tx, -s.tz); h.scene.add(G, trail); return { k, G, body, jaw, tail, ring, trail }; }); // trail: the white water it leaves from its lair to where it is, what is seen first from a boat at full speed
      const heard = new WeakMap(); // car → the crocodile and the bite it has already been told about
      let t = 0;
      const tick = dt => { t += dt; };
      tick.view = car => {
        const m = metres(car.idx); let j = 0; while (j < 5 && MOOD[j + 1][0] <= m) j++; const a = MOOD[j], b = MOOD[j + 1], f = ss((m - b[0] + 160) / 160); // the light turns over the last 160 m of a sector
        [water.uShal, water.uDeep, water.uSkyH].forEach((u, i) => u.value.copy(V[0].set(a[i + 1])).lerp(V[1].set(b[i + 1]), f)); // uSkyH is the colour of the fog itself, shared by the whole scene
        crocs.forEach(({ k, G, body, jaw, tail, ring, trail }, i) => { const [x, z, l, d] = crocAt(T, k, car), s = S[k.i], sd = Math.sign(k.d), p = t * (l ? 9 : 1.6) + i, rise = ss(l * 6); /* out of the water as soon as it is launched */
          G.visible = Math.hypot(car.x - x, car.z - z) < 220; G.position.set(x, 0, z); body.scale.setScalar(1.4 + 0.8 * rise);
          trail.visible = l > 0.01; trail.position.set(s.x - s.tz * (d + k.d) / 2, 0.05, s.z + s.tx * (d + k.d) / 2); trail.scale.set(Math.abs(d - k.d) + 2, 1, 2.6 + 0.5 * Math.sin(p * 3));
          const dx = sd * s.tz - s.tx * (0.35 + 1.6 * l), dz = -sd * s.tx - s.tz * (0.35 + 1.6 * l); body.rotation.set(0, Math.atan2(-dz, dx), rise * 0.3, 'YZX'); body.position.y = -0.3 + rise * 1.1 + Math.sin(t * 1.3 + i) * 0.05;
          jaw.rotation.z = l ? 0.25 + 0.75 * rise * (0.8 + 0.2 * Math.sin(p * 2)) : 0.03; tail.rotation.y = Math.sin(p) * (l ? 0.6 : 0.2); ring.scale.setScalar(3 + 5 * rise * (0.5 + (t * 0.9 + i) % 1)); });
        const h0 = heard.get(car) || {}, c = car.prey && crocs.find(o => o.k === car.prey); heard.set(car, h0); // the growl warns, as it launches itself; the jaws close on a bite
        if (window.SOUND && c && c.k !== h0.prey) SOUND.brief('lungeMekong', c.G.position, 2.2, 320); if (window.SOUND && c && (car.biteT || 0) > (h0.bite || 0)) SOUND.brief('snapMekong', c.G.position, 1.6, 120); h0.prey = car.prey; h0.bite = car.biteT || 0;
      };
      return tick;
    }
  });
})();
