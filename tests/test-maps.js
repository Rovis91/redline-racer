// node test-maps.js — each map of maps.js runs through the real physics: valid track, lap completed on autopilot, plausible car.
// The city has its own, more complete tests, in test.js (its figures must not move: the city's records).
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/data/gold-laps.js'); require('../src/engine/sim.js');
// inventory: a map is assembled from its data, its lazy-loaded scenery catalogue, its gold trace and its English title.
globalThis.window = globalThis; require('../src/render/scenery.js'); require('../src/render/crowd.js'); require('../src/maps/roomba/plan-roomba.js'); for (const M of MAPS) require('../src/maps/' + M.th.scenery + '/scenery-' + M.th.scenery + '.js'); require('../src/engine/lang.js');
require('../src/data/map-assets.js');
{ const EN = HEADING_EN;
  for (const M of MAPS) {
    assert(typeof SCENERY[M.th.scenery] === 'function', M.id + ' : no scenery ' + M.th.scenery + ' in scenery-' + M.th.scenery + '.js');
    assert(GAME_ASSETS.maps[M.th.scenery].includes('src/maps/' + M.th.scenery + '/scenery-' + M.th.scenery + '.js'), M.id + ' : scenery missing from map-assets.js');
    assert(typeof TRACES_GOLD[M.id] === 'string' && TRACES_GOLD[M.id].startsWith(CHALLENGE_V + '.' + M.id + '.'), M.id + ' : no gold trace in gold-laps.js');
    const t = EN[M.id] || M.th.hud.heading; assert(t && t.length === 2 && t.every(l => l), M.id + ' : titre anglais absent');
  }
  for (const id in EN) assert(MAPS.some(M => M.id === id), 'TITLE_EN : unknown map ' + id);
  assert.deepStrictEqual(EVENING.map(M => M.id).sort(), MAPS.map(M => M.id).sort(), 'NIGHT : each map once in the Tour');
  assert(EVENING.every((M, i) => /^\d\d:\d\d$/.test(M.hour) && (!i || (M.hour < '12' ? '24' + M.hour : M.hour) > (EVENING[i - 1].hour < '12' ? '24' + EVENING[i - 1].hour : EVENING[i - 1].hour))), 'NIGHT : the hours advance, from evening to morning');
  console.log('OK  inventory : scenery, gold trace and title of ' + MAPS.length + ' maps'); }
// th.tun.without: the engine ignores a name it does not know, and draws its own tunnel over the map's scenery; the known names are the ones game.js asks for
{ const known = new Set([...require('fs').readFileSync(require('path').join(__dirname, '../src/engine/game.js'), 'utf8').matchAll(/WITHOUT\.has\('(\w+)'\)/g)].map(m => m[1])); assert(known.size, 'tun.without: no name found in game.js');
  for (const M of MAPS) for (const k of M.th.tun?.without || []) assert(known.has(k), `${M.id} : th.tun.without: unknown name '${k}' (known: ${[...known].join(', ')})`); }
// the Ocres ford quickly washes the car (game.js, dirtyFrame: aq threshold > 0.08): the wettest road on the map must cross it
{ const q = buildTrack(THREE, MAPS.find(M => M.id === 'terre')).surf; assert(Math.max(...q.map(s => s.aq)) > 0.08, 'terre: the ford does not reach the wash threshold (0.08)'); }
const H = 1 / 120, deg = r => r * 180 / Math.PI; let surfTxt = '', surfMap = '', linkMax = [0], goldTxt = [];
// Maps still in blockout whose layout breaks, on purpose or for now, what the full run below takes for granted. They get the race with styles, then the short run: two autopilot laps on the road, and a gold trace under its threshold.
// Remove a map from this list once its layout is settled: the full run then says what is left to fix.
const BLOCKOUT = { lune: 'a crater-rim jump with a hard landing, a track that passes 22 m from itself, a drivable crater (place) without the arch of Paris',
  autoroute: 'a minimum radius of 14 m, a track that passes 2 m from itself, a hard landing',
  berlin: 'a road from A to B, whose gold trace steps across the seam between its end and its start', steam: 'a spiral that passes under itself',
  roomba: 'two floors, one road above the other, hard landings at the foot of the steps', dante: 'two free falls that end in a hard landing', london: 'a drivable circus (place) without the arch of Paris' };
