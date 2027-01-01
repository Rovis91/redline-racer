// Sound rules that need no ear, on a fake audio context: the station drawn at each start, the limiter of breaking things, the placed sources of a map kept in memory, the recordings (one that never comes leaves a silence, not an error).
const assert = require('assert'); global.window = global; global.addEventListener = () => { }; global.document = { addEventListener() { }, createElement: () => ({ remove() { } }), head: { appendChild(s) { asked.push(s.src); setImmediate(() => { if (!arrives) return s.onerror(); if (/(effects|crowd)-samples/.test(s.src)) { const pack = RegExp.$1, P = (window.EFFECTS = window.EFFECTS || {})[pack] = {}; for (const f of require('fs').readdirSync(__dirname + '/../assets/samples/' + pack)) P[f.slice(0, -4)] = btoa(f.replace(/\d*\.ogg/, '')); } s.onload(); }); } } }; const asked = []; let arrives = false; global.location = { search: '' };
require('../src/data/maps.js'); require('../src/engine/destruction.js');
let started = 0, came = []; const live = new Set(); // sources started; panners plugged in
const param = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? o[k] : () => { }, set: (o, k, v) => { o[k] = v; return true; } });
const node = kind => new Proxy({ kind }, { get: (o, k) => { if (k in o) return o[k]; if (k === 'connect') return d => { if (kind === 'createStereoPanner') live.add(o); return d; }; if (k === 'disconnect') return () => { live.delete(o); }; if (k === 'start') return () => { started++; if (o.buffer && o.buffer.is) came.push(o.buffer.is); };
  if (['stop', 'addEventListener', 'getByteTimeDomainData', 'getByteFrequencyData', 'setPeriodicWave', 'setValueCurveAtTime', 'getFloatTimeDomainData'].includes(k)) return () => { }; return o[k] = param(); }, set: (o, k, v) => { o[k] = v; return true; } });
const AC = new Proxy({ currentTime: 1, sampleRate: 8000, state: 'running', destination: node('out'), createBuffer: (c, n, sr) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { duration: n / sr, length: n, getChannelData: i => d[i], copyToChannel() { } }; }, resume: () => Promise.resolve(), decodeAudioData: b => Promise.resolve({ duration: 1, is: Buffer.from(b).toString() }) },
  { get: (o, k) => k in o ? o[k] : typeof k === 'string' && k.startsWith('create') ? () => node(k) : undefined, set: (o, k, v) => { o[k] = v; return true; } });
global.INS = {}; require('../src/audio/audio.js');
const map = id => [...MAPS, ...DRAFTS].find(m => m.id === id), S = Array.from({ length: 100 }, (_, i) => ({ x: i * 4, y: 0, z: 0, k: 0, tx: 1, tz: 0, w: 8 }));
const frame = (x, state = 'race') => { AC.currentTime += 0.05; SOUND.frame(0.05, { state, car: { x, y: 0, z: 0, th: 0, idx: 5, dist: 5, vx: 0, vz: 0, vl: 0 }, T: { n: 100, S, h0: 50, h1: 70 }, hot: 0, tun: 0, amb: 0, r: 0, sp: 0, hit: 0, bump: 0, rpm: 0.3, load: 0, gas: 0, lapRun: 0, lapCount: 3, intoWall: 0, otherCars: [] }); };

// a start never brings back the station just heard, and every station comes up
for (const m of MAPS) { SOUND.mapDef(m); const seen = new Set(); let last = SOUND.station; for (let k = 0; k < 60; k++) { SOUND.drawStation(); assert(m.radio.length < 2 || SOUND.station !== last, m.id + ': the same station twice'); seen.add(last = SOUND.station); } assert.strictEqual(seen.size, m.radio.length, m.id + ': a station never comes up'); }
{ const first = new Set(); for (let k = 0; k < 80; k++) { SOUND.mapDef(map('canal')); first.add(SOUND.station); } assert.strictEqual(first.size, map('canal').radio.length, 'the first station is not drawn at random'); }

// all the music comes from files: every station and menu tune has its MP3, and no file is left without a player
assert.deepStrictEqual(require('fs').readdirSync(__dirname + '/../src/audio/tracks').map(f => f.slice(0, -3)).sort(), [...new Set([...[...MAPS, ...DRAFTS].flatMap(m => m.radio), ...Object.values(MUS.RADIO).flat(), ...SOUND.menus].map(s => s.file))].sort()); // a station may play on two maps; the stations of a map may come before the map

