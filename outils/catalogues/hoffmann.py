"""Extraction des tableaux de plaquettes du catalogue Hoffmann Group (FR, éd. 57).
Usage : python3 -I hoffmann.py <pdf> <txt> <sortie.json>
Sortie : une ligne par (article, nuance) :
{art:"25 0000", ref:"CNMG 120408", nuance:"XX1000", type:"", iso:"P", iso2:"", bc:"SM", ap:"0,3–4", f:"0,2–0,5", vc:"130–370", vc2:"", page:735}
"""
import sys, re, json
import pdfplumber

PDF, TXT, OUT = sys.argv[1:4]
CELL = {'eShop', '–', '-'}
ISO = {'P', 'M', 'K', 'N', 'S', 'H', 'UNI', 'Ti'}
NUM = re.compile(r'^\d+(?:,\d+)?$')
ARTP = re.compile(r'\((\d\d \d{4}(?:[,–\-]\s?\d\d \d{4})*)\)')

def lines_of(words, tol=2.6):
    L = []
    for w in sorted(words, key=lambda w: (w['top'], w['x0'])):
        if L and abs(L[-1][0] - w['top']) <= tol:
            L[-1][1].append(w)
        else:
            L.append([w['top'], [w]])
    return [(t, sorted(ws, key=lambda w: w['x0'])) for t, ws in L]

def xc(w): return (w['x0'] + w['x1']) / 2

def nearest(cols, x, tol=26):
    best = min(range(len(cols)), key=lambda i: abs(cols[i][1] - x))
    return best if abs(cols[best][1] - x) <= tol else None

def ranges(ws):
    """« 0,2 – 1,5 » -> plage ; « – » isolé -> vide ; nombre seul -> valeur. [(texte, x_centre)]"""
    out, i = [], 0
    while i < len(ws):
        w = ws[i]
        if NUM.match(w['text']) and i + 2 < len(ws) and ws[i + 1]['text'] == '–' and NUM.match(ws[i + 2]['text']):
            out.append((f"{w['text']}–{ws[i + 2]['text']}", (w['x0'] + ws[i + 2]['x1']) / 2)); i += 3
        elif w['text'] in ('–', '-'):
            out.append(('', xc(w))); i += 1
        elif NUM.match(w['text']):
            out.append((w['text'], xc(w))); i += 1
        else:
            i += 1
    return out

def arts_in(text):
    m = ARTP.search(text)
    return set(re.findall(r'\d\d \d{4}', m.group(1))) if m else None

