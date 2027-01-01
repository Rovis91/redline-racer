// Shots: the capture of a specific spot on a map in a few seconds, without driving there, with before/after.
// The car is placed 60 m before the spot and the autopilot finishes the trip: the race camera is in place, nothing else is simulated.
// A single Chrome, kept open and shared with tools/bench-quick.js (no window, graphics card); nothing is ever erased in captures/.
//   node tools/plan.js perse 14            → captures/plans/perse/14.jpg: shot 14 (the track is cut into 20 shots, 1 to 20, a twentieth each)
//   node tools/plan.js perse 3 4 14        → a board of the three shots (640 × 360 per view, 12 views at most per image): this is the one to hand over for reading
//   node tools/plan.js perse lapRun        → the 20 shots on two boards
//   node tools/plan.js perse @516          → at track sample 516      node tools/plan.js perse porte → a named shot from tools/plans.json
//   --before        stores the capture as the starting state (<nom>.before.jpg). The same command without --before, after the change, writes <nom>.jpg
//                  and <nom>.duo.jpg: before on the left, after on rightDir.
//   --blind        for a reviewer: <nom>.blind.jpg instead of the duo, the two versions in a random order under the names A and B; <nom>.answer.txt says which is which (never hand it over)
//   --view=90,12,4  inspection camera around the car (angle°, distance, height) instead of the race camera
//   --burst=6     6 frames in a row at the same spot (1/30 s apart), on a board: what ripples or flickers is only visible in motion; --step=15: 15 game frames (1/2 s) between two views, for what moves slowly (the car keeps driving)
//   --style=game    the game's real rendering (270 lines, with the interface) instead of the net rendering      --size=1920x1080   image size (960x540 by default)
//   --hud          keeps the game interface on the image (removed by default: it hides the corners of the scenery)
//   node tools/plan.js perse impacts [--before]  → the destruction bench: fixed impacts on fixed objects (walls, rival, pile-up, objects, 64 fragments), always the same draw of chance; one board of three instants per impact,
//                  and the cost of each in the console: ms per frame (GPU drained), worst frame, draw calls. --before only names the files: run it on the old code (this file copied into an export of it, its own PORT). --players=2: split screen (game rendering)
//   node tools/plan.js perse inventory  → what stands within reach of the road: what breaks, by name and material, and what does not, with the reason (captures/plans/<map>/inventory.txt)
//   node tools/plan.js perse objects [--most=12] → one object of each breakable family struck, three views each, and a line per family: broken, shakes or STANDS
//   --measure      luminance of the road and of its shoulder on each shot, and their ratio (docs/ART-STYLE.md asks for 1.8)
//   --name=porte    saves this shot (sample and view) under this name in tools/plans.json
// Variables: OPT (map options to try, JSON merged into the map as ?opt= does), CHROME, PORT (derived from the path; a port already serving another copy of the game is skipped), DBG (9400). Close the kept Chrome: node tools/bench-quick.js --close
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const REPO_ROOT = path.join(__dirname, '..'), DBG = +process.env.DBG || 9400; let PORT = +process.env.PORT || 8900 + [...REPO_ROOT].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 90, BASE = 'http://127.0.0.1:' + PORT + '/';
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(f => fs.existsSync(f));
const args = process.argv.slice(2), val = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1], opt = k => args.includes('--' + k);
const ids = fs.readFileSync(path.join(REPO_ROOT, 'src', 'data', 'maps.js'), 'utf8').match(/\{ id: '(\w+)'/g).map(s => s.slice(7, -1)), [mapDef, ...requested] = args.filter(a => !a.startsWith('--'));
const LABELS = path.join(__dirname, 'plans.json'), labels = fs.existsSync(LABELS) ? JSON.parse(fs.readFileSync(LABELS, 'utf8')) : {};
const req = (u, m = 'GET') => new Promise((r, j) => { const q = http.request(u, { method: m }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => r(d)); }); q.on('error', j); q.end(); });
const asleep = ms => new Promise(r => setTimeout(r, ms)), responds = async u => { try { await req(u); return true; } catch { return false; } };
const waitFor = async (u, n) => { for (let i = 0; i < n; i++) { if (await responds(u)) return true; await asleep(250); } return false; };
const ending = (code, msg) => { if (msg) console.log(msg); process.exit(code); };