// back on track, all along every map (jumps, plazas, solid boxes, parked truck, traffic): never forward, never inside a wall, an obstacle or another vehicle, and it can drive on
const backEverywhere = (T, M) => {
  const { S, n } = T, held = { steer: 0, gas: 0, brake: 0, hand: false, back: true }, none = { ...held, back: false }; let far = 0;
  for (let i = 0; i < n; i += 3) for (const lap of [0, 1]) { const s = S[i], d = (i % 2 ? 1 : -1) * (roadEdge(s, i % 2 ? 1 : -1) - 1.1), c = Object.assign(newCar(T), { idx: i, dist: lap * n + i, x: s.x - s.tz * d, y: s.y, z: s.z + s.tx * d, d, th: i, back: 0.499, hp: wallFace(s, d) });
    const others = traffic(T, i), was = c.dist; backOnTrack(c, held, T, others, H);
    const why = `${M.id}, sample ${i}: `; const behind = (i - c.idx + n) % n; assert(c.helped && c.dist < was && behind > 0 && behind < 60 && behind === was - c.dist, why + 'put forward'); far = Math.max(far, was - c.dist);
    assert(others.every(o => Math.abs(o.y - c.y) > 3 || Math.hypot(o.x - c.x, o.z - c.z) > 7), why + 'inside a truck');
    const x = c.x, z = c.z, k = c.idx; assert(Math.hypot(x - S[k].x, z - S[k].z) < 0.01, why + 'not at the centre');
    for (const [hx, hz, r] of (T.obst ? T.obst[k] : []).map(o => { const qx = x - o.x, qz = z - o.z; return [Math.max(0, Math.abs(qx * o.c - qz * o.s) - o.hx), Math.max(0, Math.abs(qx * o.s + qz * o.c) - o.hz), 1.1]; })) assert(Math.hypot(hx, hz) > r, why + 'inside a box');
    step(c, none, T, H); assert(Math.hypot(c.vx, c.vz) < 5.5, why + 'speed gained from the height it had on a wall'); assert(!c.rub && Math.abs(c.idx - k) < 2 && Math.abs(c.y - ground(T, c)) < 0.5, why + 'touches something, or is not on the road'); }
  // nothing to gain at the start, where there is no nitro to lose: held from GO, the button never gets the car anywhere sooner
  const sprint = back => { const R = newRace(T, 3, []), c = R.cars[0]; let t = 0; while (c.dist < 100 && t < 60) { stepRace(R, { ...autopilot(c, T), back }, H); t += H; } return t; };
  assert(sprint(true) > sprint(false), M.id + ': a return at the start gains time');
  assert(far < 60, `${M.id}: put back ${far * 2} m behind`); return far * 2;
};
console.log('OK  back on track everywhere, m back at most: ' + MAPS.map(M => M.id + ' ' + backEverywhere(buildTrack(THREE, M), M)).join(' · '));
// the race as the game runs it, rivals with their style (d = difficulty, pl = level of the player's car, grid: see newRace): everybody finishes, nobody leaves the road, no rival stands still for 20 s (stuck)
function raceStyles(M, T, d = 2, pl = 1, grid) {
  const R = newRace(T, 3, AI_LVL.map(l => l * DIFF[d].k), DIFF[d].el, { diff: DIFF[d], grid, light: true, launch: true }), last = R.cars.map(c => c.dist); let tl = 0; R.cars[0].lvl = pl;
  while (!R.done && R.t < 900) { stepRace(R, null, H);
    for (const c of R.cars) assert(Number.isFinite(c.x) && (Math.abs(c.d) <= roadEdge(T.S[c.idx], c.d) || insidePlace(T, c.x, c.z)), M.id + ' : styles, car off track');
    if (R.t - tl > 20) { tl = R.t; R.cars.forEach((c, i) => { assert(c.ending || c.dist > last[i] + 25, `${M.id} : styles, car ${i} stuck at ${R.t | 0} s`); last[i] = c.dist; }); } }
  assert(R.done, M.id + ' : styles, the race does not end');
}
// a rival stopped behind the double-parked truck drives on (in this race one used to wait there for good, off the gas)
{ const M = MAPS.find(M => M.id === 'paris'); raceStyles(M, buildTrack(THREE, M), 0, 0.92, [3, 1, 2, 0]); }
for (const M of MAPS) {
  raceStyles(M, buildTrack(THREE, M));
  if (BLOCKOUT[M.id]) { const T = buildTrack(THREE, M), { S, n } = T, c = newCar(T); let t = 0;
    while (c.dist < 2 * n && t < 900) { step(c, autopilot(c, T), T, H); t += H; assert((Math.abs(c.d) <= roadEdge(S[c.idx], c.d) || insidePlace(T, c.x, c.z)) && Number.isFinite(c.x), M.id + ' : the autopilot leaves the road'); }
    assert(c.dist >= 2 * n, M.id + ' : the autopilot does not complete the lap');
    const ref = lapRef(T), gold = challengeRead(TRACES_GOLD[M.id]), cutoff = ref.t * (M.med || [1.1, 1.03, 0.97])[2];
    assert(!gold.err && gold.mapDef === M.id && gold.t <= cutoff, M.id + ' : gold trace unreadable or above the gold threshold: rerun node tools/build-gold-laps.js ' + M.id);
    goldTxt.push(`${M.id} ${gold.t.toFixed(1)} s (seuil ${cutoff.toFixed(1)})`);
    console.log(`PART ${M.id.padEnd(7)} ${Math.round(T.len)} m, flying lap ${ref.t.toFixed(1)} s; short run only (${BLOCKOUT[M.id]})`); continue; }
  surfMap = '';
  const T = buildTrack(THREE, M), { S, n, W } = T, CARD = T.car;
  const rmin = 1 / Math.max(...S.map(s => Math.abs(s.k)));
  assert(rmin > 15, `${M.id} : minimum radius too tight (${rmin})`);
  let cross = 1e9;
  for (let i = 0; i < n; i += 2) for (let j = i + 40; j < n; j += 2) { if (n - j + i < 40) continue; cross = Math.min(cross, Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z)); }
  assert(cross > 2 * W + 8, `${M.id} : the track crosses itself (${cross})`);
  assert(T.sp[0] < T.sp[1] && T.h0 < T.h1 && (!T.tun || T.t0 < T.t1), `${M.id} : sectors out of order`);
  // two laps on autopilot: the second, a flying lap, gives the figures
  // relief: with no jump or drivable wall declared, the car never leaves the ground; with them, it never passes under, and the flying lap counts at least one flight per jump, with no landing that breaks the speed
  let c = newCar(T), t = 0, t1 = 0, hits = 0, vmax = 0, vmin = 1e9, flights = 0, dur = 0;
  assert(T.vert === !!(M.jumps || M.trough), M.id + ' : relief active by mistake');
  while (c.dist < 2 * n && t < 900) {
    const av = c.air; step(c, autopilot(c, T), T, H); t += H; assert((Math.abs(c.d) <= roadEdge(S[c.idx], c.d) || insidePlace(T, c.x, c.z)) && Number.isFinite(c.x));
    assert(T.vert ? c.y >= ground(T, c) - 1e-9 : !c.air && c.y === ground(T, c), M.id + ' : the car leaves the ground or passes under');
    if (c.dist >= n) { if (c.air && !av) flights++; if (c.land > 9) dur++; }
    if (c.dist >= n) { if (!t1) t1 = t; const v = Math.hypot(c.vx, c.vz); vmax = Math.max(vmax, v); vmin = Math.min(vmin, v); if (c.hit > 3) hits++; }
  }
  assert(c.dist >= 2 * n, `${M.id} : the autopilot does not complete the lap`);
  assert(hits <= 2, `${M.id} : the autopilot hits the walls (${hits})`);
  assert(flights >= (M.jumps || []).length && !dur, `${M.id} : ${flights} flights on the flying lap for ${(M.jumps || []).length} tremplins, ${dur} hard landings`);
  // standing start, throttle flat out: plausible 0 to 100 km/h, and the automatic gearbox upshifts through all useful gears without sitting on the rev limiter
  c = newCar(T); let t100 = 0;
  for (let i = 0; i < 8 / H && !t100; i++) { step(c, { steer: 0, gas: 1, brake: 0, hand: false }, T, H); if (c.vf >= 100 / 3.6) t100 = (i + 1) * H; assert(c.rpm <= CARD.red + 200); }
  assert(t100 > 2.5 && t100 < 6.5, `${M.id} : 0 to 100 km/h in ${t100} s`);
  // --- driving, on an open plane (no walls: a single track sample, stuck under the car at each step) ---
  const O = { x: 0, y: 0, z: 0, tx: 1, tz: 0, k: 0, sl: 0 }, TO = { S: [O], n: 1, mapDef: T.mapDef, car: T.car, kt: T.kt }, I = (steer, gas, brake = 0, hand = false) => ({ steer, gas, brake, hand });
  const go = (c, inp, sec) => { for (let i = 0; i < sec / H; i++) { O.x = c.x; O.z = c.z; const v = Math.hypot(c.vx, c.vz) || 1; O.tx = c.vx / v; O.tz = c.vz / v; step(c, inp, TO, H); } return c; };
  // launch: far away (in Paris, the arch piers are near the origin)
  const launcher = v => { const c = Object.assign(newCar(T), { idx: 0, x: 1e5, z: 1e5 }); let i = 0; while (Math.hypot(c.vx, c.vz) < v && i++ < 60 / H) go(c, I(0, 1), H); return c; };
  const cap = c => Math.atan2(c.vz, c.vx), lst = c => deg(Math.atan2(Math.abs(c.vl), Math.abs(c.vf))), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // radius of the path (signed: positive if it turns toward the side of the first steering input), measured between 0.7 and 1.2 s after the start of the command
  const arcRadius = (c, inp) => { go(c, inp, 0.7); let d = 0, tw = 0, p = cap(c); for (let i = 0; i < 60; i++) { go(c, inp, H); d += Math.hypot(c.vx, c.vz) * H; tw += wrap(cap(c) - p); p = cap(c); } return d / tw; };
  const vtop = Math.hypot(launcher(999).vx, launcher(999).vz), ext = rmin + W, v120 = 120 / 3.6, v200 = 200 / 3.6, glisse = v => go(launcher(v), I(1, 0, 0, true), 0.3);
  const r120 = arcRadius(launcher(v120), I(1, 1)), r120l = arcRadius(launcher(v120), I(1, 0)), rtop = arcRadius(launcher(vtop - 0.5), I(1, 1)), r240 = arcRadius(launcher(240 / 3.6), I(1, 1));
  const gin120 = arcRadius(go(launcher(v120), I(1, 1, 0, true), 0.3), I(1, 1, 0, true)), gin = arcRadius(glisse(v200), I(1, 1, 0, true)), gn = arcRadius(glisse(v200), I(0, 1, 0, true)), gout = arcRadius(glisse(v200), I(-1, 1, 0, true)), g200 = arcRadius(launcher(v200), I(1, 1));
  // the steering commands a rotation, the same for all cars: at 120 km/h off the throttle, wheel at full lock, you get round the tightest bend of the map widened by half the road; lifting off tightens it
  assert(r120l < ext && r120l < 0.9 * r120, `${M.id} : at 120 km/h, radius ${r120} m on the throttle, ${r120l} m off the throttle (bend of ${rmin} m, ${ext} m with the half-width)`);
  // the radius depends little on speed: doubling the speed does no more than tripling it (a grip limit would quadruple it)
  assert(r240 < 3 * r120, `${M.id} : rayon ${r120} m at 120 km/h, ${r240} m at 240`);
  // but at top speed, without sliding, the tightest bend does not get through: you have to lift off, brake or slide (not on a map meant to be driven flat out, M.steady)
  assert(M.steady || rtop > ext, `${M.id} : at ${vtop * 3.6} km/h the radius (${rtop} m) gets round the tightest bend without doing anything`);
  // slide (button held): at 200 km/h, steering inward it tightens much more than on grip; at neutral then outward it opens, without ever changing direction; at 120 km/h it gets round the tightest bend
  assert(gin120 < ext && gin < 0.8 * g200 && gin < gn && gn < gout && gout > 0, `${M.id} : slide at 200 km/h, radii ${gin} / ${gn} / ${gout} m (grip ${g200} m)`);
  // steering response: at 120 km/h, 0.2 s after the steering input the car is already turning at 85% of its rate
  const y02 = go(launcher(v120), I(1, 1), 0.2).yaw, y06 = go(launcher(v120), I(1, 1), 0.6).yaw;
  assert(y02 > 0.85 * y06, `${M.id} : volant trop lent (${deg(y02)} °/s at 0.2 s, ${deg(y06)} at 0.6 s)`);
  // slide held 1 s: sideways at 10 to 40°, losing almost no speed, and the nitro gauge has risen; handbrake released: nothing pushes on its own, and the car is straight again in under 0.5 s. A 0.3 s slide fills almost nothing
  c = go(glisse(v200), I(1, 1, 0, true), 0.7); const dhold = lst(c), vskid = Math.hypot(c.vx, c.vz);
  assert(c.drift && dhold > 10 && dhold < 40 && vskid > 0.9 * v200, `${M.id} : glisse non tenue (${dhold}°, ${vskid * 3.6} km/h)`);
  assert(c.nitro > 0.12 && c.nitro < 0.4, `${M.id} : 1 s of slide at 200 km/h must fill the gauge by a good notch (${c.nitro})`);
  go(c, I(0, 1), H); assert(!c.drift && !c.boost, M.id + ' : the exit of the slide still pushes on its own');
  let rat = H; while (lst(c) > 3 && rat < 3) { go(c, I(0, 1), H); rat += H; }
  assert(rat < 0.5, `${M.id} : car not straightened after the slide (${rat} s)`);
  c = go(glisse(v200), I(0, 1), H); assert(!c.drift && c.nitro < 0.04, `${M.id} : a slide too short fills the gauge (${c.nitro})`);
  // order of the ways to complete a flying lap: sliding while spending the nitro gained (the fastest), clean for the autopilot, flat out without braking into the walls (the slowest).
  // And the autopilot, given a full gauge at the start of the flying lap, spends it on the straight: faster than the clean lap, without hitting more or missing a landing (this is the medal reference).
  // Sliding driver (driveSkid of sim.js): it slides as soon as the path asks for more than 90% of the grip yaw, holds it as long as it asks for more than 30%, and allows itself 20% more speed than the clean driver.
  const lap = t - t1, lapRun = (drive, gauge = 0) => { const c = newCar(T); let t = 0, t1 = 0, b = 0, pb = 0, h = 0, d = 0; while (c.dist < 2 * n && t < 900) { step(c, drive(c), T, H); t += H; if (!t1 && c.dist >= n) { t1 = t; c.nitro = gauge; } if (t1 && c.boost > 0 && pb <= 0) b++; if (t1 && c.hit > 3) h++; if (t1 && c.land > 9) d++; pb = c.boost; } return [t - t1, b, h, d, c.nitro]; };
  const [tni, bni, hni, dni, remain] = lapRun(c => autopilot(c, T), 1);
  assert(bni && remain <= 0.3 && tni < lap - 0.3 && hni <= hits && !dni, `${M.id} : autopilot lap with a nitro gauge ${tni} s (${bni} coups, reste ${remain}, ${hni} chocs, ${dni} hard landings) against ${lap} s without`);
  const [tfull, , hfull] = lapRun(c => ({ ...autopilot(c, T), gas: 1, brake: 0 })), [tskid, boosts, hskid] = lapRun(driveSkid(T, 1, 1.2, 0.9, 0.3));
  assert(boosts > 1 && tskid < lap * (M.surf && M.surf.backdrop === 'snowSurf' ? 1.02 : 1), // on snow, the (gentle) slide does not necessarily pay any more: within 2%
     `${M.id} : slide lap (${tskid} s, ${boosts} coups de nitro, ${hskid} hits) not faster than the clean lap (${lap} s)`);
  // soft walls (sim.js WALL_*, cut 70 % at the author's request): riding them flat out is a tactic now (up to ~2 % faster than the clean lap, stade), so only check that it does hit them
  assert(M.steady || hfull, `${M.id} : flat out never touched a wall (${tfull} s against ${lap} s)`);
  // traffic: finite positions, on the road; a car stopped in a queue gets pushed without being crossed through
  if (M.traffic) {
    for (const tt of [0, 37.3, 400]) for (const k of traffic(T, tt)) assert(Number.isFinite(k.x) && Math.abs(k.d) < W - 1.4, `${M.id} : camion hors route`);
    let t0 = -1, free = -1; while (free < 0 && t0 < 400) free = traffic(T, ++t0).findIndex(k => !k.carrier && Math.hypot(k.vx, k.vz) > k.v - 1 && S.every((s, i) => (i - k.idx + 10 + n) % n > 49 || Math.abs(s.k) < 1 / 2000)); // a truck out of the jam, on a straight, at the time t0 (not one that is a ramp there)
    const k0 = T.trucks[free], s = S[(k0.idx + 20) % n]; c = newCar(T); Object.assign(c, { x: s.x - s.tz * k0.lane, z: s.z + s.tx * k0.lane, idx: (k0.idx + 20) % n, th: Math.atan2(s.tz, s.tx) });
    let hit = 0; for (let i = 0; i < 4 / H; i++) { step(c, { steer: 0, gas: 0, brake: 0, hand: false }, T, H); hitTraffic(c, T, t0 + i * H); hit = Math.max(hit, c.hit); }
    assert(hit > 5 && Math.hypot(c.vx, c.vz) > 5, `${M.id} : the truck does not push the car (${hit})`);
    // overtaking a truck close in, without touching it, fills the gauge; overtaking it wide, no; hitting it costs a quarter of it, once per contact
    const double = (lat, gauge = 0, turn = 0, steer = 0) => { const k = traffic(T, t0)[free], i = (k.idx - 8 + n) % n, s = S[i], d = k.lane + (k.lane > 0 ? -lat : lat), v = k.v + 30, c = newCar(T), th = Math.atan2(s.tz, s.tx) + turn; let h = 0, hard = 0, low = 1;
      Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, idx: i, th, vx: Math.cos(th) * v, vz: Math.sin(th) * v, nitro: gauge });
      for (let j = 0; j < 1 / H; j++) { step(c, { steer, gas: 1, brake: 0, hand: false }, T, H); hitTraffic(c, T, t0 + j * H, H); h = Math.max(h, c.hit); if (c.hit > 3) hard++; low = Math.min(low, c.nitro); } return [c.nitro, h, hard, low]; };
    const ras = double(3.4), wdth = double(5.5), inner = double(0, 1), out = k0.lane > 0 ? -1 : 1, scrape = double(0, 1, 0.1 * out, -0.3 * out); // scrape: goes out towards the middle of the road, then steers back into the truck, hard hits more than 0.4 s apart in one contact
    assert(ras[0] > 0.05 && !ras[1] && wdth[0] === 0 && !wdth[1] && inner[1] > 5 && inner[0] === 0.75, `${M.id} : truck overtaken close in (gauge ${ras[0]}, choc ${ras[1]}), wide (${wdth}), hit (gauge ${inner[0]}, choc ${inner[1]})`);
    assert(scrape[2] > 1 && scrape[3] === 0.75, `${M.id} : a prolonged truck contact must cost a quarter of the gauge once (gauge down to ${scrape[3]}, ${scrape[2]} hard steps)`);
  }
  // rain: drizzle (strength 1, the shiny asphalt of the city) slides a little; a downpour slows the autopilot by up to 16% without sending it into the walls, and lengthens the braking
  // with no surface declared, the road is dry everywhere (T.surf[i] === SURF.sec), except under a downpour
  assert(T.surf.length === n); assert(M.surf || T.surf.every(q => q === SURF.sec) === !M.th.rainFx, M.id + ' : road wet where it is not raining');
  if (T.surf.some(q => q !== SURF.sec)) {
    const E = T.surf; T.surf = null; const [sec, , hdry] = lapRun(c => autopilot(c, T)); T.surf = E;
    if (!M.surf) assert(lap > 1.002 * sec && lap < 1.16 * sec, `${M.id} : lap in the rain ${lap} s, dry ${sec} s`);
    // declared surface (snow, ice, dirt): the map drives differently from dry, without turning into a rink. The lap loses 8 to 35% (on a dirt base: -5 to 35%, because the map is narrow and tuned for dirt; dry, the autopilot gets there too fast, hits and loses more than it gains: the number of dry hits is shown), and bare ice, if any, stays in patches: less than a quarter of the lap
    else { const gl = T.surf.filter(q => q.corner > 0.45).length / n; surfMap = `, ${((lap / sec - 1) * 100).toFixed(0)} % slower than dry (${sec.toFixed(1)} s${hdry ? ', where the autopilot hits ' + hdry + ' fois' : ''}), bare ice on ${(gl * 100).toFixed(0)} % of the lap`;
      assert((M.surf.backdrop ? lap > ({ terre: 0.95, cobbles: 1.03, damp: 1 }[M.surf.backdrop] || 1.08) * sec : lap >= sec - 0.05) && lap < 1.35 * sec && gl < 0.25, `${M.id} : lap ${lap} s${surfMap}`); }
  }
  // surfaces (SURF table): launched dry, then placed on each surface, on an isOpen plane. Braking distance from 200 km/h, radius at full steering lock at 120 km/h, speed lost in 2 s off the throttle from 100 km/h
  { const over = (q, v, f) => { const c = launcher(v); c.x = c.z = 1e5; TO.surf = [q]; // (far away: in Paris, the arch piers are on the path)
      const r = f(c); TO.surf = null; return r; };
    const brakes = q => over(q, v200, c => { let d = 0; while (c.vf > 1) { go(c, I(0, 0, 1), H); d += c.vf * H; } return d; }), ray = q => over(q, v120, c => arcRadius(c, I(1, 1))), wheelPart = q => over(q, 100 / 3.6, c => 100 / 3.6 - go(c, I(0, 0), 2).vf);
    const f = {}, r = {}; for (const k in SURF) { f[k] = brakes(SURF[k]); r[k] = ray(SURF[k]); }
    const txt = Object.keys(SURF).map(k => `${k} ${f[k].toFixed(0)} m / ${r[k].toFixed(0)} m`).join(', ');
    assert(f.damp > 1.2 * f.sec, M.id + ' : braking in the rain must be longer (' + txt + ')');
    assert(f.iceSurf > 2.5 * f.sec && r.iceSurf > 2 * r.sec, `${M.id} : on ice, braking and radius must be clearly larger than dry (${txt})`);
    assert(f.snowSurf > 1.3 * f.sec && f.snowSurf < 0.8 * f.iceSurf && r.snowSurf > 1.2 * r.sec && r.snowSurf < 0.8 * r.iceSurf, `${M.id} : packed snow must sit between dry and ice (${txt})`);
    // dirt: braking a little worse, turning almost as tight, the car slows on its own, and the slide starts earlier (at 36 km/h, handbrake and steering: nothing when dry)
    const part = q => over(q, 36 / 3.6, c => go(c, I(1, 1, 0, true), 0.15).drift);
    assert(f.terre > 1.1 * f.sec && f.terre < f.snowSurf && r.terre < 1.15 * r.sec && wheelPart(SURF.terre) > wheelPart(SURF.sec) + 0.5 && part(SURF.terre) && !part(SURF.sec), `${M.id} : terre (${txt}, roue libre ${wheelPart(SURF.terre)} contre ${wheelPart(SURF.sec)} m/s, slide at 36 km/h ${part(SURF.terre)})`);
    surfTxt = txt; }
  // a square where you can drive everywhere: you cross the arch along its axis without touching; launched at a pier, you hit it without going into it; you rejoin the track on exit
  if (M.place) {
    const P = M.place, ux = Math.sin(P.a), uz = Math.cos(P.a), launcher = (ox, oz, th) => { const c = newCar(T), s0 = S.reduce((b, s, k) => Math.hypot(s.x - ox, s.z - oz) < Math.hypot(S[b].x - ox, S[b].z - oz) ? k : b, 0);
      return Object.assign(c, { x: ox, z: oz, th, vx: Math.cos(th) * 25, vz: Math.sin(th) * 25, idx: s0, dist: s0 }); };
    let c = launcher(P.c[0] - ux * 40, P.c[1] - uz * 40, Math.atan2(uz, ux)), h = 0;
    for (let i = 0; i < 2.5 / H; i++) { step(c, { steer: 0, gas: 0.3, brake: 0, hand: false }, T, H); if (c.hit > 0) h++; }
    const doneFlag = (c.x - P.c[0]) * ux + (c.z - P.c[1]) * uz;
    assert(h === 0 && doneFlag > 20, `${M.id} : you do not cross the arch (${h} chocs, ${doneFlag | 0} m past the centre)`);
    // from the arrival avenue, through the arch, to the departure avenue: progress along the track follows, you set off again on the track
    { const e = S.findIndex(s => Math.hypot(s.x - P.c[0], s.z - P.c[1]) < P.r) - 10, x = S.findIndex((s, k) => k > e + 20 && Math.hypot(s.x - P.c[0], s.z - P.c[1]) > P.r) + 40, Wp = [[P.c[0] - ux * 40, P.c[1] - uz * 40], [P.c[0] + ux * 40, P.c[1] + uz * 40], [S[x].x, S[x].z]];
      c = Object.assign(newCar(T), { x: S[e].x, z: S[e].z, idx: e, dist: e, th: Math.atan2(S[e].tz, S[e].tx), vx: S[e].tx * 25, vz: S[e].tz * 25 }); let k = 0, hh = 0;
      for (let i = 0; i < 20 / H && !(k === 2 && c.idx >= x - 10); i++) { if (k < 2 && Math.hypot(Wp[k][0] - c.x, Wp[k][1] - c.z) < 8) k++; const a = wrap(Math.atan2(Wp[k][1] - c.z, Wp[k][0] - c.x) - c.th);
        const v = Math.hypot(c.vx, c.vz); step(c, { steer: Math.max(-1, Math.min(1, a * 3)), gas: v < 17 ? 0.35 : 0, brake: v > 20 ? 0.5 : 0, hand: false }, T, H); if (c.hit > 3) hh++; } // at 60 km/h: on the cobbles, faster, you have to brake to aim for the arch
      assert(k === 2 && c.idx >= x - 10 && c.dist >= x - 10 && !hh, `${M.id} : crossing the square through the arch (step ${k}, sample ${c.idx} of ${x}, ${hh} chocs)`); }
    const [px, pz] = P.piers[0], wx = P.c[0] + px * Math.cos(P.a) + pz * Math.sin(P.a), wz = P.c[1] - px * Math.sin(P.a) + pz * Math.cos(P.a), ax = wx - 30;
    c = launcher(ax, wz, 0); let hit = 0, inner = 0;
    for (let i = 0; i < 2 / H; i++) { step(c, { steer: 0, gas: 1, brake: 0, hand: false }, T, H); hit = Math.max(hit, c.hit);
      const qx = c.x - P.c[0], qz = c.z - P.c[1], lx = qx * Math.cos(P.a) - qz * Math.sin(P.a), lz = qx * Math.sin(P.a) + qz * Math.cos(P.a);
      if (P.piers.some(([x, z, a, b]) => Math.abs(lx - x) < a - 0.3 && Math.abs(lz - z) < b - 0.3)) inner++; }
    assert(hit > 3 && !inner, `${M.id} : the arch pier does not block (hit ${hit}, ${inner} not inside)`);
    // central reservation: the track goes round it wide; launched at the crown of bollards off the arch axis, from outside as from inside, you hit it without crossing it
    if (P.island) { const [ri] = P.island, cs = Math.cos(P.a), sn = Math.sin(P.a), ray = q => Math.hypot(q.x - P.c[0], q.z - P.c[1]);
      assert(S.every(s => ray(s) > ri + 20), `${M.id} : the track passes too close to the central reservation`);
      for (const [r0, direction] of [[ri + 25, -1], [ri - 25, 1]]) { c = launcher(P.c[0] + cs * r0, P.c[1] - sn * r0, Math.atan2(-sn * direction, cs * direction)); let impact = 0, crossed = 0;
        for (let i = 0; i < 2 / H; i++) { step(c, { steer: 0, gas: 1, brake: 0, hand: false }, T, H); impact = Math.max(impact, c.hit); if ((ray(c) - ri) * direction > 0) crossed++; }
        assert(impact > 3 && !crossed, `${M.id} : the crown of bollards does not block ${direction < 0 ? 'from outside' : 'from inside'} (choc ${impact}, ${crossed} not on the other side)`); } }
  }
  // race: 3 laps with 4 autopilots on the map's track; everyone finishes, nobody leaves the track or gets stuck
  const R = newRace(T); let wall = 0, bump = 0;
  while (!R.done && R.t < 900) { stepRace(R, null, H); for (const x of R.cars) { assert(Number.isFinite(x.x) && (Math.abs(x.d) <= roadEdge(S[x.idx], x.d) || insidePlace(T, x.x, x.z)), M.id + ' : race, car off track'); if (x.hit > 3) wall++; if (x.bump > 3) bump++; } }
  assert(R.done, M.id + ' : the race does not end');
  // medal ghosts: the reference lap is that of the medals (tni); the map's gold trace (gold-laps.js) is replayed, stays on the road from one end to the other, starts from the line, takes its time, and that time is under the gold threshold
  // longest plausible challenge link: a lap at bronze time
  { const ref = lapRef(T), med = M.med || [1.1, 1.03, 0.97], gold = challengeRead(TRACES_GOLD[M.id]), cutoff = ref.t * med[2];
    assert(ref.t === tni, `${M.id} : tourRef (${ref.t} s) is not the medal reference lap (${tni} s)`);
    assert(!gold.err && gold.mapDef === M.id, `${M.id} : trace or illisible (${gold.err}) : relancer node tools/build-gold-laps.js`);
    let outOf = 0; for (let i = 0; i < gold.trace.length; i += 4) { const x = gold.trace[i], z = gold.trace[i + 2]; let b = 0, bd = 1e9; for (let j = 0; j < n; j++) { const d = Math.hypot(S[j].x - x, S[j].z - z); if (d < bd) { bd = d; b = j; } } if (bd > S[b].w + 0.5 && !insidePlace(T, x, z)) outOf++; }
    assert(!outOf && Math.hypot(gold.trace[0] - S[0].x, gold.trace[2] - S[0].z) < S[0].w + 3 && Math.abs((gold.trace.length / 4 - 1) / 20 - gold.t) < 0.25, `${M.id} : gold trace off the road (${outOf} points), far from the line or of wrong duration: rerun node tools/build-gold-laps.js`);
    assert(gold.t <= cutoff, `${M.id} : the gold trace (${gold.t} s) is not under the gold threshold (${cutoff} s)`);
    const link = challengeCode(M.id, ref.t * med[0], stretch(ref.trace, med[0])).length; if (link > linkMax[0]) linkMax = [link, M.id, ref.t * med[0]];
    goldTxt.push(`${M.id} ${gold.t.toFixed(1)} s (seuil ${cutoff.toFixed(1)})`); }
  const k = v => Math.round(v * 3.6);
  console.log(`OK  ${M.id.padEnd(7)} ${Math.round(T.len)} m, rayon mini ${rmin | 0} m, flying lap ${lap.toFixed(1)} s, moyenne ${k(T.len / lap)} km/h, de ${k(vmin)} at ${k(vmax)} km/h, ${hits} chocs${T.vert ? ', ' + flights + ' vols' : ''}, 0-100 en ${t100.toFixed(1)} s ; en glisse ${tskid.toFixed(1)} s (${((tskid / lap - 1) * 100).toFixed(1)} %, ${boosts} coups de nitro, ${hskid} hits), autopilot with a gauge ${tni.toFixed(1)} s, flat out ${tfull.toFixed(1)} s (+${((tfull / lap - 1) * 100).toFixed(1)} %, ${hfull} hits); radius at 120 km/h ${r120.toFixed(0)} m (off throttle ${r120l.toFixed(0)}), at ${k(vtop)} km/h ${rtop.toFixed(0)} m, sliding at 200 km/h ${gin.toFixed(0)} / ${gn.toFixed(0)} / ${gout.toFixed(0)} m (inside / neutral / outside), drift ${dhold.toFixed(0)}° ; course : ${raceOrder(R).map(x => x.ending.toFixed(0)).join(' / ')} s, ${wall} chocs mur, ${bump} car hits${surfMap}`);
}
console.log(`OK  gold ghosts: ${goldTxt.join(' · ')} ; longest challenge link: ${linkMax[0]} characters (${linkMax[1]}, lap of ${linkMax[2].toFixed(1)} s at bronze time)`);
// surfaces declared by a map (surf field: { backdrop, zones }): test maps, the touge covered with each surface, then with a single iceSurf plate.
// The autopilot reads the same table: it completes its flying lap without hitting, more slowly than dry; and the plate exists only where it is declared, blended into its edges.
{
  const touge = MAPS.find(m => m.id === 'touge'), loadTest = surf => buildTrack(THREE, { ...touge, id: 'attempt', surf });
  const lapRun = T => { const c = newCar(T), n = T.n; let t = 0, t1 = 0, h = 0; while (c.dist < 2 * n && t < 900) { step(c, autopilot(c, T), T, H); t += H; if (!t1 && c.dist >= n) t1 = t; if (t1 && c.hit > 0) h++; } assert(c.dist >= 2 * n, 'surface: lap not completed'); return [t - t1, h]; };
  const res = {}; for (const k in SURF) { const T = loadTest(k === 'sec' ? undefined : { backdrop: k }); assert(T.surf.every(q => q === SURF[k]), k + ' : the backdrop does not cover the whole map'); res[k] = lapRun(T); }
  const txt = Object.keys(res).map(k => `${k} ${res[k][0].toFixed(1)} s`).join(', ');
  for (const k in res) assert(!res[k][1], `the autopilot touches a wall on ${k} (${res[k][1]} contacts ; ${txt})`);
  assert(res.iceSurf[0] > 1.3 * res.sec[0] && res.snowSurf[0] > 1.08 * res.sec[0] && res.snowSurf[0] < res.iceSurf[0] && res.terre[0] > 1.02 * res.sec[0] && res.terre[0] < res.snowSurf[0] && res.damp[0] > 1.02 * res.sec[0], 'touge laps by surface: ' + txt);
  const T = loadTest({ zones: [[24, 28, 'iceSurf']] }), near = p => T.S.reduce((b, s, i) => Math.hypot(s.x - p[0], s.z - p[1]) < Math.hypot(T.S[b].x - p[0], T.S[b].z - p[1]) ? i : b, 0), [a, m, b] = [24, 26, 28].map(i => near(touge.pts[i]));
  assert(T.surf[m] === SURF.iceSurf && T.surf[(a + T.n - 40) % T.n] === SURF.sec && T.surf[(b + 40) % T.n] === SURF.sec, 'ice plate: not where it is declared');
  const edgePt = T.surf[(a + T.n - 3) % T.n]; assert(edgePt.corner > 0 && edgePt.corner < SURF.iceSurf.corner && edgePt.brakes > 0 && edgePt.brakes < SURF.iceSurf.brakes, 'plaque de glace : bord non fondu');
  const [tp, hp] = lapRun(T); assert(!hp && tp > res.sec[0] + 0.3 && tp < res.iceSurf[0], `ice plate: lap ${tp} s (${hp} contacts), dry ${res.sec[0]} s`);
  console.log(`OK  surfaces (touge) : ${txt}, an ice plate ${tp.toFixed(1)} s; braking from 200 km/h / radius at 120 km/h: ${surfTxt}`);
}
// radio: three stations per map (four at most); a form of at least 32 measures made of different sections; sound timbres and drum sets known to audio.js
// (variety to the ear is measured in the browser: the "Station variety" button of listen.html; there is no Web Audio under node)
const SRC = require('fs').readFileSync(__dirname + '/../src/audio/audio.js', 'utf8'), seen = new Set();
new Function(SRC); // audio.js parses without syntax error (otherwise the game stays silent: SOUND does not exist)
const SCL = { mineur: [0, 2, 3, 5, 7, 8, 10], majeur: [0, 2, 4, 5, 7, 9, 11] }, LABELS = ['do', 'do#', 'ré', 'mib', 'mi', 'fa', 'fa#', 'ground', 'lab', 'la', 'sib', 'si'];
require('../src/audio/instruments.js'); require('../src/audio/instruments-notes.js');
for (const M of [...MAPS, ...DRAFTS]) {
  assert(M.radio.length === 3 || M.radio.length === 4, M.id + ' : three stations are needed (four at most)');
  for (const s of M.radio) { if (seen.has(s)) continue; seen.add(s); // the very same station on a second map: already checked
    const w = s.name + ' : ';
    assert(!seen.has(s.name) && !seen.has(s.genre), w + 'name or genre duplicated'); seen.add(s.name); seen.add(s.genre);
    assert(s.bpm >= 80 && s.bpm <= 180 && s.name.length <= 13, w + 'tempo or name too long for the HUD');
    { // its length in bars is the one its loop is cut on, so the packed MP3 must last that long, plus a tail of 3 s at most
      const mp3 = Buffer.from(require('fs').readFileSync(__dirname + '/../src/audio/tracks/' + s.file + '.js', 'utf8').match(/= '([A-Za-z0-9+/=]+)'/)[1], 'base64');
      const x = mp3.indexOf('Info'), seconds = mp3.readUInt32BE(x + 8) * 1152 / 48000, loop = s.bars * 240 / s.bpm; // the Info header carries the number of frames
      assert(x > 0 && s.bars >= 32 && seconds >= loop && seconds < loop + 3, w + `file of ${seconds.toFixed(1)} s for a loop of ${loop.toFixed(1)} s`); if (!s.form) continue; }
    assert(s.form.length * 4 >= 32 && new Set(s.form).size >= 5, w + 'form too short or too few sections');
    assert(s.sec[s.hot] && s.sec.e, w + 'chorus or variation missing');
    if (s.raceTheme) {
      for (const key of s.form) {
        const section = s.sec[key];
        assert(section.k && section.b && section.s && section.h, w + 'rhythm section drops out in ' + key);
        assert(section.l || section.a, w + 'opening or section has no hook in ' + key);
      }
      for (const levels of Object.values(s.sectionMix || {})) for (const [part, value] of Object.entries(levels)) {
        assert('bdcgal'.includes(part) && Number.isFinite(value) && value >= 0, w + 'invalid section mix');
      }
    }
    assert(SRC.includes(' ' + s.kit + ': {'), w + 'kit inconnu ' + s.kit);
    for (const p of ['b', 'c', 'g', 'a', 'l']) { if (!s[p]) continue; const m = SRC.match(new RegExp(' ' + s[p].p + ": [{] (?:smp: '([a-zA-Z0-9]+)', )?o: [[][[]")); // a sampled timbre must also exist in instruments.js
      const e = /^e_(\w+)$/.exec(s[p].p); if (e) { assert(INS[e[1]], w + 'instrument absent de instruments.js : ' + e[1]); continue; } // e_… : one timbre per recorded instrument, made by audio.js
      assert(m, w + 'timbre inconnu ' + s[p].p); assert(!m[1] || INS[m[1]], w + 'instrument absent de instruments.js : ' + m[1]); }
    assert(!s.d || new RegExp(' ' + s.d[0] + ": [{] (?:smp: '[a-zA-Z0-9]+', )?o: [[][[]").test(SRC), w + 'nappe inconnue');
    for (const k in s.sec) for (const p in s.sec[k]) if ('kshpbdcgal'.includes(p)) { assert(s[p], w + 'section ' + k + ' : partie absente ' + p); const v = s[p].v || (p === 'd' ? [0] : s[p]); assert(s.sec[k][p].v < v.length, w + 'section ' + k + ' : variante inconnue ' + p + s.sec[k][p].v); }
    for (const v of (s.l || { v: [] }).v) for (const b of v) for (const n of b) assert(n == null || n === -99 || (n >= 55 && n <= 105), w + 'theme note ' + n);
    // tuning: out-of-key chords are declared (borrowed); each theme note, and each bass note as audio.js realigns it, belongs
    // to the scale or chord of its bar, in all the sections and at all their places in the form
    const sc = SCL[s.scl].map(i => (s.key + i) % 12), pc = n => ((n % 12) + 12) % 12, label = n => LABELS[pc(n)];
    s.prog.forEach((pr, p) => pr.CH.forEach((ch, i) => assert(ch.every(n => sc.includes(pc(n))) || (s.borrows || '').split(' ').includes(s.chordSeq[p][i]), w + 'undeclared out-of-key chord: ' + s.chordSeq[p][i])));
    for (const k in s.sec) for (let fmi = 0; fmi < s.form.length; fmi++) if (s.form[fmi] === k || (!s.raceTheme && k === s.hot && s.form[fmi] !== 'e')) for (let b = fmi * 4; b < fmi * 4 + 4; b++) {
      const sec = s.sec[k], pr = s.prog[sec.P || 0], ok = pr.OK[b % pr.OK.length], root = pr.ROOT[b % pr.ROOT.length], where = ' (section ' + k + ', mesure ' + (b + 1) + ', accord ' + s.chordSeq[sec.P || 0][b % pr.CH.length] + ')';
      if (sec.l) for (const n of s.l.v[sec.l.v][b % s.l.v[sec.l.v].length]) assert(n == null || n === -99 || ok.has(pc(n)), w + 'theme, wrong note ' + label(n) + where);
      // a held theme note (2 steps or more) does not rub against the chord: neither a semitone above one of its notes, nor the tritone of its root (unless the rubbing is intended: excluded)
      if (sec.l && !s.outOf) { const L = s.l.v[sec.l.v][b % s.l.v[sec.l.v].length], ch = pr.CH[b % pr.CH.length].map(pc);
        L.forEach((n, q) => { if (n == null || n === -99 || ch.includes(pc(n)) || !(q + 1 < 16 && L[q + 1] == null)) return;
          assert(!ch.some(c => pc(n - c) === 1) && pc(n - root) !== 6, w + 'theme, ' + label(n) + ' held, rubs against the chord, not ' + (q + 1) + where); }); }
      if (sec.b) for (const n of s.b.v[sec.b.v][b % s.b.v[sec.b.v].length]) { if (n == null || n === -99) continue;
        if (s.bBy) assert(s.bBy.includes(n) || s.bBy.includes(n - 12), w + 'bass parallel, unplanned interval ' + n + where);
        else { const j = ok.has(pc(root + n)) ? root + n : ok.has(pc(root + n - 1)) ? root + n - 1 : root + n + 1; assert(ok.has(pc(j)), w + 'bass impossible to realign ' + label(root + n) + where); } }
    }
  }
}
assert(/const justTune = \(n, ok\) => ok\.has/.test(SRC), 'audio.js no longer realigns the bass');
console.log('OK  radio   tuning checked (themes, basses, chords) · ' + MAPS.map(M => M.radio.map(s => s.genre.toLowerCase()).join(' / ')).join(' · '));