def parse_page(pg, pno):
    hp = pg.filter(lambda o: o.get('object_type') != 'char' or abs(o.get('matrix', (1,))[0]) > 1e-6)
    ws = [w for w in hp.extract_words(x_tolerance=1.5) if w['x0'] < 590 and w['x1'] > 30]
    lines = lines_of(ws)
    heads = [k for k, (t, l) in enumerate(lines) if l[0]['text'] in ('Nuance', 'Type') and len(l) >= 2 and l[0]['x0'] < 120]
    out = []
    for hi, k in enumerate(heads):
        t0, hl = lines[k]
        kind = 'nuance' if hl[0]['text'] == 'Nuance' else 'type'
        cols = [(w['text'], xc(w)) for w in hl[1:] if kind == 'nuance' or re.fullmatch(r'[A-Z0-9][A-Z0-9\-./]*', w['text'])]
        if not cols: continue
        end = heads[hi + 1] if hi + 1 < len(heads) else len(lines)
        block = lines[k + 1:end]
        rows, art_pending = [], None
        info = {f: [None] * len(cols) for f in ('iso', 'iso2', 'bc', 'ap', 'f', 'vc', 'vc2')}
        over = []
        isorows = 0
        bc_next = False
        standalone = []
        first_col = min(c[1] for c in cols)
        for t, l in block:
            txt = ' '.join(w['text'] for w in l)
            if len(l) >= 2 and re.fullmatch(r'\d\d', l[0]['text']) and re.fullmatch(r'\d{4}', l[1]['text']) and l[0]['x0'] < 120:
                art = l[0]['text'] + ' ' + l[1]['text']
                rest = l[2:]
                if any(w['text'] in CELL for w in rest):
                    rows.append([art, rest, t]); art_pending = None
                else:
                    art_pending = (art, t, rest)
                continue
            cells = [w for w in l if w['text'] in CELL and w['x0'] > first_col - 40]
            if not cells and len(l) >= 2 and re.fullmatch(r'[A-Z]{4}', l[0]['text']) and re.fullmatch(r'[0-9T]{6}', l[1]['text']) and l[0]['x0'] < first_col - 40:
                standalone.append((t, l[0]['text'] + ' ' + l[1]['text'])); continue
            if cells and art_pending and abs(t - art_pending[1]) < 16:
                rows.append([art_pending[0], art_pending[2] + [w for w in l if w['x0'] > 100], t]); art_pending = None; continue
            first = l[0]['text']
            if bc_next:
                bc_next = False
                for w in l:
                    j = nearest(cols, xc(w))
                    if j is not None and w['text'] not in CELL:
                        info['bc'][j] = (info['bc'][j] + ' ' if info['bc'][j] else '') + w['text']
                continue
            if all(w['text'] in ISO | CELL | {'​'} for w in l) and any(w['text'] in ISO for w in l):
                key = 'iso' if isorows == 0 else 'iso2'; isorows += 1
                for w in l:
                    j = nearest(cols, xc(w))
                    if j is not None and w['text'] in ISO: info[key][j] = w['text']
                continue
            if first == 'Brise-copeaux':
                if len(l) == 1: bc_next = True
                for w in l[1:]:
                    j = nearest(cols, xc(w))
                    if j is not None and w['text'] not in CELL:
                        info['bc'][j] = (info['bc'][j] + ' ' if info['bc'][j] else '') + w['text']
                continue
            field = None
            if first == 'a' and any(w['text'] == 'mm' for w in l): field = 'ap'
            elif first == 'f' and any(w['text'] == 'mm/tr' for w in l): field = 'f'
            elif first == 'v' and 'principale' in txt: field = 'vc'
            elif first == 'v' and 'secondaire' in txt: field = 'vc2'
            if field:
                unit = next((w for w in l if w['text'] in ('mm', 'mm/tr', 'm/min')), None)
                if unit is None: continue
                vals = ranges([w for w in l if w['x0'] > unit['x1']])
                arts = arts_in(txt)
                tgt = info[field] if arts is None else [None] * len(cols)
                if len(vals) == 1 and len(cols) > 1:
                    for j in range(len(cols)): tgt[j] = vals[0][0] or None
                else:
                    for v, x in vals:
                        j = nearest(cols, x, 30)
                        if j is not None: tgt[j] = v or None
                if arts is not None: over.append((field, arts, tgt))
        refs_block = []
        for art, rest, t in rows:
            d = [w['text'] for w in rest if w['text'] not in CELL and w['x1'] < first_col - 12 and not (kind == 'type' and re.fullmatch(r'[A-Z]{2,4}\d+[A-Z]?[\w\-]*', w['text']) and not re.fullmatch(r'[0-9T]{6}', w['text']))]
            refs_block.append((art, ' '.join(d).replace('\u200b', '').strip(), t))
        for art, rest, t in rows:
            desig, grade_in_row, cellw = [], None, []
            for w in rest:
                if w['text'] in CELL and w['x0'] > first_col - 40: cellw.append(w)
                elif not cellw and kind == 'type' and re.fullmatch(r'[A-Z]{2,4}\d+[A-Z]?[\w\-]*', w['text']) and not re.fullmatch(r'[0-9T]{6}', w['text']): grade_in_row = w['text']
                elif not cellw and w['x1'] < first_col - 12: desig.append(w['text'])
            ref = ' '.join(desig).replace('​', '').strip()
            if not ref and kind == 'type':
                cand = [(abs(t2 - t), -t2, r2) for a2, r2, t2 in refs_block if r2] + [(abs(t2 - t), -t2, r2) for t2, r2 in standalone]
                if cand: ref = min(cand)[2]
            if not ref: continue
            for w in cellw:
                if w['text'] != 'eShop': continue
                j = nearest(cols, xc(w))
                if j is None: continue
                rec = dict(art=art, ref=ref, page=pno)
                if kind == 'nuance': rec['nuance'] = cols[j][0]
                else: rec['nuance'] = grade_in_row or ''; rec['type'] = cols[j][0]
                for f in info:
                    v = info[f][j]
                    for field, arts, tgt in over:
                        if field == f and art in arts and tgt[j]: v = tgt[j]
                    if v: rec[f] = v
                out.append(rec)
    return out

P = open(TXT, encoding='utf-8', errors='replace').read().split('\f')
sel = [i for i, p in enumerate(P) if 'eShop' in p and re.search(r'\bNuance\b|\bType\b', p) and re.search(r'm/min|mm/tr', p)]
if len(sys.argv) > 4: sel = [int(x) - 1 for x in sys.argv[4].split(',')]
out = []
with pdfplumber.open(PDF) as pdf:
    for k, i in enumerate(sel):
        try:
            pg = pdf.pages[i]
            out += parse_page(pg, i + 1)
            pg.close()
        except Exception as e:
            print('ERR page', i + 1, repr(e), file=sys.stderr)
        if k % 25 == 0: print('hoffmann', k, '/', len(sel), len(out), file=sys.stderr, flush=True)
json.dump(out, open(OUT, 'w'), ensure_ascii=False)
print('OK hoffmann', len(out), 'pages', len(sel))
