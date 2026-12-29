// "steam", called by scenery-steam.js: the furniture along the road, the people, what stands on the road (M.things in maps.js, solid boxes of the simulation, same order), and what moves: the trains of the traffic, smoke and steam, the sounds of the place.
// The trains follow traffic() of sim.js, like the trucks of Wan-9; the rest is pure scenery and runs on the sum of dt: pause freezes it. What moves carries userData.dyn = 1 and is drawn in one material (SKIN_STEAM.solid).
(window.STEAM = window.STEAM || {}).life = ({ h, g, S, N, T, at, skin, put, along, site, hsh, WORKS, TEA, FOREST, TOWN, PLACES }) => {
  const { THREE, M } = h, D = new THREE.Object3D(), one = SKIN_STEAM.mat(h); D.rotation.order = 'YZX'; let clock = 0;
  const each = (a, b, step, f) => { for (let m = a, k = 0; m < b; m += step, k++) f(m, k); };

  // ---------- along the road ----------
  each(20, 5100, 42, (m, k) => { if (m > WORKS.station[0] - 10 && m < WORKS.station[1] + 10 || m > WORKS.bridge[0] - 10 && m < WORKS.bridge[1] + 10 || m > WORKS.viaduct[0] - 20 && m < WORKS.cutting[1] + 20 || m > TOWN[0] && m < TOWN[1] || m > WORKS.hall[0] - 10 && m < WORKS.hall[1] + 10) return; along('poteauTelegraphe', m, -1, 2.6, { x: 1, t: Math.PI / 2 }); }); // the poles beat the time of the speed
  each(300, 5100, 500, m => along('borneKm', m, 1, 1.3, { x: 1 })); each(12, 5110, 9, (m, k) => { if (Math.abs(S[at(m)].k) > 1 / 140 && !(m > WORKS.viaduct[0] - 10 && m < WORKS.viaduct[1] + 10)) along('bouteRoue', m, S[at(m)].k > 0 ? -1 : 1, 0.9, { level: 1 }); }); // whitewashed stones outside the tight bends
  for (const [m, name] of M.segs) along('semaphore', m + 6, 1, 2.2, { a: [1], t: Math.PI / 2 });
  // the grand station: a platform on each side, inside the hall
  each(WORKS.station[0] + 6, WORKS.station[1] - 4, 10, (m, k) => { for (const sd of [-1, 1]) { along('quai', m, sd, 2.6, { any: 1, level: 1, dy: -0.35, over: 1 }); const q = (label, off, o = {}) => along(label, m + (o.m || 0), sd, off, { any: 1, level: 1, dy: 0.5, over: 1, ...o });
    if (k % 3 === 0) q('banc', 3.6, { x: 1 }); if (k % 3 === 1) q('bagages', 3, { x: 1, t: 1.2 }); if (k % 4 === 2) q('horloge', 2.4, { x: 1 }); if (k % 2) q('lampadaire', 4); for (let i = 0; i < 3; i++) q('voyageur', 1.7 + 2 * hsh(k, i + sd), { m: i * 3 - 3 + hsh(i, k), x: 1, t: 2.4 * hsh(k + 3, i) - 1.2, a: [(k + i * 3 + (sd > 0)) % 4] }); } });
  for (const [m, sd] of [[30, 1], [236, -1], [250, 1]]) along('panneauGare', m, sd, 3, { x: 1, t: Math.PI / 2 }); each(225, 330, 6.2, m => { for (const sd of [-1, 1]) along('cloison', m, sd, 1.6); });
  // tea country
  each(TEA[0] + 15, TEA[1], 27, (m, k) => { const sd = k & 1 ? 1 : -1; along('villageois', m, sd, 2.2, { x: 1, t: 1.4 * hsh(k, 4) - 0.7, a: [k % 3 ? 0 : 2] }); if (k % 3 === 0) along('paniers', m + 3, sd, 2.4); if (k % 4 === 1) along('caissesThe', m + 6, sd, 2.4); }); along('hangarSechage', 585, 1, 14); along('bungalow', 905, -1, 34); along('belvedere', 1120, 1, 16);
  // passes, chortens and prayer flags; low walls and culverts
  for (const [m, sd] of [[1210, -1], [2110, 1], [2560, -1], [3260, 1], [3700, -1]]) { along('chorten', m, sd, 6); along('drapeaux', m + 9, sd, 6, { dy: 4.2 }); along('drapeaux', m - 9, sd, 6, { dy: 4.2 }); } each(1240, 2520, 6.1, (m, k) => { if ((k / 9 | 0) % 3 === 0) along('murBas', m, 1, 2.4); }); for (const m of [1420, 1830, 2480, 3330, 3480]) along('ponceau', m, -1, 4);
  // the hill bazaar: houses shoulder to shoulder, stalls against the wall, lanterns, people
  for (const sd of [-1, 1]) { each(TOWN[0] + 40, TOWN[1] - 20, 12.4, (m, k) => { const s = S[at(m)]; if (s.k * sd > 1 / 110) return; along(k % 5 === 3 ? 'boutique' : 'maisonHaute', m, sd, 12, { a: [(k + (sd > 0 ? 2 : 0)) % 4] }); });
    each(TOWN[0] + 30, TOWN[1], 8.3, (m, k) => { const u = hsh(k, sd + 3), o = { any: 0 }; if (u < 0.5) along('etal', m, sd, 1.9, { ...o, a: [k % 4] }); else if (u < 0.62) along('sacs', m, sd, 1.8, o); else if (u < 0.74) along('jarres', m, sd, 1.8, o); else if (u < 0.84) along('charrette', m, sd, 2.4, { x: 1, t: 1.3 }); if (k % 3 === 0) along('lanterne', m + 4, sd, 1.4, { x: 1 }); for (const i of [0, 1]) along('villageois', m + 2 + i * 2.6, sd, 1.5 + 1.8 * hsh(k, i + 9), { x: 1, t: 2 * hsh(k + 5, i) - 1, a: [(k * 2 + i) % 5] }); }); }
  // the iron works, before, in and after the hall
  each(WORKS.hall[0] + 4, WORKS.hall[1], 9, (m, k) => { for (const sd of [-1, 1]) { const l = ['etabli', 'forge', 'roues', 'tourMeca', 'chaudiere', 'caisseOutils'][(k + (sd > 0 ? 3 : 0)) % 6]; along(l, m, sd, 2.3, { any: 1, level: 1, over: 1 }); if (k & 1) along('ouvrier', m + 3.4, sd, 1.5, { any: 1, level: 1, over: 1, x: 1, a: [k % 3] }); } });
  each(4540, 5110, 23, (m, k) => { if (m > WORKS.hall[0] - 14 && m < WORKS.hall[1] + 14) return; const sd = k & 1 ? 1 : -1; along(['tasCharbon', 'roues', 'caisseOutils', 'reservoir', 'aiguillage', 'butoir'][k % 6], m, sd, 3); along('ouvrier', m + 5, sd, 1.8, { x: 1, a: [k % 3] }); if (k % 3 === 0) along('locoStatique', m + 9, -sd, 5, { a: [k & 1] }); if (k % 3 === 1) along('wagonCharbon', m + 9, -sd, 4.4); });

  // ---------- on the road: standing trains, carts ----------
  const batch = (label, n, a = []) => { const m = new THREE.InstancedMesh(SKIN_STEAM.solid(SHAPES[label](...a), skin), one, Math.max(1, n)); m.count = n; m.frustumCulled = false; m.castShadow = true; m.userData.dyn = 1; h.scene.add(m); return m; };
  const STANDS = { engine: 'locoStatique', coach: 'voiture', van: 'wagonThe', coal: 'wagonCharbon', cart: 'charrette', chests: 'caissesThe', boiler: 'chaudiere' }, chimneys = [];
  M.things.forEach(([k, m], i) => { const [x, z, , , ry] = M.obst[i], y = S[at(m)].y, a = ry - Math.PI / 2; put(STANDS[k], x, y + 0.02, z, a, { over: 1, a: k === 'engine' ? [i % 2] : [] }); if (k === 'engine' && m < 4000) chimneys.push([x + Math.cos(a) * 2, y + 3.7, z - Math.sin(a) * 2]); });
  // the trains of the traffic: an engine, its coal, three vehicles
  const RANK = [['locoStatiqueSteam', [1]], ['wagonCharbonSteam', []], ['wagonTheSteam', []], ['wagonTheSteam', []], ['wagonTheSteam', []]], kinds = [...new Set(RANK.map(r => r[0]))].map(label => { const l = T.trucks.map((k, i) => i).filter(i => RANK[T.trucks[i].rank][0] === label); return [batch(label, l.length, RANK.find(r => r[0] === label)[1]), l]; });
  const jit = a => (Math.random() - 0.5) * a; let due = 0, smoke; // smoke: made at the first frame, the engine has no puffs yet while the scenery is built

  if (window.SOUND && SOUND.spots) { const line = z => Array.from({ length: 14 }, (_, k) => { const s = S[at(z[0] + (z[1] - z[0]) * k / 13)]; return [s.x, s.y, s.z]; }), engines = T.trucks.filter(k => !k.rank).map(k => k.spot = { x: 0, y: 0, z: 0 });
    SOUND.spots(M.id, [...engines.map(p => ({ p, sound: 'train', r: 130, vol: 0.9 })), { along: line(TOWN), sound: 'murmurEgee', r: 60, vol: 0.5 }, { along: line(WORKS.station), sound: 'murmurEgee', r: 60, vol: 0.5 }, { along: line(WORKS.hall), sound: 'crusher', r: 90, vol: 0.35 }, { along: line(FOREST), sound: 'forest', r: 60, vol: 0.4 }, { p: { x: PLACES.cascade[0], y: 0, z: PLACES.cascade[1] }, sound: 'waterfall', r: 160, vol: 0.6 }]); }

  return dt => { clock += dt; smoke = smoke || h.softPuffs(320, [0.62, 0.6, 0.57], 0.6, 2.6, 0.8, 0.9, 4);
    const q = traffic(T, h.time()); for (const [m, l] of kinds) { l.forEach((k, i) => { const v = q[k]; D.position.set(v.x, v.y + 0.02, v.z); D.rotation.set(0, -v.th, Math.atan(v.sl)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; } for (const v of q) if (v.spot) { v.spot.x = v.x; v.spot.y = v.y; v.spot.z = v.z; }
    for (due += dt * 22; due > 1; due--) { for (const v of q) if (!v.rank) smoke.emit(v.x + Math.cos(v.th) * 2, v.y + 3.7, v.z + Math.sin(v.th) * 2, v.vx * 0.5 + jit(1), 3 + Math.random(), v.vz * 0.5 + jit(1)); if (chimneys.length && Math.random() < 0.6) { const [x, y, z] = chimneys[Math.random() * chimneys.length | 0]; smoke.emit(x, y, z, jit(0.8) + 0.5, 1.6 + Math.random() * 0.6, jit(0.8)); } }
    if (dt > 0) smoke.step(dt); };
};
