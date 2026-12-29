// The crocodile of "mekong" (Mekong Rush), 8 m long, larger than life so that it reads at speed. Metres, y = 0 at the water line of a swimming animal, nose towards +X.
// Three parts, moved by scenery-mekong.js: 'body' (with the lower jaw), 'jaw' (the upper one, origin at its hinge) and 'tail' (origin at its root). Zones: crocBack, crocBelly, crocMouth, crocTooth, crocEye.
(() => {
  // a skin stretched over sections [x, half-width, top, bottom]: six sides, the two lower ones are the belly
  const loft = (Z, L, up = 'crocBack', low = 'crocBelly') => { const ring = ([x, w, t, b]) => [[x, t, -w * 0.5], [x, t, w * 0.5], [x, (t + b) / 2, w], [x, b, w * 0.6], [x, b, -w * 0.6], [x, (t + b) / 2, -w]];
    for (let i = 0; i + 1 < L.length; i++) { const A = ring(L[i]), B = ring(L[i + 1]); for (let j = 0; j < 6; j++) { const k = (j + 1) % 6, z = Z[j === 3 ? low : up] ||= []; z.push(...A[j], ...A[k], ...B[k], ...A[j], ...B[k], ...B[j]); } }
    for (const [l, turn] of [[L[0], 0], [L[L.length - 1], 1]]) { const R = ring(l); for (let j = 1; j < 5; j++) (Z[up] ||= []).push(...R[0], ...(turn ? [...R[j], ...R[j + 1]] : [...R[j + 1], ...R[j]])); } };
  const spike = (Z, zone, x, y, z, w, h, l = w) => { const P = [[x - l, y, z - w], [x + l, y, z - w], [x + l, y, z + w], [x - l, y, z + w]], T = [x, y + h, z]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; (Z[zone] ||= []).push(...(h > 0 ? [...b, ...a] : [...a, ...b]), ...T); } }; // h < 0: it hangs
  const teeth = (Z, x0, x1, w0, w1, y, h) => { for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const t = i / 7; spike(Z, 'crocTooth', x0 + (x1 - x0) * t, y, s * (w0 + (w1 - w0) * t), 0.07, h * (i % 3 ? 0.8 : 1.2)); } };
  Object.assign(SHAPES, {
    crocodileMekong: (part = 'body') => { const Z = {};
      if (part === 'body') { loft(Z, [[-1.6, 0.6, 0.42, -0.5], [-0.6, 0.95, 0.6, -0.75], [0.8, 0.9, 0.58, -0.7], [1.7, 0.6, 0.42, -0.45], [2, 0.62, 0.12, -0.4]]); loft(Z, [[2, 0.62, 0.05, -0.38], [3, 0.46, 0.02, -0.26], [4.2, 0.3, 0.02, -0.18]], 'crocBelly');
        (Z.crocMouth = []).push(2, 0.07, -0.5, 2, 0.07, 0.5, 4.1, 0.04, 0.22, 2, 0.07, -0.5, 4.1, 0.04, 0.22, 4.1, 0.04, -0.22); teeth(Z, 2.5, 4.1, 0.5, 0.26, 0.02, 0.24);
        for (let i = 0; i < 9; i++) for (const s of [-1, 1]) spike(Z, 'crocBack', -1.4 + i * 0.36, 0.42 + 0.14 * Math.sin((i + 1) / 9 * 3), s * 0.27, 0.09, 0.26, 0.15);
        for (const [x, d] of [[1.1, 1], [-1, -1]]) for (const s of [-1, 1]) { const P = [[x, 0, s * 0.8], [x + 0.35, -0.1, s * 0.8], [x + d * 0.2, -0.35, s * 1.5]], Q = [x + 0.1, -0.35, s * 0.8]; for (const t of [[0, 1, 2], [2, 1, 0]]) (Z.crocBack).push(...t.flatMap(i => P[i])); (Z.crocBack).push(...P[2], ...Q, ...P[0], ...P[0], ...Q, ...P[2]); } } // short legs, folded along the body
      else if (part === 'jaw') { loft(Z, [[-0.1, 0.62, 0.42, 0.02], [0.45, 0.56, 0.44, 0.02], [1, 0.42, 0.26, 0.02], [2, 0.3, 0.2, 0.02], [2.3, 0.34, 0.26, 0.02], [2.45, 0.2, 0.16, 0.02]], 'crocBack', 'crocMouth'); teeth(Z, 0.5, 2.3, 0.5, 0.28, 0.04, -0.28);
        for (const s of [-1, 1]) { spike(Z, 'crocBack', 0.3, 0.4, s * 0.3, 0.17, 0.3); spike(Z, 'crocEye', 0.42, 0.42, s * 0.36, 0.1, 0.2); } }
      else { loft(Z, [[0.1, 0.6, 0.42, -0.5], [-1, 0.42, 0.34, -0.36], [-2.2, 0.24, 0.26, -0.24], [-3.4, 0.08, 0.2, -0.08]]); for (let i = 0; i < 8; i++) spike(Z, 'crocBack', -0.2 - i * 0.4, 0.38 - i * 0.03, 0, 0.05, 0.36 - 0.02 * i, 0.17); }
      return Object.fromEntries(Object.entries(Z).map(([zone, P]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return [zone, g]; })); }
  });
  (window.MEKONG = window.MEKONG || {}).crocodile = h => ({ crocBack: h.mat('paint', { c: 0x4e5a34, side: THREE.DoubleSide }), crocBelly: h.mat('paint', { c: 0xb8ac70, side: THREE.DoubleSide }), crocMouth: h.mat('paint', { c: 0xd86858, side: THREE.DoubleSide }), crocTooth: h.mat('paint', { c: 0xf8f0d8 }), crocEye: h.mat('paint', { c: 0xf8c030, emis: 1 }) });
})();
