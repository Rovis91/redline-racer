// Online play over a simulated network (fake-peers.js): 150 ms one way, 50 ms jitter, 5 % loss, cuts. Each player is a real network.js + a real race; only the page and PeerJS are replaced.
// SEED=7 node test-online.js: another draw of delays and losses.
const assert = require('assert'), { fakeNet } = require('./fake-peers.js');
const THREE = require('../vendor/three/three.module.js'); require('../src/engine/sim.js'); require('../src/engine/network.js');
const H = 1 / 120; let T = buildTrack(THREE, MAP_DEF); // the track of the rooms opened from now on

// a room of n players on one network. Each: { m: its browser, NET, R: its race, on: racing, inp: its driving (null = autopilot), log: messages for the player }
function room(n, seed = +process.env.SEED || 1) {
  const net = fakeNet({ seed }), P = [];
  const player = tok => { const p = { m: net.machine(), log: [], R: null, on: false, inp: null, hidden: false, slow: 0, laps: 3 };
    p.NET = freshNet({ now: () => net.t, peer: id => p.m.peer(id), hidden: () => p.hidden, tok, load: f => f(), wake() { }, relay() { p.m.relayed = true; } });
    p.ev = e => { p.log.push({ ...e, at: net.t }); // what game.js does
      if (e.t === 'go') { p.R = null; p.on = false; p.build = { t: net.t + p.slow, n: e.n }; }
      if (e.t === 'stop') { p.R = null; p.on = false; p.build = null; } };
    return p; };
  let k = 0;
  const frame = () => { k++; for (const p of P) { if (p.m.dead) continue; if (k % 6 === 0) p.NET.tick(); if (p.hidden) continue;
    if (p.build && net.t >= p.build.t) { p.R = newRace(T, p.laps, AI_LVL.slice(0, 4 - p.build.n), 0, { light: true, ...w.opt, humans: p.build.n }); p.build = null; p.NET.ready(p.R); }
    if (p.R && !p.NET.countdown()) { p.on = true; for (let i = 0; i < 2; i++) p.NET.step(p.R, typeof p.inp === 'function' ? p.inp(p.R.cars[0]) : p.inp, H); } }
    if (w.each) w.each(); };
  const w = { net, P, wait: s => net.run(net.t + s, frame), until: (f, max, what) => { const t0 = net.t; while (!f()) { if (net.t - t0 > max) assert.fail(`${what}: not after ${max} s (${JSON.stringify(P.map(p => [p.NET.role, p.NET.self, !!p.NET.lost, p.R && +p.R.t.toFixed(1), p.log.slice(-3)]))})`); w.wait(1 / 60); } return net.t - t0; },
    add: tok => { const p = player(tok); P.push(p); return p; }, seen: (p, t) => p.log.filter(e => e.t === t).length };
  const a = w.add('joueur00'); a.NET.hosting(a.ev); w.wait(1.5);
  for (let i = 1; i < n; i++) { const p = w.add('joueur0' + i); p.NET.joinLounge(a.NET.code, p.ev); w.until(() => p.NET.self === i, 6, 'joining'); }
  w.wait(1);
  return w;
}
const race = (w, t = 0) => { const h = w.P.find(p => p.NET.role === 'hostRole'); assert(h.NET.go('ville', 1)); w.until(() => w.P.every(p => p.m.dead || !p.NET.role || p.on), 30, 'start'); if (t) w.wait(t); return h; };
const hosts = w => w.P.filter(p => !p.m.dead && p.NET.role === 'hostRole'), order = R => raceOrder(R).map(c => R.glob.indexOf(c)).join(''), drives = c => autopilot(c, T);

