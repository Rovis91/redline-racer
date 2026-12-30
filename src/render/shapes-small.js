// Small roadside objects, all knocked over by the car: their shapes and materials, nothing else. Placed by damage-scenery.js where th.small (src/data/maps.js) asks for them.
// SMALL[kind] = [material of DESTRUCTION.MATERIALS, height (m), radius (m), parts]; a part, with its foot at y = 0 by default:
//   ['b', colour, width, height, depth, x, y, z, ry, rz] a box      ['c', colour, top radius, bottom radius, height, x, y, z, sides, rx] a cylinder or a cone
// Flat tints, no texture: at one metre and 270 lines the volume and two or three tones are all that reads; every kind shares one material, so all of them cost one draw call.
(function () {
  const WOOD = 0xa87c4a, DARKW = 0x6e4c2c, STEEL = 0x8c939c, TYRE = 0x1d1e22, WHITE = 0xe6e2d6;
  const crate = (c, top, w = 0.7, h = 0.5) => [['b', c, w, h, w, 0, 0, 0], ['b', DARKW, w + 0.06, 0.08, w + 0.06, 0, h * 0.2, 0], ['b', DARKW, w + 0.06, 0.08, w + 0.06, 0, h * 0.75, 0], ...top];
  const balls = (c, y, r = 0.13) => [[-0.18, -0.16], [0.16, -0.18], [0, 0.16], [-0.2, 0.18], [0.22, 0.12]].map(([x, z]) => ['c', c, r * 0.6, r, r * 1.5, x, y, z, 6]);
  const drum = (c, band) => [['c', c, 0.29, 0.29, 0.88, 0, 0, 0, 10], ['c', band, 0.31, 0.31, 0.07, 0, 0.27, 0, 10], ['c', band, 0.31, 0.31, 0.07, 0, 0.56, 0, 10]];
  const tyres = n => Array.from({ length: n }, (_, k) => [['c', TYRE, 0.36, 0.36, 0.2, (k % 2) * 0.05, k * 0.23, 0, 10], ['c', 0x3a3c42, 0.2, 0.2, 0.22, (k % 2) * 0.05, k * 0.23, 0, 8]]).flat();
  const chair = (c, frame) => [['b', c, 0.44, 0.06, 0.44, 0, 0.42, 0], ['b', c, 0.44, 0.42, 0.06, 0, 0.5, -0.2], ...[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([x, z]) => ['b', frame, 0.05, 0.43, 0.05, x, 0, z])];
  const bags = (c, d) => [['b', c, 0.62, 0.22, 0.36, -0.3, 0, 0], ['b', d, 0.62, 0.22, 0.36, 0.34, 0, 0.04], ['b', c, 0.62, 0.22, 0.36, 0.02, 0.22, 0.02], ['b', d, 0.6, 0.2, 0.34, 0, 0.44, 0, 0.2]];
  const pot = (c, leaf, flower) => [['c', c, 0.28, 0.2, 0.4, 0, 0, 0, 8], ['c', leaf, 0.1, 0.36, 0.5, 0, 0.38, 0, 6], ...(flower ? balls(flower, 0.62, 0.1) : [])];
  const jar = (c, band) => [['c', c, 0.28, 0.16, 0.4, 0, 0, 0, 9], ['c', c, 0.13, 0.28, 0.25, 0, 0.4, 0, 9], ['c', band, 0.18, 0.14, 0.12, 0, 0.65, 0, 9]];
  const post = (c, tip, h = 1.1) => [['c', c, 0.06, 0.08, h, 0, 0, 0, 6], ['c', tip, 0.075, 0.075, 0.2, 0, h - 0.28, 0, 6]];
  const board = (c, ink) => [['b', c, 0.66, 0.9, 0.06, 0, 0.04, -0.14, 0, 0], ['b', ink, 0.5, 0.2, 0.08, 0, 0.62, -0.14], ['b', ink, 0.36, 0.1, 0.08, 0, 0.4, -0.14], ['b', DARKW, 0.6, 0.9, 0.05, 0, 0, 0.16]];
  const stone = (a, b, e) => [['c', a, 0.2 * e, 0.34 * e, 0.24 * e, 0, 0, 0, 5], ['c', b, 0.05 * e, 0.2 * e, 0.12 * e, 0.02 * e, 0.24 * e, 0, 5]]; // a loose stone, two facets of light
  const stones = (a, b) => [['c', a, 0.18, 0.32, 0.3, -0.2, 0, 0, 5], ['c', b, 0.1, 0.26, 0.24, 0.26, 0, 0.12, 5], ['c', b, 0.06, 0.2, 0.18, 0.04, 0, -0.3, 4]];
  const chip = (c, h, x, z, rx) => ['c', c, 0.02, h * 0.28, h, x, 0, z, 4, rx];
  // the litter of a cave floor, seen at 300 km/h: bigger than life
  const LITTER = {
    stone: ['stone', 0.36, 0.34, stone(0x9c9080, 0xc4b8a2, 1)], stones: ['stone', 0.4, 0.5, stones(0x948876, 0xbcb09a)], stoneBurnt: ['stone', 0.4, 0.38, stone(0x7e6256, 0xb08a74, 1.1)], stonesBurnt: ['stone', 0.4, 0.5, stones(0x785c50, 0xa8826c)],
    bones: ['stone', 0.3, 0.45, [['c', 0xe8dcc0, 0.14, 0.17, 0.24, 0.1, 0, 0.05, 6], ['b', 0x2a2220, 0.2, 0.07, 0.08, 0.1, 0.09, 0.18], ['b', 0xd8caa8, 0.7, 0.07, 0.07, -0.05, 0, -0.2, 0.5], ['b', 0xe8dcc0, 0.55, 0.07, 0.07, -0.25, 0, 0.12, -0.7]]],
    coinpile: ['metal', 0.3, 0.42, [['c', 0xd89a20, 0.1, 0.4, 0.2, 0, 0, 0, 8], ['c', 0xffd050, 0.03, 0.18, 0.1, 0.03, 0.17, 0, 7], ['c', 0xffc840, 0.1, 0.1, 0.04, 0.42, 0, 0.16, 7], ['c', 0xffc840, 0.1, 0.1, 0.04, -0.3, 0, -0.34, 7]]],
    toadstool: ['plants', 0.6, 0.3, [['c', 0xe4dcb4, 0.06, 0.09, 0.4, 0, 0, 0, 6], ['c', 0xb8404a, 0.06, 0.28, 0.2, 0, 0.36, 0, 7], ['c', 0xe4dcb4, 0.04, 0.06, 0.2, 0.24, 0, 0.1, 6], ['c', 0xb8404a, 0.03, 0.15, 0.12, 0.24, 0.18, 0.1, 6]]],
    iceChip: ['glass', 0.4, 0.3, [chip(0xb4e4ff, 0.4, 0, 0, 0.5), chip(0x6cb4e4, 0.26, 0.2, 0.05, -0.6)]], iceChips: ['glass', 0.7, 0.45, [chip(0xb4e4ff, 0.7, 0, 0, 0.15), chip(0x6cb4e4, 0.5, 0.24, 0.08, -0.4), chip(0x90ccf4, 0.42, -0.24, 0.1, 0.5), chip(0x6cb4e4, 0.3, 0.02, -0.28, -0.7)]]
  };
  for (const l of Object.values(LITTER)) { l[1] *= 1.7; l[2] *= 1.7; for (const p of l[3]) for (let k = 2; k < 8; k++) p[k] *= 1.7; } // the sizes and the place of every part, a box and a cone alike
  window.SMALL = {
    ...LITTER,
    cone: ['plastic', 0.72, 0.24, [['b', 0x24262c, 0.46, 0.05, 0.46, 0, 0, 0], ['c', 0xff6a10, 0.03, 0.19, 0.67, 0, 0.05, 0, 8], ['c', WHITE, 0.1, 0.135, 0.16, 0, 0.32, 0, 8]]],
    bin: ['metal', 0.95, 0.32, [['c', 0x2c5a34, 0.3, 0.26, 0.85, 0, 0, 0, 8], ['c', 0x1c3a24, 0.32, 0.32, 0.1, 0, 0.85, 0, 8]]],
    binbags: ['fabric', 0.6, 0.6, [['c', 0x2c2e3a, 0.12, 0.36, 0.5, -0.24, 0, 0, 7], ['c', 0x3a3c4c, 0.1, 0.32, 0.46, 0.32, 0, 0.1, 7], ['c', 0x24262f, 0.1, 0.28, 0.42, 0.05, 0, -0.34, 7]]],
    neonboard: ['wood', 0.96, 0.4, [['b', 0x181420, 0.66, 0.92, 0.08, 0, 0.04, 0], ['b', 0xff3d9a, 0.52, 0.16, 0.1, 0, 0.68, 0], ['b', 0x3df0ff, 0.42, 0.12, 0.1, 0, 0.44, 0], ['b', 0xffe04a, 0.3, 0.1, 0.1, 0, 0.24, 0]]],
    bottles: ['glass', 0.55, 0.36, [['b', 0xe0b020, 0.6, 0.32, 0.44, 0, 0, 0], ...[[-0.2, -0.1], [0, -0.1], [0.2, -0.1], [-0.2, 0.1], [0, 0.1], [0.2, 0.1]].map(([x, z]) => ['c', 0x3a7a4a, 0.03, 0.07, 0.3, x, 0.24, z, 6])]],
    stool: ['wood', 0.5, 0.25, [['c', 0xc83a30, 0.22, 0.22, 0.08, 0, 0.42, 0, 8], ...[[-0.12, -0.12], [0.12, -0.12], [0, 0.15]].map(([x, z]) => ['b', STEEL, 0.05, 0.43, 0.05, x, 0, z])]],
    crate: ['wood', 0.5, 0.4, crate(WOOD, [])], crates: ['wood', 1.1, 0.42, [...crate(WOOD, []), ...crate(0x94683a, [], 0.6, 0.46).map(p => { p[6] += 0.52; p[8] = 0.3; return p; })]],
    pomegranates: ['wood', 0.6, 0.4, crate(0x9a6a3a, balls(0xb02a30, 0.44), 0.66, 0.36)], melons: ['wood', 0.6, 0.4, crate(0x6aa0c8, balls(0x4c9a3a, 0.44, 0.16), 0.7, 0.36)],
    fish: ['wood', 0.4, 0.42, [['b', 0x5a9ac8, 0.74, 0.26, 0.5, 0, 0, 0], ['b', 0xdfe8ee, 0.64, 0.08, 0.4, 0, 0.23, 0], ['b', 0x9ab0c0, 0.4, 0.07, 0.1, -0.05, 0.3, 0.05, 0.4], ['b', 0x8aa0b4, 0.4, 0.07, 0.1, 0.06, 0.3, -0.1, -0.3]]],
    pallets: ['wood', 0.56, 0.6, [0, 1, 2, 3].flatMap(k => [['b', k % 2 ? 0xb08a5a : WOOD, 1, 0.05, 0.8, (k % 2) * 0.04, k * 0.14 + 0.09, 0], ['b', DARKW, 0.94, 0.09, 0.12, 0, k * 0.14, -0.3], ['b', DARKW, 0.94, 0.09, 0.12, 0, k * 0.14, 0.3]])],
    drum: ['metal', 0.88, 0.31, drum(0x2f5f8a, 0x24486a)], drumRed: ['metal', 0.88, 0.31, drum(0xb83424, WHITE)], drumRust: ['metal', 0.88, 0.31, drum(0x8a5636, 0x5e3a26)], drumHazard: ['metal', 0.88, 0.31, drum(0xe6b81c, 0x1c1c20)],
    reel: ['wood', 0.9, 0.45, [['c', WOOD, 0.45, 0.45, 0.08, 0, 0, 0, 10], ['c', 0x22242a, 0.3, 0.3, 0.5, 0, 0.08, 0, 10], ['c', WOOD, 0.45, 0.45, 0.08, 0, 0.58, 0, 10]]],
    gas: ['metal', 0.95, 0.34, [['c', 0xe2e4e6, 0.17, 0.17, 0.8, -0.18, 0, 0, 8], ['c', 0xd05028, 0.17, 0.17, 0.8, 0.18, 0, 0, 8], ['c', STEEL, 0.05, 0.12, 0.14, -0.18, 0.8, 0, 6], ['c', STEEL, 0.05, 0.12, 0.14, 0.18, 0.8, 0, 6]]],
    block: ['plastic', 0.8, 0.55, [['b', 0xd23a2a, 1, 0.3, 0.4, 0, 0, 0], ['b', WHITE, 1, 0.28, 0.24, 0, 0.3, 0], ['b', 0xd23a2a, 1, 0.2, 0.16, 0, 0.58, 0]]],
    tyres: ['fabric', 0.7, 0.4, tyres(3)], tyres4: ['fabric', 0.92, 0.4, tyres(4)],
    hay: ['plants', 0.55, 0.5, [['b', 0xd8b04a, 0.95, 0.5, 0.55, 0, 0, 0], ['b', 0x9a7a30, 0.06, 0.52, 0.57, -0.25, 0, 0], ['b', 0x9a7a30, 0.06, 0.52, 0.57, 0.25, 0, 0]]],
    logs: ['wood', 0.62, 0.5, [[-0.26, 0], [0.04, 0], [0.34, 0], [-0.11, 0.24], [0.19, 0.24], [0.04, 0.46]].map(([z, y], k) => ['b', k % 2 ? 0x7a5432 : 0x8e6640, 0.95, 0.24, 0.24, 0, y, z])],
    planter: ['stone', 0.9, 0.34, pot(0x8a8478, 0x3f7a34, 0xe8506a)], flowerpot: ['stone', 0.85, 0.32, pot(0xc0623a, 0x3f8a3c, 0xf04a8a)], bonsai: ['stone', 0.85, 0.32, pot(0x2f4f7a, 0x2f6a34)],
    chairRed: ['wood', 0.92, 0.32, chair(0xb83028, 0x2a2624)], chairBlue: ['wood', 0.92, 0.32, chair(0x2f6fc0, WHITE)],
    table: ['metal', 0.76, 0.36, [['c', 0xd8d2c4, 0.36, 0.36, 0.05, 0, 0.7, 0, 10], ['c', 0x2a2c30, 0.04, 0.04, 0.7, 0, 0, 0, 6], ['c', 0x2a2c30, 0.06, 0.24, 0.06, 0, 0, 0, 8]]],
    papers: ['metal', 1.05, 0.32, [['b', 0x2a5a48, 0.52, 0.72, 0.42, 0, 0.3, 0], ['b', WHITE, 0.42, 0.34, 0.04, 0, 0.56, 0.21], ['b', 0x1a3a30, 0.1, 0.3, 0.1, 0, 0, 0]]],
    boardCafe: ['wood', 0.96, 0.4, board(0x23302a, WHITE)], boardWarn: ['wood', 0.96, 0.4, board(0xe6b81c, 0x1c1c20)],
    sacks: ['fabric', 0.64, 0.64, bags(0xc0aa7a, 0xa8925f)], cement: ['fabric', 0.64, 0.64, bags(0xb8b4a8, 0x8a98a0)],
    jar: ['stone', 0.77, 0.29, jar(0xb5683c, 0x8a4a28)], amphora: ['stone', 0.77, 0.29, jar(0xd08a54, 0x2f6fc0)], basket: ['wood', 0.5, 0.36, [['c', 0xc8a060, 0.34, 0.26, 0.38, 0, 0, 0, 9], ['c', 0xa07a3c, 0.36, 0.36, 0.06, 0, 0.36, 0, 9], ...balls(0xd9c08a, 0.38)]],
    copper: ['metal', 0.5, 0.3, [['c', 0xc8742e, 0.28, 0.2, 0.34, 0, 0, 0, 9], ['c', 0xe09a50, 0.05, 0.24, 0.12, 0, 0.34, 0, 9]]], rugs: ['fabric', 0.5, 0.55, [[-0.2, 0, 0xa82a30], [0.14, 0, 0x2a4a8a], [-0.03, 0.24, 0xc8902a]].map(([z, y, c]) => ['b', c, 1.05, 0.24, 0.24, 0, y, z])],
    snowman: ['snow', 1.15, 0.4, [['c', 0xf0f4fa, 0.28, 0.4, 0.5, 0, 0, 0, 9], ['c', 0xf0f4fa, 0.18, 0.28, 0.34, 0, 0.48, 0, 9], ['c', 0xf0f4fa, 0.12, 0.19, 0.26, 0, 0.8, 0, 8], ['b', 0xf07820, 0.06, 0.06, 0.22, 0, 0.9, 0.2], ['c', 0xc03030, 0.2, 0.2, 0.07, 0, 0.77, 0, 8]]],
    sled: ['wood', 0.4, 0.6, [['b', 0xc83a30, 1.1, 0.07, 0.46, 0, 0.24, 0], ['b', DARKW, 1.2, 0.06, 0.06, 0, 0, -0.2], ['b', DARKW, 1.2, 0.06, 0.06, 0, 0, 0.2], ...[-0.35, 0.35].map(x => ['b', DARKW, 0.06, 0.2, 0.44, x, 0.05, 0])]],
    snowpost: ['wood', 1.2, 0.09, post(0x8a5a34, 0xff5a20, 1.2)], redpost: ['wood', 1.1, 0.09, post(WHITE, 0xd02a20)], bamboo: ['wood', 1.15, 0.2, [[-0.1, -0.05], [0.08, 0.08], [0.1, -0.1], [-0.06, 0.12]].map(([x, z], k) => ['c', k % 2 ? 0x8aa04a : 0xa8b05a, 0.05, 0.06, 1 + k * 0.05, x, 0, z, 6])],
    lanternStand: ['fabric', 1.05, 0.24, [['b', DARKW, 0.36, 0.06, 0.36, 0, 0, 0], ['c', DARKW, 0.04, 0.04, 0.5, 0, 0.06, 0, 6], ['c', 0xe0342a, 0.14, 0.2, 0.2, 0, 0.75, 0, 8], ['c', 0xe0342a, 0.2, 0.14, 0.2, 0, 0.55, 0, 8], ['c', 0xe8b83a, 0.12, 0.12, 0.06, 0, 0.95, 0, 8]]],
    stoneLantern: ['stone', 1.05, 0.3, [['b', 0x7c8078, 0.5, 0.14, 0.5, 0, 0, 0], ['b', 0x8a8e86, 0.2, 0.4, 0.2, 0, 0.14, 0], ['b', 0xffd890, 0.34, 0.24, 0.34, 0, 0.54, 0], ['c', 0x6a6e66, 0.08, 0.42, 0.24, 0, 0.78, 0, 4]]],
    jerrycans: ['metal', 0.5, 0.36, [['b', 0x5a6a3a, 0.2, 0.46, 0.36, -0.24, 0, 0], ['b', 0x6a7a44, 0.2, 0.46, 0.36, 0.02, 0, 0.05], ['b', 0xa83a28, 0.2, 0.46, 0.36, 0.28, 0, -0.03]]],
    cooler: ['plastic', 0.5, 0.38, [['b', 0x1fb5a8, 0.66, 0.36, 0.42, 0, 0, 0], ['b', WHITE, 0.7, 0.1, 0.46, 0, 0.36, 0]]], coolerRed: ['plastic', 0.5, 0.38, [['b', 0xc83028, 0.66, 0.36, 0.42, 0, 0, 0], ['b', WHITE, 0.7, 0.1, 0.46, 0, 0.36, 0]]],
    coconuts: ['wood', 0.42, 0.4, [[-0.2, 0, -0.12], [0.2, 0, -0.1], [0, 0, 0.2], [0.02, 0.2, 0]].map(([x, y, z]) => ['c', 0x6a4a28, 0.12, 0.18, 0.22, x, y, z, 7])], deckchair: ['fabric', 0.8, 0.6, [['b', 0xff3d7f, 0.6, 0.05, 0.7, 0, 0.26, 0.12], ['b', 0xffe04a, 0.6, 0.55, 0.05, 0, 0.28, -0.25], ['b', WHITE, 0.06, 0.28, 0.9, -0.3, 0, 0], ['b', WHITE, 0.06, 0.28, 0.9, 0.3, 0, 0]]],
    trap: ['wood', 0.45, 0.45, [['b', 0x9a7a4a, 0.8, 0.4, 0.5, 0, 0, 0], ['b', 0x3a4a3a, 0.7, 0.42, 0.42, 0, 0, 0], ['c', 0xf06a20, 0.1, 0.14, 0.2, 0.2, 0.4, 0, 7]]],
    churn: ['metal', 0.8, 0.24, [['c', 0xaab0b6, 0.22, 0.24, 0.5, 0, 0, 0, 9], ['c', 0xaab0b6, 0.11, 0.22, 0.14, 0, 0.5, 0, 9], ['c', 0x7c8288, 0.15, 0.15, 0.12, 0, 0.64, 0, 9]]],
    bush: ['plants', 0.6, 0.38, [['c', 0x9a8450, 0.12, 0.36, 0.3, 0, 0.28, 0, 7], ['c', 0xb09a62, 0.36, 0.16, 0.3, 0, 0, 0, 7]]],
    pod: ['metal', 0.62, 0.42, [['b', 0xd6dade, 0.8, 0.5, 0.56, 0, 0.06, 0], ['b', 0xe07a28, 0.82, 0.1, 0.58, 0, 0.28, 0], ['b', 0x3a3e46, 0.86, 0.08, 0.62, 0, 0, 0], ['b', 0x3a3e46, 0.4, 0.07, 0.3, 0, 0.55, 0]]],
    tank: ['metal', 0.8, 0.34, [['c', 0xe4e6e8, 0.3, 0.3, 0.6, 0, 0.1, 0, 10], ['c', 0xc83a30, 0.31, 0.31, 0.1, 0, 0.35, 0, 10], ['c', 0x3a3e46, 0.22, 0.32, 0.1, 0, 0, 0, 10], ['c', 0x8c939c, 0.08, 0.2, 0.12, 0, 0.7, 0, 8]]],
    probe: ['metal', 1.1, 0.34, [['b', 0xe8c040, 0.34, 0.3, 0.34, 0, 0.5, 0], ['c', STEEL, 0.02, 0.02, 0.36, 0.1, 0.78, 0, 5], ['b', 0x2a5ad0, 0.7, 0.03, 0.26, 0, 0.8, 0], ...[[-0.2, -0.16], [0.2, -0.16], [0, 0.24]].map(([x, z]) => ['b', STEEL, 0.05, 0.52, 0.05, x, 0, z])]],
    suitcase: ['fabric', 0.7, 0.4, [['b', 0x7a3a2c, 0.5, 0.62, 0.24, -0.1, 0.03, 0], ['b', 0x2a1c18, 0.18, 0.06, 0.06, -0.1, 0.65, 0], ['b', 0x3a5a7a, 0.6, 0.22, 0.42, 0.28, 0, 0.12, 0.4]]],
    cart: ['metal', 0.95, 0.45, [['b', 0x9aa2aa, 0.5, 0.36, 0.76, 0, 0.42, 0], ['b', 0x5a6068, 0.42, 0.3, 0.66, 0, 0.5, 0], ['b', 0xd03a2a, 0.52, 0.06, 0.08, 0, 0.86, -0.42], ...[[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]].map(([x, z]) => ['b', 0x4a5058, 0.05, 0.43, 0.05, x, 0, z])]],
    speaker: ['wood', 1.1, 0.36, [['b', 0x1c1d22, 0.56, 1.05, 0.5, 0, 0, 0], ['c', 0x6a6e78, 0.2, 0.2, 0.06, 0, 0.3, 0.24, 9, 1.5708], ['c', 0x6a6e78, 0.13, 0.13, 0.06, 0, 0.78, 0.24, 9, 1.5708], ['b', 0xffb020, 0.4, 0.05, 0.04, 0, 0.55, 0.25]]]
  };
  // the geometry of a kind: position, normal, colour, indexed; o = list of parts
  window.smallShape = (THREE, parts) => {
    const P = [], N = [], C = [], I = [], m = new THREE.Matrix4(), e = new THREE.Euler(), c = new THREE.Color(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
    for (const [t, col, a, b, d, x = 0, y = 0, z = 0, r = 0, s = 0] of parts) { // box: a, b, d = size; cylinder: radii a, b and height d, r = sides, s = tilt
      const box = t === 'b', g = box ? new THREE.BoxGeometry(a, b, d) : new THREE.CylinderGeometry(a, b, d, r || 8), h = (box ? b : d) / 2, base = P.length / 3; c.set(col);
      g.applyMatrix4(m.compose(at.set(x, y + (box || !s ? h : 0), z), q.setFromEuler(box ? e.set(0, r, s) : e.set(s, 0, 0)), one));
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let k = 0; k < g.attributes.position.count; k++) C.push(c.r, c.g, c.b); for (const i of g.index.array) I.push(base + i); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); return G; };
})();
