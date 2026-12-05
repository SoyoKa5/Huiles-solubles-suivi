"""Icônes de l'appli : goutte blanche à moitié remplie de vert sur fond cobalt."""
import math
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

COBALT = (18, 64, 224, 255)
WHITE = (255, 255, 255, 255)
GREEN = (69, 211, 145, 255)


def drop_mask(size, scale):
    """Masque d'une goutte centrée ; `scale` = hauteur de la goutte / taille de l'icône."""
    m = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(m)
    h = size * scale
    r = h * 0.36
    cx = size / 2
    cy = size / 2 + h * 0.5 - r          # centre du cercle (bas de la goutte)
    top = cy - (h - r)                   # pointe
    beta = math.acos(r / (cy - top))
    t1 = (cx + r * math.sin(beta), cy - r * math.cos(beta))
    t2 = (cx - r * math.sin(beta), cy - r * math.cos(beta))
    d.polygon([(cx, top), t1, t2], fill=255)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    return m, cy - r * 0.15              # niveau du liquide


def icon(size, rounded, scale):
    ss = 4
    S = size * ss
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    bg = Image.new('L', (S, S), 0)
    bd = ImageDraw.Draw(bg)
    if rounded:
        bd.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
    else:
        bd.rectangle([0, 0, S, S], fill=255)
    img.paste(Image.new('RGBA', (S, S), COBALT), (0, 0), bg)
    mask, level = drop_mask(S, scale)
    img.paste(Image.new('RGBA', (S, S), WHITE), (0, 0), mask)
    low = Image.new('L', (S, S), 0)
    ImageDraw.Draw(low).rectangle([0, int(level), S, S], fill=255)
    inner = mask.filter(ImageFilter.MinFilter(int(S * 0.02) | 1))   # liseré blanc autour du liquide
    img.paste(Image.new('RGBA', (S, S), GREEN), (0, 0), ImageChops.multiply(inner, low))
    return img.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    out = sys.argv[1]
    icon(192, True, 0.62).save(f'{out}/icon-192.png')
    icon(512, True, 0.62).save(f'{out}/icon-512.png')
    icon(512, False, 0.5).save(f'{out}/icon-maskable-512.png')
    icon(180, False, 0.6).convert('RGB').save(f'{out}/apple-touch-icon.png')
    print('icônes créées')
