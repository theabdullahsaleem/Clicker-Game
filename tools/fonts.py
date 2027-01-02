"""Makes the two game fonts: python tools/fonts.py  (needs fonttools and brotli)

Whaley Cut:  Lilita One with its curves snipped into short straight edges, like letters cut from paper.
Whaley Hand: Fredoka with a slightly unsteady outline.
Both sources are under the SIL Open Font License, which allows modified versions under a new name.
"""
import math, random
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.varLib import instancer
ROOT = Path(__file__).resolve().parent

def outline(gs, name, step):
    """Glyph as closed polygons. Long curves become a few straight cuts."""
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen); polys, cur = [], []
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'curveTo':
            p = [cur[-1], *a]; n = max(1, round(math.dist(p[0], p[3]) / step))
            for i in range(1, n + 1):
                t = i / n; q = 1 - t; cur.append(tuple(q**3*p[0][k] + 3*q*q*t*p[1][k] + 3*q*t*t*p[2][k] + t**3*p[3][k] for k in (0, 1)))
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; cur = [((pts[-1][0]+pts[0][0])/2, (pts[-1][1]+pts[0][1])/2)]; pts.append(cur[0])
            for i, c in enumerate(pts[:-1]):
                e = pts[-1] if i == len(pts) - 2 else ((c[0]+pts[i+1][0])/2, (c[1]+pts[i+1][1])/2); s = cur[-1]; n = max(1, round(math.dist(s, e) / step))
                for j in range(1, n + 1): t = j / n; q = 1 - t; cur.append(tuple(q*q*s[k] + 2*q*t*c[k] + t*t*e[k] for k in (0, 1)))
        elif op in ('closePath', 'endPath') and cur:
            out = [cur[0]]
            for p in cur[1:]:
                if math.dist(p, out[-1]) > step * .22: out.append(p)
            if len(out) > 3 and math.dist(out[0], out[-1]) < step * .22: out.pop()
            if len(out) > 2: polys.append(out)
            cur = []
    return polys

def build(src, family, out, step, shake, turn, wght=None):
    f = TTFont(ROOT / 'fonts-src' / src)
    if wght: f = instancer.instantiateVariableFont(f, {a.axisTag: (wght if a.axisTag == 'wght' else a.defaultValue) for a in f['fvar'].axes})
    em = f['head'].unitsPerEm; gs = f.getGlyphSet(); rng = random.Random(7); new = {}
    for name in f.getGlyphOrder():
        adv, _ = f['hmtx'][name]; pen = TTGlyphPen(None); a = math.radians(rng.uniform(-turn, turn)); lift = rng.uniform(-.012, .012) * em * (turn > 0); cx, cy = adv / 2, em * .33
        polys = outline(gs, name, step * em)
        small = name in ('period', 'comma', 'colon', 'hyphen')
        for poly in polys:
            for i, (x, y) in enumerate(poly):
                x += rng.uniform(-shake, shake) * em; y += rng.uniform(-shake, shake) * em
                if not small: x, y = cx + (x-cx)*math.cos(a) - (y-cy)*math.sin(a), cy + (x-cx)*math.sin(a) + (y-cy)*math.cos(a) + lift
                (pen.lineTo if i else pen.moveTo)((round(x), round(y)))
            pen.closePath()
        new[name] = pen.glyph()
    if 'glyf' not in f: raise SystemExit(f'{src} is not a TrueType font')
    for name, g in new.items(): f['glyf'][name] = g; g.recalcBounds(f['glyf']); f['hmtx'][name] = (f['hmtx'][name][0], getattr(g, 'xMin', 0) or 0)
    for tag in ('fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'DSIG', 'STAT', 'MVAR', 'HVAR', 'avar'):
        if tag in f: del f[tag]
    for r in list(f['name'].names):
        if r.nameID in (1, 4, 16): r.string = family
        elif r.nameID == 6: r.string = family.replace(' ', '')
        elif r.nameID == 3: r.string = family + ' 1.0'
        elif r.nameID in (7, 25) or r.nameID >= 256: f['name'].removeNames(nameID=r.nameID)
    f.flavor = 'woff2'; f.save(ROOT.parent / 'game' / 'fonts' / out); print(out, (ROOT.parent / 'game' / 'fonts' / out).stat().st_size)

build('lilita-one.woff2', 'Whaley Cut', 'whaley-cut.woff2', .13, .004, 2.2)
build('fredoka.woff2', 'Whaley Hand', 'whaley-hand.woff2', .05, .0045, .9, 560)
