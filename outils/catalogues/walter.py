"""Extraction des tableaux de plaquettes Walter (catalogues 2026 tournage et perçage).
Repères : symboles de la police « Select » (a, b, c = visages ☺ 😐 ☹) sous des nuances écrites à la verticale,
bandeaux colorés P/M/K/N/S/H, sous-bandeaux HC/HE/HW… (matériau de coupe), f et ap sur deux lignes.
Usage : python3 -I walter.py <pdf> <txt> <sortie.json> <préfixe de page, ex. T ou P> [pages]
Sortie : [{code, g:[[nuance, zone, repère 1/2/3, matériau]], f, ap, page}]
"""
import sys, re, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pdfplumber
from vert import vwords

PDF, TXT, OUT, PFX = sys.argv[1:5]
AREA = set('PMKNSH')
SUB = {'HC', 'HE', 'HW', 'HT', 'BH', 'BL', 'DP', 'DM', 'CA', 'CN', 'CM', 'CR', 'HF'}
CODE = re.compile(r'^[A-Z][A-Z0-9]{2,15}(?:-[A-Z0-9.,]+)*-?$')
NUMD = re.compile(r'^\d+(?:,\d+)?–$')
NUM = re.compile(r'^\d+(?:,\d+)?$')
FULL = re.compile(r'^\d+(?:,\d+)?–\d+(?:,\d+)?$')

def horiz(o):
    return o.get('object_type') != 'char' or abs(o.get('matrix', (1,))[0]) > 1e-6

def lines_of(words, tol=2.2):
    L = []
    for w in sorted(words, key=lambda w: (w['top'], w['x0'])):
        if L and abs(L[-1][0] - w['top']) <= tol: L[-1][1].append(w)
        else: L.append([w['top'], [w]])
    return [(t, sorted(ws, key=lambda w: w['x0'])) for t, ws in L]

def bands(pg, words, keys):
    out = []
    lab = [w for w in words if w['text'] in keys]
    for r in pg.rects:
        col = r.get('non_stroking_color')
        if not col or not isinstance(col, (list, tuple)) or len(col) != 3: continue
        if max(col) - min(col) < 0.08: continue
        if not (8 < r['height'] < 22 and r['width'] > 8): continue
        ins = [w for w in lab if r['x0'] - 1 <= (w['x0'] + w['x1']) / 2 <= r['x1'] + 1 and r['top'] - 2 <= w['top'] <= r['bottom'] + 1]
        if ins: out.append((r['x0'], r['x1'], r['top'], r['bottom'], ins[0]['text']))
    return out

def parse_page(pg, pno):
    pg = pg.dedupe_chars()
    marks = [c for c in pg.chars if 'Select' in c.get('fontname', '') and c['text'] in 'abc']
    if not marks: return []
    hp = pg.filter(lambda o: horiz(o) and not (o.get('object_type') == 'char' and 'Select' in o.get('fontname', '')))
    words = hp.extract_words(x_tolerance=1.5)
    vw = [v for v in vwords(pg.chars) if re.search(r'\d', v['text']) and 3 <= len(v['text']) <= 9]
    if not vw: return []
    zb, sb = bands(pg, words, AREA), bands(pg, words, SUB)
    lines = lines_of(words)
    mlines = lines_of([dict(text=c['text'], x0=c['x0'], x1=c['x1'], top=c['top']) for c in marks])
    rows = []
    for li, (t, ws) in enumerate(lines):
        w0 = ws[0]
        if not CODE.match(w0['text']) or not re.search(r'\d', w0['text']) or w0['text'].count('-') > 5: continue
        ml = [m for mt, mws in mlines if abs(mt - t) <= 3.5 for m in mws]
        if not ml: continue
        g = []
        for m in ml:
            xc = (m['x0'] + m['x1']) / 2
            hs = [v for v in vw if abs(v['xc'] - xc) <= 4.6 and v['bottom'] <= t + 2 and t - v['bottom'] < 600]
            if not hs: continue
            h = max(hs, key=lambda v: v['bottom'])
            z = next((b[4] for b in zb if b[0] - .5 <= h['xc'] <= b[1] + .5 and b[3] <= h['top'] + 30 and h['top'] - b[3] < 60), '')
            s = next((b[4] for b in sb if b[0] - .5 <= h['xc'] <= b[1] + .5 and b[3] <= h['top'] + 30 and h['top'] - b[3] < 60), '')
            g.append([h['text'], z, ' abc'.index(m['text']), s])
        if not g: continue
        nxt = [w for tt, l2 in lines[li + 1:li + 3] if 3 < tt - t < 13 for w in l2]
        rng = []
        for w in ws[1:]:
            if NUMD.match(w['text']):
                hi = next((x['text'] for x in nxt if NUM.match(x['text']) and abs(x['x0'] - w['x0']) < 8), '')
                rng.append(w['text'] + hi if hi else '')
            elif FULL.match(w['text']):
                rng.append(w['text'])
        r = dict(code=w0['text'], g=g, page=f'{PFX}{pno}')
        if len(rng) >= 2: r['f'], r['ap'] = rng[0], rng[1]
        rows.append(r)
    return rows

P = open(TXT, encoding='utf-8', errors='replace').read().split('\f')
sel = [i for i, p in enumerate(P) if re.search(r'^\s*[A-Z][A-Z0-9]{2,}\S*\s.*\s[abc]{1,4}(\s|$)', p, re.M)]
if len(sys.argv) > 5: sel = [int(x) - 1 for x in sys.argv[5].split(',')]
out = []
with pdfplumber.open(PDF) as pdf:
    for k, i in enumerate(sel):
        try:
            pg = pdf.pages[i]; out += parse_page(pg, i + 1); pg.close()
        except Exception as e:
            print('ERR page', i + 1, repr(e), file=sys.stderr)
        if k % 25 == 0: print('walter', PFX, k, '/', len(sel), len(out), file=sys.stderr, flush=True)
json.dump(out, open(OUT, 'w'), ensure_ascii=False)
print('OK walter', PFX, len(out), 'pages', len(sel))
