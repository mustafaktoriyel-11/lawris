"""LEX STACK logosu ("eksik taş"): taşa kazınmış altın harfler, A'nın bronz çerçeveli taşı yerine düşüyor.
Kullanım: python3 -I araclar/logo-eksik-tas.py [fonts/cinzel-bold.woff] [img/logo-lexstack.svg]
Harfler Cinzel Bold'dan (SIL OFL 1.1) yola çevrilir; ayarlar: P (taş kenar payı), lift/rot (düşen taşın yüksekliği/eğimi), bz (bronz kenar)."""
import sys
FONT = sys.argv[1] if len(sys.argv) > 1 else 'fonts/cinzel-bold.woff'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'img/logo-lexstack.svg'
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F = {}
def font(w='Bold'):
    if w not in F: F[w] = TTFont(FONT)
    return F[w]
def glyph(ch, w='Bold'):
    f = font(w); gs = f.getGlyphSet(); name = f.getBestCmap()[ord(ch)]
    pen = SVGPathPen(gs); tp = TransformPen(pen, (1, 0, 0, -1, 0, 0))
    gs[name].draw(tp)
    return pen.getCommands(), gs[name].width
def word(text, w='Bold', track=0):
    x = 0; parts = []
    for ch in text:
        if ch == ' ': x += 260 + track; continue
        d, adv = glyph(ch, w)
        parts.append(f'<path transform="translate({x:.0f} 0)" d="{d}"/>')
        x += adv + track
    return ''.join(parts), x - track

TR = 40
def layout(text):
    x = 0; out = []
    for ch in text:
        if ch == ' ': x += 300; continue
        d, adv = glyph(ch); out.append((ch, x, d, adv)); x += adv + TR
    return out, x - TR
L, W = layout('LEX STACK')
ai = [i for i, g in enumerate(L) if g[0] == 'A'][0]
_, ax, ad, aadv = L[ai]
P = 120; TOP = -700 - P; BOT = P
bx0 = ax - (L[ai][1] - (L[ai-1][1] + L[ai-1][3])) / 2 - 4      # A taşının sol kenarı: komşu harflerle arası ortadan
bx1 = ax + aadv + (L[ai+1][1] - (ax + aadv)) / 2 + 4
SX0, SX1 = -P - 40, W + P + 40

def carved(paths, cid):
    # oyma: harf içi altın, üst iç kenarda gölge (oluk)
    return (f'<clipPath id="{cid}">{paths}</clipPath>'
            f'<g clip-path="url(#{cid})"><rect x="{SX0}" y="{TOP}" width="{SX1-SX0}" height="{BOT-TOP}" fill="#4a2c0c"/>'
            f'<g transform="translate(0 22)" fill="url(#gold)">{paths}</g></g>'
            f'<g fill="none" stroke="#3e2408" stroke-opacity=".85" stroke-width="12">{paths}</g>'
            f'<g fill="none" stroke="#fff6dc" stroke-opacity=".5" stroke-width="5" transform="translate(0 10)">{paths}</g>')
def pth(items): return ''.join(f'<path transform="translate({x:.0f} 0)" d="{d}"/>' for _, x, d, _ in items)

rest = [g for i, g in enumerate(L) if i != ai]
defs = '''<linearGradient id="gold" x1="0" y1="-720" x2="0" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff1bd"/><stop offset=".4" stop-color="#ecc870"/><stop offset=".55" stop-color="#bf8a30"/><stop offset=".78" stop-color="#e3b95c"/><stop offset="1" stop-color="#f7dc95"/></linearGradient>
<linearGradient id="stone" x1="0" y1="%d" x2="0" y2="%d" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ece0c8"/><stop offset=".55" stop-color="#d6c4a2"/><stop offset="1" stop-color="#b59f7c"/></linearGradient>
<linearGradient id="bronz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a552"/><stop offset=".45" stop-color="#9a6526"/><stop offset="1" stop-color="#5c3a14"/></linearGradient>
<linearGradient id="mermer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3ece0"/><stop offset="1" stop-color="#d8ccb6"/></linearGradient>
<filter id="ds" x="-10%%" y="-20%%" width="120%%" height="160%%"><feDropShadow dx="0" dy="34" stdDeviation="28" flood-color="#000" flood-opacity=".45"/></filter>''' % (TOP, BOT)

