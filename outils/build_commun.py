"""Ajoute le module commun (listes partagées, menu Applis, sauvegarde des 4 applis,
export Power BI, étiquettes QR) aux 4 applis publiées dans le dépôt.

Usage : python3 tools/build_commun.py <dépôt>
À lancer après build_essais.py, build_vie.py et pwa_usicalc.py (qui réécrivent leurs pages).
Relancer le script remplace le bloc déjà inséré (entre /*@COMMUN-DEBUT@*/ et /*@COMMUN-FIN@*/).
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
repo = sys.argv[1]
lib = open(os.path.join(HERE, 'lib_commun.js'), encoding='utf-8').read()
exp = open(os.path.join(HERE, 'lib_export.js'), encoding='utf-8').read()
exp = exp.replace('/*HW*/', open(os.path.join(HERE, 'helv_widths.txt'), encoding='utf-8').read().strip())

BTN = ('<button class="at-btn" id="at-btn" type="button" aria-label="Applis de l’atelier, sauvegarde et export Power BI">'
       '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/>'
       '<rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/>'
       '<rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg><span>Applis</span></button>')

ADAPT = {
    'index.html': ("""ATELIER.init({app:'huiles',toast,
  machines:{list:()=>S.machines,nom:m=>m.nom,renommer:(m,n)=>{m.nom=n},
    creer:n=>{const m={id:uid(),nom:n,produit:S.produits[0]?S.produits[0].id:'',freq:7};S.machines.push(m);return m}},
  enregistrer:r=>{saveCache();if(r)refresh()},
  ouvrirMachine:m=>{rM=m.id;pref('rm',rM);if(location.hash!=='#releve')location.hash='releve';else go('releve')}});""",
                   '<span class="badge" id="sync">'),
    'usicalc/index.html': ("""ATELIER.init({app:'usicalc',toast,
  machines:{list:()=>S.machines,nom:m=>[m.marque,m.modele].filter(Boolean).join(' '),
    renommer:(m,n)=>{const q=String(m.marque||'');if(q&&n.toLowerCase().startsWith(q.toLowerCase()+' '))m.modele=n.slice(q.length+1);else{m.marque='';m.modele=n}},
    creer:n=>{const m={id:uid(),marque:'',modele:n};S.machines.push(m);return m}},
  enregistrer:r=>{saveCache();if(r)refresh()},
  ouvrirMachine:m=>{active=m.id;pref('active',active);if(location.hash!=='#calcul')location.hash='calcul';else refresh();toast('Machine '+mName(m)+' sélectionnée pour les calculs')}});""",
                           '<a class="badge lnk" id="dlink"'),
    'essais/index.html': ("""ATELIER.init({app:'essais',toast,
  outils:{list:()=>S.cat,creer:o=>{const x={...o,id:uid()};S.cat.push(x);return x},recoit:true},
  enregistrer:r=>{save();if(r)refresh()}});""",
                          '<a class="badge lnk" id="dlink"'),
    'vie-outils/index.html': ("""(()=>{let nA=0,nM=0,MV=null;
ATELIER.init({app:'vie',toast,
  machines:{list:()=>S.machines,nom:m=>m.nom,renommer:(m,n)=>{trace(`Machine renommée depuis la liste commune : ${m.nom} → ${n}`);m.nom=n},
    creer:n=>{const m={id:uid(),nom:n,note:'',positions:[]};S.machines.push(m);trace(`Machine ajoutée depuis la liste commune : ${n}`);return m}},
  outils:{list:()=>S.outils,creer:o=>{const x={id:uid(),...o};S.outils.push(x);nA++;return x},maj:()=>{nM++},
    prep:()=>{MV=new Map();live().forEach(e=>{if(isFin(e)&&num(e.pieces)>0){if(!MV.has(e.outilId))MV.set(e.outilId,[]);MV.get(e.outilId).push(num(e.pieces))}})},
    mesure:o=>{const P=MV&&MV.get(o.id);return P&&P.length?{vie:Math.round(P.reduce((a,b)=>a+b,0)/P.length*10)/10,nVie:P.length}:null}},
  enregistrer:r=>{if(nA)trace(`Référentiel : ${nA} outil(s) ajouté(s) depuis la liste commune (Essais outils)`);if(nM)trace(`Référentiel : ${nM} outil(s) mis à jour depuis la liste commune (Essais outils)`);nA=nM=0;save();if(r)refresh()},
  ouvrirMachine:m=>{curM=m.id;pref('curM',curM);if(location.hash!=='#saisie')location.hash='saisie';else refresh()}})})();""",
                              '<a class="badge lnk" id="dlink"'),
}

BLOCK = re.compile(r'<script>/\*@COMMUN-DEBUT@\*/.*?/\*@COMMUN-FIN@\*/</script>\n?', re.S)
ABLOCK = re.compile(r'/\*@ADAPT-DEBUT@\*/.*?/\*@ADAPT-FIN@\*/\n?', re.S)
MAIN = '<script>\n{\n'
# Le moteur PDF/Excel est privé au module commun : les applis gardent le leur dans leur propre bloc.
first = 'const ATELIER=(()=>{\n'
assert lib.count(first) == 1
pre = lib.replace(first, first + exp + '\n', 1)
for rel, (adapter, anchor) in ADAPT.items():
    p = os.path.join(repo, rel)
    s = open(p, encoding='utf-8').read()
    s = BLOCK.sub('', s)
    s = ABLOCK.sub('', s)
    if 'id="at-btn"' not in s:
        if s.count(anchor) != 1:
            raise SystemExit(f'{rel} : repère du bouton trouvé {s.count(anchor)} fois')
        s = s.replace(anchor, BTN + anchor)
    if s.count(MAIN) != 1:
        raise SystemExit(f'{rel} : script principal trouvé {s.count(MAIN)} fois')
    i = s.index(MAIN)
    j = s.index('</script>', i)
    k = s.rindex('}', i, j)
    s = s[:k] + '/*@ADAPT-DEBUT@*/\n' + adapter + '\n/*@ADAPT-FIN@*/\n' + s[k:]
    s = s[:i] + '<script>/*@COMMUN-DEBUT@*/\n' + pre.rstrip() + '\n/*@COMMUN-FIN@*/</script>\n' + s[i:]
    open(p, 'w', encoding='utf-8').write(s)
    print(f'{rel} : module commun ajouté ({len(pre)//1024} Ko) et appli reliée')
