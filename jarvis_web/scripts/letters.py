"""Cuts the letters of WONDERBANG out of the brand font, for the 3D letters on the front page.
Only needed if the name or the font changes: pip install fonttools brotli skia-pathops, then python scripts/letters.py"""
import json
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FONT = 'node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2'
# Which letters at which stretch, so every line comes out the same length. Two layouts: wide screens and tall ones.
CUTS = {74: 'WNDER', 120: 'BANG', 110: 'DER', 71: 'BANG'}


def area(c):
    pts = [p for op in c for p in op[1:][-1:]]
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) / 2


def flat(c):
    return ''.join(op[0] + ' '.join(f'{round(x)} {round(y)}' for x, y in op[1:]) for op in c)


out = {}
for width, letters in CUTS.items():
    font = instancer.instantiateVariableFont(TTFont(FONT), {'wght': 900, 'wdth': width}, overlap=instancer.OverlapMode.REMOVE)
    glyphs, names = font.getGlyphSet(), font.getBestCmap()
    for ch in letters:
        pen = DecomposingRecordingPen(glyphs)
        glyphs[names[ord(ch)]].draw(pen)
        contours, now = [], []
        for op, args in pen.value:
            if op == 'moveTo': now = [('M', args[0])]
            elif op == 'lineTo': now.append(('L', args[0]))
            elif op == 'qCurveTo':
                pts = list(args)
                for i, p in enumerate(pts[:-1]):
                    end = pts[-1] if i == len(pts) - 2 else tuple(round((a + b) / 2) for a, b in zip(p, pts[i + 1]))
                    now.append(('Q', tuple(map(round, p)), tuple(map(round, end))))
            else: contours.append(now)
        outer, *holes = sorted(contours, key=lambda c: -abs(area(c)))
        assert all(area(h) * area(outer) < 0 for h in holes), f'{ch} is made of overlapping pieces'
        out[f'{ch}{width}'] = [font['hmtx'][names[ord(ch)]][0], flat(outer), *map(flat, holes)]
with open('src/landing/letters.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write('// Made by scripts/letters.py. Each letter: how wide it is, its outline, then any holes. Capitals are 1350 tall.\n')
    f.write('export const CAP = 1350;\nexport const LETTERS = ' + json.dumps(out, indent=1).replace('"', "'") + ';\n')