// what runs in the game page
const PAGE = `(() => {
  const g = __g, T = g.T, n = T.n, R = g.renderer, views = [], edge = (s, d) => (d < 0 ? s.wl : s.wr) ?? s.w;
  requestAnimationFrame = () => 0; g.start(); let t = 1e7; while (g.state !== 'race') g.frame(t += 100);
  // sans interface : le jeu dessine son HUD dans un canevas perdu, celui que lit la passe finale reste vide
  if (!window.__planHud) for (const u of g.views) { u.hudC.getContext('2d').clearRect(0, 0, u.hudC.width, u.hudC.height); u.hg = document.createElement('canvas').getContext('2d'); }
  R.info.autoReset = false;
  const grab = fileName => { R.info.reset(); g.frame(t += 33); const cv = R.domElement, c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); views.push({ c, fileName }); };
  const image = c => c.toDataURL('image/jpeg', 0.85).slice(23);
  window.__plan = {
    // pose la voiture 30 échantillons (60 m) avant i, lancée dans l'axe, et laisse le pilote automatique arriver à i
    va(i, view, fileName, burstN, stepSec) {
      const c = g.car, i0 = ((i - 30) % n + n) % n, s = T.S[i0]; g.view = view || null;
      Object.assign(c, { x: s.x, y: s.y, z: s.z, th: Math.atan2(s.tz, s.tx), vx: s.tx * 22, vz: s.tz * 22, idx: i0, dist: i0, d: 0, yaw: 0, steer: 0, vy: 0, air: false, drift: false, slide: 0, hit: 0, stun: 0, fall: 0 });
      for (let k = 0; k < 300 && c.idx !== i && (i - c.idx + n) % n < 60; k++) g.frame(t += 100);
      for (let k = 0; k < (burstN || 1); k++) { for (let j = 1; k && j < (stepSec || 1); j++) g.frame(t += 33); grab(burstN ? fileName + ' +' + k : fileName); }
      return { idx: c.idx, kmh: Math.round(Math.hypot(c.vx, c.vz) * 3.6) };
    },
    // the destruction bench: each impact starts from a new race and the same random draw, and only goes through the car's position and speed, so the same scenes run on any version of the code
    async impacts() {
      const V = 1000 / 60, gl = R.getContext(), px = new Uint8Array(4), out = [], rnd0 = Math.random, two = g.views.length > 1, i0 = 30, obj = g.scenery.obj;
      const place = (c, i, d, th, vx, vz) => { const s = T.S[(i + n) % n]; Object.assign(c, { x: s.x - s.tz * d, y: s.y, z: s.z + s.tx * d, th, vx, vz, idx: (i + n) % n, dist: (i + n) % n, d, yaw: 0, steer: 0, vy: 0, air: false, drift: false, slide: 0, hit: 0, bump: 0, stun: 0, wallT: 0 }); };
      const wall = (turn, vn, vt) => cars => { const s = T.S[i0], a = Math.atan2(s.tz, s.tx), vx = s.tx * vt + s.tz * vn, vz = s.tz * vt - s.tx * vn; place(cars[0], i0, 1.1 + vn * 0.05 - edge(s, -1), turn === null ? a : Math.atan2(vz, vx) + turn, vx, vz); };
      const toward = o => cars => { let b = 0, bd = 1e18; T.S.forEach((s, i) => { const d = (s.x - o.x0) ** 2 + (s.z - o.z0) ** 2; if (d < bd) { bd = d; b = i; } });
        const s = T.S[b], c = cars[0], l = Math.max(1.2 - edge(s, -1), Math.min(edge(s, 1) - 1.2, (o.z0 - s.z) * s.tx - (o.x0 - s.x) * s.tz)); place(c, b, l, 0, 0, 0); c.x -= s.tx * 8; c.z -= s.tz * 8; const h = Math.hypot(o.x0 - c.x, o.z0 - c.z); c.vx = (o.x0 - c.x) / h * 25; c.vz = (o.z0 - c.z) / h * 25; c.th = Math.atan2(c.vz, c.vx); };
      const crash = k => cars => { const s = T.S[i0], a = Math.atan2(s.tz, s.tx); place(cars[0], i0, 0, a, s.tx * 34, s.tz * 34); for (let j = 1; j <= k; j++) place(cars[j], i0 + 2 + j, (j - 2) * (k > 1 ? 1.6 : 0) , a + Math.PI / 2 * (j - 1), 0, 0); };
      const scenes = { 'wall front': wall(0, 24, 6), 'wall corner': wall(0, 18, 18), 'wall side': wall(null, 16, 14), 'wall rear': wall(Math.PI, 22, 4), 'rival': crash(1), 'pile-up': crash(3), 'nothing': wall(null, 0, 20) };
      const loose = obj.find(o => !o.pieces), heap = obj.find(o => o.pieces); if (loose) scenes.object = toward(loose); if (heap) scenes['scenery object'] = toward(heap);
      for (const m of g.scenery.materials || []) scenes['64 ' + m] = cars => { wall(null, 0, 0)(cars); const c = cars[0], s = T.S[i0]; g.scenery.burst(m, { x: c.x + s.tx * 4, y: c.y + 1.5, z: c.z + s.tz * 4, idx: c.idx, y0: c.y, n: 64 }); };
      for (const label in scenes) {
        let a = 1; Math.random = () => (a = (a * 16807) % 2147483647) / 2147483647;
        g.start(); while (g.state !== 'race') g.frame(t += 100);
        const cars = g.race ? g.race.cars : [g.car]; if (cars.length < 4 && /rival|pile/.test(label)) continue;
        if (g.race) cars.forEach((c, j) => { if (j) place(c, i0 + n / 2 + j * 8 | 0, 0, 0, 0, 0); }); scenes[label](cars); g.view = two ? null : [label === 'wall rear' ? -40 : 140, 8, 2.6]; const ms = []; let calls = 0;
        for (let k = 0; k < 90; k++) { R.info.reset(); const t0 = performance.now(); g.frame(t += V); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t0); calls = Math.max(calls, R.info.render.calls);
          if (k === 8 || k === 25 || k === 85) { const cv = R.domElement, c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); views.push({ c, fileName: label + ' +' + (k / 60).toFixed(1) + ' s' }); } }
        const c = cars[0], q = [...ms].sort((x, y) => x - y); out.push({ impact: label, ms: +(ms.reduce((x, y) => x + y) / 90).toFixed(2), p95: +q[85].toFixed(1), worst: +q[89].toFixed(1), calls, end: [c.x, c.z, Math.hypot(c.vx, c.vz)].map(v => +v.toFixed(3)).join(' ') }); await new Promise(r => setTimeout(r)); }
      Math.random = rnd0; return out;
    },
    // one object of each family (name | material), the most frequent first: struck by the car if it stands on the drivable side, else by a 24 m/s blow against the wall in front of it; before, 0.2 s and 2.5 s after
    async objects(most) {
      const V = 1000 / 60, fam = new Map(), out = []; for (const p of g.scenery.pieces) { if (p.behind) continue; /* behind a wall: it never breaks */ const k = p.name + ' | ' + p.mat, inside = !p.far && Math.abs(p.d) - p.w / 2 < edge(T.S[p.i], p.d) - 0.8 && p.gap < 0 && p.box[1] < T.S[p.i].y + 1.2, q = fam.get(k) || fam.set(k, { k, n: 0, p, inside }).get(k); q.n++; if (inside && !q.inside || inside === q.inside && p.gap < q.p.gap && !inside) { q.p = p; q.inside = inside; } }
      g.start(); while (g.state !== 'race') g.frame(t += 100); if (g.race) g.race.cars.forEach((c, j) => { if (j) { const s = T.S[(n / 2 + j * 8) | 0]; Object.assign(c, { x: s.x, y: s.y, z: s.z, idx: (n / 2 + j * 8) | 0 }); } });
      const shot = label => { const cv = R.domElement, c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(cv, 0, 0, 640, 360); views.push({ c, fileName: label }); };
      for (const { k, n: count, p, inside } of [...fam.values()].sort((a, b) => b.n - a.n).slice(0, most)) {
        const c = g.car, s = T.S[p.i], sd = Math.sign(p.d) || 1, a = Math.atan2(s.tz, s.tx), hold = Object.assign({}, c), l = Math.max(1.1 - edge(s, -1), Math.min(edge(s, 1) - 1.1, p.d)), o = inside ? l : sd * (edge(s, sd) - 1.1);
        const set = (u, v) => Object.assign(c, { x: s.x - s.tz * o + s.tx * u, y: s.y, z: s.z + s.tx * o + s.tz * u, th: a, vx: s.tx * v, vz: s.tz * v, idx: p.i, dist: p.i, d: o, yaw: 0, steer: 0, vy: 0, air: false, drift: false, slide: 0, hit: 0, bump: 0, stun: 0, wallT: 0 });
        g.view = [-sd * 150, 9, 3]; for (let q = 0; q < 12; q++) { set(-7, 0); g.frame(t += V); } shot(k.slice(0, 44) + ' x' + count); const gone0 = g.scenery.gone;
        set(-7, 34); if (!inside) g.scenery.strike({ car: c, x: p.x - (-s.tz * sd) * (Math.abs(p.d) - edge(s, sd) + 1), y: s.y, z: p.z - s.tx * sd * (Math.abs(p.d) - edge(s, sd) + 1), dx: -s.tz * sd, dz: s.tx * sd, force: 24, source: 'wall', idx: p.i, side: sd });
        for (let q = 0; q < 12; q++) g.frame(t += V); shot((p.gone ? 'broken' : p.shook ? 'shakes' : 'STANDS') + ' +0.2 s'); for (let q = 0; q < 138; q++) { set(2, 0); g.frame(t += V); } shot('+2.5 s'); out.push([p.gone ? 'broken' : p.shook ? 'shakes' : 'STANDS', inside ? 'car  ' : 'shock', String(g.scenery.gone - gone0).padStart(3) + ' gone', k + ' x' + count, '@' + p.i + ' gap ' + p.gap.toFixed(1)].join('  ')); await new Promise(r => setTimeout(r)); }
      g.start(); return { out, left: g.scenery.gone };
    },
    onlyMap: () => image(views[0].c),
    board(de, cols) {
      const l = views.slice(de, de + 12), tw = 640, th = 360, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.min(cols, l.length) * tw; c.height = Math.ceil(l.length / cols) * th;
      l.forEach((u, k) => { const px = (k % cols) * tw, py = Math.floor(k / cols) * th; x.drawImage(u.c, px, py, tw, th); x.font = 'bold 20px monospace'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#000'; x.fillStyle = '#ffe63c'; x.strokeText(u.fileName, px + tw * 0.42, py + 22); x.fillText(u.fileName, px + tw * 0.42, py + 22); }); // en haut au centre : les coins sont pris par le HUD
      return image(c);
    },
    async duo(left, right, names) { // two images (base64) side by side, single shots or boards
      const [im, b] = await Promise.all([left, right].map(async d => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + d; await i.decode(); return i; }));
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = b.width * 2; c.height = b.height; x.drawImage(im, 0, 0, b.width, b.height); x.drawImage(b, b.width, 0);
      x.font = 'bold 22px monospace'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#000'; x.fillStyle = '#ffe63c'; for (const [s, px] of [[names[0], b.width * 0.42], [names[1], b.width * 1.42]]) { x.strokeText(s, px, 26); x.fillText(s, px, 26); }
      return image(c);
    },
    // luminance (0-100) of the road and of the shoulder on the last view, 12 to 60 m ahead, both sides: the rule of docs/ART-STYLE.md is shoulder / road >= 1.8
    measure() {
      const v = views[views.length - 1].c, x = v.getContext('2d'), cam = g.views[0].cam, i0 = g.car.idx, sum = f => { let t = 0, k = 0;
        for (let j = 6; j <= 30; j++) for (const sd of [-1, 1]) { const s = T.S[(i0 + j) % n], d = f(s, sd) * sd; if (d !== d) continue; const p = new THREE.Vector3(s.x - s.tz * d, s.y, s.z + s.tx * d).project(cam); if (p.z > 1 || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 0.97) continue;
          const q = x.getImageData((p.x + 1) / 2 * v.width - 1, (1 - p.y) / 2 * v.height - 1, 3, 3).data; for (let m = 0; m < 36; m += 4) { t += 0.3 * q[m] + 0.59 * q[m + 1] + 0.11 * q[m + 2]; k++; } }
        return k ? t / k / 2.55 : NaN; };
      return { road: sum(s => s.a * 0.55), shoulder: T.verge ? sum((s, sd) => edge(s, sd) - s.a < 1 ? NaN : s.a + (edge(s, sd) - s.a) * 0.55) : NaN };
    },
    views: () => views.length, n,
  };
  return n;
})()`;

