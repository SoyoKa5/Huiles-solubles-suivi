"""Assemble donnees/constructeur.json à partir des extractions (marks.py, hoffmann.py, grades.py).
Usage : python3 -I build_constructeur.py <dossier_extractions> <sortie.json>
Format (clés courtes pour limiter la taille) :
  src   : {code: libellé de la source}
  nu    : {"S|GC0000": {z:"P20", r:"≈P20", t:"Carbure CVD", u:"…", p:10, zt:"PMK"}}  (z = centres d'application, r = plages lues)
  pl    : [{s:"S", r:"CNMG 12 04 08-PM", k:"CNMG120408", b:"PM", o:"Moyen", g:[["GC0000","P",1]], ap:"", f:"", p:118}]
          Hoffmann : g:[["XX0000","P",0]], a:"25 0000", vc:"130–370", vc2, i2 (2e domaine)
  pc    : premier choix (manuel de tournage Sandvik 2014, p. 5)
"""
import sys, re, json, collections

D, OUT = sys.argv[1:3]
load = lambda n: json.load(open(f'{D}/{n}.json', encoding='utf-8'))
GR = load('grades')
known = set(GR['known'])

ISO = re.compile(r'^([A-Z]{2}[A-Z.][A-Z.])(\d{2})([0-9TX][0-9X])(\d{2}|M0)(.*)$')

def keyof(ref):
    head = ref.split(' Wiper')[0]
    c = re.sub(r'\s+', '', head)
    m = ISO.match(c)
    if not m: return re.sub(r'\s+', '', ref).upper(), ''
    k = ''.join(m.groups()[:4])
    bc = m.group(5).lstrip('-').strip()
    if 'Wiper' in ref: bc = (bc + ' Wiper').strip()
    return k, bc

def sv_name(raw):
    if raw.isdigit():
        for p in ('GC', 'CB', 'CC', 'CD', 'CT'):
            if p + raw in known: return p + raw
    return raw

def rng(s):
    a, b = s.split('-')
    return float(a), float(b)

pl = []
seen = {}
for r in load('sandvik'):
    k, bc = keyof(r['code'])
    g = [[sv_name(n), z, m] for n, z, m in r['g']]
    rec = dict(s='S', r=r['code'], k=k, b=bc, o=r.get('op', ''), g=g, p=r['page'])
    key = ('S', r['code'])
    if key in seen:
        old = seen[key]; have = {(x[0], x[1]) for x in old['g']}
        old['g'] += [x for x in g if (x[0], x[1]) not in have]
        old['o'] = old['o'] or rec['o']
        continue
    seen[key] = rec; pl.append(rec)
for part in ('iscar1', 'iscar2'):
    for r in load(part):
        k, bc = keyof(r['code'])
        g = [[n, '', 0] for n, z, m in r['g']]
        ap = f = ''
        R = r['rng']
        if len(R) >= 2: ap, f = R[-2], R[-1]
        elif len(R) == 1:
            a, b = rng(R[0])
            if b <= 0.8 and a < 0.3: f = R[0]
            else: ap = R[0]
        rec = dict(s='I', r=r['code'], k=k, b=bc, o='', g=g, ap=ap.replace('-', '–'), f=f.replace('-', '–'), p=r['page'] + (0 if part == 'iscar1' else 10000))
        key = ('I', r['code'])
        if key in seen:
            old = seen[key]; have = {x[0] for x in old['g']}
            old['g'] += [x for x in g if x[0] not in have]
            old['ap'] = old['ap'] or rec['ap']; old['f'] = old['f'] or rec['f']
            continue
        seen[key] = rec; pl.append(rec)
hseen = set()
for r in load('hoffmann'):
    if not r.get('nuance') and not r.get('type'): continue
    k, bc = keyof(r['ref'])
    isoref = bool(ISO.match(re.sub(r'\s+', '', r['ref'].split(' Wiper')[0])))
    if not isoref and not (r.get('nuance') and re.match(r'^[A-Z]{2,6}[ \-]?\d', r['ref'])): continue
    n = r.get('nuance') or ''
    if n in ('G', 'N', 'SM', 'UNI', 'ALU') or (n and len(n) <= 2): continue
    if r.get('type'): n = (n + ' ' + r['type']).strip()
    if n.split(' ')[0] in ('G', 'N', 'SM', 'UNI', 'ALU') or len(n.split(' ')[0]) <= 2: continue
    key = (r['art'], n)
    if key in hseen: continue
    hseen.add(key)
    rec = dict(s='H', r=r['ref'], k=k, b=r.get('bc', bc), o='', g=[[n, r.get('iso', ''), 0]], ap=r.get('ap', ''), f=r.get('f', ''),
               vc=r.get('vc', ''), a=r['art'], p=r['page'])
    if r.get('vc2'): rec['vc2'] = r['vc2']
    if r.get('iso2'): rec['i2'] = r['iso2']
    pl.append(rec)

# ---------- Walter (tournage + perçage) ----------
import os
SUBT = {'HC': 'Carbure revêtu', 'HE': 'Cermet revêtu', 'HW': 'Carbure non revêtu', 'HT': 'Cermet', 'BH': 'CBN', 'BL': 'CBN',
        'DP': 'PCD', 'DM': 'PCD', 'CA': 'Céramique', 'CN': 'Céramique', 'CM': 'Céramique', 'CR': 'Céramique', 'HF': 'Carbure'}
