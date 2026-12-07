"""Tables des nuances (Sandvik, Iscar) : domaine ISO, position d'application, type de matériau de coupe.
Sortie : /tmp/cat/out/grades.json  {"G": {"Marque|NUANCE": {"m":..,"n":..,"iso":"P15-P35 M15-M25","rev":"Carbure CVD","u":"…","p":page}}, "known":[…]}
Les textes descriptifs des catalogues ne sont pas recopiés : seuls des mots-clés sont convertis en libellés courts.
"""
import re, json
import pdfplumber

import sys
CAT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cat'   # dossier des PDF (sandvik.pdf, iscar1.pdf, hoffmann.pdf) et des textes txt/
OUT = f'{CAT}/out/grades.json'
G = {}

def horiz(o):
    return o.get('object_type') != 'char' or abs(o.get('matrix', (1,))[0]) > 1e-6

def mat(desc):
    d = desc.lower()
    if 'cermet' in d: return 'Cermet'
    if re.search(r'\bpcd\b|diamond|diamant|\bmcd\b', d): return 'PCD'
    if re.search(r'\bcbn\b', d): return 'CBN'
    if re.search(r'ceramic|céramique|sialon|alumina|silicon nitride', d) and 'coating of' not in d: return 'Céramique'
    if re.search(r'\bcvd\b|mtcvd', d): return 'Carbure CVD'
    if re.search(r'\bpvd\b', d): return 'Carbure PVD'
    if re.search(r'uncoated|non revêtu', d): return 'Carbure non revêtu'
    return ''

def usage(desc):
    d = desc.lower(); u = []
    if re.search(r'super.?finish|précision', d): u.append('finition fine')
    elif re.search(r'\bfinish|finition', d) and not re.search(r'semi.?finish', d): u.append('finition')
    if re.search(r'semi.?finish|semi.?finition', d): u.append('semi-finition')
    if re.search(r'medium|moyen|general|général|universel', d): u.append('usage général')
    if re.search(r'rough|ébauche', d): u.append('ébauche')
    if re.search(r'interrupt|intermittent', d): u.append('coupes interrompues')
    if re.search(r'unstable|instable|défavorable', d): u.append('conditions instables')
    elif re.search(r'\bstable', d): u.append('conditions stables')
    if re.search(r'high(er)? (cutting )?speed|vitesses? de coupe élevée', d): u.append('Vc élevée')
    if re.search(r'low (to medium )?(cutting )?speed|vitesses? de coupe faible', d): u.append('Vc faible')
    return ', '.join(dict.fromkeys(u))

def mat1(desc):
    d = desc.lower()
    pats = [(r'cermet', 'Cermet'), (r'\bpcd\b|crystalline diamond', 'PCD'), (r'\bcbn grade', 'CBN'),
            (r'ceramic|sialon|silicon nitride|alumina', 'Céramique'), (r'cvd-coated|\bcvd\b', 'Carbure CVD'),
            (r'pvd-coated|\bpvd\b', 'Carbure PVD'), (r'uncoated', 'Carbure non revêtu')]
    best = None
    for p, lab in pats:
        m = re.search(p, d)
        if m and (best is None or m.start() < best[0]): best = (m.start(), lab)
    return best[1] if best else ''

# ---------- Iscar : « Turning Materials Grades Chart » (pages PDF 300-302) ----------
with pdfplumber.open(f'{CAT}/iscar1.pdf') as pdf:
    for pn in (300, 301, 302):
        pg = pdf.pages[pn - 1].filter(horiz)
        ws = pg.extract_words()
        base = sorted(w['top'] for w in ws if w['text'] == 'Base')
        prev = 80
        for b in base:
            blk = [w for w in ws if prev < w['top'] <= b + 2]
            names = [w for w in blk if re.fullmatch(r'I[A-Z]{1,2}\d+[A-Z]*', w['text']) and w['x0'] < 90]
            if names:
                n = names[0]['text']
                iso = [w['text'] for w in sorted(blk, key=lambda w: w['top']) if re.fullmatch(r'[PMKNSH]\d\d-[PMKNSH]\d\d', w['text']) and w['x0'] < 130]
                desc = ' '.join(w['text'] for w in sorted(blk, key=lambda w: (w['top'], w['x0'])) if 125 < w['x0'] < 340)
                G['Iscar|' + n] = dict(m='Iscar', n=n, iso=' '.join(iso), rev=mat(desc), u=usage(desc), p=pn)
            prev = b + 2