// rival level: a level 0.95 loses at least 2.5% per lap on each map, even where the car hits the rev limiter (Paris, the arena: without a top-speed cap, 1.5%)
{ const losses = [];
  for (const id of ['paris', 'stade']) { const T = buildTrack(THREE, MAPS.find(M => M.id === id));
    const lapRun = lvl => { const c = newCar(T); let t = 0; while (c.dist < T.n && t < 300) { step(c, autopilot(c, T, lvl), T, H); t += H; } return t; };
    const p = lapRun(0.95) / lapRun(1) - 1; assert(p > 0.025, `${id} : a rival at level 0.95 loses only ${(p * 100).toFixed(1)} % per lap`); losses.push(id + ' ' + (p * 100).toFixed(1) + ' %'); }
  console.log('OK  rival level at 0.95: ' + losses.join(', ')); }
// solid boxes (M.obst, sim.js; those of roomba are the walls and furniture of its rooms, meant to stop a car): a map without them has none; with one set on the autopilot's path of the widest map, the path passes 2 m clear of it, a lap on autopilot never touches it,
// and a car sent straight at it with the wheel centred is stopped by it and never enters it
{ const M0 = MAPS.reduce((a, b) => b.W > a.W && !b.obst && !b.place ? b : a, MAPS.find(M => !M.obst && !M.place)), T0 = buildTrack(THREE, M0), i = 80, s = T0.S[i], bx = s.x - s.tz * s.dl, bz = s.z + s.tx * s.dl;
  assert(T0.obst === null && MAPS.every(M => !M.obst || M.prow || M.id === 'roomba'), 'obst : a map puts solid boxes on its road without M.prow: their ends stop a car dead');
  const T1 = buildTrack(THREE, { ...M0, obst: [[bx / M0.sc, bz / M0.sc, 1, 2, Math.atan2(s.tx, s.tz)]] }), away = Math.abs(T1.S[i].dl - s.dl);
  assert(T1.obst[i].length === 1 && away >= 3, `obst : the autopilot's path passes ${away.toFixed(2)} m from the axis of a box 1 m wide (3 m at least)`);
  let c = newCar(T1), t = 0, hit = 0; while (c.dist < T1.n && t < 400) { step(c, autopilot(c, T1), T1, H); t += H; if (c.rub && (c.idx - i + T1.n) % T1.n < 12) hit++; } assert(c.dist >= T1.n && !hit, 'obst : the autopilot touches the box');
  const a = T1.S[i - 15]; c = newCar(T1); Object.assign(c, { x: a.x - a.tz * s.dl, z: a.z + a.tx * s.dl, th: Math.atan2(s.tz, s.tx), vx: s.tx * 20, vz: s.tz * 20, idx: i - 15, dist: i - 15 }); let inside = 0, stopped = 0;
  for (let k = 0; k < 3 / H; k++) { step(c, { steer: 0, gas: 1, brake: 0, hand: false }, T1, H); const o = T1.obst[i][0], qx = c.x - o.x, qz = c.z - o.z; if (Math.abs(qx * o.c - qz * o.s) < o.hx && Math.abs(qx * o.s + qz * o.c) < o.hz) inside++; if (c.hit > 3) stopped++; }
  assert(stopped && !inside, `obst : a car sent at the box enters it (${inside} steps) or does not feel it (${stopped} impacts)`);
  console.log(`OK  solid boxes (${M0.id} + one box on the path): path ${away.toFixed(1)} m aside, lap without contact, head-on impact stops the car`); }
