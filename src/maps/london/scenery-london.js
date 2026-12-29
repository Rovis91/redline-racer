// Scenery placement for "london" (Black Smoke), the playable blockout: ground, docks and Thames, then every volume of the plan as a plain box at its final size, the main ones with their name above. The finished scenery fills each footprint.
// All positions are those of the plan, in metres: x = east, z = south.
(function () {
  const { near, terrain, marker, edgePt, inst, block } = PLACERS;
  // [name on the plan, x, z, length (diameter when the depth is 0: round), depth, height, turn in degrees]. The name gives the colour (KIND); FRONT_ = a row of house fronts along the road
  const VOLUMES = [
    ['MKT_HALL',108.6,-121.9,185.5,137.8,22,0],
    ['MKT_N1',106,-402.8,212,143.1,17,0],
    ['MKT_N2',397.4,-402.8,238.5,143.1,15,0],
    ['MKT_W1',-230.5,-392.1,201.4,153.7,14,0],
    ['MKT_W2',-246.4,-190.8,169.6,185.5,15,0],
    ['MKT_E1',434.5,11.9,185.5,172.2,14,0],
    ['RAIL_HALL',692.9,-422.6,219.9,129.8,22,0],
    ['RAIL_YARD',694.2,-19.9,190.8,172.2,13,0],
    ['RAIL_H2',1029.4,-21.2,172.2,153.7,14,0],
    ['RAIL_N2',1049.3,-422.6,206.7,119.2,16,0],
    ['GAS_N',1332.8,-413.4,243.8,127.2,16,0],
    ['GAS_E',1683.9,-121.9,129.8,174.9,22,0],
    ['GAS_S',1660,133.8,140.4,113.9,4,0],
    ['DOCK_W1',1078.4,401.4,90.1,34.5,14,0],
    ['DOCK_W2',1189.7,401.4,90.1,34.5,14,0],
    ['DOCK_W3',1301,401.4,90.1,34.5,14,0],
    ['DOCK_E',1668,527.3,145.7,238.5,19,0],
    ['QUAY_W1',663.7,476.9,172.2,159,15,0],
    ['QUAY_W2',443.8,469,209.3,148.4,14,0],
    ['QUAY_W3',5.3,737.9,185.5,55.6,9,0],
    ['EAST_B1',-219.9,219.9,222.6,143.1,11,0],
    ['EAST_B2',-205.3,420,198.7,161.6,11,0],
    ['EAST_B3',-178.8,612.1,251.7,148.4,11,0],
    ['EAST_B4',161.6,184.2,169.6,108.6,12,0],
    ['EAST_B5',96.7,511.4,119.2,159,11,0],
    ['EAST_CHURCH',-141.8,47.7,82.1,90.1,31,0],
    ['CENTRAL_01',536.6,237.1,145.7,193.4,16,0],
    ['CENTRAL_02',756.5,229.2,219.9,214.6,16,0],
    ['GAS_HOLDER_A',1338.1,-84.8,164.3,0,27,0],
    ['GAS_HOLDER_B',1258.6,84.8,169.6,0,28,0],
    ['GAS_CHIMNEY',1666.6,272.9,37.1,0,48,0],
    ['FRONT_01_000_L',-62.6,-27.3,65,32,14,128],
    ['FRONT_01_001_R',-37.8,-149.7,65,32,14,87],
    ['FRONT_01_001_L',-107.7,-153.4,65,32,14,87],
    ['FRONT_01_002_R',1.4,-217.3,65,32,14,30.9],
    ['FRONT_01_002_L',-31.4,-272.3,65,32,14,30.9],
    ['FRONT_01_003_R',93.8,-242.1,65,32,14,-0.2],
    ['FRONT_01_003_L',94,-304.9,65,32,14,-0.2],
    ['FRONT_01_004_L',219.9,-272.6,65,32,14,-28.2],
    ['FRONT_01_005_R',274.2,-151.5,65,32,14,-41.1],
    ['FRONT_01_005_L',315.6,-199,65,32,14,-41.1],
    ['FRONT_01_006_R',402.4,-104.3,65,32,14,4.2],
    ['FRONT_01_006_L',397.5,-172.1,65,32,14,4.2],
    ['FRONT_01_007_R',522.2,-157.1,65,32,14,39],
    ['FRONT_01_007_L',482.7,-205.8,65,32,14,39],
    ['FRONT_02_000_R',623.1,-234,80,36,15,30.5],
    ['FRONT_02_000_L',588.8,-292.1,80,36,15,30.5],
    ['FRONT_02_001_R',743.6,-263.7,80,36,15,-0.2],
    ['FRONT_02_001_L',743.8,-331.7,80,36,15,-0.2],
    ['FRONT_02_003_R',983.1,-187.8,80,36,15,-49.2],
    ['FRONT_02_003_L',1033,-230.8,80,36,15,-49.2],
    ['FRONT_03_000_R',1237.7,-153.2,63,38,16,26.6],
    ['FRONT_03_000_L',1206,-216.5,63,38,16,26.6],
    ['FRONT_03_001_R',1394.9,-245.5,63,38,16,3.2],
    ['FRONT_03_002_R',1520.1,-169.4,63,38,16,-67.2],
    ['FRONT_03_002_L',1586.1,-197.2,63,38,16,-67.2],
    ['FRONT_03_003_R',1488.7,-19.8,63,38,16,-129.8],
    ['FRONT_03_004_R',1401.1,182.9,63,38,16,-67.3],
    ['FRONT_03_004_L',1470.3,154,63,38,16,-67.3],
    ['FRONT_04_000_R',1444.7,303.9,80,38,14,-133.6],
    ['FRONT_04_000_L',1504,360.2,80,38,14,-133.6],
    ['FRONT_04_001_R',1320.5,311.4,80,38,14,166.6],
    ['FRONT_04_002_R',1135.2,302.7,80,38,14,-172.2],
    ['FRONT_04_003_R',952.9,385.5,80,38,14,-120.7],
    ['FRONT_04_004_R',904.3,556.6,80,38,14,-112.8],
    ['FRONT_04_004_L',969.1,583.9,80,38,14,-112.8],
    ['FRONT_06_000_R',242.6,628.2,55,23,11,106.3],
    ['FRONT_06_000_L',191.2,643.3,55,23,11,106.3],
    ['FRONT_06_001_R',237.1,547.1,55,23,11,80.7],
    ['FRONT_06_001_L',184.6,538.4,55,23,11,80.7],
    ['FRONT_06_002_R',251.9,446.7,55,23,11,93.1],
    ['FRONT_06_002_L',199,449.6,55,23,11,93.1],
    ['FRONT_06_003_R',208.3,345.8,55,23,11,132.1],
    ['FRONT_06_003_L',169.2,381.1,55,23,11,132.1],
    ['FRONT_06_004_R',119.4,289,55,23,11,154.6],
    ['FRONT_06_004_L',96.9,336.4,55,23,11,154.6],
    ['FRONT_06_005_R',55.2,241.7,55,23,11,125.6],
    ['FRONT_06_005_L',12.5,272.3,55,23,11,125.6],
    ['FRONT_06_006_R',43.6,172.7,55,23,11,75.4],
    ['FRONT_06_006_L',-7.8,159.3,55,23,11,75.4],
    ['FRONT_06_007_R',59.8,69.9,55,23,11,99.3],
    ['FRONT_06_007_L',6.5,78.6,55,23,11,99.3]];
  // the boards: what a volume is, in the words of the game
  const LABEL = { MKT_HALL: 'GRANDE HALLE', MKT_E1: 'ANNEXE DU MARCHÉ', RAIL_HALL: 'GARE DE FRET', RAIL_YARD: 'ATELIERS', RAIL_H2: 'ENTREPÔT', RAIL_N2: 'ENTREPÔT', GAS_N: 'USINE À GAZ', GAS_E: 'FOURS', GAS_S: 'CHARBON', DOCK_W1: 'HANGAR 1', DOCK_W2: 'HANGAR 2', DOCK_W3: 'HANGAR 3', DOCK_E: 'ENTREPÔT EST', QUAY_W1: 'ENTREPÔT', QUAY_W2: 'ENTREPÔT', QUAY_W3: 'QUAI OUEST', CENTRAL_02: 'ÎLOT CENTRAL', GAS_HOLDER_A: 'GAZOMÈTRE A', GAS_HOLDER_B: 'GAZOMÈTRE B',
    FRONT_01_000_L: 'RUE DU MARCHÉ', FRONT_02_000_R: 'RUE DE LA GARE', FRONT_03_000_R: 'RUE DU GAZ', FRONT_04_000_R: 'RUE DES DOCKS', FRONT_06_000_L: 'RUE OUVRIÈRE', FRONT_06_004_R: 'PUB' };
  const KIND = [[/^MKT/, 0x8f7a62], [/^RAIL/, 0x6a5145], [/^GAS_HOLDER/, 0x4d6058], [/^GAS_S/, 0x2b2b2a], [/^GAS/, 0x5d4a40], [/^DOCK/, 0x6e6152], [/^QUAY/, 0x85735c], [/^EAST/, 0x7d5a48], [/^CENTRAL/, 0x716a60], [/^FRONT_01/, 0x9a7b5c], [/^FRONT_02/, 0x735a4c], [/^FRONT_03/, 0x5f5a50], [/^FRONT_04/, 0x7a6a56], [/^FRONT_06/, 0x8a5f4a]];
  const BRICK = 0x6b4f42, IRON = 0x3a4240, STONE = 0xa39c8b, SOOT = 0x6f6d67, WOOD = 0x5a4a3a;
  // water: [x0, x1, z0, z1], one level, y = 0; the river goes on past both ends of the ground
  const WATER = [[1020.1, 1457.3, 431.9, 699.5], [1396.4, 1491.8, 690, 800], [-1e4, 1e4, 779, 948.6]], inWater = (x, z) => Math.max(...WATER.map(([a, b, c, d]) => Math.min(x - a, b - x, z - c, d - z))); // metres inside, negative on land
  // quays: [x0, z0, x1, z1, x and z of the way out to the land]
  const QUAYS = [[-490, 779, 1396, 779, 0, -1], [1492, 779, 1980, 779, 0, -1], [-490, 948.6, 1980, 948.6, 0, 1], [1020, 420, 1020, 711, -1, 0], [1010, 432, 1467, 432, 0, -1], [1457, 422, 1457, 700, 1, 0], [1020, 699.5, 1396, 699.5, 0, 1], [1396, 699.5, 1396, 779, -1, 0], [1492, 690, 1492, 779, 1, 0], [1457, 699.5, 1502, 699.5, 0, -1]];
  const RAIL = { x: 861.1, z0: -535, z1: 127, top: 17.2, w: 9 }, FOOT = 3; // the viaduct: middle, ends, height of its deck. FOOT: what stands goes this deep into the ground

  Object.assign(SCENERY, {
    london(h) {
      const { THREE, S, N, T, M } = h, at = m => Math.round(m / 5000 * N) % N, paint = c => h.mat('paint', { c }), box = (c, w, ht, d, x, y, z, ry = 0) => { const m = h.pose('boxMesh', paint(c), h.scene, [x, y + ht / 2, z], w, ht, d); m.rotation.y = ry; return m; };
      const round = (c, r, ht, x, y, z, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, ht, 40), paint(c)); m.position.set(x, y + ht / 2, z); h.scene.add(m); };
      const sign = (label, x, y, z) => { const s = S[near(h, x, z)], w = Math.max(12, label.length * 2), b = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), h.mat('written', { emis: 1, side: THREE.DoubleSide }, 256, 64, '#16202a', '#ffffff', label, 44)); b.position.set(x, y + w / 8 + 1, z); b.rotation.y = Math.atan2(-s.tx, -s.tz); h.scene.add(b); }; // turned to the car that passes, whatever the turn of the volume

      // ---------- ground, water, quays ----------
      const g = terrain(h, { stepSec: 8, margin: 420, mat: paint(0x6d695f), hollow: (x, z, y) => inWater(x, z) > -3 ? y + 6 : 0 }); // the step of the ground is hidden in the thickness of the quay
      { const p = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), paint(0x6d695f)); p.rotation.x = -Math.PI / 2; p.position.y = -7; h.scene.add(p); }
      h.water(0, { size: [5000, 560], x: 750, z: 690, depth: 5, clarity: 0.8, shallow: 0x5c665c, deep: 0x39453f, sky: 0x8d8d86, foam: 0.2, mirror: 0 });
      for (const [x0, z0, x1, z1, ox, oz] of QUAYS) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 60); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = x0 + (x1 - x0) * f + ox * 4, z = z0 + (z1 - z0) * f + oz * 4, top = Math.max(2, g.hAt(x + ox * 14, z + oz * 14) + 0.3); box(STONE, ox ? 12 : l / n, top + 7, ox ? l / n : 12, x, -7, z); } }

      // ---------- the volumes of the plan ----------
      for (const [name, x, z, w, d, ht, deg] of VOLUMES) { const y = g.hAt(x, z) - FOOT, c = KIND.find(([r]) => r.test(name))[1], ry = deg * Math.PI / 180;
        if (name === 'GAS_CHIMNEY') { round(c, w / 2, 8 + FOOT, x, y, z); round(BRICK, 5, ht + FOOT, x, y, z, 3.4); sign('CHEMINÉE', x, y + ht + FOOT, z); }
        else if (name === 'EAST_CHURCH') { box(c, 30, 15 + FOOT, 70, x, y, z); box(STONE, 13, ht + FOOT, 13, x + 26, y, z); sign('CLOCHER', x + 26, y + ht + FOOT, z); }
        else if (d) box(c, w, ht + FOOT, d, x, y, z, ry); else round(c, w / 2, ht + FOOT, x, y, z);
        if (LABEL[name]) sign(LABEL[name], x, y + ht + FOOT, z); }

      // ---------- the viaduct and its train, parked above the road until the scenery comes to life ----------
      { const { x, z0, z1, top, w } = RAIL, s = S[at(1258)], open = s.a + 4.5; box(IRON, w, 2, z1 - z0, x, top - 2, (z0 + z1) / 2); for (const sd of [-1, 1]) box(BRICK, 0.6, 1.2, z1 - z0, x + sd * (w / 2 - 0.3), top, (z0 + z1) / 2);
        for (let z = z0 + 3; z < z1; z += 14) if (Math.abs(z - s.z) > open + 3) box(BRICK, w - 1, top - 2 + FOOT, 6, x, -FOOT, z); for (const sd of [-1, 1]) box(BRICK, w, top - 2 + FOOT, 5, x, -FOOT, s.z + sd * (open + 2.5));
        sign('VIADUC', x, top + 5, s.z - 30); box(0x23282a, 2.8, 3.6, 10, x, top + 0.6, s.z + 6); for (let k = 0; k < 6; k++) box(WOOD, 2.8, 3, 8, x, top + 0.6, s.z - 5 - k * 9); }

      // ---------- landmarks the plan names without a volume ----------
      { const s = S[N - 30], G = marker(h, s), m = paint(STONE), L = s.a + 0.8; for (const sd of [-1, 1]) h.pose('boxMesh', m, G, [sd * (L + 2), 5.5, 0], 4, 17, 4); h.pose('boxMesh', m, G, [0, 11.5, 0], 2 * L + 8, 4, 4); sign('PORTAIL DU MARCHÉ', s.x, s.y + 14, s.z); } // the gate, 9.5 m clear, 60 m before the line: behind the grid, it leaves the view of the start free
      for (const [label, x, z] of [['GRUE', 1245, 424], ['GRUE', 1012, 560]]) { box(IRON, 6, 24, 6, x, 3, z); box(IRON, x > 1100 ? 3 : 26, 2.5, x > 1100 ? 26 : 3, x + (x > 1100 ? 0 : 13), 24, z + (x > 1100 ? 13 : 0)); sign(label, x, 28, z); } // the arm hangs over the basin, never over the road
      for (const [label, x, z, l, w, ht, ry] of [['NAVIRE', 1130, 500, 80, 13, 9, 0.1], ['NAVIRE', 1330, 590, 90, 14, 10, -0.5], ['BARGE', 760, 850, 28, 7, 3, 0.1], ['BARGE', 520, 830, 28, 7, 3, -0.1], ['BARGE', 180, 865, 28, 7, 3, 0.05]]) block(h, label, WOOD, l, ht, w, x, -1, z, ry);
      for (const sd of [-1, 1]) { box(STONE, 16, 62, 16, -380, -5, 864 + sd * 36); box(IRON, 5, 4, 60, -380, 9, 864 + sd * 72); } box(IRON, 5, 4, 60, -380, 9, 864); box(IRON, 5, 4, 60, -380, 40, 864); sign('TOWER BRIDGE', -380, 58, 864); // ahead of the car all along the river
      for (let k = 0; k < 15; k++) { const q = Math.sin(k * 12.9898) * 43758.5453 % 1, x = -400 + k * 155; box(SOOT, 120, 14 + Math.abs(q) * 14, 40, x, 0, 1015); if (k % 3 === 1) round(SOOT, 3.5, 52, x + 30, 0, 1050, 2.4); } // the south bank
      for (const [x, z] of [[-330, -560], [180, -590], [560, -560], [900, -620], [1240, -590], [1780, -420], [1880, 60], [1840, 420], [-420, 160]]) round(SOOT, 4.5, 58, x, 0, z, 3); // chimneys all round the horizon

      // ---------- gas lamps: they mark both edges, close together where the road runs in the open along the river ----------
      const lamps = []; for (let m = 20; m < 4990; m += m > 3400 && m < 4230 ? 22 : 44) for (const sd of [-1, 1]) { const s = S[at(m)], [x, z] = edgePt(s, sd, s.a + 0.9); lamps.push([x, s.y, z]); }
      const post = new THREE.BoxGeometry(0.28, 6, 0.28).translate(0, 2.5, 0), head = new THREE.BoxGeometry(0.7, 0.9, 0.7).translate(0, 5.7, 0); inst(h, post, paint(0x20262a), lamps); inst(h, head, h.mat('paint', { c: 0xffcf8a, emis: 1 }), lamps);
      h.scene.userData.skin = {}; // read by pages/gallery.html once the shapes exist
      return () => { };
    }
  });
})();
