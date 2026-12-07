"""Correspondance des désignations matière (Iscar, guide utilisateur, partie 2) et kc1.1 / mc par groupe.
Usage : python3 -I iscar_materiaux.py <iscar2.pdf> <sortie.json>
Sortie : {"kc": {"1": {"kc": 1350, "mc": 0.21, "hb": "125", "rm": "420"}, …},
          "mats": [{"g": 1, "p": 184, "d": {"FR": ["E 28-2"], "US": [...], "DIN": [...], "WNR": [...], "EN": [...], ...}}, …]}
Méthode : colonnes = n° de groupe de la ligne « Standards » ; chaque mot va à la colonne la plus proche ;
dans une colonne, les lignes proches (écart ≤ 12 pt) forment une case, rattachée à la norme dont l'étiquette
(à gauche) a le centre vertical le plus proche.
"""
import sys, re, json
import pdfplumber

PDF, OUT = sys.argv[1:3]
NORMES = [('NF/AFNOR', 'FR'), ('AISI/ASM/', 'US'), ('BS', 'BS'), ('DIN', 'DIN'), ('Werkstoff', 'WNR'), ('EN', 'EN'),
          ('GOST', 'GOST'), ('JIS', 'JIS'), ('SS', 'SS'), ('UNE', 'UNE'), ('UNI', 'UNI'), ('IS', 'IS'), ('KS', 'KS'), ('GB/YB/JB/', 'GB')]
CLE = dict(NORMES)

def lignes(words, tol=2.5):
    L = []
    for w in sorted(words, key=lambda w: (w['top'], w['x0'])):
        if L and abs(L[-1][0] - w['top']) <= tol: L[-1][1].append(w)
        else: L.append([w['top'], [w]])
    return [(t, sorted(ws, key=lambda w: w['x0'])) for t, ws in L]

def kc_page(pg):
    res = {}
    for t, l in lignes([w for w in pg.extract_words(x_tolerance=1.5) if w['upright']]):
        num = [w for w in l if re.fullmatch(r'\d{1,2}', w['text']) and 520 < w['x0'] < 545]
        if not num: continue
        g = num[-1]['text']
        kc = next((w['text'] for w in l if re.fullmatch(r'\d{3,4}', w['text']) and 380 < w['x0'] < 400), None)
        mc = next((w['text'] for w in l if re.fullmatch(r'0\.\d+', w['text']) and 435 < w['x0'] < 450), None)
        hb = next((w['text'] for w in l if re.fullmatch(r'\d{2,3}', w['text']) and 470 < w['x0'] < 500), '')
        rm = next((w['text'] for w in l if re.fullmatch(r'\d{3,4}', w['text']) and 315 < w['x0'] < 340), '')
        if kc and mc: res[g] = dict(kc=int(kc), mc=float(mc), hb=hb, rm=rm)
    return res

mats, kc = [], {}
with pdfplumber.open(PDF) as pdf:
    for pn in range(170, len(pdf.pages) + 1):
        pg = pdf.pages[pn - 1]
        txt = pg.extract_text() or ''
        if 'Kc1' in txt and 'mc' in txt and 'Group' in txt:
            kc.update(kc_page(pg.dedupe_chars()))
        if 'Material Designation in Accordance' not in txt:
            pg.close(); continue
        ws = [w for w in pg.dedupe_chars().extract_words(x_tolerance=1.5) if w['upright'] and 40 <= w['x0'] < 565 and 100 < w['top'] < 805]
        pg.close()
        L = lignes(ws)
        # ligne « Standards » : n° de groupe de chaque colonne
        st = next((l for t, l in L if l[0]['text'] == 'Standards'), None)
        if not st: continue
        cols = [((w['x0'] + w['x1']) / 2, int(w['text']), w['top']) for w in st if w['text'].isdigit()]
        if not cols: continue
        ytop = max(c[2] for c in cols) + 6
        # étiquettes de normes (x < 110) regroupées en blocs
        lab = [w for w in ws if w['x0'] < 110 and w['top'] > ytop]
        blocs = []
        for t, l in lignes(lab):
            if blocs and t - blocs[-1]['bas'] <= 4: blocs[-1]['bas'] = max(w['bottom'] for w in l)
            else: blocs.append(dict(nom=l[0]['text'], haut=t, bas=max(w['bottom'] for w in l)))
        blocs = [dict(b, c=(b['haut'] + b['bas']) / 2) for b in blocs if b['nom'] in CLE]
        # mots des cases → colonne la plus proche
        cases = {}
        for w in ws:
            if w['top'] <= ytop or w['x0'] < 108: continue
            cx = (w['x0'] + w['x1']) / 2
            i = min(range(len(cols)), key=lambda i: abs(cols[i][0] - cx))
            cases.setdefault(i, []).append(w)
        rec = [dict(g=c[1], p=pn, d={}) for c in cols]
        for i, mots in cases.items():
            grp = []
            for t, l in lignes(mots):
                if grp and t - grp[-1][-1][0] <= 12: grp[-1].append((t, l))
                else: grp.append([(t, l)])
            for g in grp:
                c = (g[0][0] + g[-1][0] + 7) / 2
                b = min(blocs, key=lambda b: abs(b['c'] - c))
                texte = ''
                for t, l in g:  # une désignation coupée en fin de ligne après un tiret se recolle sans espace
                    lt = ' '.join(w['text'] for w in l)
                    texte = texte + lt if texte.endswith('-') else (texte + ' ' + lt).strip()
                items = [re.sub(r'\s+', ' ', x).strip(' ,') for x in texte.split(';')]
                rec[i]['d'].setdefault(CLE[b['nom']], []).extend(x for x in items if x and x != '-')
        mats.extend(rec)

json.dump(dict(kc=kc, mats=mats), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('kc', len(kc), sorted(kc, key=int))
print('matières', len(mats), 'pages', mats[0]['p'] if mats else '', '→', mats[-1]['p'] if mats else '')