// autoroute: a car touches the road's own walls (the scenery draws them, edge() in scenery-autoroute.js) and the slanted boxes of `obst`, 25 degrees off the road at most, and nothing of the map's `decor` reaches into the lane: neither a wreck, nor the end of a barrier
// (a block's corner may stand in the thickness of the barrier, 0.5 m, never inside it). The walls have no step: no more than 20 cm of width per metre of road
{ const M = MAPS.find(M => M.id === 'autoroute'), T = buildTrack(THREE, M), { S, n } = T; let step1 = 0;
  assert(M.decor.length > 100, 'autoroute: the decor is gone');
  for (const [x, z, hx, hz, ry, y, label] of M.obst) { let b = null, bd = 1e9; for (const s of S) { const d = Math.hypot(s.x - x, s.z - z); if (Math.abs(s.y - y) < 4 && d < bd) { bd = d; b = s; } } assert(b && hz > hx && Math.abs(Math.sin(ry) * b.tz - Math.cos(ry) * b.tx) < Math.sin(25 * Math.PI / 180), `autoroute: ${label} at ${x}, ${z} stands across the lane`); }
  S.forEach((s, i) => { step1 = Math.max(step1, Math.abs(s.w - S[(i + 1) % n].w) / 2);
    for (const [x, z, hx, hz, ry, y, label] of M.decor) { if (Math.abs(y - s.y) >= 4 || Math.hypot(x - s.x, z - s.z) > Math.hypot(hx, hz) + s.w + 1) continue; const c = Math.cos(ry), q = Math.sin(ry), W = s.w + (label === 'ILOT' ? 0 : 0.5);
      for (let k = -40; k <= 40; k++) { const d = W * k / 40, px = s.x - s.tz * d - x, pz = s.z + s.tx * d - z; assert(Math.abs(px * c - pz * q) >= hx || Math.abs(px * q + pz * c) >= hz, `autoroute: ${label} at ${x}, ${z} stands in the lane (sample ${i})`); } } });
  assert(step1 < 0.2, `autoroute: the edge of the road has a step (${step1.toFixed(2)} m per metre)`);
  console.log(`OK  autoroute: ${M.obst.length} solid boxes, all along the road, ${M.decor.length} things of the decor all behind the edge of the lane, which widens by ${(step1 * 100).toFixed(0)} cm per metre at most`); }