# ---------- Sandvik : guides de choix des nuances (pages 10-16) ----------
SV = {}
txt = open(f'{CAT}/txt/sandvik.txt', encoding='utf-8', errors='replace').read()
known = set(re.findall(r'\b(?:GC|CB|CC|CD|CT)\d{2,4}[A-Z]?\b', txt))
with pdfplumber.open(f'{CAT}/sandvik.pdf') as pdf:
    for pn in range(10, 17):
        pg = pdf.pages[pn - 1].filter(horiz)
        ws = pg.extract_words()
        ax0 = [w for w in ws if re.fullmatch(r'[PMKNSH]\d\d', w['text']) and w['top'] < 420]
        if not ax0: continue
        mx = min(w['x0'] for w in ax0)
        ax = sorted([w for w in ax0 if w['x0'] - mx < 12], key=lambda w: w['top'])
        if len(ax) < 2: continue
        zone = ax[0]['text'][0]
        (y0, v0), (y1, v1) = (ax[0]['top'], int(ax[0]['text'][1:])), (ax[-1]['top'], int(ax[-1]['text'][1:]))
        slope = (v1 - v0) / (y1 - y0)
        axx = max(w['x1'] for w in ax)
        ytop, ybot = ax[0]['top'] - 25, ax[-1]['top'] + 25
        pat = re.compile(r'(?:GC|CB|CC|CD|CT)?\d{2,4}[A-Z]?\*?|H13A\*?|S05F|S205|H10F?')
        cand = [w for w in ws if ytop < w['top'] < ybot and w['x0'] > axx and pat.fullmatch(w['text'])]
        names = {w['text'].rstrip('*') for w in cand}
        heads = [h for h in ws if h['top'] > ybot + 30 and h['text'].rstrip('*') in names]
        for w in cand:
            raw = w['text'].rstrip('*')
            n = raw if not raw.isdigit() else next((p + raw for p in ('GC', 'CB', 'CC', 'CD', 'CT') if p + raw in known), raw)
            v = v0 + (w['top'] - y0) * slope
            v = max(1, min(45, int(round(v / 5.0) * 5) or 1))
            desc = ''
            hh = [h for h in heads if h['text'].rstrip('*') == raw]
            if hh:
                h = hh[0]
                right = min([o['x0'] for o in heads if abs(o['top'] - h['top']) < 6 and o['x0'] > h['x0'] + 20] + [600])
                below = min([o['top'] for o in heads if o['top'] > h['top'] + 6 and abs(o['x0'] - h['x0']) < 40] + [h['top'] + 90])
                desc = ' '.join(x['text'] for x in ws if h['top'] + 2 < x['top'] < below - 2 and h['x0'] - 5 <= x['x0'] < right - 5)
            k = 'Sandvik|' + n
            e = SV.setdefault(k, dict(m='Sandvik', n=n, iso='', rev='', u='', p=pn))
            e['iso'] = (e['iso'] + ' ' if e['iso'] else '') + f'{zone}{v:02d}'
            e['rev'] = e['rev'] or mat1(desc) or ('CBN' if n.startswith('CB') else 'Céramique' if n.startswith('CC') else 'PCD' if n.startswith('CD') else '')
            e['u'] = e['u'] or usage(desc)
            e['approx'] = 1
G.update(SV)
json.dump(dict(G=G, known=sorted(known)), open(OUT, 'w'), ensure_ascii=False, indent=0)
print('Iscar', sum(1 for k in G if k.startswith('Iscar')), 'Sandvik', len(SV))
for k in list(G)[:5] + list(SV): print(k, G[k])

# ---------- Hoffmann : « Légende des nuances de tournage » (pages 712-716) ----------
HO = {}
with pdfplumber.open(f'{CAT}/hoffmann.pdf') as pdf:
    for pn in range(712, 717):
        ws = pdf.pages[pn - 1].extract_words()
        coat = [w for w in ws if re.search(r'CVD|PVD', w['text']) or w['text'] in ('revêtu.', 'revêtu', 'Megacoat.')]
        seen = set()
        for w in sorted(ws, key=lambda w: (w['top'], w['x0'])):
            if not re.fullmatch(r'[HCBKP][BU][0-9A-Z]\w{2,}(?:-\d)?', w['text']) or w['text'] in seen: continue
            seen.add(w['text'])
            c = sorted((abs(x['top'] - w['top'] - 5), x['text']) for x in coat if -6 <= x['top'] - w['top'] <= 14)
            ct = c[0][1] if c else ''
            n = w['text']
            if n.startswith(('KBN', 'CBN')):
                HO['Hoffmann|' + n] = dict(m='Hoffmann', n=n, iso='', rev='CBN', u='', p=pn); continue
            tech = {'H': 'Carbure', 'C': 'Cermet', 'B': 'CBN', 'K': 'Céramique', 'P': 'PCD'}.get(n[0], '')
            if n[0] == 'H' and n[1] == 'U': rev = 'Carbure non revêtu'
            elif n[0] == 'H': rev = 'Carbure CVD' if 'CVD' in ct else 'Carbure PVD' if 'PVD' in ct else 'Carbure revêtu'
            else: rev = tech + (' non revêtu' if n[1] == 'U' and tech == 'Cermet' else ' revêtu' if tech == 'Cermet' else '')
            HO['Hoffmann|' + n] = dict(m='Hoffmann', n=n, iso='', rev=rev, u='gorges et tronçonnage' if pn == 715 else '', p=pn)
G.update(HO)
json.dump(dict(G=G, known=sorted(known)), open(OUT, 'w'), ensure_ascii=False, indent=0)
print('Hoffmann', len(HO))
for k in HO: print(k, HO[k]['rev'])
