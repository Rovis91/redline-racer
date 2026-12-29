// Scenery placement for "roomba" (Roomba Rush): the villa of 1973 on two floors, room by room. The shapes are in shapes-roomba*.js, the materials in skin-roomba.js.
// The tables are the architect's plan, in metres of the villa: x to the east, z to the north, y up. K turns them into metres of the game (x, y, -z), like the control points of the layout (maps.js).
(function () {
  const K = 20, UP = 2.7, SLAB = 0.24, ROOF = 5.35, PIT = [4.5, 2.8, 10.85, 7.6, -0.36]; // K: scale of the villa; UP: upper floor, SLAB: its thickness; PIT: x0, z0, x1, z1 and altitude of the sunken lounge
  // The pieces of furniture and the room each may take: [shape, x, z, y of the foot, width along x, depth along z, height, quarter turns (0: its front looks south, 1 east, 2 north, 3 west), 1 = round, ...settings of the shape after w, h, d].
  // No shape: the piece is drawn with its neighbour (ON), the room stays reserved. The three pieces the road climbs on are here too: the road passes above them
  const FURNITURE = [
    ['coffeeTable', 8.35, 4.65, -0.36, 1.6, 1, 0.48, 0, 1], ['sofa', 4.95, 5.35, -0.36, 0.9, 3.8, 0.72, 1, 0], ['sofa', 7.65, 7.24, -0.36, 4.5, 0.72, 0.72, 0, 0], ['sofa', 10.45, 4.25, -0.36, 0.78, 2.3, 0.72, 3, 0], ['sofa', 10.37, 6.15, -0.36, 0.88, 1.3, 0.44, 3, 0, undefined, undefined, 0],
    ['console', 11.35, 3.75, 0, 0.65, 2.4, 0.84, 3, 0], ['plant', 3.3, 3.5, 0, 0.75, 0.75, 1.3, 0, 1], ['', 15, 6.15, 0.69, 3.4, 1.75, 0.09, 0, 0], ['', 13.62, 5.36, 0, 0.08, 0.08, 0.69, 0, 1], ['', 13.62, 6.94, 0, 0.08, 0.08, 0.69, 0, 1], ['', 16.25, 5.36, 0, 0.08, 0.08, 0.69, 0, 1], ['', 16.25, 6.94, 0, 0.08, 0.08, 0.69, 0, 1],
    ...[13.75, 14.55, 15.35, 16.05].flatMap((x, i) => [['tulip', x, 4.93, 0, 0.6, 0.6, 0.92, 2, 0, i & 1 ? 0x78852e : 0xe96a19], ['tulip', x, 7.37, 0, 0.6, 0.6, 0.92, 0, 0, i & 1 ? 0xe96a19 : 0x78852e]]),
    ['sideboard', 14.7, 0.75, 0, 3.6, 0.55, 0.86, 2, 0], ['island', 15.3, 10.95, 0, 2.15, 0.93, 0.9, 0, 0], ['counter', 15.4, 13.25, 0, 3.4, 0.5, 0.9, 0, 0, 'sink'], ['counter', 12.33, 10.8, 0, 0.66, 2.5, 0.9, 1, 0, 'hob'], ['fridge', 17.95, 13.06, 0, 0.9, 0.75, 2, 0, 0],
    ['wardrobe', 4.38, 9.47, 0, 1.6, 0.55, 1.9, 2, 0, 3], ['toilet', 6.27, 9.45, 0, 0.65, 0.7, 0.84, 2, 0], ['desk', 5.45, 12.8, 0, 2, 1, 0.76, 2, 0], ['armchair', 5.45, 13.8, 0, 0.7, 0.7, 1, 0, 0], ['shelves', 5.4, 15.65, 0, 3.4, 0.5, 2.1, 0, 0],
    ['console', 11.55, 14.75, 0, 0.6, 1.5, 0.9, 3, 0], ['shelves', 17.95, 15.5, 0, 0.85, 0.9, 2, 0, 0], ['washer', 12.55, 15.05, 0, 0.9, 1.5, 0.92, 1, 0],
    ['bed', 14.8, 13.4, UP, 2.55, 2.55, 0.42, 0, 1], ['nightstand', 16.15, 14.75, UP, 0.65, 0.65, 0.5, 3, 1], ['armchair', 13.45, 11.5, UP, 0.8, 0.8, 0.9, 1.6, 0], ['bath', 11.15, 15.5, UP, 2.55, 0.82, 0.6, 0, 0], ['vanity', 12.35, 12.98, UP, 0.65, 0.72, 0.8, 3, 0], ['toilet', 10.05, 14.5, UP, 0.65, 0.65, 0.8, 1, 0],
    ['wardrobe', 9.94, 11.6, UP, 0.55, 0.95, 2, 1, 0, 2, 0xd8a523], ['wardrobe', 12.45, 11.6, UP, 0.55, 1.3, 2, 3, 0, 2, 0xe96a19], ['billiard', 5.8, 12.35, UP, 2.1, 1.15, 0.8, 0, 0], ['sofa', 4, 12.4, UP, 0.95, 1.8, 0.7, 1, 0, 0x792d3c, 0x8a3a44], ['hifi', 5.5, 11.1, UP, 1.95, 0.65, 0.9, 2, 0],
    ['bench', 5.7, 14.65, UP, 2.6, 1.3, 0.37, 0, 0], ['bar', 8.95, 14.95, UP, 0.6, 1.25, 0.9, 3, 0]];
  // what stands on the furniture, hangs from the ceiling or on a wall, clear of the road: [shape, x, z, y, quarter turns, ...settings]
  const ON = [
    ['tray', 8.35, 4.65, 0.12, 0.3], ['diningTable', 15, 6.15, 0, 0], ['tableware', 15, 6.15, 0.78, 0], ['onSideboard', 14.7, 0.75, 0.86, 2], ['onIsland', 15.3, 10.95, 0.9, 0],
    // lamps: under the roof, then under the slab
    ...[[8.35, 4.65, 2.3], [7.7, 5.1, 1.7], [9, 4.95, 1.35], [7.95, 3.95, 1.2], [8.85, 4.1, 1.9]].map(([x, z, l]) => ['globe', x, z, ROOF - 0.2, 0, l, 0.24]), ['shades', 15, 6.15, ROOF - 0.2, 0, 3, 0.95, 3.35, 0xe96a19, 0.34], ['shades', 15.3, 10.95, UP - SLAB, 0, 3, 0.7, 0.72, 0xe96a19, 0.2], ['shades', 5.8, 12.35, ROOF - 0.2, 0, 3, 0.68, 0.85, 0x78852e, 0.26],
    ...[4.7, 7.3, 9.9, 12.5, 15.1, 17.7].map(x => ['globe', x, 9.3, ROOF - 0.2, 0, 0.75, 0.15]), ...[[9.7, 9.9], [9.7, 12.3], [9.7, 14.6]].map(([x, z]) => ['globe', x, z, UP - SLAB, 0, 0.45, 0.14]), ['globe', 11.2, 11.6, ROOF - 0.2, 0, 0.7, 0.13], ['globe', 14.8, 13.4, ROOF - 0.2, 0, 1.1, 0.26], ['globe', 1.7, 14.4, ROOF - 0.2, 0, 0.5, 0.2], ['globe', 20.3, 14.4, ROOF - 0.2, 0, 0.5, 0.2],
    ...[10.5, 12.6, 14.7].flatMap(z => [['sconce', 18.67, z, 1.8, 1], ['sconce', 3.33, z, 1.8, 3]]), ['sconce', 13.05, 10.63, 4.5, 0], ['sconce', 17.6, 10.76, 4.5, 2], ['sconce', 9.34, 10.63, 4.5, 0], ['sconce', 12.4, 10.63, 4.5, 0],
    // walls
    ['clock', 5.1, 10.62, 4.55, 0, 0.55], ['print', 1.7, 15.9, 4.15, 0, 1.7, 1.25, 1], ['print', 20.3, 15.9, 4.15, 0, 1.7, 1.25, 0], ['print', 5.6, 8.93, 1.55, 0, 1.6, 1.1, 0], ['print', 16.72, 12, 4.35, 3, 1.3, 1, 5], ['print', 14.8, 15.9, 4.35, 0, 1.8, 1, 4], ['print', 12.87, 12.1, 4.4, 1, 0.9, 1.1, 1],
    ['print', 5.7, 15.9, 4.3, 0, 2, 1.1, 2], ['print', 7.6, 15.9, 4.3, 0, 1, 1.1, 3], ['print', 3.47, 12.4, 4.4, 1, 1.5, 1, 0], ['print', 9.53, 13.2, 4.4, 3, 1.4, 1.05, 4], ['print', 9.67, 13.4, 4.4, 1, 0.8, 0.9, 3], ['print', 7.47, 11.6, 1.5, 1, 0.9, 1.1, 2], ['print', 7.47, 14.4, 1.5, 1, 1.4, 1.1, 1], ['print', 11.93, 12.6, 1.5, 3, 1.2, 1, 5],
    // the bay
    ...[[0.62, 0], [5.5, 1], [11, 0], [16.5, 1], [21.38, 0]].map(([x, c]) => ['curtain', x, 0.22, 0, 0, 1, 4.95, c ? 0xd8a523 : 0xe96a19]),
    // the garden
    ...[-6, 1, 8, 15, 22, 29].map(x => ['hedge', x + 0.5, -11, -0.5, 0, 6.4, 1.3, 1.2]), ['pine', -3, -16, -0.5, 0, 8, 0], ['pine', 5.5, -19, -0.5, 1, 9.5, 1], ['pine', 12, -15, -0.5, 2, 7, 2], ['pine', 18.5, -20, -0.5, 3, 10, 3], ['pine', 26, -15, -0.5, 0.5, 8, 4], ['pine', 34, -22, -0.5, 1.5, 10, 5], ['pine', -14, -23, -0.5, 2.5, 10, 6]];
  // [x0, z0, x1, z1, y of the foot, height, thickness, 1 = the front door]; the glazed south front is built apart
  const WALLS = [
    [22, 0, 22, 16, 0, 5.35, 0.18], [0, 0, 0, 16, 0, 5.35, 0.18], [0, 16, 8.7, 16, 0, 5.35, 0.18], [10.5, 16, 22, 16, 0, 5.35, 0.18], [8.7, 16, 10.5, 16, 0, 2.3, 0.12, 1], [8.7, 16, 10.5, 16, 2.3, 3.05, 0.18], [3.4, 9, 3.4, 16, 0, 2.55, 0.12],
    [3.4, 9, 7.4, 9, 0, 2.55, 0.12], [3.4, 11, 7.4, 11, 0, 2.55, 0.12], [7.4, 9, 7.4, 9.5, 0, 2.55, 0.12], [7.4, 10.6, 7.4, 12.2, 0, 2.55, 0.12], [7.4, 13.2, 7.4, 16, 0, 2.55, 0.12], [5.3, 9, 5.3, 10.15, 0, 2.55, 0.12],
    [12, 9.1, 12, 10.15, 0, 2.55, 0.12], [12, 11.55, 12, 13.5, 0, 2.55, 0.12], [18.6, 10.55, 18.6, 13.5, 0, 2.55, 0.12], [12, 13.5, 12.5, 13.5, 0, 2.55, 0.12], [13.6, 13.5, 15.2, 13.5, 0, 2.55, 0.12], [16.4, 13.5, 18.6, 13.5, 0, 2.55, 0.12],
    [14.6, 13.5, 14.6, 16, 0, 2.55, 0.12], [12, 13.5, 12, 16, 0, 2.55, 0.12], [18.6, 13.5, 18.6, 16, 0, 2.55, 0.12], [3.4, 10.7, 6.75, 10.7, 2.7, 2.65, 0.12], [9.05, 10.7, 9.6, 10.7, 2.7, 2.65, 0.12], [9.6, 10.7, 9.6, 16, 2.7, 2.65, 0.12],
    [9.6, 10.7, 10.15, 10.7, 2.7, 2.65, 0.12], [11.85, 10.7, 12.8, 10.7, 2.7, 2.65, 0.12], [9.6, 12.5, 10, 12.5, 2.7, 2.65, 0.12], [11.8, 12.5, 12.8, 12.5, 2.7, 2.65, 0.12], [12.8, 10.7, 14.35, 10.7, 2.7, 2.65, 0.12],
    [16.35, 10.7, 16.8, 10.7, 2.7, 2.65, 0.12], [16.8, 10.7, 16.8, 16, 2.7, 2.65, 0.12], [12.8, 10.7, 12.8, 13.25, 2.7, 2.65, 0.12], [12.8, 14.95, 12.8, 16, 2.7, 2.65, 0.12]];
  // the rooms: [altitude, x0, z0, x1, z1, floor and its tint, walls and their tint]
  const T = 0xf0e2c6, W = 0xffffff, SALON = ['carpet', 0xe9d6ac, 'paperSalon', W], TABLE = ['parquet', 0xc99a5c, 'paperTable', W], KITCHEN = ['lino', 0xd6cf9c, 'paperTiles', W], HALL = ['stone', 0xd9c49c, 'wood', 0xa06a40], STAIR = ['stone', 0xe6d3ac, 'matter', T], STUDY = ['carpet', 0x9a4438, 'wood', 0x8a5a38], WET = ['mosaic', 0xb9b87a, 'mosaic', 0xe8d8a8], GALLERY = ['parquet', 0xb98450, 'wood', 0xa06a40];
  const FLOORS = [
    [0, 3.4, 0, 12, 2.8, ...SALON], [0, 3.4, 7.6, 12, 9, ...SALON], [0, 3.4, 2.8, 4.5, 7.6, ...SALON], [0, 10.85, 2.8, 12, 7.6, ...SALON], [-0.36, 4.5, 2.8, 10.85, 7.6, 'carpet', 0xe07a34, 'paperSalon', W], [0, 12, 0, 18.6, 8.8, ...TABLE],
    [0, 12, 8.8, 18.6, 13.5, ...KITCHEN], [0, 14.6, 13.5, 18.6, 16, ...KITCHEN], [0, 12, 13.5, 14.6, 16, ...KITCHEN], [0, 7.4, 9, 12, 16, ...HALL], [0, 3.4, 11, 7.4, 16, ...STUDY], [0, 3.4, 9, 7.4, 11, ...WET],
    [0, 0, 4.2, 3.4, 16, ...STAIR], [0, 18.6, 4.2, 22, 16, ...STAIR], [0, 0, 0, 3.4, 4.2, ...STAIR], [0, 18.6, 0, 22, 4.2, ...STAIR], [2.7, 3.4, 9, 18.6, 10.7, ...GALLERY], [2.7, 3.4, 10.7, 9.6, 16, 'carpet', 0x94a04c, 'wood', 0xa8703c],
    [2.7, 9.6, 10.7, 12.8, 12.5, 'carpet', 0xd2b070, 'matter', 0xe2c88c], [2.7, 9.6, 12.5, 12.8, 16, ...WET], [2.7, 12.8, 10.7, 16.8, 16, 'carpet', 0xb8505a, 'paperSuite', W], [2.7, 16.8, 10.7, 18.6, 16, ...GALLERY], [2.7, 0, 14.3, 3.4, 16, ...GALLERY],
    [2.7, 18.6, 14.3, 22, 16, ...GALLERY]];

  window.VILLA_ROOMBA = { K, FURNITURE, WALLS, FLOORS, PIT }; // read by tests/test-roomba.js
  Object.assign(SCENERY, {
    roomba(h) {
      const { THREE, S, N } = h, { C, kit } = ROOMBA, SKIN = SKIN_ROOMBA(h), made = new Map(); h.scene.userData.skin = SKIN;
      h.scene.traverse(o => { if (o.material && o.material.userData.label === 'signRoomba') o.material.userData.retroRefl = 0; }); // printed cards, not reflectors: no headlights here, they would stay dark
      const lay = (o, x, y, z, turn = 0, name, shade = 1) => { for (const [zn, g] of Object.entries(o)) { if (name) Object.assign(g.userData, { shape: name, zone: zn }); const m = new THREE.Mesh(g, SKIN[zn]); m.position.set(x * K, y * K, -z * K); m.rotation.y = turn * Math.PI / 2; m.castShadow = !!shade && !!g.userData.shadows; m.receiveShadow = zn !== 'lit'; h.scene.add(m); } };
      const put = (shape, x, z, y, turn, ...a) => { const name = shape + 'Roomba', key = name + JSON.stringify(a); if (!made.has(key)) made.set(key, SHAPES[name](...a)); lay(made.get(key), x, y, z, turn, name); };

      // ---------- floors, ceilings, slab ----------
      const SINK = 0.006, flat = kit({ dim: 1 }), low = kit({ foot: 0.3, dim: 0.7 }), up = kit({ foot: 0.3, dim: 0.7 }), bay = kit({ dim: 1 }); // the floors lie 12 cm of the game under the road: no flicker between the two. low, up: what stands on each floor, its shade starts from there
      const level = (z, c, y, x0, z0, x1, z1, down) => down ? flat.quad(z, c, [x0, y, -z0], [x0, y, -z1], [x1, y, -z1], [x1, y, -z0]) : flat.quad(z, c, [x0, y, -z0], [x1, y, -z0], [x1, y, -z1], [x0, y, -z1]);
      for (const [y, x0, z0, x1, z1, zone, c] of FLOORS) { level(zone, c, y - SINK, x0, z0, x1, z1); if (y > 0) { level('ceiling', C.white, UP - SLAB, x0, z0, x1, z1, 1); flat.box('wood', C.walnut, x1 - x0, SLAB - 0.03, z1 - z0, (x0 + x1) / 2, UP - SLAB + 0.01, -(z0 + z1) / 2); } }
      flat.box('matter', C.orange, 15.2, 0.05, 0.03, 11, UP - 0.12, -8.985); // the edge of the gallery
      const [px0, pz0, px1, pz1, py] = PIT; for (const [a, b, c, d] of [[px0, pz0, px0, pz1], [px0, pz1, px1, pz1], [px1, pz1, px1, pz0], [px1, pz0, px0, pz0]]) flat.quad('carpet', 0xb85a24, [a, py, -b], [c, py, -d], [c, -SINK, -d], [a, -SINK, -b]);
      level('wood', 0xb07a4c, ROOF, 0, 0, 22, 16, 1); for (let x = 1.375; x < 22; x += 1.375) flat.box('wood', C.walnut, 0.12, 0.2, 16, x, ROOF - 0.2, -8); // the roof only faces down and casts no shadow: the sun of the afternoon still reaches the rooms

      // ---------- walls: each face takes the paper of the room it looks into, a skirting board, a moulding ----------
      const roomAt = (x, z, y) => FLOORS.find(([f, x0, z0, x1, z1]) => (y > UP - 0.1 ? f > 1 : f < 1) && x > x0 && x < x1 && z > z0 && z < z1), cutX = [...new Set(FLOORS.flatMap(f => [f[1], f[3]]))], cutZ = [...new Set(FLOORS.flatMap(f => [f[2], f[4]]))];
      const face = (k, zone, c, along, a, b, at, sd, y0, y1, out = 0) => { const p = (t, y) => along ? [t, y, -(at + sd * out)] : [at + sd * out, y, -t], flip = along ? sd > 0 : sd < 0; flip ? k.quad(zone, c, p(b, y0), p(a, y0), p(a, y1), p(b, y1)) : k.quad(zone, c, p(a, y0), p(b, y0), p(b, y1), p(a, y1)); };
      for (const [x0, z0, x1, z1, y, ht, t, door] of WALLS) { const along = z0 === z1, A = along ? x0 : z0, B = along ? x1 : z1, mid = along ? z0 : x0, cuts = [A, ...(along ? cutX : cutZ).filter(q => q > A && q < B).sort((p, q) => p - q), B], top = y + ht;
        for (const sd of [-1, 1]) for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, side = mid + sd * 0.3, look = q => roomAt(along ? m : side, along ? side : m, q), at = mid + sd * t / 2, g = look(0), u = look(UP); if (!g && !u) continue;
          for (const [r, lo, hi, k, f] of [...(g && y < 2 ? [[g, 0, u ? Math.min(top, UP - SLAB) : top, low, 0]] : []), ...(u && top > 3 ? [[u, Math.max(y, UP), top, up, UP]] : [])]) { const [zone, c] = door ? ['wood', C.burnt] : [r[7], r[8]]; if (hi - lo < 0.1) continue;
            face(k, zone, c, along, a, b, at, sd, lo - f, Math.min(lo + 0.35, hi) - f); face(k, zone, c, along, a, b, at, sd, Math.min(lo + 0.35, hi) - f, hi - f); if (door) continue;
            for (const [h0, h1, o, q] of [[0, 0.13, 0.02, C.dark], [hi - lo - 0.07, hi - lo, 0.02, C.walnut]]) { face(k, 'wood', q, along, a, b, at, sd, lo - f + h0, lo - f + h1, o); const e = [at, at + sd * o].sort((p, q) => p - q); if (h0 === 0) along ? k.quad('wood', q, [a, h1, -e[0]], [b, h1, -e[0]], [b, h1, -e[1]], [a, h1, -e[1]]) : k.quad('wood', q, [e[0], h1, -a], [e[1], h1, -a], [e[1], h1, -b], [e[0], h1, -b]); } } }
        if (t < 0.15 && !door) { const k = y ? up : low; for (const e of [A, B]) k.box('wood', C.walnut, along ? 0.09 : t + 0.05, ht, along ? t + 0.05 : 0.09, along ? e : mid, 0, -(along ? mid : e)); } } // jambs
      flat.box('chrome', C.white, 0.05, 0.4, 0.06, 9.5, 0.95, -15.9); // the handle of the front door

      // ---------- the bay window, the balustrades, the stairs for people ----------
      bay.box('wood', C.walnut, 22, 0.62, 0.2, 11, -0.4, 0); bay.box('wood', C.walnut, 22, 0.35, 0.2, 11, ROOF - 0.35, 0); bay.box('wood', C.walnut, 22, 0.1, 0.14, 11, UP - 0.1, 0); for (let x = 0; x <= 22; x += 2.75) bay.box('wood', C.walnut, 0.14, ROOF, 0.16, x, 0, 0);
      const rail = (x0, z0, x1, z1, y0 = 0, y1 = 0) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2), P = (t, y) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + y, -(z0 + (z1 - z0) * t)]; up.tube('wood', C.walnut, [P(0, 0.9), P(1, 0.9)], 0.04, 6); up.tube('chrome', C.white, [P(0, 0.14), P(1, 0.14)], 0.016, 4); for (let i = 0; i <= n; i++) up.tube('chrome', C.white, [P(i / n, -0.1), P(i / n, 0.9)], 0.02, 5);
        for (let i = 0; i < n; i++) { const a = (i + 0.08) / n, b = (i + 0.92) / n; for (const s of [0, 1]) { const q = [P(a, 0.2), P(b, 0.2), P(b, 0.8), P(a, 0.8)]; if (s) q.reverse(); up.quad('glass', C.amber, ...q); } } }; // smoked panes
      rail(3.4, 9.03, 18.6, 9.03); rail(3.43, 9, 3.43, 14); rail(18.57, 9, 18.57, 14);
      for (const [x, w] of [[19.45, 1.3], [2.45, 1.25]]) for (let i = 0; i < 16; i++) { const r = UP / 17, z = -(10.115 + 0.27 * i); low.box('stone', C.cream, w, r * (i + 1) - 0.05, 0.27, x, 0, z); low.box('carpet', i & 1 ? C.burnt : C.orange, w, 0.05, 0.3, x, r * (i + 1) - 0.05, z + 0.01); }

      // ---------- the painted bands of the two stairwells: they climb along the wall with the road ----------
      for (const [wall, sd] of [[22 - 0.09, -1], [0.09, 1]]) { const run = S.filter(s => Math.abs(s.x / K - wall) < 1.7 && -s.z / K > 1 && -s.z / K < 15.8).sort((a, b) => b.z - a.z); run.unshift({ y: run[0].y, z: -0.2 * K }); run.push({ y: run[run.length - 1].y, z: -15.9 * K });
        for (let i = 0; i < run.length - 1; i++) { const [p, q] = [run[i], run[i + 1]]; [[0.5, C.burnt], [0.72, C.orange], [0.94, C.mustard]].forEach(([o, c]) => { const P = (s, d) => [wall + sd * 0.006, s.y / K + o + d, s.z / K], f = [P(p, 0), P(q, 0), P(q, 0.17), P(p, 0.17)]; flat.quad('matter', c, ...(sd > 0 ? f : [f[1], f[0], f[3], f[2]])); }); } }

      // ---------- the garden: a terrace, a pool, the lawn ----------
      flat.box('stone', 0xd8c8a4, 26, 0.1, 4.5, 11, -0.5, 2.3); level('grass', C.white, -0.45, -160, -160, 180, -4.5); flat.plate('stone', C.ivory, ROOMBA.oval(9.4, 3.9, 30, 2.6).map(([x, z]) => [x, z]), 0.05, -0.45); lay(flat.done(), 0, 0, 0, 0, '', 0); lay(low.done(), 0, 0, 0, 0, '', 0); lay(up.done(), 0, UP, 0, 0, '', 0); lay(bay.done(), 0, 0, 0); // the walls cast no shadow: only the furniture and the frame of the bay draw on the floor
      const pool = kit({ dim: 1 }); pool.plate('matter', 0x4fa8a4, ROOMBA.oval(8.6, 3.1, 30, 2.6), 0.02, 0); lay(pool.done(), 8, -0.4, -7);

      // ---------- furniture ----------
      for (const [shape, x, z, y, w, d, ht, turn, , ...a] of FURNITURE) if (shape) Math.round(turn) & 1 ? put(shape, x, z, y, turn, d, ht, w, ...a) : put(shape, x, z, y, turn, w, ht, d, ...a);
      for (const [shape, x, z, y, turn, ...a] of ON) put(shape, x, z, y, turn, ...a);

      // ---------- under the road ----------
      // a short ramp and what it climbs on is a wedge down to the floor; the two long ramps are a deck 2 m thick, the rooms stay open under them
      const floorAt = s => { const x = s.x / K, z = -s.z / K, y = s.y / K; return y > UP - 0.02 ? UP : x > px0 && x < px1 && z > pz0 && z < pz1 ? py : 0; };
      const foot = s => Math.min(-0.1, Math.max(-2, floorAt(s) * K - s.y)), under = s => s.y / K > UP - 0.02 || s.y / K < 0.12 ? Math.min(-0.1, floorAt(s) * K - s.y) : foot(s), side = h.mat('woodRoomba', { c: C.walnut, side: THREE.DoubleSide });
      for (const sd of [-1, 1]) h.ribbon(0, N, s => sd * s.a, -0.02, s => sd * s.a, under, side); h.ribbon(0, N, s => -s.a, under, s => s.a, under, side);
    },
  });
})();