// autoroute: a car is never stopped nor trapped. From every 20 m of the lap, at seven places across the lane, up to 60 degrees off its direction, at 5 and 30 m/s, throttle held and plain steering back to the axis:
// it is never under 2 m/s for more than 1 s, and it has always moved on by 60 m after 10 s
{ const T = buildTrack(THREE, MAPS.find(M => M.id === 'autoroute')), { S, n } = T; let runs = 0, slowest = 0, least = 1e9;
  for (let i0 = 0; i0 < n; i0 += 10) for (const e of [-1, -0.7, -0.35, 0, 0.35, 0.7, 1]) for (const a of [-60, -30, 0, 30, 60]) for (const v of [5, 30]) {
    const c = newCar(T), s = S[i0], d = e * (s.w - 1.1), th = Math.atan2(s.tz, s.tx) + a * Math.PI / 180; Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, d, th, idx: i0, dist: i0, vx: Math.cos(th) * v, vz: Math.sin(th) * v }); let still = 0; if (T.obst[i0].some(o => { const x = c.x - o.x, z = c.z - o.z; return Math.abs(x * o.c - z * o.s) < o.hx + 1.5 && Math.abs(x * o.s + z * o.c) < o.hz + 2.7; })) continue; runs++; // (not from inside a wreck)
    for (let t = 0; t < 10; t += H) { const q = S[(c.idx + 6) % n], h = Math.atan2(q.z - c.z, q.x - c.x) - c.th; step(c, { steer: Math.max(-1, Math.min(1, 2 * Math.atan2(Math.sin(h), Math.cos(h)))), gas: 1, brake: 0, hand: false }, T, H);
      still = Math.hypot(c.vx, c.vz) < 2 ? still + H : 0; slowest = Math.max(slowest, still); assert(still < 1, `autoroute: a car is stopped at sample ${c.idx}, ${c.d.toFixed(1)} m off the axis (from ${i0}, ${d.toFixed(1)} m, ${a} degrees, ${v} m/s)`); }
    least = Math.min(least, c.dist - i0); assert(c.dist - i0 > 30, `autoroute: a car is trapped at sample ${c.idx} (from ${i0}, ${d.toFixed(1)} m, ${a} degrees, ${v} m/s)`); }
  console.log(`OK  autoroute: ${runs} cars thrown at the edges, none stopped (${slowest.toFixed(2)} s under 2 m/s at most) nor trapped (${least * 2} m in 10 s at least)`); }
