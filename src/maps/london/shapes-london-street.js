// The people, horses, carriages and street furniture of "london" (Black Smoke): the parts of tools/blender/london-street.py put together, a crew and its wheels on every cart. Shared: LONDON_KIT.person, horse, wheel.
// Metres, origin at the foot, Y up. Vehicles, animals and people: front towards +X. Signs and fences: X along the board, seen from +Z.
(function () {
  const { shape, hash } = LONDON_KIT, { PI, max, round, floor } = Math, SIDES = [-1, 1];
  const part = (K, n, x = 0, y = 0, z = 0, to, s) => K.part(LONDON_STREET_MODELS, n, { x, y, z, to, s });
  const PEOPLE = [['black', 'coat', 'black'], ['coatBrown', 'coat', 'coat'], ['dress', 'dress', 'black'], ['navy', 'navy', 'navy'], ['dressGrey', 'dressGrey', 'maroon'], ['bottle', 'coatBrown', 'black']]; // [coat, legs, hat]
  const person = (K, k = 0, pose = 'walk', light = '') => { const [coat, legs, hat] = PEOPLE[k % 6]; part(K, pose + k % 6 + light, 0, 0, 0, { coat, legs, hat, skin: 'skinTone', trim: 'maroon' }); }; // pose: walk, sit (the seat at 0.35 m) or cheer (1, 2 and 5). light = 'Far': the figure of few faces, for a passenger
  const horse = (K, hide = 'hide') => part(K, 'horse', 0, 0, 0, { hide, collar: 'maroon' }), wheel = (K, x, z, r, spoke = 'gold') => part(K, 'wheel', x, r, z, { spoke }, [r, r, 1]);
  const seat = (K, x, y, z, ry, k) => K.at(x, y - 0.35, z, ry, () => person(K, k, 'sit', 'Far')), team = (K, x, z, hide) => K.at(x, 0, z, 0, () => horse(K, hide));

  Object.assign(window.SHAPES, {
    passantLondon: (k = 0) => shape(1.9, K => person(K, k)), // 0 gentleman, 1 workman, 2 and 4 ladies, 3 policeman, 5 clerk
    acclameLondon: (k = 1) => shape(2, K => person(K, k, 'cheer')),
    omnibusLondon: (k = 0) => shape(4, K => { part(K, 'bus', 0, 0, 0, { body: ['maroon', 'bottle', 'blue'][k % 3] }); for (const s of SIDES) { wheel(K, -2.8, s, 0.72); wheel(K, -0.5, s, 0.5); for (let i = 0; i < 4; i++) seat(K, -3 + i * 0.8, 3, s * 0.3, s * -PI / 2, (i * 2 + k + (s > 0)) % 6); team(K, 2.3, s * 0.55, s > 0 ? 'hide' : 'hideGrey'); } seat(K, 0.2, 2.42, 0, 0, 0); }),
    fiacreLondon: () => shape(2.8, K => { part(K, 'cab'); for (const s of SIDES) wheel(K, -1.2, s * 0.8, 0.75); seat(K, -2.2, 2.3, 0, 0, 0); team(K, 1.3, 0); }),
    haquetLondon: (k = 0) => shape(2.6, K => { part(K, 'dray', 0, 0, 0, { body: 'ironRed' }); for (const s of SIDES) { wheel(K, -2.8, s * 0.95, 0.6, 'ironRed'); wheel(K, -0.4, s * 0.95, 0.5, 'ironRed'); } for (let i = 0; i < 6; i++) k ? part(K, 'sack', -3 + i % 3 * 1.1, 1.18, i < 3 ? -0.45 : 0.45, {}, [1, 1.3, 1.15]) : part(K, 'barrel', -3 + i % 3 * 1.1, 1.18, i < 3 ? -0.45 : 0.45); if (k) for (const x of [-2.5, -1.4]) part(K, 'sack', x, 1.7, 0, {}, [1, 1.3, 1.15]); seat(K, 0.15, 1.55, 0, 0, 1); team(K, 1.8, 0, 'hideGrey'); }),
    pompeLondon: () => shape(3.4, K => { part(K, 'pump'); for (const s of SIDES) { wheel(K, -2.4, s * 0.9, 0.8); wheel(K, 0, s * 0.85, 0.6); seat(K, -0.6, 2.05, s * 0.4, s * -PI / 2, 3); team(K, 2.5, s * 0.55, 'hideGrey'); } seat(K, 0.35, 2.05, 0, 0, 3); }),

    // ---------- goods ----------
    tonneauxLondon: (n = 5) => shape(2, K => { for (let i = 0; i < n; i++) part(K, 'barrel', i % 3 * 0.85 - 0.85, i > 2 ? 0.9 : 0, (i > 2 ? 0.1 : 0) + hash(i) * 0.3); }),
    caissesLondon: (k = 0) => shape(2.4, K => { for (let i = 0; i < 7; i++) { const w = 0.9 + hash(i, k) * 0.7, x = i % 3 * 1.25 - 1.25 + 0.2 * hash(k, i), y = i > 4 ? 1.8 : i > 2 ? 0.9 : 0; K.at(x, y, hash(i, 3) * 0.5, hash(i, k, 2) * 0.5, () => part(K, i % 3 === 2 ? 'bale' : 'crate', 0, 0, 0, { cloth: 'straw' }, [w, 0.9, w * 0.8])); } }),
    // bales and chests stacked on the quay, 6 x 4.5 m
    pileLondon: (k = 0) => shape(4, K => { for (let i = 0; i < 9; i++) { const n = 1 + round(hash(i, k) * 2); for (let j = 0; j < n; j++) { const m = (k + j) % 3; part(K, m === 1 ? 'crate' : 'bale', (i % 3 - 1) * 1.9, j * 1.06, (floor(i / 3) - 1) * 1.5, { cloth: m ? 'sail' : 'straw' }, [1.75, 1.06, 1.35]); } } }),
    papierLondon: (zone = 'white') => shape(1, K => part(K, 'paper', 0, 0, 0, { white: zone })), // thrown from a balcony

    // ---------- street furniture ----------
    reverbereLondon: () => shape(5, K => part(K, 'lamp')),
    plataneLondon: (k = 0) => shape(12, K => part(K, 'tree' + k % 3)),
    // bollards and their rope, l m of quay along X
    quaiLondon: (l = 16) => shape(1.4, K => { for (const s of SIDES) part(K, 'bollard', s * l / 4); part(K, 'rope', 0, 0, 0, {}, [l / 16, 1, 1]); }),
    // the barrage that closes a street or half a circus: L m along X, its arrows pointing to -X
    barrageLondon: (L = 20) => shape(3.4, K => { const n = max(1, round(L / 4)), w = L / n; K.panel('arrow', -L / 2, 0.265, L / 2, 0.265, 0.12, 2.12, 0, n, 0, 1); for (let i = 0; i < n; i++) part(K, 'barrier', -L / 2 + (i + 0.5) * w, 0, 0, {}, [w / 4, 1, 1]); part(K, 'post', L / 2); }),
    // a street closed for the day: a lower fence of plain boards, L m along X
    palissadeLondon: (L = 16) => shape(2, K => { const n = max(2, round(L / 3)), w = L / n; for (let i = 0; i <= n; i++) { part(K, 'trestle', -L / 2 + i * w); if (i < n) part(K, 'fence', -L / 2 + (i + 0.5) * w, 0, 0, { board: i & 1 ? 'maroon' : 'white' }, [w / 3, 1, 1]); } }),
    // bend sign: a painted hand pointing to the left of who reads it (side = -1) or to the right (1)
    mainLondon: (side = 1) => shape(4, K => { part(K, 'signFrame'); K.panel('arrow', -1.55, 0.055, 1.55, 0.055, 1.52, 3.1, side > 0 ? 1 : 0, side > 0 ? 0 : 1, 0, 1); }),
    drapeauLondon: () => shape(4, K => part(K, 'flag')), // slanting out of a facade towards +Z
    // a string of pennants, L m from house to house, origin in the middle at the height of its ends
    guirlandeLondon: (L = 26) => shape(4, K => { const n = round(L / 1.5), P = t => [(t - 0.5) * L, -7.2 * t * (1 - t), 0]; for (let i = 0; i < n; i++) { const a = P((i + 0.15) / n), b = P((i + 0.85) / n), q = [a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.15, 0]], zone = ['maroon', 'white', 'blue', 'gold'][i % 4]; K.beam('rope', P(i / n), P((i + 1) / n), 0.06); K.face(zone, q); K.face(zone, q.slice().reverse()); } }),
    echoppeLondon: (k = 0) => shape(6, K => part(K, 'archShop', 0, 0, 0, { body: ['bottle', 'maroon', 'woodDark'][k % 3] })), // what closes an arch of the viaduct, X along it
    semaphoreLondon: () => shape(10, K => part(K, 'signal')),
    torchereLondon: () => shape(13, K => part(K, 'flare')), // its burner at 13 m
    ballonLondon: () => shape(26, K => { part(K, 'balloon'); for (const [x, k] of [[-0.35, 0], [0.4, 1]]) K.at(x, 0.2, 0, PI / 2, () => person(K, k)); }), // origin at the basket, at the end of its rope
    mouetteLondon: () => shape(1, K => part(K, 'gull'))
  });
  Object.assign(LONDON_KIT, { person });
})();
