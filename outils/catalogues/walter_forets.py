"""Informations de page des forets Walter (catalogue perçage 2026) : type, famille, longueur (×Dc),
angle de pointe et aptitude par matière (CC = application principale, C = possible) pour chaque nuance.
Usage : python3 -I walter_forets.py <txt> <sortie.json>
Sortie : {"P30": {typ, fam, ld, ang, mat: {"WXX00XX": {"P": "CC", "M": "C"}}}}
"""
import sys, re, json

TXT, OUT = sys.argv[1:3]
P = open(TXT, encoding='utf-8', errors='replace').read().split('\f')
HEAD = re.compile(r'^(.*?\b)P\s+M\s+K\s+N\s+S\s+H(\s+O)?\s*$')
out = {}
for i, p in enumerate(P):
    L = p.split('\n')
    info = {}
    for j, l in enumerate(L):
        m = HEAD.match(l)
        if not m: continue
        cols = {}
        pos = len(m.group(1))
        for z in ('PMKNSHO' if m.group(2) else 'PMKNSH'):
            idx = l.index(z, pos)
            cols[z] = idx
            pos = idx + 1
        mat = {}
        for l2 in L[j + 1:j + 6]:
            t = re.match(r'^\s*(W[A-Z]\d{2}[A-Z]{2}|[A-Z]{2,3}\d{0,2}[A-Z]{0,2})\s{2,}(.*)$', l2)
            if not t or not re.search(r'\bC{1,2}\b', t.group(2)): continue
            row = {}
            for mm in re.finditer(r'\bC{1,2}\b', l2):
                c = mm.start() + len(mm.group(0)) / 2
                z = min(cols, key=lambda z: abs(cols[z] - c))
                if abs(cols[z] - c) <= 4: row[z] = mm.group(0)
            if row: mat[t.group(1)] = row
        if mat: info['mat'] = mat
        break
    if not info: continue
    txt = [l.strip() for l in L if l.strip()]
    typ = next((l for l in txt[:8] if re.match(r'^(Foret|Outil|Alésoir|Plaquette)', l)), '')
    fam = next((re.sub('​', '', l) for l in txt[:10] if re.match(r'^[A-Z]{1,2}\d{3,4}[A-Z]?\b', l)), '')
    ld = next((m.group(1) for l in txt[:14] for m in [re.match(r'^(\d+(?:,\d+)?)\s?×\s?Dc$', l)] if m), '')
    ang = next((m.group(1) for l in txt[:16] for m in [re.match(r'^(1[2-4]\d)°', l)] if m), '')
    info.update(typ=typ, fam=fam.strip(), ld=ld, ang=ang)
    out[f'P{i + 1}'] = info
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=0)
print('pages', len(out))
