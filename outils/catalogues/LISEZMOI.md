# Données constructeur : extraction des catalogues

Ces scripts produisent `donnees/constructeur.json` (branche `main`) à partir des catalogues PDF.
Les PDF ne sont pas dans le dépôt (documents des fabricants) : placez-les dans un dossier de travail,
par exemple `/tmp/cat`, sous les noms `sandvik.pdf`, `iscar1.pdf`, `iscar2.pdf`, `hoffmann.pdf`, `walter_t.pdf` (tournage), `walter_p.pdf` (perçage).

Besoins : Python 3, `pdfplumber`, `pdftotext` (poppler-utils).

```sh
CAT=/tmp/cat; mkdir -p $CAT/txt $CAT/out
for f in sandvik iscar1 iscar2 hoffmann walter_t walter_p; do pdftotext -layout $CAT/$f.pdf $CAT/txt/$f.txt; done
python3 -I marks.py sandvik $CAT/sandvik.pdf $CAT/txt/sandvik.txt $CAT/out/sandvik.json
python3 -I marks.py iscar1 $CAT/iscar1.pdf $CAT/txt/iscar1.txt $CAT/out/iscar1.json
python3 -I marks.py iscar2 $CAT/iscar2.pdf $CAT/txt/iscar2.txt $CAT/out/iscar2.json
python3 -I hoffmann.py $CAT/hoffmann.pdf $CAT/txt/hoffmann.txt $CAT/out/hoffmann.json
python3 -I walter.py $CAT/walter_t.pdf $CAT/txt/walter_t.txt $CAT/out/walter_t.json T
python3 -I walter.py $CAT/walter_p.pdf $CAT/txt/walter_p.txt $CAT/out/walter_pi.json P
python3 -I walter_forets.py $CAT/txt/walter_p.txt $CAT/out/walter_forets.json
python3 -I grades.py $CAT
python3 -I build_constructeur.py $CAT/out ../../../Huiles-solubles-suivi/donnees/constructeur.json
```

| Script | Rôle |
|---|---|
| `vert.py` | Lit les en-têtes de colonnes écrits à la verticale (noms de nuances) |
| `marks.py` | Tableaux Sandvik et Iscar : une ligne par plaquette, repères ●/○/• rattachés à la nuance de la colonne, ap et f (Iscar) |
| `hoffmann.py` | Tableaux Hoffmann : article, désignation, nuance, domaine ISO, brise-copeaux, ap, f, Vc |
| `grades.py` | Nuances : domaine ISO et zone d'application (tableau des nuances Iscar, guides de choix Sandvik), matériau de coupe (Hoffmann) |
| `walter.py` | Tableaux Walter : symboles ☺ 😐 ☹ (police « Select ») sous les nuances, bandeaux P/M/K/N/S/H et HC/HE/HW, f et ap |
| `walter_forets.py` | Pages forets Walter : famille, longueur (×Dc), angle de pointe, matières (CC principal, C possible) |
| `build_constructeur.py` | Assemble le fichier final et le premier choix du manuel de tournage Sandvik |

Les textes descriptifs des catalogues ne sont pas recopiés : seuls des mots-clés deviennent des libellés courts.
Après une mise à jour du fichier, augmentez `VER` dans `outils/lib_constructeur.js` pour que les applis le rechargent.

## Matières et vitesses de coupe d'UsiCalc

Trois scripts produisent le bloc `DONNEES-MATIERES` de `usicalc/index.html` (rien d'autre n'est modifié) :

```sh
CAT=/tmp/cat
python3 -I iscar_vc.py $CAT $CAT/out/iscar_vc.json
python3 -I iscar_materiaux.py $CAT/iscar2.pdf $CAT/out/iscar_mat.json
python3 -I seco_vc.py $CAT/seco26.pdf $CAT/out/seco_vc.json
python3 -I hoffmann_app.py $CAT/hoffmann.pdf $CAT/txt/hoffmann.txt $CAT/out/hoffmann_app.json
python3 -I build_matieres.py $CAT/out/iscar_vc.json $CAT/out/iscar_mat.json ../../usicalc/index.html \
        $CAT/out/seco_vc.json $CAT/out/hoffmann.json $CAT/out/hoffmann_app.json
sh ../../construire.sh ../../../Huiles-solubles-suivi
```

| Script | Rôle |
|---|---|
| `iscar_vc.py` | Vitesses Iscar par groupe matière (1 à 41) et par nuance : tournage (partie 1 p. 298-299), tournage-gorges (518-519), tronçonnage (646-647), rainurage frontal (710-711), filetage (partie 2 p. 103) |
| `iscar_materiaux.py` | kc1.1 et mc par groupe (partie 2 p. 182) et désignations de 824 colonnes matière dans 14 normes (p. 184 à 274) |
| `seco_vc.py` | Seco Tournage 2026 : Vc des plaquettes ISO carbure par nuance et SMG (p. 106-110, trois avances, durée de vie indiquée), gorges (896-897), tronçonnage 150.10 (931-935) et classement SMG des matières (1042-1049) |
| `hoffmann_app.py` | Hoffmann : tableaux « Application / vc » des forets, tarauds, fraises et outils de tournage ; les intitulés de colonnes sont des dessins, reconnus par la forme de leurs tracés (planche de contrôle relue à l'écran) |
| `build_matieres.py` | Libellés français des groupes, masse volumique typique par famille (hors catalogue), groupe SMG Seco de chaque matière (n° W.-Nr, EN, DIN ou UNS), colonne Hoffmann de chaque groupe Iscar (domaine ISO puis Rm ou dureté de référence), écriture du bloc dans la page |

Contrôles faits : pages tournage, tronçonnage, filetage, kc et correspondances (p. 200 et 219) relues sur l'image de la page.
Certains numéros W.-Nr sont imprimés arrondis à 3 décimales dans le catalogue (ex. 1.430) : ils sont gardés tels quels et marqués « … ».

Walter (Tournage et Perçage 2026) et Sandvik (General turning tools 2026, manuel de tournage) ne donnent pas de vitesse chiffrée : ils renvoient à Walter GPS et à CoroPlus Tool Guide.
Contrôles faits : Seco p. 106, 108, 109, 110 et 1046, Hoffmann p. 129 et 474 relus sur l'image de la page.