wsub = collections.defaultdict(collections.Counter)
FOR = load('walter_forets') if os.path.exists(f'{D}/walter_forets.json') else {}
FAM = {}
for pgk, v in sorted(FOR.items(), key=lambda x: int(x[0][1:])):
    m = re.match(r'^([A-Z]{1,2}\d{3,4}[A-Z]?)\b', v.get('fam', ''))
    if m and m.group(1) not in FAM: FAM[m.group(1)] = v
DRILL = re.compile(r'^([A-Z]{1,2}\d{3}[A-Z]?)-(\d{2})-(\d{2}\.\d{3})')
for part in ('walter_t', 'walter_pi'):
    if not os.path.exists(f'{D}/{part}.json'): continue
    for r in load(part):
        code = r['code'].rstrip('-')
        g = []
        for n, z, mk, sub in r['g']:
            if sub: wsub[n][sub] += 1
            if not any(x[0] == n and x[1] == z for x in g): g.append([n, z, mk])
        key = ('W', code)
        dm = DRILL.match(code)
        if key in seen:
            old = seen[key]; have = {(x[0], x[1]) for x in old['g']}
            old['g'] += [x for x in g if (x[0], x[1]) not in have]
            continue
        if dm:
            rec = dict(s='W', r=code, k=code, b='', o='', g=g, p=r['page'], t='Foret', dc=float(dm.group(3)), ld=int(dm.group(2)))
            fi = FAM.get(dm.group(1))
            if fi:
                rec['fam'] = fi.get('fam', ''); rec['typ'] = fi.get('typ', ''); rec['ang'] = fi.get('ang', '')
                mats = fi.get('mat', {})
                gm = next((mats[x[0]] for x in g if x[0] in mats), None)
                if gm: rec['mat'] = ' '.join(f'{z}{"+" if v == "CC" else ""}' for z, v in gm.items())
        else:
            k, bc = keyof(code)
            rec = dict(s='W', r=code, k=k, b=bc, o='', g=g, ap=r.get('ap', ''), f=r.get('f', ''), p=r['page'])
        seen[key] = rec; pl.append(rec)

nu = {}
def center(rg):
    m = re.fullmatch(r'([PMKNSH])(\d\d)-[PMKNSH](\d\d)', rg)
    return f'{m.group(1)}{(int(m.group(2)) + int(m.group(3))) // 2:02d}' if m else rg

for key, e in GR['G'].items():
    m, n = key.split('|')
    s = {'Sandvik': 'S', 'Iscar': 'I', 'Hoffmann': 'H'}[m]
    d = dict(t=e.get('rev', ''), u=e.get('u', ''), p=e.get('p'))
    if e.get('iso'):
        d['r'] = ('≈' if e.get('approx') else '') + e['iso']
        d['z'] = ' '.join(center(x) for x in e['iso'].split())
    nu[f'{s}|{n}'] = d
for n, c in wsub.items():
    nu[f'W|{n}'] = dict(t=SUBT.get(c.most_common(1)[0][0], ''), u='')
zc = collections.defaultdict(collections.Counter)
for r in pl:
    for n, z, mk in r['g']:
        if z: zc[f"{r['s']}|{n.split(' ')[0]}"][z] += (2 if mk == 1 else 1)
for key, c in zc.items():
    d = nu.setdefault(key, dict(t='', u=''))
    d['zt'] = ''.join(z for z, _ in c.most_common() if z in 'PMKNSH')
DOM = dict(zip('01234', 'PMKNS'))
for key, d in nu.items():
    s, n = key.split('|')
    if s != 'H' or d.get('z'): continue
    m = re.fullmatch(r'[HCBK][BU][0-9A-Z]([0-4])(\d\d)(?:-\d)?', n)
    if m and DOM[m.group(1)] in d.get('zt', DOM[m.group(1)]):
        d['z'] = DOM[m.group(1)] + m.group(2); d['r'] = d['z']

pc = {
    'src': 'SM', 'p': 5, 'cond': ['Bonnes', 'Moyennes', 'Défavorables'],
    'P': {'Ébauche': ['PR', 'GC4315', 'GC4325', 'GC4235'], 'Semi-finition': ['PM', 'GC4315', 'GC4325', 'GC4235'], 'Finition': ['PF', 'GC4315', 'GC4315', 'GC4325']},
    'M': {'Ébauche': ['MR', 'GC2025', 'GC2025', 'GC2025'], 'Semi-finition': ['MM', 'GC2015', 'GC2025', 'GC2035'], 'Finition': ['MF', 'GC2015', 'GC2015', 'GC2025']},
    'K': {'Ébauche': ['KR', 'GC3205 (fonte grise) / GC3210 (nodulaire)', 'GC3215', 'GC3215'], 'Semi-finition': ['KM', 'GC3205 (fonte grise) / GC3210 (nodulaire)', 'GC3215', 'GC3215'],
          'Finition': ['KF', 'GC3205 (fonte grise) / GC3210 (nodulaire)', 'GC3215', 'GC3215']},
}
src = {
    'S': 'Sandvik Coromant — General turning tools 2026',
    'I': 'Iscar — Turning catalog (parties 1 et 2)',
    'H': 'Hoffmann Group — catalogue 57 (FR)',
    'SM': 'Sandvik Coromant — Manuel de tournage (2014, fichier nommé « SECO »)',
    'W': 'Walter — Outils de tournage 2026 (T) et Catalogue général B Perçage 2026 (P)',
}
out = dict(v=1, src=src, nu=nu, pl=pl, pc=pc)
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
c = collections.Counter(r['s'] for r in pl)
print('plaquettes', dict(c), 'nuances', len(nu), 'taille', len(json.dumps(out, ensure_ascii=False, separators=(',', ':'))) // 1024, 'Ko')
