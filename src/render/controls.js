// The controls, shown on the loading screen (loader.js, which is why index.html loads this first): the keyboard, a Joy-Con held sideways and a Pro Controller side by side; both halves of the keyboard in split screen; the gestures on a touch screen.
// CONTROLS.draw(canvas, { fr, touch, split }) sizes and paints the canvas, one unit per pixel. ACTIONS follows devices.js: tests/test-controls.js plays each key and button named here.
(function (G) {
  // [French, English, keyboard, left half, right half, Joy-Con, Pro Controller]: codes of the keys, indexes of the "standard" buttons, or 'stick'. A Joy-Con has no brake
  const ACTIONS = [
    ['DIRIGER', 'STEER', ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'], ['KeyA', 'KeyD'], ['ArrowLeft', 'ArrowRight'], ['stick'], ['stick']],
    ['ACCÉLÉRER', 'ACCELERATE', ['ArrowUp', 'KeyW'], ['KeyW'], ['ArrowUp'], [0], [7, 0]],
    ['FREINER', 'BRAKE', ['ArrowDown', 'KeyS'], ['KeyS'], ['ArrowDown'], [], [6, 2]],
    ['GLISSER', 'DRIFT', ['Space'], ['Space'], ['ShiftRight'], [1], [1]],
    ['NITRO', 'NITRO', ['KeyX', 'KeyN'], ['KeyX'], ['Slash', 'NumpadEnter'], [3], [3]],
    ['RETOUR PISTE (TENIR)', 'BACK ON TRACK (HOLD)', ['KeyB'], ['KeyB'], ['Backspace'], [11], [11]],
    ['BOÎTE MANUELLE - +', 'MANUAL GEARS - +', ['KeyQ', 'KeyE'], ['KeyQ', 'KeyE'], [], [4, 5], [4, 5]],
    ['RADIO', 'RADIO', ['KeyC'], ['KeyC'], [], [11], [10]],
    ['KLAXON', 'HORN', ['KeyG'], ['KeyG'], [], [8], [8]],
    ['PAUSE', 'PAUSE', ['Escape', 'KeyP'], ['Escape', 'KeyP'], [], [9], [9]]];
  const KEY = { KeyW: ['Z', 'W'], KeyA: ['Q', 'A'], KeyQ: ['A', 'Q'], Space: ['ESPACE', 'SPACE'], ShiftRight: ['MAJ DR.', 'R SHIFT'], Slash: ['!', '/'], NumpadEnter: ['ENTRÉE NUM', 'NUM ENTER'], Backspace: ['RET. ARR.', 'BACKSPACE'], Escape: ['ÉCHAP', 'ESC'] }; // AZERTY in French, QWERTY in English; the other letters are the same
  const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, PRO = { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '-', 9: '+' }, JOY = { 1: 'SR', 3: 'SL', 9: '+ / -', 11: 'HOME' }, FACE = { 0: [1, 0], 4: [0, 1], 5: [0, -1], 8: [-1, 0] }; // FACE: which of the four round buttons, the Joy-Con lying on its side
  const K0 = '#110000', K1 = '#221111', K2 = '#332222', K4 = '#887755', IV = '#ffeecc', DIM = '#bbaa88', AM = '#ffaa00', RED = '#ee2200';
  function draw(cv, { fr, touch, split }) {
    const cols = touch ? [] : split ? [[3, fr ? 'CLAVIER GAUCHE' : 'LEFT KEYBOARD', 92], [4, fr ? 'CLAVIER DROIT' : 'RIGHT KEYBOARD', 92]] : [[2, fr ? 'CLAVIER' : 'KEYBOARD', 84]];
    if (!touch) cols.push([5, fr ? 'JOY-CON COUCHÉ' : 'JOY-CON SIDEWAYS', 104], [6, fr ? 'MANETTE PRO' : 'PRO CONTROLLER', 90]);
    const LW = 128, W = touch ? 300 : LW + cols.reduce((a, c) => a + c[2], 0) + 6, HH = touch ? 126 : 24 + ACTIONS.length * 14; cv.width = W; cv.height = HH; const g = cv.getContext('2d');
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, box = (x, y, w, h, c, a = K4, b = K0) => { R(b, x, y, w, h); R(a, x, y, w - 1, h - 1); R(b, x + 1, y + 1, w - 1, h - 1); R(c, x + 1, y + 1, w - 2, h - 2); };
    const tx = (s, x, y, c, al = 0) => { const o = PIXEL.text(s, 's', c); g.drawImage(o.c, Math.round(x - o.w * al / 2) - o.p, y - o.y); return o.w; };
    const arrow = (x, y, [dx, dy], c) => { for (let i = 0; i < 4; i++) { const n = 1 + i * 2, k = i - 1; if (dx) R(c, x - dx * k, y - i, 1, n); else R(c, x - i, y - dy * k, n, 1); } }, round = (x, y, r, c) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt((r + 0.4) ** 2 - j * j)); R(c, x - w, y + j, w * 2 + 1, 1); } }; // round: centred on a pixel
    const stick = (x, y) => { round(x + 6, y + 6, 6, K4); round(x + 6, y + 6, 4, IV); arrow(x - 5, y + 6, [-1, 0], AM); arrow(x + 17, y + 6, [1, 0], AM); return 26; };
    box(0, 0, W, HH, K1);
    if (touch) { // the phone held level: the left thumb slides, the right one presses; the buttons where the game draws them
      box(6, 6, W - 12, 92, K0); for (let y = 10; y < 96; y += 6) R(K2, 150, y, 1, 3);
      tx(fr ? 'DIRIGER' : 'STEER', 74, 20, AM, 1); R(K4, 32, 50, 84, 2); round(74, 50, 11, K4); round(74, 50, 9, IV); arrow(24, 50, [-1, 0], AM); arrow(124, 50, [1, 0], AM); tx(fr ? 'FAIS GLISSER LE POUCE' : 'SLIDE YOUR THUMB', 74, 74, IV, 1);
      for (const [s, x, y, z] of [['NITRO', 246, 11, 40], [fr ? 'GLISSE' : 'DRIFT', 246, 54, 40], [fr ? 'FREIN' : 'BRAKE', 196, 54, 40], ['RESET', 199, 15, 34], ['', 162, 12, 18]]) { box(x, y, z, z, K2, AM); if (s) tx(s, x + z / 2, y + (z >> 1) - 3, IV, 1); else { R(IV, x + 6, y + 5, 2, 8); R(IV, x + 10, y + 5, 2, 8); } }
      tx(fr ? "L'ACCÉLÉRATEUR EST AUTOMATIQUE" : 'THE THROTTLE IS AUTOMATIC', W / 2, 102, AM, 1); tx(fr ? 'RESET : TENIR POUR REVENIR EN PISTE' : 'RESET : HOLD TO GET BACK ON TRACK', W / 2, 114, DIM, 1); return;
    }
    let x = LW; R(K0, 2, 2, W - 4, 17); for (const [i, name, w] of cols) {
      tx(name, x, 7, AM); ACTIONS.forEach((a, n) => { let q = x; const y = 21 + n * 14; if (!a[i].length) R(K4, x + 4, y + 6, 6, 1);
        for (const k of a[i]) {
          if (k === 'stick') { stick(q + 7, y); continue; }
          if (i === 5 && FACE[k]) { for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const on = dx === FACE[k][0] && dy === FACE[k][1]; round(q + 8 + dx * 5, y + 6 + dy * 4, on ? 2 : 1, on ? RED : K4); } q += 24; continue; }
          if (i === 6 && k > 9) { round(q + 6, y + 6, 6, K4); round(q + 6, y + 6, 4, K0); tx(k === 10 ? (fr ? 'G' : 'L') : (fr ? 'D' : 'R'), q + 6.5, y + 3, IV, 1); tx('STICK', q + 17, y + 3, DIM); continue; }
          const s = i === 5 ? JOY[k] : i === 6 ? PRO[k] : ARROW[k] ? '' : KEY[k] ? KEY[k][fr ? 0 : 1] : k.slice(3), tw = s ? PIXEL.wide(s, 's') : 5, kw = Math.max(13, tw + 8), disc = i === 6 && k < 4; // a round button, or a key
          if (disc) { round(q + 6, y + 6, 6, IV); tx(s, q + 6.5, y + 3, K0, 1); q += 17; } else { box(q, y, kw, 13, IV, '#ffffff', K4); if (s) tx(s, q + kw / 2, y + 3, K0, 1); else arrow(q + 6, y + 6, ARROW[k], K0); q += kw + 3; } } }); x += w; }
    ACTIONS.forEach((a, n) => { const y = 21 + n * 14; tx(a[fr ? 0 : 1], 8, y + 3, n < 5 ? IV : DIM); if (n) for (let q = 8; q < W - 8; q += 4) R(K2, q, y - 1, 2, 1); });
  }
  G.CONTROLS = { draw, ACTIONS, FACE };
})(typeof window !== 'undefined' ? window : globalThis);