const [lw, lh] = (val('size') || '960x540').split('x').map(Number), TWO = opt('players=2'), IMPACTS = requested[0] === 'impacts', style = val('style') || (TWO ? 'game' : 'net');
// a tab of the kept Chrome and its functions; opens(map) loads the map and starts the race; prelude: a script that runs before those of the page. Also the way in of tools/audit.js
async function connect(prelude) {
  const serve = async () => { if (!(await responds(BASE + 'index.html'))) { spawn('python', [path.join('tools', 'capture.py'), String(PORT)], { cwd: REPO_ROOT, stdio: 'ignore', detached: true }).unref(); if (!(await waitFor(BASE + 'index.html', 40))) ending(2, 'FAIL: the server does not start on port ' + PORT); } };
  await serve();
  // The port derived from the path can collide with another worktree's (90 ports), and tools/plan.js is the same file in every copy: a copy is recognised by its maps too.
  // A port that serves another copy is skipped (the next free or matching one is taken), unless PORT was given.
  const sameCopy = async () => { for (const p of ['tools/plan.js', 'src/data/maps.js']) if ((await req(BASE + p).catch(() => '')).replace(/\r/g, '') !== fs.readFileSync(path.join(REPO_ROOT, p), 'utf8').replace(/\r/g, '')) return false; return true; };
  for (let k = 0; !(await sameCopy()); k++) {
    if (process.env.PORT || k > 20) ending(2, 'FAIL: the server on port ' + PORT + ' serves another copy of the game; pick another port (PORT=8995 node tools/plan.js …)');
    BASE = 'http://127.0.0.1:' + ++PORT + '/'; await serve();
  }
  if (!(await responds('http://127.0.0.1:' + DBG + '/json/version'))) {
    if (!CHROME) ending(2, 'FAIL: Chrome not found (CHROME variable)');
    // the same flags as tools/bench-quick.js: it is the same kept Chrome
    spawn(CHROME, ['--headless=new', '--window-size=1280,720', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + path.join(os.tmpdir(), 'vpr-bench-quick-' + DBG),
      '--ignore-gpu-blocklist', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion',
      '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore', detached: true }).unref();
    if (!(await waitFor('http://127.0.0.1:' + DBG + '/json/version', 40))) ending(2, 'FAIL: Chrome does not respond');
  }
  const tab = JSON.parse(await req('http://127.0.0.1:' + DBG + '/json/new?about:blank', 'PUT')), ws = new WebSocket(tab.webSocketDebuggerUrl); let id = 0; const att = new Map(), errors = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && att.has(m.id)) { att.get(m.id)(m); att.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text || '').split('\n')[0]);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300)); };
  await new Promise(r => ws.onopen = r); const cmd = (method, params = {}) => new Promise(r => { const i = ++id; att.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalExpr = async (expr, ms = 120000) => { const r = await Promise.race([cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }), asleep(ms).then(() => ({ timedOut: 1 }))]);
    if (r.timedOut) throw new Error('timeout'); const x = r.result; if (x.exceptionDetails) throw new Error((x.exceptionDetails.exception || {}).description || x.exceptionDetails.text); return x.result.value; };
  const closes = async code => { ws.close(); await req('http://127.0.0.1:' + DBG + '/json/close/' + tab.id).catch(() => { }); process.exit(code); };
  await cmd('Runtime.enable'); await cmd('Page.enable'); if (prelude) await cmd('Page.addScriptToEvaluateOnNewDocument', { source: prelude });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vpr.modeChosen', '1'); localStorage.setItem('vpr7.mode', '"${IMPACTS ? 'raceCase' : 'solo'}"'); localStorage.setItem('vpr7.mode2', '"raceCase"'); } catch (e) { }` }); // the impacts need rivals; a place is looked at without them
  await cmd('Emulation.setDeviceMetricsOverride', { width: lw, height: lh, deviceScaleFactor: 1, mobile: false });
  // loads the map and starts the race; a second attempt if a script was lost (the small local server sometimes drops one)
  const opens = async c => {
    for (let attempt = 0; attempt < 2; attempt++) {
      errors.length = 0; await cmd('Page.navigate', { url: BASE + 'index.html?auto&map=' + c + (TWO ? '&players=2' : '') + (style === 'game' ? '' : '&style=' + style) + (process.env.OPT ? '&opt=' + encodeURIComponent(process.env.OPT) : '') + '&v=' + Date.now() });
      for (let i = 0; i < 240; i++) { await asleep(250); if (await evalExpr('!!(window.__g && __g.M && __g.M.id === ' + JSON.stringify(c) + ')', 5000).catch(() => false)) return evalExpr('window.__planHud = ' + (opt('hud') || style === 'game') + '; ' + PAGE); if (errors.length && i > 8) break; }
    }
    throw new Error('the map does not load: ' + (errors[0] || 'délai'));
  };
  return { evalExpr, closes, opens, errors };
}

