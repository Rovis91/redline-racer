// Records the written scores (stations of maps.js that have a `form`, menu tunes) into the MP3s the game plays: each one rendered offline by the game's own sound engine, one whole pass and its tail, then packed by tools/music.py.
//   node tools/render-music.js <ffmpeg>                  → every score        node tools/render-music.js <ffmpeg> bay-138 menu-ville → these files
// Run it after changing a score or an instrument, then tools/loudness.js. Variables: CHROME, PORT (8853, tools/capture.py server), DBG (9431).
const { spawn, execFile } = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 8853, DBG = +process.env.DBG || 9431, TABS = Math.max(1, Math.min(6, os.cpus().length >> 1)), TAIL = 2.5;
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(f => fs.existsSync(f));
const [ff, ...only] = process.argv.slice(2); if (!ff) { console.log('usage: node tools/render-music.js <ffmpeg> [file…]'); process.exit(2); }
const get = (u, method = 'GET') => new Promise((ok, no) => { const q = http.request(u, { method }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => ok(d)); }); q.on('error', no); q.end(); });
const until = async u => { for (let i = 0; i < 60; i++) { try { return await get(u); } catch { await new Promise(r => setTimeout(r, 250)); } } throw new Error('no answer: ' + u); };

// in the page
function inPage(TAIL) {
  const SR = 48000; SOUND.audition.score = true;
  window.__render = async (id, i, secs) => { // i: the station, -1 the menu tune; returns a 16-bit WAV in base64, cut on the first beat
    const menu = i < 0, head = menu ? 0.1 : 0.5, ctx = new OfflineAudioContext(2, Math.ceil((head + secs + TAIL) * SR), SR); let start = head;
    SOUND.mapDef([...MAPS, ...DRAFTS].find(m => m.id === id), Math.max(0, i)); SOUND.init(ctx); await SOUND.readyMs; for (const k in SOUND.vol) SOUND.volume(k, k === 'mus' ? 1 : 0);
    SOUND.out.disconnect(); SOUND.out.connect(ctx.destination); // the music alone, before the compressor of the whole mix
    const e = { state: menu ? 'title' : 'count', T: { n: 1000, h0: 500, h1: 700 }, car: { idx: 100, dist: 1, vl: 0 }, hot: 0, lapRun: 1, lapCount: 3, r: 1, sp: 60, rpm: 0.6, load: 1, gas: 1, spool: 0.5 };
    const frames = () => { for (let k = 0; k < 3; k++) SOUND.frame(1 / 30, e); };
    frames(); if (menu) SOUND.pump();
    for (let t = 0.1; t < head + secs - 0.3; t += 0.1) ctx.suspend(t).then(() => { // the countdown settles the filters without a note (no pump), then GO; the last step stops short of the next pass
      if (!menu && e.state === 'count' && t > head - 0.05) { e.state = 'race'; start = ctx.currentTime; } frames(); if (e.state !== 'count') SOUND.pump(); ctx.resume(); });
    const b = await ctx.startRendering(), o = Math.round(start * SR), n = Math.round((secs + TAIL) * SR), ch = [0, 1].map(c => b.getChannelData(c).subarray(o, o + n)); let peak = 0; for (const x of ch) for (const v of x) peak = Math.max(peak, Math.abs(v));
    const w = new DataView(new ArrayBuffer(44 + ch[0].length * 4)), text = (p, s) => [...s].forEach((c, k) => w.setUint8(p + k, c.charCodeAt(0))), len = ch[0].length * 4;
    text(0, 'RIFF'); w.setUint32(4, 36 + len, true); text(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 2, true); w.setUint32(24, SR, true); w.setUint32(28, SR * 4, true); w.setUint16(32, 4, true); w.setUint16(34, 16, true); text(36, 'data'); w.setUint32(40, len, true);
    for (let k = 0; k < ch[0].length; k++) for (const c of [0, 1]) w.setInt16(44 + k * 4 + c * 2, ch[c][k] / peak * 32000, true);
    const u = new Uint8Array(w.buffer); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); };
  return [...MAPS, ...DRAFTS].flatMap(m => m.radio.map((s, i) => s.form && { file: s.file, id: m.id, i, secs: s.bars * 240 / s.bpm })).filter(Boolean).concat(SOUND.menus.map(m => ({ file: m.file, id: m.id, i: -1, secs: m.bars * 240 / m.bpm })));
}

(async () => {
  const srv = spawn('python', [path.join(ROOT, 'tools', 'capture.py'), String(PORT)], { cwd: ROOT, stdio: 'ignore' }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vpr-music-')); let ch, code = 0;
  try {
    ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + path.join(dir, 'chrome'), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
    await until('http://127.0.0.1:' + PORT + '/pages/listen.html'); await until('http://127.0.0.1:' + DBG + '/json/version');
    const open = async () => { const tab = JSON.parse(await get('http://127.0.0.1:' + DBG + '/json/new?' + encodeURIComponent('http://127.0.0.1:' + PORT + '/pages/listen.html'), 'PUT')), ws = new WebSocket(tab.webSocketDebuggerUrl), wait = new Map(); let n = 0;
      ws.onmessage = m => { const r = JSON.parse(m.data); if (wait.has(r.id)) { wait.get(r.id)(r); wait.delete(r.id); } }; await new Promise(r => ws.onopen = r);
      const run = expression => new Promise((ok, no) => { wait.set(++n, r => !r.result ? no(new Error(JSON.stringify(r.error))) : r.result.exceptionDetails ? no(new Error(r.result.exceptionDetails.exception.description)) : ok(r.result.result.value)); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
      for (let i = 0; i < 60 && !await run('!!(window.SOUND && window.MAPS && document.readyState === "complete")'); i++) await new Promise(r => setTimeout(r, 250));
      run.scores = await run('(' + inPage + ')(' + TAIL + ')'); return run; };
    const tabs = await Promise.all(Array.from({ length: TABS }, open)), all = tabs[0].scores, unknown = only.filter(f => !all.some(s => s.file === f)); if (unknown.length) throw new Error('no such score: ' + unknown);
    const todo = all.filter(s => !only.length || only.includes(s.file));
    await Promise.all(tabs.map(async run => { for (let s; s = todo.shift();) { const wav = path.join(dir, s.file + '.wav'); fs.writeFileSync(wav, Buffer.from(await run(`__render('${s.id}', ${s.i}, ${s.secs})`), 'base64'));
      console.log((await new Promise((ok, no) => execFile('python', ['-I', path.join(__dirname, 'music.py'), ff, wav, s.file], (e, out) => e ? no(e) : ok(out)))).trim()); fs.unlinkSync(wav); } }));
  } catch (e) { console.log('FAIL: ' + e.message); code = 1; }
  if (ch) await new Promise(r => { ch.on('exit', r); ch.kill(); setTimeout(r, 5000); }); srv.kill(); setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } process.exit(code); }, 800);
})();