(async () => {
SOUND.init(AC); await SOUND.recordings; started = 0; SOUND.impact(12); SOUND.landing(9); SOUND.boost(); frame(0); assert.deepStrictEqual(came, [], 'the scripts of the recordings failed: silence'); assert(asked.some(u => /effects/.test(u)));
arrives = true; SOUND.mapDef(map('stade')); await SOUND.recordings; SOUND.spots('canal', [{ p: { x: 1e6, y: 0, z: 0 }, hit: 'cheer', every: [1, 2], r: 1, vol: 1 }]); await SOUND.recordings; // asked for again, they come
// breaking things: one source each, eight at once at most, the same material never twice at the same instant, nothing beyond hearing
const M = Object.keys(DESTRUCTION.MATERIALS), breaks = f => { AC.currentTime += 5; started = 0; f(); return started; };
for (const m of M) { assert.strictEqual(breaks(() => SOUND.broken(m, 20)), 1, m + ' makes no sound'); }
assert.strictEqual(breaks(() => { for (let k = 0; k < 40; k++) SOUND.broken('wood', 20); }), 1); assert.strictEqual(breaks(() => { for (let k = 0; k < 40; k++) SOUND.broken(M[k % M.length], 20); }), 8); assert.strictEqual(breaks(() => SOUND.broken('wood', 30, 90)), 0);

// placed sources: plugged in only within range; those of a map come back with it, and a rebuilt map does not double them
const near = { p: { x: 0, y: 0, z: 0 }, sound: 'chopper', r: 100, vol: 1 }, line = { along: [[0, 0, 0], [300, 0, 0]], sound: 'crowd', r: 50, vol: 1 }; SOUND.mapDef(map('canal')); SOUND.spots('canal'); SOUND.spots('canal', [near, line]);
const run = (x, s) => { for (let k = 0; k < 30; k++) frame(x, s); return live.size - rest; }; let rest = 0; rest = run(150); // the panners of the engines and of the music stay plugged in
assert.strictEqual(run(0), 2); assert.strictEqual(run(150), 0); assert.strictEqual(run(300), 1); assert.strictEqual(line.p.x, 300);
SOUND.mapDef(map('touge')); assert.strictEqual(run(0), 0); SOUND.mapDef(map('canal')); assert.strictEqual(run(0), 2, 'the sources are lost on coming back to the map'); SOUND.spots('canal'); SOUND.spots('canal', [near]); assert.strictEqual(run(0), 1);
// a wall: sheet metal, no glass and nothing written by hand; a drift of snow (givre) takes the car with a thump, without sheet metal; a slide starts nothing; the nitro starts, ends, and booms when it is the mega boost
const plays = f => { AC.currentTime += 5; came = []; f(); return [...new Set(came)].sort().join(); }, E = o => ({ state: 'race', car: { x: 0, y: 0, z: 0, th: 0, idx: 5, dist: 5, vl: 0 }, T: { n: 100, S, h0: 50, h1: 70 }, r: 0, sp: 0, hit: 0, bump: 0, rpm: 0.3, load: 0, gas: 0, lapRun: 0, lapCount: 3, ...o });
const wall = id => { SOUND.mapDef(map(id)); frame(0); return plays(() => SOUND.frame(0.05, E({ hit: 10 }))); }; assert.strictEqual(wall('canal'), 'wallHard,wallSoft'); assert.strictEqual(wall('givre'), 'land,snow'); SOUND.mapDef(map('canal'));
{ const e = E({ sp: 40 }), end = () => { e.car.boost = 0; e.car.vl = 0; e.gas = 0; for (let k = 0; k < 20; k++) { AC.currentTime += 0.05; SOUND.frame(0.05, e); } }; assert.strictEqual(plays(() => { e.car.boost = 1; e.car.vl = 15; e.gas = 1; SOUND.frame(0.05, e); }), 'ignite'); assert.strictEqual(plays(end), 'flameOut'); e.car.air = true; e.car.boost = 1; plays(() => SOUND.frame(0.05, e)); assert.strictEqual(plays(end), '', 'a hop is not the end of the nitro'); e.car.air = false;
  assert.strictEqual(plays(() => { e.car.boost = e.car.punch = 1; SOUND.frame(0.05, e); }), 'sonic'); e.car.punch = 0; plays(end);
  const two = [0, 0].map(() => ({ ...E({ sp: 40 }) })); plays(() => SOUND.frame(0.05, { ...e, cars: two })); assert.strictEqual(plays(() => { two[1].car.boost = 1; SOUND.frame(0.05, { ...e, cars: two }); }), 'ignite', 'split screen: the nitro of the second player is heard'); SOUND.frame(0.05, e);
  e.car.mega = 1; started = 0; SOUND.frame(0.05, e); const ready = started; started = 0; SOUND.frame(0.05, e); assert(ready >= started + 3, 'the mega boost says once that it is charged: ' + [ready, started]); }
// a skier (whiteout) has nothing of a car: snow takes him with a thump, his nitro and the end of it play none of the gas, and he clacks once as he gets on a trunk
{ assert.strictEqual(wall('whiteout'), 'land'); const e = E({ sp: 40, r: 1 }), go = n => { for (let k = 0; k < n; k++) { AC.currentTime += 0.05; SOUND.frame(0.05, e); } }; assert.strictEqual(plays(() => { e.car.boost = 1; e.car.vl = 15; e.gas = 1; go(9); e.car.boost = 0; e.gas = 0; go(9); }), '');
  assert.strictEqual(plays(() => { e.car.on = 1; go(5); }), 'wood'); assert.strictEqual(plays(() => go(5)), ''); e.car.on = 0; go(1); SOUND.mapDef(map('canal')); frame(0); }
// the crowd rises when the followed car overtakes, not when it is overtaken, and only within range
{ SOUND.spots('canal'); SOUND.spots('canal', [{ p: { x: 0, y: 0, z: 0 }, sound: 'crowd', r: 100, vol: 1 }]); const c = { x: 0, y: 0, z: 0, th: 0, idx: 5, dist: 5, vl: 0, pos: 3 }, go = (pos, x = 0, n = 20) => plays(() => { for (let k = 0; k < n; k++) { AC.currentTime += 0.05; c.pos = pos; c.x = x; SOUND.frame(0.05, E({ car: c })); } });
  go(3); go(3); assert.strictEqual(go(4), ''); assert.strictEqual(go(3), 'roar'); assert.strictEqual(go(2, 0, 4), '', 'a place held for a moment is no overtake'); go(3); assert.strictEqual(plays(() => SOUND.arrival(3)), 'roar', 'nobody cheers the finish'); go(3, 500, 60); assert.strictEqual(go(2, 500), ''); }
console.log('OK  sound: stations drawn, breaks limited, placed sources'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