// autoroute: the leap into the metro comes down in the open hole at every speed, well before the slabs of the street that hang over its far end (x = 78 in scenery-autoroute-trou.js)
{ const T = buildTrack(THREE, MAPS.find(M => M.id === 'autoroute')), { S, n } = T, i0 = S.findIndex(s => s.tx < -0.9 && Math.abs(s.z - 220) < 3 && s.x < 176 && s.x > 170); let last = 1e9; assert(i0 > 0, 'autoroute: the street of the leap is gone');
  for (let v = 15; v <= 60; v += 5) { const c = newCar(T), s = S[i0]; Object.assign(c, { x: s.x, z: s.z, y: s.y, d: 0, idx: i0, dist: i0, th: Math.atan2(s.tz, s.tx), vx: s.tx * v, vz: s.tz * v }); let down = null;
    for (let t = 0; t < 6 && c.x > 78; t += 1 / 120) { const q = S[(c.idx + 8) % n], h = Math.atan2(q.z - c.z, q.x - c.x) - c.th; step(c, { steer: Math.max(-1, Math.min(1, 2 * Math.atan2(Math.sin(h), Math.cos(h)))), gas: 1, brake: 0, hand: false }, T, 1 / 120); if (c.land && c.x < 150) down = c.x; }
    assert(c.x <= 78 && down > 100, `autoroute: the leap at ${v} m/s comes down at x = ${down}`); last = Math.min(last, down); }
  console.log(`OK  autoroute: the leap into the metro comes down ${(last - 78).toFixed(0)} m before the far slabs at least, from 15 to 60 m/s`); }
