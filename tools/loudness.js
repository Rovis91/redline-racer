// Loudness of the radio stations, all measured the same way: each one rendered offline by the game's own sound engine, music alone, in a race at speed, then read in LUFS (ITU-R BS.1770, gated).
//   node tools/loudness.js                → every station of every map, on a normal lap: loudness, loudness above 300 Hz (what gets through the engine: a station may be loud by its bass alone), peak
//   node tools/loudness.js wangan ville   → these maps        --s=30: seconds rendered per case (default 40)        --all: the first lap and the hot sector too
// TARGET is the level of a normal lap; a station's `vol` (maps.js) is corrected by the difference: vol × 10^((TARGET - measured) / 20). The older stations go through a compressor, measure again after.
// Exit code 1 when a normal lap is more than TOL away. Variables: CHROME, PORT (8852, tools/capture.py server), DBG (9430).
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 8852, DBG = +process.env.DBG || 9430, TARGET = -20, TOL = 1, TABS = Math.max(1, Math.min(6, os.cpus().length >> 1)); // TABS: renders at once, one page each
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(f => fs.existsSync(f));
const args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--')), secs = +(args.find(a => a.startsWith('--s=')) || '--s=40').slice(4);
const HOWS = args.includes('--all') ? ['lap', 'first', 'hot'] : ['lap'];
const get = (u, method = 'GET') => new Promise((ok, no) => { const q = http.request(u, { method }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => ok(d)); }); q.on('error', no); q.end(); });
const until = async u => { for (let i = 0; i < 60; i++) { try { return await get(u); } catch { await new Promise(r => setTimeout(r, 250)); } } throw new Error('no answer: ' + u); };

// in the page
function inPage() {
  const SR = 48000, biquad = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * p + b2 * q - a1 * r - a2 * s; q = p; p = x[i]; s = r; r = y[i] = v; } return y; };
  const HP = (() => { const w = 2 * Math.PI * 300 / SR, a = Math.sin(w) / Math.SQRT2, c = Math.cos(w), k = 1 + a; return [(1 + c) / 2 / k, -(1 + c) / k, (1 + c) / 2 / k, -2 * c / k, (1 - a) / k]; })(); // high-pass at 300 Hz
  const lufs = (buf, from, mids) => { // K weighting at 48 kHz, 400 ms blocks every 100 ms, absolute gate at -70, relative gate at -10
    const C = [0, 1].map(c => biquad(biquad(buf.getChannelData(c), [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621])).map(x => mids ? biquad(x, HP) : x), P = [];
    for (let o = from * SR; o + 0.4 * SR <= buf.length; o += 0.1 * SR) { let e = 0; for (const x of C) for (let i = o; i < o + 0.4 * SR; i++) e += x[i] * x[i]; P.push(e / (0.4 * SR)); }
    const L = e => -0.691 + 10 * Math.log10(e + 1e-12), mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), a = P.filter(e => L(e) > -70), g = L(mean(a)) - 10; return L(mean(a.filter(e => L(e) > g))); };
  window.__loudness = async (id, i, how, dur) => {
    const ctx = new OfflineAudioContext(2, SR * dur, SR), hot = how === 'hot';
    SOUND.mapDef(MAPS.find(m => m.id === id), i); SOUND.init(ctx); await SOUND.readyMs; for (const k in SOUND.vol) SOUND.volume(k, k === 'mus' ? 1 : 0);
    const e = { state: 'race', T: { n: 1000, h0: 500, h1: 700 }, car: { idx: hot ? 600 : 100, dist: 1, vl: 0 }, hot: hot ? 1 : 0, lapRun: how === 'first' ? 0 : 1, lapCount: 3, r: 0.85, sp: 60, rpm: 0.6, load: 1, gas: 1, spool: 0.5 };
    const step = () => { for (let k = 0; k < 3; k++) SOUND.frame(1 / 30, e); SOUND.pump(); };
    step(); for (let t = 0.1; t < dur; t += 0.1) ctx.suspend(t).then(() => { step(); ctx.resume(); });
    const b = await ctx.startRendering(); let peak = 0; for (const c of [0, 1]) for (const x of b.getChannelData(c)) peak = Math.max(peak, Math.abs(x));
    return { lufs: lufs(b, 2), mids: lufs(b, 2, true), peak: 20 * Math.log10(peak) }; };
  return MAPS.map(m => [m.id, m.radio.map(s => [s.name, s.vol])]);
}

(async () => {
  const srv = spawn('python', [path.join(ROOT, 'tools', 'capture.py'), String(PORT)], { cwd: ROOT, stdio: 'ignore' }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vpr-loudness-')); let ch, code = 2;
  try {
    ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + dir, '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
    await until('http://127.0.0.1:' + PORT + '/pages/listen.html'); await until('http://127.0.0.1:' + DBG + '/json/version');
    const open = async () => { const tab = JSON.parse(await get('http://127.0.0.1:' + DBG + '/json/new?' + encodeURIComponent('http://127.0.0.1:' + PORT + '/pages/listen.html'), 'PUT')), ws = new WebSocket(tab.webSocketDebuggerUrl), wait = new Map(); let n = 0;
      ws.onmessage = m => { const r = JSON.parse(m.data); if (wait.has(r.id)) wait.get(r.id)(r); }; await new Promise(r => ws.onopen = r);
      const run = expression => new Promise((ok, no) => { wait.set(++n, r => r.result.exceptionDetails ? no(new Error(r.result.exceptionDetails.exception.description)) : ok(r.result.result.value)); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
      for (let i = 0; i < 60 && !await run('!!(window.SOUND && window.MAPS && document.readyState === "complete")'); i++) await new Promise(r => setTimeout(r, 250));
      run.maps = await run('(' + inPage + ')()'); return run; };
    const tabs = await Promise.all(Array.from({ length: TABS }, open)), jobs = tabs[0].maps.filter(([id]) => !only.length || only.includes(id)).flatMap(([id, list]) => list.map(([name, vol = 1], i) => ({ id, i, name, vol }))); code = 0; const unknown = only.filter(id => !tabs[0].maps.some(m => m[0] === id)); if (unknown.length) throw new Error('unknown map: ' + unknown);
    const todo = [...jobs]; await Promise.all(tabs.map(async run => { for (let j; j = todo.shift();) for (const how of HOWS) j[how] = await run(`__loudness('${j.id}', ${j.i}, '${how}', ${secs})`); }));
    console.log('map        station               vol    lap    mids   peak  ' + (HOWS[1] ? ' first  hot ' : '') + '   (LUFS, dBFS; target ' + TARGET + ' ± ' + TOL + ')');
    for (const { id, name, vol, ...R } of jobs) { const off = Math.abs(R.lap.lufs - TARGET) > TOL; if (off) code = 1;
      console.log(id.padEnd(11) + name.padEnd(20), String(vol).padStart(5), ...[R.lap.lufs, R.lap.mids, R.lap.peak, ...HOWS.slice(1).map(h => R[h].lufs)].map(x => x.toFixed(1).padStart(6)), off ? ' off, vol ' + (vol * 10 ** ((TARGET - R.lap.lufs) / 20)).toFixed(2) : ''); }
  } catch (e) { console.log('FAIL: ' + e.message); code = 2; }
  if (ch) await new Promise(r => { ch.on('exit', r); ch.kill(); setTimeout(r, 5000); }); srv.kill(); setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } process.exit(code); }, 800);
})();
