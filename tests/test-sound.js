// Sound rules that need no ear, on a fake audio context: the station drawn at each start, the limiter of breaking things, the placed sources of a map kept in memory.
const assert = require('assert'); global.window = global; global.addEventListener = () => { }; global.document = { addEventListener() { }, createElement: () => ({}) }; global.location = { search: '' };
require('../src/data/maps.js'); require('../src/engine/destruction.js');
let started = 0, rings = 0; const live = new Set(); // sources started; panners plugged in
const param = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? o[k] : () => { }, set: (o, k, v) => { o[k] = v; return true; } });
const node = kind => new Proxy({ kind }, { get: (o, k) => { if (k in o) return o[k]; if (k === 'connect') return d => { if (kind === 'createStereoPanner') live.add(o); return d; }; if (k === 'disconnect') return () => { live.delete(o); }; if (k === 'start') return () => { started++; };
  if (['stop', 'addEventListener', 'getByteTimeDomainData', 'getByteFrequencyData', 'setPeriodicWave', 'setValueCurveAtTime', 'getFloatTimeDomainData'].includes(k)) return () => { }; return o[k] = param(); }, set: (o, k, v) => { o[k] = v; return true; } });
const AC = new Proxy({ currentTime: 1, sampleRate: 8000, state: 'running', destination: node('out'), createBuffer: (c, n, sr) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { duration: n / sr, length: n, getChannelData: i => d[i], copyToChannel() { } }; }, resume: () => Promise.resolve(), decodeAudioData: () => Promise.resolve() },
  { get: (o, k) => k in o ? o[k] : typeof k === 'string' && k.startsWith('create') ? () => { if (k === 'createOscillator') rings++; return node(k); } : undefined, set: (o, k, v) => { o[k] = v; return true; } });
global.INS = {}; require('../src/audio/audio.js');
const map = id => MAPS.find(m => m.id === id), S = Array.from({ length: 100 }, (_, i) => ({ x: i * 4, y: 0, z: 0, k: 0, tx: 1, tz: 0, w: 8 }));
const frame = (x, state = 'race') => { AC.currentTime += 0.05; SOUND.frame(0.05, { state, car: { x, y: 0, z: 0, th: 0, idx: 5, dist: 5, vx: 0, vz: 0, vl: 0 }, T: { n: 100, S, h0: 50, h1: 70 }, hot: 0, tun: 0, amb: 0, r: 0, sp: 0, hit: 0, bump: 0, rpm: 0.3, load: 0, gas: 0, lapRun: 0, lapCount: 3, intoWall: 0, otherCars: [] }); };

// a start never brings back the station just heard, and every station comes up
for (const m of MAPS) { SOUND.mapDef(m); const seen = new Set(); let last = SOUND.station; for (let k = 0; k < 60; k++) { SOUND.drawStation(); assert(m.radio.length < 2 || SOUND.station !== last, m.id + ': the same station twice'); seen.add(last = SOUND.station); } assert.strictEqual(seen.size, m.radio.length, m.id + ': a station never comes up'); }
{ const first = new Set(); for (let k = 0; k < 80; k++) { SOUND.mapDef(map('canal')); first.add(SOUND.station); } assert.strictEqual(first.size, map('canal').radio.length, 'the first station is not drawn at random'); }

SOUND.init(AC);
// breaking things: one source each, eight at once at most, the same material never twice at the same instant, nothing beyond hearing
const M = Object.keys(DESTRUCTION.MATERIALS), breaks = f => { AC.currentTime += 5; started = 0; f(); return started; };
for (const m of M) { assert.strictEqual(breaks(() => SOUND.broken(m, 20)), 1, m + ' makes no sound'); }
assert.strictEqual(breaks(() => { for (let k = 0; k < 40; k++) SOUND.broken('wood', 20); }), 1); assert.strictEqual(breaks(() => { for (let k = 0; k < 40; k++) SOUND.broken(M[k % M.length], 20); }), 8); assert.strictEqual(breaks(() => SOUND.broken('wood', 30, 90)), 0);

// placed sources: plugged in only within range; those of a map come back with it, and a rebuilt map does not double them
const near = { p: { x: 0, y: 0, z: 0 }, sound: 'chopper', r: 100, vol: 1 }, line = { along: [[0, 0, 0], [300, 0, 0]], sound: 'crowd', r: 50, vol: 1 }; SOUND.mapDef(map('canal')); SOUND.spots('canal'); SOUND.spots('canal', [near, line]);
const run = (x, s) => { for (let k = 0; k < 30; k++) frame(x, s); return live.size - rest; }; let rest = 0; rest = run(150); // the panners of the engines and of the music stay plugged in
assert.strictEqual(run(0), 2); assert.strictEqual(run(150), 0); assert.strictEqual(run(300), 1); assert.strictEqual(line.p.x, 300);
SOUND.mapDef(map('touge')); assert.strictEqual(run(0), 0); SOUND.mapDef(map('canal')); assert.strictEqual(run(0), 2, 'the sources are lost on coming back to the map'); SOUND.spots('canal'); SOUND.spots('canal', [near]); assert.strictEqual(run(0), 1);
// a drift of snow (givre) takes the car with a thump: one low tone, none of the ringing metal of a wall
const wall = id => { SOUND.mapDef(map(id)); frame(0); AC.currentTime += 5; const e = { state: 'race', car: { x: 0, y: 0, z: 0, th: 0, idx: 5, dist: 5, vl: 0 }, T: { n: 100, S, h0: 50, h1: 70 }, r: 0, sp: 0, hit: 10, bump: 0, rpm: 0.3, load: 0, gas: 0, lapRun: 0, lapCount: 3 }; rings = 0; SOUND.frame(0.05, e); return rings; };
{ const hard = wall('canal'), snow = wall('givre'); assert(snow > 0 && snow < hard, 'hitting the snow rings like a wall: ' + snow + ' tones against ' + hard); }
console.log('OK  sound: stations drawn, breaks limited, placed sources'); process.exit(0);