// lune: from the floor of the crater, whatever the heading, nobody is thrown out of sight: the edge of the rim is a step, not a springboard
{ const M = MAPS.find(M => M.id === 'lune'), T = buildTrack(THREE, M), { S } = T; let top = 0;
  for (let i0 = 1536; i0 < 1660; i0 += 12) for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) { const s = S[i0], c = newCar(T), th = Math.atan2(s.tz, s.tx) + a; Object.assign(c, { x: s.x, z: s.z, y: s.y, idx: i0, dist: i0, th, vx: Math.cos(th) * 40, vz: Math.sin(th) * 40 });
    for (let k = 0; k < 15 / H; k++) { step(c, { steer: 0, gas: 1, brake: 0, hand: false }, T, H); top = Math.max(top, c.y); } }
  assert(top < 120, `lune: a car leaving the crater floor is thrown ${top.toFixed(0)} m up`); console.log(`OK  lune: from the crater floor, ${top.toFixed(0)} m up at most`); }
// stade: the car climbs a rollable wall to its very edge and leans there: its centre stops 1.1 m of slope from the top, not 1.1 m of width, which left the last third of the height out of reach
{ const T = buildTrack(THREE, MAPS.find(M => M.id === 'stade')), { S } = T, out = [];
  for (const R of [8, 12]) { const i = S.findIndex((s, k) => s.rc === R && S[k + 20].rc === R && s.w - s.pl > 0.95 * R), s = S[i], c = newCar(T), d = s.w - 1.5, a = 0.35, th = Math.atan2(s.tz, s.tx) + a;
    Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y + wallFace(s, d), d, th, idx: i, dist: i, hp: wallFace(s, d), vx: Math.cos(th) * 45, vz: Math.sin(th) * 45 }); let top = 0, lean = 0;
    for (let k = 0; k < 0.2 / H; k++) { step(c, { steer: 0, gas: 1, brake: 0, hand: false }, T, H); const h = wallFace(S[c.idx], c.d); if (h > top) { top = h; lean = Math.atan(Math.abs(slope(S[c.idx], c.d))) * 180 / Math.PI; } }
    assert(top > 0.8 * wallFace(s, s.w) && lean > 60, `stade: on the wall of radius ${R} the car stops at ${top.toFixed(1)} m of ${wallFace(s, s.w).toFixed(1)}, leaning ${lean.toFixed(0)} degrees`); out.push(`${top.toFixed(1)} / ${wallFace(s, s.w).toFixed(1)} m at ${lean.toFixed(0)} degrees`); }
  console.log('OK  stade: top of the rollable walls reached, ' + out.join(', ')); }