module.exports = { connect, ids };
if (require.main === module) (async () => {
  if (!ids.includes(mapDef) || !requested.length) ending(2, 'usage: node tools/plan.js <map> <shot…|lapRun|@sample|name> [--before] [--blind] [--view=a,d,h] [--burst=n] [--step=n] [--style=game] [--hud] [--size=LxH] [--name=x]\nmaps: ' + ids.join(', ') + (labels[mapDef] ? '\nnamed shots from ' + mapDef + ' : ' + Object.keys(labels[mapDef]).join(', ') : ''));
  const { evalExpr, closes, opens, errors } = await connect();
  try {
    const t0 = Date.now(), n = await opens(mapDef), view = val('view') ? val('view').split(',').map(Number) : null, burstN = +val('burst') || 0, lapRun = requested[0] === 'lapRun', impacts = requested[0] === 'impacts', objects = requested[0] === 'objects';
    if (objects) { const r = await evalExpr('__plan.objects(' + (+val('most') || 12) + ')', 300000); console.log(r.out.join('\n')); if (r.left) console.log('FAIL: ' + r.left + ' pieces still broken after a restart'); }
    // a shot: its number (1 to 20), @sample, or a name from plans.json
    if (impacts) for (const { impact, ...r } of await evalExpr('__plan.impacts()', 600000)) console.log(impact.padEnd(16), Object.entries(r).map(([k, v]) => k + ' ' + v).join('  ')); // end: position and speed of the car after 1.5 s, identical before and after when the driving has not changed
    if (requested[0] === 'inventory') { const v = await evalExpr('(() => { const { loose, stays, ...n } = __g.scenery.inventory; return { n, loose, stays }; })()'), list = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, c]) => String(c).padStart(6) + '  ' + k).join('\n');
      const f = path.join(REPO_ROOT, 'captures', 'plans', mapDef, 'inventory.txt'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, mapDef + ' ' + JSON.stringify(v.n) + '\n\nREACTS (name | material)\n' + list(v.loose) + '\n\nSTAYS (name | reason)\n' + list(v.stays) + '\n'); console.log(mapDef, JSON.stringify(v.n), path.relative(REPO_ROOT, f).replace(/\\/g, '/')); if (errors.length) console.log('ERRORS', errors.slice(0, 3)); await closes(0); }
    const plans = (impacts || objects ? [] : lapRun ? Array.from({ length: 20 }, (_, k) => String(k + 1)) : requested).map(p => {
      const named = (labels[mapDef] || {})[p];
      if (named) return { label: p, idx: named.idx, view: view || named.view || null };
      if (/^@\d+$/.test(p)) return { label: p.slice(1), idx: +p.slice(1) % n, view };
      if (/^\d+$/.test(p) && +p >= 1 && +p <= 20) return { label: p, idx: Math.round((+p - 0.5) * n / 20) % n, view };
      throw new Error('plan inconnu : ' + p + ' (1 to 20, lapRun, @sample' + (labels[mapDef] ? ', ' + Object.keys(labels[mapDef]).join(', ') : '') + ')');
    });
    for (const p of plans) {
      const r = await evalExpr(`__plan.va(${p.idx}, ${JSON.stringify(p.view)}, ${JSON.stringify(p.label + ' @' + p.idx)}, ${burstN}, ${+val('step') || +val('gap') || 1})`);
      console.log(('plan ' + p.label).padEnd(14), ('sample ' + r.idx + '/' + n).padEnd(22), r.kmh + ' km/h');
      if (opt('measure')) { const m = await evalExpr('__plan.measure()'); console.log('  road ' + m.road.toFixed(1) + (m.shoulder ? '  shoulder ' + m.shoulder.toFixed(1) + '  ratio ' + (m.shoulder / m.road).toFixed(2) : '')); }
    }
    const folder = path.join(REPO_ROOT, 'captures', 'plans', mapDef), suf = opt('before') ? '.before' : '', written = (label, b64) => { fs.mkdirSync(folder, { recursive: true }); const f = path.join(folder, label + '.jpg'); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log(path.relative(REPO_ROOT, f).replace(/\\/g, '/')); };
    const total = await evalExpr('__plan.views()'), base = objects ? 'objects' : impacts ? 'impacts' + (TWO ? '2' : '') : lapRun ? 'lapRun' : plans.map(p => p.label).join('-') + (burstN ? '-rafale' : '') + (view ? '-vue' : '');
    const compared = async (name, b64) => { // the capture, then its comparison with the .before of the same name; --blind: drawn left or right at random, called A and B, the answer in a separate file
      written(name + suf, b64); const old = path.join(folder, name + '.before.jpg'); if (suf || !fs.existsSync(old)) return;
      const pair = [fs.readFileSync(old).toString('base64'), b64], blind = opt('blind'), swap = blind && Math.random() < 0.5; if (swap) pair.reverse();
      written(name + (blind ? '.blind' : '.duo'), await evalExpr(`__plan.duo(${JSON.stringify(pair[0])}, ${JSON.stringify(pair[1])}, ${JSON.stringify(blind ? ['A', 'B'] : ['AVANT', 'APRES'])})`));
      if (blind) fs.writeFileSync(path.join(folder, name + '.answer.txt'), swap ? 'A = after, B = before\n' : 'A = before, B = after\n'); };
    if (total === 1) await compared(base, await evalExpr('__plan.onlyMap()'));
    else for (let de = 0; de < total; de += 12) await compared(base + (total > 12 ? '-' + (de / 12 + 1) : ''), await evalExpr(`__plan.board(${de}, ${burstN ? Math.min(burstN, 3) : 3})`));
    if (val('name') && plans.length === 1) { (labels[mapDef] ||= {})[val('name')] = { idx: plans[0].idx, ...(plans[0].view ? { view: plans[0].view } : {}) }; fs.writeFileSync(LABELS, JSON.stringify(labels, null, 1) + '\n'); console.log('named shot: ' + mapDef + ' ' + val('name')); }
    if (errors.length) console.log('page errors: ' + [...new Set(errors)].slice(0, 5).join(' | '));
    console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'); await closes(0);
  } catch (e) { console.log('FAIL: ' + e.message.split('\n')[0] + (errors.length ? ' | ' + errors[0] : '')); await closes(1); }
})();
