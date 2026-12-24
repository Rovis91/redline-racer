// Shapes specific to "chapada" (Manuscript 512, the lost city): complements the catalogue in shapes.js. See docs/methods/SCENERY.md.
// Unless stated, X = across the road (or moving away from it), Z = along the road, origin at the foot of the item.
(function () {
  const pair = f => [-1, 1].map(f);
  Object.assign(SHAPES, {
    // wrought-iron holder of a wall torch leaning 0.3 rad at scale 1.1: a plate on the wall (behind, -Z), a socket under the foot, an arm and its ring round the stake
    torchHolderChapada: () => [['iron', 0.34, 2, 0.14, 0, 0.95, -0.08], ['iron', 0.34, 0.24, 0.42, 0, 0.02, 0.06], ['iron', 0.13, 0.13, 0.66, 0, 1.55, 0.2], ['iron', 0.32, 0.18, 0.34, 0, 1.55, 0.48]],
    // expedition torch: a stake, a cup, the flame (lit); lit = 0: burnt out, its charcoal
    torch: (lit = 1) => [['wood', 0.14, 2.3, 0.14, 0, 1.15, 0], ['iron', 0.5, 0.22, 0.5, 0, 2.35, 0], ...(lit ? [['flame', 0.34, 0.5, 0.34, 0, 2.7, 0], ['flame', 0.18, 0.4, 0.18, 0.03, 3.05, 0, [0, 0.7, 0]]] : [['dark', 0.34, 0.14, 0.34, 0, 2.5, 0, [0, 0.5, 0]]])],
    // expedition marker: a stake and its two cloths, orange over white, facing +Z
    markerChapada: () => [['wood', 0.14, 2.9, 0.14, 0, 1.45, 0], ['trim', 0.95, 0.62, 0.05, 0.5, 2.5, 0], ['cloth', 0.95, 0.34, 0.05, 0.5, 2.02, 0]],
    // ---------- the expedition camp (O-10) ----------
    // bamboo start gantry (th.startLine[4], same zones as "startLine" in shapes.js: ground, checker, concrete, steel, name, box, light0-2, lamp); the line is the width of the camp (2 W half-width)
    startJungle: W => { const xp = 2 * W + 1.4, L = 2 * xp + 1.4;
      return [['ground', 2 * xp - 2.4, 0.06, 4, 0, 0, 0],
        ...pair(sd => [['concretePart', 2.2, 0.8, 2.6, sd * xp, 0.4, 0], ...pair(b => ['steelMat', 0.34, 9.6, 0.34, sd * xp, 4.8, b * 0.7, [b * 0.05, 0, 0]]), ['steelMat', 0.3, 3.6, 0.3, sd * (xp - 1.2), 6.3, 0, [0, 0, sd * 0.75]]]).flat(),
        ...pair(b => [['steelMat', L, 0.3, 0.3, 0, 7.5, b * 0.7], ['steelMat', L, 0.26, 0.26, 0, 9.3, b * 0.6]]).flat(),
        ['label', 2 * W + 3, 1.5, 0.3, 0, 8.4, 0], ['checker', L - 3, 0.4, 0.12, 0, 7.05, 0],
        ...pair(sz => [['casing', 5.6, 1.2, 0.2, 0, 6.2, sz * 0.2], ...[-1, 0, 1].map(i => ['fire' + (i + 1), 0.9, 0.9, 0.1, i * 1.7, 6.2, sz * 0.35])]).flat(),
        ...pair(sx => ['lampObj', 0.45, 0.55, 0.45, sx * (xp - 2.6), 6.6, 0])]; },
    // expedition bamboo scaffold (l = length, n = levels of 2.4 m)
    scaffold: (l = 6, n = 2) => [...Array.from({ length: Math.round(l / 2) + 1 }, (_, i) => pair(b => ['bamboo', 0.14, n * 2.4 + 0.6, 0.14, -l / 2 + i * 2, n * 1.2 + 0.3, b * 0.7])).flat(),
      ...Array.from({ length: n }, (_, k) => [['board', l, 0.08, 1.3, 0, (k + 1) * 2.4, 0], ['bamboo', l + 0.6, 0.1, 0.1, 0, (k + 1) * 2.4 + 1, 0.7], ['bamboo', 3.4, 0.1, 0.1, (k % 2 ? 1 : -1) * l / 4, k * 2.4 + 1.2, -0.7, [0, 0, (k % 2 ? 1 : -1) * 0.78]]]).flat()],
    // a campfire: a ring of stones, logs, flame
    fireCamp: () => [...Array.from({ length: 7 }, (_, i) => ['stone', 0.45, 0.3, 0.45, Math.cos(i * 0.9) * 0.9, 0.15, Math.sin(i * 0.9) * 0.9, [0, i, 0]]), ['wood', 1.3, 0.2, 0.2, 0, 0.2, 0, [0, 0.5, 0.2]], ['wood', 1.3, 0.2, 0.2, 0, 0.25, 0, [0, 2, -0.2]], ['flame', 0.5, 0.7, 0.5, 0, 0.6, 0], ['flame', 0.25, 0.5, 0.25, 0.05, 1.1, 0, [0, 0.7, 0]]],

    // two wings in a V, span along Z, nose toward +X: a single piece, squashed in height (Y scale from -0.7 to 1) to make it flap; bats, egrets in flight
    wingsV: (e = 1, co = 1, ha = 0.42) => { const g = new THREE.BufferGeometry(), P = []; for (const sd of [-1, 1]) { const a = [0.22 * co, 0, sd * 0.06], b = [-0.2 * co, 0, sd * 0.06], c = [0.05 * co, ha * e, sd * e], d = [-0.34 * co, ha * 0.4 * e, sd * e * 0.55]; /* co: the chord (wing width); ha: how much the wing tip rises (a clear V also shows in profile) */ P.push(...a, ...b, ...c, ...b, ...d, ...c); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)); g.computeVertexNormals(); return g; },
    // two rectangular wings, slightly raised (a bird gliding or slowly flapping: egrets); same conventions as wingsV, which ends in a point and is used for bats
    wingsBird: (e = 1, co = 1, ha = 0.3) => { const g = new THREE.BufferGeometry(), P = []; for (const sd of [-1, 1]) { const a = [0.24 * co, 0, sd * 0.1], b = [-0.22 * co, 0, sd * 0.1], c = [0.14 * co, ha * e, sd * e], d = [-0.2 * co, ha * e, sd * e]; P.push(...a, ...b, ...d, ...a, ...d, ...c); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)); g.computeVertexNormals(); return g; },
    // egret in flight: body horizontal, neck outstretched, legs trailing behind (the wings: wingsV)
    egretFlight: () => [['feather', 0.8, 0.26, 0.3, 0, 0, 0], ['feather', 0.75, 0.1, 0.1, 0.72, 0.06, 0], ['feather', 0.2, 0.16, 0.14, 1.16, 0.1, 0], ['beak', 0.2, 0.1, 0.08, 1.34, 0.06, 0], ['paw', 0.95, 0.05, 0.08, -0.85, -0.03, 0]], // slender and long: the neck-body-legs line makes the wader in flight
  });
})();