def slab_part(x0, x1, rl, rr):
    return (f'<rect x="{x0:.0f}" y="{TOP}" width="{x1-x0:.0f}" height="{BOT-TOP}" rx="{18}" fill="url(#stone)" stroke="#7c5a2c" stroke-width="16"/>'
            f'<rect x="{x0:.0f}" y="{TOP}" width="{x1-x0:.0f}" height="14" fill="#fffaf0" opacity=".7"/>'
            f'<rect x="{x0:.0f}" y="{BOT-20}" width="{x1-x0:.0f}" height="20" fill="#8a7454" opacity=".45"/>')
slab = f'<g filter="url(#ds)">{slab_part(SX0, bx0, 0, 1)}{slab_part(bx1, SX1, 1, 0)}</g>'
# kırık kenar tozu: boşlukta oyundaki iniş gölgesi (saydam ana hat)
ghost = (f'<rect x="{bx0+26:.0f}" y="{TOP+26}" width="{bx1-bx0-52:.0f}" height="{BOT-TOP-52}" rx="14" fill="#fff6dc" fill-opacity=".22" stroke="#fff6dc" stroke-opacity=".9" stroke-width="14" stroke-dasharray="46 28"/>')
body = '<g id="lgTas">' + slab + carved(pth(rest), 'c1') + ghost + '</g>'   # id'ler açılış animasyonu için (js/acilis.js)
# düşen A taşı
bw, bh = bx1 - bx0, BOT - TOP
lift, rot = int((BOT - TOP) * 0.95), 7
bz = 46   # oyundaki parçalar gibi bronz çerçeve
blk = (f'<g id="lgA" transform="translate(0 {-lift}) rotate({rot} {(bx0+bx1)/2:.0f} {(TOP+BOT)/2:.0f})"><g filter="url(#ds)">'
       f'<rect x="{bx0:.0f}" y="{TOP}" width="{bw:.0f}" height="{bh}" rx="30" fill="url(#bronz)" stroke="#2a1806" stroke-width="12"/>'
       f'<rect x="{bx0+bz:.0f}" y="{TOP+bz}" width="{bw-2*bz:.0f}" height="{bh-2*bz}" rx="14" fill="url(#mermer)" stroke="#e8c36a" stroke-width="8"/>'
       f'<rect x="{bx0+bz:.0f}" y="{TOP+bz}" width="{bw-2*bz:.0f}" height="12" fill="#fffaf0" opacity=".7"/></g>'
       + ''.join(f'<circle cx="{px:.0f}" cy="{py:.0f}" r="13" fill="#f3d27a" stroke="#4a2a0e" stroke-width="5"/>' for px in (bx0+bz/2, bx1-bz/2) for py in (TOP+bz/2, BOT-bz/2))
       + carved(f'<path transform="translate({ax:.0f} 0)" d="{ad}"/>', 'c2') + '</g>')
# hız çizgileri (düşüş)
cx = (bx0 + bx1) / 2
speed = '<g id="lgHiz">' + ''.join(f'<rect x="{cx+dx:.0f}" y="{-lift+TOP-260+off}" width="14" height="{ln}" rx="7" fill="#fff6dc" opacity="{op}"/>'
                for dx, off, ln, op in [(-150, 40, 170, .45), (0, 0, 230, .55), (150, 60, 150, .4)]) + '</g>'
vb_top = -lift + TOP - 320
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{SX0-60:.0f} {vb_top:.0f} {SX1-SX0+120:.0f} {BOT+100-vb_top:.0f}">'
       f'<defs>{defs}</defs>{body}{speed}{blk}</svg>')
open(OUT, 'w').write(svg)
print(OUT, len(svg))
# Açılış animasyonu katmanları (aynı viewBox, üst üste konunca tam logo): taş + düşen A (hız çizgileriyle)
import os
vb = f'viewBox="{SX0-60:.0f} {vb_top:.0f} {SX1-SX0+120:.0f} {BOT+100-vb_top:.0f}"'
for ad_, ic in (('tas', body), ('a', speed + blk)):
    q = os.path.join(os.path.dirname(OUT), f'logo-{ad_}.svg')
    open(q, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" {vb}><defs>{defs}</defs>{ic}</svg>')
    print(q)