{ // shared start: nobody leaves before the slowest has loaded; then everyone within the length of a trip
  for (const seed of [undefined, 34]) { const w = room(3, seed); assert.deepStrictEqual(w.P.map(p => p.NET.n), [3, 3, 3]); w.P[2].slow = 4; const t0 = w.net.t, begun = new Map(); w.each = () => w.P.forEach(p => { if (p.on && !begun.has(p)) begun.set(p, w.net.t); });
  race(w); const ts = [...begun.values()]; assert(Math.min(...ts) > t0 + 7 && Math.max(...ts) - Math.min(...ts) < 0.7, 'start: ' + ts.map(t => (t - t0).toFixed(2)));
  // the host does not wait forever: 20 s, then the late one joins the running race
  w.P[2].slow = 25; w.P[0].NET.go('ville', 1); w.until(() => w.P[0].on && w.P[1].on && w.P[0].R.t > 0, 26, 'start without the late one'); w.until(() => w.P[2].on && w.P[2].R.t > 1, 12, 'late one joins');
  w.wait(2); assert(Math.abs(w.P[2].R.t - w.P[0].R.t) < 0.7, 'the late one is in the same race');
  } // (34: a state of the first race still unread when the second is launched)
  console.log('OK  online: start when everyone is ready, a late player joins the running race');
}

{ // the relay: taken at both ends once the direct link has failed, never otherwise
  const w = room(2); assert(w.P.every(p => !p.m.relayed), 'direct link: no place taken on the relay'); w.net.walled = true;
  const c = w.add('joueur02'); c.NET.joinLounge(w.P[0].NET.code, c.ev); const s = w.until(() => c.NET.self === 2, 12, 'joining through the relay'); assert(w.P[0].m.relayed && c.m.relayed && !w.P[1].m.relayed);
  race(w, 3); assert(Math.abs(c.R.t - w.P[0].R.t) < 0.7, 'same race');
  console.log(`OK  online: no direct link, joined through the relay after ${s.toFixed(1)} s; a direct one leaves it alone`);
}

{ // a whole race on a bad network, one guest cut off for 5 s: same ranking everywhere; the steering answers at once
  const w = room(3), [a, b, c] = w.P; w.P.forEach(p => { p.laps = 1; p.inp = drives; }); race(w, 8);
  // steering: on the next step, although the host is 150 ms away
  { const th = b.R.cars[0].th, st = b.R.cars[0].steer; b.inp = { steer: 1, gas: 1, brake: 0, hand: false }; w.wait(1 / 60); const s1 = b.R.cars[0].steer; assert(s1 > st + 0.01, `steering on the next frame: ${st} then ${s1}`); w.wait(0.1); assert(Math.abs(b.R.cars[0].th - th) > 0.002, 'the car turns'); b.inp = drives; }
  // smooth: the displayed car never jumps, and stays close to where the host has it
  { let jump = 0, prev = null; w.each = () => { const c = b.R.cars[0]; if (prev) jump = Math.max(jump, Math.hypot(c.x - prev[0], c.z - prev[1]) - Math.hypot(c.vx, c.vz) / 60); prev = [c.x, c.z]; }; w.wait(6); w.each = null; assert(jump < 0.6, 'displayed car jumps by ' + jump.toFixed(2) + ' m'); }
  const at = c.NET.self, dist = c.R.cars[0].dist; c.m.cutUntil = w.net.t + 5; w.wait(3);
  assert(c.NET.lost && w.seen(c, 'lost') === 1, 'the guest is told its link is down'); assert(w.seen(a, 'away') === 1 && w.seen(b, 'away') === 1, 'the others too'); assert(a.R.glob[at].dist > dist + 40, 'its car goes on, on the autopilot');
  w.wait(2); const back = w.until(() => !c.NET.lost, 6, 'reconnection'); assert.strictEqual(c.NET.self, at, 'same seat'); w.wait(1); assert(!hosts(w)[1] && a.NET.role === 'hostRole', 'a single host');
  const gas = a.R.glob[at].dist; w.wait(1); assert(Math.abs(c.R.cars[0].dist - a.R.glob[at].dist) < 40 && a.R.glob[at].dist > gas, 'back in its car');
  w.until(() => a.R.done, 120, 'finish'); w.wait(1); assert.deepStrictEqual(w.P.map(p => p.R.done && order(p.R)), Array(3).fill(order(a.R)), 'ranking');
  for (const p of w.P) assert.deepStrictEqual(p.R.glob.map(c => c.ending.toFixed(3)), a.R.glob.map(c => c.ending.toFixed(3)), 'finish times');
  a.NET.stop(); w.wait(2); assert([b, c].every(p => !p.NET.racing && !p.R), 'back to the room');
  console.log(`OK  online: race at 150 ms, 50 ms jitter, 5 % loss, 5 s cut (back ${back.toFixed(1)} s after it); same ranking everywhere, steering at once`);
}

