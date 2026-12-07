"""Données matières d'UsiCalc : groupes Iscar 1–41, kc1.1 / mc, vitesses par nuance et désignations par norme.
Usage : python3 -I build_matieres.py <iscar_vc.json> <iscar_mat.json> <usicalc/index.html> [seco_vc.json] [hoffmann.json] [hoffmann_app.json]
Réécrit le bloc compris entre les balises DONNEES-MATIERES de la page (rien d'autre).
Sources : guide Iscar fourni — partie 1 p. 298-299 (tournage), 518-519 (tournage-gorges), 646-647 (tronçonnage),
710-711 (rainurage frontal) ; partie 2 p. 103 (filetage), 182 (kc1.1, mc), 184–274 (désignations).
Libellés français : traduction des intitulés Iscar. Masse volumique : valeur typique de la famille (pas dans Iscar).
"""
import sys, re, json

VC, MAT, PAGE = sys.argv[1:4]
SECO = sys.argv[4] if len(sys.argv) > 4 else ''
HOFF = sys.argv[5] if len(sys.argv) > 5 else ''
HAPP = sys.argv[6] if len(sys.argv) > 6 else ''
V = json.load(open(VC, encoding='utf-8'))
M = json.load(open(MAT, encoding='utf-8'))

FAM = ['Acier non allié, acier moulé, acier de décolletage',
       'Acier faiblement allié et acier moulé (moins de 5 % d’éléments d’alliage)',
       'Acier fortement allié, acier moulé et acier à outils',
       'Acier inoxydable et acier moulé inoxydable',
       'Fonte grise (GG, EN-GJL)', 'Fonte à graphite sphéroïdal (GGG, EN-GJS)', 'Fonte malléable',
       'Alliage d’aluminium corroyé', 'Alliage d’aluminium de fonderie', 'Alliage de cuivre', 'Matériau non métallique',
       'Alliage réfractaire base fer', 'Alliage réfractaire base nickel ou cobalt', 'Titane et alliage de titane',
       'Acier trempé', 'Fonte coquillée', 'Fonte trempée']
# groupe : (ISO, famille, état, masse volumique typique g/cm³)
G = {1: ('P', 0, '< 0,25 % C, recuit', 7.85), 2: ('P', 0, '≥ 0,25 % C, recuit', 7.85),
     3: ('P', 0, '< 0,55 % C, trempé et revenu', 7.85), 4: ('P', 0, '≥ 0,55 % C, recuit', 7.85),
     5: ('P', 0, '≥ 0,55 % C, trempé et revenu', 7.85), 6: ('P', 1, 'recuit', 7.85),
     7: ('P', 1, 'trempé et revenu', 7.85), 8: ('P', 1, 'trempé et revenu', 7.85), 9: ('P', 1, 'trempé et revenu', 7.85),
     10: ('P', 2, 'recuit', 7.8), 11: ('P', 2, 'trempé et revenu', 7.8),
     12: ('P', 3, 'ferritique ou martensitique', 7.7), 13: ('P', 3, 'martensitique', 7.7),
     14: ('M', 3, 'austénitique, duplex', 7.9),
     15: ('K', 4, 'ferritique ou perlitique', 7.2), 16: ('K', 4, 'perlitique ou martensitique', 7.2),
     17: ('K', 5, 'ferritique', 7.1), 18: ('K', 5, 'perlitique', 7.1),
     19: ('K', 6, 'ferritique', 7.3), 20: ('K', 6, 'perlitique', 7.3),
     21: ('N', 7, 'non trempant', 2.7), 22: ('N', 7, 'trempant', 2.75),
     23: ('N', 8, '≤ 12 % Si, non trempant', 2.68), 24: ('N', 8, '≤ 12 % Si, trempant', 2.68),
     25: ('N', 8, '> 12 % Si, haute température', 2.65),
     26: ('N', 9, 'plus de 1 % Pb, décolletage', 8.5), 27: ('N', 9, 'laiton', 8.5), 28: ('N', 9, 'cuivre électrolytique', 8.93),
     29: ('N', 10, 'duroplastiques, plastiques fibrés', 1.4), 30: ('N', 10, 'caoutchouc dur', 1.2),
     31: ('S', 11, 'recuit', 7.9), 32: ('S', 11, 'trempé', 7.9),
     33: ('S', 12, 'recuit', 8.2), 34: ('S', 12, 'trempé', 8.2), 35: ('S', 12, 'moulé', 8.2),
     36: ('S', 13, 'titane pur', 4.51), 37: ('S', 13, 'alliage alpha + bêta, trempé', 4.43),
     38: ('H', 14, '55 HRC', 7.85), 39: ('H', 14, '60 HRC', 7.85), 40: ('H', 15, 'moulée', 7.4), 41: ('H', 16, '55 HRC', 7.6)}
