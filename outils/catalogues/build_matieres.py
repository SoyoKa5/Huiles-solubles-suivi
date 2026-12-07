"""Données matières d'UsiCalc : groupes Iscar 1–41, kc1.1 / mc, vitesses par nuance et désignations par norme.
Usage : python3 -I build_matieres.py <iscar_vc.json> <iscar_mat.json> <usicalc/index.html>
Réécrit le bloc compris entre les balises DONNEES-MATIERES de la page (rien d'autre).
Sources : guide Iscar fourni — partie 1 p. 298-299 (tournage), 518-519 (tournage-gorges), 646-647 (tronçonnage),
710-711 (rainurage frontal) ; partie 2 p. 103 (filetage), 182 (kc1.1, mc), 184–274 (désignations).
Libellés français : traduction des intitulés Iscar. Masse volumique : valeur typique de la famille (pas dans Iscar).
"""
import sys, re, json

VC, MAT, PAGE = sys.argv[1:4]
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

lignes, vues = [], set()
for m in M['mats']:
    l = '|'.join([str(m['g'])] + [';'.join(dd(m['d'].get(n, []))) for n in NORMES]).rstrip('|')
    if l in vues: continue  # colonne répétée à l'identique dans le catalogue
    vues.add(l); lignes.append(l)

src = {'t': 'Iscar, guide fourni partie 1, p. 298-299 du PDF', 'g': 'Iscar, partie 1, p. 518-519', 'p': 'Iscar, partie 1, p. 646-647',
       'r': 'Iscar, partie 1, p. 710-711', 'f': 'Iscar, partie 2, p. 103', 'kc': 'Iscar, partie 2, p. 182',
       'L': 'Iscar, partie 2, p. 184 à 274'}
data = dict(src=src, N=NORMES, F=FAM, G=grp, V=vit, L='\n'.join(lignes))
bloc = ('/* DONNEES-MATIERES DEBUT : généré par outils/catalogues/build_matieres.py, ne pas modifier à la main */\n'
        'var MD=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n/* DONNEES-MATIERES FIN */')
page = open(PAGE, encoding='utf-8').read()
pat = re.compile(r'/\* DONNEES-MATIERES DEBUT.*?/\* DONNEES-MATIERES FIN \*/', re.S)
if len(pat.findall(page)) != 1: raise SystemExit('Balises DONNEES-MATIERES absentes ou en double dans ' + PAGE)
page = pat.sub(lambda _: bloc, page)
open(PAGE, 'w', encoding='utf-8').write(page)
print(f'{len(lignes)} matières, {len(grp)} groupes, bloc {len(bloc.encode()) // 1024} Ko écrit dans {PAGE}')