{ // trucks: a guest meets them where the host has them, over a bad network and through a change of host, and drives around them; same finish for everyone
  const city = T; T = buildTrack(THREE, MAPS.find(M => M.id === 'paris')); const w = room(3), [a, b, c] = w.P; w.P.forEach(p => { p.laps = 1; p.inp = c => autopilot(c, T, 1, traffic(T, p.R.t)); }); race(w, 6);
  let far = 0, pairs = 0; const near = (p, q) => { if (!p.R || !q.R || p.m.dead || q.m.dead || p.NET.lost || q.NET.lost || Math.abs(p.R.t - q.R.t) > 0.5) return; const at = traffic(T, p.R.t).map(k => [k.x, k.z]), v = T.trucks[0].v; pairs++; traffic(T, q.R.t).forEach((k, i) => { far = Math.max(far, Math.hypot(k.x - at[i][0], k.z - at[i][1]) - v * Math.abs(p.R.t - q.R.t)); }); };
  w.each = () => { near(a, b); near(b, c); }; w.wait(20); a.NET.leaves(); a.m.close(); w.until(() => hosts(w).length === 1 && [b, c].every(p => !p.NET.lost), 6, 'takeover'); const h = hosts(w)[0]; w.until(() => h.R.done, 120, 'finish'); w.wait(1);
  assert(pairs > 500 && far < 1, `trucks ${far.toFixed(2)} m apart from one player to the other (${pairs})`); assert.deepStrictEqual([b, c].map(p => p.R.done && order(p.R)), Array(2).fill(order(h.R)), 'ranking'); assert.deepStrictEqual(b.R.glob.map(c => c.ending.toFixed(3)), c.R.glob.map(c => c.ending.toFixed(3)), 'finish times'); T = city;
  console.log('OK  online: the same trucks for everyone, through a change of host');
}

// the host leaves mid-race with three guests: resumed in under 5 s, positions and laps kept, one host. Tab closed, then vanished without a word
for (const how of ['close', 'crash']) {
  const w = room(4), a = w.P[0]; w.P.forEach(p => { p.inp = drives; }); race(w, 12); const before = a.R.glob.map(c => c.dist), t = a.R.t, left = w.net.t;
  if (how === 'close') a.NET.leaves(); a.m[how]();
  const rest = w.P.slice(1); w.wait(0.3); const s = 0.3 + w.until(() => hosts(w).length === 1 && rest.every(p => !p.NET.lost && !p.NET.still), 6, 'takeover'); assert(s < 5, how + ': resumed after ' + s);
  const h = hosts(w)[0]; assert.strictEqual(h, w.P[1], 'the next one in the order'); assert(h.R.t > t - 1 && h.R.t < t + s + 0.5, 'race time kept');
  h.R.glob.forEach((c, i) => assert(c.dist > before[i] - 45 && c.dist < before[i] + 60 * (s + 1) && c.lap === Math.max(1, Math.floor(c.dist / T.n) + 1), 'position kept, car ' + i));
  w.wait(3); assert.strictEqual(hosts(w).length, 1); const d = h.R.glob.map(c => c.dist); w.wait(1); h.R.glob.forEach((c, i) => assert(c.dist > d[i] + 5, 'every car drives on, car ' + i)); rest.forEach(p => assert(Math.abs(p.R.t - h.R.t) < 0.7, 'same race'));
  if (how === 'close') { // and the new one leaves in turn; then the first comes back with its token, in its own car
    h.NET.leaves(); h.m.close(); w.wait(0.3); w.until(() => hosts(w)[0] === w.P[2] && !w.P[3].NET.lost, 5, 'second takeover');
    const z = w.add('joueur00'); z.inp = drives; z.NET.joinLounge(a.NET.code, z.ev); w.until(() => z.on && z.R && z.R.t > t, 8, 'the first host is back'); assert.strictEqual(z.NET.self, 0); w.wait(1); assert(Math.abs(z.R.cars[0].dist - hosts(w)[0].R.glob[0].dist) < 40, 'in its car'); }
  console.log(`OK  online: host gone (${how}), race resumed after ${s.toFixed(1)} s by the next player`);
}

