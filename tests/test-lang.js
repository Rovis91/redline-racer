// node test-lang.js: every text shown by the interface has its English translation in lang.js.
// Interface texts are written in capitals: any literal string in capitals in game.js and menu-ui.js (or in pieces, inside a `…${…}…` string) goes through translated();
// with the EN expressions removed, each word left must be in SAME (identical in both languages, or not interface text). Plus the names, subtitles and titles of the maps (maps.js) and the levels (sim.js).
const assert = require('assert'), fs = require('fs');
require('../src/engine/lang.js'); require('../src/engine/sim.js');
const SAME = new Set(['XYZ', 'YXZ', 'YZX', // ordres de rotation de three.js
  'SPEED', 'CITY', 'NOODLE', 'BAR', 'KENJI', 'REI', 'JUN', // scenery signs, rival names
  'ROOMBA', 'VILLA', 'DANTE', 'DESCENT', 'BLACK', 'SMOKE', 'ROAD', 'TO', 'BERLIN', 'INDIAN', 'STEAM', 'HIMALAYA', // map titles
  'RADIO', 'REDLINE', 'RACER', 'SOLO', 'REC', 'SHIFT', 'GO', 'AUTO', 'MODE', 'NITRO', 'RECORD', 'MENU', 'PAUSE', 'SCORE', 'PTS', 'KM', 'TUNNEL', 'BRONZE', 'NORMAL', 'ENGLISH', 'FRANCAIS', 'JOY', 'CON', 'IA', 'FM', 'SPEEDWAY', 'PARIS', 'KARASU', 'TOGE', 'WAN', 'BAYSHORE', 'CANAL', 'SIX', 'PRIX', 'GRAND', 'SILENCE', 'PERSEPOLIS', 'BAHIA', 'PLAYA', 'RIVIERA', 'MAYA', 'CYCLADES', 'NEVADA', 'HUNAN', 'MEKONG', 'RUSH', 'DELTA',
  'ER', // shortcut: ordinal in pieces (n + 'ER' / 'E'), which translated() reads whole; to revisit if a lone "ER" becomes text
]);
const without = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const remains = s => (without(s).replace(/(\d+)ER?(?![A-Z])/g, '$1').replace(EN_RX, ' ').match(/[A-Z]{2,}/g) || []).filter(w => !SAME.has(w)); // same order as translated(): ordinals, then expressions
// string literals of a JS source (comments skipped), fixed pieces of the `…` templates included
const literals = src => {
  const out = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; }
        if (c === '`' && src[j] === '$' && src[j + 1] === '{') { out.push(s); s = ''; let d = 1; j += 2; while (d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; } continue; }
        s += src[j++];
      }
      out.push(s); i = j + 1; continue;
    }
    if (c === '/' && /[=(,:;!&|?{}]\s*$/.test(src.slice(Math.max(0, i - 4), i))) { let j = i + 1; while (src[j] !== '/' || src[j - 1] === '\\') { if (src[j] === '[') while (src[j] !== ']') j++; j++; } i = j + 1; continue; } // regex literal
    i++;
  }
  return out;
};
const plainText = s => !/[a-z]/.test(s) && /[A-ZÀ-Ý]{2}/.test(s); // in capitals, at least two letters in a row
const missingList = [];
for (const f of ['engine/game.js', 'render/menu-ui.js']) for (const s of literals(fs.readFileSync(__dirname + '/../src/' + f, 'utf8'))) if (plainText(s)) { const r = remains(s); if (r.length) missingList.push(f + ' : « ' + s + ' » -> « ' + translated(s, 'en') + ' » (' + r.join(', ') + ')'); }
for (const m of MAPS) for (const s of [m.label, m.th.hud.over[1], ...(HEADING_EN[m.id] ? [] : m.th.hud.heading)]) { const r = remains(s); if (r.length) missingList.push('maps.js ' + m.id + ' : « ' + s + ' » (' + r.join(', ') + ')'); }
for (const m of [...MAPS, ...DRAFTS]) for (const [, , s] of m.notices || []) { if (!EN_RX.test(without(s))) missingList.push('maps.js ' + m.id + ' : « ' + s + ' »'); EN_RX.lastIndex = 0; }
for (const c of CUPS) for (const s of [c.label]) { const r = remains(s); if (r.length) missingList.push('maps.js CUPS : « ' + s + ' » (' + r.join(', ') + ')'); }
for (const d of DIFF) { const r = remains(d.label); if (r.length) missingList.push('sim.js DIFF : « ' + d.label + ' »'); }
assert.deepStrictEqual(missingList, [], 'texts without an English translation (add their line to EN of lang.js, or the word to SAME if it is said the same way) :\n' + missingList.join('\n'));
// an EN expression is never translated in the middle of a word, and the table does not bite its own tail
assert.strictEqual(translated('REJOUER', 'en'), 'RETRY'); assert.strictEqual(translated('CARTES', 'fr'), 'CARTES');
assert.deepStrictEqual(headingMap('ville', ['VILLE A', 'PLEIN REGIME'], 'en'), ['FULL THROTTLE', 'CITY']); assert.deepStrictEqual(headingMap('touge', ['KARASU', 'TOGE'], 'en'), ['KARASU', 'TOGE']);
console.log('OK  language: all the capitalised texts of game.js and menu-ui.js, the maps and the levels have their English');
