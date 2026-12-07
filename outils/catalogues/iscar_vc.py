"""Vitesses de coupe Iscar par groupe de matière (tournage, tournage-gorges, tronçonnage, rainurage frontal, filetage).
Usage : python3 -I iscar_vc.py <dossier des PDF> <sortie.json>
Sortie : {"groupes": {"1": {rm, hb, cond}}, "ops": {"tournage": {"1": [["IC0000", 230, 380], …]}, …}, "pages": {…}}
"""
import sys, re, json
import pdfplumber

CAT, OUT = sys.argv[1:3]
PAGES = [('tournage', 'iscar1.pdf', 298), ('gorges', 'iscar1.pdf', 519), ('tronconnage', 'iscar1.pdf', 647), ('frontal', 'iscar1.pdf', 711), ('filetage', 'iscar2.pdf', 103)]
GRADE = re.compile(r'^(I[A-Z]{1,2}\d+[A-Z]*(?:/(?:I[A-Z]{1,2})?\d*)*|\d{3,4}(?:/\d{3,4})*)$')
RNG = re.compile(r'^(\d+)-(\d+)$')

def lines_of(words, tol=2.5):
    L = []
    for w in sorted(words, key=lambda w: (w['top'], w['x0'])):
        if L and abs(L[-1][0] - w['top']) <= tol: L[-1][1].append(w)
        else: L.append([w['top'], [w]])
    return [(t, sorted(ws, key=lambda w: w['x0'])) for t, ws in L]

groupes, ops = {}, {}
for op, pdfn, pn in PAGES:
    with pdfplumber.open(f'{CAT}/{pdfn}') as pdf:
        pg = pdf.pages[pn - 1].dedupe_chars()
        W = pg.width
        ws = [w for w in pg.extract_words(x_tolerance=1.5) if w['x0'] >= 0]
    lines = lines_of(ws)
    # colonne des n° de groupe : position x0 la plus fréquente des nombres à 1–2 chiffres
    cnt = {}
    for w in ws:
        if re.fullmatch(r'\d{1,2}', w['text']): cnt[round(w['x0'] / 4) * 4] = cnt.get(round(w['x0'] / 4) * 4, 0) + 1
    gx = max(cnt, key=cnt.get) if cnt else None
    heads = []
    for t, l in lines:
        for w in l:
            if not GRADE.match(w['text']): continue
            # en-tête coupé : « IC807/ » au-dessus de « 907 », ou « IC5010/ » suivi de « 4028 » sur la même ligne
            prev = next((h for h in heads if h['text'].endswith('/') and (
                (abs(h['x0'] - w['x0']) < 16 and 0 < t - h['top'] < 16) or
                (abs(h['top'] - t) < 1 and 0 <= w['x0'] - h['x1'] < 12 and not w['text'].startswith('I')))), None)
            if prev:
                prev['text'] += w['text']; prev['top'] = max(prev['top'], t); prev['x1'] = w['x1']; continue
            if w['text'].startswith('I'): heads.append(dict(text=w['text'], x0=w['x0'], x1=w['x1'], top=t))
    res = {}
    for t, l in lines:
        if gx is None: break
        num = [w for w in l if re.fullmatch(r'\d{1,2}', w['text']) and abs(w['x0'] - gx) < 9]
        if not num: continue
        grp = num[0]['text']
        toks, i, vals = [w for w in l if w['x0'] > num[0]['x1'] + 2], 0, []
        while i < len(toks):
            m = RNG.match(toks[i]['text'])
            if m: vals.append((int(m.group(1)), int(m.group(2)), toks[i]['x0'])); i += 1; continue
            if i + 2 < len(toks) and toks[i]['text'].isdigit() and toks[i + 1]['text'] in ('-', '–') and toks[i + 2]['text'].isdigit():
                vals.append((int(toks[i]['text']), int(toks[i + 2]['text']), toks[i]['x0'])); i += 3; continue
            i += 1
        hs = [h for h in heads if h['top'] < t]
        row = []
        for a, b, x in vals:
            if a > b: continue  # coquille du catalogue (ex. « 70-30 ») : ignorée
            cand = [h for h in hs if abs(h['x0'] - x) < 26]
            if not cand: continue
            h = max(cand, key=lambda h: (h['top'], -abs(h['x0'] - x)))
            if [h['text'], a, b] not in row: row.append([h['text'], a, b])  # doublons (même nuance listée deux fois)
        if row: res[grp] = row
        if op == 'tournage':
            rm = next((w['text'] for w in l if re.fullmatch(r'\d{2,4}', w['text']) and 340 < w['x0'] < 380), '')
            hb = next((w['text'] for w in l if re.fullmatch(r'\d{2,3}', w['text']) and 420 < w['x0'] < 450), '')
            cond = ' '.join(w['text'] for w in l if 160 < w['x0'] < 330)
            groupes[grp] = dict(rm=rm, hb=hb, cond=cond, y=round(t))
    ops[op] = res
json.dump(dict(groupes=groupes, ops=ops, pages={op: f'{pdfn[:-4]} p. {pn}' for op, pdfn, pn in PAGES}), open(OUT, 'w'), ensure_ascii=False, indent=0)
for op in ops: print(op, len(ops[op]), {k: ops[op][k] for k in list(ops[op])[:2]})
print(len(groupes), list(groupes.items())[:3])