{ // the host's own network is cut for 8 s: the others go on without it; when it returns there is one host, and it drives its car again
  for (const n of [2, 3]) { const w = room(n), a = w.P[0]; w.P.forEach(p => { p.inp = drives; }); race(w, 6); a.m.cutUntil = w.net.t + 8; w.wait(7); assert.strictEqual(w.P[1].NET.role, 'hostRole');
    w.until(() => hosts(w).length === 1 && w.P.every(p => !p.NET.lost && !p.NET.still), 12, 'one host again'); w.wait(8); assert.deepStrictEqual(w.P.map(p => p.NET.role), ['guest', 'hostRole', 'guest'].slice(0, n)); assert.strictEqual(a.NET.self, 0); w.P.forEach(p => assert(Math.abs(p.R.t - w.P[1].R.t) < 0.7)); }
  console.log('OK  online: host cut off, then back: a single host');
}

{ // the host hides its tab: another takes over. It shows it again: back in its car
  const w = room(3), a = w.P[0]; w.P.forEach(p => { p.inp = drives; }); race(w, 6); a.hidden = true; w.until(() => hosts(w)[0] === w.P[1] && w.P.every(p => !p.NET.lost), 6, 'handover'); const t = w.P[1].R.t;
  w.wait(2); assert(w.P[1].R.t > t + 1.5); assert.deepStrictEqual(hosts(w), [w.P[1]]); a.hidden = false; w.wait(2); assert(Math.abs(a.R.t - w.P[1].R.t) < 0.7, 'the old host follows');
  // handed over again and again, the race never goes back in time: 1 hides, 0 and 2 vanish, 1 shows its tab and takes over a second time
  { w.wait(10); const b = w.P[1], t = b.R.t; b.hidden = true; w.until(() => hosts(w)[0] === a && w.P.every(p => !p.NET.lost), 6, 'handed back'); const v = a.R.t; b.hidden = false; w.wait(1); a.hidden = true; w.until(() => hosts(w)[0] === b, 8, 'third handover'); assert(b.R.t > t - 1 && b.R.t > v - 1, `race time ${t} then ${b.R.t}`); w.wait(3); a.hidden = false; w.wait(1); }
  // a silent player (frozen page) does not keep its foot down: autopilot after 0.5 s
  const i = w.P[2].NET.self; w.P[2].inp = { steer: 1, gas: 1, brake: 0, hand: false }; w.wait(0.7); w.P[2].hidden = true; const c = w.P[1].R.glob[i], d = c.dist; w.wait(12); assert(c.dist > d + 100, 'the autopilot drives the car of a frozen page');
  console.log('OK  online: host tab hidden, another player takes over; frozen guest on the autopilot');
}

{ // the next player in line has not finished loading when the host leaves: a player who has goes first, and without one the race waits, then resumes where it was
  const gone = a => { a.NET.leaves(); a.m.close(); }, one = w => w.until(() => hosts(w).length === 1 && w.P.every(p => p.m.dead || !p.NET.lost), 6, 'takeover');
  const slow = (w, k) => { w.P[k].slow = 40; w.P.forEach(p => { p.inp = drives; }); w.P[0].NET.go('ville', 1); w.until(() => w.P[0].R && w.P[0].R.t > 6, 40, 'start without the late one'); };
  { const w = room(3), [a, b, c] = w.P; slow(w, 1); const t = a.R.t; gone(a); w.wait(0.3); one(w); assert(hosts(w)[0] === c, 'the player who has loaded takes over'); w.wait(1); assert(c.R.t > t, 'and the race goes on');
    w.until(() => b.on, 30, 'the late one joins'); w.wait(2); assert(Math.abs(b.R.t - c.R.t) < 0.7 && c.R.t > t + 5, `the same race: ${b.R.t}, ${c.R.t}`); }
  { const w = room(2), [a, b] = w.P; slow(w, 1); const t = a.R.t, d = a.R.glob.map(c => c.dist); gone(a); w.until(() => b.on, 30, 'the slow heir has loaded'); w.wait(0.5); assert(b.R.t > t - 1 && b.R.glob.every((c, i) => c.dist > d[i] - 45), `slow heir: race time ${t} then ${b.R.t}`); }
  for (const seed of [undefined, 32]) { const w = room(3, seed), [a, b, c] = w.P; c.slow = 30; slow(w, 1); const t = a.R.t; gone(a); w.wait(0.3); one(w); assert(hosts(w)[0] === b); w.until(() => c.on, 20, 'c has loaded'); w.wait(1); assert(c.NET.still, 'c waits for b'); b.hidden = true; w.until(() => hosts(w)[0] === c, 6, 'the heir hides its tab while loading'); w.wait(1); assert(c.R.t > t && c.R.t < t + 4, `race time ${t} then ${c.R.t}`); }
  // the same with a player who reloads the page; laps already timed come back with it
  for (const n of [2, 3]) { const w = room(n), [a, b, c] = w.P; w.P.forEach(p => { p.inp = drives; }); race(w, 8); w.P.forEach(p => p.R.glob.forEach((c, i) => { c.rl = 1; c.rlT = 5 + i; c.bl = 4 + i; })); w.wait(3);
    b.m.close(); w.wait(0.2); w.P.splice(1, 1); const z = w.add('joueur01'); z.slow = 12; z.inp = drives; z.NET.joinLounge(a.NET.code, z.ev); w.until(() => z.build, 6, 'the reloaded page is back'); w.wait(3);
    const t = a.R.t; gone(a); w.wait(0.3); one(w); assert(hosts(w)[0] === (c || z), 'heir'); if (c) { w.wait(1); assert(c.R.t > t); }
    w.until(() => z.on, 20, 'loaded'); w.wait(0.5); assert(z.R.t > t - 1, `reloading heir: race time ${t} then ${z.R.t}`); assert.deepStrictEqual(z.R.glob.map(c => [c.rl, c.rlT, c.bl]), z.R.glob.map((c, i) => [1, 5 + i, 4 + i]), 'laps'); }
  console.log('OK  online: heir still loading or reloading its page: the race resumes where it was');
}

