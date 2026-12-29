// Scenery placement for "roomba" (Roomba Rush), the playable blockout: the villa on two floors, its walls, then every piece of furniture as a plain box at its final size with its name above it. Phase 3 fills each footprint.
// The tables are the architect's plan, in metres of the villa: x to the east, z to the north, y up. K turns them into metres of the game (x, y, -z), like the control points of the layout (maps.js).
(function () {
  const K = 20, UP = 2.7, ROOF = 5.35, PIT = [4.5, 2.8, 10.85, 7.6, -0.36]; // K: scale of the villa; UP: upper floor; PIT: x0, z0, x1, z1 and altitude of the sunken lounge
  const COLOURS = { ORANGE: 0xe96a19, GREEN: 0x78852e, MUSTARD: 0xd8a523, WALNUT: 0x613b28 };
  // [name, x, z, y of the foot, width along x, depth along z, height, colour, 1 = round]. The three pieces the road climbs on are here too: the road passes above them
  const FURNITURE = [
    ['TABLE BASSE', 8.35, 4.65, -0.36, 1.6, 1, 0.48, 'ORANGE', 1], ['BANQUETTE OUEST', 4.95, 5.35, -0.36, 0.9, 3.8, 0.46, 'ORANGE', 0], ['BANQUETTE NORD', 7.65, 7.24, -0.36, 4.5, 0.72, 0.46, 'ORANGE', 0],
    ['BANQUETTE EST', 10.45, 4.25, -0.36, 0.78, 2.3, 0.46, 'ORANGE', 0], ['', 10.37, 6.15, -0.36, 0.88, 1.3, 0.44, 'ORANGE', 0], ['CONSOLE', 11.35, 3.75, 0, 0.65, 2.4, 0.84, 'ORANGE', 0],
    ['PLANTE', 3.3, 3.5, 0, 0.75, 0.75, 1.3, 'ORANGE', 1], ['TABLE', 15, 6.15, 0.69, 3.4, 1.75, 0.09, 'MUSTARD', 0], ['', 13.62, 5.36, 0, 0.08, 0.08, 0.69, 'MUSTARD', 1], ['', 13.62, 6.94, 0, 0.08, 0.08, 0.69, 'MUSTARD', 1],
    ['', 16.25, 5.36, 0, 0.08, 0.08, 0.69, 'MUSTARD', 1], ['', 16.25, 6.94, 0, 0.08, 0.08, 0.69, 'MUSTARD', 1], ['CHAISES', 13.75, 4.93, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0], ['', 14.55, 4.93, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0],
    ['', 15.35, 4.93, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0], ['', 16.05, 4.93, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0], ['CHAISES', 13.75, 7.37, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0], ['', 14.55, 7.37, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0],
    ['', 15.35, 7.37, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0], ['', 16.05, 7.37, 0, 0.6, 0.6, 0.92, 'MUSTARD', 0], ['BUFFET', 14.7, 0.75, 0, 3.6, 0.55, 0.86, 'MUSTARD', 0], ['ÎLOT', 15.3, 10.95, 0, 2.15, 0.93, 0.9, 'GREEN', 0],
    ['ÉVIER', 15.4, 13.25, 0, 3.4, 0.5, 0.9, 'GREEN', 0], ['CUISSON', 12.33, 10.8, 0, 0.66, 2.5, 0.9, 'GREEN', 0], ['FRIGO', 17.95, 13.06, 0, 0.9, 0.75, 2, 'GREEN', 0], ['', 4.38, 9.47, 0, 1.6, 0.55, 1.9, 'WALNUT', 0],
    ['', 6.27, 9.45, 0, 0.65, 0.7, 0.84, 'WALNUT', 0], ['BUREAU', 5.45, 12.8, 0, 2, 1, 0.76, 'WALNUT', 0], ['', 5.45, 13.8, 0, 0.7, 0.7, 1, 'WALNUT', 0], ['BIBLIOTHÈQUE', 5.4, 15.65, 0, 3.4, 0.5, 2.1, 'WALNUT', 0],
    ['', 11.55, 14.75, 0, 0.6, 1.5, 0.9, 'WALNUT', 0], ['', 17.95, 15.5, 0, 0.85, 0.9, 2, 'WALNUT', 0], ['', 12.55, 15.05, 0, 0.9, 1.5, 0.92, 'WALNUT', 0], ['', 14.8, 13.4, 2.7, 2.55, 2.55, 0.42, 'ORANGE', 1],
    ['CHEVET', 16.15, 14.75, 2.7, 0.65, 0.65, 0.5, 'ORANGE', 1], ['FAUTEUIL', 13.45, 11.5, 2.7, 0.8, 0.8, 0.9, 'ORANGE', 0], ['BAIGNOIRE', 11.15, 15.5, 2.7, 2.55, 0.82, 0.6, 'GREEN', 0],
    ['VASQUE', 12.35, 12.98, 2.7, 0.65, 0.72, 0.8, 'GREEN', 0], ['WC', 10.05, 14.5, 2.7, 0.65, 0.65, 0.8, 'GREEN', 0], ['PENDERIE', 9.94, 11.6, 2.7, 0.55, 0.95, 2, 'GREEN', 0], ['PLACARD', 12.45, 11.6, 2.7, 0.55, 1.3, 2, 'GREEN', 0],
    ['BILLARD', 5.8, 12.35, 2.7, 2.1, 1.15, 0.8, 'WALNUT', 0], ['BANQUETTE', 4, 12.4, 2.7, 0.95, 1.8, 0.7, 'WALNUT', 0], ['HI-FI', 5.5, 11.1, 2.7, 1.95, 0.65, 0.9, 'WALNUT', 0], ['', 5.7, 14.65, 2.7, 2.6, 1.3, 0.37, 'WALNUT', 0],
    ['BAR', 8.95, 14.95, 2.7, 0.6, 1.25, 0.9, 'WALNUT', 0]];
  // [x0, z0, x1, z1, y of the foot, height, thickness]; the glazed south front is built apart
  const WALLS = [
    [22, 0, 22, 16, 0, 5.35, 0.18], [0, 0, 0, 16, 0, 5.35, 0.18], [0, 16, 8.7, 16, 0, 5.35, 0.18], [10.5, 16, 22, 16, 0, 5.35, 0.18], [8.7, 16, 10.5, 16, 0, 2.3, 0.12], [8.7, 16, 10.5, 16, 2.3, 3.05, 0.18], [3.4, 9, 3.4, 16, 0, 2.55, 0.12],
    [3.4, 9, 7.4, 9, 0, 2.55, 0.12], [3.4, 11, 7.4, 11, 0, 2.55, 0.12], [7.4, 9, 7.4, 9.5, 0, 2.55, 0.12], [7.4, 10.6, 7.4, 12.2, 0, 2.55, 0.12], [7.4, 13.2, 7.4, 16, 0, 2.55, 0.12], [5.3, 9, 5.3, 10.15, 0, 2.55, 0.12],
    [12, 9.1, 12, 10.15, 0, 2.55, 0.12], [12, 11.55, 12, 13.5, 0, 2.55, 0.12], [18.6, 10.55, 18.6, 13.5, 0, 2.55, 0.12], [12, 13.5, 12.5, 13.5, 0, 2.55, 0.12], [13.6, 13.5, 15.2, 13.5, 0, 2.55, 0.12], [16.4, 13.5, 18.6, 13.5, 0, 2.55, 0.12],
    [14.6, 13.5, 14.6, 16, 0, 2.55, 0.12], [12, 13.5, 12, 16, 0, 2.55, 0.12], [18.6, 13.5, 18.6, 16, 0, 2.55, 0.12], [3.4, 10.7, 6.75, 10.7, 2.7, 2.65, 0.12], [9.05, 10.7, 9.6, 10.7, 2.7, 2.65, 0.12], [9.6, 10.7, 9.6, 16, 2.7, 2.65, 0.12],
    [9.6, 10.7, 10.15, 10.7, 2.7, 2.65, 0.12], [11.85, 10.7, 12.8, 10.7, 2.7, 2.65, 0.12], [9.6, 12.5, 10, 12.5, 2.7, 2.65, 0.12], [11.8, 12.5, 12.8, 12.5, 2.7, 2.65, 0.12], [12.8, 10.7, 14.35, 10.7, 2.7, 2.65, 0.12],
    [16.35, 10.7, 16.8, 10.7, 2.7, 2.65, 0.12], [16.8, 10.7, 16.8, 16, 2.7, 2.65, 0.12], [12.8, 10.7, 12.8, 13.25, 2.7, 2.65, 0.12], [12.8, 14.95, 12.8, 16, 2.7, 2.65, 0.12]];
  // [altitude, x0, z0, x1, z1, colour], room by room
  const FLOORS = [
    [0, 3.4, 0, 12, 2.8, 0xc26d33], [0, 3.4, 7.6, 12, 9, 0xc26d33], [0, 3.4, 2.8, 4.5, 7.6, 0xc26d33], [0, 10.85, 2.8, 12, 7.6, 0xc26d33], [-0.36, 4.5, 2.8, 10.85, 7.6, 0xe0a060], [0, 12, 0, 18.6, 8.8, 0xb5a24d],
    [0, 12, 8.8, 18.6, 13.5, 0x81954c], [0, 14.6, 13.5, 18.6, 16, 0x697749], [0, 12, 13.5, 14.6, 16, 0x697749], [0, 7.4, 9, 12, 16, 0xa09e83], [0, 3.4, 11, 7.4, 16, 0x786b4c], [0, 3.4, 9, 7.4, 11, 0x786b4c],
    [0, 0, 4.2, 3.4, 16, 0x808b80], [0, 18.6, 4.2, 22, 16, 0x808b80], [0, 0, 0, 3.4, 4.2, 0xa09e83], [0, 18.6, 0, 22, 4.2, 0xa09e83], [2.7, 3.4, 9, 18.6, 10.7, 0xa09e83], [2.7, 3.4, 10.7, 9.6, 16, 0x84729e],
    [2.7, 9.6, 10.7, 12.8, 12.5, 0x8e8b58], [2.7, 9.6, 12.5, 12.8, 16, 0x7c9fb8], [2.7, 12.8, 10.7, 16.8, 16, 0xb56e83], [2.7, 16.8, 10.7, 18.6, 16, 0xa09e83], [2.7, 0, 14.3, 3.4, 16, 0x808b80],
    [2.7, 18.6, 14.3, 22, 16, 0x808b80]];

  window.VILLA_ROOMBA = { K, FURNITURE, WALLS, FLOORS, PIT }; // read by tests/test-roomba.js
  Object.assign(SCENERY, {
    roomba(h) {
      const { THREE, S, N } = h, DS = { side: THREE.DoubleSide }, paint = (c, o) => h.mat('paint', { c, ...o }), CREAM = 0xf3e9d1;
      const plain = (m, x, z, y, w, d, ht) => h.pose('boxMesh', m, h.scene, [x * K, (y + ht / 2) * K, -z * K], w * K, ht * K, d * K); // same frame as the tables

      // ---------- floors, garden, roof ----------
      const SINK = 0.006; // the floors lie 12 cm of the game under the road: no flicker between the two
      for (const [y, x0, z0, x1, z1, c] of FLOORS) { const t = y ? 0.2 : 0.4; plain(paint(c), (x0 + x1) / 2, (z0 + z1) / 2, y - t - SINK, x1 - x0, z1 - z0, t); }
      const sheet = (c, y, turn, w, d) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), paint(c)); p.rotation.x = turn * Math.PI / 2; p.position.set(11 * K, y * K, -8 * K); h.scene.add(p); };
      sheet(0x8a9a58, -0.8, -1, 6000, 6000); sheet(CREAM, ROOF, 1, 22 * K, 16 * K); // the roof only faces down and casts no shadow: the sun of the afternoon still reaches the rooms

      // ---------- walls, bay window, balustrades, stairs for people ----------
      for (const [x0, z0, x1, z1, y, ht, t] of WALLS) plain(paint(t > 0.15 ? 0xe8dcc0 : y ? 0xd9b98a : 0xcfa878), (x0 + x1) / 2, (z0 + z1) / 2, y, Math.abs(x1 - x0) + t, Math.abs(z1 - z0) + t, ht);
      const walnut = paint(COLOURS.WALNUT), chrome = paint(0xc9c6bc); plain(walnut, 11, 0, -0.4, 22, 0.18, 0.6); plain(walnut, 11, 0, ROOF - 0.3, 22, 0.18, 0.3); for (let x = 0; x <= 22; x += 2.75) plain(walnut, x, 0, 0, 0.12, 0.12, ROOF);
      for (const [x0, z0, x1, z1] of [[3.4, 9, 18.6, 9], [3.4, 9, 3.4, 14], [18.6, 9, 18.6, 14]]) { const l = Math.max(x1 - x0, z1 - z0), n = Math.round(l / 1.2); for (const y of [0.4, 0.82]) plain(chrome, (x0 + x1) / 2, (z0 + z1) / 2, UP + y, x1 - x0 + 0.05, z1 - z0 + 0.05, 0.05); for (let i = 0; i <= n; i++) plain(chrome, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, UP - 0.1, 0.05, 0.05, 0.95); }
      for (const [x, w] of [[19.45, 1.3], [2.45, 1.25]]) for (let i = 0; i < 16; i++) plain(paint(0xb98a5e), x, 10.115 + 0.27 * i, 0, w, 0.27, UP / 17 * (i + 1));

      // ---------- furniture ----------
      for (const [label, x, z, y, w, d, ht, c, round] of FURNITURE) { const X = x * K, Z = -z * K, m = COLOURS[c];
        if (round) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 28), paint(m)); g.scale.set(w * K, ht * K, d * K); g.position.set(X, (y + ht / 2) * K, Z); h.scene.add(g); }
        if (!label) { if (!round) plain(paint(m), x, z, y, w, d, ht); continue; }
        let s = S[0], b = 1e9; for (const q of S) { const e = Math.hypot(q.x - X, q.z - Z) + 2 * Math.abs(q.y - y * K); if (e < b) { b = e; s = q; } } // the nearest road of the same floor: the name faces the car that arrives
        const tall = ht * K > 13, vx = tall ? s.x - X : -s.tx, vz = tall ? s.z - Z : -s.tz, turn = Math.abs(vx) > Math.abs(vz), ry = turn ? Math.sign(vx) * Math.PI / 2 : vz > 0 ? 0 : Math.PI, k = round ? 0.6 : 1; // what is too tall to show its top wears its name on the face that looks at the road
        const g = PLACERS.block(h, label, m, (turn ? d : w) * K * k, ht * K, (turn ? w : d) * K * k, X, y * K, Z, ry); if (tall && y < UP + 0.1 && label !== 'TABLE') g.children[1].position.set(0, 9, (turn ? w : d) * K / 2 + 0.3); }

      // ---------- under the road ----------
      // a short ramp and what it climbs on is a wedge down to the floor; the two long ramps are a deck 2 m thick, the rooms stay open under them
      const floorAt = s => { const x = s.x / K, z = -s.z / K, y = s.y / K; return y > UP - 0.02 ? UP : x > PIT[0] && x < PIT[2] && z > PIT[1] && z < PIT[3] ? PIT[4] : 0; };
      const foot = s => Math.min(-0.1, Math.max(-2, floorAt(s) * K - s.y)), low = s => s.y / K > UP - 0.02 || s.y / K < 0.12 ? Math.min(-0.1, floorAt(s) * K - s.y) : foot(s), side = paint(0xb98a5e, DS);
      for (const sd of [-1, 1]) h.ribbon(0, N, s => sd * s.a, -0.02, s => sd * s.a, low, side); h.ribbon(0, N, s => -s.a, low, s => s.a, low, side);
    },
  });
})();
