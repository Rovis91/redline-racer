// node test-session.js — the course of a game (session.js) without a browser: completed lap and record, Glisse, two humans at the finish, the rounds of a cup, alone and in split screen.
// Records and preferences go through plain objects in place of localStorage.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/engine/sim.js'); require('../src/engine/session.js');
const M = MAP_DEF, T = buildTrack(THREE, M), N = T.n, H = 1 / 120, REFT = lapRef(T, H), MED = M.med || [1.1, 1.03, 0.97];
const memStore = () => { const o = {}; return { o, get: k => k in o ? JSON.parse(o[k]) : null, set: (k, v) => { o[k] = JSON.stringify(v); } }; };
const settings = () => { const o = {}; return { o, get: (k, d) => k in o ? o[k] : d, set: (k, v) => { o[k] = String(v); } }; };
const session = (store = memStore(), prefs = settings(), auto = false, temp = {}) => freshSession({ T, mapDef: M, temp, store, prefs, auto, challenge: null, ref: REFT, med: MED });

// ---------- time trial: completed lap, record, sectors, medal ghost ----------
{
  const store = memStore(), S = session(store);
  assert(S.start({ mode: 'solo', diff: 1 }) === null && S.best === 0 && S.ghostIdx === 2, 'time trial: no race, no record, bronze ghost at the start');
  const car = newCar(T);
  let ev = S.stepSec(car, H); assert(!ev.lapRun && !S.raceEnd && S.tRace === H);
  car.dist = T.sp[0]; let sp = S.saves(car, 0); assert(sp && sp.i === 0 && sp.d === null, 'first sector, with no record to compare');
  assert(S.saves(car, 0) === null, 'a sector is only crossed once');
  car.dist = N; ev = S.stepSec(car, REFT.t * 1.05 - H); // lap at 105% of the reference: bronze, not silver
  assert(ev.lapRun && ev.lapRun.rec && ev.lapRun.first && ev.lapRun.n === 1 && Math.abs(ev.lapRun.t - REFT.t * 1.05) < 1e-9, 'first lap: record');
  assert(ev.ghostRun && S.ghostIdx === 3 , 'bronze beaten: the ghost moves up to silver');
  assert(store.get('best') === S.best && store.get('splits')[0] === H && store.get('ghost').length > 0, 'record, sectors and ghost saved');
  assert(S.lapN === 2 && S.tRace === 0 && car.dist === 0 && S.lastIdx.t === S.best, 'the timer restarts for a lap started');
  car.dist = T.sp[0]; sp = S.saves(car, 0); assert(Math.abs(sp.d + H) < 1e-9, 'sector compared to the record'); // here at time 0, the record was at H
  car.dist = N; ev = S.stepSec(car, REFT.t * 1.2);
  assert(!ev.lapRun.rec && Math.abs(ev.lapRun.diff - REFT.t * 0.15) < 1e-9 && !ev.ghostRun && S.ghostIdx === 3 && S.lapN === 3, 'slower lap: no record and no ghost change');
  const R = session(store); assert(R.best === S.best && R.ghostIdx === 3 && R.traceF().length > 0, 'the next map reloads record and ghost');
  R.chooseF(1); assert.deepStrictEqual(R.traceF(), store.get('ghost'), 'record ghost');
  const A = session(memStore(), settings(), true); A.start({ mode: 'solo', diff: 1 }); const ca = newCar(T); ca.dist = N; A.stepSec(ca, 40);
  assert(A.best === 40 && A.ghostIdx === 2, 'autopilot: record in memory, nothing saved and no ghost changed');
}

// ---------- Skid solo: two laps, score counted within the time limit ----------
{
  const store = memStore(), S = session(store), car = newCar(T);
  S.start({ mode: 'glisse', diff: 1 }); car.score = 1234.4; car.manual = true; car.dist = 2 * N;
  let ev = S.stepSec(car, S.GLT - 1); assert(ev.glisse && ev.ending && S.raceEnd && S.glEnd.valid && S.glEnd.rec && S.glEnd.score === 1234 && store.get('glisse') === 1234 && !car.manual, 'Skid: record within the time limit');
  S.start({ mode: 'glisse', diff: 1 }); car.score = 5000; ev = S.stepSec(car, S.GLT + 1);
  assert(ev.glisse && !S.glEnd.valid && !S.glEnd.rec && S.bestG === 1234, 'Skid: over the time limit, the score does not count');
}