{ // a page that comes back at once, before the host has noticed that it left; and a player gone for good is not looked for without end
  const w = room(2), [a, b] = w.P; race(w, 3); b.m.crash(); const z = w.add('joueur01'); z.NET.joinLounge(a.NET.code, z.ev); w.until(() => z.on, 7, 'quick return'); assert.strictEqual(z.NET.self, 1);
  z.m.crash(); w.wait(60); const n = a.m.peers.length; w.wait(40); assert.strictEqual(a.m.peers.length, n, 'still searching');
  console.log('OK  online: immediate return; the search for a lost player ends');
}

{ // before the race: host lost while maps are loading, then in the room; refusals; a cut of more than 30 s
  let w = room(3); w.P[1].slow = w.P[2].slow = 3; w.P[0].NET.go('ville', 1); w.wait(1); w.P[0].NET.leaves(); w.P[0].m.close(); w.until(() => w.P[1].on && w.P[2].on && w.P[2].R.t > 1, 20, 'start under the new host'); assert.strictEqual(hosts(w).length, 1);
  w = room(3); w.P[0].slow = 1e9; w.P[0].NET.go('ville', 1); w.wait(1); w.P[0].hidden = true; w.until(() => w.P[1].on && w.P[2].on, 20, 'start although the host hid its tab while loading'); assert.deepStrictEqual(hosts(w), [w.P[1]]);
  w = room(3); w.P[0].NET.closeBrowser(); w.wait(3); assert.deepStrictEqual(w.P.map(p => [p.NET.role, p.NET.n]), [[null, 1], ['hostRole', 2], ['guest', 2]], 'the room survives its host');
  const late = w.add('joueur09'); late.NET.joinLounge(w.P[1].NET.code, late.ev); w.until(() => late.NET.self === 2, 6, 'the code still works'); late.NET.closeBrowser(); w.wait(1); assert.strictEqual(w.P[1].NET.n, 2);
  race(w, 1); const z = w.add('joueur08'); z.NET.joinLounge(w.P[1].NET.code, z.ev); w.wait(3); assert.strictEqual(z.log.at(-1).msg, 'COURSE EN COURS');
  const y = w.add('joueur07'); y.NET.joinLounge('ZZZZ', y.ev); w.wait(11); assert.strictEqual(y.log.at(-1).msg, 'SALON INTROUVABLE'); y.m.cutUntil = w.net.t + 99; y.NET.joinLounge('ZZZZ', y.ev); w.wait(11); assert.strictEqual(y.log.at(-1).msg, 'RÉSEAU INDISPONIBLE');
  { const v = room(2), q = v.add('joueur06'), peer = q.m.peer; q.m.peer = id => { const p = peer(id), to = p.connect; p.connect = k => { const c = to(k); Object.defineProperty(c.peerConnection, 'remoteDescription', { get: () => c.answer, set: d => { c.answer = d; c.shut = true; } }); return c; }; return p; }; // the host answers, but no direct link opens
    q.NET.joinLounge(v.P[0].NET.code, q.ev); v.wait(12); assert.strictEqual(q.NET.role, 'guest', 'a host that answered is given more time'); v.wait(6); assert.strictEqual(q.log.at(-1).msg, 'CONNEXION IMPOSSIBLE : ESSAYEZ UN AUTRE RÉSEAU'); }
  w.P[2].m.cutUntil = w.net.t + 45; w.wait(40); assert.strictEqual(w.P[2].NET.role, null, 'gives up after 30 s'); assert.deepStrictEqual(hosts(w), [w.P[1]]); assert(w.P[1].R.t > 40, 'the others finish their race');
  w = room(3); race(w, 2); w.P[0].m.unplug(); w.wait(5); w.P[2].m.cutUntil = w.net.t + 4; w.wait(4); w.until(() => !w.P[2].NET.lost, 8, 'a guest returns to a host that had lost the signalling server'); w.wait(1); assert.deepStrictEqual(hosts(w), [w.P[0]]); assert.strictEqual(w.P[2].NET.self, 2);
  console.log('OK  online: host lost before the start and in the room, refusals, cut of more than 30 s');
}

