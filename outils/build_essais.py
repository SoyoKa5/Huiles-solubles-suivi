"""Construit l'appli installable « Essais outils » dans le dépôt (dossier essais/).

Usage : python3 tools/build_essais.py essais-src/index.html huiles-solubles-suivi
- reprend le style d'UsiCalc (usicalc/index.html du dépôt) pour une apparence commune ;
- insère le moteur d'export PDF/Excel ;
- écrit le manifeste, le service worker et les icônes.
Les données restent dans le navigateur du téléphone : rien n'est envoyé.
"""
import json
import os
import re
import subprocess
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
src_path, repo = sys.argv[1], sys.argv[2]
out = os.path.join(repo, 'essais')
os.makedirs(out, exist_ok=True)

usi = open(os.path.join(repo, 'usicalc', 'index.html'), encoding='utf-8').read()
css = re.search(r'<style>(.*?)</style>', usi, re.S).group(1).strip()
src = open(src_path, encoding='utf-8').read()
if src.count('/*@CSS-USICALC@*/') != 1:
    raise SystemExit('marqueur CSS introuvable')
src = src.replace('/*@CSS-USICALC@*/', css)
page = os.path.join(out, 'index.html')
open(page, 'w', encoding='utf-8').write(src)
subprocess.run([sys.executable, os.path.join(HERE, 'build_exports.py'), 'marqueur', page], check=True)

manifest = {
    "name": "Essais outils", "short_name": "Essais outils",
    "description": "Comparer une nouvelle plaquette, un foret ou une fraise à la référence actuelle : durée de vie, coût par pièce, décision et rapport. Les données restent sur le téléphone.",
    "lang": "fr", "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
    "background_color": "#ffffff", "theme_color": "#1240e0",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
open(os.path.join(out, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')

usw = open(os.path.join(repo, 'usicalc', 'sw.js'), encoding='utf-8').read()
sw = usw.replace("Service worker d'UsiCalc", "Service worker d'Essais outils").replace("'usicalc-v1'", "'essais-outils-v1'").replace("k.startsWith('usicalc-')", "k.startsWith('essais-outils-')")
if "'essais-outils-v1'" not in sw or "startsWith('essais-outils-')" not in sw:
    raise SystemExit('service worker : remplacement impossible')
open(os.path.join(out, 'sw.js'), 'w', encoding='utf-8').write(sw)

# Icône : deux barres (actuelle, testée plus haute) et une flèche verte de progression, sur fond cobalt
COBALT, WHITE, PALE, GREEN = (18, 64, 224, 255), (255, 255, 255, 255), (176, 194, 255, 255), (69, 211, 145, 255)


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
    w = S * scale
    x0, base = (S - w) / 2, (S + w) / 2
    bw, r = w * 0.3, w * 0.05
    g.rounded_rectangle([x0 + w * 0.08, base - w * 0.42, x0 + w * 0.08 + bw, base], radius=r, fill=PALE)
    g.rounded_rectangle([x0 + w * 0.62 - bw * 0.0, base - w * 0.78, x0 + w * 0.62 + bw, base], radius=r, fill=WHITE)
    ax, ay = x0 + w * 0.08 + bw / 2, base - w * 0.58
    bx, by = x0 + w * 0.47, base - w * 0.92
    g.line([ax, ay, bx, by], fill=GREEN, width=int(w * 0.07))
    h = w * 0.13
    g.polygon([(bx + h * 0.55, by - h * 0.45), (bx - h * 0.9, by - h * 0.25), (bx + h * 0.2, by + h * 0.85)], fill=GREEN)
    return img.resize((size, size), Image.LANCZOS)


icon(192, True, 0.62).save(os.path.join(out, 'icon-192.png'))
icon(512, True, 0.62).save(os.path.join(out, 'icon-512.png'))
icon(512, False, 0.5).save(os.path.join(out, 'icon-maskable-512.png'))
icon(180, False, 0.58).convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'))
print('Essais outils écrit dans', out)