OPS = {'tournage': 't', 'gorges': 'g', 'tronconnage': 'p', 'frontal': 'r', 'filetage': 'f'}
NORMES = ['EN', 'WNR', 'FR', 'US', 'DIN', 'BS', 'JIS', 'UNI', 'UNE', 'SS', 'GOST', 'KS', 'IS', 'GB']

kc = M['kc']
grp = []
for n in range(1, 42):
    iso, fam, etat, rho = G[n]
    k = kc[str(n)]
    hb = k['hb'] + (' HRC' if n in (38, 39, 41) else ' HB')
    t = V['groupes'].get(str(n))  # contrôle : dureté et Rm de la page tournage identiques à la page kc
    if t and t['hb'] and t['hb'] != k['hb']: print('écart HB groupe', n, t['hb'], k['hb'])
    if t and t['rm'] and k['rm'] and t['rm'] != k['rm']: print('écart Rm groupe', n, t['rm'], k['rm'])
    grp.append([iso, fam, etat, hb, k['rm'] or (t or {}).get('rm', ''), k['kc'], k['mc'], rho])

vit = {}
for op, code in OPS.items():
    rows = V['ops'].get(op, {})
    vit[code] = ['|'.join(f'{q} {a}-{b}' for q, a, b in rows.get(str(n), [])) for n in range(1, 42)]

def dd(v):
    out, seen = [], set()
    for x in v:
        k = re.sub(r'\s', '', x).upper()
        if k in seen: continue
        seen.add(k); out.append(re.sub(r'[|;\n]', '/', x))
    return out

lignes, vues, gardees = [], set(), []
for m in M['mats']:
    l = '|'.join([str(m['g'])] + [';'.join(dd(m['d'].get(n, []))) for n in NORMES]).rstrip('|')
    if l in vues: continue  # colonne répétée à l'identique dans le catalogue
    vues.add(l); lignes.append(l); gardees.append(m)

def nz(x): return re.sub(r'[\s.\-]', '', str(x)).upper()

# ---------- Seco : groupe SMG de chaque matière, vitesses par SMG ----------
SL = {'P1': 'aciers de bonne usinabilité (décolletage)', 'P2': 'aciers ferritiques faiblement alliés, C < 0,25 %',
      'P3': 'aciers ferritiques et perlitiques, C < 0,25 %, aciers cémentés', 'P4': 'aciers de construction, 0,25 % < C < 0,67 %',
      'P5': 'aciers de construction trempés et revenus, 0,25 % < C < 0,67 %', 'P6': 'aciers faiblement alliés C > 0,67 % (roulement, ressort)',
      'P7': 'aciers ferritiques C > 0,67 % (roulement, ressort)', 'P8': 'aciers à outils, aciers rapides',
      'P11': 'inox ferritiques et martensitiques', 'P12': 'aciers maraging, inox à durcissement par précipitation',
      'M1': 'inox austénitiques faciles', 'M2': 'inox austénitiques faiblement alliés', 'M3': 'inox austénitiques moyennement alliés',
      'M4': 'inox austénitiques et duplex fortement alliés', 'M5': 'inox austénitiques et duplex très difficiles',
      'K1': 'fontes grises', 'K2': 'fontes à graphite compacté', 'K3': 'fontes malléables', 'K4': 'fontes nodulaires',
      'K5': 'fontes austénitiques et bainitiques (ADI)', 'K6': 'fontes lamellaires austénitiques', 'K7': 'fontes nodulaires austénitiques',
      'N1': 'alliages d’aluminium, Si < 9 %', 'N2': 'alliages d’aluminium, 9 % < Si < 16 %', 'N3': 'alliages d’aluminium, Si > 16 %',
      'N11': 'alliages de cuivre', 'S1': 'superalliages base fer', 'S2': 'superalliages base cobalt', 'S3': 'superalliages base nickel',
      'S11': 'titane faiblement allié', 'S12': 'titane moyennement allié (alpha + bêta)', 'S13': 'titane fortement allié (bêta)',
      'H3': 'aciers cémentés 58-62 HRC', 'H5': 'aciers trempés et revenus 38-56 HRC', 'H7': 'aciers trempés 56-64 HRC, aciers à roulement',
      'H8': 'aciers à outils trempés 38-64 HRC', 'H11': 'inox martensitiques 38-50 HRC', 'H12': 'inox martensitiques à durcissement par précipitation',
      'H21': 'aciers au manganèse', 'H31': 'fontes blanches'}
