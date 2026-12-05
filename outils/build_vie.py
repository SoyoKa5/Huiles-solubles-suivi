"""Construit l'appli installable « Vie des outils » dans le dépôt (dossier vie-outils/).

Usage : python3 tools/build_vie.py vie-src/index.html huiles-solubles-suivi
Reprend le style d'UsiCalc, insère le moteur d'export, écrit manifeste, service worker et icônes.
Les données restent dans le navigateur de l'appareil : rien n'est envoyé.
"""
import json
import math
import os
import re
import subprocess
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
src_path, repo = sys.argv[1], sys.argv[2]
out = os.path.join(repo, 'vie-outils')
os.makedirs(out, exist_ok=True)

usi = open(os.path.join(repo, 'usicalc', 'index.html'), encoding='utf-8').read()
css = re.search(r'<style>(.*?)</style>', usi, re.S).group(1).strip()
src = open(src_path, encoding='utf-8').read()
if src.count('/*@CSS-USICALC@*/') != 1:
    raise SystemExit('marqueur CSS introuvable')
page = os.path.join(out, 'index.html')
open(page, 'w', encoding='utf-8').write(src.replace('/*@CSS-USICALC@*/', css))
subprocess.run([sys.executable, os.path.join(HERE, 'build_exports.py'), 'marqueur', page], check=True)

manifest = {
    "name": "Vie des outils", "short_name": "Vie des outils",
    "description": "Durée de vie réelle des outils par poste, position et typologie de pièces, avec journal traçable. Les données restent sur l'appareil.",
    "lang": "fr", "start_url": "./", "scope": "./", "display": "standalone",
    "background_color": "#ffffff", "theme_color": "#1240e0",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
open(os.path.join(out, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')

usw = open(os.path.join(repo, 'usicalc', 'sw.js'), encoding='utf-8').read()
sw = usw.replace("Service worker d'UsiCalc", "Service worker de Vie des outils").replace("'usicalc-v1'", "'vie-outils-v1'").replace("k.startsWith('usicalc-')", "k.startsWith('vie-outils-')")
if "'vie-outils-v1'" not in sw or "startsWith('vie-outils-')" not in sw:
    raise SystemExit('service worker : remplacement impossible')
open(os.path.join(out, 'sw.js'), 'w', encoding='utf-8').write(sw)

# Icône : jauge de vie (anneau, arc vert aux trois quarts) autour d'une plaquette blanche, sur fond cobalt
COBALT, WHITE, GREEN, DIM = (18, 64, 224, 255), (255, 255, 255, 255), (69, 211, 145, 255), (90, 125, 240, 255)


def icon(size, rounded, scale):
    ss = 4
    S = size * ss
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    m = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(m)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
    else:
        d.rectangle([0, 0, S, S], fill=255)
    img.paste(Image.new('RGBA', (S, S), COBALT), (0, 0), m)
    g = ImageDraw.Draw(img)
    c, R = S / 2, S * scale / 2
    w = int(R * 0.22)
    box = [c - R, c - R, c + R, c + R]
    g.arc(box, 0, 360, fill=DIM, width=w)
    g.arc(box, -90, 180, fill=GREEN, width=w)
    a, b = R * 0.52, R * 0.52 * math.tan(math.radians(27.5))
    rot = math.radians(-35)
    pt = lambda x, y: (c + x * math.cos(rot) - y * math.sin(rot), c + x * math.sin(rot) + y * math.cos(rot))
    g.polygon([pt(0, -a), pt(b, 0), pt(0, a), pt(-b, 0)], fill=WHITE)
    h = a * 0.2
    g.ellipse([c - h, c - h, c + h, c + h], fill=COBALT)
    return img.resize((size, size), Image.LANCZOS)


icon(192, True, 0.72).save(os.path.join(out, 'icon-192.png'))
icon(512, True, 0.72).save(os.path.join(out, 'icon-512.png'))
icon(512, False, 0.56).save(os.path.join(out, 'icon-maskable-512.png'))
icon(180, False, 0.66).convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'))
print('Vie des outils écrit dans', out)
