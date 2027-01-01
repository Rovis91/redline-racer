// Simulated network for test-online.js: the part of PeerJS that network.js uses, on a clock the test advances. Seeded, so a failure can be replayed.
//   net = fakeNet({ latency, jitter, loss })    one-way delay (s), extra random delay (s), share of packets lost
//   m = net.machine()                           a player's browser: m.peer(id) = new Peer(id); m.cutUntil = time its network comes back; m.close() = tab closed; m.crash() = vanishes without a word; m.unplug() = loses the signalling server, its links stay up
//   net.walled = true                           no direct link opens: both ends need the relay (m.relayed) when the connection is made
//   net.run(until, frame)                       advances the clock; frame() is called 60 times per second
// Signalling behaves like peerjs-server: an id belongs to one peer at a time, an offer to an unknown id waits 5 s before "peer-unavailable".
function fakeNet({ latency = 0.15, jitter = 0.05, loss = 0.05, seed = 1 } = {}) {
  const net = { t: 0 }, ids = new Map(), waiting = [], events = []; let order = 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const at = (t, f) => { events.push({ t, k: order++, f }); };
  const delay = () => latency + rnd() * jitter;
  const online = m => !m.dead && net.t >= m.cutUntil;
  // reliable delivery from a to b: a lost packet is sent again, a cut holds it back; in order per lane
  const reliable = (a, b, lane, f) => { if (a.dead) return; let t = Math.max(net.t, a.cutUntil, b ? b.cutUntil : 0) + delay(); while (rnd() < loss) t += 0.3; t = lane.last = Math.max(t, lane.last || 0); at(t, () => { if (!b || !b.dead) f(); }); };
  const emitter = o => { const L = {}; o.on = (e, f) => { (L[e] = L[e] || []).push(f); return o; }; o.emit = (e, x) => (L[e] || []).slice().forEach(f => f(x)); return o; };

  function conn(m, peer) {
    const c = emitter({ open: false, relayed: m.relayed, peer: peer.id, m, lane: {}, peerConnection: { remoteDescription: null, createDataChannel: () => {
      const d = c.fast = { get readyState() { return c.open ? 'open' : 'closed'; }, onmessage: null, close() { }, send(s) {
        if (typeof s !== 'string') throw new Error('text only'); const o = c.other;
        if (!online(m) || !o || rnd() < loss) return; at(net.t + delay(), () => { if (o.open && online(o.m) && o.fast && o.fast.onmessage) o.fast.onmessage({ data: s }); }); } };
      return d; } } });
    c.send = x => { if (!c.open) throw new Error('send on a closed connection'); const s = JSON.stringify(x), o = c.other; reliable(m, o.m, c.lane, () => { if (o.open) o.emit('data', JSON.parse(s)); }); };
    const shut = () => { if (c.shut) return; c.shut = true; const was = c.open; c.open = false; if (was) c.emit('close'); };
    c.close = () => { const o = c.other; if (o && !c.shut) reliable(m, o.m, c.lane, () => o.shutdown()); shut(); };
    c.shutdown = shut; peer.conns.push(c); return c;
  }
  const offer = (p, c, id) => { const q = ids.get(id); if (!q || q.destroyed) return false;
    const o = conn(q.m, q); o.other = c; c.other = o; q.emit('connection', o);
    reliable(q.m, p.m, {}, () => { c.peerConnection.remoteDescription = {}; reliable(p.m, q.m, {}, () => { if (c.shut || o.shut || net.walled && !(c.relayed && o.relayed)) return; c.open = o.open = true; o.emit('open'); c.emit('open'); }); });
    return true; };

  net.machine = () => {
    const m = { cutUntil: 0, dead: false, peers: [] };
    m.peer = id => { const lane = {}, p = emitter({ m, id: id || 'anon' + order++, open: false, destroyed: false, disconnected: false, conns: [] }); m.peers.push(p);
      p.reconnect = () => { p.disconnected = false; register(); };
      const register = () => reliable(m, null, lane, () => { if (p.destroyed || m.dead) return; const o = ids.get(p.id); // server side
        if (o && o !== p) { reliable(m, null, lane, () => { if (!p.destroyed) { p.emit('error', { type: 'unavailable-id' }); p.destroy(); } }); return; }
        ids.set(p.id, p); reliable(m, null, lane, () => { if (p.destroyed) return; p.open = true; p.emit('open', p.id); for (const w of waiting.splice(0)) if (w.id !== p.id || !offer(w.p, w.c, w.id)) waiting.push(w); }); }); register();
      p.connect = to => { const c = conn(m, p); reliable(m, null, lane, () => { if (c.shut || offer(p, c, to)) return; const w = { p, c, id: to }; waiting.push(w);
        at(net.t + 5, () => { const i = waiting.indexOf(w); if (i >= 0) { waiting.splice(i, 1); if (!p.destroyed && !m.dead) p.emit('error', { type: 'peer-unavailable', message: 'Could not connect to peer ' + to }); } }); }); return c; };
      p.destroy = () => { if (p.destroyed) return; p.destroyed = true; p.open = false; p.conns.forEach(c => c.close()); reliable(m, null, lane, () => { if (ids.get(p.id) === p) ids.delete(p.id); }); p.emit('close'); };
      return p; };
    m.unplug = () => m.peers.forEach(p => { p.disconnected = true; p.open = false; if (ids.get(p.id) === p) ids.delete(p.id); });
    m.close = () => { m.peers.forEach(p => p.destroy()); m.dead = true; };
    m.crash = () => { m.dead = true; m.peers.forEach(p => at(net.t + 60, () => { if (ids.get(p.id) === p) ids.delete(p.id); })); };
    return m;
  };
  net.run = (until, frame) => { while (net.t < until) { net.t += 1 / 60; let e; while ((e = events.filter(x => x.t <= net.t).sort((a, b) => a.t - b.t || a.k - b.k)[0])) { events.splice(events.indexOf(e), 1); e.f(); } frame(); } };
  return net;
}
module.exports = { fakeNet };