// ---------- put back on the track (sim.js, c.helped): the lap in progress counts for nothing, the next one does ----------
{
  const st = memStore(), S = session(st), c = newCar(T), lap = t => { S.tRace = t; c.dist = N; return S.stepSec(c, 0); };
  S.start({ mode: 'solo', diff: 1 }); lap(50); const kept = JSON.stringify(st.o), f = S.ghostIdx, last = S.lastIdx;
  c.helped = true; const ev = lap(1); assert(ev.lapRun.void && !ev.lapRun.rec && !ev.ghostRun, 'a lap with a return is not a record');
  assert(S.best === 50 && JSON.stringify(st.o) === kept && S.ghostIdx === f && S.lastIdx === last, 'nothing saved: no time, medal ghost or challenge link');
  assert(lap(49).lapRun.rec && S.best === 49, 'the next lap counts again');
  S.start({ mode: 'glisse', diff: 1 }); Object.assign(c, { dist: 2 * N, score: 1e6, helped: true }); S.stepSec(c, H); assert(S.glEnd && !S.glEnd.valid && S.bestG === 0, 'Drift: score not counted');
}

// ---------- two humans: each has their own end, the race ends when both have finished ----------
{
  const S = session(), R = S.start({ mode: 'raceCase', diff: 1, nj: 2, ia: true });
  assert(R.diff === DIFF[1], 'the race must know the difficulty played: the rivals\' aggression follows it');
  assert(R && R.h === 2 && R.cars.length === 4, 'two players: two humans and two rivals');
  assert.deepStrictEqual([2, 3].map(nj => session().start({ mode: 'elim', diff: 1, nj, ia: true, alone: true })).map(Q => [Q.cars.length, Q.h, Q.laps]), [[2, 2, 2], [3, 3, 3]], 'without rivals: the humans only');
  assert.deepStrictEqual([['raceCase'], ['elim'], ['tourAll'], ['broken']].map(([mode]) => { const Q = session().start({ mode, diff: 1, ia: true }); return Q.light && Q.cars.every(c => c.limp === 0); }), [true, true, true, false], 'light damage: race, elimination and cup; not CASSE');
  for (const c of R.cars) c.manual = true;
  R.cars[1].ending = 50; R.cars[1].pos = 1; let ev = S.stepSec(R.cars[0], H);
  assert.deepStrictEqual(ev.arrived, [1]); assert(!ev.ending && !S.raceEnd && !R.cars[1].manual && R.cars[0].manual, 'player 2 arrives, player 1 is still driving');
  ev = S.stepSec(R.cars[0], H); assert(!ev.arrived.length, 'a finish only counts once');
  R.cars[0].ending = 61; ev = S.stepSec(R.cars[0], H);
  assert(ev.arrived[0] === 0 && ev.ending && S.raceEnd && S.tRace === 61, 'both finished: race over, at the time of player 1');
  // Skid duel: time limit passed, a player still on track has finished, score zero
  const D = S.start({ mode: 'glisse', diff: 1, nj: 2, duel: true }); assert(D.timedOut === S.GLT && D.cars.length === 2 && !S.raceEnd, 'duel: solo time limit, new race');
  D.cars[0].ending = 30; D.cars[0].pts = 900; D.cars[1].pts = 700; D.cars[1].score = 700; D.t = S.GLT + 1; ev = S.stepSec(D.cars[0], H);
  assert(ev.ending && D.cars[0].pts === 900 && D.cars[1].pts === 0, 'duel: over the time limit, score zero');
}

