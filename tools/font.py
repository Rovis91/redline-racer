# Builds assets/fonts/dotgothic16-game.woff2: DotGothic16 reduced to the Japanese characters (and others, U+3000 and above) written in src/ and index.html, plus ASCII.
# Why: the full font weighs 397 KB and index.html loads it at startup (GitHub Pages); the reduced one is a few KB.
# Also builds assets/fonts/redline-arcade.woff2, the race interface: Press Start 2P, whose accented capitals are squashed to fit the cell, with full-height capitals and the accent above.
#   (renamed inside the file: its licence, the SIL Open Font License, reserves the original name for the original)
# Rerun after any new Japanese text: python -I tools/font.py   (fontTools: pip install fonttools brotli). tests/test-font.js checks that no character is missing.
import glob, os, unicodedata
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def caracteres():
  cs = set()
  for f in glob.glob(os.path.join(R, 'src', '**', '*.js'), recursive=True) + [os.path.join(R, 'index.html')]:
    if 'instruments' in os.path.basename(f): continue  # base64 of the sounds
    cs |= {c for c in open(f, encoding='utf-8').read() if ord(c) >= 0x3000}
  return ''.join(sorted(cs))
# pixels of each accent in the 8 x 8 cell: column, row above the capital (0 is left empty)
ACCENTS = {'\u0300': [(1, 2), (2, 2), (2, 1), (3, 1)], '\u0301': [(4, 2), (5, 2), (3, 1), (4, 1)], '\u0302': [(3, 2), (2, 1), (4, 1)], '\u0308': [(1, 1), (2, 1), (4, 1), (5, 1)]}
def arcade():
  f = TTFont(os.path.join(R, 'assets', 'fonts', 'press-start-2p-latin-400-normal.woff2')); cmap, glyphs = f.getBestCmap(), f.getGlyphSet(); px = f['head'].unitsPerEm // 8
  for c in 'ÀÂÈÉÊËÎÏÔÙÛ':
    letter, accent = unicodedata.normalize('NFD', c); pen = TTGlyphPen(None); glyphs[cmap[ord(letter)]].draw(pen); shift = int(letter == 'I')
    for x, y in ACCENTS[accent]:
      x0, y0 = (x + shift) * px, (8 + y) * px; pen.moveTo((x0, y0)); [pen.lineTo(p) for p in ((x0, y0 + px), (x0 + px, y0 + px), (x0 + px, y0))]; pen.closePath()
    f['glyf'][cmap[ord(c)]] = pen.glyph()
  for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6): n.string = 'RedlineArcade' if n.nameID == 6 else 'Redline Arcade'
  f.flavor = 'woff2'; f.save(os.path.join(R, 'assets', 'fonts', 'redline-arcade.woff2'))
if __name__ == '__main__':
  arcade()
  cs = caracteres(); o = subset.Options(); o.flavor = 'woff2'
  f = subset.load_font(os.path.join(R, 'assets', 'fonts', 'dotgothic16-full.woff2'), o); s = subset.Subsetter(o)
  s.populate(text=cs + ''.join(chr(i) for i in range(0x20, 0x7f))); s.subset(f)
  subset.save_font(f, os.path.join(R, 'assets', 'fonts', 'dotgothic16-game.woff2'), o)
  open(os.path.join(R, 'assets', 'fonts', 'dotgothic16-game.txt'), 'w', encoding='utf-8').write(cs + '\n')
  print(len(cs), 'characters, assets/fonts/dotgothic16-game.woff2:', os.path.getsize(os.path.join(R, 'assets', 'fonts', 'dotgothic16-game.woff2')), 'bytes')
