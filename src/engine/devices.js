// Peripherals: keyboard, controllers (Gamepad API), Joy-Cons (WebHID) and touch screen behind a single interface. game.js creates one on each load (Peripherals({ ... })); node loads it with require for test-devices.js.
// Each device has a name: 'keyboard' (whole keyboard, solo only), 'keyboardLeft', 'keyboardRight', 'controller' + n (Gamepad API), 'joycon' + n (WebHID, n = 0 or 1). The touch screen has no name: solo only, it takes the place of the keyboard while it is the last device used.
// Per frame: poll() returns the controllers' menu commands, as { code, key, periph } (the same names as keyboard keys, so menus are not duplicated);
// enroll() hands out the split-screen places; entering(id, speed, dt) reads the driving of a device, and of it alone (once per frame: it advances the keyboard steering).
(function () {
  // Keys of each keyboard in physical positions (e.code: KeyW/KeyA are Z/Q on AZERTY), in the order left, right, throttle, brake, handbrake, nitro, back on track. Right keyboard: right Shift = handbrake,
  // the key left of right Shift (Slash: "!" on AZERTY, "/" on QWERTY) or the numpad Enter = nitro. Not right Ctrl (Ctrl + arrows switches desktop on macOS) nor Enter (a controller menu command).
  const KBD = {
    keyboard: [['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'], ['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['Space'], ['KeyX', 'KeyN'], ['KeyB']],
    keyboardLeft: [['KeyA'], ['KeyD'], ['KeyW'], ['KeyS'], ['Space'], ['KeyX'], ['KeyB'], ['KeyQ', 'KeyE']], // also: the gear shifts, so they count as a press on this keyboard
    keyboardRight: [['ArrowLeft'], ['ArrowRight'], ['ArrowUp'], ['ArrowDown'], ['ShiftRight'], ['Slash', 'NumpadEnter'], ['Backspace']],
  };
  // controller ("standard" browser layout, Switch controller button names): stick or d-pad = steering and menus, ZR or B = throttle, ZL or Y = brake,
  // A = drift, X = nitro, left stick click = radio, right one = back on track, L / R = gears, + = pause, B = confirm. Each button is worth the command of a keyboard key.
  const PADK = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 0: 'Enter', 9: 'Escape', 8: 'g', 10: 'c', 4: 'KeyQ', 5: 'KeyE' };
  const cmd = (k, periph) => ({ code: k.length > 1 ? k : '', key: k.length > 1 ? '' : k, periph });
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const JOYCON = d => d.productId === 0x2006 || d.productId === 0x2007; // Joy-Con gauche / droit
  // o: { nav (navigator), win (for the listeners), signal (AbortSignal that removes them), places (['', ''], kept by the caller), glass ({ on: touch screen in use }, likewise), says (short on-screen message) }
  function Peripherals(o) {
    const nav = o.nav || {}, win = o.win, signal = o.signal, says = o.says || (() => { }), on = (outTarget, ev, f, more) => outTarget && outTarget.addEventListener(ev, f, { signal, ...more });
    const keys = {}, viewed = [], presses = [], padWas = {}, padRest = {}, padPrev = {}, turned = {}, PLACES = o.places || ['', ''], GLASS = o.glass || { on: false }; // keys held down · keyboard presses since the last frame · presses this frame, all devices · turned: keyboard steering reached, per keyboard
    let pads = [], pad = null, kept = ''; // in solo, the retained controller = the last one that had an input: the first in the list may be another device (wheel, headset, second Joy-Con)
    const padId = p => p.hid || 'controller' + p.index, branch = id => id in KBD || pads.some(p => padId(p) === id); // plug state: check after poll, to know that an enrolled device has left

    // ---- keyboard: game.js passes it its keydown events (it keeps control of the commands, which must stay within the user's gesture for sound and WebHID)
    const keyboard = e => { GLASS.on = false; keys[e.code] = 1; const id = ['keyboardLeft', 'keyboardRight'].find(c => KBD[c].flat().includes(e.code)); if (id && !e.repeat) viewed.push({ id, t: e.code }); };
    on(win, 'keyup', e => { keys[e.code] = 0; });
    on(win, 'blur', () => { for (const k in keys) keys[k] = 0; fingers.clear(); }); // otherwise a key stays held down after Alt-Tab

    // ---- touch: the left thumb steers, relative to where it lands; the right thumb presses the buttons; the throttle is automatic, released while braking.
    // zones (given to poll, null outside driving): { half, buttons: [{ k, x, y, r }] } in CSS pixels, half = where the right-hand side starts. game.js lays the buttons out and draws them.
    // Every event re-reads e.touches, the browser's own list of the fingers on the glass: one that left it, however it left, is released.
    const fingers = new Map(), TRAVEL = 60; // finger -> { x0 (where it landed, null on the right), x, y } · TRAVEL: CSS pixels from the centre to full lock, about a centimetre
    let zones = null, pauses = false; // GLASS.on: the glass is the device in use, the controls are shown · pauses: the pause button was pressed since the last frame
    const under = (f, k) => zones.buttons.some(b => b.k === k && Math.hypot(f.x - b.x, f.y - b.y) < b.r * 1.35); // wider than drawn: a thumb between two buttons holds both
    const touches = e => { const down = [...e.touches];
      for (const id of fingers.keys()) if (!down.some(t => t.identifier === id)) fingers.delete(id);
      if (e.type === 'touchstart') { GLASS.on = true; if (zones) e.preventDefault(); } // driving: no long press, no mouse events made up from the finger; in the menus a tap stays a click
      for (const t of down) { const x = t.clientX, y = t.clientY; let f = fingers.get(t.identifier);
        if (!f) { if (!zones || e.type !== 'touchstart') continue; fingers.set(t.identifier, f = { x0: x < zones.half ? x : null, x, y }); pauses = pauses || under(f, 'pause'); }
        f.x = x; f.y = y; if (f.x0 !== null) f.x0 = clamp(f.x0, x - TRAVEL, x + TRAVEL); } }; // the centre follows a thumb that goes past full lock
    for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) on(win, ev, touches, { passive: false });
    const holds = k => { if (zones) for (const f of fingers.values()) if (f.x0 === null && under(f, k)) return true; return false; };
    const thumb = () => { for (const f of fingers.values()) if (f.x0 !== null) return f; return null; };
    const fine = m => m * (2 + m) / 3; // travel 0 to 1 -> steering, finer around the centre

    const started = id => { delete padRest[id]; delete padPrev[id]; if (id === kept) { kept = ''; says('MANETTE DÉCONNECTÉE'); } };
    on(win, 'gamepaddisconnected', e => started(padId(e.gamepad)));

    // ---- Joy-Cons read live (WebHID), two at most: on Windows, Chrome receives their reports but does not show them to the Gamepad API (seen on Chrome 156, Joy-Con (R) over Bluetooth).
    // Report 0x3f, Joy-Con held alone horizontally: byte 0 = buttons (1 left, 2 up, 4 down, 8 right, 16 SL, 32 SR), byte 1 = − or + (1, 2), byte 2 = stick in 8 directions (0 = up, clockwise, 8 and above = rest).
    // Joy-Con (L): same table. Inferred, not tested: this report describes the Joy-Con lying flat (the (R)'s stick already arrives turned there), so a given bit should mean the same position under the thumb; if (L) comes in reversed, give it its own table in hidRead according to dev.productId.
    // Presented as "standard" controllers, so poll treats them like the otherCars. shortcut: stick is on/off only; switch to report 0x30 (12-bit stick + calibration) for a progressive steering wheel.
    const hids = [null, null];
    // Home or Capture: held, back on track (button 11, as on a gamepad); a press shorter than the hold of sim.js, 0.5 s, is the radio, known on release and handed to the next poll
    const radio = (p, on) => { const b = p.buttons[11], t = Date.now(); if (on && !b.pressed) p.t = t; else if (!on && b.pressed && t - p.t < 500) p.radio = t; b.pressed = !!on; b.value = on ? 1 : 0; };
    const hidRead = (e, p) => {
      // Chrome (its Nintendo controller driver) can switch the Joy-Con to full report 0x30 shortly after connecting: any following press would be ignored. We re-request 0x3f (subcommand 0x03), at most once per second (counted on the device: shared by the map instances).
      if (e.reportId === 0x30 || e.reportId === 0x31) { const t = Date.now(), v = p.dev; if (!(v.redit > t)) { v.redit = t + 1000; p.n = (p.n + 1) & 15 || 1; Promise.resolve(p.dev.sendReport && p.dev.sendReport(1, new Uint8Array([p.n, 0, 1, 0x40, 0x40, 0, 1, 0x40, 0x40, 3, 0x3f]))).catch(() => { }); } }
      if (e.reportId !== 0x3f) return; const d = new Uint8Array(e.data.buffer, e.data.byteOffset), h = d[2], set = (i, v) => { p.buttons[i].pressed = !!v; p.buttons[i].value = v ? 1 : 0; };
      [8, 5, 4, 0, 3, 1].forEach((b, i) => set(b, d[0] & 1 << i)); set(9, d[1] & 3); radio(p, d[1] & 48); // (radio = Home or Capture: bits 16 and 32, from the report format, untested; not the stick click, which the thumb presses while squeezing SL for nitro) · Joy-Con (R) lying flat, SL / SR up: left and up bits (seen by the author), down and right (inferred), SL, SR -> manual / automatic gearbox, gear +, gear -, throttle and confirm, nitro, drift (the author's choice, who does not brake with the controller)
      p.axes = [h > 0 && h < 4 ? 1 : h > 4 && h < 8 ? -1 : 0, h === 7 || h < 2 ? -1 : h > 2 && h < 6 ? 1 : 0];
    };
    const hidOpen = async d => {
      const taken = () => hids.some(p => p && p.dev === d);
      if (!d || taken() || !JOYCON(d)) return;
      try { if (!d.opened) await d.open(); } catch (e) { return; }
      const n = hids.indexOf(null); if (n < 0 || taken()) return; // rechecked after the wait: two searches can open the same Joy-Con at once
      const p = hids[n] = { hid: 'joycon' + n, dev: d, connected: true, axes: [0, 0], buttons: Array.from({ length: 12 }, () => ({ pressed: false, value: 0 })) }; on(d, 'inputreport', e => hidRead(e, p)); // not oninputreport: one instance per map, each must receive the reports, not only the last one built
    };
    const hidRequest = () => nav.hid && nav.hid.requestDevice({ filters: [{ vendorId: 0x057e }] }).then(l => l.some(JOYCON) && Promise.all(l.map(hidOpen)).then(() => says(hids.includes(null) ? 'JOY-CON AJOUTÉ. J : AJOUTER LE SECOND' : 'LES DEUX JOY-CON SONT PRÊTS'))).catch(() => { }); // J key: browser window to authorize a Joy-Con (once). It lists them all but lets only one be picked, and opens only on a key or a click: one press of J per Joy-Con
    // Joy-Con by default: at the first gesture (on the home screen), the authorization window opens by itself if no Joy-Con is authorized yet; afterwards Chrome remembers it and seek() opens them without a window
    const hidAuto = () => nav.hid && nav.hid.getDevices().then(l => { if (!l.some(JOYCON)) hidRequest(); }).catch(() => { });
    const seek = () => nav.hid ? nav.hid.getDevices().then(l => Promise.all(l.map(hidOpen))).catch(() => { }) : Promise.resolve(); // already authorized: no window
    if (nav.hid) {
      seek(); on(nav.hid, 'connect', seek);
      on(nav.hid, 'disconnect', e => { const n = hids.findIndex(p => p && p.dev === e.device); if (n >= 0) { const id = hids[n].hid; hids[n] = null; started(id); } });
    }

    // ---- the frame: c = { menu (the stick is worth arrow keys), home (any button is worth Enter), two (split screen), zones (the touch buttons, see touch) }
    function poll(c) {
      zones = c.zones || null;
      pads = [...(nav.getGamepads ? nav.getGamepads() : [])].filter(p => p && p.connected).concat(hids.filter(p => p));
      // presses this frame, all devices: { id, t }, t = key code or buttonEl number. This is "who just pressed" for enrolment, and the commands of an enrolled controller that is not the retained one.
      presses.length = 0; for (const a of viewed) presses.push(a); viewed.length = 0; // the same arrays from frame to frame, like the button state: nothing allocated without a press
      for (const p of pads) { const id = padId(p), w = padPrev[id] || (padPrev[id] = []); p.buttons.forEach((b, i) => { if (b.pressed && !w[i]) presses.push({ id, t: i }); w[i] = b.pressed; }); }
      // "input" = a button pressed or an axis moved away from its rest position (a trigger or a d-pad seen as an axis does not rest at 0)
      const active = p => { const r = padRest[padId(p)] = padRest[padId(p)] || [...p.axes]; return p.buttons.some(b => b.pressed) || p.axes.some((x, i) => Math.abs(x - r[i]) > 0.5); };
      pad = pads.find(p => padId(p) === kept) || null; if (GLASS.on && pads.some(active)) GLASS.on = false;
      if (!pad || !active(pad)) { const n = pads.find(active); if (n && n !== pad) { pad = n; kept = padId(n); if (!c.two) says('MANETTE CONNECTÉE'); } } // (with two players, the retained controller changes as soon as the other player presses: no announcement)
      // commands of the retained controller: one per key going down, d-pad, buttons and (in menus) stick merged
      const out = [], held = {}, ax = pad ? pad.axes : [0, 0];
      if (pad) pad.buttons.forEach((b, i) => { if (b.pressed && PADK[i]) held[PADK[i]] = 1; });
      if (c.home && pad && pad.buttons.some(b => b.pressed)) held.Enter = 1;
      // while driving, the stick is read as analog, not as arrows. Menus: left / right changes an option, so harder to trigger (0.85, and clearly more sideways than downward);
      // a held direction is released only below 0.4 (otherwise a stick trembling around the threshold repeats). Up / down stays at 0.6, if it dominates.
      if (c.menu) { const [x, y] = ax, h = Math.abs(x) > 2 * Math.abs(y), cutoff = k => padWas[k] ? 0.4 : k === 'ArrowLeft' || k === 'ArrowRight' ? 0.85 : 0.6;
        if (-y > cutoff('ArrowUp') && !h) held.ArrowUp = 1; if (y > cutoff('ArrowDown') && !h) held.ArrowDown = 1;
        if (-x > cutoff('ArrowLeft') && (h || padWas.ArrowLeft)) held.ArrowLeft = 1; if (x > cutoff('ArrowRight') && (h || padWas.ArrowRight)) held.ArrowRight = 1; }
      for (const k in held) if (!padWas[k]) out.push(cmd(k, kept));
      if (pauses) { pauses = false; out.push(cmd('Escape', 'touch')); }
      for (const p of hids) if (p && p.radio) { const fresh = Date.now() - p.radio < 500; p.radio = 0; if (fresh && (p.hid === kept || c.two && PLACES.includes(p.hid))) out.push(cmd('c', p.hid)); } // (fresh: a map on standby receives the presses too, but does not poll)
      for (const k in padWas) if (!held[k]) delete padWas[k]; Object.assign(padWas, held);
      // With two players: the buttons of an enrolled controller that is not the retained one each also count as a command, under its own name: either one pauses and navigates
      if (c.two) for (const { id, t } of presses) if (id !== kept && PADK[t] && PLACES.includes(id)) out.push(cmd(PADK[t], id));
      return out;
    }
    // Split screen: each device that presses takes the first free place; + on a controller frees its place (no place: 'closes', the screen closes); both places taken, B makes it leave ('part').
    // A controller that leaves gives back its place. The keyboard (Esc, Enter) is read by game.js, on its keys.
    function enroll() {
      for (const { id, t } of presses) { const n = PLACES.indexOf(id), buttonEl = !(id in KBD), l = PLACES.indexOf('');
        if (buttonEl && t === 9) { if (n < 0) return 'closes'; PLACES[n] = ''; }
        else if (n < 0) { if (l >= 0) PLACES[l] = id; }
        else if (buttonEl && t === 0 && l < 0) return 'part'; }
      PLACES.forEach((p, i) => { if (p && !branch(p)) PLACES[i] = ''; });
      return '';
    }
    const forgets = () => { viewed.length = presses.length = 0; zones = null; pauses = false; fingers.clear(); }; // also on standby: a map that no longer draws must not hold the taps back; the presses of the frame that opens enrolment do not take a place
    // Driving input of a device, and of it alone. Without a name: solo, the whole keyboard and the retained controller.
    // A named keyboard reads only its keys, and a named controller only itself: one player's controller must not drive the other's keyboard.
    // v (m/s) and dt (s): keyboard steering builds up at 12 per second at standstill (the limit of sim.js), half that at 200 km/h, and returns to centre at once. Without them: full lock at once.
    const entering = (id, v = 0, dt = 1) => {
      if (GLASS.on && !id) { const f = thumb(), d = f ? (f.x - f.x0) / TRAVEL : 0; const brake = holds('brake') ? 1 : 0; return { steer: Math.sign(d) * fine(Math.abs(d)), gas: zones ? 1 - brake : 0, brake, hand: holds('hand'), nitro: holds('nitro'), back: holds('back') }; }
      const p = id ? pads.find(p => padId(p) === id) : pad, K = KBD[id || 'keyboard'];
      const k = i => K && K[i].some(c => keys[c]) ? 1 : 0, b = i => p && p.buttons[i] ? p.buttons[i].value : 0, trigger = i => b(i) > 0.1 ? b(i) : 0;
      const x = p && p.axes[0] || 0, m = Math.max(0, Math.abs(x) - 0.15) / (1 - 0.15); // trigger: under 10 %, noise at rest · m: stick travel past its dead zone, 0 to 1; see fine
      const q = id || 'keyboard', to = k(1) - k(0), was = turned[q] * to > 0 ? turned[q] : 0; turned[q] = clamp(was + to * 12 / (1 + v / 55) * dt, -1, 1);
      return {
        steer: clamp(turned[q] + b(15) - b(14) + Math.sign(x) * fine(m), -1, 1),
        gas: k(2) || b(0) || b(12) ? 1 : trigger(7), brake: k(3) || b(2) || b(13) ? 1 : trigger(6), hand: !!(k(4) || b(1)), nitro: !!(k(5) || b(3)), back: !!(k(6) || b(11)), // back on track, held
      };
    };
    return { keys, places: PLACES, keyboard, poll, enroll, forgets, entering, get touch() { return GLASS.on; }, thumb, holds, TRAVEL, branch, hidRequest, hidAuto, seek, KBD };
  }
  if (typeof module === 'object' && module.exports) module.exports = Peripherals; else window.Peripherals = Peripherals;
})();
