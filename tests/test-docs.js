// node test-docs.js — the docs stay true: no mention of a doc file that is gone, no broken link, no path of the repo that does not exist, the right number of tracks in README.md, 20 decisions at most.
const assert = require('assert'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..'), has = f => fs.existsSync(path.join(ROOT, f));
const ls = (...o) => execFileSync('git', ['ls-files', ...o], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(has), all = ls('-co', '--exclude-standard'), files = ls().filter(f => /\.(js|md|html|py|sh|json|yml|css)$|pre-commit$/.test(f) && !/^(vendor|\.claude)\//.test(f) && fs.statSync(path.join(ROOT, f)).size < 1e6); // files: those of the commit; what is being written beside it is read as soon as it is added
const wrong = [], names = new Set(all.map(f => path.basename(f)));
for (const f of files) { if (f === 'tests/test-docs.js') continue;
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8'), bad = x => wrong.push(f + ' : ' + x), md = f.endsWith('.md');
  for (const [p] of s.matchAll(/\bdocs\/[\w./-]*\w/g)) if (!has(p)) bad(p);
  for (const [, p] of s.matchAll(/(?<![\w/.-])([A-Z][A-Z-]{3,}\.md)\b/g)) if (!['', 'docs/'].some(d => has(d + p))) bad(p);
  for (const [, p] of s.matchAll(/(?<![\w\/.-])((?:methods|proposals|adr)\/[\w.-]+\.(?:md|html))\b/g)) if (!has('docs/' + p) && !has(path.join(path.dirname(f), p))) bad(p); // written without docs/
  for (const [n] of s.matchAll(/(?<![\w.*}-])[a-z][\w-]*\.(?:js|html|py|sh)\b/g)) if (n !== 'three.js' && !names.has(n)) bad(n); // a script named without its folder; three.js is the library
  if (!md) continue;
  for (const [, p] of s.matchAll(/\]\((?!https?:|#)([^)#]+)/g)) if (!has(path.join(path.dirname(f), p))) bad('link ' + p);
  for (const [, p, pattern] of s.matchAll(/`(?:node |sh |python (?:-I )?)?((?:src|tools|tests|pages|assets|vendor)\/[\w./-]*)([*<]?)/g)) if (!pattern && !has(p)) bad(p); } // `src/maps/<map>/` and `damage-*.js` are patterns
assert(files.length > 100, 'files not found');
assert(!wrong.length, 'the docs name what does not exist:\n' + wrong.join('\n'));
globalThis.window = globalThis; require('../src/data/maps.js');
const said = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').match(/\*\*(\d+) tracks\*\*/); assert(said && +said[1] === MAPS.length, `README.md says ${said && said[1]} tracks, the game has ${MAPS.length}`);
const adr = fs.readdirSync(path.join(ROOT, 'docs/adr')).filter(f => /^\d/.test(f)); assert(adr.length <= 20, adr.length + ' decisions: merge or delete one'); assert(new Set(adr.map(f => f.slice(0, 2))).size === adr.length, 'two decisions share a number');
console.log(`OK  docs: ${files.length} files read, every doc, link and path named exists; ${MAPS.length} tracks; ${adr.length} decisions`);
