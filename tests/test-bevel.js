// node tests/test-bevel.js — th.bevel: a bevelled box stays inside the box it replaces, is closed and faces outwards, and keeps its texture density
const assert = require('assert'); globalThis.window = globalThis; globalThis.THREE = require('../vendor/three/three.module.js'); require('../src/render/shapes.js');
const g = SHAPES.boxMesh(4, 2, 6), b = SHAPES.bevelBox(g, 1, 2), p = b.attributes.position, n = b.attributes.normal, u = b.attributes.uv; let vol = 0; const edges = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
for (let i = 0; i < p.count; i += 3) { const [A, B, C] = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, i + k)), w = B.clone().sub(A).cross(C.clone().sub(A)); vol += A.dot(w) / 6;
  assert(w.normalize().dot(new THREE.Vector3().fromBufferAttribute(n, i)) > 0.99, 'normal of triangle ' + i / 3); for (let k = 0; k < 3; k++) { const e = [key(i + k), key(i + (k + 1) % 3)].sort().join('|'); edges.set(e, (edges.get(e) || 0) + 1); } }
assert(vol > 46.5 && vol < 48 && [...edges.values()].every(c => c === 2), 'closed volume, a little smaller than the box: ' + vol);
for (let i = 0; i < p.count; i++) { assert(Math.abs(p.getX(i)) <= 2 && Math.abs(p.getY(i)) <= 1 && Math.abs(p.getZ(i)) <= 3 && u.getX(i) >= 0 && u.getX(i) <= 1 && u.getY(i) >= 0 && u.getY(i) <= 1); if (n.getZ(i) === 1) assert(Math.abs(u.getX(i) - (p.getX(i) + 2) / 4) < 1e-6, 'texture of the front face'); }
const c = b.attributes.color.array; assert(Math.min(...c) >= 0.67 && Math.max(...c) <= 1.09 && SHAPES.bevelBox(SHAPES.boxMesh(4, 0.1, 6)).attributes.position.count === 36, 'shading, thin boxes left as they are');
console.log('OK  bevel: closed box, outward normals, texture kept, ' + p.count + ' vertices');
