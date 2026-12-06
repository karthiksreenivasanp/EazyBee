# Generates Android launcher icons + splash from the Figma Prof. Hexa pixel rig.
import json, os, sys, glob
from PIL import Image, ImageDraw
RES = sys.argv[1]
d = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'design', 'rig.json')))
HONEY = (255, 200, 61)
def bee(size, pad, bg):
    g = Image.new('RGBA', (36, 36), (0, 0, 0, 0))
    for L in (d['body']['Prof. Hexa'], d['eyes']['Happy'], d['mouth']['B']):
        for y, r in enumerate(L):
            for x, c in enumerate(r):
                if c: g.putpixel((x, y), tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    inner = max(36, int(size * (1 - 2 * pad)))
    g = g.resize((inner, inner), Image.NEAREST)
    im = Image.new('RGBA', (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    im.alpha_composite(g, ((size - inner) // 2, (size - inner) // 2)); return im
def rounded(im, rad):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], rad, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), m); return out
def circle(im):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([0, 0, im.size[0] - 1, im.size[1] - 1], fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), m); return out
for dens, px in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    dd = os.path.join(RES, f'mipmap-{dens}'); os.makedirs(dd, exist_ok=True)
    rounded(bee(px, .1, HONEY), px // 5).save(os.path.join(dd, 'ic_launcher.png'))
    circle(bee(px, .14, HONEY)).save(os.path.join(dd, 'ic_launcher_round.png'))
    fg = int(px * 108 / 48); bee(fg, .24, None).save(os.path.join(dd, 'ic_launcher_foreground.png'))
os.makedirs(os.path.join(RES, 'values'), exist_ok=True)
open(os.path.join(RES, 'values', 'ic_launcher_background.xml'), 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFC83D</color>\n</resources>\n')
for f in glob.glob(os.path.join(RES, 'drawable*', 'splash.png')):
    w, h = Image.open(f).size
    sp = Image.new('RGB', (w, h), HONEY); b = bee(int(min(w, h) * .45), 0, None)
    sp.paste(b, ((w - b.size[0]) // 2, (h - b.size[1]) // 2), b); sp.save(f)
print('icons + splash done')
