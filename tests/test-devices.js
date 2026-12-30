// node test-devices.js — devices.js with a fake keyboard, fake gamepads (Gamepad API) and a fake Joy-Con (WebHID): menu commands, sign-up, second gamepad, disconnection, driving.
const assert = require('assert'), Peripherals = require('../src/engine/devices.js');
const buttonEl = () => ({ pressed: false, value: 0 });
const controller = index => ({ index, connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, buttonEl) });
const press = (p, i, v = 1) => { p.buttons[i].pressed = !!v; p.buttons[i].value = v; };
const casement = () => { const ec = {}, opts = {}; return { ec, opts, addEventListener: (ev, f, o) => { (ec[ev] = ec[ev] || []).push(f); opts[ev] = o; }, emits: (ev, e) => (ec[ev] || []).forEach(f => f(e)) }; };
const rises = (o = {}) => { const pads = [], win = casement(), said = []; const P = Peripherals({ nav: { getGamepads: () => pads, hid: o.hid }, win, places: ['', ''], says: s => said.push(s) }); return { P, pads, win, said }; };
const codes = l => l.map(c => (c.code || c.key) + '@' + c.periph);
const MENU = { menu: true, home: false, two: false };

(async () => {
  // solo: the gamepad that presses becomes the lead, its buttons and its stick (in the menus) count as keys, once per press
  { const { P, pads, said } = rises(), a = controller(0); pads.push(a);
    assert.deepStrictEqual(P.poll(MENU), []);
    press(a, 0); assert.deepStrictEqual(codes(P.poll(MENU)), ['Enter@controller0']); assert.deepStrictEqual(said, ['MANETTE CONNECTÉE']);
    assert.deepStrictEqual(P.poll(MENU), [], 'a held button does not repeat');
    press(a, 0, 0); a.axes[1] = -1; assert.deepStrictEqual(codes(P.poll(MENU)), ['ArrowUp@controller0'], 'stick = arrows in the menus');
    a.axes[1] = 0; press(a, 10); assert.deepStrictEqual(codes(P.poll(MENU)), ['c@controller0'], 'radio');
    press(a, 10, 0); a.axes[0] = -1; assert.deepStrictEqual(P.poll({ menu: false, two: false }), [], 'in a race, the stick does not count as arrows');
    assert.strictEqual(P.entering('').steer, -1, 'stick = volant');
    a.axes[0] = 0; press(a, 3); assert.deepStrictEqual(codes(P.poll({ menu: false, home: true })), ['Enter@controller0'], "on the start screen, any button counts as Enter");
  }
  // keyboard: solo driving (arrows + ZQSD), left and right keyboard, each with its own keys; the solo gamepad is added to them
  { const { P, pads, win } = rises(), a = controller(0); pads.push(a);
    const tape = code => P.keyboard({ code }), letGo = code => win.emits('keyup', { code });
    tape('KeyW'); tape('ArrowRight'); P.poll(MENU);
    assert.deepStrictEqual(P.entering(''), { steer: 1, gas: 1, brake: 0, hand: false, nitro: false, back: false });
    assert.deepStrictEqual(P.entering('keyboardLeft'), { steer: 0, gas: 1, brake: 0, hand: false, nitro: false, back: false });
    assert.deepStrictEqual(P.entering('keyboardRight'), { steer: 1, gas: 0, brake: 0, hand: false, nitro: false, back: false });
    letGo('KeyW'); tape('Slash'); tape('ShiftRight'); assert.deepStrictEqual(P.entering('keyboardRight'), { steer: 1, gas: 0, brake: 0, hand: true, nitro: true, back: false });
    win.emits('blur'); assert.deepStrictEqual(P.entering(''), { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, back: false }, 'everything is released when leaving the window');
    // back on track: B (solo and left), Backspace (right); on a gamepad the right stick click, which is no longer the radio
    tape('KeyB'); assert.deepStrictEqual(['', 'keyboardLeft', 'keyboardRight'].map(id => P.entering(id).back), [true, true, false], 'B'); letGo('KeyB');
    tape('Backspace'); assert.deepStrictEqual(['', 'keyboardLeft', 'keyboardRight'].map(id => P.entering(id).back), [false, false, true], 'Backspace'); letGo('Backspace');
    press(a, 11); assert.deepStrictEqual(codes(P.poll({ menu: false })), [], 'right stick click: not a command'); assert.deepStrictEqual([P.entering('').back, P.entering('keyboardLeft').back], [true, false]); press(a, 11, 0);
    press(a, 14); press(a, 12); P.poll({ menu: false }); assert.deepStrictEqual([P.entering('').steer, P.entering('').gas], [-1, 1], 'gamepad d-pad in solo');
    assert.strictEqual(P.entering('keyboardLeft').gas, 0, "the gamepad does not drive the left keyboard");
  }
  // sign-up: each takes the first free seat, + frees its seat, B starts once both slots are taken; + with no seat free closes the screen
  { const { P, pads } = rises(), a = controller(0), b = controller(1); pads.push(a, b);
    P.keyboard({ code: 'KeyA' }); P.poll(MENU); assert.strictEqual(P.enroll(), ''); assert.deepStrictEqual(P.places, ['keyboardLeft', '']);
    P.keyboard({ code: 'KeyA', repeat: true }); P.poll(MENU); P.enroll(); assert.deepStrictEqual(P.places, ['keyboardLeft', ''], 'a repeated key does not count');
    press(b, 2); P.poll(MENU); P.enroll(); assert.deepStrictEqual(P.places, ['keyboardLeft', 'controller1']);
    press(a, 2); P.poll(MENU); P.enroll(); assert.deepStrictEqual(P.places, ['keyboardLeft', 'controller1'], 'plus de place libre');
    press(a, 2, 0); press(a, 9); P.poll(MENU); assert.strictEqual(P.enroll(), 'closes', '+ with no seat free closes');
    press(a, 9, 0); press(b, 9); P.poll(MENU); P.enroll(); assert.deepStrictEqual(P.places, ['keyboardLeft', ''], '+ frees its seat');
    press(b, 9, 0); press(b, 2, 0); press(b, 1); P.poll(MENU); P.enroll(); assert.deepStrictEqual(P.places, ['keyboardLeft', 'controller1']);
    press(b, 1, 0); press(b, 0); P.poll(MENU); assert.strictEqual(P.enroll(), 'part', 'B starts, both seats taken');
    press(b, 0, 0); P.keyboard({ code: 'ArrowUp' }); P.forgets(); P.poll(MENU); P.enroll(); assert.deepStrictEqual(P.places, ['keyboardLeft', 'controller1'], 'forgets: presses already made do not take a seat');
  }
  // triggers: their real value; the 10 % of a worn trigger at rest does not count; full travel = a key
  { const { P, pads } = rises(), a = controller(0); pads.push(a);
    const pedals = (r, l) => { press(a, 7, r); press(a, 6, l); P.poll({ menu: false }); const k = P.entering('controller0'); return [k.gas, k.brake]; };
    assert.deepStrictEqual(pedals(0.5, 0.25), [0.5, 0.25], 'half trigger'); assert.deepStrictEqual(pedals(0.1, 0.06), [0, 0], 'noise at rest'); assert.deepStrictEqual(pedals(1, 1), [1, 1], 'full triggers');
    press(a, 0); press(a, 2); assert.deepStrictEqual(pedals(0.5, 0.5), [1, 1], 'a button wins over a half trigger');
  }
  // stick: no jump at the edge of the dead zone, finer around the centre, full travel unchanged
  { const { P, pads } = rises(), a = controller(0); pads.push(a);
    const steer = x => { a.axes[0] = x; P.poll({ menu: false }); return P.entering('controller0').steer; };
    a.axes[0] = 0; P.poll({ menu: false }); assert.strictEqual(steer(0.15), 0); assert(steer(0.16) > 0 && steer(0.16) < 0.01, 'starts from 0 after the dead zone');
    assert(steer(0.5) > 0.3 && steer(0.5) < 0.4, 'half stick: finer than its travel, still enough to start a drift'); assert.strictEqual(steer(-0.5), -steer(0.5));
    assert.deepStrictEqual([steer(1), steer(-1)], [1, -1], 'full travel');
    a.axes = []; assert.strictEqual(P.entering('controller0').steer, 0, 'a device without a stick');
  }
  // keyboard: at speed the steering builds up over a few frames, and drops at once on release or reversal; unchanged at standstill, where sim.js already limits it to 12 per second
  { const { P, win } = rises(), tape = code => P.keyboard({ code }), letGo = code => win.emits('keyup', { code }), DT = 1 / 60;
    const steer = (v, n = 1, id = '') => { let s; while (n--) s = P.entering(id, v, DT).steer; return s; };
    tape('ArrowRight'); const tap = steer(55, 5); assert(tap > 0.3 && tap < 0.6, 'an 80 ms tap at 200 km/h does not reach full lock'); assert.strictEqual(steer(55, 7), 1, 'full lock in 0.2 s');
    letGo('ArrowRight'); assert.strictEqual(steer(55), 0, 'release: straight back to centre');
    tape('ArrowRight'); steer(55, 12); letGo('ArrowRight'); tape('ArrowLeft'); const s = steer(55); assert(s < 0 && s > -0.2, 'reversal: starts again from the centre');
    win.emits('blur'); steer(0); tape('ArrowRight'); assert.strictEqual(steer(0, 5), 1, 'standstill: full lock in 5 frames, like sim.js');
    tape('KeyD'); steer(55, 12, 'keyboardRight'); assert(steer(55, 1, 'keyboardLeft') < 0.2, 'each keyboard builds up its own steering');
  }
  // second gamepad, in two-player: its buttons count as a command under its own name (not only those of the lead), its driving reads only it; then it leaves
  { const { P, pads, win, said } = rises(), a = controller(0), b = controller(1); pads.push(a, b); P.places[0] = 'controller0'; P.places[1] = 'controller1';
    const TWO = { menu: false, two: true };
    press(a, 7, 1); P.poll(TWO); // gamepad 0 becomes the lead
    press(b, 5); press(b, 0); a.axes[0] = 1;
    const l = codes(P.poll(TWO)); // the lead is always 0 (it still has one input): 1 goes through the presses
    assert.deepStrictEqual(l.sort(), ['Enter@controller1', 'KeyE@controller1']);
    assert.deepStrictEqual(P.entering('controller0'), { steer: 1, gas: 1, brake: 0, hand: false, nitro: false, back: false });
    assert.deepStrictEqual(P.entering('controller1'), { steer: 0, gas: 1, brake: 0, hand: false, nitro: false, back: false });
    assert.deepStrictEqual(said, [], "in two-player, no lead gamepad announcement");
    const c = controller(2); pads.push(c); press(c, 5); assert.deepStrictEqual(codes(P.poll(TWO)), [], "a gamepad with no seat sends nothing");
    pads.splice(pads.indexOf(b), 1); win.emits('gamepaddisconnected', { gamepad: b }); P.poll(TWO);
    assert(!P.branch('controller1') && P.branch('controller0') && P.branch('keyboardRight'), 'gamepad 1 has left');
    assert.deepStrictEqual(P.entering('controller1'), { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, back: false });
    P.enroll(); assert.deepStrictEqual(P.places, ['controller0', ''], 'a gamepad that leaves gives back its seat');
    pads.splice(pads.indexOf(a), 1); win.emits('gamepaddisconnected', { gamepad: a }); assert.deepStrictEqual(said, ['MANETTE DÉCONNECTÉE'], 'the leaving lead is announced');
  }
  // touch: zones as game.js gives them while driving (CSS px); a finger down stays in e.touches until the browser takes it away
  const ZONES = { half: 400, buttons: [{ k: 'nitro', x: 760, y: 140, r: 30 }, { k: 'hand', x: 760, y: 206, r: 30 }, { k: 'brake', x: 694, y: 206, r: 30 }, { k: 'back', x: 694, y: 140, r: 24 }, { k: 'pause', x: 620, y: 30, r: 20 }] };
  const DRIVE = { menu: false, two: false, zones: ZONES };
  const hand = win => { const down = new Map(); let kept = 0; // the fingers on the glass; emits what a browser emits
    const emits = (ev, ids) => win.emits(ev, { type: ev, touches: [...down.values()], changedTouches: ids.map(id => down.get(id) || { identifier: id }), preventDefault: () => { kept++; } });
    return { down: (id, x, y) => { down.set(id, { identifier: id, clientX: x, clientY: y }); emits('touchstart', [id]); }, move: (id, x, y) => { down.set(id, { identifier: id, clientX: x, clientY: y }); emits('touchmove', [id]); },
      up: (id, ev = 'touchend') => { down.delete(id); emits(ev, [id]); }, lost: id => down.delete(id), get kept() { return kept; } }; };
  { const { P, win } = rises(), F = hand(win), read = () => { P.poll(DRIVE); return P.entering(''); };
    assert.deepStrictEqual(read(), { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, back: false }, 'no touch yet: nothing accelerates by itself'); assert(!P.touch);
    F.down(1, 120, 250); assert(P.touch, 'the first touch shows the controls'); assert.deepStrictEqual(read(), { steer: 0, gas: 1, brake: 0, hand: false, nitro: false, back: false }, 'automatic acceleration, no steering where the thumb lands');
    F.move(1, 150, 250); const half = read().steer; assert(half > 0.3 && half < 0.6, 'half travel: finer than its travel'); F.move(1, 90, 200); assert.strictEqual(read().steer, -half, 'the same to the left, whatever the height');
    F.move(1, 300, 250); assert.strictEqual(read().steer, 1, 'full lock'); F.move(1, 270, 250); assert(read().steer < 0.6, 'past full lock the centre follows the thumb: coming back answers at once');
    F.up(1); assert.strictEqual(read().steer, 0, 'released: straight'); assert.strictEqual(read().gas, 1); }
  // touch: several fingers at once, a thumb between two buttons, a finger sliding from one to the next; the pause button is a menu command, once per press
  { const { P, win } = rises(), F = hand(win), read = () => { P.poll(DRIVE); return P.entering(''); };
    P.poll(DRIVE); F.down(1, 120, 250); F.move(1, 180, 250); F.down(2, 760, 206); F.down(3, 760, 140);
    assert.deepStrictEqual(read(), { steer: 1, gas: 1, brake: 0, hand: true, nitro: true, back: false }, 'steering + handbrake + nitro');
    F.up(2); F.up(3); F.down(4, 760, 173); assert.deepStrictEqual(read(), { steer: 1, gas: 1, brake: 0, hand: true, nitro: true, back: false }, 'one thumb between the two holds both');
    F.move(4, 694, 206); assert.deepStrictEqual(read(), { steer: 1, gas: 0, brake: 1, hand: false, nitro: false, back: false }, 'slid onto the brake: the throttle is released');
    F.down(5, 200, 100); F.move(5, 100, 100); assert.strictEqual(read().steer, 1, 'a second finger on the left does not take the wheel');
    F.down(6, 500, 300); assert.strictEqual(read().brake, 1, 'a finger beside the buttons does nothing');
    F.up(4); F.down(4, 694, 140); assert.deepStrictEqual(read(), { steer: 1, gas: 1, brake: 0, hand: false, nitro: false, back: true }, 'back on track, held');
    F.down(7, 620, 30); assert.deepStrictEqual(codes(P.poll(DRIVE)), ['Escape@touch']); assert.deepStrictEqual(P.poll(DRIVE), [], 'held: once'); }
  // touch: nothing stays held, however the finger leaves
  { const { P, win } = rises(), F = hand(win), read = () => { P.poll(DRIVE); return P.entering(''); }, FREE = { steer: 0, gas: 1, brake: 0, hand: false, nitro: false, back: false }, grab = () => { F.down(1, 120, 250); F.move(1, 180, 250); F.down(2, 694, 206); };
    P.poll(DRIVE); grab(); assert.strictEqual(read().brake, 1); F.up(1, 'touchcancel'); F.up(2, 'touchcancel'); assert.deepStrictEqual(read(), FREE, 'cancelled by the system');
    grab(); F.lost(1); F.lost(2); F.down(3, 500, 300); assert.deepStrictEqual(read(), FREE, 'an end that never came: the next touch clears it'); F.up(3);
    grab(); win.emits('blur'); assert.deepStrictEqual(read(), FREE, 'window left'); F.up(1); F.up(2);
    grab(); P.forgets(); assert.deepStrictEqual(read(), FREE, 'map put on standby'); F.up(1); F.up(2);
    for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) assert.strictEqual(win.opts[ev].passive, false, 'or the browser ignores preventDefault');
    P.poll(MENU); F.down(8, 694, 206); assert.deepStrictEqual(read(), FREE, 'a tap in a menu is not a pedal'); F.up(8);
    F.down(1, 120, 250); const n = F.kept; assert(n > 0, 'driving: the browser keeps its gestures to itself'); F.up(1); P.poll(MENU); assert.strictEqual(P.entering('').gas, 0, 'outside driving nothing accelerates'); const m = F.kept; F.down(1, 120, 250); assert.strictEqual(F.kept, m, 'menus: a tap stays a click'); }
  // touch gives way to a key or a gamepad, and comes back with the next finger
  { const { P, pads, win } = rises(), F = hand(win), a = controller(0); pads.push(a); P.poll(DRIVE);
    F.down(1, 180, 250); P.keyboard({ code: 'ArrowLeft' }); assert(!P.touch); assert.deepStrictEqual(P.entering(''), { steer: -1, gas: 0, brake: 0, hand: false, nitro: false, back: false }, 'the keyboard drives as without a touch screen'); win.emits('keyup', { code: 'ArrowLeft' }); F.up(1);
    F.down(1, 120, 250); assert(P.touch); press(a, 7, 0.5); P.poll(DRIVE); assert(!P.touch); assert.strictEqual(P.entering('').gas, 0.5, 'the gamepad too');
    F.up(1); assert(!P.touch, 'lifting a finger does not bring the buttons back'); }
  // touch, game.js side: game.js does not load in node, so its touch block runs here alone, on a fake page
  { const src = require('fs').readFileSync(__dirname + '/../src/engine/game.js', 'utf8'), from = src.indexOf('  // pause menu: [line, action]'), to = src.indexOf('  let outTarget = null, aimT'); assert(from > 0 && to > from, 'touch block of game.js not found');
    const page = () => { const ec = {}, env = { state: 'race', prev: '', psel: 0, manual: false, innerWidth: 800, innerHeight: 400, HH: 400, VIEWS: [{ w: 800 }], PER: { touch: false }, ideal: false, setPref() { }, ROTATE: { hidden: true }, ses: { raceEnd: false }, halt: {}, net: false,
        two: () => false, online: () => env.net, start() { }, zap() { }, boxMesh() { }, labelRadio: () => 'FM', document: { hidden: false, addEventListener() { } }, addEventListener: (ev, f) => { ec[ev] = f; } };
      return { env, ec, ...new Function('env', 'with (env) {' + src.slice(from, to) + '\nreturn { pauseItems, touchFrame }; }')(env) }; };
    { const { env, pauseItems, touchFrame } = page(), lines = () => pauseItems().map(p => p[0].split(' ')[0]).join(' '), ALL = 'REPRENDRE RECOMMENCER TRAJECTOIRE BOÎTE RADIO QUITTER';
      touchFrame(); env.state = 'pause'; assert.strictEqual(lines(), ALL); env.PER.touch = true; touchFrame(); assert.strictEqual(lines(), ALL, 'paused with the keyboard: the lines stay under the first finger');
      env.state = 'race'; touchFrame(); env.state = 'pause'; env.PER.touch = false; touchFrame(); assert.strictEqual(lines(), 'REPRENDRE RECOMMENCER TRAJECTOIRE RADIO QUITTER', 'paused by touch: they stay at the first key too'); }
    { const { env, touchFrame } = page(); env.innerHeight = 900; touchFrame(); assert.deepStrictEqual([env.state, env.ROTATE.hidden], ['race', true], 'portrait without touch: the race goes on');
      env.PER.touch = true; touchFrame(); assert.deepStrictEqual([env.state, env.prev, env.ROTATE.hidden], ['pause', 'race', false], 'first touch in portrait: covered and paused');
      env.state = 'race'; env.net = true; touchFrame(); assert.deepStrictEqual([env.state, env.ROTATE.hidden], ['race', false], 'online: covered, no pause'); }
  }
  // Joy-Con (WebHID): report 0x3f, throttle, radio on Home / Capture, stick in 8 directions, then unplugged
  { const ec = {}, listeners = [], dev = { productId: 0x2007, opened: false, open: async () => { dev.opened = true; }, addEventListener: (ev, f) => ev === 'inputreport' && listeners.push(f) }, report = e => listeners.forEach(f => f(e));
    const hid = { getDevices: async () => [dev], requestDevice: async () => [dev], addEventListener: (ev, f) => { ec[ev] = f; } };
    const { P } = rises({ hid }); await P.seek();
    const { P: other } = rises({ hid: { ...hid, addEventListener: () => { } } }); await other.seek(); // another map built afterwards: the Joy-Con must still respond to the first
    const sendMsg = (b0, b1, h) => report({ reportId: 0x3f, data: new DataView(new Uint8Array([b0, b1, h]).buffer) });
    sendMsg(8, 0, 8); assert.deepStrictEqual(codes(P.poll(MENU)), ['Enter@joycon0'], 'throttle and confirm');
    assert.strictEqual(P.entering('joycon0').gas, 1);
    let t = 1000; const realNow = Date.now, tap = (bit, ms) => { sendMsg(0, bit, 8); const l = codes(P.poll(MENU)); t += ms; sendMsg(0, 0, 8); return [l, codes(P.poll(MENU)), codes(P.poll(MENU))]; }; Date.now = () => t;
    sendMsg(0, 16, 8); P.poll(MENU); assert(P.entering('joycon0').back, 'Home held: back on track'); t += 600; sendMsg(0, 0, 8); assert.deepStrictEqual(P.poll(MENU), [], 'a hold is not the radio'); assert(!P.entering('joycon0').back);
    assert.deepStrictEqual(tap(16, 100), [[], ['c@joycon0'], []], 'a short press on Home = radio, on release, once'); assert.deepStrictEqual(tap(32, 100), [[], ['c@joycon0'], []], 'Capture = radio'); assert.deepStrictEqual(tap(32, 600), [[], [], []], 'Capture held');
    sendMsg(0, 16, 8); t += 100; sendMsg(0, 0, 8); t += 600; assert.deepStrictEqual(P.poll(MENU), [], 'pressed while this map was on standby: too old');
    const duo = rises({ hid: { ...hid, addEventListener: () => { } } }), a = controller(0), TWO = { menu: false, two: true }, short = () => { sendMsg(0, 16, 8); duo.P.poll(TWO); t += 100; sendMsg(0, 0, 8); return codes(duo.P.poll(TWO)); }; await duo.P.seek(); duo.pads.push(a); press(a, 7); duo.P.poll(TWO); // the first player holds the throttle
    assert.deepStrictEqual(short(), [], 'split screen: a Joy-Con without a seat commands nothing'); duo.P.places[1] = 'joycon0'; assert.deepStrictEqual(short(), ['c@joycon0'], "the second player's Joy-Con has the radio too");
    Date.now = realNow;
    sendMsg(0, 0, 2); P.poll({ menu: false }); assert.strictEqual(P.entering('joycon0').steer, 1, 'stick to the right');
    const sends = []; dev.sendReport = async (id, b) => sends.push([id, b[9], b[10]]);
    report({ reportId: 0x30, data: new DataView(new ArrayBuffer(48)) }); report({ reportId: 0x30, data: new DataView(new ArrayBuffer(48)) });
    assert.deepStrictEqual(sends, [[1, 3, 0x3f]], 'report 0x30: asks for mode 0x3f again, once');
    ec.disconnect({ device: dev }); P.poll(MENU); assert(!P.branch('joycon0'), 'Joy-Con unplugged');
  }
  // two Joy-Cons, authorized one at a time (the browser window lets only one be picked): each press of J adds one, and says what is left to do
  { const make = productId => ({ productId, opened: false, async open() { this.opened = true; }, addEventListener() { } }), R = make(0x2007), L = make(0x2006), picks = [[R], [R], [], [L]], hid = { getDevices: async () => [], requestDevice: async () => picks.shift(), addEventListener() { } };
    const { P, said } = rises({ hid }), more = 'JOY-CON AJOUTÉ. J : AJOUTER LE SECOND'; for (let k = 0; k < 4; k++) await P.hidRequest(); P.poll(MENU);
    assert(P.branch('joycon0') && P.branch('joycon1'), 'the second Joy-Con is not added'); assert.deepStrictEqual(said, [more, more, 'LES DEUX JOY-CON SONT PRÊTS'], 'the same one picked again, or none: still one to add'); }
  console.log('devices: OK');
})().catch(e => { console.error(e); process.exit(1); });
