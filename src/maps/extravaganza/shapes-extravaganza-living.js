// What lives and stands about in "extravaganza" (The Last Extravaganza 1929), as assemblies { zone: geometry }: models of shapes-extravaganza-living-blender.js (tools/blender/extravaganza-living.py), a wheel for every car, a head for every body. Light versions: userData.far of each geometry (src/render/cells.js).
// Metres, Y up, origin on the ground; vehicles, people and statues face +X, what has a front looks to +Z. LIVING_EXTRAVAGANZA.skin(h): the material of every zone; .solid(assembly, skin, paint): one geometry for one material, for what moves; .YACHT: where the player's car has its wheels, pipes and lamps.
(function () {
  const M = window.EXTRAVAGANZA_LIVING_MODELS, { PI, cos, sin } = Math, SIDES = [-1, 1], memo = {};
  const TILE = { paint: 3, paint2: 3, leaf: 4, leafDark: 4, leafLight: 4, leafPale: 4, yew: 3, marble: 4, rock: 8, canvas: 1, canvasG: 1, canvasN: 1, deckcloth: 0.5, chaircloth: 0.25, dial: 40 }; // metres per tile of textures-extravaganza-living.js, 2 for the others
  const PAINTS = { cream: 0xf0dcae, green: 0x1a5a46, burgundy: 0x7a2034, navy: 0x1e3358, black: 0x24221f, ivory: 0xd8ccb0, bronze: 0x8a6430, silver: 0x9aa4a8 };
  const sculpted = n => memo[n] = memo[n] || SHAPES.sculpt(M[n], { tile: Object.fromEntries(Object.keys(M[n].z).map(z => [z, TILE[z] || 2])) });
  const sized = (n, s) => SHAPES.sculpt(M[n], { s, foot: n.startsWith('rock') ? 0.4 * s[1] : 0, tile: Object.fromEntries(Object.keys(M[n].z).map(z => [z, TILE[z] || 2])) }); // stretched: its texture keeps its size
  // parts [[model or { zone: geometry }, x, y, z, turn round Y, size, { its zone: the one that dresses it here }, tip round Z], ...] joined zone by zone
  const join = (parts, far) => { const Z = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [n, x = 0, y = 0, z = 0, ry = 0, s = 1, to = {}, rz = 0] of parts) { const own = typeof n !== 'string', N = far && M[n + 'Far'] ? n + 'Far' : n, g = own ? n : Array.isArray(s) ? sized(N, s) : sculpted(N), k = Array.isArray(s) ? 1 : s; m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, rz, 'YXZ')), new THREE.Vector3(k, k, k)); for (const zn in g) (Z[to[zn] || zn] = Z[to[zn] || zn] || []).push(g[zn].clone().applyMatrix4(m)); }
    return Object.fromEntries(Object.entries(Z).map(([zn, L]) => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const A = new Float32Array(L.reduce((s, h) => s + h.attributes[k].array.length, 0)); let o = 0; for (const h of L) { A.set(h.attributes[k].array, o); o += h.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(A, n)); } g.userData.shadows = 1; return [zn, g]; })); };
  const shape = (parts, far) => { const O = join(parts, far); if (far) return O; const F = join(parts, 1), none = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) none.setAttribute(k, new THREE.Float32BufferAttribute([], n)); for (const z in O) O[z].userData.far = F[z] || none; return O; };
  const white = g => { const o = g.index ? g.toNonIndexed() : g; o.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 3).fill(1), 3)); return o; }, sheet = (zone, w, h) => ({ [zone]: white(new THREE.PlaneGeometry(w, h)) }); // a printed board, seen from +Z
  const put = (parts, x, z, ry = 0, y = 0) => parts.map(([n, a = 0, b = 0, c = 0, r = 0, ...o]) => [n, x + a * cos(ry) + c * sin(ry), y + b, z - a * sin(ry) + c * cos(ry), r + ry, ...o]); // a group of parts turned then moved

  // ---------- cars ----------
  const YACHT = { front: [1.95, 0.42, 0.78], rear: [-1.6, 0.42, 0.79], radius: 0.42, // axles [x, y, z of the wheel on the right], radius of a wheel
    pipes: [-2.79, 0.31, 0.48], tail: [-2.6, 0.66, 0.76], headlights: [2.25, 0.9, 0.47], // mouths of the two side pipes, lamps: [x, y, z on the right]
    driver: [-0.84, 0, -0.29], neck: [-0.95, 1.22, -0.29], spare: [-2.32, 0.99, 0, -0.6], // driver, where the scarf is tied, the spare wheel lying on the tail (its slope, rad)
    length: 5.6, width: 2.08, height: 1.55 };
  const AXLES = [[1.72, -1.5], [1.68, -1.45], [1.45, -1.35], [1.55, -1.4], [1.42, -1.3], [1.5, -1.35]]; // as PARKED in the Blender script
  const LIVERY = ['cream', 'green', 'burgundy', 'navy'], dress = (a, b) => ({ paint: 'lacquer_' + a, paint2: 'lacquer_' + b });
  const spare = () => ['spareWheel', YACHT.spare[0], YACHT.spare[1], YACHT.spare[2], 0, 0.94, {}, YACHT.spare[3]];
  const wheels4 = () => [YACHT.front, YACHT.rear].flatMap(([x, y, z]) => SIDES.map(s => ['yachtWheel', x, y, s * z]));
  Object.assign(SHAPES, {
    // the race car without its wheels, driver nor scarf: zone paint is the livery
    yachtBodyExtravaganza: far => shape([['yacht'], spare()], far),
    yachtWheelExtravaganza: far => shape([['yachtWheel']], far), // radius 0.42, origin at the hub, axle along Z
    yachtDriverExtravaganza: far => shape([['driver', ...YACHT.driver]], far), // in the frame of the car
    yachtScarfExtravaganza: far => shape([['scarf']], far), // origin at YACHT.neck, blown along -X
    // the whole car at rest: k = 0 cream, 1 bottle green, 2 burgundy, 3 night blue; driver = 0: empty, on show
    yachtExtravaganza: (k = 0, driver = 1, far) => shape([['yacht', 0, 0, 0, 0, 1, dress(LIVERY[k % 4], LIVERY[k % 4])], spare(), ...wheels4(), ...(driver ? [['driver', ...YACHT.driver], ['scarf', ...YACHT.neck]] : [])], far),
    // six models of parked cars: 0 limousine, 1 town car, 2 coupé, 3 tourer, 4 taxi, 5 delivery van; c = colour, 0 to 7
    carParkedExtravaganza: (k = 0, c = 0, far) => { k %= 6; const names = Object.keys(PAINTS), a = names[c % 8], b = k === 4 || c % 3 === 0 ? 'black' : c % 3 === 1 ? a : a === 'black' ? 'burgundy' : 'black', to = dress(a, b); return shape([['car' + k, 0, 0, 0, 0, 1, to], ...AXLES[k].flatMap(x => SIDES.map(s => ['carWheel', x, 0.38, s * 0.71, s < 0 ? PI : 0, 1, to]))], far); }
  });

  // ---------- people ----------
  // [head, coat, legs, tie, hair, skin, size, ribbon of the hat]; women: [head, dress 0 short 1 long 2 with a fur, its colour, its fringe, hair, skin, size]
  const MEN = [[0, 'black', 'black', 'white', 'hairDark', 'skinA', 1, 'black'], [1, 'black', 'black', 'white', 'hairBrown', 'skinA', 1.02, 'grey'], [2, 'ivory', 'ivory', 'navy', 'hairBlond', 'skinA', 0.99, 'burgundy'], [3, 'navy', 'black', 'black', 'hairDark', 'skinB', 1.01, 'black'], [4, 'burgundy', 'black', 'black', 'hairGrey', 'skinA', 0.97, 'black'], [5, 'black', 'grey', 'white', 'hairDark', 'skinC', 1, 'black']];
  const WOMEN = [[8, 0, 'gold', 'champagne', 'hairDark', 'skinA', 0.97], [10, 1, 'ivory', 'silver', 'hairBlond', 'skinA', 1], [9, 2, 'burgundy', 'gold', 'hairRed', 'skinA', 0.96], [12, 0, 'teal', 'silver', 'hairBlond', 'skinB', 0.95], [11, 1, 'green', 'gold', 'hairDark', 'skinC', 1.01], [13, 2, 'rose', 'ivory', 'hairBrown', 'skinA', 0.97]];
  const HATS = { 1: 'black', 2: 'straw', 3: 'grey', 5: 'black', 9: 'cream', 11: 'gold', 13: 'ivory' }, cloth = c => 'cloth_' + c;
  const dressed = (body, k, coat, legs, tie, hair, skin, size, ribbon, hat) => { const to = { coat: cloth(coat), legs: cloth(legs), tie: cloth(tie), hair, skin, hat: cloth(hat || HATS[k] || 'black'), band: cloth(ribbon || 'black') }; return [[body, 0, 0, 0, 0, size, to], ['head' + k, 0, (body === 'man_sit' ? 1.05 : 1.47) * size, 0, 0, size, to]]; };
  const manOf = (k, pose) => { const [h, ...o] = MEN[k %= 6], s = o[5], name = ['rest', 'glass', 'cheer', 'sit', 'hold'][pose]; return [...dressed('man_' + name, h, ...o), ...(pose === 1 ? [['coupe', 0.33 * s, 1.21 * s, 0.17 * s]] : [])]; };
  const womanOf = (k, pose) => { const [h, d, dress, trim, hair, skin, s] = WOMEN[k %= 6], body = [['woman0_glass', 'woman1_rest', 'woman2_rest'][d], ['woman0_glass', 'woman1_glass', 'woman0_glass'][d], 'woman0_cheer', ['woman0_sit', 'woman0_sit', 'woman2_sit'][d], ['woman0_hold', 'woman1_hold', 'woman0_hold'][d], 'woman0_swing'][pose], to = { dress: cloth(dress), trim: cloth(trim), trimHead: cloth(trim), hair, skin, hat: cloth(HATS[h] || 'ivory'), band: cloth(trim), fur: cloth(k & 1 ? 'grey' : 'white'), feather: cloth(h === 8 ? 'ivory' : 'green') };
    return [[body, 0, 0, 0, 0, s, to], ['head' + h, 0, (pose === 3 ? 0.99 : 1.41) * s, 0, 0, s * 0.95, to], ...(/glass/.test(body) ? [['coupe', 0.33 * s, 1.1 * s, 0.146 * s]] : [])]; };
  const someone = (i, pose) => i & 1 ? womanOf(i >> 1, pose) : manOf(i >> 1, pose), coupleOf = k => [...put(manOf(k, 4), -0.2, 0), ...put(womanOf(k * 5 + 1, 4), 0.22, 0, PI)];
  const service = (body, head, coat, legs, hat = coat, skin = 'skinA', hair = 'hairDark', size = 1) => dressed(body, head, coat, legs, 'black', hair, skin, size, 'brassCloth', hat);
  const GROUPS = [[0, 3, 4], [2, 1, 9, 6], [8, 5, 10], [7, 11, 0, 4, 3]];
  Object.assign(SHAPES, {
    // six guests of each kind, k = 0 to 5. pose: 0 standing, 1 a glass in hand, 2 arms in the air, 3 seated (0.46 m, chair not included), 4 dancing with a partner, 5 dancing alone (women)
    manExtravaganza: (k = 0, pose = 0, far) => shape(manOf(k, pose), far),
    womanExtravaganza: (k = 0, pose = 0, far) => shape(womanOf(k, pose), far),
    coupleExtravaganza: (k = 0, far) => shape(coupleOf(k), far), // dancing, turns round its origin
    // guests talking in a ring, k = 0 to 3: three to five people, 1.8 m across
    groupExtravaganza: (k = 0, far) => shape(GROUPS[k % 4].flatMap((w, i, L) => { const a = i / L.length * 2 * PI + k; return put(someone(w, i % 2), cos(a) * 0.75, sin(a) * 0.75, PI - a + 0.25 * sin(i * 7)); }), far),
    waiterExtravaganza: (k = 0, far) => shape([...dressed('man_tray', k & 1 ? 4 : 0, 'white', 'black', 'black', k & 1 ? 'hairGrey' : 'hairDark', k & 1 ? 'skinA' : 'skinC', 1), ['tray', 0.18, 1.55, 0.36]], far),
    // luggage = 1: pushing the loaded trolley of the terminal; 0: at a door, on guard
    porterExtravaganza: (luggage = 1, far) => shape(luggage ? [...service('man_push', 7, 'red', 'black'), ['trolley', 1.62, 0, 0]] : service('man_guard', 7, 'red', 'black'), far),
    policemanExtravaganza: far => shape(service('man_stop', 6, 'navy', 'navy'), far), // one hand up, the other arm closing the street
    // k: 0 saxophone, 1 trumpet, 2 double bass, 3 bandoneon
    musicianExtravaganza: (k = 0, far) => shape([...dressed(['man_play', 'man_horn', 'man_play', 'man_squeeze'][k %= 4], [0, 4, 0, 5][k], k === 3 ? 'black' : 'ivory', 'black', 'burgundy', ['hairDark', 'hairGrey', 'hairDark', 'hairBrown'][k], ['skinC', 'skinB', 'skinC', 'skinA'][k], 1, 'black'), [['sax', 'trumpet', 'bass', 'bandoneon'][k], k === 2 ? 0.02 : 0, 0, 0]], far),
    musicStandExtravaganza: far => shape([['musicStand']], far)
  });

  // ---------- trees and gardens ----------
  const one = (name, n = 1) => n > 1 ? (k = 0, far) => shape([[name + (k % n)]], far) : far => shape([[name]], far);
  // a tree on the horizon: each of its clumps an octahedron of the same size and shade, its trunk a post of three sides (userData.afar, src/render/cells.js)
  const far3 = (g, trunk) => { const p = g.attributes.position.array, n = p.length / 3, up = Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), A = { position: [], normal: [], uv: [], color: [] }, face = (a, b, c, k) => { const q = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(); for (const v of [a, b, c]) { A.position.push(v.x, v.y, v.z); A.normal.push(q.x, q.y, q.z); A.uv.push(0, 0); A.color.push(...k); } }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(j => Math.round(p[i * 3 + j] * 50)).join(); if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); if (i % 3) up[top(i)] = top(i - 1); }
    const B = new Map(); for (let i = 0; i < n; i++) { const r = trunk ? 0 : top(i), b = B.get(r) || B.set(r, { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], c: [0, 0, 0], n: 0 }).get(r); b.n++; for (let j = 0; j < 3; j++) { b.lo[j] = Math.min(b.lo[j], p[i * 3 + j]); b.hi[j] = Math.max(b.hi[j], p[i * 3 + j]); b.c[j] += g.attributes.color.array[i * 3 + j]; } }
    for (const { lo, hi, c, n } of B.values()) { const k = c.map(v => v / n), [x, y, z] = lo.map((v, j) => (v + hi[j]) / 2), [a, b, d] = lo.map((v, j) => (hi[j] - v) / 2 * 1.12); if (trunk) { const at = (i, h, r) => V(Math.cos(i * 2.094) * r, h, Math.sin(i * 2.094) * r), h = lo[1] + (hi[1] - lo[1]) * 0.8; for (let i = 0; i < 3; i++) { face(at(i, lo[1], 0.42), at(i, h, 0.2), at(i + 1, h, 0.2), k); face(at(i, lo[1], 0.42), at(i + 1, h, 0.2), at(i + 1, lo[1], 0.42), k); } } else for (const u of SIDES) for (const v of SIDES) for (const w of SIDES) { const P = [V(x + u * a, y, z), V(x, y + v * b, z), V(x, y, z + w * d)]; if (u * v * w < 0) P.reverse(); face(...P, k); } }
    const o = new THREE.BufferGeometry(); for (const k in A) o.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); return o; };
  const tree = (name, n) => { const f = one(name, n); return (k = 0, far) => { const O = f(k, far); if (!far) for (const z in O) O[z].userData.afar = far3(O[z].userData.far, /bark/.test(z)); return O; }; };
  const bloomed = (name, ry = 0) => (c = 0, far) => shape([[name, 0, 0, 0, ry, 1, { bloom: BLOOM[c % BLOOM.length] }]], far), BLOOM = ['bloomWhite', 'bloomBurgundy', 'bloomRose', 'bloomBlue'];
  const canvas = name => (c = 0, far) => shape([[name, 0, 0, 0, 0, 1, { canvas: CANVAS[c % 3], deckcloth: CANVAS[c % 3], chaircloth: CANVAS[c % 3], paint: ['lacquer_burgundy', 'lacquer_green', 'lacquer_navy', 'lacquer_ivory'][c % 4] }]], far), CANVAS = ['canvas', 'canvasG', 'canvasN'];
  const FLAG = [{ flag: 'flagBurgundy', flagMid: 'flagGold' }, { flag: 'flagNavy', flagMid: 'flagIvory' }, { flag: 'flagGreen', flagMid: 'flagGold' }, { flag: 'flagIvory', flagMid: 'flagBurgundy' }];
  const lacquered = (c, rest = {}) => ({ lacquer: 'lacquer_' + ['green', 'burgundy', 'black', 'navy'][c % 4], ...rest });
  Object.assign(SHAPES, {
    oakExtravaganza: tree('oak', 2), chestnutExtravaganza: tree('chestnut', 2), planeExtravaganza: tree('plane', 4), // plane 2 and 3: street trees, narrower
    cedarExtravaganza: tree('cedar', 2), poplarExtravaganza: tree('poplar', 2), pineExtravaganza: tree('pine', 2), palmExtravaganza: one('palm', 2),
    yewExtravaganza: one('yew', 5), // clipped: cone, ball, tiers, column, spiral
    tubExtravaganza: (k = 0, c = 2, far) => shape([['tub' + k % 4, 0, 0, 0, 0, 1, lacquered(c, { bloom: BLOOM[c % 4] })]], far), // in a tub: bay ball, box cone, palm, flowers
    hedgeExtravaganza: (L = 4, H = 1.1, W = 0.8, far) => shape([['hedge', 0, 0, 0, 0, [L, H, W]]], far), // L m along X, its foot H m deep
    parterreExtravaganza: bloomed('parterre'), rosebedExtravaganza: bloomed('rosebed'), hydrangeaExtravaganza: bloomed('hydrangea'), flowerUrnExtravaganza: bloomed('flowerUrn'), // c: 0 white, 1 burgundy, 2 rose, 3 blue
    urnExtravaganza: one('urn'), vaseExtravaganza: (c = 0, far) => shape([['vase', 0, 0, 0, 0, 1, lacquered(c + 2, { bloom: BLOOM[c % 4] })]], far),

    // ---------- the estate ----------
    statueExtravaganza: (k = 0, gilt = 0, far) => shape([['statue' + k % 3, 0, 0, 0, 0, 1, { statue: gilt ? 'gilt' : 'statue' }]], far), // 0 lamp bearer, 1 dancer with a hoop, 2 herald before a sunburst
    stoneBenchExtravaganza: one('stoneBench'), parkBenchExtravaganza: one('parkBench'), lanternLowExtravaganza: one('lanternLow'), lanternPostExtravaganza: one('lanternPost'),
    paperLightsExtravaganza: one('paperLights'), // 8 m along X, origin in the middle at the height of the ends
    marqueeExtravaganza: canvas('marquee'), buffetExtravaganza: one('buffet'), chairExtravaganza: one('chair'),
    // a round table and its four chairs; guests = 1: with the people of supper k on them
    supperExtravaganza: (k = 0, guests = 1, far) => shape([['table'], ...[0, 1, 2, 3].flatMap(i => { const a = i * PI / 2 + 0.3, x = cos(a) * 1.05, z = sin(a) * 1.05, r = PI - a; return [['chair', x, 0, z, r], ...(guests ? put(someone((k * 5 + i * 3) % 12, 3), x, z, r) : [])]; })], far),

    // ---------- the coast ----------
    deckchairExtravaganza: canvas('deckchair'), parasolExtravaganza: canvas('parasol'), bathingCabinExtravaganza: canvas('cabin'), iceCreamCartExtravaganza: canvas('iceCart'),
    mastExtravaganza: one('mast'), // bare staff; its flag hangs at y = 8.25
    flagExtravaganza: (c = 0, far) => shape([['flagCloth', 0, 0, 0, 0, 1, FLAG[c % 4]]], far), // 2.6 x 1.5 m along +X, its upper corner at the origin
    flagMastExtravaganza: (c = 0, far) => shape([['mast'], ['flagCloth', 0.06, 8.25, 0, 0, 1, FLAG[c % 4]]], far),
    bannerExtravaganza: (c = 0, far) => shape([['banner', 0, 0, 0, 0, 1, FLAG[c % 4]]], far), // a standard hung across Z, 5.4 m
    pennantsExtravaganza: one('pennants'), // 8 m along X, origin in the middle at the height of the ends

    // ---------- the port ----------
    trunksExtravaganza: one('trunks', 3), cratesExtravaganza: one('crates'), mailSacksExtravaganza: one('sacks'), trolleyExtravaganza: one('trolley'), handTruckExtravaganza: one('handTruck'), capstanExtravaganza: one('capstan'), ropeCoilExtravaganza: one('ropeCoil'),

    // ---------- the town and the avenue ----------
    letterBoxExtravaganza: (c = 0, far) => shape([['letterBox', 0, 0, 0, 0, 1, lacquered(c)]], far), hydrantExtravaganza: one('hydrant'),
    newsstandExtravaganza: (c = 0, far) => shape([['newsstand', 0, 0, 0, 0, 1, { ...lacquered(c), canvas: CANVAS[(c + 1) % 3] }], [sheet('press', 2.6, 1.15), 0, 1.68, -0.53], [sheet('press', 2.6, 0.62), 0, 0.46, 0.47]], far),
    clockExtravaganza: (h = 11, mn = 8, far) => { const t = mn / 60 * 2 * PI, u = (h % 12 + mn / 60) / 12 * 2 * PI; return shape([['clock'], ...SIDES.flatMap(s => [['clockHand', 0, 4.06, s * 0.2, 0, 1, {}, -s * t], ['clockHand', 0, 4.06, s * 0.192, 0, 0.66, {}, -s * u]])], far); },
    awningExtravaganza: canvas('awning'), // 3 m along X, its back at z = 0
    ticketBoothExtravaganza: (c = 1, far) => shape([['booth', 0, 0, 0, 0, 1, lacquered(c)]], far),
    // bills k = 0 to 5: Solstice, Cabaret Rouge, Moonlight, the liner, the Grand Prix, the exhibition
    easelExtravaganza: (k = 0, far) => shape([['easel'], [sheet('bill' + k % 6, 0.84, 1.24), 0, 1.14, 0.015]], far),
    posterExtravaganza: (k = 0, far) => shape([[sheet('bill' + k % 6, 1.4, 2.1), 0, 1.05, 0.02]], far), // pasted on a wall at z = 0
    posterColumnExtravaganza: (k = 0, far) => shape([['column', 0, 0, 0, 0, 1, lacquered(k)], ...[0, 1, 2].map(i => [{ ['bill' + (k + i) % 6]: white(new THREE.CylinderGeometry(0.716, 0.716, 2.1, 4, 1, true, i * 2 * PI / 3 + 0.08, 2 * PI / 3 - 0.16)) }, 0, 1.72, 0])], far),
    // velvet ropes on brass posts, n spans of 1.5 m along X from the origin, a post at each end
    ropesExtravaganza: (n = 4, far) => shape(Array.from({ length: n + 1 }, (_, i) => [['ropePost', i * 1.5], ...(i < n ? [['ropeSpan', i * 1.5]] : [])]).flat(), far),
    flowerCartExtravaganza: canvas('flowerCart'),

    // ---------- the exhibition ----------
    poolExtravaganza: one('pool'), // mirror of water, 12 x 5 m, zone pool
    // a car on its turntable, 6.8 m across: k = 0 to 5 a parked model, 6 the yacht
    showCarExtravaganza: (k = 6, c = 0, far) => shape([['dais', 0, 0, 0, 0, 1, { lacquer: 'lacquer_black' }], [k > 5 ? SHAPES.yachtExtravaganza(c, 0, far) : SHAPES.carParkedExtravaganza(k, c, far), 0, 0.43, 0, 0.5]], far),

    // ---------- rocks ----------
    rockExtravaganza: (k = 0, L = 6, H = 3, W = 5, far) => shape([['rock' + k % 4, 0, 0, 0, 0, [L, H, W]]], far), // stretched to L x H x W, its foot 0.4 H deep
    lighthouseRockExtravaganza: one('lightRock') // 46 x 40 m at the water, a round paved terrace at y = 3, 24 m across, steps towards +X
  });
  // ---------- materials ----------
  const CLOTH = { black: 0x26252e, navy: 0x25345c, ivory: 0xe2d6bc, burgundy: 0x7e2238, grey: 0x82848c, white: 0xf0ece2, gold: 0xd0a24a, champagne: 0xeed6a4, silver: 0xc4ccd4, teal: 0x2e7c7c, green: 0x1e6a50, rose: 0xd88c90, cream: 0xe8dcc0, straw: 0xd8bc78, red: 0x9c2430 };
  const skin = h => { const V = { vertexColors: true }, D = { ...V, side: h.THREE.DoubleSide }, of = (name, c, o = V, ...a) => { const m = h.mat(name, { ...o, c }, ...a); if (!o.transparent) m.userData.family = name + a + (o.side ? '2' : '') + (o.emis ? 'e' : ''); return m; }, matter = (c, o) => of('matterLivingExtravaganza', c, o), glow = c => matter(c, { ...V, emis: 1 }), leaves = c => of('leavesExtravaganza', c), yew = c => of('yewExtravaganza', c), bloom = c => of('bloomExtravaganza', c), bark = c => of('barkLivingExtravaganza', c), S = {};
    for (const n in PAINTS) S['lacquer_' + n] = of('lacquerExtravaganza', PAINTS[n]);
    for (const n in CLOTH) S[cloth(n)] = matter(CLOTH[n]);
    S.cloth_brassCloth = matter(0xd8b058); for (let k = 0; k < 6; k++) S['bill' + k] = h.mat('billExtravaganza', V, k);
    const o = { paint: S.lacquer_cream, paint2: S.lacquer_cream, lacquer: S.lacquer_green, brass: matter(0xd8b058), gilt: matter(0xe0b450), dark: matter(0x1c1a1a), leather: matter(0x9c5a30), leatherDark: matter(0x5c3420), leatherGreen: matter(0x38523e), glass: matter(0x9ab4c4, { ...D, transparent: true, opacity: 0.35 }), pane: matter(0x33435a), paneLit: glow(0xe8b060), tyre: matter(0x1e1d1e), whitewall: matter(0xe8e0d0), headlight: glow(0xffe6b0), tail: glow(0xff3a24), dial: glow(0xffe2a8), lamp: glow(0xffdc98), lampRose: glow(0xffa890), lampGreen: glow(0xc8e8a8), plate: matter(0xe4d8b8), wood: of('plankLivingExtravaganza', 0xa06a3c), woodDark: of('plankLivingExtravaganza', 0x5e3a22), ivoryPaint: matter(0xeae0cc),
      coat: matter(0x1e2436), glove: matter(0x6a4226), legs: matter(0x22222a), skin: matter(0xd8a888), skinA: matter(0xe0b090), skinB: matter(0xc08a62), skinC: matter(0x7c4e34), cap: matter(0x6e4424), scarf: matter(0xf6f0e4, D), shirt: matter(0xf2eee4), shoe: matter(0x1a181a), stocking: matter(0xd8b498), lips: matter(0xa02030), peak: matter(0x141316), hairDark: matter(0x2a201c), hairBrown: matter(0x5c3a22), hairBlond: matter(0xc89c50), hairGrey: matter(0xa8a49c), hairRed: matter(0x94482a), glassware: matter(0xf4ecc8), linen: matter(0xf0ead8), sack: matter(0xc4b088), velvet: matter(0x8e2038), fruit: matter(0xc86a30), tin: matter(0xa4acb0),
      iron: matter(0x3a4240), ironRed: matter(0xa83428), rope: matter(0xb89a64), soil: matter(0x46382a), pool: matter(0x2c4a66), marble: of('marbleLivingExtravaganza', 0xe6dcc8), statue: matter(0xb8924c), rock: of('rockExtravaganza', 0xa8a49e),
      leaf: leaves(0x587a42), leafDark: leaves(0x3e5e38), leafLight: leaves(0x789050), leafPale: leaves(0x86985a), needles: yew(0x46684e), needlesDark: yew(0x345240), needlesLight: yew(0x668252), yew: yew(0x3c6440), frond: of('leavesExtravaganza', 0x4c7444, D), frondLight: of('leavesExtravaganza', 0x7c9450, D), bark: bark(0x7c6450), pinebark: bark(0xa0704e), palmbark: bark(0x94785a), planebark: of('planebarkExtravaganza', 0xffffff),
      bloomWhite: bloom(0xfff8ea), bloomBurgundy: bloom(0xc03050), bloomRose: bloom(0xf0a0a4), bloomBlue: bloom(0xa0b0e0), press: h.mat('pressExtravaganza', V), canvas: of('stripesExtravaganza', 0xffffff, D, '#731f35'), canvasG: of('stripesExtravaganza', 0xffffff, D, '#125844'), canvasN: of('stripesExtravaganza', 0xffffff, D, '#24406a'),
      flagBurgundy: matter(0x8a2440, D), flagNavy: matter(0x24386a, D), flagGreen: matter(0x1e6a50, D), flagGold: matter(0xe0b450, D), flagIvory: matter(0xf0e4cc, D) };
    return Object.assign(S, o, { bloom: o.bloomWhite, bloomB: o.bloomBurgundy, bloomC: o.bloomRose, flag: o.flagBurgundy, flagMid: o.flagGold }); };
  const GLOWS = new Set(['headlight', 'tail', 'dial', 'lamp', 'lampRose', 'lampGreen', 'paneLit']);
  // an assembly as one geometry, the colour of each zone in the vertices: for what moves or is placed in number, one draw call. paint = { zone: colour } instead of the skin's. lit = 0: all but the lamps, for solidMat(h); lit = 1: the lamps alone, for solidMat(h, 1)
  const solid = (o, skin, paint = {}, lit = 0) => { const A = { position: [], normal: [], uv: [], color: [] }, c = new THREE.Color(); for (const [z, g] of Object.entries(o)) { if (GLOWS.has(z) !== !!lit) continue; c.set(paint[z] ?? skin[z].color); for (const k of ['position', 'normal', 'uv']) for (const v of g.attributes[k].array) A[k].push(v); const C = g.attributes.color.array; for (let i = 0; i < C.length; i += 3) A.color.push(C[i] * c.r, C[i + 1] * c.g, C[i + 2] * c.b); }
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); return g; };
  window.LIVING_EXTRAVAGANZA = { skin, solid, solidMat: (h, lit = 0) => h.mat('matterLivingExtravaganza', { vertexColors: true, side: lit ? h.THREE.FrontSide : h.THREE.DoubleSide, emis: lit }), YACHT, PAINTS, CLOTH };
})();
