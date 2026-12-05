"""Insère le moteur d'export (PDF + Excel) dans une appli d'atelier.

Usage :
  python3 tools/build_exports.py huiles <index.html>   # appli Suivi huiles solubles (+ boutons dans Analyse)
  python3 tools/build_exports.py marqueur <index.html> # appli contenant le marqueur /*@EXPORT@*/
Relancer le script remplace le bloc déjà inséré (entre /*@EXPORT-DEBUT@*/ et /*@EXPORT-FIN@*/).
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
mode, path = sys.argv[1], sys.argv[2]
lib = open(os.path.join(HERE, 'lib_export.js'), encoding='utf-8').read()
lib = lib.replace('/*HW*/', open(os.path.join(HERE, 'helv_widths.txt'), encoding='utf-8').read().strip())
src = open(path, encoding='utf-8').read()


def block(code):
    return '/*@EXPORT-DEBUT@*/\n' + code.rstrip() + '\n/*@EXPORT-FIN@*/\n'


def once(old, new):
    global src
    n = src.count(old)
    if n != 1:
        raise SystemExit(f"Texte trouvé {n} fois au lieu d'une : {old[:80]!r}")
    src = src.replace(old, new)


existing = re.compile(r'/\*@EXPORT-DEBUT@\*/\n.*?/\*@EXPORT-FIN@\*/\n', re.S)
if mode == 'huiles':
    code = block(lib + '\n' + open(os.path.join(HERE, 'export_huiles.js'), encoding='utf-8').read())
    if existing.search(src):
        src = existing.sub(lambda m: code, src)
    else:
        once('/* ---------- Démarrage ---------- */', code + '\n/* ---------- Démarrage ---------- */')
    if 'id="x-pdf"' not in src:
        once('  <div class="kpis" id="a-kpis"></div>',
             '  <div class="row" style="margin-top:12px"><button class="btn" id="x-pdf" type="button">Rapport PDF</button>'
             '<button class="btn ghost" id="x-xlsx" type="button">Excel avec graphiques</button></div>\n'
             '  <p class="note" style="margin:6px 0 0">Le rapport et le fichier Excel reprennent la période et les filtres ci-dessus. '
             'Ils sont fabriqués sur le téléphone, sans rien envoyer.</p>\n'
             '  <div class="kpis" id="a-kpis"></div>')
        once('>Exporter les relevés (Excel)</button>', '>Exporter les relevés (CSV)</button>')
elif mode == 'marqueur':
    code = block(lib)
    if existing.search(src):
        src = existing.sub(lambda m: code, src)
    else:
        once('/*@EXPORT@*/', code)
else:
    raise SystemExit('mode inconnu : ' + mode)
open(path, 'w', encoding='utf-8').write(src)
print('Export inséré dans', path)
