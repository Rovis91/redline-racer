// "steam", called by scenery-steam.js: what the passing car sets off, one strong moment per sector, each once per lap, ahead of the car and never at a braking point.
// Grand Station: the pigeons of the hall and the whistle of the departure. Tea Highlands: cranes on their way over the Himalaya. Spiral Loop: prayer papers thrown at the temple gate, the long horns. Gorge: parakeets out of the banyan, the train calls from the high viaduct. Bazaar: cannons of coloured powder. Iron Works: a furnace is tapped. Last lap: fireworks.
// Returns a tick(dt, car). Nothing is drawn while nothing happens.
(window.STEAM = window.STEAM || {}).events = ({ h, S, N, at, hsh }) => {
  const { THREE, M } = h, D = new THREE.Object3D(), C = new THREE.Color(), TICK = [], fwd = (a, b) => (a - b + N) % N, any = l => l[Math.random() * l.length | 0], jit = a => (Math.random() - 0.5) * a;
  const snd = (label, p, vol, r) => { if (window.SOUND && SOUND.brief) SOUND.brief(label, p, vol, r); };
  // a point beside the road: metres from the line, metres from the axis (+ = right), metres above the road
  const pt = (m, off = 0, up = 0) => { const s = S[at(m)]; return { x: s.x - s.tz * off, y: s.y + up, z: s.z + s.tx * off, tx: s.tx, tz: s.tz }; };
  // e.t: seconds since the car entered [from, to) metres, on a lap that ok(car) accepts; -1 while it waits. go: called once, on entry
  const event = (from, to, go, run, ok = () => true) => { const a = at(from), n = fwd(at(to), a), e = { t: -1, lap: -1 }; TICK.push((dt, car) => { const lap = Math.floor((car.dist || 0) / N), inside = fwd(car.idx, a) < n; if (e.t < 0 && inside && e.lap !== lap && ok(car)) { e.t = 0; e.lap = lap; go(car); } else if (e.t >= 0) { e.t += dt; if (!inside) e.t = -1; } if (e.t >= 0 && run) run(e.t, dt, car); }); };
  const last = car => { const n = h.lapCount(); return n > 1 && Math.floor((car.dist || 0) / N) >= n - 1; };

  // ---------- birds and papers: a pool each, one draw pass each ----------
  const pool = (geo, max, step) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), max), l = []; m.frustumCulled = false; m.userData.dyn = 1; m.visible = false; for (let i = 0; i < max; i++) m.setColorAt(i, C.set(0xffffff)); h.scene.add(m);
    TICK.push(dt => { if (!l.length) return; for (let i = l.length; i--;) if ((l[i].life -= dt) < 0) l.splice(i, 1); l.forEach((q, i) => { step(q, dt); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, C.set(q.c)); }); m.count = l.length; m.visible = l.length > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
    return q => { if (l.length < max) l.push(q); }; };
  // a bird: a thin body along +X and two bent wings; the beat is the height of the whole, from wings up to wings down
  const BIRD = (() => { const g = new THREE.BufferGeometry(), T = [[0.5, 0, 0], [-0.45, 0, 0.09], [-0.45, 0, -0.09]]; for (const s of [-1, 1]) T.push([0.2, 0, 0], [-0.2, 0, 0], [0, 0.3, 0.45 * s], [-0.2, 0, 0], [-0.24, 0.24, 0.9 * s], [0, 0.3, 0.45 * s]); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flat(), 3)); g.computeVertexNormals(); return g; })();
  const bird = pool(BIRD, 90, (q, dt) => { q.a += dt * q.beat; q.vy += (q.lift - q.vy) * Math.min(1, dt); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; D.position.set(q.x, q.y, q.z); D.rotation.set(0, Math.atan2(-q.vz, q.vx), 0); D.scale.set(q.s, q.s * (0.3 + 1.7 * Math.sin(q.a)), q.s); });
  const paper = pool(new THREE.PlaneGeometry(0.6, 0.6), 220, (q, dt) => { const k = Math.exp(-1.4 * dt); q.a += dt * q.beat; q.vx *= k; q.vz *= k; q.vy = (q.vy + 1.6) * k - 1.6; q.x += (q.vx + Math.sin(q.a)) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(q.a * 0.8)) * dt; D.position.set(q.x, q.y, q.z); D.rotation.set(q.a, q.a * 0.7, 0); D.scale.setScalar(Math.min(1, q.life)); });

  // ---------- powder and sparks: clouds made at the first frame, the engine has no puffs yet while the scenery is built ----------
  const HOLI = [[0.93, 0.13, 0.45], [1, 0.62, 0.05], [0.1, 0.62, 0.75], [0.5, 0.2, 0.75]], FIRE = [[1, 0.72, 0.25], [1, 0.3, 0.3], [0.45, 0.95, 0.6]]; let powder, stars, sparks;
  const cannon = (m, sd, k) => { const p = pt(m, sd * (S[at(m)].w + 1.5), 1.2), f = powder[k % HOLI.length]; for (let i = 0; i < 34; i++) { const u = 1 + Math.random() * 6; f.emit(p.x + jit(1), p.y, p.z + jit(1), p.tz * sd * u * 0.8 + p.tx * 6 + jit(5), 4 + Math.random() * 8, -p.tx * sd * u * 0.8 + p.tz * 6 + jit(5)); } snd('burstSteam', p, 1.4, 120); };
  const rocket = (p, k) => { const f = stars[k % FIRE.length]; for (let i = 0; i < 100; i++) { const a = Math.random() * 6.283, c = Math.random() * 2 - 1, r = Math.sqrt(1 - c * c), v = 30 + jit(7); f.emit(p.x, p.y, p.z, Math.cos(a) * r * v, c * v - 1, Math.sin(a) * r * v); } snd('burstSteam', p, 1.6, 320); };
  const ahead = (car, d) => (car.idx / N * LEN + d) % LEN, LEN = h.T.len;

  // Grand Station: the flock leaves the platforms on both sides and climbs in front of the arch; each side crosses over the road (seen from the back a bird is but a line)
  const flock = (n, m, off, c, o) => { for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, p = pt(m + jit(o.along), sd * (off + jit(5)), o.up + jit(o.dy)), v = o.v + jit(o.v * 0.4), w = -sd * o.wide * (0.4 + Math.random() * 0.6); bird({ ...p, vx: p.tx * v - p.tz * w, vy: o.vy + jit(o.vy * 0.6), vz: p.tz * v + p.tx * w, lift: o.lift, a: Math.random() * 6, beat: o.beat * (0.85 + Math.random() * 0.3), s: o.s * (0.85 + Math.random() * 0.3), c: any(c), life: o.life }); } };
  event(20, 330, () => snd('whistleSteam', pt(90, 8, 3), 1.6, 260)); event(125, 330, () => { snd('wings', pt(130), 1.6, 220); flock(44, 200, 9, [0x8c8f98, 0x6c707a, 0xc9c6c0], { along: 40, up: 2, dy: 2, v: 12, wide: 9, vy: 3, lift: 2.6, beat: 24, s: 1.9, life: 6 }); if (window.SOUND && SOUND.cheers) SOUND.cheers(); });
  // Tea Highlands: a V of cranes, flying the way of the road, slower than the car
  event(560, 1000, () => { const p = pt(715, 0, 15), q = pt(860), l = Math.hypot(q.x - p.x, q.z - p.z), dx = (q.x - p.x) / l, dz = (q.z - p.z) / l; for (let i = 0; i < 21; i++) { const r = Math.ceil(i / 2) * 3.8, s = i % 2 ? 1 : -1; bird({ x: p.x - dx * r - dz * s * r * 0.8, y: p.y + 0.6 * hsh(i, 2), z: p.z - dz * r + dx * s * r * 0.8, vx: dx * 24, vy: 0, vz: dz * 24, lift: 0.8, a: i * 0.5, beat: 7, s: 4.2, c: i % 5 ? 0x6d7480 : 0x3a3d46, life: 11 }); } snd('gull', p, 1, 260); });
  // Spiral Loop: papers of five colours thrown from the gate, and again on the way out of the loop; the horns answer from the monastery
  const FIVE = [0x2f62b8, 0xf3efe4, 0xc8322c, 0x2f8a4c, 0xe8b52c], throwing = m => () => { snd('hornSteam', pt(m, 20, 12), 1.8, 420); for (let i = 0; i < 200; i++) { const p = pt(m + jit(70), jit(22), 4 + Math.random() * 9); paper({ ...p, vx: jit(9), vy: 1 + Math.random() * 5, vz: jit(9), a: Math.random() * 6, beat: 4 + Math.random() * 5, c: FIVE[i % 5], life: 5 + Math.random() * 3 }); } };
  event(1010, 1400, throwing(1150)); event(2210, 2560, throwing(2380));
  // Gorge: parakeets cross out of the banyan; the train calls from the high viaduct
  event(2640, 2830, () => { snd('wings', pt(2735), 1.6, 220); flock(46, 2722, 12, [0x3fae3a, 0x57c23c, 0x2c8f45, 0xe0c02c], { along: 40, up: 5, dy: 4, v: 20, wide: 11, vy: 1, lift: 1.2, beat: 30, s: 1.9, life: 6 }); });
  event(2850, 3200, () => snd('whistleSteam', pt(3032, 0, 24), 2.2, 420));
  // Bazaar: a cannon every 24 m, always the same distance ahead of the car
  let shot = 0; event(3830, 4330, car => { shot = Math.ceil(ahead(car, 90) / 24) * 24; if (window.SOUND && SOUND.cheers) SOUND.cheers(true); }, (t, dt, car) => { for (; shot < ahead(car, 90) && shot < 4390; shot += 24) cannon(shot, shot / 24 % 2 ? 1 : -1, shot / 24); });
  // Iron Works: the furnace on the left is tapped as the car comes up, a sheet of sparks over the road edge
  event(4490, 4660, () => snd('furnaceSteam', pt(4606, -20, 4), 2, 300), (t, dt) => { if (t > 3) return; for (let i = 0; i < dt * 420; i++) { const p = pt(4606 + jit(12), -S[at(4606)].w - 9, 3), u = Math.random(); sparks.emit(p.x, p.y, p.z, -p.tz * 9 * u + jit(5), 9 + Math.random() * 13, p.tx * 9 * u + jit(5)); } });
  // last lap: fireworks over the works and the station, up to the line and after it
  let due = 0, shell = 0; event(4400, 5110, () => { due = 0; }, (t, dt, car) => { if ((due -= dt) < 0) { due = 0.38; const p = pt(ahead(car, 230), any([-1, 1]) * (14 + Math.random() * 34), 40 + Math.random() * 20); rocket(p, shell++); } }, last);
  event(0, 420, () => { due = 0; }, (t, dt) => { if (t < 12 && (due -= dt) < 0) { due = 0.45; rocket(pt(300 + jit(120), any([-1, 1]) * (14 + Math.random() * 30), 36 + Math.random() * 18), shell++); } }, car => h.lapCount() > 0 && car.dist >= h.lapCount() * N);

  return (dt, car) => { if (!car) return; if (!powder) { powder = HOLI.map(c => h.softPuffs(200, c, 0.6, 2.2, 1.5, 1.2, 12)); stars = FIRE.map(c => h.softPuffs(300, c, 1, 1.5, 1, 1)); sparks = h.softPuffs(700, [1, 0.6, 0.14], 1, 1.3, 0.5, 0.32); }
    if (!(dt > 0)) return; for (const f of TICK) f(dt, car); for (const f of [...powder, ...stars, sparks]) f.step(dt); };
};
