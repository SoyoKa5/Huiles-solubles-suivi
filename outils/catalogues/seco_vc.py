"""Vitesses de coupe Seco (catalogue Tournage 2026, FR) et classement des matières en groupes SMG.
Usage : python3 -I seco_vc.py <seco26.pdf> <sortie.json>
Pages lues (numéros du PDF) : 106-110 plaquettes ISO carbure (Vc à 3 avances, durée de vie 15 min),
896-897 gorges, 931-935 tronçonnage 150.10 (f et Vc par largeur CW), 1042-1049 classement SMG des matières.
Sortie : {"smg": [{"s": "P4", "EN": "C 45E", "WNR": "1.0503", "DIN": "C 45", "FR": "XC 45"}, …],
          "t": {"P4": [["TP2501", "CNMG120408-M3, ap 2,5 mm, f 0,2-0,4", 330, 435, 107], …]},
          "g": {"P4": [["CP500", "CW 0,5-10 mm, f 0,09-0,2", 85, 115, 897]]}, "p": {…}}
"""
import sys, re, json
import pdfplumber

PDF, OUT = sys.argv[1:3]
SMG = re.compile(r'^(?:[PMKNSH]\d{1,2}|PM\d|HF\d)$')
GRADE = re.compile(r'^(?:T[PMKHS]\d{2,4}|CP\d{2,3}|TG[PKH]\d{2,4}|TX\d+|KX\d*|T25M|T350M|HX|CBN\d+[A-Z]?|CH\d{4})$')
NUM = re.compile(r'^\d{2,4}$')
FV = re.compile(r'^\d,\d{1,3}$')

def lignes(words, tol=2.0):
    L = []
    for w in sorted(words, key=lambda w: (w['top'], w['x0'])):
        if L and abs(L[-1][0] - w['top']) <= tol: L[-1][1].append(w)
        else: L.append([w['top'], [w]])
    return [(t, sorted(ws, key=lambda w: w['x0'])) for t, ws in L]

def fr(x): return ('%g' % x).replace('.', ',')

def mots(pdf, pn):
    pg = pdf.pages[pn - 1]
    ws = [w for w in pg.dedupe_chars().extract_words(x_tolerance=1.5) if w['upright'] and w['x0'] > 30]
    rects = list(pg.rects)
    pg.close()
    return ws, rects

def tournage(pdf):
    res = {}
    for pn in range(106, 111):
        ws, _ = mots(pdf, pn)
        L = lignes(ws)
        cond = {'ins': '', 'ap': '', 'vie': '15'}; grades = []; fcols = []; gmap = []
        for i, (t, l) in enumerate(L):
            txt = ' '.join(w['text'] for w in l)
            if txt.startswith('Plaquette choisie'):
                m = re.search(r':\s*(\S+)', txt); cond = {'ins': m.group(1) if m else '', 'ap': '', 'vie': '15'}; grades = []; fcols = []; continue
            m = re.search(r'\ba\s*=\s*([\d,]+)\s*mm', txt)
            if txt.startswith('Durée') and m:
                cond['ap'] = m.group(1); v = re.search(r'=\s*(\d+)\s*min', txt); cond['vie'] = v.group(1) if v else '15'; continue
            # ligne des nuances : que des nuances (les nuances 890 et 883 s'écrivent en chiffres)
            if any(GRADE.match(w['text']) for w in l) and all(GRADE.match(w['text']) or re.fullmatch(r'\d{3}', w['text']) for w in l):
                grades = list(l); fcols = []; gmap = []; continue
            if grades and sum(1 for w in l if FV.match(w['text'])) >= 2 and not fcols:
                # chaque colonne d'avance va à la nuance dont l'intitulé (centré sur ses colonnes) est le plus proche
                fcols = []
                cg = sorted((g['x0'] + g['x1']) / 2 for g in grades)
                thr = min([b - a for a, b in zip(cg, cg[1:])] or [260]) * 0.75
                for w in l:
                    if not FV.match(w['text']): continue
                    cx = (w['x0'] + w['x1']) / 2
                    g = min(grades, key=lambda g: abs((g['x0'] + g['x1']) / 2 - cx))
                    fcols.append((cx, float(w['text'].replace(',', '.')), g['text'] if abs((g['x0'] + g['x1']) / 2 - cx) < thr else None))
                continue
            if fcols and len(l) <= 2 and SMG.match(l[0]['text']):
                s = l[0]['text']
                # ligne métrique : la ligne de nombres juste au-dessus de l'étiquette SMG (la ligne en pieds/min est dessous)
                au = [(t2, l2) for t2, l2 in L[max(0, i - 3):i] if any(NUM.match(w['text']) for w in l2) and t - t2 <= 8]
                if not au: continue
                par = {}
                for w in au[-1][1]:
                    if not NUM.match(w['text']): continue
                    cx = (w['x0'] + w['x1']) / 2
                    c = min(fcols, key=lambda c: abs(c[0] - cx))
                    if abs(c[0] - cx) > 12: continue
                    if c[2]: par.setdefault(c[2], []).append((c[1], int(w['text'])))
                for g, v in par.items():
                    vs = [x[1] for x in v]; fs = [x[0] for x in v]
                    lab = f"{cond['ins']}, ap {cond['ap']} mm, f {fr(min(fs))}-{fr(max(fs))}" + ('' if cond['vie'] == '15' else f", durée de vie {cond['vie']} min")
                    res.setdefault(s, []).append([g, lab, min(vs), max(vs), pn])
    return res

