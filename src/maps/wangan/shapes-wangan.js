// Shapes specific to "wangan": completes the shapes.js catalogue (same conventions: assembly = list of boxes with zones). See docs/methods/SCENERY.md.
// Frame: origin at the foot of the object; for what sits on the road (toll), X across (positive to the right), Z toward the rear.
(function () {
  const forge = (...a) => SHAPES.forgeWangan(...a), V = (...a) => new THREE.Vector3(...a);
  const U = (x, y, w, h) => [x / 256, 1 - (y + h) / 128, (x + w) / 256, 1 - y / 128], front = r => ({ uv: { Z: r, z: r } }); // a drawing of the sheet ecriteauxWangan (textures-wangan.js), on the faces along Z
  Object.assign(SHAPES, {
    // tower crane: 60 m lattice mast, 50 m triangular jib towards +X, counter-jib and ballast towards -X, cab under the jib, tip and its ties, trolley and hook block
    grueWangan: () => forge(f => { const bar = (a, b, w = 0.12) => f.beam('craneEdge', a, b, w, w, 1, { skip: 'xX' }), S = [-1, 1];
      f.box('concretePart', 7, 1.2, 7, 0, 0.6, 0); for (const x of S) for (const z of S) bar([x, 1, z], [x, 60, z], 0.3);
      for (let i = 0; i < 19; i++) { const y = 1.4 + i * 3, a = i & 1 ? 1 : -1; for (const s of S) { bar([a, y, s], [-a, y + 3, s]); bar([s, y, -a], [s, y + 3, a]); } if (i % 6 === 5) f.box('machinery', 2.6, 0.12, 2.6, 0, y, 0); }
      f.box('craneEdge', 2.8, 0.8, 2.8, 0, 60, 0); bar([0, 62.3, 0], [50, 62.3, 0], 0.24); for (const s of S) { bar([0, 60.9, s * 0.8], [50, 60.9, s * 0.8], 0.2); bar([s, 60.4, 0], [0, 69, 0], 0.26); }
      for (let x = 0; x < 48; x += 4) { for (const s of S) { bar([x, 60.9, s * 0.8], [x + 2, 62.3, 0]); bar([x + 2, 62.3, 0], [x + 4, 60.9, s * 0.8]); } bar([x, 60.9, -0.8], [x + 4, 60.9, 0.8], 0.1); }
      f.box('craneEdge', 17, 0.4, 2, -9, 60.9, 0); for (const s of S) { f.box('craneEdge', 17, 0.08, 0.08, -9, 62.1, s); for (let x = -17; x < -1; x += 3) f.box('craneEdge', 0.08, 1.1, 0.08, x, 61.6, s); } for (let k = 0; k < 4; k++) f.box('concretePart', 0.85, 3, 2.6, -16.4 + k, 59.6, 0); f.box('machinery', 2.6, 1.6, 1.6, -11, 61.9, 0);
      for (const [x, y] of [[18, 62.3], [40, 62.3], [-16, 61.1]]) bar([0, 68.8, 0], [x, y, 0], 0.16);
      f.box('cabin', 2.4, 0.9, 2, 1.8, 58.1, 1.9); f.box('pane', 2.3, 1.2, 1.9, 1.8, 59.1, 1.9); f.box('cabin', 2.5, 0.2, 2.1, 1.8, 59.8, 1.9);
      f.box('noir', 1.6, 0.6, 1.5, 30, 60.5, 0); for (const s of S) f.box('noir', 0.09, 22, 0.09, 30 + s * 0.35, 49.4, 0); f.box('redTone', 1.1, 1.3, 0.6, 30, 37.8, 0); f.beam('noir', [30, 37.2, 0], [30, 36.4, 0], 0.2); }),
    // toll booth on its island (6 m apart): rounded nose and its striped cushion, cabin with a glazed band between posts, desk lamp, roof, the closed arm across the lane towards +X
    guichetWangan: () => forge(f => { f.box('concretePart', 2.2, 0.4, 6, 0, 0.2, 0.4); f.cyl('concretePart', [0, 0, 3.4], [0, 0.4, 3.4], 1.1, 1.1, 10); f.cyl('nose', [0, 0.4, 3.5], [0, 1.4, 3.5], 0.55, 0.55, 8);
      f.box('whiteN', 1.7, 1.05, 2.5, 0, 0.92, 0); f.box('green', 1.74, 0.22, 2.54, 0, 1.3, 0); f.box('noir', 1.66, 1.1, 2.46, 0, 2, 0); f.box('light', 1.1, 0.9, 2.5, 0, 2, 0, { skip: 'yY' }); f.box('light', 1.7, 0.9, 1.7, 0, 2, 0.1, { skip: 'yYzZ' });
      for (const x of [-0.82, 0.82]) for (const z of [-1.2, 0, 1.2]) f.box('whiteN', 0.1, 1.2, 0.1, x, 2, z); f.box('whiteN', 2.3, 0.22, 3.2, 0, 2.7, 0); f.box('machinery', 0.9, 0.5, 0.9, 0.2, 3.05, -0.6);
      f.box('noir', 0.35, 1.1, 0.35, 0.8, 0.95, 2.1); f.box('nose', 3.3, 0.14, 0.1, 2.6, 1.35, 2.1); }, { nose: [2, 1] }),
    // toll canopy, L m across: roof slab with its fascia, cross beams, eight sodium strips, columns on the islands and at both ends, off the carriageway (half-width W); the sign over the fascia, a red cross over each closed lane
    auventWangan: (L, W) => forge(f => { f.box('concreteGray', L, 0.3, 13.6, 0, 8.75, 0); for (const z of [-7, 7]) { f.box('whiteN', L + 0.4, 1, 0.3, 0, 8.6, z); f.box('green', L + 0.44, 0.3, 0.34, 0, 8.4, z); } for (const x of [-1, 1]) f.box('whiteN', 0.3, 1, 14, x * (L / 2 + 0.05), 8.6, 0);
      for (const z of [-4.6, 4.6]) f.box('machinery', L, 0.55, 0.35, 0, 8.3, z); for (let x = -L / 2 + 3; x < L / 2; x += 6) f.box('machinery', 0.3, 0.45, 13, x, 8.38, 0); for (let i = 0; i < 8; i++) f.box('light', 4.4, 0.14, 0.6, (i - 3.5) * L / 8, 8.1, i & 1 ? 2.2 : -2.2);
      for (const s of [-1, 1]) for (const x of [L / 2 - 0.4, W + 8, W + 2.2]) for (const z of [-4.6, 4.6]) { f.box('machinery', 0.45, 8.2, 0.45, s * x, 4.1, z); f.box('concretePart', 0.9, 0.9, 0.9, s * x, 0.3, z); }
      f.box('noir', 25, 2.7, 0.3, 0, 10.6, 6.9); f.box('sign', 24.4, 2.3, 0.1, 0, 10.6, 7.06, { skip: 'xXyYz', ...front(U(0, 24, 256, 24)) }); for (const x of [-11, -4, 4, 11]) f.beam('machinery', [x, 8.9, 5], [x, 11.4, 6.7], 0.18);
      for (const s of [-1, 1]) for (const e of [5, 11, 17]) { f.box('noir', 1.7, 1.7, 0.3, s * (W + e) - 3 * s, 7.3, 6.6); f.box('sign', 1.4, 1.4, 0.1, s * (W + e) - 3 * s, 7.3, 6.78, { skip: 'xXyYz', ...front(U(224, 48, 16, 16)) }); } }),
    // tunnel head, seen by the car that arrives (+Z): retaining wall with buttresses and louvred bays, moulding, coping and its railing, lit frame round the mouth, name board under its lamps, one signal per lane
    teteTunnelWangan: W => forge(f => { const X = W + 9.5, S = [-1, 1]; for (const s of S) { f.box('concretePart', 16, 17, 5, s * X, 8.5, -4);
        for (const k of [2.4, 6.6, 10.8, 15]) { f.box('concretePart', 1, 14.6, 1.1, s * (W + 1.5 + k), 7.3, -1); f.beam('concretePart', [s * (W + 1.5 + k), 14.5, -0.95], [s * (W + 1.5 + k), 16.6, -1.5], 1, 0.9); }
        for (const k of [4.5, 8.7, 12.9]) { f.box('noir', 2.6, 3, 0.2, s * (W + 1.5 + k), 11.6, -1.45); for (let y = 10.4; y < 13; y += 0.6) f.box('machinery', 2.6, 0.16, 0.3, s * (W + 1.5 + k), y, -1.35); }
        f.box('green', 0.8, 8.4, 1.2, s * (W + 1.05), 4.2, -1.3); f.box('light', 0.16, 7.6, 0.16, s * (W + 0.55), 4.2, -0.75); }
      f.box('concretePart', 2 * W + 4, 8.5, 5, 0, 12.75, -4); f.box('green', 2 * W + 2.9, 1, 1.2, 0, 8.7, -1.3); f.box('light', 2 * W + 1.2, 0.16, 0.16, 0, 8.1, -0.75); f.box('concretePart', 2 * W + 36, 0.5, 0.7, 0, 13.6, -1.3);
      f.box('concreteGray', 2 * W + 38, 1, 6.5, 0, 17.5, -4); for (const y of [18.6, 19.1]) f.box('machinery', 2 * W + 37, 0.09, 0.09, 0, y, -1.1); for (let x = -W - 18; x <= W + 18; x += 2.6) f.box('machinery', 0.1, 1.2, 0.1, x, 18.5, -1.1);
      f.box('noir', 2 * W, 1.9, 0.4, 0, 15.3, -1.25); f.box('sign', 2 * W - 0.6, 1.5, 0.1, 0, 15.3, -1, { skip: 'xXyYz', ...front(U(0, 0, 256, 24)) }); for (const x of [-6, -2, 2, 6]) { f.beam('machinery', [x, 16.4, -1.2], [x, 16.6, 0.1], 0.1); f.box('light', 1, 0.14, 0.4, x, 16.5, 0.1);
        f.box('noir', 1.6, 1.6, 0.4, x, 10.6, -1.2); f.box('sign', 1.35, 1.35, 0.1, x, 10.6, -0.96, { skip: 'xXyYz', ...front(U(x > 5 ? 224 : 240, 48, 16, 16)) }); } }),
    // height gauge, 26 m before each mouth: posts outside the walls, a beam, the striped bar hung from chains 5.8 m above the road, the round limit sign on the right
    gabaritWangan: W => forge(f => { for (const s of [-1, 1]) { f.box('concretePart', 1, 0.9, 1, s * (W + 1), 0.3, 0); f.box('machinery', 0.4, 8, 0.4, s * (W + 1), 4, 0); f.beam('machinery', [s * (W + 1), 6.4, 0], [s * (W - 0.6), 7.8, 0], 0.2); } f.box('machinery', 2 * W + 2.4, 0.4, 0.4, 0, 7.8, 0);
      for (let k = -3; k <= 3; k++) f.box('noir', 0.08, 1.2, 0.08, k * 2.4, 7, 0); f.box('nose', 2 * W + 1, 0.6, 0.35, 0, 6.1, 0); f.box('noir', 2.3, 2.3, 0.2, W - 1.6, 9.1, 0); f.box('sign', 2.1, 2.1, 0.1, W - 1.6, 9.1, 0.14, { skip: 'xXyYz', ...front(U(192, 48, 32, 32)) }); }, { nose: [4, 1] }),
    // inside the tunnel (half-width W, 8 m high): the steel ring at the joint of two tube elements; a pair of jet fans under the ceiling; an emergency station fixed to a wall (its face towards +Z): door, frame, extinguisher cabinet, telephone, lit signs seen along the road
    anneauWangan: W => forge(f => { for (const s of [-1, 1]) { f.box('machinery', 0.24, 8, 0.7, s * (W - 0.12), 4, 0); f.box('nose', 0.05, 1.2, 0.5, s * (W - 0.26), 1.7, 0, { skip: 'yY' }); } f.box('machinery', 2 * W, 0.3, 0.7, 0, 7.85, 0); }, { nose: [1, 1] }),
    ventilateurWangan: () => forge(f => { for (const x of [-1.1, 1.1]) { f.cyl('whiteN', [x, 7, -1.7], [x, 7, 1.7], 0.62, 0.62, 10, 0); for (const s of [-1, 1]) { f.cyl('orange', [x, 7, s * 1.45], [x, 7, s * 1.75], 0.72, 0.72, 10, 0); f.disc('noir', [x, 7, 0], [x, 7, s * 1.6], 0.64, 10); f.disc('machinery', [x, 7, 0], [x, 7, s * 1.64], 0.2, 6); f.box('noir', 1.1, 0.12, 0.12, x, 7.72, s); f.box('noir', 0.1, 0.4, 0.1, x, 7.7, s); } } }),
    secoursWangan: () => forge(f => { f.box('concreteGray', 5, 0.9, 0.5, 0, 0.45, 0.2); f.box('whiteN', 2.3, 2.9, 0.16, -0.9, 2.3, 0.08); f.box('green', 1.5, 2.2, 0.1, -0.9, 2, 0.18); f.box('noir', 0.12, 0.3, 0.12, -0.35, 1.95, 0.26); f.box('light', 2.3, 0.14, 0.2, -0.9, 3.85, 0.15);
      f.box('sign', 1.9, 0.95, 0.1, -0.9, 4.5, 0.12, { skip: 'z', uv: { Z: U(160, 64, 32, 16) }, zone: { x: 'noir', X: 'noir', y: 'noir', Y: 'noir' } }); f.box('sign', 0.12, 0.6, 1.2, 0.5, 4.5, 0.65, { uv: { x: U(160, 64, 32, 16), X: U(160, 64, 32, 16) }, zone: { y: 'noir', Y: 'noir', z: 'noir', Z: 'noir' } });
      f.box('redTone', 1, 1.3, 0.35, 1.4, 1.75, 0.18); f.box('sign', 0.9, 0.9, 0.1, 1.4, 3, 0.1, { skip: 'z', uv: { Z: U(128, 64, 32, 32) }, zone: { x: 'noir', X: 'noir', y: 'noir', Y: 'noir' } }); }),
    // partygoer: a dark standing silhouette (body, head), 1.75 m
    partygoer: () => [['payload', 0.5, 1.4, 0.32, 0, 0.7, 0], ['payload', 0.24, 0.26, 0.24, 0, 1.57, 0]],
    // lit quay bollard, 1.1 m: shaft and lit head
    bollardQuay: () => [['shaft', 0.22, 0.9, 0.22, 0, 0.45, 0], ['lampObj', 0.28, 0.22, 0.28, 0, 1, 0]],
    // pontoon: deck on floats, l m long (along X), 2.4 m wide
    pontoon: l => [['boards', l, 0.25, 2.4, 0, 0.45, 0], ...[-1, 1].map(sz => ['floater', l, 0.5, 0.4, 0, 0.1, sz * 0.95])],
    // stacked wooden pallets (n); wrapped crate placed on top or not
    pallets: (n, loadTest) => [...Array.from({ length: n }, (_, k) => ['wood', 1.2, 0.14, 1, 0, 0.07 + k * 0.15, 0]), ...(loadTest ? [['film', 1.1, 1, 0.95, 0, n * 0.15 + 0.5, 0]] : [])],
    // carousel, 16 m across: round deck, mirrored drum, a roof of red and white panels with its scalloped border, ten galloping horses on their poles; it turns around Y
    manegeWangan: () => forge(f => { const C = (r, a, y) => V(Math.cos(a) * r, y, Math.sin(a) * r), N = 16, q = 2 * Math.PI / N; f.cyl('boards', [0, 0, 0], [0, 0.55, 0], 7.5, 7.5, N); f.cyl('gold', [0, 0.4, 0], [0, 0.6, 0], 7.65, 7.65, N, 0); f.cyl('redTone', [0, 0.5, 0], [0, 1.4, 0], 1.9, 1.9, 10, 0); f.cyl('light', [0, 1.4, 0], [0, 4.6, 0], 1.6, 1.6, 10, 0); f.cyl('gold', [0, 4.6, 0], [0, 6.4, 0], 2, 2.6, 10, 0);
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; f.beam('gold', [Math.cos(a) * 1.65, 1.4, Math.sin(a) * 1.65], [Math.cos(a) * 1.65, 4.6, Math.sin(a) * 1.65], 0.14); }
      for (let i = 0; i < N; i++) { const a = i * q, b = a + q, z = i & 1 ? 'redTone' : 'whiteN', w = i & 1 ? 'whiteN' : 'redTone'; f.quad(z, C(8, b, 6.5), C(8, a, 6.5), C(2.4, a, 8.6), C(2.4, b, 8.6)); f.quad(z, C(2.4, b, 8.6), C(2.4, a, 8.6), C(0.3, a, 10.2), C(0.3, b, 10.2)); f.quad('whiteN', C(8, a, 6.5), C(8, b, 6.5), C(2, b, 6.6), C(2, a, 6.6));
        f.quad(w, C(8, b, 6), C(8, a, 6), C(8, a, 6.6), C(8, b, 6.6)); f.quad(w, C(8, a, 6), C(8, b, 6), C(8, a + q / 2, 5.55)); } // each border panel ends in a point
      f.cyl('gold', [0, 10, 0], [0, 11.2, 0], 0.32, 0.05, 6); f.quad('redTone', V(0, 10.9, 0), V(1.1, 11.1, 0), V(0, 11.4, 0)); f.quad('redTone', V(1.1, 11.1, 0), V(0, 10.9, 0), V(0, 11.4, 0));
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i & 1 ? 6.3 : 4, y = 1.95 + (i * 3 % 5) * 0.16, c = Math.cos(a), s = Math.sin(a), p = (u, v, w) => [c * (r + w) - s * u, y + v, s * (r + w) + c * u], H = ['whiteN', 'chestnut', 'whiteN', 'noir'][i % 4], M = H === 'noir' ? 'whiteN' : 'gold'; // u: forwards, v: up, w: outwards
        f.cyl('gold', p(0, y ? 0.6 - y : 0, 0), p(0, 6.6 - y, 0), 0.05, 0.05, 5, 0); f.beam(H, p(-0.65, 0, 0), p(0.6, 0.06, 0), 0.44, 0.52); f.beam(H, p(0.45, 0.1, 0), p(0.88, 0.82, 0), 0.24, 0.42, 0.7); f.beam(H, p(0.76, 0.84, 0), p(1.28, 0.55, 0), 0.22, 0.28, 0.65); f.beam(M, p(0.25, 0.32, 0), p(0.72, 0.98, 0), 0.1, 0.16); f.beam(M, p(-0.62, 0.15, 0), p(-1.05, -0.35, 0), 0.16, 0.2, 0.5); f.beam('redTone', p(-0.28, 0.27, 0), p(0.26, 0.29, 0), 0.5, 0.14);
        for (const w of [-0.15, 0.15]) { f.beam(H, p(0.5, -0.12, w), p(0.9, -0.4, w), 0.14); f.beam(H, p(0.88, -0.38, w), p(0.72, -0.78, w), 0.1); f.beam(H, p(-0.55, -0.12, w), p(-0.78, -0.5, w), 0.16); f.beam(H, p(-0.77, -0.48, w), p(-1.02, -0.85, w), 0.1); } } }),
    // sign of the love hotel, 24 m: two braced posts, a framed box edged with a pink tube, a heart in three layers, the vacancy board, an arrow of lamps down towards the door
    enseigneHotelWangan: () => forge(f => { for (const s of [-1, 1]) { f.box('machinery', 0.45, 19, 0.45, s * 1.6, 9.5, 0); f.box('concretePart', 1.1, 1, 1.1, s * 1.6, 0.3, 0); } for (let y = 1; y < 12; y += 2.8) { f.beam('machinery', [-1.6, y, 0], [1.6, y + 2.8, 0], 0.16); f.box('machinery', 3.2, 0.16, 0.16, 0, y, 0); }
      f.box('noir', 10.6, 4.7, 0.7, 0, 17, 0); f.box('sign', 9.8, 3.98, 0.8, 0, 17, 0, { skip: 'xXyY', ...front(U(0, 48, 128, 52)) }); for (const s of [-1, 1]) { f.box('pink', 10.5, 0.14, 0.9, 0, 17 + s * 2.2, 0); f.box('pink', 0.14, 4.5, 0.9, s * 5.2, 17, 0); }
      const heart = (z, k, d) => { const P = Array.from({ length: 18 }, (_, i) => { const t = i / 18 * 2 * Math.PI; return [k * 16 * Math.sin(t) ** 3 / 16, 21.9 + k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % 18]; f.quad(z, V(0, 21.9, d), V(u, v, d), V(x, y, d)); f.quad(z, V(0, 21.9, -d), V(x, y, -d), V(u, v, -d)); f.quad(z, V(x, y, -d), V(x, y, d), V(u, v, d), V(u, v, -d)); }); };
      heart('noir', 2.45, 0.28); heart('light', 2.15, 0.36); heart('pink', 1.85, 0.44); f.box('noir', 6.4, 1.7, 0.6, 0, 13.4, 0); f.box('sign', 6, 1.5, 0.7, 0, 13.4, 0, { skip: 'xXyY', ...front(U(128, 48, 64, 16)) });
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) f.beam(k & 1 ? 'light' : 'pink', [s * 0.9, 11.6 - k * 1.1, 0.35], [0, 10.9 - k * 1.1, 0.35], 0.2); }),
    // funfair ticket booth: hut, lit window, striped awning, sign
    ticketDesk: () => [['hut', 3, 2.6, 2.4, 0, 1.3, 0], ['pane', 1.8, 1, 0.1, 0, 1.6, 1.22], ['awning', 3.4, 0.15, 1.2, 0, 2.7, 1.6, [0.3, 0, 0]], ['signboard', 3, 0.7, 0.2, 0, 3.1, 1.1]],
    // drinks vending machine (the Japanese pavement): cabinet, lit front
    dispenser: () => [['carBody', 1, 1.8, 0.8, 0, 0.9, 0], ['facade', 0.9, 1.2, 0.05, 0, 1.15, 0.41]],
    // sorting bin, two bins; 6 m street lamp with a curved arm
    trashcan: () => [['binOf', 0.5, 0.9, 0.4, -0.28, 0.45, 0], ['bin2', 0.5, 0.9, 0.4, 0.28, 0.45, 0]],
    streetlampStreet: () => [['shaft', 0.18, 6, 0.18, 0, 3, 0], ['shaft', 1.2, 0.12, 0.12, 0.6, 6, 0], ['lampObj', 0.6, 0.18, 0.35, 1.1, 5.9, 0]],
  });
})();
