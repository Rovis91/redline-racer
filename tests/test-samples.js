// The recorded effects: each file is credited, the scripts the game loads are built from those files, every name the code asks for exists, and the whole stays light.
const assert = require('assert'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
global.window = global; require('../src/data/maps.js'); require('../src/engine/destruction.js'); const credits = read('assets/samples/CREDITS.md'), names = new Set(); let weight = 0;
for (const pack of ['effects', 'crowd']) { require('../src/audio/' + pack + '-samples.js'); const dir = path.join(ROOT, 'assets/samples', pack), files = fs.readdirSync(dir);
  assert.deepStrictEqual(Object.keys(EFFECTS[pack]).sort(), files.map(f => f.replace(/\.ogg$/, '')).sort(), pack + ': run tools/effects.py');
  for (const f of files) { const b = fs.readFileSync(path.join(dir, f)); weight += b.length; names.add(f.replace(/\d*\.ogg$/, '')); assert(credits.includes('`' + pack + '/' + f + '`'), f + ' has no credit'); assert(b.equals(Buffer.from(EFFECTS[pack][f.slice(0, -4)], 'base64')), f + ': run tools/effects.py'); } }
for (const [, f] of credits.matchAll(/`((?:effects|crowd)\/\w+\.ogg)`/g)) assert(fs.existsSync(path.join(ROOT, 'assets/samples', f)), f + ' is credited but gone');
const asked = [...read('src/audio/audio.js').matchAll(/\b(?:take\(|takeLoop\('effects', |people\()([^,]*'\w+'[^,]*),/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(n => n[1])).concat(Object.values(DESTRUCTION.MATERIALS).map(m => m.sound.take).filter(Boolean)); assert(asked.length > 12);
for (const n of asked) assert(names.has(n), 'no recording is called ' + n);
assert(weight < 1e6, 'the recordings weigh ' + weight); console.log('OK  recorded effects: credited, packed, ' + Math.round(weight / 1000) + ' KB');
