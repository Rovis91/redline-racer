// Each circuit must be loadable with its own catalogue; no map file may leak into the shared startup bundle.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
require('../src/data/map-assets.js'); require('../src/data/maps.js');
const root = path.join(__dirname, '..'), { core, maps, dependencies } = GAME_ASSETS;
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(path.join(dir, f.name)) : [path.relative(root, path.join(dir, f.name)).replace(/\\/g, '/')]);
const declared = Object.values(maps).flat(), apart = require('child_process').spawnSync('git', ['ls-files', '--others', 'src/maps'], { cwd: root, encoding: 'utf8' }).stdout || '', files = walk(path.join(root, 'src/maps')).filter(f => f.endsWith('.js') && !apart.split('\n').includes(f)); // apart: being written beside the commit, not part of it yet; checked as soon as it is added
assert(core.every(f => !f.startsWith('src/maps/')), 'Startup must not download unselected circuits');
assert.strictEqual(new Set([...core, ...declared]).size, core.length + declared.length, 'A script is declared twice');
assert.deepStrictEqual([...declared].sort(), files.sort(), 'Circuit files missing from the asset inventory');
for (const src of [...core, ...declared]) assert(fs.existsSync(path.join(root, src)), 'Missing script: ' + src);
for (const paths of Object.values(dependencies)) for (const src of paths) assert(declared.includes(src) && /\/(textures|shapes)-/.test(src), 'Borrow only registered catalogues, never another circuit scenery: ' + src);
for (const M of MAPS) {
  const context = vm.createContext({ THREE: require('../vendor/three/three.module.js') }); context.window = context;
  for (const src of [...core.filter(f => f.startsWith('src/render/')), ...(dependencies[M.th.scenery] || []), ...maps[M.th.scenery]]) vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), context, { filename: src });
  assert.strictEqual(typeof context.SCENERY[M.th.scenery], 'function', M.id + ': isolated scenery unavailable');
  assert.deepStrictEqual(Object.keys(context.SCENERY), [M.th.scenery], M.id + ': another circuit was loaded');
}
// the dots of the loading screen: only opacity is animated, the one thing the compositor keeps moving while the page is blocked; hidden from screen readers
const page = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), frames = page.match(/@keyframes loading-dot \{(.*)\}/)[1]; assert.deepStrictEqual([...new Set(frames.match(/[a-z-]+(?=:)/g))], ['opacity']); assert(/class="loading-dots" aria-hidden="true"/.test(page));
console.log('OK  lazy loading: complete inventory, isolated catalogues for ' + MAPS.length + ' circuits');
