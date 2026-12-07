"""Extraction des tableaux de plaquettes à repères (●/○/•) sous des en-têtes de nuances tournés.
Sandvik (General turning tools 2026) et Iscar (Turning catalog).
Usage : python3 -I marks.py <marque> <pdf> <txt> <sortie.json> [part nparts]
"""
import sys, re, json
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pdfplumber
from vert import vwords

MARQ, PDF, TXT, OUT = sys.argv[1:5]
MK = '●○•'
AREA = set('PMKNSH')
SANDVIK = MARQ == 'sandvik'

def horiz(o):
    return o.get('object_type') != 'char' or abs(o.get('matrix', (1,))[0]) > 1e-6

def lines_of(words, tol=2.2):
    L = []
    for w in sorted(words, key=lambda w: (w['top'], w['x0'])):
        if L and abs(L[-1][0] - w['top']) <= tol:
            L[-1][1].append(w)
        else:
            L.append([w['top'], [w]])
    return [(t, sorted(ws, key=lambda w: w['x0'])) for t, ws in L]

CODE = re.compile(r'^[A-Z][A-Z0-9]{1,15}$|^[A-Z]{1,4}-[A-Z0-9]')

def designation(ws):
    out = [ws[0]]
    for w in ws[1:]:
        if w['x0'] - out[-1]['x1'] > 9 or w['text'] in MK: break
        out.append(w)
    return out

def area_bars(pg, words):
    bars = []
    letters = [w for w in words if w['text'] in AREA]
    for r in pg.rects:
        col = r.get('non_stroking_color')
        if not col or not isinstance(col, (list, tuple)) or len(col) != 3: continue
        if max(col) - min(col) < 0.2: continue
        if not (8 < r['height'] < 40 and r['width'] > 8): continue
        inside = [w for w in letters if r['x0'] - 1 <= (w['x0'] + w['x1']) / 2 <= r['x1'] + 1 and r['top'] - 2 <= w['top'] <= r['bottom'] + 2]
        if inside:
            bars.append((r['x0'], r['x1'], r['top'], r['bottom'], inside[0]['text']))
    return bars

def zones_of(lines):
    z = []
    for t, ws in lines:
        txt = ' '.join(w['text'] for w in ws)
        if txt.startswith('Imperial'): z.append((t, 'imp'))
        elif txt.startswith('Metric'): z.append((t, 'met'))
    return z

def imperial(y, zones):
    st = 'met'
    for t, k in zones:
        if t <= y: st = k
    return st == 'imp'

RANGE = re.compile(r'^\d+(?:\.\d+)?-\d+(?:\.\d+)?$')
OPS = {'finishing': 'Finition', 'medium': 'Moyen', 'roughing': 'Ébauche'}

def parse_page(pg, pno):
    hp = pg.filter(horiz)
    words = hp.extract_words(keep_blank_chars=False)
    marks = [c for c in hp.chars if c['text'] in MK]
    if not marks: return []
    allv = vwords(pg.chars)
    vw = [v for v in allv if re.search(r'\d', v['text']) and 2 <= len(v['text']) <= 9]
    if not vw: return []
    lines = lines_of([w for w in words if w['text'] not in MK])
    zones = zones_of(lines)
    bars = area_bars(pg, words)
    mlines = lines_of([dict(text=c['text'], x0=c['x0'], x1=c['x1'], top=c['top']) for c in marks])
    codes = []
    for t, ws in lines:
        if not CODE.match(ws[0]['text']): continue
        d = designation(ws)
        code = ' '.join(w['text'] for w in d)
        if not re.search(r'\d', code) or len(code.replace(' ', '')) < 5 or code.startswith(('For ', 'ISCAR')): continue
        if '(' in code or any('(' in w['text'] for w in ws[len(d):len(d) + 3]): continue
        codes.append((t, ws, d, code))
    # appariement ligne de code <-> ligne de repères : la plus proche (±6,5 pt), une seule fois
    pairs = sorted((abs(mt - t), ci, mi) for ci, (t, *_r) in enumerate(codes) for mi, (mt, _w) in enumerate(mlines) if abs(mt - t) <= 6.5)
    cu, mu, match = set(), set(), {}
    for _d, ci, mi in pairs:
        if ci in cu or mi in mu: continue
        cu.add(ci); mu.add(mi); match[ci] = mi
    rows = []
    for ci, mi in match.items():
        t, ws, d, code = codes[ci]
        mt, mws = mlines[mi]
        if SANDVIK and imperial(t, zones): continue
        y0 = min(t, mt)
        grades = []
        for m in mws:
            xc = (m['x0'] + m['x1']) / 2
            hs = [v for v in vw if abs(v['xc'] - xc) <= 4.6 and v['bottom'] <= y0 + 2 and y0 - v['bottom'] < 520]
            if not hs: continue
            h = max(hs, key=lambda v: v['bottom'])
            zone = ''
            for x0, x1, bt, bb, z in bars:
                if x0 - 0.5 <= h['xc'] <= x1 + 0.5 and bb <= h['top'] + 6 and h['top'] - bb < 120:
                    zone = z
            grades.append([h['text'], zone, 1 if m['text'] == '●' else (2 if m['text'] == '○' else 0)])
        if not grades: continue
        rest = [w['text'] for w in ws[len(d):]]
        r = dict(code=code, g=grades, rng=[x for x in rest if RANGE.match(x)], rest=rest[:14], page=pno, y=round(t))
        o = sorted((max(v['top'] - t, t - v['bottom'], 0), v['text']) for v in allv if v['text'].lower() in OPS and v['xc'] < 60)
        if o and o[0][0] < 45: r['op'] = OPS[o[0][1].lower()]
        rows.append(r)
    return rows

pages_txt = open(TXT, encoding='utf-8', errors='replace').read().split('\f')
sel = [i for i, p in enumerate(pages_txt) if re.search(r'[●○•]', p) and re.search(r'\b[A-Z]{2,5}[- ]?\d', p)]
if MARQ.startswith('iscar'):
    sel = [i for i in sel if any(re.match(r'^\s*[A-Z][A-Z0-9]{1,6}[ -][^•●○]*[●○•]', l) for l in pages_txt[i].split('\n'))]
part = int(sys.argv[5]) if len(sys.argv) > 5 else 0
nparts = int(sys.argv[6]) if len(sys.argv) > 6 else 1
sel = sel[part::nparts]
out = []
with pdfplumber.open(PDF) as pdf:
    for k, i in enumerate(sel):
        try:
            pg = pdf.pages[i]
            out += parse_page(pg, i + 1)
            pg.close()
        except Exception as e:
            print('ERR page', i + 1, e, file=sys.stderr)
        if k % 25 == 0: print(MARQ, k, '/', len(sel), len(out), file=sys.stderr, flush=True)
json.dump(out, open(OUT, 'w'), ensure_ascii=False)
print('OK', MARQ, len(out))