{ // drag start: each player's own revs, the same launch for the host and the guest
  const w = room(2), [a, b] = w.P; w.opt = { launch: true }; a.inp = c => ({ ...drives(c), rev: 0.2 }); b.inp = c => ({ ...drives(c), rev: 0.8 }); race(w, 1.2); const go = p => p.R.glob.map(c => +c.go.toFixed(2));
  assert.deepStrictEqual(go(a), go(b)); assert(go(a)[b.NET.self] > go(a)[a.NET.self] + 10, 'launches: ' + go(a));
  console.log('OK  online: drag start, each with their own revs');
}

{ // back on track: the host does it; the guest sees it at once, without a jump back
  const w = room(2), [a, b] = w.P; w.P.forEach(p => { p.inp = drives; }); race(w, 8); const i = b.NET.self, h = a.R.glob[i], g = b.R.cars[0]; h.nitro = 0.8; w.wait(0.5);
  b.inp = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, back: true }; w.wait(0.6); assert(g.helped && Math.hypot(g.vx, g.vz) < 8, 'the guest is put back at once'); w.wait(0.5); assert(h.helped && h.nitro <= 0.45 && Math.hypot(h.vx, h.vz) < 8, 'the host has done it');
  b.inp = { ...b.inp, back: false }; w.wait(1); assert(Math.abs(g.dist - h.dist) < 4 && Math.abs(g.nitro - h.nitro) < 0.02, `same place, one return: ${g.dist} / ${h.dist}`);
  console.log('OK  online: a guest put back on the track, by the host');
}

