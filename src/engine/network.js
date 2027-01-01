// Online multiplayer: peer-to-peer WebRTC via PeerJS (peerjs.min.js, signalling by PeerJS's free public server; no server of our own).
// One player is the host: their stepRace is the reference, and its states correct the same race that every guest steps by itself, with its own input applied at once. When the host is lost, another player takes over.
// API for game.js (no rendering here):
//   NET.hosting(ev) -> room code (4 letters) ; NET.joinLounge(code, ev) ; NET.closeBrowser() leaves the room. ev(m) receives:
//     { t: 'lounge', n } number of players ; { t: 'go', mapDef, diff, n } load this map, create the race (session.js: n humans, difficulty diff), then NET.ready(R)
//     { t: 'stop' } back to the room ; { t: 'errorMsg', msg } the room is lost ; { t: 'left' | 'away' | 'back', i } a player left, dropped, came back
//     { t: 'lost' } link to the host lost, the race is frozen ; { t: 'found' } it resumes, same or new host ; { t: 'host' } this player is now the host ; { t: 'guest' } no longer the host
//   NET.go(mapDef, diff)      host: launches a race for everyone, itself included; false if nobody else is there.
//   NET.ready(R)              the race is built: puts this player's car first in R.cars (R.glob keeps the order common to all).
//   NET.countdown()           seconds before the start, 0 once racing; 4 as long as someone is still loading.
//   NET.step(R, inp, dt)      in place of stepRace, host and guest alike; inp null = autopilot. NET.still: true when it did not advance.
//   NET.stop()                host: ends the race for everyone, the room stays.
//   NET.blow(R, h)            entry h of R.hits as an impact message (impacts() in sim.js). R.hits: the blows counted by the host, that the page shows; R.hitsShown: how many it has shown, set to -1 when all is to be shown again
//   To read: role ('hostRole' / 'guest' / null), code, n, self (place, 0 to 3; -1 before being admitted), racing, started, lost, still, diff (difficulty of the race), MAXJ (places in a room), LETTERS (those a code can have). ev may be replaced: a new map takes over the messages.
// freshNet(env) builds one; env = { now() s, peer(id) PeerJS Peer, hidden() tab not visible, tok identity of this player, load(ok, fail), wake() starts calling tick() }; leaves() is for a page that closes. tests/test-online.js plugs a simulated network there.
// The ?room=ABCD link opens the lounge directly (see game.js).
(function (G) {
  if (!G.stepRace) require('./sim.js');
  const PRE = 'vpr-salon-', MAXJ = 4, DT_SEND = 0.05, H = 1 / 120, V = '8.' + G.CHALLENGE_V; // V: protocol and physics; bump the first number when a message changes meaning, or when the same race no longer runs the same
  const BATCH = 0.1, MOST = 4, SAME = 0.15; // destruction: s between two messages, blows in each; s during which a car against the same thing counts once
  const COAST = 0.5, SILENT = 1.6, LOADING = 15, BACK = 30; // s: without input, the autopilot drives; without any message mid-race, the link is lost; same outside a race, where building a map blocks the page; a dropped player's car waits for them
  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', letters = () => Array.from({ length: 4 }, () => LETTERS[Math.random() * 24 | 0]).join(''); // no I or O: they are confused with 1 and 0

  // ---------- pure functions: car state and what comes from the network (never put on the race without bounding it) ----------
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : 0;
  const clean = m => m && typeof m === 'object' ? { steer: num(m.steer, -1, 1), gas: num(m.gas, 0, 1), brake: num(m.brake, 0, 1), hand: !!m.hand, nitro: !!m.nitro, back: !!m.back, rev: num(m.rev, 0, 1) } : null;
  // every number or boolean field of the car is sent, except those that game.js sets itself on each car (livery, displayed laps, manual gearbox)
  const LOCAL = new Set(['k', 'rl', 'rlT', 'bl', 'manual']), carried = v => typeof v === 'number' && isFinite(v) || typeof v === 'boolean';
  const wraps = R => ({ t: 'curState', rt: R.t, done: R.done, cars: (R.glob || R.cars).map(c => { const o = {}; for (const k in c) if (!LOCAL.has(k) && carried(c[k])) o[k] = c[k]; return o; }) });
  const isState = m => carried(m.rt) && Array.isArray(m.cars) && m.cars.length <= 8 && m.cars.every(c => c && typeof c === 'object') && Array.isArray(m.ins) && Array.isArray(m.at);
  // puts a received state on R. A field only replaces one of the same type, and what indexes a table stays inside it
  function apply(R, s) {
    R.t = num(s.rt, 0, 1e5); R.done = !!s.done;
    s.cars.forEach((o, i) => { const c = (R.glob || R.cars)[i]; if (!c) return;
      for (const k in o) if (!LOCAL.has(k) && carried(o[k]) && (c[k] === undefined || typeof c[k] === typeof o[k])) c[k] = typeof o[k] === 'number' ? num(o[k], -1e6, 1e6) : o[k];
      for (const k of ['vx', 'vz', 'vy', 'vf', 'vl']) c[k] = num(c[k], -200, 200); // m/s: loops run over the distance covered
      c.limp = num(c.limp, 0, 0.1); c.pull = num(c.pull, -0.1, 0.1);
      c.idx = num(c.idx, 0, R.T.n - 1) | 0; c.gear = num(c.gear, 0, R.T.car.ratios.length - 1) | 0; });
  }
  // Destruction. R.hits: the blows of the race, in order, counted by the host. A wall only remembers its wear, so the same list gives the same fallen walls: the list is their state. The number of a blow is its place in it.
  const SOURCES = ['wall', 'obstacle', 'vehicle'], isBlow = h => Array.isArray(h) && h.length === 16 && h.every(v => typeof v === 'number' && isFinite(v));
  const packs = (t, i, m) => [t, i, SOURCES.indexOf(m.source), m.force, m.x, m.y, m.z, m.dx, m.dz, m.car.x, m.car.z, m.car.th, m.car.vx, m.car.vz, m.car.d, m.car.idx].map(v => Math.round(v * 1e3) / 1e3 + 0); // + 0: no -0, which the network would turn into 0
  // back to a message of impacts() (sim.js); its car is where it was when hit
  const blow = (R, [, i, s, force, x, y, z, dx, dz, cx, cz, th, vx, vz, d, idx]) => { const c = R.glob[num(i, 0, R.glob.length - 1) | 0], at = num(idx, 0, R.T.n - 1) | 0;
    return { car: Object.assign(Object.create(c), { x: cx, y, z: cz, th, vx: num(vx, -200, 200), vz: num(vz, -200, 200), d, idx: at }), x, y, z, dx: num(dx, -1, 1), dz: num(dz, -1, 1), force: num(force, 0, 200), source: SOURCES[s] || 'obstacle', idx: at, side: Math.sign(d) || 1 }; };
  // the wear of a car, that of a race or of CASSE (sim.js), without what only serves to count the next blow
  const wearOf = c => { const { t, lst, lstT, ...o } = c.ca || c.light || {}; return o; }, LIMITS = { lap: [0, 99], misalign: [-0.08, 0.08], dir: [-0.2, 0.2], p: [0.5, 1], vf: [0.5, 1], grip: [0.5, 1], dead: [0, 1e5], td: [0, 999] };
  const setWear = (R, l) => { if (Array.isArray(l)) for (const e of l) { const [i, o] = Array.isArray(e) ? e : [], c = R.glob[i], K = c && (c.ca || c.light); if (K && o && typeof o === 'object') for (const k in wearOf(c)) K[k] = Array.isArray(K[k]) ? K[k].map((v, j) => num(o[k] && o[k][j], 0, 1)) : Number.isFinite(o[k]) ? num(o[k], ...LIMITS[k]) : K[k]; } };
  const turn = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); // the shortest way

  function freshNet(env) {
    const NET = { role: null, code: '', n: 1, self: -1, racing: false, started: false, lost: null, still: false, ev: null, R: null, map: '', diff: 0, MAXJ, LETTERS };
    const now = env.now, says = m => NET.ev && NET.ev(m), host = () => NET.role === 'hostRole';
    // The host's address is derived from the code and the term (number of the host: 0 = the creator). An id belongs to one peer at a time on the signalling server: two players cannot take the same term.
    let term = 0, main = null; const slot = k => PRE + NET.code + (k % MAXJ ? '-' + k % MAXJ : '');
    // seats, on the host: { tok, c: connection, in, n, tIn, at: last input, its number, when it came and at what race time, heard, ready, hid: tab hidden, gone: when the link was lost }
    let seats = [], me = null, link = null, roster = { toks: [], live: [], host: 0 }, heard = 0; // link: guest's connection to the host; roster: the last list of players received
    let g = 0, tReady = 0, tStart = 0, tHb = 0, tTick = 0, tHid = 0, missing = 0, scout = null, tScout = 0, tMain = 0, opening = 0; // g: number of the race
    const bin = []; let attempt = 0; // peers to destroy once their last messages have gone

    // ---------- connections ----------
    const send = (c, m) => { if (c && c.open) c.send(m); };
    const quick = (c, s) => { if (c && c.quick && c.quick.readyState === 'open') c.quick.send(s); };
    const text = m => JSON.stringify(m, (k, v) => typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v);
    const toAll = m => seats.forEach(s => send(s.c, m)), trash = (p, wait = 0) => { if (p) bin.push([p, now() + wait]); };
    // PeerJS's channel is reliable and ordered: it carries the events. Inputs and states go through a second one that never resends nor waits
    function wire(c, got, shut) {
      const safe = m => { if (m && typeof m === 'object') got(m); };
      c.on('open', () => { try { c.quick = c.peerConnection.createDataChannel('quick', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); // negotiated: both sides create it, nothing to exchange
        c.quick.onmessage = e => { let m = null; try { m = JSON.parse(e.data); } catch (x) { } safe(m); }; } catch (x) { } });
      c.on('data', safe); c.on('close', shut);
    }

    // ---------- host ----------
    const newSeat = tok => ({ tok, c: null, in: null, n: -1, tIn: -9, at: 0, heard: now(), ready: false, hid: false, gone: now() });
    const lounge = () => { NET.self = seats.indexOf(me); NET.n = seats.length;
      const m = { t: 'lounge', v: V, term, g: NET.racing ? g : 0, n: NET.n, toks: seats.map(s => s.tok), live: seats.map(s => s === me || !!s.c && !s.hid), here: seats.map(s => s === me || !!s.c), ok: seats.map(s => s.ready), host: NET.self }; // ok: race loaded
      seats.forEach((s, i) => send(s.c, { ...m, i })); says({ t: 'lounge', n: NET.n }); };
    const refuse = (c, msg) => { send(c, { t: 'errorMsg', msg }); trash({ destroy: () => c.close() }, 1); return null; };
    function admit(c, m) {
      if (m.v !== V) return refuse(c, 'VERSIONS DIFFÉRENTES : RECHARGEZ LA PAGE');
      if (typeof m.tok !== 'string' || !/^\w{8,40}$/.test(m.tok)) { c.close(); return null; }
      let s = seats.find(s => s.tok === m.tok); const back = !!s;
      if (s === me || s && s.c && now() - s.heard < SILENT) { c.close(); return null; } // a seat still occupied is not given to anyone else; a player coming back tries again
      if (!s && NET.racing) return refuse(c, 'COURSE EN COURS');
      if (!s && seats.length >= MAXJ) return refuse(c, 'SALON PLEIN');
      if (!s) seats.push(s = newSeat(m.tok));
      const old = s.c; Object.assign(s, { c, heard: now(), n: -1, in: null, ready: m.g === g && !!m.ready }); if (old) old.close(); if (seats.every(s => s === me || s.c)) missing = 0;
      lounge(); if (back) says({ t: 'back', i: seats.indexOf(s) });
      if (NET.racing) { if (m.g !== g) send(c, going(s)); if (NET.started) enters(s); }
      return s;
    }
    const countdown = () => NET.started ? Math.max(0, tStart + 3 - now()) : 4;
    const enters = s => { send(s.c, { t: 'start', c: countdown() }); if (NET.R) send(s.c, state(NET.R)); }; // a race already under way
    // connection received: nothing is read from it before a valid hello. held: the queue of a player who is only a candidate for now (see takeover)
    function greet(c, held) {
      let s = null, up = false; c.on('open', () => { up = true; }); trash({ destroy: () => { if (!up) env.relay(); } }, 2.5); // no direct link: the guest calls again after 4 s, and finds the relay at this end too
      wire(c, m => { if (s) { if (s.c === c) fromGuest(s, m); } else if (m.t === 'hello') { if (held && !host()) held.push(() => { if (c.open) s = admit(c, m); }); else if (host()) s = admit(c, m); else c.close(); } },
        () => { if (s && s.c === c) drops(s); });
    }
    function fromGuest(s, m) {
      s.heard = now();
      if (m.t === 'in') { if (carried(m.n) && m.n > s.n) { s.n = m.n; s.in = clean(m.i); s.tIn = now(); s.at = NET.R ? NET.R.t : 0; } }
      else if (m.t === 'ready' && m.g === g) { s.ready = true; lounge(); if (NET.started) enters(s); }
      else if (m.t === 'hb') { if (s.hid !== !!m.hid) { s.hid = !!m.hid; lounge(); } }
      else if (m.t === 'bye') drops(s, true);
    }
    function drops(s, bye) { // link lost, or player gone for good (bye): in a race the car goes to the autopilot, and waits for its player
      const i = seats.indexOf(s), c = s.c; s.c = null; s.in = null; s.gone = now(); if (c) c.close(); if (i < 0) return;
      if (bye) s.tok = ''; else missing = now();
      if (!NET.racing) seats.splice(i, 1); lounge(); says({ t: bye || !NET.racing ? 'left' : 'away', i });
    }
    function serves(p) { // the peer that holds the room's address
      main = p; p.on('connection', c => greet(c)); // (signalling lost: tick reconnects; the race itself does not need it)
      return p;
    }
    const going = s => ({ t: 'go', mapDef: NET.map, diff: NET.diff, g, n: seats.length, i: seats.indexOf(s) });
    function go(mapDef, diff) {
      if (!host()) return false; const live = seats.filter(s => s === me || s.c); if (live.length < 2) return false;
      seats = live; missing = 0; g++; Object.assign(NET, { racing: true, started: false, map: mapDef, diff, R: null }); last = null; whole = { hits: [], dmg: [] }; /* a host that gives way before its race is built receives them too */ fresh = false;
      seats.forEach(s => { s.ready = false; s.in = null; send(s.c, going(s)); }); lounge(); says(going(me)); return true;
    }
    function stop() { if (!host() || !NET.racing) return; Object.assign(NET, { racing: false, started: false, R: null }); seats = seats.filter(s => s === me || s.c); toAll({ t: 'stop' }); lounge(); } // the lounge stays, and reopens for late arrivals
    function hostTick(t) {
      const playing = NET.racing && NET.started;
      for (const s of seats.slice()) {
        if (s.c && t - s.heard > (playing && s.ready ? SILENT : LOADING)) drops(s);
        if (s !== me && !s.c && s.tok && t - s.gone > BACK) { s.tok = ''; lounge(); } }
      // everyone has loaded: a hidden tab does not finish loading, it is not waited for
      if (NET.racing && !NET.started && me.ready && (t - tReady > 20 || seats.every(s => s.ready || s.hid || !s.c && (!s.tok || t - s.gone > 5)))) { NET.started = true; tStart = t; toAll({ t: 'start', c: 3 }); }
      // the page draws nothing while hidden, so the race would stop for everyone: another player takes over, if someone is driving or ready to
      if (NET.racing && env.hidden()) { tHid = tHid || t; if (t - tHid > 2 && seats.some(s => s.c && !s.hid && (playing && me.ready ? t - s.tIn < 4 : s.ready))) cedes(term + 1); } else tHid = 0;
      if (!host()) return;
      if ((main.disconnected || main.destroyed) && t - tMain > 3) { tMain = t; missing = missing || t; if (main.destroyed) serves(env.peer(slot(term))); else main.reconnect(); }
      // someone dropped: perhaps the network cut is on this side, and the others already have a new host. Look for them at the other addresses, for as long as they keep this player's seat
      if (missing && t - missing < BACK + 10 && t - tScout > 4) { tScout = t; trash(scout); const p = scout = env.peer(); p.on('open', () => { if (scout === p) for (let k = 1; k < MAXJ; k++) call(p, term + k, term + 1); }); }
    }
    // the host hands over: to = the term everyone goes to
    function cedes(to) {
      roster = { toks: seats.map(s => s.tok), live: seats.map(s => s !== me && !!s.c && !s.hid), ok: seats.map(s => s.ready), host: NET.self };
      toAll({ t: 'cede', to }); trash(main, 0.5); trash(scout); main = scout = null; seats = []; NET.role = 'guest'; loses(true);
    }

    // ---------- guest ----------
    const hello = () => ({ t: 'hello', v: V, tok: env.tok, g: NET.racing ? g : 0, ready: !!NET.R });
    // calls the host of term k; the first who answers with a term of at least min becomes the host. Coming back, it must also know this player's token: anyone can hold an address
    // shortcut: everyone in a room receives the tokens (the next host needs them), so a player could take the car of one who dropped; to revisit if rooms are ever open to strangers
    function call(p, k, min) {
      const L = NET.lost, c = p.connect(slot(k), { reliable: true }); if (!c) return; if (L) L.calls.push(c);
      c.on('open', () => send(c, hello()));
      wire(c, m => {
        if (c === link) { fromHost(m); return; } if (NET.lost !== L || !L && p !== scout) return;
        if (m.t === 'lounge' && m.v === V && carried(m.term) && m.term >= min && (L && L.join || Array.isArray(m.toks) && m.toks.includes(env.tok))) { if (L && L.claim) { L.alive = now(); tries(); } else adopts(c, p, m); } else if (L && m.t === 'errorMsg') fails(m.msg); else if (L && m.t === 'lounge' && m.v !== V) fails('VERSIONS DIFFÉRENTES : RECHARGEZ LA PAGE');
      }, () => { c.gone = true; if (c === link) loses(); });
    }
    function adopts(c, p, m) {
      const L = NET.lost, was = host();
      if (was) { toAll({ t: 'cede', to: m.term }); trash(main, 0.5); seats = []; } else if (main !== p) trash(main);
      if (scout !== p) trash(scout); if (L) L.calls.forEach(o => { if (o !== c) o.close(); });
      main = p; scout = null; link = c; term = num(m.term, 0, 1e6) | 0; heard = now(); off = null; newest = -1; missing = 0; NET.role = 'guest'; NET.lost = null;
      if (was) says({ t: 'guest' }); else if (!L.join) says({ t: 'found' }); fromHost(m); if (NET.R) send(c, { t: 'ready', g }); // loaded since the hello
    }
    function fromHost(m) {
      heard = now();
      if (m.t === 'curState') { if (NET.racing && m.g === g && isState(m) && m.rt > newest) { newest = m.rt; last = m; fresh = true; } }
      else if (m.t === 'lounge') {
        if (!Array.isArray(m.toks) || !Array.isArray(m.live) || !m.toks.length || m.toks.length > MAXJ) return;
        const was = roster.here; roster = m; if (NET.racing && m.g !== g) ends();
        if (NET.racing && was && Array.isArray(m.here)) m.here.forEach((h, i) => { if (h !== was[i] && i !== NET.self && i < MAXJ) says({ t: h ? 'back' : m.toks[i] ? 'away' : 'left', i }); });
        if (!NET.racing) { NET.n = m.toks.length; NET.self = num(m.i, 0, NET.n - 1) | 0; } says({ t: 'lounge', n: NET.n }); }
      else if (m.t === 'go') { g = num(m.g, 0, 1e6); last = null; whole = { hits: [], dmg: [] }; fresh = false; newest = -1; NET.n = num(m.n, 1, MAXJ) | 0; NET.self = num(m.i, 0, NET.n - 1) | 0; Object.assign(NET, { racing: true, started: false, R: null, map: m.mapDef, diff: num(m.diff, 0, 9) | 0 }); says({ t: 'go', mapDef: NET.map, diff: NET.diff, n: NET.n }); }
      else if (m.t === 'start') { if (NET.racing && !NET.started) { NET.started = true; tStart = now() + num(m.c, 0, 3) - 3; } }
      else if (m.t === 'full') { if (NET.R) setFull(NET.R, m); else whole = { ...whole, ...m }; }
      else if (m.t === 'hits') { const o = NET.R || whole; if (o && Array.isArray(o.hits) && Array.isArray(m.l) && m.n === o.hits.length) o.hits.push(...m.l.filter(isBlow)); if (NET.R) setWear(NET.R, m.dmg); else if (o && Array.isArray(o.dmg) && Array.isArray(m.dmg)) o.dmg.push(...m.dmg); } // another length: the whole list is on its way
      else if (m.t === 'stop') { if (NET.racing) ends(); }
      else if (m.t === 'cede') { const other = m.to > term + 1; if (other) term = num(m.to, 1, 1e6) - 1; loses(true); NET.lost.rank += other ? 1 : 0; } // other: a host already sits there, it is only to be joined
      else if (m.t === 'errorMsg') fails(m.msg);
    }
    const ends = () => { Object.assign(NET, { racing: false, started: false, R: null }); says({ t: 'stop' }); };
    const fails = msg => { closeBrowser(); says({ t: 'errorMsg', msg: String(msg).slice(0, 60) }); };

    // ---------- link lost: find the host again, or replace it ----------
    // lost = { t0, dead: the host said it was leaving, join: first connection, rank: how many players come before this one to replace the host, peer, calls, claim: this try holds the next address, tTry, tOpen, alive, rival: when they were last noticed, held }
    function loses(dead = false) {
      if (NET.role !== 'guest' || NET.lost) return; if (link) { const c = link; link = null; c.close(); }
      const ok = roster.ok || [], order = roster.live.map((l, i) => i).filter(i => i !== roster.host && roster.live[i]).sort((i, j) => !!ok[j] - !!ok[i]), rank = order.indexOf(NET.self);
      NET.lost = { t0: now(), dead, rank: rank < 0 ? order.length : rank, calls: [], tTry: 0, tOpen: 0, alive: -99, rival: -99 }; says({ t: 'lost' }); tries();
    }
    // s: 8 the old host answered, leave it time to be joined; 4 someone else has just taken the address; 3 per player who comes before
    const claims = (L, t) => !L.join && !env.hidden() && t - L.alive > 8 && t - L.rival > 4 && t - L.t0 >= L.rank * 3;
    const holds = c => !c.gone && c.peerConnection && c.peerConnection.remoteDescription, answered = L => L.calls.some(holds); // someone holds this address and replied, even if the direct link is not up yet
    function tries() {
      const L = NET.lost, t = now(); trash(L.peer); L.calls = []; L.held = []; L.tTry = t; L.tOpen = 0; L.claim = claims(L, t);
      const p = L.peer = env.peer(L.claim ? slot(term + 1) : undefined), mine = () => NET.lost === L && L.peer === p;
      p.on('open', () => { if (!mine()) return; L.tOpen = L.online = now();
        if (L.join) for (let k = 0; k < MAXJ; k++) { if (!L.relay || k === L.at) call(p, k, 0); } else { // (at: the address that answered, the only one worth places on the relay)
        if (!L.dead) call(p, term, term); if (!L.claim) call(p, term + 1, term); } });
      if (L.claim) p.on('connection', c => greet(c, L.held));
      p.on('error', e => { if (mine() && e.type === 'unavailable-id') { L.rival = now(); L.tTry = -99; } });
    }
    function lostTick(t) {
      const L = NET.lost, a = answered(L), wait = L.tOpen && t - L.tOpen; L.met = L.met || a; if (a && !L.claim && !L.relay && L.tOpen && t - L.tOpen > 4) { L.relay = true; L.at = L.calls.findIndex(holds); env.relay(); tries(); return; } // met: the host has answered at least once; a direct link can then take a while
      if (t - L.t0 > (L.join ? L.met ? 15 : 7 : BACK)) { fails((L.join ? L.met : a) ? 'CONNEXION IMPOSSIBLE : ESSAYEZ UN AUTRE RÉSEAU' : !L.online ? 'RÉSEAU INDISPONIBLE' : L.join ? 'SALON INTROUVABLE' : 'CONNEXION PERDUE'); return; }
      if (L.join) { if (t - L.tTry > 0.5 && L.calls.some(c => c.gone)) tries(); return; } // turned away: the host has not yet noticed that this player had left
      if (L.claim && L.tOpen) { if (a) { L.alive = t; tries(); } else if (L.dead || wait > 1.2) takesOver(); } // having obtained the address proves this player is online: if the old host does not answer, it is the one that is gone
      else if (a ? t - L.tTry > 10 : t - L.tTry > 4 || claims(L, t) && !L.claim || L.tOpen && t - L.tTry > 0.5 && L.calls.every(c => c.gone)) tries();
    }
    function takesOver() { // resumes from the last state received; the others' cars are on the autopilot until they are back
      const L = NET.lost, t = now(); NET.lost = null; NET.role = 'hostRole'; term++; trash(main); main = L.peer;
      if (NET.racing) { seats = Array.from({ length: NET.n }, (_, i) => newSeat(String(roster.toks[i] || ''))); me = seats[NET.self]; } else seats = [me = newSeat(env.tok)];
      me.tok = env.tok; me.ready = !!NET.R; tReady = t; missing = t; tScout = t; tHid = 0; if (NET.R) rewinds(NET.R); // still loading: ready() does it
      says({ t: 'host' }); lounge(); L.held.forEach(f => f());
    }

    // ---------- the race ----------
    // off: this player's race clock = number of its step × H + off. Set so that an input reaches the host when the host's race is at that time: the guest is ahead by the length of the trip.
    let last = null, whole = null, newest = -1, fresh = false, step = 0, off = null, tIn = 0, tEnv = 0, tFull = 0, tHit = 0; const log = new Array(256);
    const full = R => ({ t: 'full', headEl: R.headEl, moT: R.moT || 0, laps: R.glob.map(c => [c.rl, c.rlT, c.bl]), mo: R.mo ? Array.from(R.mo, v => String.fromCharCode(Math.round(v * 127))).join('') : '' }); // what the state of the cars leaves out: elimination lap, laps timed (see frame in game.js), drying line (7 bits per band)
    const state = R => ({ ...full(R), hits: R.hits, dmg: R.glob.map((c, i) => [i, wearOf(c)]) }); // for a player who enters: the destruction too
    // late: a race just built takes the laps of the host as they are; afterwards only the times of the laps both have counted
    const setFull = (R, m, late) => { R.headEl = num(m.headEl, 0, 99); if (Array.isArray(m.laps)) R.glob.forEach((c, i) => { const l = m.laps[i]; if (Array.isArray(l) && (late || l[0] === c.rl)) { c.rl = num(l[0], 0, 99); c.rlT = num(l[1], 0, 1e6); c.bl = num(l[2], 0, 1e6); } }); R.moT = num(m.moT, 0, 1); setWear(R, m.dmg);
      if (Array.isArray(m.hits)) { const l = m.hits.filter(isBlow); if (R.hits.some((h, i) => String(h) !== String(l[i]))) R.hitsShown = -1; R.hits = l; } // this player knew blows that the new host never received: everything is played again from the host's list
      if (R.mo && typeof m.mo === 'string' && m.mo.length === R.mo.length) for (let i = 0; i < R.mo.length; i++) R.mo[i] = Math.min(1, m.mo.charCodeAt(i) / 127); };
    const rewinds = R => { if (last) { apply(R, last); R.gap = R.glob.map(() => [0, 0, 0]); } last = null; fresh = false; // (an old state must not serve twice)
      R.when = []; R.glob.forEach((c, i) => { const K = c.ca || c.light; if (!K) return; K.t = -1; if (K.dead && !c.out) c.out = K.dead; for (const h of R.hits) if (h[1] === i) K.t = R.when[i * 3 + h[2]] = h[0]; }); }; // that state may be older than the last blows received: they are not counted twice
    function ready(R) {
      R.glob = R.cars.slice(); R.seat = [NET.self, ...R.glob.slice(0, R.h).map((_, i) => i).filter(i => i !== NET.self)]; R.cars = [...R.seat.map(i => R.glob[i]), ...R.glob.slice(R.h)];
      R.gap = R.glob.map(() => [0, 0, 0]); NET.R = R; off = null; NET.still = false; Object.assign(R, { hits: [], hitsShown: 0, pend: [], told: [], when: [] }); if (whole) setFull(R, whole, true); whole = null;
      if (host()) { rewinds(R); me.ready = true; tReady = now(); lounge(); if (NET.started) toAll(state(R)); } else send(link, { t: 'ready', g });
    }
    const drivers = (R, inp) => R.seat.map(i => i === NET.self ? inp : host() ? (s => s && now() - s.tIn < COAST ? s.in : null)(seats[i]) : last ? clean(last.ins[i]) : null);
    function steps(R, inp, dt) {
      if (R !== NET.R || !NET.racing) { NET.still = true; return; }
      R.follows = !host(); if (host()) hostStep(R, inp, dt); else guestStep(R, inp, dt);
    }
    function hostStep(R, inp, dt) {
      const t = now(); NET.still = false; const ins = drivers(R, inp), v = R.glob.map(c => [c.vx, c.vz]); G.stepRace(R, ins, dt); counts(R, v, t);
      if (t - tEnv < DT_SEND) return; tEnv = t;
      const s = text({ ...wraps(R), g, ins: R.glob.slice(0, R.h).map((_, i) => ins[R.seat.indexOf(i)]), at: seats.map(s => [s.n, s.at]) }); seats.forEach(x => quick(x.c, s));
      if (t - tFull > 2) { tFull = t; toAll(full(R)); }
    }
    // pend: blows of the host not sent yet; when: the last one of each car against each kind of thing; told: the last wear sent of each car
    // One message per BATCH at most, with the strongest blows, those against a wall first (two cars that touch only bend their bodies): the others are dropped for everyone, host included. The wear of the cars is a state, nothing of it is lost
    function counts(R, v, t) {
      R.glob.forEach((c, i) => { for (const m of G.impacts(c, R.T, ...v[i])) { if (m.force <= 3) continue; R.sore = true; const k = i * 3 + SOURCES.indexOf(m.source); if (R.t - R.when[k] < SAME) continue; R.when[k] = R.t; R.pend.push(packs(R.t, i, m)); } });
      if (!R.sore || t - tHit < BATCH) return; R.sore = false;
      const l = R.pend.splice(0).sort((a, b) => (a[2] === 2) - (b[2] === 2) || b[3] - a[3]).slice(0, MOST), dmg = R.glob.map((c, i) => [i, wearOf(c)]).filter(([i, o]) => { const s = JSON.stringify(o), was = R.told[i]; R.told[i] = s; return s !== was; }), n = R.hits.length;
      if (l.length || dmg.length) { tHit = t; R.hits.push(...l); toAll({ t: 'hits', n, l, dmg }); }
    }
    // The guest steps the whole race itself. A state from the host: we go back to it, replay our inputs up to our clock, and the difference on screen fades in a tenth of a second.
    // All the cars are stepped, not only its own: shown at the time they were received, the others would be 10 to 20 m behind the place where they touch.
    function guestStep(R, inp, dt) {
      const t = now(), s = last; NET.still = !!NET.lost || !fresh && R.t > (s ? s.rt : 0) + 1; if (NET.still) return; // host silent: wait for it
      R.pend.length = 0;
      const n = step++; log[n & 255] = inp; if (t - tIn > 0.015) { tIn = t; quick(link, text({ t: 'in', n, i: inp })); }
      const seen = R.glob.map(c => [c.x, c.z, c.th]); R.cars[0].manual = false; // the host shifts gears for everyone
      const redo = i => G.stepRace(R, drivers(R, i), dt); let jump = false;
      if (fresh) {
        fresh = false; const a = Array.isArray(s.at[NET.self]) ? s.at[NET.self] : []; let mine = Math.max(R.t + H, s.rt);
        if (carried(a[0]) && carried(a[1]) && a[0] >= 0) { const o = a[1] - a[0] * H; off = off === null || Math.abs(o - off) > 0.25 ? o : off + (o - off) * 0.05; } // filtered: the jitter of the network must not move the car
        if (off !== null) mine = step * H + off;
        const m = Math.round(num((mine - s.rt) / H, 0, 120)), mo = R.mo; apply(R, s);
        R.mo = null; for (let k = m; k > 0; k--) { if (k === 1) R.mo = mo; redo(log[(step - k) & 255]); } R.mo = mo; // only the last step dries the road: the others have already done it
        jump = true;
      } else { R.glob.forEach((c, i) => { const e = R.gap[i]; c.x -= e[0]; c.z -= e[1]; c.th -= e[2]; }); redo(inp); }
      const k = Math.exp(-12 * dt);
      R.glob.forEach((c, i) => { const e = R.gap[i];
        if (jump) { const q = seen[i]; e[0] = q[0] - c.x; e[1] = q[1] - c.z; e[2] = turn(q[2] - c.th); if (Math.hypot(e[0], e[1]) > 15) e.fill(0); } else for (let j = 0; j < 3; j++) e[j] *= k;
        c.x += e[0]; c.z += e[1]; c.th += e[2];
        const h = s && s.cars[i]; if (h) { c.ending = num(h.ending, 0, 1e6); c.out = num(h.out, 0, 1e6); c.pos = num(h.pos, 1, 8); } }); // finishes and places: only the host decides
      if (s) R.done = !!s.done;
    }

    // ---------- opening, closing, clock ----------
    function begins(ev, role, code) { closeBrowser(); const e = ++attempt; Object.assign(NET, { ev, role, code }); tTick = heard = now(); return f => env.load(() => { if (attempt === e) { f(); env.wake(); } }, () => { if (attempt === e) fails('RÉSEAU INDISPONIBLE'); }); } // e: the lounge may have been left during the download
    function hosting(ev, tried = 0) {
      const load = begins(ev, 'hostRole', letters()); seats = [me = newSeat(env.tok)]; NET.self = 0; term = 0;
      load(() => { const p = serves(env.peer(slot(0))); let open = false; opening = now(); p.on('open', () => { open = true; opening = 0; });
        p.on('error', e => { if (open || main !== p || !host()) return; if (e.type === 'unavailable-id' && tried < 5) hosting(ev, tried + 1); else fails('RÉSEAU INDISPONIBLE'); }); }); // code already taken: another one
      return NET.code;
    }
    function joinLounge(code, ev) {
      const load = begins(ev, 'guest', String(code).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)); term = 0; // the room may have changed hosts: every address is called
      load(() => { NET.lost = { join: true, t0: now(), calls: [], alive: -99, rival: -99, rank: 0 }; tries(); });
    }
    function closeBrowser() {
      attempt++; leaves(); send(link, { t: 'bye' });
      trash(main, 0.5); trash(scout); if (NET.lost) trash(NET.lost.peer);
      Object.assign(NET, { role: null, n: 1, self: -1, racing: false, started: false, lost: null, R: null }); seats = []; main = scout = link = me = last = whole = null; g = missing = opening = 0;
    }
    const leaves = () => { if (host()) toAll({ t: 'cede', to: term + 1 }); }; // the page is closing
    // called 10 times per second (once in a hidden tab); returns false when there is nothing left to do
    function tick() {
      const t = now(), slept = t - tTick; tTick = t;
      for (let i = bin.length; i--;) if (bin[i][1] <= t) bin.splice(i, 1)[0][0].destroy();
      if (!NET.role) return bin.length > 0;
      if (slept > 1.5) { heard += slept; seats.forEach(s => { s.heard += slept; s.gone += slept; }); if (NET.lost) NET.lost.t0 += slept; } // this page was blocked (map being built): the others' messages are waiting, they were not silent
      if (t - tHb > 0.5) { tHb = t; const hb = { t: 'hb', hid: env.hidden() }; toAll(hb); send(link, hb); }
      if (NET.lost) { if (NET.lost.peer) lostTick(t); }
      else if (host()) { if (opening && t - opening > 7) fails('RÉSEAU INDISPONIBLE'); else if (main) hostTick(t); }
      else if (link && t - heard > (NET.racing && NET.started && NET.R ? SILENT : LOADING)) loses();
      return true;
    }
    return Object.assign(NET, { hosting, joinLounge, closeBrowser, go, stop, ready, countdown, step: steps, tick, leaves, blow });
  }

  // the page's own: PeerJS (downloaded at the first room, not at game start: 26 kB and its evaluation skipped for anyone playing alone), a timer that also runs in a hidden tab
  // RELAY: carries the messages when two players cannot reach each other directly (PeerJS's own relays are gone): the author's coturn server, shared with their game Canton. host: 'name:port'; empty: direct links only.
  // shortcut: a static site cannot hide this password, so anyone could use it: the limits set on the server protect it; to replace by short-lived ones if it is abused
  const RELAY = { host: 'srv705363.hstgr.cloud:3478', username: 'canton', credential: 'aa1fc220b28d74c34b9dfc8ae99f184b' };
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }; // one object for every Peer, which reads it at each new connection: relay() serves the next ones
  let pjs = null, timer = 0;
  const env = {
    now: () => performance.now() / 1000, hidden: () => document.hidden, peer: id => new Peer(id, { config: ICE }),
    relay: () => { if (RELAY.host && ICE.iceServers.length < 2) ICE.iceServers.push({ urls: ['turn:' + RELAY.host, 'turn:' + RELAY.host + '?transport=tcp'], username: RELAY.username, credential: RELAY.credential }); }, // only once a direct link has failed: a browser takes places on the relay for every connection, even one that does without
    load: (ok, fail) => (pjs || (pjs = new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = yes; s.onerror = no; document.head.appendChild(s); }))).then(ok, () => { pjs = null; fail(); }),
    wake: () => { timer = timer || setInterval(() => { if (!G.NET.tick()) { clearInterval(timer); timer = 0; } }, 100); },
  };
  G.NET = Object.assign(freshNet(env), { wraps, apply, clean });
  G.freshNet = freshNet;
  if (typeof document !== 'undefined') {
    // identity of this player, handed from a page to its reload and to nothing else: taken at load, put back on leaving (a duplicated tab copies sessionStorage and must not claim the same car)
    try { env.tok = sessionStorage.getItem('vpr.nettok'); sessionStorage.removeItem('vpr.nettok'); } catch (e) { }
    env.tok = env.tok || Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    addEventListener('pagehide', () => { if (G.NET.role) { try { sessionStorage.setItem('vpr.nettok', env.tok); } catch (e) { } G.NET.leaves(); } }); // no farewell from a guest: its car waits for it
  }
})(typeof window !== 'undefined' ? window : globalThis);