# états trempés : le groupe Iscar prime sur le classement de la nuance à l'état recuit
FORCE = {38: 'H5', 39: 'H7', 40: 'H31', 41: 'H31'}
DEF = {19: 'K3', 20: 'K3', 25: 'N2', 31: 'S1', 32: 'S1', 35: 'S3', 36: 'S11', 37: 'S12'}
sm, gs, sv, src_seco = [''] * len(gardees), [''] * 41, {}, ''
if SECO:
    S = json.load(open(SECO, encoding='utf-8'))
    cle = {}
    for r in S['smg']:
        for w in re.findall(r'\d\.\d{4}', (r.get('WNR') or '') + ' ' + (r.get('EN-Nr') or '')): cle.setdefault('W' + w, r['s'])
        for k in ('EN', 'DIN', 'UNS'):
            if r.get(k):
                for x in re.split(r',\s*', r[k]): cle.setdefault('D' + nz(x), r['s'])
    from collections import Counter
    par = [Counter() for _ in range(41)]
    for i, m in enumerate(gardees):
        s_ = None
        for w in m['d'].get('WNR', []):
            if 'W' + w in cle: s_ = cle['W' + w]; break
        if not s_:
            for k in ('EN', 'DIN', 'US'):
                s_ = next((cle['D' + nz(x)] for x in m['d'].get(k, []) if 'D' + nz(x) in cle), None)
                if s_: break
        if m['g'] in FORCE: s_ = FORCE[m['g']]
        if s_: sm[i] = s_; par[m['g'] - 1][s_] += 1
    for n in range(1, 42):
        gs[n - 1] = FORCE.get(n) or (par[n - 1].most_common(1)[0][0] if par[n - 1] else DEF.get(n, ''))
    print('SMG trouvé pour', sum(1 for x in sm if x), 'matières sur', len(sm), '; groupes :', ' '.join(f'{n}:{gs[n-1] or "-"}' for n in range(1, 42)))
    for op in ('t', 'g', 'p'):
        sv[op] = {k: '|'.join(f'{q}~{a}~{b}~{c}~{pg}' for q, c, a, b, pg in v) for k, v in S[op].items()}
    src_seco = {'t': 'Seco, Tournage 2026, p. 106 à 110 du PDF', 'g': 'Seco, Tournage 2026, p. 896-897 du PDF',
                'p': 'Seco, Tournage 2026, p. 931 à 935 du PDF', 'smg': 'Seco, Tournage 2026, p. 1038 à 1049 du PDF'}

# ---------- Hoffmann : plaquettes (Vc par nuance et domaine ISO) ----------
hv, src_h = {}, ''
if HOFF:
    H = json.load(open(HOFF, encoding='utf-8'))
    agg = {}
    def nums(x): return [float(v.replace(',', '.')) for v in re.findall(r'\d+(?:,\d+)?', x or '')]
    for r in H:
        for iso, vc in ((r.get('iso'), r.get('vc')), (r.get('iso2'), r.get('vc2'))):
            if not vc or iso not in ('P', 'M', 'K', 'N', 'S', 'H', 'Ti'): continue
            v = nums(vc)
            if len(v) < 1: continue
            op = 'f' if re.search(r'\b[EI][RL]\b', r['ref']) else 't'
            k = (op, iso, r['nuance'] or '?')
            e = agg.setdefault(k, {'a': [], 'b': [], 'ap': [], 'f': [], 'p': set(), 'bc': []})
            e['a'].append(min(v)); e['b'].append(max(v)); e['ap'] += nums(r.get('ap')); e['f'] += nums(r.get('f')); e['p'].add(r['page'])
            if r.get('bc') and r['bc'] not in e['bc']: e['bc'].append(r['bc'])
    def fr(x): return ('%g' % x).replace('.', ',')
    for (op, iso, q), e in sorted(agg.items()):
        bc = ' '.join(e['bc'][:6]) + (' …' if len(e['bc']) > 6 else '')
        c = ', '.join(x for x in [('brise-copeaux ' + bc) if bc else '', ('ap ' + fr(min(e['ap'])) + '-' + fr(max(e['ap'])) + ' mm') if e['ap'] else '',
                                   ('f ' + fr(min(e['f'])) + '-' + fr(max(e['f']))) if e['f'] else ''] if x)
        pg = sorted(e['p']); pgs = str(pg[0]) if len(pg) == 1 else f'{pg[0]}-{pg[-1]}'
        hv.setdefault(op, {}).setdefault(iso, []).append(f'{q}~{int(min(e["a"]))}~{int(max(e["b"]))}~{c}~{pgs}')
    hv = {op: {iso: '|'.join(v) for iso, v in d.items()} for op, d in hv.items()}
    print('Hoffmann plaquettes :', {op: {iso: len(v.split('|')) for iso, v in d.items()} for op, d in hv.items()})
    src_h = {'t': 'Hoffmann, catalogue 57 (FR), tournage', 'f': 'Hoffmann, catalogue 57 (FR), filetage'}

