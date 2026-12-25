// The novice: a simulated beginner, to compare two versions of a map (a wider road, a slower car), never to predict what a real player does.
// It aims for the same line as the autopilot, but reacts 0.25 s late, only knows full lock left, right or straight ahead (a keyboard), turns the wheel slower at speed, and leaves the nitro alone.
// novice(T, o) drives a standing lap then `laps` flying ones and returns, per flying lap: { done, t (s), hits (contacts with a wall), perKm, wall (s against it), off (s on the shoulder), peak (km/h) }.
// done = false: it does not finish (stuck, or slower than o.limit seconds in all): the map is not measurable this way. o.pilot = 'auto': the clean autopilot instead, same figures.
(function (G) {
  const H = 1 / 120, DELAY = 30, clamp = v => Math.max(-1, Math.min(1, v));
  G.novice = (T, { laps = 2, limit = 1200, pilot = 'novice' } = {}) => {
    const n = T.n, c = newCar(T), queue = [], auto = pilot === 'auto'; let t = 0, t0 = 0, wheel = 0, was = 0, hits = 0, wall = 0, off = 0, peak = 0;
    while (c.dist < (laps + 1) * n && t < limit) {
      let a = autopilot(c, T); a.nitro = false; const v = Math.hypot(c.vx, c.vz);
      if (!auto) { queue.push(a); a = queue.length > DELAY ? queue.shift() : { steer: 0, gas: 1, brake: 0 };
        const to = Math.abs(a.steer) < 0.2 ? 0 : Math.sign(a.steer); wheel = to ? clamp((to * wheel > 0 ? wheel : 0) + to * 12 / (1 + v / 55) * H) : 0; a = { ...a, steer: wheel }; }
      step(c, a, T, H); t += H; if (c.dist < n) { t0 = t; was = c.rub; continue; }
      if (c.rub) { wall += H; if (!was) hits++; } was = c.rub; if (Math.abs(c.d) > (T.S[c.idx].a ?? 1e9)) off += H; peak = Math.max(peak, v * 3.6);
    }
    const r = x => Math.round(x / laps * 10) / 10;
    return { done: c.dist >= (laps + 1) * n, t: r(t - t0), hits: r(hits), perKm: Math.round(hits / laps / (T.len / 1000) * 10) / 10, wall: r(wall), off: r(off), peak: Math.round(peak) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
