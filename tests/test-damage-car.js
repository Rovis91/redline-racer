// The breakable body of the 18 cars (damage-body.js): cutting, parts, frame. The picture itself is judged on captures (tools/plan.js <map> impacts).
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
globalThis.THREE = THREE; globalThis.SHAPES = globalThis.SHAPES || {};
require('../src/data/maps.js'); require('../src/render/shapes-cars.js'); require('../src/engine/destruction.js'); require('../src/engine/damage-body.js');
const { breakable, KIND, REACH, NODES, N_PARTS } = DESTRUCTION, models = [...new Set(MAPS.map(m => m.car.look.type))];
assert(models.length >= 15, 'the models of the maps are found: ' + models);
let seed = 7, deepest = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const area = g => { const p = g.attributes.position.array; let s = 0; for (let i = 0; i < p.length; i += 9) { const u = [0, 1, 2].map(k => p[i + 3 + k] - p[i + k]), v = [0, 1, 2].map(k => p[i + 6 + k] - p[i + k]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };
const without = (g, kind) => { const { position: p, dmg } = g.attributes, out = []; for (let i = 0; i < p.count; i += 3) if (dmg.array[i * 3 + 2] < kind) for (let k = 0; k < 9; k++) out.push(p.array[i * 3 + k]); return { attributes: { position: { array: out } } }; };
for (const K of models) {
  const VO = SHAPES.vehicle(K), { zones, parts, cage, weight, pose, limit } = breakable(THREE, VO), has = n => parts.some(p => p.name === n), [xr, xf, zr, zf, r, tw] = VO.wheels;
  // the same car while intact: each zone keeps its skin, to the square centimetre or so
  for (const zn in VO.zones) { const a = area(VO.zones[zn]), b = area(without(zones[zn], KIND.tray)); assert(Math.abs(a - b) < 1e-3 * a + 1e-3, K + ' ' + zn + ': skin of ' + b + ' m² instead of ' + a); }
  const total = Object.values(zones).reduce((s, g) => s + g.attributes.position.count, 0); assert(total < 16000, K + ': ' + total + ' vertices');
  // parts: bumpers on every car, sides in pairs, fixings on the part, and a bottom behind each panel (no hole once it is gone)
  for (const n of ['bumperF', 'bumperR']) assert(has(n), K + ' has no ' + n); for (const n of ['door', 'wingF', 'wingR', 'lamp', 'tail']) assert.strictEqual(has(n + 'L'), has(n + 'R'), K + ': ' + n + ' on one side only');
  const d = zones.carBody.attributes.dmg.array, kinds = {}; for (let i = 0; i < d.length; i += 9) (kinds[d[i]] = kinds[d[i]] || {})[d[i + 2]] = 1;
  for (const p of parts) { assert(p.i > 0 && p.i < N_PARTS && p.fix.length === p.str.length && p.fix.flat().every(Number.isFinite) && p.c.every(Number.isFinite), K + ' ' + p.name); if (/^(bonnet|boot|door)/.test(p.name)) assert(kinds[p.i][KIND.tray] && kinds[p.i][KIND.back], K + ' ' + p.name + ': nothing behind it'); }
  // no face enters a tyre (corners, sides and middle), on the car as built and on bodies bent at random: neither the body, nor a loose part, whatever its angle and the fixing that holds it
  { const q = new THREE.Quaternion(), at = new THREE.Vector3(), into = (x, y, z) => Math.max(...[[xr, zr], [xf, zf]].map(([wx, wz]) => Math.min(r - Math.hypot(x - wx, y - r), tw / 2 - Math.abs(Math.abs(z) - wz)))), GRID = [[0, 0], [1, 0], [0, 1], [0.5, 0.5], [0.5, 0], [0, 0.5], [0.25, 0], [0.75, 0], [0, 0.25], [0, 0.75], [0.25, 0.75], [0.75, 0.25], [0.25, 0.25], [0.5, 0.25], [0.25, 0.5]];
    const depth = ([a, b, c]) => { if (a.y > 2 * r && b.y > 2 * r && c.y > 2 * r) return -1; let d = -1; for (const [u, v] of GRID) { const w = 1 - u - v; d = Math.max(d, into(a.x * u + b.x * v + c.x * w, a.y * u + b.y * v + c.y * w, a.z * u + b.z * v + c.z * w)); } return d; };
    const faces = []; for (const zn in zones) { const P = zones[zn].attributes.position.array, D = zones[zn].attributes.dmg.array; for (let i = 0; i < P.length; i += 9) if (D[i + 2] !== KIND.tray) { const p = [0, 3, 6].map(k => new THREE.Vector3(P[i + k], P[i + k + 1], P[i + k + 2])); if (depth(p) < 0) faces.push({ part: D[i], p, w: [1, 4, 7].map(k => D[i + k]) }); } }
    const check = (d, what) => { deepest = Math.max(deepest, d); assert(d < 0.015, K + ' ' + what + ': ' + d + ' m into a tyre'); };
    for (let k = 0; k < 5; k++) { const S = cage.fresh(); for (let n = k; n--;) { const a = rnd() * 6.283, x = Math.cos(a), z = Math.sin(a); cage.push(S, x, z, x * 2 + rnd() - 0.5, z + rnd() - 0.5, 12 + rnd() * 20); while (cage.step(S, 1 / 60)); }
      const bend = (p, w) => { const o = cage.at(S, p.x, p.y, p.z, w); return new THREE.Vector3(p.x + o[0], p.y + o[1], p.z + o[2]); }; for (const f of faces) { f.b = f.p.map((p, i) => bend(p, f.w[i])); check(depth(f.b), 'bent, part ' + f.part); }
      for (const s of parts) { const own = faces.filter(f => f.part === s.i), l = s.fix.length;
        for (const h of [l - 2, l - 1]) for (let n = 1; n < l; n++) { const hold = bend(new THREE.Vector3(...s.fix[h]), weight(...s.fix[h])), max = limit(s, S, n, hold); if (!k) assert(max > 0.03, K + ' ' + s.name + ' cannot open');
          for (const a of [0.01, max * 0.47, max]) { pose(s, a, n, hold, q, at); for (const f of own) check(depth(f.b.map(p => p.clone().applyQuaternion(q).add(at))), s.name + ' held by ' + h + ', open by ' + a); } } } } }
  // the worst a frame can do: no point enters a wheel, none moves further than REACH
  const S = cage.fresh(); for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, -0.7]]) for (let k = 0; k < 4; k++) { cage.push(S, x, z, x * 2, z, 32); while (cage.step(S, 1 / 60)); }
  const gap = (x, y, z) => Math.min(...[[xr, zr], [xf, zf]].map(([wx, wz]) => Math.hypot(Math.max(0, Math.hypot(x - wx, y - r) - r), Math.max(0, Math.abs(Math.abs(z) - wz) - tw / 2)))); let most = 0;
  for (const zn in zones) { const p = zones[zn].attributes.position.array; for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i], p[i + 1], p[i + 2]], o = cage.at(S, x, y, z, zones[zn].attributes.dmg.array[i + 1]), m = Math.hypot(...o); assert(m <= REACH + 1e-6, K + ' moves by ' + m); most = Math.max(most, m); if (gap(x, y, z) > 0) assert(gap(x + o[0], y + o[1], z + o[2]) > 0, K + ': the body enters a wheel at ' + [x, y, z]); } }
  assert(most > 0.25, K + ' hardly bends: ' + most);
}
// the frame: harder hits and repeated hits bend more, on the side that is hit, for good, and it goes back to sleep
{ const { cage } = breakable(THREE, SHAPES.vehicle(MAPS.find(m => m.id === 'ville').car.look.type)), sum = S => S.s.reduce((a, v) => a + v * v, 0), run = (S, hz = 60) => { let t = 0; while (cage.step(S, 1 / hz) && t < 5) t += 1 / hz; return t; }, front = (f, n = 1, hz = 60) => { const S = cage.fresh(); while (n--) { cage.push(S, 1, 0, 2, 0, f); run(S, hz); } return S; };
  const l = [6, 10, 16, 26].map(f => sum(front(f))); assert(l.every((v, i) => !i || v > l[i - 1] * 1.3), 'force: ' + l); const n = [1, 2, 4].map(k => sum(front(12, k))); assert(n.every((v, i) => !i || v > n[i - 1]), 'repeated: ' + n);
  const S = front(20), end = k => Math.hypot(...S.s.subarray(k * 3, k * 3 + 3)); assert(end(NODES - 2) > 4 * end(1), 'the front bends, not the rear'); assert(S.u.every((v, i) => v === S.s[i]) && !cage.step(S, 1 / 60), 'asleep, bent for good');
  const T = cage.fresh(); cage.push(T, 1, 0, 2, 0, 20); assert(run(T) < 1, 'awake too long'); assert(Math.abs(sum(front(20, 1, 30)) / sum(front(20, 1, 144)) - 1) < 0.05, 'same bend at 30 and 144 Hz'); }
console.log('damage-car: ok, deepest in a tyre ' + (deepest * 1000).toFixed(1) + ' mm');