def gorges(pdf, pages):
    res = {}
    for pn in pages:
        ws, _ = mots(pdf, pn)
        L = lignes(ws)
        cws = []
        for i, (t, l) in enumerate(L):
            txt = ' '.join(w['text'] for w in l)
            if l[0]['text'] == 'CW' and re.search(r'CW =\s*\d+,', txt):
                cws = [(w['x0'], l[j + 2]['text']) for j, w in enumerate(l) if w['text'] == 'CW' and j + 2 < len(l)]
                continue
            if cws and SMG.match(l[0]['text']) and len(l) >= 2:
                s, gr = l[0]['text'], ' '.join(w['text'] for w in l[1:])
                au = [(t2, l2) for t2, l2 in L[max(0, i - 3):i] if sum(1 for w in l2 if FV.match(w['text'])) >= 2 and t - t2 <= 9]
                if not au: continue
                l2 = au[-1][1]
                fs, vs, cw = [], [], []
                k = 0
                while k < len(l2) - 1:
                    a, b = l2[k]['text'], l2[k + 1]['text']
                    if FV.match(a) and NUM.match(b):
                        fs.append(float(a.replace(',', '.'))); vs.append(int(b))
                        cw.append(min(cws, key=lambda c: abs(c[0] - l2[k]['x0']))[1]); k += 2
                    else: k += 1
                if not vs: continue
                lab = f"CW {cw[0].split('-')[0]}-{cw[-1].split('-')[-1]} mm, f {fr(min(fs))}-{fr(max(fs))}"
                res.setdefault(s, []).append([gr, lab, min(vs), max(vs), pn])
    return res

def classement(pdf):
    out = []
    for pn in range(1042, 1050):
        ws, rects = mots(pdf, pn)
        hdr = {w['text']: w['x0'] for w in ws if 90 < w['top'] < 106}
        if 'W.-Nr' not in hdr: continue
        cols = sorted([(x, k) for k, x in hdr.items() if k in ('EN', 'EN-Nr', 'W.-Nr', 'DIN', 'AFNOR', 'BS', 'UNI', 'JIS', 'SS', 'UNS')])
        bandes = [r for r in rects if 30 < r['x0'] < 40 and 50 < r['x1'] < 60 and r['bottom'] - r['top'] > 6 and r['top'] > 106]
        labs = [w for w in ws if w['x0'] < 56 and SMG.match(w['text'])]
        blocs = []
        for b in bandes:
            l = [w for w in labs if b['top'] <= w['top'] <= b['bottom']]
            if l: blocs.append((b['top'], b['bottom'], l[0]['text']))
        for t, l in lignes([w for w in ws if w['x0'] >= 56 and w['top'] > 106]):
            s = next((w['text'] for w in labs if abs(w['top'] - t) < 3), None) or next((x[2] for x in blocs if x[0] <= t + 3 <= x[1]), None)
            if not s: continue
            d = {}
            for w in l:
                c = max((c for c in cols if c[0] <= w['x0'] + 6), default=None)
                if c: d.setdefault(c[1], []).append(w['text'])
            rec = {'s': s}
            for k, v in d.items():
                txt = ' '.join(v)
                rec[{'W.-Nr': 'WNR', 'AFNOR': 'FR'}.get(k, k)] = txt.replace(',', '.') if k in ('W.-Nr', 'EN-Nr') else txt
            if len(rec) > 1: out.append(rec)
    return out

with pdfplumber.open(PDF) as pdf:
    T = tournage(pdf)
    G = gorges(pdf, [896, 897])
    P = gorges(pdf, [931, 932, 933, 934, 935])
    C = classement(pdf)
json.dump(dict(smg=C, t=T, g=G, p=P), open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for k, v in (('tournage', T), ('gorges', G), ('tronçonnage', P)):
    print(k, len(v), 'SMG,', sum(len(x) for x in v.values()), 'lignes', sorted(v))
print('classement', len(C), C[:3])