{ // destruction: the host counts the blows and the wear, everyone has the same, through a host change, a cut, a reload; a guest does not count a blow twice while it replays its steps
  const mad = k => (p => c => ({ ...autopilot(c, T), gas: 1, brake: 0, steer: Math.sin(p.R.t * (0.5 + k * 0.13)) * 0.8 })), wear = R => R.glob.map(c => { const { t, lst, lstT, lap, z0, ...o } = c.ca || c.light; return JSON.parse(JSON.stringify(o)); });
  const same = (w, what) => { w.P.forEach(p => { p.inp = drives; }); w.wait(2.5); const l = w.P.filter(p => !p.m.dead), h = hosts(w)[0]; assert(h.R.hits.length > 5 && l.length > 1); for (const p of l) { assert.deepStrictEqual(p.R.hits, h.R.hits, what + ': blows of player ' + p.NET.self); assert.deepStrictEqual(wear(p.R), wear(h.R), what + ': wear'); } return h; };
  for (const opt of [{ elim: true }, { broken: true }]) { const w = room(4), [a, b, c, d] = w.P; w.opt = opt; w.P.forEach((p, i) => { p.inp = mad(i)(p); }); race(w, 20); const n = a.R.hits.length; assert(n > 5, 'blows: ' + n); a.NET.leaves(); a.m.close(); w.wait(0.3); w.until(() => hosts(w).length === 1 && [b, c, d].every(p => !p.NET.lost), 6, 'takeover'); d.m.cutUntil = w.net.t + 4; w.wait(6);
    const z = w.add('joueur00'); z.slow = 3; z.inp = mad(0)(z); z.NET.joinLounge(a.NET.code, z.ev); w.until(() => z.on, 12, 'back'); assert(z.R.hits.length >= n, 'the whole list on arrival'); w.wait(4); const h = same(w, JSON.stringify(opt)); assert(h === b && h.R.hits.length > n, 'the new host counts on'); assert(w.P.slice(1).every(p => p.R.follows === (p !== h)), 'and it alone');
    const K = h.R.glob.map(c => c.ca || c.light); assert(K.some(k => Math.max(...k.z) > 0.1)); if (opt.elim) assert(h.R.glob.some(c => c.limp > 0.002), 'light damage online'); for (const p of w.P.slice(1)) assert(p.R.glob.every((c, i) => Math.abs((c.limp || 0) - (h.R.glob[i].limp || 0)) < 1e-4)); }
  // the only heir is still loading when the host leaves, for the first time or after a reload: the walls stay down
  for (const reload of [false, true]) { const w = room(2), [a, b] = w.P; w.P.forEach((p, i) => { p.inp = mad(i)(p); }); let z = b; if (reload) { race(w, 25); b.m.close(); w.wait(0.2); z = w.add('joueur01'); z.slow = 9; z.NET.joinLounge(a.NET.code, z.ev); w.until(() => z.build, 6, 'reload'); w.wait(4); } else { b.slow = 60; a.NET.go('ville', 1); w.until(() => a.R && a.R.t > 25, 60, 'start'); }
    z.inp = drives; const l = a.R.hits.slice(), k = wear(a.R); assert(l.length > 3); a.inp = drives; a.NET.leaves(); a.m.close(); w.until(() => z.on, 40, 'loaded'); w.wait(0.2); const n = z.R.hits.length; assert(n >= l.length - 2 && n > 3 && l.slice(0, n).every((h, i) => String(h) === String(z.R.hits[i]) || i >= l.length - 2), `heir still loading, reload ${reload}: ${n} of ${l.length} blows`); assert(Math.max(...wear(z.R).flatMap(o => o.z)) >= Math.max(...k.flatMap(o => o.z)) - 0.1, 'and the wear'); }
  // a host that hid its tab before its map was built, and takes over again once it is
  { const w = room(2), [a, b] = w.P; a.slow = 45; b.inp = mad(3)(b); a.NET.go('ville', 1); w.wait(1); a.hidden = true; w.until(() => b.on, 25, 'start under the other'); a.hidden = false; w.wait(25); const l = b.R.hits.length; assert(l > 3 && !a.R, 'blows: ' + l); b.NET.leaves(); b.m.close(); w.until(() => a.on, 45, 'loaded'); assert(a.R.hits.length >= l - 2, `host again: ${a.R.hits.length} of ${l} blows`); }
  // a guest that knew blows the new host never got takes the host's list and shows everything again; a rematch starts from nothing
  { const w = room(3), [a, b, c] = w.P; w.P.forEach((p, i) => { p.inp = mad(i)(p); }); race(w, 15); const more = c.R.hits[0].slice(); more[0] = 99; c.R.hits.push(more); c.R.hitsShown = c.R.hits.length; const next = b.R.hits[0].slice(); next[0] = b.R.t + 2; next[1] = 3; b.R.hits.push(next); a.NET.leaves(); a.m.close(); w.wait(0.3); w.until(() => hosts(w).length === 1 && !c.NET.lost, 6, 'takeover'); w.wait(1); assert.strictEqual(c.R.hitsShown, -1, 'played again'); assert.strictEqual(b.R.hitsShown, 0); assert(b.R.glob[3].light.t >= next[0], 'a blow already received is not counted again by the race that starts again before it'); same(w, 'after a different list');
    b.NET.go('ville', 1); w.until(() => [b, c].every(p => p.on && p.R.t < 3), 20, 'rematch'); for (const p of [b, c]) assert(!p.R.hits.length && p.R.glob.every(c => !c.limp && c.light.z.every(v => !v)), 'repaired'); }
  // a pile-up: every car hits three things at every step. 10 messages of 4 blows per second at most, walls first, and still the same list
  { const w = room(2); w.opt = { broken: true }; race(w, 1); w.P[0].m.peers.forEach(p => p.conns.forEach(q => q.open && q.send({ t: 'hits', n: 0, l: [], dmg: [[0, {}], [1, { vf: 0, grip: 'a' }]] }))); w.wait(1); const c = w.P[1].R.glob; assert(c[0].ca.vf === 1 && c[1].ca.vf === 0.5 && c[1].ca.grip === 1, 'CASSE: malformed wear'); }
  { const w = room(3), real = globalThis.impacts; race(w, 1); globalThis.impacts = (c, T) => ['vehicle', 'wall', 'obstacle'].map((source, k) => ({ car: c, x: c.x, y: c.y, z: c.z, dx: 1, dz: 0, force: 30 - k, source, idx: c.idx, side: 1 })); const n = w.P[0].R.hits.length; w.wait(5); globalThis.impacts = real; const l = w.P[0].R.hits.slice(n); assert(l.length > 100 && l.length <= 204, 'blows in 5 s: ' + l.length); assert(l.every(h => h[2] !== 2), 'the walls first'); w.wait(1.5); w.P.forEach(p => assert.deepStrictEqual(p.R.hits, w.P[0].R.hits)); }
  console.log('OK  online: same blows and same wear for everyone after a host change, a cut and a reload; pile-up under the limit');
}

