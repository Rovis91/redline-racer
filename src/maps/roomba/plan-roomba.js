// The architect's plan of "roomba" (Roomba Rush): rooms, walls, furniture, and what follows from them for the cars, the open floor and the solid boxes. No rendering here: read by the scenery, by tools/build-roomba-limits.js and by tests/test-roomba.js.
// The tables are in metres of the villa: x to the east, z to the north, y up. K turns them into metres of the game (x, y, -z), like the control points of the layout (maps.js).
(function (G) {
  const K = 20, UP = 2.7, SLAB = 0.24, ROOF = 5.35, WIDTH = 23.2, DEEP = 16, OVER = 19, PIT = [4.5, 2.8, 10.85, 7.6, -0.36], LIFT = 0.36; // K: scale of the villa; UP: upper floor, SLAB: its thickness; WIDTH: of the house; DEEP: of the ground floor; OVER: of the upper floor, which juts out to the north: the cars fly there and need the room to land; PIT: x0, z0, x1, z1 and altitude of the sunken lounge; LIFT: height of the dais and of the dance floor
  // The pieces of furniture and the room each may take: [shape, x, z, y of the foot, width along x, depth along z, height, quarter turns (0: its front looks south, 1 east, 2 north, 3 west), 1 = round, ...settings of the shape after w, h, d].
  // No shape: the piece is drawn with its neighbour (ON), the room stays reserved. The bed too, let into the dais: the road passes over it
  const FURNITURE = [
    ['coffeeTable', 8.35, 4.65, -0.36, 1.6, 1, 0.48, 0, 1], ['sofa', 4.95, 5.35, -0.36, 0.9, 3.8, 0.72, 1, 0], ['sofa', 7.65, 7.24, -0.36, 4.5, 0.72, 0.72, 0, 0], ['sofa', 10.45, 4.25, -0.36, 0.78, 2.3, 0.72, 3, 0],
    ['console', 12.55, 3.75, 0, 0.65, 2.4, 0.84, 3, 0], ['plant', 3.08, 3.82, 0, 0.75, 0.75, 1.3, 0, 1], ['', 16.2, 6.15, 0.69, 3.4, 1.75, 0.09, 0, 0], ['', 14.82, 5.36, 0, 0.08, 0.08, 0.69, 0, 1], ['', 14.82, 6.94, 0, 0.08, 0.08, 0.69, 0, 1], ['', 17.45, 5.36, 0, 0.08, 0.08, 0.69, 0, 1], ['', 17.45, 6.94, 0, 0.08, 0.08, 0.69, 0, 1],
    ...[14.95, 15.75, 16.55, 17.25].flatMap((x, i) => [['tulip', x, 4.93, 0, 0.6, 0.6, 0.92, 2, 0, i & 1 ? 0x78852e : 0xe96a19], ['tulip', x, 7.37, 0, 0.6, 0.6, 0.92, 0, 0, i & 1 ? 0xe96a19 : 0x78852e]]),
    ['sideboard', 15.9, 0.75, 0, 3.6, 0.55, 0.86, 2, 0], ['island', 16.5, 10.95, 0, 2.15, 0.93, 0.9, 0, 0], ['counter', 16.6, 13.25, 0, 3.4, 0.5, 0.9, 0, 0, 'sink'], ['counter', 13.53, 10.8, 0, 0.66, 2.5, 0.9, 1, 0, 'hob'], ['fridge', 19.15, 13.06, 0, 0.9, 0.75, 2, 0, 0],
    ['wardrobe', 4.38, 9.47, 0, 1.6, 0.55, 1.9, 2, 0, 3], ['toilet', 6.27, 9.45, 0, 0.65, 0.7, 0.84, 2, 0], ['desk', 5.45, 12.8, 0, 2, 1, 0.76, 2, 0], ['armchair', 5.45, 13.8, 0, 0.7, 0.7, 1, 0, 0], ['shelves', 5.4, 15.65, 0, 3.4, 0.5, 2.1, 0, 0],
    // the hall at the foot of the east ramp: everything stands back from the hairpin, against the window and the wall
    ['bench', 20.5, 0.72, 0, 1.7, 0.66, 0.4, 2, 0], ['catTree', 22.53, 0.82, 0, 1.1, 0.85, 1.86, 2, 0], ['jukebox', 22.79, 2.35, 0, 0.6, 1, 1.5, 3, 0], ['plant', 21.4, 6.5, 0, 0.7, 0.7, 1.2, 0, 1, 2], ['catBasket', 21.38, 8.1, 0, 0.72, 0.72, 0.28, 3, 1],
    ['console', 12.75, 14.75, 0, 0.6, 1.5, 0.9, 3, 0], ['shelves', 19.15, 15.5, 0, 0.85, 0.9, 2, 0, 0], ['washer', 13.75, 15.05, 0, 0.9, 1.5, 0.92, 1, 0],
    ['bed', 16, 16.4, UP + LIFT - 0.445, 2.55, 2.55, 0.42, 0, 1], ['nightstand', 14.95, 18.5, UP + LIFT, 0.65, 0.65, 0.5, 0, 1], ['tv', 17.45, 18.4, UP + LIFT, 0.7, 0.7, 1.45, 3.5, 1], ['dresser', 14.42, 12.95, UP + LIFT - 0.03, 0.5, 1.7, 1.62, 1, 0], ['ballChair', 15.1, 14.45, UP + LIFT, 1, 1, 1.18, 0.6, 1], ['arcLamp', 15.25, 15.3, UP + LIFT, 0.3, 0.4, 1.95, 1.7, 0],
    // the bathroom: the round tub faces the door, the basins and the way out are on the other side
    ['tub', 10.66, 17.92, UP, 1.9, 1.9, 0.81, 0, 1, 0xc4481a], ['shower', 13.4, 18.4, UP, 1, 1, 2.2, 0, 0, 0xe96a19], ['basins', 9.97, 14.3, UP, 0.6, 1.7, 1.76, 1, 0], ['toilet', 10.05, 16.1, UP, 0.65, 0.65, 0.8, 1, 0], ['hamper', 13.6, 15.85, UP, 0.5, 0.5, 0.6, 0, 1], ['plant', 13.5, 13, UP, 0.7, 0.7, 1.2, 0, 1, 2],
    // the fireside, in the middle of the landing at the top of the east ramp: the way round it is by the back of the house
    ['fireplace', 21, 16.2, UP, 1.4, 1.4, 2.64, 0, 1, 0xe96a19], ['piano', 20.05, 15.1, UP, 0.6, 1.5, 1.5, 3, 0], ['armchair', 20.95, 14.95, UP, 0.8, 0.8, 0.9, 2, 0], ['shelves', 20.3, 18.66, UP, 3.4, 0.5, 2.1, 0, 0], ['plant', 18.4, 18.62, UP, 0.6, 0.6, 1.3, 0, 1, 1],
    ['wardrobe', 10.22, 11.6, UP, 1.1, 1.66, 2, 1, 0, 2, 0xd8a523], ['wardrobe', 13.65, 11.6, UP, 0.55, 1.3, 2, 3, 0, 2, 0xe96a19], ['billiard', 5.8, 12.35, UP, 2.1, 1.15, 0.8, 0, 0], ['sofa', 4, 12.4, UP, 0.95, 1.8, 0.7, 1, 0, 0x792d3c, 0x8a3a44], ['hifi', 5.5, 11.1, UP, 1.95, 0.65, 0.9, 2, 0],
    ['bar', 8.95, 17.95, UP + LIFT, 0.6, 1.25, 0.9, 3, 0],
    // small things at the corners: they fill what the big ones leave beside the slopes, and say where a bend is
    ['bin', 14.15, 12.8, 0, 0.36, 0.36, 0.62, 3, 1], ['bin', 13.6, 9.3, 0, 0.34, 0.34, 0.62, 1, 1, 0x78852e], ['pouf', 0.4, 0.45, 0, 0.3, 0.3, 0.25, 0, 1], ['pouf', 8.2, 5.32, -0.36, 0.5, 0.5, 0.3, 0, 1, 0x78852e],
    ['plant', 22.86, 18.66, UP, 0.7, 0.7, 1.2, 0, 1, 2], ['plant', 0.34, 18.66, UP, 0.7, 0.7, 1.2, 0, 1, 3], ['pouf', 9.2, 11.05, UP, 0.64, 0.64, 0.34, 0, 1, 0x792d3c], ['pouf', 9.2, 16.15, UP + LIFT, 0.55, 0.55, 0.3, 0, 1, 0xe96a19], ['pouf', 9.22, 18.6, UP + LIFT, 0.5, 0.5, 0.26, 0, 1], ['pouf', 5.1, 16.5, UP + LIFT, 0.45, 0.45, 0.28, 0, 1, 0x792d3c],
    // the reading corner behind the billiard
    ['sofa', 4, 15.1, UP, 0.95, 1.9, 0.7, 1, 0, 0xe96a19, 0xd8a523], ['pouf', 5.05, 15.1, UP, 0.6, 0.6, 0.32, 0, 1, 0x78852e], ['shelves', 4.05, 16.75, UP, 0.85, 0.9, 2, 1, 0]];
  // what stands on the furniture, hangs from the ceiling or on a wall, clear of the road: [shape, x, z, y, quarter turns, ...settings]
  const ON = [
    ['tray', 8.35, 4.65, 0.12, 0.3], ['diningTable', 16.2, 6.15, 0, 0], ['tableware', 16.2, 6.15, 0.78, 0], ['onSideboard', 15.9, 0.75, 0.86, 2], ['onIsland', 16.5, 10.95, 0.9, 0],
    // the hall: two rugs, one in the crook of the hairpin, one at the foot of the stairs
    ['rug', 21.25, 3, -0.008, 0, 2.9, 2.6, 0x78852e], ['rug', 20.9, 9.3, -0.008, 0, 1.6, 1, 0xe96a19],
    // lamps: under the roof, then under the slab
    ...[[21.3, 2.7, 2.6], [20.8, 3.1, 1.9], [21.8, 3.2, 1.6], [21, 2.2, 1.2]].map(([x, z, l]) => ['globe', x, z, ROOF - 0.2, 0, l, 0.24]),
    ...[[8.35, 4.65, 2.3], [7.7, 5.1, 1.7], [9, 4.95, 1.35], [7.95, 3.95, 1.2], [8.85, 4.1, 1.9]].map(([x, z, l]) => ['globe', x, z, ROOF - 0.2, 0, l, 0.24]), ['shades', 16.2, 6.15, ROOF - 0.2, 0, 3, 0.95, 3.35, 0xe96a19, 0.34], ['shades', 16.5, 10.95, UP - SLAB, 0, 3, 0.7, 0.72, 0xe96a19, 0.2], ['shades', 5.8, 12.35, ROOF - 0.2, 0, 3, 0.68, 0.85, 0x78852e, 0.26],
    ...[4.7, 7.5, 10.3, 13.1, 15.9, 18.7].map(x => ['globe', x, 9.3, ROOF - 0.2, 0, 0.75, 0.15]), ...[[9.7, 9.9], [9.7, 12.3], [9.7, 14.6]].map(([x, z]) => ['globe', x, z, UP - SLAB, 0, 0.45, 0.14]), ['globe', 11.8, 11.6, ROOF - 0.2, 0, 0.7, 0.13], ['globe', 15.7, 12.6, ROOF - 0.2, 0, 0.7, 0.2], ['globe', 1.7, 16.6, ROOF - 0.2, 0, 0.5, 0.2], ['globe', 22.3, 17.6, ROOF - 0.2, 0, 0.6, 0.2], ['globe', 19.1, 17.6, ROOF - 0.2, 0, 0.9, 0.2], ['globe', 11.8, 16, ROOF - 0.2, 0, 0.7, 0.16], ['globe', 18.9, 14.5, ROOF - 0.2, 0, 0.6, 0.15], ['globe', 4.9, 15.1, ROOF - 0.2, 0, 1.3, 0.2],
    ...[[10.85, 1.75], [11.7, 2.1]].flatMap(([z, y]) => [['sconce', 19.87, z, y, 1], ['sconce', 3.33, z, y, 3]]) /* they climb with the stairs */, ['sconce', 14.25, 10.63, 4.5, 0], ['sconce', 17.8, 10.63, 4.5, 0], ...[11.5, 13.3, 15.7, 18].map(z => ['sconce', 18.07, z, 4.1, 1]), ...[15.3, 17.85].map(z => ['sconce', 23.1, z, 4.55, 3]), ['sconce', 17.93, 13.1, 4.55, 3], ['sconce', 17.93, 16.9, 4.55, 3], ['sconce', 9.34, 10.63, 4.5, 0], ['sconce', 13.6, 10.63, 4.5, 0],
    // walls
    ['print', 23.1, 2.35, 2.3, 3, 1.7, 1.2, 4], ['print', 23.1, 4.55, 2.25, 3, 1.2, 1, 3], ...[1.1, 3.55].map(z => ['sconce', 23.1, z, 2.1, 3]), ['print', 22.64, 18.9, 4.45, 0, 0.85, 1.1, 5],
    ['clock', 5.1, 10.62, 4.55, 0, 0.55], ['print', 1.7, 18.9, 4.15, 0, 1.7, 1.25, 1], ['print', 23.1, 16.8, 4.5, 3, 1.3, 0.95, 2], ['print', 18.07, 12.4, 4.05, 1, 1, 1.1, 0], ['print', 18.07, 14.45, 4.05, 1, 1.5, 1, 1], ['clock', 18.07, 16.85, 4.15, 1], ['print', 5.6, 8.93, 1.55, 0, 1.6, 1.1, 0], ['print', 17.92, 15.2, 4.35, 3, 1.3, 1, 5], ['print', 14.07, 14.6, 4.4, 1, 0.9, 1.1, 1], ['headboard', 16.2, 18.9, UP + LIFT + 0.5, 0], ['curtain', 14.5, 18.72, UP + LIFT, 0, 0.8, 2.2, 0xd8a523], ['rug', 15.5, 13.6, UP + LIFT - 0.009, 0, 1.5, 2.6, 0x792d3c],
    ['print', 5.7, 18.9, 4.3, 0, 2, 1.1, 2], ['print', 7.6, 18.9, 4.3, 0, 1, 1.1, 3], ['print', 9.53, 14.6, 4.4, 3, 1.4, 1.05, 4], ['beads', 14.07, 17.1, ROOF - 0.2, 1], ['towels', 13.93, 14.4, 3.75, 3], ['macrame', 13.45, 14, ROOF - 0.2, 0], ['macrame', 9.98, 16.1, ROOF - 0.2, 0.3], ['macrame', 19.6, 16.4, ROOF - 0.2, 0.5], ['rug', 11.1, 14.5, UP - 0.008, 0, 1.2, 1.7, 0xe96a19], ['rug', 20.6, 15.2, UP - 0.008, 0, 1.5, 1.5, 0x792d3c], ['print', 7.47, 11.6, 1.5, 1, 0.9, 1.1, 2], ['print', 7.47, 14.4, 1.5, 1, 1.4, 1.1, 1], ['print', 13.13, 12.6, 1.5, 3, 1.2, 1, 5],
    // the bay
    ...[[0.62, 0], [5.8, 1], [11.6, 0], [17.4, 1], [22.58, 0]].map(([x, c]) => ['curtain', x, 0.22, 0, 0, 1, 4.95, c ? 0xd8a523 : 0xe96a19])];
  // [x0, z0, x1, z1, y of the foot, height, thickness, 1 = a door]; the glazed south front is built apart
  const WALLS = [
    [WIDTH, 0, WIDTH, DEEP, 0, 5.35, 0.18], [0, 0, 0, DEEP, 0, 5.35, 0.18], [0, DEEP, 8.7, DEEP, 0, 2.46, 0.18], [10.5, DEEP, WIDTH, DEEP, 0, 2.46, 0.18], [8.7, DEEP, 10.5, DEEP, 0, 2.3, 0.12, 1], [WIDTH, DEEP, WIDTH, OVER, 2.7, 2.65, 0.18], [0, DEEP, 0, OVER, 2.7, 2.65, 0.18], [0, OVER, WIDTH, OVER, 2.7, 2.65, 0.18], [3.4, 9, 3.4, 16, 0, 2.55, 0.12],
    [3.4, 9, 7.4, 9, 0, 2.55, 0.12], [3.4, 11, 7.4, 11, 0, 2.55, 0.12], [7.4, 9, 7.4, 9.5, 0, 2.55, 0.12], [7.4, 10.6, 7.4, 12.2, 0, 2.55, 0.12], [7.4, 13.2, 7.4, 16, 0, 2.55, 0.12], [5.3, 9, 5.3, 10.15, 0, 2.55, 0.12],
    [13.2, 9.1, 13.2, 10.15, 0, 2.55, 0.12], [13.2, 11.55, 13.2, 13.5, 0, 2.55, 0.12], [19.8, 10.55, 19.8, 13.5, 0, 2.55, 0.12], [13.2, 13.5, 13.7, 13.5, 0, 2.55, 0.12], [14.8, 13.5, 16.4, 13.5, 0, 2.55, 0.12], [17.6, 13.5, 19.8, 13.5, 0, 2.55, 0.12],
    [13.2, 10.15, 13.2, 11.55, 0, 2.55, 0.08, 1], [13.7, 13.5, 14.8, 13.5, 0, 2.55, 0.08, 1], [16.4, 13.5, 17.6, 13.5, 0, 2.55, 0.08, 1], // the doors of the kitchen are shut: no room to aim at behind the bend
    [15.8, 13.5, 15.8, 16, 0, 2.55, 0.12], [13.2, 13.5, 13.2, 16, 0, 2.55, 0.12], [19.8, 13.5, 19.8, 16, 0, 2.55, 0.12], [3.4, 10.7, 6.75, 10.7, 2.7, 2.65, 0.12], [9.05, 10.7, 9.6, 10.7, 2.7, 2.65, 0.12], [9.6, 10.7, 9.6, OVER, 2.7, 2.65, 0.12],
    [9.6, 10.7, 10.15, 10.7, 2.7, 2.65, 0.12], [13.05, 10.7, 14, 10.7, 2.7, 2.65, 0.12], [9.6, 12.5, 10, 12.5, 2.7, 2.65, 0.12], [13, 12.5, 14, 12.5, 2.7, 2.65, 0.12], [14, 10.7, 15.55, 10.7, 2.7, 2.65, 0.12],
    [17.55, 10.7, 18, 10.7, 2.7, 2.65, 0.12], [18, 10.7, 18, OVER, 2.7, 2.65, 0.12], [14, 10.7, 14, 16.25, 2.7, 2.65, 0.12], [14, 17.95, 14, OVER, 2.7, 2.65, 0.12]];
  // the rooms: [altitude, x0, z0, x1, z1, floor and its tint, walls and their tint]
  const T = 0xf0e2c6, W = 0xffffff, SALON = ['carpet', 0xe9d6ac, 'paperSalon', W], TABLE = ['parquet', 0xc99a5c, 'paperTable', W], KITCHEN = ['lino', 0xd6cf9c, 'paperTiles', W], HALL = ['stone', 0xd9c49c, 'wood', 0xa06a40], STAIR = ['stone', 0xe6d3ac, 'paperHall', T], STUDY = ['carpet', 0x9a4438, 'wood', 0x8a5a38], WET = ['mosaic', 0xb9b87a, 'mosaic', 0xe8d8a8], GALLERY = ['parquet', 0xb98450, 'wood', 0xa06a40], NOOK = ['carpet', 0xd8a040, 'paperTable', W], BATH = ['mosaic', 0xf0e4c8, 'mosaic', 0x86bcae], CREAM = 0xe6cfa4;
  const FLOORS = [
    [0, 3.4, 0, 13.2, 2.8, ...SALON], [0, 3.4, 7.6, 13.2, 9, ...SALON], [0, 3.4, 2.8, 4.5, 7.6, ...SALON], [0, 10.85, 2.8, 13.2, 7.6, ...SALON], [-0.36, 4.5, 2.8, 10.85, 7.6, 'carpet', 0xe07a34, 'paperSalon', W], [0, 13.2, 0, 19.8, 8.8, ...TABLE],
    [0, 13.2, 8.8, 19.8, 13.5, ...KITCHEN], [0, 15.8, 13.5, 19.8, 16, ...KITCHEN], [0, 13.2, 13.5, 15.8, 16, ...KITCHEN], [0, 7.4, 9, 13.2, 16, ...HALL], [0, 3.4, 11, 7.4, 16, ...STUDY], [0, 3.4, 9, 7.4, 11, ...WET],
    [0, 0, 4.2, 3.4, 16, ...STAIR], [0, 19.8, 4.2, WIDTH, 16, ...STAIR], [0, 0, 0, 3.4, 4.2, ...STAIR], [0, 19.8, 0, WIDTH, 4.2, ...STAIR], [2.7, 3.4, 9, 19.8, 10.7, ...GALLERY], [2.7, 3.4, 10.7, 9.6, OVER, 'carpet', 0x94a04c, 'wood', 0xa8703c],
    [2.7, 9.6, 10.7, 14, 12.5, 'carpet', 0xd2b070, 'paperHall', 0xe2c88c], [2.7, 9.6, 12.5, 14, OVER, ...BATH], [2.7, 14, 10.7, 18, OVER, 'carpet', CREAM, 'paperSuite', W], [2.7, 18, 10.7, 19.8, 14.3, ...GALLERY], [2.7, 18, 14.3, 19.8, OVER, ...NOOK], [2.7, 0, 14.3, 3.4, OVER, ...GALLERY],
    [2.7, 19.8, 14.3, WIDTH, OVER, ...NOOK]];
  // What closes the open floor where no wall does: things of the house set end to end, so that the bend is read from them. [shape, x0, z0, x1, z1, altitude, depth, height, ...settings]: from one end to the other, at any angle
  const EDGES = [
    // the start: a funnel down to the gantry, along the straight where the grid stands
    ['crates', 3.1, 3.55, 3.6, 2.34, 0, 0.34, 0.34], ['crates', 3.6, 2.24, 4.86, 2.1, 0, 0.34, 0.34], ['crates', 2.3, 0.1, 3.5, 0.5, 0, 0.34, 0.34], ['crates', 3.56, 0.52, 4.86, 0.64, 0, 0.34, 0.34], ['planter', 1.76, 5.2, 2.97, 4.2, 0, 0.32, 0.36], ['planter', 3.6, 3.55, 4.5, 3.55, 0, 0.32, 0.36],
    // the lounge
    ['planter', 7.85, 0.15, 7.85, 2.7, 0, 0.34, 0.42], ['planter', 7.95, 2.95, 7.95, 4.15, PIT[4], 0.34, 0.78],
    // the dining room is a room again: planters between it and the lounge, the kitchen, the hall
    ['planter', 13.3, 0.12, 13.3, 2.75, 0, 0.32, 0.42], ['planter', 13.3, 2.8, 13.3, 5.45, 0, 0.32, 0.42], ['planter', 13.3, 6.85, 13.3, 9, 0, 0.32, 0.42], ['planter', 13.5, 8.35, 15.5, 8.35, 0, 0.32, 0.42], ['planter', 15.55, 8.35, 17.1, 8.35, 0, 0.32, 0.42],
    ['planter', 19.27, 0.12, 19.27, 2.9, 0, 0.32, 0.42], ['planter', 19.27, 2.95, 19.27, 5.75, 0, 0.32, 0.42], ['planter', 19.27, 5.8, 19.27, 8.5, 0, 0.32, 0.42],
    // upstairs: the gallery is shut between the suite and the dressing room, and beyond the games room
    ['planter', 16.2, 9.12, 15.7, 10.6, UP, 0.32, 0.42], ['planter', 6.35, 9.12, 6.35, 10.6, UP, 0.32, 0.42],
    // the landing: the fireside is shut on the side of the ramp; books along the far wall, where the cars turn back
    ['planter', 21.6, 14.35, 21.6, 15.7, UP, 0.32, 0.42], ['crates', 18.27, 17.05, 18.27, 18.25, UP, 0.34, 0.34],
    // the corner of the suite between its two slopes: it leads the cars to the bathroom door
    ['planter', 14.25, 16.1, 15.05, 15.25, UP + LIFT, 0.32, 0.5]];
  // where nothing of the house could stand, a line of skittles: between the way into the kitchen and the way out, and on both sides of the way from the lounge to the dining table, and at the top of the stairs, which people step over. [altitude, x0, z0, x1, z1]
  const GATES = [[0, 19.2, 8.75, 17.65, 10.5], [0, 10.9, 5.38, 13.12, 5.38], [0, 10.9, 6.92, 13.12, 6.92], [UP, 19.82, 14.3, 21.76, 14.3], [UP, 1.44, 14.3, 3.38, 14.3]];
  const STAIRS = [[20.79, 1.92], [2.41, 1.92]], RAILS = [[3.4, 9.03, 19.8, 9.03], [3.43, 9, 3.43, 14.2], [19.77, 9, 19.77, 14.2]]; // the stairs for people, wide and open at the top, beside the ramps of the cat, against the outer walls, which the cars take; the balustrades of the gallery

  // What a piece leaves free at the height of the car, where its plinth or its leg is narrower than it: [along its front, in depth], in metres off its envelope. The test compares them with the models
  const FEET = { coffeeTable: [0.97, 0.52], sofa: [0.05, 0.1], console: [0.36, 0.13], plant: [0.35, 0.35], tulip: [0.15, 0.15], sideboard: [0.27, 0.13], island: [0.16, 0.16], counter: [0.04, 0.05], fridge: [0.08, 0.1], toilet: [0.31, 0.09], desk: [0.54, 0.3], armchair: [0.27, 0.27], vanity: [0.07, 0.07], hifi: [0.05, 0.1], bar: [0.04, 0.1], pouf: [0.03, 0.03], piano: [0, 0.04], ballChair: [0.4, 0.4], dresser: [0.06, 0.06], tv: [0.28, 0.28], basins: [0.06, 0.1], bench: [0.08, 0.06], catBasket: [0.04, 0.04] };
  const BILLIARD = [-0.87, 0, 0.87].flatMap(x => [-0.4, 0.4].map(z => [x, z])); // its six legs: one drives between them

  // what stops a car: [x, z, half-width, half-length, turn, altitude of the foot] in metres of the game (M.obst of sim.js), and what it is
  const box = (kind, x, z, w, d, y, ry = 0) => ({ kind, o: [x * K, -z * K, w * K / 2, d * K / 2, ry, (y === PIT[4] ? y / 2 : y) * K] }), line = (kind, y, x0, z0, x1, z1, t) => box(kind, (x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + t, Math.abs(z1 - z0) + t, y);
  // the walls upstairs, and what stands in the lounge, have their foot halfway to the levels: a box counts for the cars within 4 m of its altitude (sim.js), here on both levels and on the slope alike
  // a wall is as thick as its skirting boards and door frames: the cars touch those first
  const SOLID = [line('wall', 0, 0, 0, WIDTH, 0, 0.16), ...WALLS.map(([x0, z0, x1, z1, y, ht, t]) => [x0, z0, x1, z1, y, ht, Math.max(t, 0.12) + 0.04]).flatMap(([x0, z0, x1, z1, y, ht, t]) => [...(y < 2 ? [line('wall', 0, x0, z0, x1, z1, t)] : []), ...(y + ht > 3 ? [line('wall', UP + LIFT / 2, x0, z0, x1, z1, t)] : [])]), ...RAILS.map(r => line('wall', UP + LIFT / 2, ...r, 0.06)), ...STAIRS.map(([x, w]) => box('stairs', x, 12.14, w, 4.32, 0)),
    ...FURNITURE.filter(f => f[0] || f[3] < 0.5).flatMap(([shape, x, z, y, w0, d0, , turn, round]) => { const [a, b] = FEET[shape] || [0, 0], odd = Math.round(turn) & 1, w = w0 - (odd ? b : a), d = d0 - (odd ? a : b); return turn % 1 ? [box(shape, x, z, w0 - a, d0 - b, y, turn * Math.PI / 2)] : shape === 'billiard' ? BILLIARD.map(([p, q]) => box(shape, x + p, z + q, 0.18, 0.18, y)) : round ? [0, 1, 2, 3, 4, 5].map(i => box(shape || 'leg', x, z, w * 0.75, d * 0.75, y, i * Math.PI / 12)) : [box(shape || 'leg', x, z, w, d, y)]; }), // a round piece: six squares turned on each other
    ...[-1, 1].map(s => box('gantry', 4.95, 1.4 + s * 0.585, 0.09, 0.07, 0)), ...EDGES.map(([k, x0, z0, x1, z1, y, d]) => box(k, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), d, y, Math.atan2(z1 - z0, x1 - x0))), line('ramp', 0, 21.8, 6.2, 21.8, 9.95, 0.02),
    ...[0, 0.35, 0.7].map(y => line('slit', y, 1.4, 4.95, 1.4, 9.95, 0.02)), line('slit', 0, 1.4, 5.15, 1.8, 5.15, 0.02), // beside the west ramp, the corner behind the planter: shut, so that the floor before the ramp is open up to the walls
    ...GATES.map(([y, x0, z0, x1, z1]) => box('gate', (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.03, y, Math.atan2(z1 - z0, x1 - x0)))];
  const inside = ({ o: [x, z, hx, hz, ry] }, px, pz) => { const c = Math.cos(ry), s = Math.sin(ry), dx = px - x, dz = pz - z; return Math.abs(dx * c - dz * s) < hx && Math.abs(dx * s + dz * c) < hz; };
  // where the segment from a towards b meets the box, as a share of it, 1 if it does not
  const cross = ({ o: [x, z, hx, hz, ry] }, ax, az, bx, bz) => { const c = Math.cos(ry), s = Math.sin(ry), L = (u, v) => [(u - x) * c - (v - z) * s, (u - x) * s + (v - z) * c], [px, pz] = L(ax, az), [qx, qz] = L(bx, bz); let t0 = 0, t1 = 1;
    for (const [p, q, e] of [[px, qx, hx], [pz, qz, hz]]) { const d = q - p; if (Math.abs(d) < 1e-9) { if (Math.abs(p) > e) return 1; continue; } const u = (-e - p) / d, v = (e - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 > t1 ? 1 : t0; };
  // The levels of the house: [x0, z0, x1, z1, foot, floor and its tint, ...runs]. A run [axis, t0, h0, t1, h1] takes the floor from h0 at t0 to h1 at t1, eased at both ends; with two runs, the lower one counts; without a run, the floor is flat at LIFT over the upper floor.
  // The two carpeted slopes of the sunken lounge; the suite, whose whole floor rises to a dais where the bed is let in, and rolls down into the bathroom; the dance floor of the games room
  const [px0, pz0, px1, pz1, py] = PIT, HIGH = UP + LIFT, DAIS = ['x', 13.3, UP, 14.75, HIGH], LEVELS = [
    [4.5, 2.8, 7.78, 4.95, py, 'carpet', 0xe07a34, ['z', 2.8, 0, 4.95, py]], [9.55, 5.42, 10.85, 6.86, py, 'carpet', 0xe07a34, ['x', 9.55, py, 10.85, 0]],
    [14.06, 10.76, 17.94, 18.91, UP, 'carpet', CREAM, ['z', 10.76, UP, 12.1, HIGH], DAIS], [13.3, 12.56, 14.06, 18.91, UP, 'mosaic', BATH[1], DAIS],
    [6.9, 11.35, 9.54, 12.75, UP, 'carpet', 0x94a04c, ['z', 11.35, UP, 12.75, HIGH]], [6.9, 12.75, 9.54, 18.91, UP, 'matter', 0x2a2024], [4.75, 16.2, 6.9, 18.91, UP, 'matter', 0x2a2024], [3.46, 17.25, 4.75, 18.91, UP, 'carpet', 0x94a04c, ['x', 3.46, UP, 4.75, HIGH]]];
  const along = ([, t0, h0, t1, h1], t) => { const u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))), a = 0.15, e = v => v < a ? v * v / (2 * a * (1 - a)) : (v - a / 2) / (1 - a); return h0 + (h1 - h0) * (u > 0.5 ? 1 - e(1 - u) : e(u)); };
  const levelAt = (x, z, up, m = 0) => LEVELS.find(([x0, z0, x1, z1, foot]) => (foot > 1) === up && x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m), heightOf = ([, , , , , , , ...runs], x, z) => runs.length ? Math.min(...runs.map(r => along(r, r[0] === 'x' ? x : z))) : HIGH;
  // altitude of the floor under a point of the villa, null outside
  const room = (x, z, up) => FLOORS.find(([y, x0, z0, x1, z1]) => (y > 1) === up && x >= x0 && x <= x1 && z >= z0 && z <= z1);
  const floorAt = (x, z, up) => { if (!room(x, z, up)) return null; const l = levelAt(x, z, up); return l ? heightOf(l, x, z) : up ? UP : x > px0 && x < px1 && z > pz0 && z < pz1 ? py : 0; };
  // the floor the road lies on at a sample: its altitude, null on the two ramps
  const NEAR = 0.05, lies = s => { const x = s.x / K, z = -s.z / K, y = s.y / K, up = y > UP - 0.02, f = floorAt(x, z, up); return { y: f !== null && Math.abs(f - y) < (levelAt(x, z, up, 0.5) ? NEAR : 0.004) ? y : null }; }; // the curve of the road smooths the edges of the levels

  // The open floor: how far a car may go from the axis at each sample, on each side. Walls stop it by themselves (SOLID); here only what nothing solid closes: the edge of a floor, a ramp, halfway to another stretch of the lap in the same room.
  // Returns for each side [distance, 1 if a wall stands there] per sample
  const FAR = 130, HOOK = 60, SLOPE = 1, WIDEN = 2, STEP = 0.5; // m looked at; samples along which the lap is still the same stretch; how fast the limit may come in, and go out, along the race, m per m; m
  function open(S) { const n = S.length, L = S.map(s => { const l = lies(s), y = s.y / K; return l.y === null && Math.abs(y - floorAt(s.x / K, -s.z / K, y > UP - 0.02)) < NEAR ? { y } : l; }), /* the last steps of a ramp are floor already */ walls = SOLID.filter(b => ['wall', 'gate', 'ramp', 'slit', 'stairs', 'crates', 'planter'].includes(b.kind)), near = (y, b) => Math.abs(b.o[5] - y) < 4;
    return [-1, 1].map(sd => { const soft = [], wall = [];
      S.forEach((s, i) => { const nx = -s.tz * sd, nz = s.tx * sd, l = L[i], W = walls.filter(b => near(s.y, b)), at = d => [s.x + nx * d, s.z + nz * d]; if (l.y === null) { const [x, z] = at(s.a + 2), side = walls.some(b => (b.kind === 'wall' || b.kind === 'slit' && near(s.y, b)) && cross(b, s.x, s.z, x, z) < 1); soft[i] = side ? FAR : s.a; wall[i] = side ? s.a - 0.4 : 0; return; } // on the side of the slit or of the outer wall, the skirting board of the ramp, along its very edge (limits() adds 0.4 m to a wall)
        const [bx, bz] = at(FAR), hit = Math.min(1, ...W.map(b => cross(b, s.x, s.z, bx, bz))) * FAR, others = S.filter((q, j) => { const g = Math.abs((j - i + n + n / 2) % n - n / 2); return g > HOOK && Math.abs(q.y - s.y) < 4 && Math.hypot(q.x - s.x, q.z - s.z) < 2 * FAR; }); let d = s.a;
        for (; d < hit; d += STEP) { const [x, z] = at(d); const f = floorAt(x / K, -z / K, s.y / K > 1); if (f === null || Math.abs(f - l.y) > NEAR + 0.01) break; if (others.some(q => Math.hypot(q.x - x, q.z - z) < d + 1 && W.every(b => cross(b, x, z, q.x, q.z) === 1))) break; }
        wall[i] = d >= hit ? hit : 0; soft[i] = wall[i] ? FAR : Math.max(s.a, d - STEP); });
      const m = 2; for (const k of [1, -1]) for (let j = 0; j < 2 * n; j++) { const i = ((k * j) % n + n) % n, p = (i - k + n) % n; soft[i] = Math.max(S[i].a, Math.min(soft[i], soft[p] + (k > 0 ? WIDEN : SLOPE) * m)); }
      return S.map((_, i) => wall[i] && soft[i] >= wall[i] ? [wall[i], 1] : [soft[i], 0]); }); }
  // the fifth and sixth numbers of the control points (maps.js): the open floor read around each of them, short of a limit, beyond a wall
  function limits(T) { const { S, n } = T, O = open(S), P = T.mapDef.pts, idx = P.map(p => S.reduce((b, s, i) => Math.hypot(s.x - p[0], s.z - p[1]) + Math.abs(s.y - p[2]) < Math.hypot(S[b].x - p[0], S[b].z - p[1]) + Math.abs(S[b].y - p[2]) ? i : b, 0));
    return P.map((p, j) => O.map(o => { const w = r => Array.from({ length: 2 * r + 1 }, (_, k) => o[(idx[j] + k - r + n) % n]), soft = w(4).filter(q => !q[1]).map(q => q[0]), wall = w(9).filter(q => q[1]).map(q => q[0]); // the walls as far as the next point: in a corner their distance leaps, and they stop the car by themselves
      return Math.round((soft.length ? Math.min(...soft) : Math.max(...wall) + 0.4) * 10) / 10; })); }
  const round = v => Math.round(v * 1000) / 1000 || 0 /* no -0 */, obst = () => SOLID.map(b => b.o.map(round));

  G.VILLA_ROOMBA = { K, UP, SLAB, ROOF, WIDTH, DEEP, OVER, PIT, FURNITURE, ON, WALLS, FLOORS, EDGES, FEET, GATES, STAIRS, RAILS, SOLID, LIFT, LEVELS, heightOf, levelAt, lies, limits, obst, cross, inside, floorAt };
})(globalThis);