// ---------- a cup: a round closed, the next one on the points grid, the trophy at the last one ----------
const CUP = { key: 'neon.1', n: 5, saved: true }, finishes = (S, i = 0) => { S.race.cars[i].ending = 1; for (let j = 0; j < S.race.h; j++) if (j !== i) S.race.cars[j].ending = 2 + j; S.stepSec(S.race.cars[0], H); };
{
  const prefs = settings(), S = session(memStore(), prefs), advance = session(memStore(), prefs), round = { mode: 'tourAll', diff: 1, ia: true, tour: CUP }; // advance: a map built in the background before the race
  assert(S.tn(CUP) === null && S.tnOu(CUP).handle === 0 && S.trophy(CUP.key) === 0, 'no cup in progress');
  const R = S.start(round); assert(R.cars.length === 4 && R.cars[0].pos === 4, 'first round: the player at the back of the grid');
  finishes(S); assert(S.raceEnd && !S.tnEnd); S.enclosed(); const f = S.tnEnd;
  assert(R.done && f && f.handle === 0 && f.n === 5 && f.tier === 1 && f.pts[0] === 10 && !f.finished, 'round closed: the others finish, the leading player scores 10');
  assert.deepStrictEqual(JSON.parse(prefs.o['vpr10.coupes']), { 'neon.1': { handle: 1, pts: f.pts } }, 'progress saved per cup and difficulty');
  S.enclosed(); assert(S.tnEnd === f, 'a round only counts once');
  const S2 = session(memStore(), prefs); assert(S2.tn(CUP).handle === 1 && S2.tn({ ...CUP, key: 'neon.0' }) === null && S2.tn({ ...CUP, key: 'soleil.1' }) === null, 'the next map reloads the cup; the other cups and difficulties are apart');
  assert(advance.tn(CUP).handle === 1, 'a map built before the race also re-reads the cup (otherwise it points to the previous map, which points back to it: the page freezes)');
  assert.deepStrictEqual(S2.start(round).cars.map(c => c.pos), tourAll(f.pts).grid.map(k => k + 1), 'next round: points grid reversed (the leader last)');
  prefs.o['vpr10.coupes'] = JSON.stringify({ 'neon.1': { handle: 4, pts: [20, 0, 0, 0] }, 'soleil.1': { handle: 2, pts: [1, 2, 3, 4] } });
  const S3 = session(memStore(), prefs); S3.start(round); finishes(S3); S3.toMenu();
  assert(S3.tnEnd === null && S3.race === null && !S3.raceEnd, 'back to menu: round closed, then everything reset to zero');
  assert(S3.trophy('neon.1') === 1 && S3.trophy('soleil.1') === 0 && S3.tn(CUP) === null && S3.tn({ ...CUP, key: 'soleil.1' }).handle === 2, 'last round: gold trophy, this cup is over, the other one goes on');
  for (const bad of ['{"neon.1":{"handle":9,"pts":[0,0,0,0]}}', '{"neon.1":{"handle":1,"pts":[1]}}', 'x', 'null']) { prefs.o['vpr10.coupes'] = bad; assert(session(memStore(), prefs).tn(CUP) === null, 'damaged save ignored: ' + bad); }
  assert(S3.start({ ...round, tour: null, mode: 'raceCase', lapCount: 5 }).laps === 5 && S3.start(round).laps === (M.laps || 3), 'laps: those of the rules, otherwise those of the map');
  const old = settings(); old.o['vpr8.tournee'] = '[null,{"handle":3,"pts":[1,2,3,4]}]'; old.o['vpr7.trophee'] = '[1,1,1]'; assert(session(memStore(), old).tn(CUP) === null && !session(memStore(), old).trophy(CUP.key), 'the old Tour of every map gives nothing to a cup');
  const SA = session(memStore(), settings(), true); SA.start({ ...round, tour: { ...CUP, n: 1 } }); finishes(SA); SA.enclosed();
  assert(SA.tnEnd.finished && SA.trophy(CUP.key) === 0, 'autopilot: no trophy');
}
// ---------- a cup in split screen: kept in temp only, the best human counts ----------
{
  const prefs = settings(), temp = {}, tour = { key: 'neon.1.2', n: 2, saved: false }, go = { mode: 'tourAll', diff: 1, nj: 2, ia: true, tour }, S = session(memStore(), prefs, false, temp);
  assert.deepStrictEqual(S.start(go).cars.map(c => c.pos), session().start({ ...go, tour: null }).cars.map(c => c.pos), 'first round: the grid of an ordinary race, the humans at the back');
  finishes(S, 1); S.enclosed(); assert(S.tnEnd.tier === 1 && S.tnEnd.pts[1] === 10 && !S.tnEnd.finished && temp['neon.1.2'].handle === 1, 'player 2 wins: first place for the humans');
  const S2 = session(memStore(), prefs, false, temp); S2.start(go); finishes(S2, 1); S2.enclosed(); // the second round, on another map
  assert(S2.tnEnd.finished && S2.tnEnd.pts[1] === 20 && !temp['neon.1.2'] && !Object.keys(prefs.o).length, 'cup over: nothing left, nothing saved');
}
console.log('OK  session: time trial (record, sectors, medal ghost), Skid, two humans, cup alone and in split screen');