{ // what strangers send never breaks the race
  const w = room(2), [a, b] = w.P; race(w, 2); const R = b.R, bad = { t: 'curState', rt: 9, cars: [{ idx: 1e9, gear: -5, x: 'a', mo: 3, T: 1, th: null }, null], ins: [], at: [] };
  NET.apply(R, { ...bad, cars: [bad.cars[0]] }); assert(R.glob[0].idx === T.n - 1 && R.glob[0].gear === 0 && typeof R.glob[0].x === 'number' && typeof R.glob[0].th === 'number');
  NET.apply(R, { ...bad, cars: [{ vx: 1e15, vz: -1e308, x: 1e300 }] }); assert(Math.hypot(R.glob[0].vx, R.glob[0].vz) < 300 && R.glob[0].x <= 1e6, 'speeds bounded');
  { const f = R.glob[1], n = R.hits.length, k = b.NET.blow(R, [0, 99, 7, 1e9, 1, 1, 1, 5, 5, 1, 1, 1, 1e9, 1, 1, 1e9]); assert(k.idx === T.n - 1 && k.source === 'obstacle' && k.force === 200 && k.car.vx === 200 && Object.getPrototypeOf(k.car) === R.glob.at(-1)); a.NET.R.told = []; for (const x of [null, [1, null], [9, {}], [1, { z: 'a', lap: NaN, z0: [9, -9] }]]) { w.P[0].m.peers.forEach(p => p.conns.forEach(q => q.open && q.send({ t: 'hits', n: R.hits.length, l: [x, [1, 2]], dmg: [x] }))); } w.wait(1); assert(R.hits.length === n && f.light.z.every(v => v >= 0 && v <= 1) && f.light.lap >= 0, 'destruction bounded'); }
  const s = w.net.machine().peer(); w.wait(1); const k = s.connect('vpr-salon-' + a.NET.code); k.on('open', () => { for (const m of [null, 5, { t: 'in', n: 1e308, i: {} }, { t: 'hello' }, { t: 'hello', v: 'x', tok: {} }, { t: 'cede', to: 9 }, { t: 'go' }]) k.open && k.send(m); });
  // squatting the next address does not take the room away from a host that has lost someone
  { const q = w.net.machine().peer('vpr-salon-' + a.NET.code + '-1'); q.on('connection', k => k.on('data', m => k.send({ t: 'lounge', v: m.v, term: 1, g: 0, n: 1, i: 0, toks: ['x'], live: [true], host: 0 }))); b.m.crash(); w.wait(12); assert.strictEqual(a.NET.role, 'hostRole', 'a stranger does not become the host'); }
  assert.strictEqual(a.NET.n, 2);
  console.log('OK  online: malformed messages ignored');
}
