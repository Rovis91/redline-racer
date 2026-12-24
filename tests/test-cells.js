// Light versions by blocks (src/render/cells.js): nothing is lost as built, each camera chooses for itself, what is animated is left alone, the ground keeps its shape.
const assert = require('assert'), path = require('path'), THREE = require('../vendor/three/three.module.js'), src = f => path.join(__dirname, '..', 'src', f);
global.window = globalThis; for (const f of ['data/maps.js', 'engine/sim.js', 'render/scenery.js', 'render/cells.js']) require(src(f));
const M = MAPS.find(m => m.id === 'ville'), T = buildTrack(THREE, M), scene = new THREE.Scene(), h = { THREE, scene, T, M, S: T.S, N: T.n, W: T.S[0].w, breakable() { } };
const add = o => (scene.add(o), o), road = add(new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.MeshLambertMaterial())), pack = CELLS(h);
// 300 rocks on 12 tight rows, 2 km from the track, from the corner of a block; a moving mesh; a transparent one
const rock = new THREE.IcosahedronGeometry(2, 8); Object.assign(rock.userData, { shape: 'rock', zone: 'stone' });
const X = Math.ceil(Math.max(...T.S.map(s => s.x)) / 400 + 5) * 400, rocks = add(new THREE.InstancedMesh(rock, new THREE.MeshLambertMaterial(), 300)), m4 = new THREE.Matrix4(); for (let i = 0; i < 300; i++) rocks.setMatrixAt(i, m4.makeTranslation(X + i % 25 * 6, 0, Math.floor(i / 25) * 6));
const moving = add(new THREE.Mesh(rock, new THREE.MeshLambertMaterial())), glass = add(new THREE.Mesh(rock, new THREE.MeshLambertMaterial({ transparent: true }))); moving.userData.dyn = 1;
pack();
for (const o of [road, moving, glass]) assert(o.parent === scene, 'a mesh that should be left alone was taken'); assert(!rocks.parent, 'the instances are still drawn as well');
const tri = o => o.geometry.attributes.position.count / 3, cells = scene.children.filter(o => o.name.startsWith('cell')), built = cells.filter(o => o.geometry.userData.parts);
assert.equal(built.reduce((n, o) => n + tri(o), 0), 300 * rock.attributes.position.count / 3, 'triangles lost in the version as built'); assert.equal(built.reduce((n, o) => n + o.geometry.userData.parts.length, 0), 300, 'one part per rock, for the destruction');
assert(cells.every(o => o.geometry.userData.parts || o.geometry.userData.twin), 'a block unknown to the destruction');
const seen = (x, rt = null, ortho) => { const c = ortho ? new THREE.OrthographicCamera() : new THREE.PerspectiveCamera(); c.position.set(x, 2, 30); scene.onBeforeRender(null, scene, c, rt); return cells.filter(o => o.layers.mask && !o.name.includes('shadow')); }, sum = l => l.reduce((n, o) => n + tri(o), 0);
const near = sum(seen(X)), mid = sum(seen(X - 150)), far = sum(seen(X - 1500)); assert(near === 300 * tri({ geometry: rock }) && mid < near * 0.7 && far < mid && far > 0, 'near ' + near + ', then ' + mid + ', then ' + far + ' triangles');
assert.equal(sum(seen(X)), near, 'the second camera of a frame does not depend on the first'); assert(seen(X, null, true).length >= seen(X).length, 'the shadows and the warm-up see everything');
// the ground: flat, 40 x 40 squares of 10 m with one bump; same area seen from above, no fold, fewer triangles, the bump kept
const g0 = new THREE.PlaneGeometry(400, 400, 40, 40).rotateX(-Math.PI / 2), p = g0.attributes.position; p.setY(20 * 41 + 20, 5); const ground = add(new THREE.Mesh(g0, new THREE.MeshLambertMaterial())), area = I => { let s = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], v = ((p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a))) / 2; assert(v > 0, 'a fold in the ground'); s += v; } return s; };
g0.setIndex((() => { const I = []; for (let z = 0; z < 40; z++) for (let x = 0; x < 40; x++) { const m = z * 41 + x; I.push(m, m + 41, m + 1, m + 1, m + 41, m + 42); } return I; })());
CELLS.ground(h, { mesh: ground, dAt: () => 200 }, 130); const tiles = scene.children.filter(o => o.name === 'ground'), all = tiles.flatMap(o => [...o.geometry.index.array]);
assert(tiles.length > 4 && !ground.parent && all.length < 0.5 * g0.index.count, 'tiles ' + tiles.length + ', ' + all.length / 3 + ' triangles'); assert(Math.abs(area(all) - 160000) < 1, 'a hole in the ground: ' + area(all)); assert(all.includes(20 * 41 + 20), 'the bump is gone');
console.log('OK  light versions by blocks: ' + near + ', ' + mid + ', ' + far + ' triangles near, further, far; ground ' + g0.index.count / 3 + ' -> ' + all.length / 3);
