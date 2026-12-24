// Shapes specific to "touge" (Karasu-tōge): completes the shapes.js catalogue (simple shape = geometry, assembly = list of boxes with zones). See docs/methods/SCENERY.md.
// Unless stated otherwise, X = going away from the road, Z = along the road, origin at the foot of the item.
(function () {
  const pair = f => [-1, 1].map(f);
  // bar(zone, a, b, t): a bar of section t from point a to point b
  const bar = (zone, a, b, t) => { const [x, y, z] = b.map((v, i) => v - a[i]), L = Math.hypot(x, y, z); return [zone, t, L, t, ...a.map((v, i) => (v + b[i]) / 2), [Math.atan2(z, y), 0, -Math.asin(x / L)]]; };
  Object.assign(SHAPES, {
    // stone bridge over the torrent, in the road frame (X across): parapets above the guardrails, fascia under the carriageway, abutments in the banks
    bridgeStone: W => [...pair(sd => ['stone', 0.7, 1.9, 15, sd * (W + 0.9), 0.65, 0]), ...pair(sd => ['stone', 0.9, 0.2, 15.4, sd * (W + 0.9), 1.7, 0]),
      ...pair(sd => ['stone', 0.6, 2.6, 15, sd * (W + 0.3), -1.4, 0]), ['stone', 2 * W + 1, 0.8, 15, 0, -1.0, 0], ...pair(sd => ['stone', 2 * W + 3, 9, 3, 0, -5, sd * 9])],
    // Japanese slope sign: yellow diamond (drawn on a square plate in alphaTest, the text stays upright), white plate beneath (face toward Z, the approaching car)
    signSlope: () => [['pole', 0.09, 2.9, 0.09, 0, 1.45, 0], ['plate', 1.2, 1.2, 0.05, 0, 2.6, 0.06], ['under', 1.0, 0.42, 0.05, 0, 1.8, 0.06]],
    // panneau touristique brun, deux poteaux (face vers Z)
    signView: () => [...pair(sd => ['pole', 0.1, 2.6, 0.1, sd * 1.1, 1.3, 0]), ['plate', 2.6, 1.0, 0.06, 0, 2.2, 0.06]],
    // mountain shrine: stone steps climbing the slope between two kerbs, terrace, small oratory under a curved gable roof; its torii, lanterns and foxes are sculpted (placed by scenery-touge.js)
    shrine: () => [...Array.from({ length: 20 }, (_, k) => ['stairStep', 0.46, 1.6, 2.6, 1.6 + k * 0.45, 0.22 + k * 0.22 - 0.5, 0]), ...pair(sd => ['stairStep', 9.3, 0.5, 0.4, 6, 2.2, sd * 1.5, [0, 0, 0.455]]),
      ['stairStep', 7, 2.4, 7.5, 13.9, 3.3, 0], ['stairStep', 3.8, 0.5, 4.2, 14.4, 4.7, 0], ['wood', 2.8, 2.3, 3.2, 14.6, 6.1, 0], ['fire', 0.08, 1.5, 1.5, 13.17, 6.1, 0], ...[-0.4, 0, 0.4].map(z => ['wood', 0.1, 1.5, 0.07, 13.14, 6.1, z]), ...pair(sd => ['wood', 0.2, 2.5, 0.2, 12.6, 6.1, sd * 1.5]),
      ...pair(sd => ['roofM', 4.6, 0.22, 1.5, 14.2, 8.15, sd * 0.6, [sd * 0.75, 0, 0], 1]), ...pair(sd => ['roofM', 4.6, 0.22, 1.5, 14.2, 7.3, sd * 1.72, [sd * 0.45, 0, 0], 1]), ['blackM', 4.8, 0.35, 0.4, 14.2, 8.72, 0], ['wood', 0.2, 1.3, 1.8, 12.2, 7.7, 0], ['rope', 0.3, 0.3, 2.9, 12.55, 7.2, 0]],
    // tall convenience store sign, on a mast: panel facing Z (the approaching car)
    signboardHigh: () => [['plinth', 3.4, 0.7, 1.1, 0, 0.25, 0], ...pair(a => ['steelMat', 0.28, 8, 0.28, a * 1.1, 4, 0]), ...[2.6, 5].map(y => ['steelMat', 2.2, 0.16, 0.16, 0, y, 0]), bar('steelMat', [-1.1, 2.6, 0], [1.1, 5, 0], 0.12), bar('steelMat', [1.1, 2.6, 0], [-1.1, 5, 0], 0.12),
      ['steelMat', 5.8, 3.8, 0.4, 0, 9.4, 0], ['signboard', 5.4, 3.4, 0.56, 0, 9.4, 0], ['open24', 3, 1.1, 0.44, 0, 6.7, 0], ...pair(a => pair(b => ['steelMat', 0.08, 0.08, 0.8, a * 1.7, 11.45, b * 0.5])).flat()],
    // isolated drinks vending machine, facing -X (the road): white cabinet, lit front, awning, can tray, concrete base
    distribIsolated: () => [['plinth', 1.6, 2, 2.6, 0, -0.9, 0], ['carBody', 0.85, 1.85, 1.05, 0, 1.0, 0], ['face', 0.04, 1.45, 0.88, -0.45, 1.1, 0], ['carBody', 1.0, 0.08, 1.2, -0.05, 1.96, 0],
      ['binOf', 0.42, 0.75, 0.42, -0.1, 0.48, 0.85]],
    // standing silhouette in three boxes; h = its size (barrage's far crowd; touge has the sculpted driverTouge)
    passerby: (h = 1) => [['shadows', 0.26, 0.82 * h, 0.34, 0, 0.41 * h, 0], ['shadows', 0.3, 0.62 * h, 0.46, 0, 1.13 * h, 0], ['shadows', 0.22, 0.24 * h, 0.2, 0, 1.58 * h, 0]],
    // high-voltage pylon (crossarms along X) and its obstacle light at the top
    pylonHT: () => { const r = [], leg = y => 3.4 - y * 0.062, lv = [-1, 6, 12, 17.5, 22.5, 26.7, 31.7, 36.7], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (k, y) => { const [a, b] = c[k & 3], w = leg(y); return [a * w, y, b * w]; };
      for (let l = 0; l < 7; l++) for (let k = 0; k < 4; k++) { const [y, Y] = [lv[l], lv[l + 1]]; r.push(bar('steelMat', at(k, y), at(k, Y), 0.42), bar('steelMat', at(k, Y), at(k + 1, Y), 0.2), bar('steelMat', at(k, y), at(k + 1, Y), 0.17), bar('steelMat', at(k + 1, y), at(k, Y), 0.17)); }
      for (const [y, e] of [[26.7, 6.3], [31.7, 6.3], [36.7, 4.3]]) for (const a of [-1, 1]) { const w = leg(y), tip = [a * e, y + 0.9, 0]; // crossarm: a tapering frame, its insulator string hanging from the tip
        for (const b of [-1, 1]) r.push(bar('steelMat', [a * w, y + 0.3, b * w], tip, 0.24), bar('steelMat', [a * w, y + 2.3, b * w * 0.8], tip, 0.17)); r.push(bar('steelMat', [a * (w + e) / 2, y + 0.6, w / 2], [a * (w + e) / 2, y + 0.6, -w / 2], 0.14));
        for (let k = 0; k < 4; k++) r.push(['insulation', 0.42, 0.12, 0.42, a * e, y + 0.12 + k * 0.22, 0]); }
      for (let k = 0; k < 4; k++) r.push(bar('steelMat', at(k, 36.7), [0, 42, 0], 0.26)); r.push(['fire', 0.6, 0.6, 0.6, 0, 42.2, 0]); return r; },
    // awning of the roadside jizō (three sculpted monks under it), a candle; facing -X
    jizos: () => [['plinth', 2.4, 2, 3.4, 0, -0.9, 0], ...pair(sd => ['wood', 0.12, 2.1, 0.12, -0.7, 1.1, sd * 1.4]), ...pair(sd => ['wood', 0.12, 1.8, 0.12, 0.7, 0.95, sd * 1.4]), ['wood', 0.1, 1.5, 2.9, 0.75, 0.9, 0], ['roofM', 2.3, 0.16, 3.6, -0.05, 2.05, 0, [0, 0, -0.2]], ...[-0.4, 0.4].map(z => ['fire', 0.08, 0.16, 0.08, -0.6, 0.18, z])],
    // phone booth lit from inside (green-tinted glass between white posts, the green telephone), facing -X
    cabin: () => [['plinth', 1.6, 2, 1.6, 0, -0.9, 0], ['glassMat', 0.95, 2.1, 0.95, 0, 1.15, 0], ['rackFrame', 1.1, 0.2, 1.1, 0, 2.3, 0], ['rackFrame', 1.05, 0.12, 1.05, 0, 0.16, 0], ...pair(x => pair(z => ['rackFrame', 0.09, 2.1, 0.09, x * 0.48, 1.2, z * 0.48])).flat(), ...pair(z => ['rackFrame', 0.98, 0.07, 0.05, 0, 1, z * 0.48]), ['rackFrame', 0.05, 0.07, 0.98, -0.48, 1, 0], ['phone', 0.06, 0.55, 0.4, -0.49, 1.4, 0]],
    // summit temple (X = going away from the road, origin at the road's edge, at carriageway level). From the road to the back: torii myōjin, slab path
    // lined with tōrō, a raked gravel courtyard enclosed by a low fence, an ablution pavilion and a small basin, steps between two low walls up to a 3 m terrace,
    // pavilion on a raised floor: exposed vermilion pillars, beams, lit shōji, railed gallery; curved tile roof (eight panels of decreasing slope),
    // upturned ridge ends at the corners, ridge, oni, chigi and katsuogi; shimenawa and shide, red lanterns under the eaves
    temple: () => { const r = [], P = (...b) => r.push(b), y0 = 3, yp = y0 + 0.9; // y0: top of the terrace; yp: pavilion floor
      // the courtyard: gravel (2 m thick, the ground dips a little on the road side), a path of joined slabs, tōrō in pairs
      P('gravel', 50, 2, 30, 25, -1, 0); for (let x = 5.5; x < 23.6; x += 1.2) P('stone', 1.05, 0.14, 2.6, x, 0.07, 0);
      // rope and paper strips of the torii (sculpted, placed by scenery-touge.js)
      P('racingLine', 0.42, 0.42, 5.4, 4, 4.45, 0); for (let z = -1.8; z <= 1.8; z += 1.2) P('shoji', 0.04, 0.7, 0.3, 3.75, 3.95, z);
      // low fence (tamagaki) along both sides of the courtyard: posts and two rails
      for (const sd of [-1, 1]) { for (let x = 3; x <= 29; x += 2) P('wood', 0.12, 1, 0.12, x, 0.5, sd * 14.5); P('wood', 26, 0.1, 0.08, 16, 0.35, sd * 14.5); P('wood', 26, 0.1, 0.08, 16, 0.85, sd * 14.5); }
      // ablution pavilion (temizuya): stone basin with its water, four posts, small roof; and a basin edged with stones on the other side
      P('stone', 1.8, 0.6, 0.9, 14, 0.3, 8); P('water', 1.6, 0.05, 0.7, 14, 0.62, 8); for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) P('vermilion', 0.2, 2.6, 0.2, 14 + u * 1.3, 1.3, 8 + v * 1);
      for (const sd of [-1, 1]) P('roofM', 3.6, 0.15, 1.7, 14, 2.85, 8 + sd * 0.7, [sd * 0.45, 0, 0]);
      P('water', 5, 0.05, 3, 14, 0.04, -9); for (const [w, d, x, z] of [[5.6, 0.4, 14, -10.7], [5.6, 0.4, 14, -7.3], [0.4, 3, 11.3, -9], [0.4, 3, 16.7, -9]]) P('stone', w, 0.3, d, x, 0.15, z);
      // steps between two low walls, foxes at the foot (sculpted), stone terrace, offering box
      for (let k = 0; k < 10; k++) P('stone', 0.65, 0.3 * (k + 1) + 1, 7, 24.3 + k * 0.6, (0.3 * (k + 1) + 1) / 2 - 1, 0);
      for (const sd of [-1, 1]) { P('stone', 6.8, 0.55, 0.45, 27, 1.75, sd * 3.75, [0, 0, 0.46]); }
      P('stone', 20, 4, 24, 40, 1, 0); P('wood', 1.6, 0.8, 1, 31.8, y0 + 0.4, 0);
      // pavilion: plinth, floor and gallery, steps, body, shōji, small white wall, exposed pillars and beams, brackets, railings
      P('stone', 13, 0.6, 16.6, 40, y0 + 0.3, 0); P('wood', 13.6, 0.3, 17, 40, y0 + 0.75, 0); for (let k = 0; k < 3; k++) P('wood', 0.45, 0.3 * (k + 1), 3, 32.75 + k * 0.45, y0 + 0.15 * (k + 1), 0);
      P('wood', 10.2, 4.6, 13.8, 40.2, yp + 2.3, 0); P('shoji', 0.1, 3, 13.4, 35.05, yp + 1.5, 0); P('stucco', 0.1, 1.2, 13.4, 35.05, yp + 3.6, 0);
      for (const x of [34.3, 45.7]) for (const z of [-7.2, -3.6, 0, 3.6, 7.2]) { P('vermilion', 0.42, 4.6, 0.42, x, yp + 2.3, z); P('wood', 0.75, 0.4, 0.75, x, yp + 4.8, z); }
      for (const z of [-7.2, 7.2]) { P('vermilion', 0.42, 4.6, 0.42, 40, yp + 2.3, z); P('wood', 0.75, 0.4, 0.75, 40, yp + 4.8, z); }
      for (const y of [yp + 0.4, yp + 3.2, yp + 4.4]) { for (const x of [34.3, 45.7]) P('vermilion', 0.3, 0.28, 15, x, y, 0); for (const z of [-7.2, 7.2]) P('vermilion', 11.8, 0.28, 0.3, 40, y, z); }
      for (const z of [-5, 5]) P('vermilion', 0.1, 0.1, 6.6, 33.3, yp + 0.75, z); for (const z of [-8.4, 8.4]) P('vermilion', 13.4, 0.1, 0.1, 40, yp + 0.75, z); P('vermilion', 0.1, 0.1, 16.8, 46.7, yp + 0.75, 0);
      // shimenawa and shide on the facade, red lanterns under the eaves
      P('racingLine', 0.7, 0.7, 11.5, 33.9, yp + 3.9, 0); for (let z = -4.8; z <= 4.8; z += 1.2) P('shoji', 0.04, 0.9, 0.32, 33.5, yp + 3.15, z); for (const z of [-5.4, 5.4]) P('chochin', 0.6, 0.9, 0.6, 33.6, yp + 3, z);
      // roof: ridge along Z; on each side eight panels of decreasing slope (the roof curve), wooden fascia at the edge, barge boards upturned at the gables and corners
      const yr = yp + 8.7; for (const sg of [-1, 1]) { let x = 40, y = yr; for (const [l, a] of [[1.25, 0.76], [1.2, 0.66], [1.15, 0.56], [1.15, 0.46], [1.1, 0.37], [1.1, 0.28], [1.1, 0.19], [1.1, 0.1]]) { const dx = sg * l * Math.cos(a), dy = -l * Math.sin(a);
          P('roofM', l + 0.12, 0.35, 20, x + dx / 2, y + dy / 2, 0, [0, 0, -sg * a], 1); for (const sd of [-1, 1]) P('shore', l + 0.12, 0.5, 0.22, x + dx / 2, y + dy / 2 + 0.12, sd * 10.1, [0, 0, -sg * a]); x += dx; y += dy; }
        P('shore', 0.25, 0.45, 20.4, x, y - 0.05, 0); for (const sd of [-1, 1]) P('shore', 1.7, 0.45, 0.24, x + sg * 0.35, y + 0.3, sd * 10.1, [0, 0, sg * 0.4]); }
      const PANS = [[1.25, 0.76], [1.2, 0.66], [1.15, 0.56], [1.15, 0.46], [1.1, 0.37], [1.1, 0.28], [1.1, 0.19], [1.1, 0.1]], half = c => { let hx = 0; for (const [l, a] of PANS) { const dy = l * Math.sin(a); if (c <= dy) return hx + c / Math.tan(a); c -= dy; hx += l * Math.cos(a); } return hx; }; // half-width of the roof at c m below the ridge
      for (let y = yp + 5.3; y < yr - 0.3; y += 0.8) for (const sd of [-1, 1]) P('wood', 2 * half(yr - y - 0.4) - 0.3, 0.8, 0.2, 40, y, sd * 9.9); // closed gables, as close as possible under the roof curve
      P('blackM', 1, 0.9, 20.6, 40, yr + 0.35, 0); P('stucco', 1.06, 0.22, 20.7, 40, yr - 0.05, 0); for (const sd of [-1, 1]) { P('blackM', 1.2, 1.5, 0.5, 40, yr + 0.8, sd * 10.4); for (const u of [-1, 1]) P('shore', 0.18, 2.6, 0.3, 40 + u * 0.55, yr + 1.4, sd * 10, [0, 0, u * 0.55]); }
      for (const z of [-6, -3, 0, 3, 6]) P('blackM', 1.4, 0.38, 0.38, 40, yr + 0.98, z); // katsuogi
      return r; },
    // substation (Z = toward the line, origin at the foot of the gantry): gravel platform on the slope (5 m thick: the ground drops behind), enclosure wall, arrival gantry with three crossbars and insulators,
    // deux transformateurs, jeu de barres, local de commande, lampadaire
    booth: () => { const r = [], P = (...b) => r.push(b), S = (a, b, t) => r.push(bar('steelMat', a, b, t)), stack = (x, y, z, n) => { for (let k = 0; k < n; k++) P('insulation', k & 1 ? 0.18 : 0.38, 0.2, k & 1 ? 0.18 : 0.38, x, y + k * 0.2, z); };
      P('slab', 18, 5, 22, 0, -2.3, -9); for (const z of [2, -20]) { P('concretePart', 18, 1, 0.3, 0, 0.5, z); for (const y of [1.3, 1.7, 2.1]) P('steelMat', 18, 0.06, 0.06, 0, y, z); for (let x = -9; x <= 9; x += 3) P('steelMat', 0.12, 1.5, 0.12, x, 1.6, z); }
      for (const sd of [-1, 1]) { P('concretePart', 0.3, 1, 22, sd * 9, 0.5, -9); for (const y of [1.3, 1.7, 2.1]) P('steelMat', 0.06, 0.06, 22, sd * 9, y, -9); for (let z = -17; z <= 0; z += 3) P('steelMat', 0.12, 1.5, 0.12, sd * 9, 1.6, z); }
      // arrival gantry: two lattice towers, three lattice crossbars, insulators
      for (const sd of [-1, 1]) { P('concretePart', 1.7, 0.8, 1.7, sd * 7.8, 0.3, 0); for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) P('steelMat', 0.2, 22, 0.2, sd * 7.8 + a, 11, b);
        for (let y = 0.5, k = 1; y < 21; y += 2.6, k = -k) for (const e of [-0.5, 0.5]) { S([sd * 7.8 - 0.5 * k, y, e], [sd * 7.8 + 0.5 * k, y + 2.6, e], 0.12); S([sd * 7.8 + e, y, -0.5 * k], [sd * 7.8 + e, y + 2.6, 0.5 * k], 0.12); } }
      for (const y of [16, 18.5, 21]) { for (const [u, z] of [[0, 0.35], [0, -0.35], [0.9, 0]]) P('steelMat', 15.6, 0.16, 0.16, 0, y + 0.3 + u, z); for (let x = -7.2, k = 0; x < 7; x += 1.44, k++) for (const z of [-0.35, 0.35]) S([x, y + (k & 1 ? 1.2 : 0.3), k & 1 ? 0 : z], [x + 1.44, y + (k & 1 ? 0.3 : 1.2), k & 1 ? z : 0], 0.09); }
      for (const [x, y] of [[-6.3, 16], [6.3, 16], [-6.3, 18.5], [6.3, 18.5], [-4.3, 21], [4.3, 21]]) stack(x, y - 0.75, 0.4, 5);
      // two transformers on their plinths: tank, cooling fins, oil drum, three bushings
      for (const x of [-4, 4]) { P('concretePart', 4.6, 0.5, 3.6, x, 0.25, -8); P('steelMat', 2.8, 2.2, 1.6, x, 1.6, -8); P('steelMat', 3.1, 0.18, 1.9, x, 2.75, -8); for (let k = 0; k < 7; k++) for (const e of [-1, 1]) P('steelMat', 0.12, 1.8, 0.55, x - 1.2 + k * 0.4, 1.55, -8 + e * 1.1);
        P('steelMat', 2.4, 0.7, 0.7, x, 3.9, -8.9); for (const e of [-0.8, 0.8]) P('steelMat', 0.14, 0.9, 0.14, x + e, 3.2, -8.9); for (const d of [-1, 0, 1]) { stack(x + d * 0.9, 2.95, -7.6, 6); S([x + d * 0.9, 4.1, -7.6], [x + d * 0.9, 6, -4], 0.06); } }
      // busbars on insulated posts, a row of circuit breakers
      for (const z of [-4.6, -4, -3.4]) P('steelMat', 12, 0.12, 0.12, 0, 6, z); for (const x of [-5, 0, 5]) { for (const e of [-0.5, 0.5]) P('steelMat', 0.18, 5, 0.18, x + e, 2.5, -4); P('steelMat', 1.4, 0.18, 1.8, x, 5, -4); for (const z of [-4.6, -4, -3.4]) stack(x, 5.15, z, 4); }
      for (const x of [-6, -3, 0, 3]) { P('steelMat', 1, 1.2, 0.8, x, 0.6, -12.4); for (const e of [-0.3, 0.3]) stack(x + e, 1.3, -12.4, 6); }
      // control building: flat roof with its overhang, door, lit window, cable duct; street lamps
      P('concretePart', 5, 3, 4, 4.5, 1.5, -16.5); P('steelMat', 5.5, 0.28, 4.5, 4.5, 3.1, -16.5); P('steelMat', 0.1, 2.1, 1, 1.97, 1.1, -17.6); P('steelMat', 0.08, 1.1, 1.9, 1.97, 1.85, -15.8); P('lampObj', 0.1, 0.85, 1.65, 1.95, 1.85, -15.8); P('concretePart', 1.2, 0.3, 7, -0.6, 0.15, -14);
      for (const [x, z] of [[-6, -16], [6, -2]]) { P('concretePart', 0.6, 0.5, 0.6, x, 0.2, z); P('steelMat', 0.15, 6, 0.15, x, 3, z); P('steelMat', 1, 0.14, 1, x, 6.26, z); P('lampObj', 0.8, 0.14, 0.8, x, 6.12, z); } return r; },
    // convenience store, 22 m along Z, 11 m deep, its glass front towards -sd: the shop is a real lit room 2.6 m deep behind the mullions (back wall of goods, gondolas, counter, ceiling lamps); three-colour band,
    // awning, sliding doors, roof units on their skids, bins, drinks machines, ice chest
    konbiniTouge: sd => { const r = [], P = (zn, w, ht, d, x, y, z, ro) => r.push([zn, w, ht, d, sd * x, y, z, ro]), F = -5.5; // F: plane of the glass, x measured away from the road
      P('intoWall', 8.2, 4.4, 22, 1.4, 2.2, 0); for (const z of [-10.8, 10.8]) P('intoWall', 3, 4.4, 0.4, -4, 2.2, z); P('floorM', 2.9, 0.24, 21.4, -4.05, 0.12, 0); P('lampObj', 2.6, 0.08, 21, -4, 3.42, 0); P('intoWall', 2.9, 0.9, 21.4, -4.05, 3.95, 0);
      for (let k = 0; k < 5; k++) P('showcase', 0.1, 2.7, 4.1, -2.76, 1.7, -8.4 + k * 4.2); for (const z of [-8.6, -6.2, -3.8, 6.8, 9]) { P('showcase', 1.5, 1.1, 0.5, -4.1, 0.85, z); P('steelMat', 1.6, 0.1, 0.62, -4.1, 1.45, z); } // goods
      P('door', 0.8, 1, 2.6, -3.6, 0.7, 0.4); P('dispenser', 0.4, 0.8, 0.7, -3.6, 1.6, -0.5);
      P('door', 0.25, 0.35, 21.6, F, 0.18, 0); P('door', 0.2, 0.14, 21.6, F, 2.75, 0); for (let z = -10.6; z <= 10.7; z += 2.12) P('door', 0.16, 3.4, 0.12, F, 1.7, z); for (const z of [3.1, 4.9]) P('door', 0.2, 2.7, 0.2, F - 0.08, 1.4, z); P('door', 0.5, 0.3, 2.4, F - 0.15, 2.9, 4); P('floorM', 1.4, 0.06, 2.4, F - 0.8, 0.44, 4);
      for (const [z, y] of [[-9.5, 2.2], [-5.3, 2.2], [7.4, 2.2]]) P('poster', 0.05, 0.9, 1.5, F - 0.1, y, z); // posters on the glass
      P('floorM', 1.6, 0.2, 22.4, F - 0.8, 0.32, 0); P('roofM', 1.5, 0.16, 22.8, F - 0.6, 3.62, 0); // pavement and awning
      P('bandA', 0.5, 1.7, 23, F - 0.2, 4.6, 0); P('bandB', 0.56, 0.24, 23.06, F - 0.2, 3.9, 0); P('bandC', 0.56, 0.16, 23.06, F - 0.2, 5.42, 0); P('signboard', 0.12, 1.16, 13.6, F - 0.48, 4.68, 0); for (const z of [-9.4, 9.4]) P('open24', 0.12, 1.1, 2.4, F - 0.48, 4.68, z);
      P('roofM', 10.8, 0.3, 22.4, 0.1, 4.5, 0); for (const z of [-11.05, 11.05]) P('intoWall', 10.8, 0.9, 0.25, 0.1, 4.8, z); P('intoWall', 0.25, 0.9, 22.3, 5.4, 4.8, 0);
      for (const z of [-7, -3.4, 5]) { for (const e of [-0.7, 0.7]) P('roofM', 1.9, 0.25, 0.15, 1.6, 4.78, z + e); P('clim', 1.6, 1.2, 1.9, 1.6, 5.5, z); for (const e of [-0.45, 0.45]) P('door', 0.06, 0.75, 0.75, 0.78, 5.55, z + e); } P('clim', 0.45, 0.45, 8, 3, 5, -1); P('clim', 0.1, 3, 0.1, 4.4, 6.1, 8.6); for (const y of [6.8, 7.2]) P('clim', 0.06, 0.06, 1.2, 4.4, y, 8.6);
      for (const z of [-11.05, 11.05]) { P('door', 1, 2.1, 0.14, 3, 1.1, z); P('clim', 0.14, 4, 0.14, 0, 2.2, z); P('bandA', 8, 0.35, 0.1, 1.2, 3.7, z); }
      for (const z of [12.3, 13.5, 14.7]) { P('roofM', 1.05, 2.1, 1.12, F + 0.3, 1.45, z); P('dispenser', 0.06, 1.8, 0.96, F - 0.26, 1.5, z); } P('floorM', 1.8, 0.42, 4, F + 0.4, 0.2, 13.5); P('roofM', 1.5, 0.1, 4, F + 0.1, 2.75, 13.5); // drinks machines under their own roof
      for (const [k, zn] of [[0, 'bandA'], [1, 'bandB'], [2, 'bandC']]) P(zn, 0.55, 0.95, 0.5, F - 0.5, 0.88, 8.8 + k * 0.62); P('clim', 0.8, 1, 1.7, F - 0.6, 0.9, -9.8); P('bandA', 0.84, 0.3, 1.74, F - 0.6, 1.3, -9.8); // sorting bins, ice chest
      for (const z of [-7.4, -4.9, -2.4, 0.1, 6.7]) P('clim', 0.16, 0.9, 0.16, F - 1.9, 0.6, z); return r; },
    // petrol station: awning 13 x 18 m on four clad columns, lamps set in its soffit, two pumps on their kerb with hoses, attendant's kiosk on the side away from the road
    stationTouge: sd => { const r = [], P = (...b) => r.push(b); P('steelMat', 12.6, 0.5, 17.6, 0, 5.7, 0); P('white', 12.7, 0.12, 17.7, 0, 5.42, 0); for (const x of [-4.4, -1.5, 1.5, 4.4]) for (const z of [-6.6, -2.2, 2.2, 6.6]) P('lampObj', 1.5, 0.12, 2.4, x, 5.33, z);
      for (const a of [-1, 1]) { P('red', 0.3, 0.85, 18.4, a * 6.5, 6, 0); P('white', 0.34, 0.2, 18.44, a * 6.5, 5.5, 0); P('red', 13, 0.85, 0.3, 0, 6, a * 9.05); P('white', 13.04, 0.2, 0.34, 0, 5.5, a * 9.05); P('signboard', 0.12, 0.78, 9.4, a * 6.7, 6.02, 0); P('signboard', 9.4, 0.78, 0.12, 0, 6.02, a * 9.25);
        for (const b of [-1, 1]) { P('islet', 1.1, 0.5, 1.1, a * 5, 0.2, b * 7); P('white', 0.55, 5.4, 0.55, a * 5, 2.7, b * 7); P('red', 0.62, 0.7, 0.62, a * 5, 1.9, b * 7); P('steelMat', 1, 0.3, 1, a * 5, 5.25, b * 7); } }
      P('islet', 1.8, 0.25, 10, 0, 0.12, 0); for (const z of [-4.9, 4.9]) P('red', 1.3, 0.7, 0.14, 0, 0.6, z);
      for (const z of [-3.2, 3.2]) { P('white', 0.75, 1.5, 1.3, 0, 1, z); P('red', 0.85, 0.4, 1.4, 0, 1.95, z); P('steelMat', 0.8, 0.18, 1.36, 0, 0.34, z); for (const a of [-1, 1]) { P('screen', 0.05, 0.42, 0.8, a * 0.39, 1.45, z); for (const [k, zn] of [[-0.42, 'red'], [0, 'white'], [0.42, 'green']]) { P('blackM', 0.1, 0.34, 0.16, a * 0.42, 0.98, z + k); P(zn, 0.12, 0.12, 0.2, a * 0.46, 1.14, z + k); P('blackM', 0.05, 0.75, 0.05, a * 0.47, 0.62, z + k + 0.1, [0.2, 0, 0]); } } }
      P('green', 0.5, 0.9, 0.5, 0, 0.7, 0); P('white', 0.4, 0.5, 0.4, 0, 1.4, 0); // bucket stand and paper box between the pumps
      const K = sd * 4.5; P('islet', 2.8, 0.3, 5, K, 0.15, 0); P('white', 2.4, 1, 4.6, K, 0.8, 0); P('screen', 2.3, 1.2, 4.5, K, 1.9, 0); for (const x of [-1.15, 1.15]) for (const z of [-2.2, -0.75, 0.75, 2.2]) P('white', 0.12, 1.3, 0.12, K + x, 1.9, z); P('red', 2.8, 0.35, 5, K, 2.65, 0); P('steelMat', 0.08, 2, 0.95, K - sd * 1.22, 1.35, 1.5);
      return r; },
    // price sign: kerb, two posts, red head, three lit rows
    totemTouge: () => [['islet', 1.1, 0.5, 3.8, 0, 0.2, 0], ...pair(a => ['steelMat', 0.24, 8.2, 0.24, 0, 4.1, a * 1.5]), ['steelMat', 0.42, 5, 3.3, 0, 6, 0], ['signboard', 0.5, 1, 3.1, 0, 7.9, 0], ...[4.3, 5.4, 6.5].map((y, k) => ['price' + k, 0.5, 0.95, 3.1, 0, y, 0])],
    // --- faces of the road cuts: rib of the concrete grid (ht = its height, leaning back like the face), drain pipe (its hole towards the road, the damp streak under it), one 4 m bay of rock-fall fence
    ribTouge: ht => { const g = SHAPES.boxMesh(0.55, ht * 1.04, 0.42); g.rotateZ(-Math.atan(0.28)); return g; },
    drainTouge: () => [['wet', 0.1, 1.3, 0.34, -0.21, -0.85, 0, [0, 0, -0.27]], ['pipe', 0.5, 0.3, 0.3, -0.1, 0, 0], ['hole', 0.04, 0.18, 0.18, -0.36, 0, 0]],
    fenceTouge: () => [['steelMat', 0.16, 2.6, 0.16, 0, 1.1, 0], ...[0.6, 1.1, 1.6, 2.1].map(y => ['steelMat', 0.09, 0.09, 4, 0, y, 0])],
    // road lamp, 7 m: steel post, arm over the verge, lit head
    lampTouge: () => [['concretePart', 0.6, 1.4, 0.6, 0, -0.4, 0], ['steelMat', 0.17, 7, 0.17, 0, 3.5, 0], ['steelMat', 1.7, 0.12, 0.12, -0.8, 7, 0], ['steelMat', 0.95, 0.16, 0.36, -1.75, 6.98, 0], ['lampObj', 0.8, 0.07, 0.28, -1.75, 6.87, 0]],
    // tea house of the pass, 14 m along Z, front at X = 0: stone plinth, gallery, five bays of lit paper doors between posts, door curtain, plastered gable walls with a window, tiled roof in two slopes over a tiled awning,
    // red lanterns under the eaves, a sign on the roof edge, two benches with a red cloth, a stack of logs
    teaHouseTouge: () => { const r = [], P = (...b) => r.push(b); P('stone', 10.4, 2.6, 14.6, 4.8, -0.9, 0); P('wood', 1.5, 0.12, 13.6, 0.75, 0.62, 0); P('stucco', 7, 3, 13.4, 5, 1.9, 0);
      for (let k = 0; k < 6; k++) P('wood', 0.2, 2.9, 0.2, 1.42, 1.9, -6.7 + k * 2.68); for (const y of [0.75, 2.75, 3.3]) P('wood', 0.18, 0.18, 13.6, 1.4, y, 0);
      for (const k of [0, 1, 3, 4]) P('shoji', 0.08, 1.9, 2.4, 1.44, 1.75, -5.36 + k * 2.68); P('pane', 0.06, 2, 2.3, 1.46, 1.7, 0); P('noren', 0.05, 0.75, 2.3, 1.28, 2.4, 0); P('shoji', 0.06, 0.4, 13, 1.44, 3.02, 0);
      for (const sd of [-1, 1]) { P('shoji', 2.2, 1.2, 0.08, 4, 2.1, sd * 6.74); P('wood', 2.5, 0.12, 0.14, 4, 2.76, sd * 6.76); P('wood', 2.5, 0.12, 0.14, 4, 1.44, sd * 6.76); for (const x of [1.6, 5.4, 8.4]) P('wood', 0.2, 3, 0.16, x, 1.9, sd * 6.76); }
      P('roofM', 2.6, 0.16, 14.8, 0.55, 3.35, 0, [0, 0, 0.32], 1); // awning over the gallery
      for (const sg of [-1, 1]) for (const [w, x, y, a] of [[2.2, 0.95, 6.35, 0.78], [2, 2.45, 5.05, 0.6], [1.9, 4.05, 4.2, 0.36]]) P('roofM', w, 0.24, 16, 5 + sg * x, y, 0, [0, 0, -sg * a], 1);
      for (const sd of [-1, 1]) for (const [y, w] of [[3.8, 8.4], [4.5, 6], [5.2, 4], [5.9, 2.2]]) P('stucco', w, 0.75, 0.3, 5, y, sd * 6.7); P('blackM', 0.6, 0.55, 16.3, 5, 7.15, 0); for (const sd of [-1, 1]) P('blackM', 0.7, 0.9, 0.4, 5, 7.35, sd * 8.1);
      P('signboard', 0.14, 0.9, 4.6, -0.75, 3.75, 0); for (const z of [-5.4, -2.7, 2.7, 5.4]) P('chochin', 0.42, 0.62, 0.42, -0.35, 2.6, z);
      for (const z of [-4.2, 4.2]) { P('red', 0.8, 0.1, 2.4, -1.9, 0.5, z); for (const e of [-1, 1]) P('wood', 0.7, 0.5, 0.12, -1.9, 0.22, z + e * 0.95); } for (let k = 0; k < 9; k++) P('wood', 0.9, 0.24, 0.24, 3.4, 0.55 + (k / 3 | 0) * 0.25, 7.2 + (k % 3) * 0.27); return r; },
    // farmhouse under a steep thatched roof, 11 m along Z, front at X = 0: lit paper doors, dark boards, plinth deep in the slope
    farmTouge: () => [['stone', 8, 3.4, 11.4, 3.9, -1.4, 0], ['wood', 7, 2.8, 10.6, 4, 1.7, 0], ...[-3.4, -0.6, 2.2].map(z => ['shoji', 0.08, 1.7, 2.2, 0.47, 1.6, z]), ['pane', 0.08, 2, 1.1, 0.47, 1.4, 4.3], ['wood', 0.2, 0.2, 10.8, 0.45, 2.6, 0], ...pair(s => ['shoji', 1.4, 1, 0.08, 3.4, 1.9, s * 5.33]),
      ...pair(s => ['thatch', 6.4, 0.7, 12.6, 4 + s * 2.25, 5, 0, [0, 0, -s * 0.83], 1]), ...[[3.3, 6.6], [4.3, 4.6], [5.3, 2.6], [6.2, 1]].flatMap(([y, w]) => pair(s => ['wood', w, 1, 0.2, 4, y, s * 5.4])), ['thatch', 1.3, 0.7, 12.9, 4, 7.25, 0], ...[-4, -2, 0, 2, 4].map(z => ['wood', 1.7, 0.25, 0.25, 4, 7.65, z])],
    // frost fan of the tea gardens: a 6.5 m post, a small motor and its two blades
    fanTouge: () => [['steelMat', 0.14, 7.3, 0.14, 0, 2.9, 0], ['carBody', 0.7, 0.32, 0.32, -0.15, 6.6, 0], ['carBody', 0.06, 1.5, 0.2, -0.55, 6.6, 0, [0.5, 0, 0]], ['carBody', 0.06, 0.2, 1.5, -0.55, 6.6, 0, [0.5, 0, 0]]],
  });
})();
