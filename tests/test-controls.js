// The controls card of the loading screen (src/render/controls.js) tells the truth: each key and button it names, played through devices.js, does its action; and it fits every way of playing.
const assert = require('assert'), Peripherals = require('../src/engine/devices.js'), casement = {}, pad = { index: 0, connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
const cv = () => { const c = { getContext: () => new Proxy({}, { get: () => () => { }, set: () => true }) }; return c; }; globalThis.document = { createElement: cv };
require('../src/render/pixel-font.js'); require('../src/render/controls.js');
const P = Peripherals({ nav: { getGamepads: () => [pad] }, win: { addEventListener: (e, f) => { casement[e] = f; } }, places: ['', ''] }), RACE = { menu: false, two: false };
const drives = [d => d.steer, d => d.gas, d => d.brake, d => d.hand, d => d.nitro, d => d.back], [GEARS, RADIO, HORN, PAUSE] = [6, 7, 8, 9], A = CONTROLS.ACTIONS;
A.forEach((a, n) => {
  if (n < 6) { ['', 'keyboardLeft', 'keyboardRight'].forEach((id, k) => { assert(a[2 + k].length, a[0] + ': no key ' + id); for (const code of a[2 + k]) { P.keyboard({ code }); assert(drives[n](P.entering(id)), a[0] + ': ' + code + ' ' + id); casement.keyup({ code }); assert(!drives[n](P.entering(id))); } }); }
  for (const i of [...a[5], ...a[6]].filter(i => i !== 'stick')) { P.poll(RACE); pad.buttons[i] = { pressed: true, value: 1 }; const c = P.poll(RACE).map(c => c.code || c.key).join();
    if (n < 6) assert(drives[n](P.entering('controller0')), a[0] + ': button ' + i); else if (i !== 11) assert.strictEqual(c, n === GEARS ? ['KeyQ', 'KeyE'][i - 4] : n === RADIO ? 'c' : n === HORN ? 'g' : 'Escape', a[0] + ': button ' + i); // (Home, 11: a short press, see test-devices.js)
    pad.buttons[i] = { pressed: false, value: 0 }; }
});
assert.deepStrictEqual(A[GEARS][2].concat(A[RADIO][2], A[HORN][2], A[PAUSE][2]), ['KeyQ', 'KeyE', 'KeyC', 'KeyG', 'Escape', 'KeyP']);
for (const fr of [true, false]) for (const o of [{ touch: true }, { split: true }, {}]) { const c = cv(); CONTROLS.draw(c, { fr, ...o }); assert(c.width <= 600 && c.height <= 170, 'the card fits a phone held level'); }
// the round button of the Joy-Con drawn in red is the one under the thumb: bits of its report, left, up, down, right for the (R), right and left swapped for the (L)
(async () => { for (const [productId, left, right] of [[0x2007, 1, 8], [0x2006, 8, 1]]) { let send; const dev = { productId, opened: true, addEventListener: (e, f) => { send = f; } }, J = Peripherals({ nav: { hid: { getDevices: async () => [dev], addEventListener() { } } }, win: { addEventListener() { } }, places: ['', ''] }); await J.seek();
  const CODE = { 0: 'Enter', 4: 'KeyQ', 5: 'KeyE', 8: 'g' }; for (const [i, d] of Object.entries(CONTROLS.FACE)) { const say = b => send({ reportId: 0x3f, data: { buffer: new Uint8Array([b, 0, 8]).buffer, byteOffset: 0 } }); say(0); J.poll(RACE); say({ '-1,0': left, '0,-1': 2, '0,1': 4, '1,0': right }[d]); assert.strictEqual(J.poll(RACE).map(c => c.code || c.key).join(), CODE[i], 'Joy-Con button ' + i); } }
  console.log('OK  controls card: every key and button named does its action');
})().catch(e => { console.error(e); process.exit(1); });
