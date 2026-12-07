"""Hoffmann (catalogue 57, FR) : tableaux « Application / vc [m/min] » des forets, tarauds, fraises et outils de tournage.
Usage : python3 -I hoffmann_app.py <hoffmann.pdf> <hoffmann.txt> <sortie.json>
Les intitulés de colonnes (< 500 N, INOX < 900 N, Fonte + FGS…) sont dessinés et non écrits : chaque intitulé est
reconnu par la forme de son dessin (signature des tracés), relevée une fois sur une planche de contrôle.
Sortie : {"L": {"P750": "acier < 750 N/mm²", …}, "T": [["d", 31, "Forets à centrer avec méplat", ["A1", …], [["11 1200", ["70", …]]]], …]}
op : d = perçage et alésage (p. 18-245), x = taraudage et filetage (246-369), m = fraisage (370-709), t = tournage (710-931).
"""
import sys, re, json, hashlib
import pdfplumber

PDF, TXT, OUT = sys.argv[1:4]
L = {'A1': 'alu à copeaux longs, thermoplastiques', 'A2': 'alu à copeaux courts', 'A3': 'fonte d’alu > 10 % Si',
     'P500': 'acier < 500 N/mm²', 'P750': 'acier < 750 N/mm²', 'P900': 'acier < 900 N/mm²', 'P1100': 'acier < 1100 N/mm²',
     'P1400': 'acier < 1400 N/mm²', 'H50': 'acier < 50 HRC', 'H55': 'acier < 55 HRC', 'H60': 'acier < 60 HRC', 'H65': 'acier < 65 HRC',
     'H67': 'acier < 67 HRC', 'H70': 'acier < 70 HRC', 'M900': 'inox < 900 N/mm²', 'M900p': 'inox > 900 N/mm²', 'TI': 'titane > 850 N/mm²',
     'NI': 'Inconel', 'K': 'fonte et fonte GS', 'KG': 'fonte grise', 'KS': 'fonte GS', 'CUZN': 'laiton (CuZn)', 'CU': 'cuivre'}
# signature du dessin de l'intitulé -> clé (planche de contrôle hsheet.png)
SIG = {'M|9dcd6d61': 'M900', 'N|8c24d38e': 'A2', 'N|ed1995b3': 'A3', 'N|3361e22a': 'A1', 'P|49802ceb': 'P500', 'P|6f53a024': 'P900',
       'P|8ced05de': 'P750', 'P|fdb758d6': 'P1100', 'P|90610099': 'P1400', 'H|20399f44': 'H55', 'H|7cad7b64': 'H60', 'H|d415c4b9': 'H65',
       'H|5ea4e0ee': 'H67', 'S|a4bea223': 'TI', 'H|8aa06d68': 'H70', 'K|81a08aa7': 'K', 'N|ab647169': 'CUZN', 'N|74c25e21': 'A1',
       'N|127ae67a': 'CU', 'H|81c21419': 'H50', 'K|9d6fe120': 'KS', 'K|c29f4f47': 'KG', 'S|04275c5a': 'NI'}
OPS = [(18, 245, 'd'), (246, 369, 'x'), (370, 709, 'm'), (710, 931, 't')]
ART = re.compile(r'^\d{2}$')
VAL = re.compile(r'^\d{1,4}(?:[–-]\d{1,4})?$')

pages = [i + 1 for i, p in enumerate(open(TXT, encoding='utf-8', errors='ignore').read().split('\f')) if 'Code ISO' in p]
T, inconnues = [], {}
with pdfplumber.open(PDF) as pdf:
    for pn in pages:
        op = next((o for a, b, o in OPS if a <= pn <= b), None)
        if not op: continue
        pg = pdf.pages[pn - 1]
        ws = [w for w in pg.extract_words(x_tolerance=1.2, extra_attrs=['size', 'fontname']) if w['upright']]
        curves = pg.curves
        for c in [w for w in ws if w['text'] == 'Code' and w['x0'] < 60]:
            y0 = c['top']
            row = sorted([w for w in ws if abs(w['top'] - y0) < 1.5 and w['x0'] > c['x1'] + 10 and len(w['text']) == 1 and w['text'] in 'PMKNSHO'], key=lambda w: w['x0'])
            cols, vusM = [], 0
            for w in row:
                cx = (w['x0'] + w['x1']) / 2
                cs = [k for k in curves if cx - 10 < (k['x0'] + k['x1']) / 2 < cx + 10 and y0 - 38 < (k['top'] + k['bottom']) / 2 < y0 - 3]
                key = tuple(sorted((round(k['x1'] - k['x0']), round(k['bottom'] - k['top']), len(k.get('pts') or k.get('points') or [])) for k in cs))
                s = w['text'] + '|' + hashlib.md5(repr(key).encode()).hexdigest()[:8]
                k = SIG.get(s)
                if k == 'M900':
                    vusM += 1
                    if vusM == 2: k = 'M900p'  # deux colonnes INOX au dessin identique : < 900 N puis > 900 N
                if not k: inconnues[s] = inconnues.get(s, 0) + 1
                cols.append((cx, k))
            if not any(k for _, k in cols): continue
            # titre du produit : la ligne en gras semi-condensé (10 à 14 pt) la plus proche au-dessus du tableau
            au = [w for w in ws if y0 - 420 < w['top'] < y0 - 5 and 'BoldSemiCn' in w['fontname'] and 9.5 <= w['size'] <= 14.5]
            lt = {}
            for w in au: lt.setdefault(round(w['top']), []).append(w)
            lt = {t: l for t, l in lt.items() if not all(re.fullmatch(r'[\d\s]+', w['text']) for w in l) and len(''.join(w['text'] for w in l)) > 2}
            titre = ''
            if lt:
                t1 = max(lt)
                ls = [t for t in lt if t1 - 18 <= t <= t1]  # titre sur deux lignes
                titre = ' '.join(' '.join(w['text'] for w in sorted(lt[t], key=lambda w: w['x0'])) for t in sorted(ls))
            # lignes d'articles sous la ligne « Code ISO »
            lignes = {}
            for w in ws:
                if y0 + 4 < w['top'] < y0 + 120: lignes.setdefault(round(w['top']), []).append(w)
            rows, prev = [], y0
            for t in sorted(lignes):
                l = sorted(lignes[t], key=lambda w: w['x0'])
                if t - prev > 14: break
                gauche = [w for w in l if w['x0'] < cols[0][0] - 12]
                if not gauche or not ART.match(gauche[0]['text']): break
                art = ' '.join(w['text'] for w in gauche).replace('​', '')
                vals = [None] * len(cols)
                for w in l:
                    if w['x0'] < cols[0][0] - 12 or not VAL.match(w['text']): continue
                    cx = (w['x0'] + w['x1']) / 2
                    i = min(range(len(cols)), key=lambda i: abs(cols[i][0] - cx))
                    if abs(cols[i][0] - cx) <= 9: vals[i] = w['text'].replace('-', '–')
                rows.append([art, vals]); prev = t
            keys = [k for _, k in cols]
            garde = [i for i, k in enumerate(keys) if k]
            rows = [[a, [v[i] for i in garde]] for a, v in rows if any(v[i] for i in garde)]
            if rows: T.append([op, pn, titre, [keys[i] for i in garde], rows])
        pg.close()
json.dump({'L': L, 'T': T}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(T), 'tableaux', Counter(t[0] for t in T), sum(len(t[4]) for t in T), 'lignes')
print('intitulés non reconnus (plastiques, composites, marques…) :', sum(inconnues.values()))