src = {'t': 'Iscar, guide fourni partie 1, p. 298-299 du PDF', 'g': 'Iscar, partie 1, p. 518-519', 'p': 'Iscar, partie 1, p. 646-647',
       'r': 'Iscar, partie 1, p. 710-711', 'f': 'Iscar, partie 2, p. 103', 'kc': 'Iscar, partie 2, p. 182',
       'L': 'Iscar, partie 2, p. 184 à 274'}
# ---------- Hoffmann : tableaux « Application » (forets, tarauds, fraises, outils de tournage) ----------
happ = {}
if HAPP:
    A = json.load(open(HAPP, encoding='utf-8'))
    # colonne Hoffmann retenue pour chaque groupe Iscar : domaine ISO puis Rm ou dureté de référence du groupe
    HG = {1: ['P500'], 2: ['P750'], 3: ['P900'], 4: ['P900'], 5: ['P1100'], 6: ['P750'], 7: ['P1100'], 8: ['P1100'], 9: ['P1400'],
          10: ['P750'], 11: ['P1400'], 12: ['M900'], 13: ['M900'], 14: ['M900'], 15: ['KG', 'K'], 16: ['KG', 'K'], 17: ['KS', 'K'],
          18: ['KS', 'K'], 19: ['K'], 20: ['K'], 21: ['A1'], 22: ['A1'], 23: ['A2'], 24: ['A2'], 25: ['A3'], 26: ['CUZN'], 27: ['CUZN'],
          28: ['CU'], 33: ['NI'], 34: ['NI'], 35: ['NI'], 37: ['TI'], 38: ['H60'], 39: ['H65'], 40: ['H50', 'H55'], 41: ['H60']}
    K = list(A['L'])
    T2 = []
    for op, pn, titre, keys, rows in A['T']:
        vals = [''] * len(K)
        for j, k in enumerate(keys):
            vs = [int(x) for art, v in rows if v[j] for x in re.findall(r'\d+', v[j])]
            if vs: vals[K.index(k)] = str(min(vs)) if min(vs) == max(vs) else f'{min(vs)}-{max(vs)}'
        if not any(vals): continue
        arts = [r[0] for r in rows]
        a_ = arts[0] if len(arts) == 1 else arts[0] + ' à ' + arts[-1]
        nom = re.sub(r'(\w)- ([a-zà-ÿ])', r'\1\2', re.sub(r'[~|\n]', '-', titre or 'Outil'))  # « dé- bouchants » coupé en fin de ligne
        T2.append('~'.join([op, str(pn), nom, a_.replace('~', '-'), ','.join(vals).rstrip(',')]))
    happ = {'L': A['L'], 'K': K, 'G': [HG.get(n, []) for n in range(1, 42)], 'T': '\n'.join(T2),
            'S': {'d': 'Hoffmann, catalogue 57 (FR), perçage p. 18 à 245', 'x': 'Hoffmann, catalogue 57 (FR), filetage p. 246 à 369',
                  'm': 'Hoffmann, catalogue 57 (FR), fraisage p. 370 à 709', 't': 'Hoffmann, catalogue 57 (FR), tournage'}}
    from collections import Counter
    V2 = Counter(t.split('~')[0] for t in T2)
    print('Hoffmann tableaux Application :', dict(V2), len(happ['T']) // 1024, 'Ko')
data = dict(src=src, N=NORMES, F=FAM, G=grp, V=vit, L='\n'.join(lignes), SM=','.join(sm), GS=gs, SL=SL, SV=sv, SS=src_seco, HV=hv, HS=src_h, HA=happ)
bloc = ('/* DONNEES-MATIERES DEBUT : généré par outils/catalogues/build_matieres.py, ne pas modifier à la main */\n'
        'var MD=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n/* DONNEES-MATIERES FIN */')
page = open(PAGE, encoding='utf-8').read()
pat = re.compile(r'/\* DONNEES-MATIERES DEBUT.*?/\* DONNEES-MATIERES FIN \*/', re.S)
if len(pat.findall(page)) != 1: raise SystemExit('Balises DONNEES-MATIERES absentes ou en double dans ' + PAGE)
page = pat.sub(lambda _: bloc, page)
open(PAGE, 'w', encoding='utf-8').write(page)
print(f'{len(lignes)} matières, {len(grp)} groupes, bloc {len(bloc.encode()) // 1024} Ko écrit dans {PAGE}')