// the speed effect: no step when the speed changes a little, faint at the peak of a slow map, plain above 100 on the dial, all of it at the peak of the fastest
{ const at = (id, k = 1) => { const M = MAPS.find(m => m.id === id); return rush(M, M.dial[1] / 3.6 * k); };
  for (const M of MAPS) for (let v = 0, was = 0; v < 110; v += 1 / 3.6) { const r = rush(M, v); assert(r >= was && r - was < 0.03, `${M.id}: the speed effect jumps from ${was} to ${r} at ${v} m/s`); was = r; }
  assert(at('egee') < 0.15 && at('egee', 120 / 95) > 0.5 && at('wangan') === 1);
  console.log('OK  speed effect at the peak: ' + MAPS.map(M => `${M.id} ${at(M.id).toFixed(2)}`).join(', ')); }
// the ramp trucks: wherever the flap is down, a car that drives up it jumps, lands on the road at the speed it had and touches nothing; where the road turns the flap is up, and the back of the truck stops the car as any other
for (const M of MAPS.filter(M => M.truck && M.truck.ramp)) { const T = buildTrack(THREE, M), n = T.n, S = T.S; let jumps = 0, blows = 0, longest = 0;
  for (const v of [60, T.car.vmax || 88]) for (let t0 = 0; t0 < 260; t0 += 3.1) traffic(T, t0).map((k, j) => [j, k.carrier, k.ramp, k.idx]).filter(k => k[1]).forEach(([j, , open, idx]) => {
    if (open > 0 && open < 1 || T.ramps[(idx + (open ? 8 : 55)) % n] > 0.5 !== open > 0) return; // moving, up by the time the car gets there, or down before the end
    const i = (idx - 14 + n) % n, s = S[i], c = Object.assign(newCar(T), { x: s.x, y: s.y, z: s.z, idx: i, dist: i, d: 0, th: Math.atan2(s.tz, s.tx), vx: s.tx * v, vz: s.tz * v, vf: v }); let hit = 0, high = 0, off = 0, x0 = 0;
    for (let q = 0; q < 3.5 / H; q++) { const la = S[(c.idx + 12) % n], a = Math.atan2(la.z - c.z, la.x - c.x) - c.th; step(c, { steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 4)), gas: Math.hypot(c.vx, c.vz) < v ? 1 : 0, brake: 0, hand: false }, T, H); hitTraffic(c, T, t0 + q * H, H);
      if (open || c.truckT > 0) hit = Math.max(hit, c.hit); high = Math.max(high, c.y - S[c.idx].y); if (c.air && c.airT > 0.1) x0 = x0 || c.dist; else if (x0 && !off) off = c.dist - x0; }
    if (open) { jumps++; longest = Math.max(longest, off * 2); assert(high > 3.5 && !c.hop && hit < 1 && Math.hypot(c.vx, c.vz) > v * 0.9, `${M.id}: ramp at ${idx}, ${v} m/s: ${high.toFixed(1)} m high, hit ${hit.toFixed(1)}, ${Math.hypot(c.vx, c.vz).toFixed(0)} m/s after`); }
    else if (hit > 3) { blows++; assert(high < 0.5, `${M.id}: a folded ramp at ${idx} threw the car ${high} m up`); } });
  assert(jumps > 20 && blows > 20, `${M.id}: ${jumps} jumps, ${blows} blows`);
  { const c = newCar(T); let same = 0; for (let q = 0; q < 200 / H; q++) { step(c, autopilot(c, T), T, H); same += c.hop || c.air ? 1 : 0; } assert.strictEqual(same, 0, `${M.id}: without a truck the car never leaves the road`); }
  console.log(`OK  ${M.id}: ${jumps} jumps off a ramp truck, ${longest} m at most, ${blows} folded ramps`); }

// traffic in a race: a lane is always open, the start is clear, everybody meets the same trucks, and the rivals pass them without piling up
for (const id of ['wangan', 'paris']) { const M = MAPS.find(M => M.id === id), T = buildTrack(THREE, M), n = T.n, apart = (a, b) => Math.abs((a - b + 1.5 * n) % n - n / 2) * T.len / n;
  for (let t = 0; t < 600; t += 0.5) { const q = traffic(T, t); for (const a of q) for (const b of q) assert(a === b || apart(a.idx, b.idx) > 60, `${id}: two trucks side by side at ${t} s`); }
  for (const k of T.trucks) assert(2 * T.W - 2.5 - Math.min(T.W + k.lane, T.W - k.lane) > 4, `${id}: no room beside a truck in lane ${k.lane}`);
  { const g = newRace(T).cars; for (const k of traffic(T, 0)) for (const c of g) assert(apart(k.idx, c.idx) > 150, `${id}: a truck on the grid`); }
  // two races stepped in turn, at different times, share the trucks of the track: the same race each time (an online guest replays the past all the time)
  const run = (R, s, seen) => { while (!R.done && R.t < s) { stepRace(R, null, H); if (seen) seen(R); } return R; }, sum = R => JSON.stringify(R.cars.map(c => [c.x, c.z, c.th, c.ending]));
  { const a = newRace(T, 1), b = newRace(T, 1); run(b, 7); while (a.t < 80) { stepRace(a, null, H); if (b.t < 80) stepRace(b, null, H); } assert(sum(a) === sum(b), `${id}: the race is not the same twice`); }
  for (const D of DIFF) { const race = () => newRace(T, 3, AI_LVL.map(l => l * D.k), D.el, { diff: D, light: true, launch: true }), hits = [0, 0, 0, 0], was = [0, 0, 0, 0], met = new Set();
    const R = run(race(), 600, R => R.cars.forEach((c, i) => { if (c.truckT > 0.399 && !was[i]) hits[i]++; was[i] = c.truckT > 0; if (!i) T.trucks.forEach((k, j) => { if (apart(k.idx, c.idx) < 5) met.add(j + ':' + c.lap); }); }));
    const kept = T.trucks; T.trucks = []; const free = run(race(), 600); T.trucks = kept; const worst = R => Math.max(...R.cars.map(c => c.ending));
    assert(R.done && worst(R) < 1.08 * worst(free), `${id}, ${D.label}: the trucks hold the race up (${worst(R)} s, ${worst(free)} s without them)`); assert(Math.max(...hits.slice(1)) < 5, `${id}, ${D.label}: rivals against trucks ${hits}`); assert(met.size, `${id}: no truck met`);
    console.log(`OK  ${id}, ${D.label}: last car ${worst(R).toFixed(0)} s (${worst(free).toFixed(0)} s without trucks), contacts with a truck ${hits.join('/')}, ${met.size} trucks passed`); }
  // CASSE: the rivals must not pin each other against a truck and follow it (they did, for a lap, 749 s for the last car)
  if (id === 'wangan') { const R = newRace(T, 3, AI_LVL.map(l => l * DIFF[0].k), DIFF[0].el, { diff: DIFF[0], broken: true }); let behind = 0; for (let k = 1; k < 300 * 120; k++) { stepRace(R, autopilot(R.cars[0], T, 1, traffic(T, R.t)), H); if (k % 120 === 0 && R.t > 10 && R.cars.slice(1).some(c => !c.out && c.vf < 36 && T.trucks.some(q => apart(q.idx, c.idx) < 15))) behind++; }
    assert(behind < 40, `${id}, CASSE: rivals held behind a truck for ${behind} s`); }
  { const R = newRace(T), c = R.cars[0], k = traffic(T, H).find(k => !k.carrier), s = T.S[(k.idx - 5 + n) % n]; Object.assign(c, { x: s.x - s.tz * k.lane, z: s.z + s.tx * k.lane, y: s.y, idx: (k.idx - 5 + n) % n, dist: k.idx - 5, d: k.lane, th: Math.atan2(s.tz, s.tx), vx: s.tx * 60, vz: s.tz * 60 }); let hit = 0, src = '';
    for (let i = 0; i < 60; i++) { const v = [c.vx, c.vz]; stepRace(R, { steer: 0, gas: 1, brake: 0, hand: false }, H); for (const m of impacts(c, T, ...v)) if (m.force > hit) { hit = m.force; src = m.source; } } assert(hit > 10 && src === 'obstacle', `${id}: a truck hit in a race (${hit}, ${src})`); }
}
