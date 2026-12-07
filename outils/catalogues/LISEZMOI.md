# Données constructeur : extraction des catalogues

Ces scripts produisent `donnees/constructeur.json` (branche `main`) à partir des catalogues PDF.
Les PDF ne sont pas dans le dépôt (documents des fabricants) : placez-les dans un dossier de travail,
par exemple `/tmp/cat`, sous les noms `sandvik.pdf`, `iscar1.pdf`, `iscar2.pdf`, `hoffmann.pdf`.

Besoins : Python 3, `pdfplumber`, `pdftotext` (poppler-utils).

```sh
CAT=/tmp/cat; mkdir -p $CAT/txt $CAT/out
for f in sandvik iscar1 iscar2 hoffmann; do pdftotext -layout $CAT/$f.pdf $CAT/txt/$f.txt; done
python3 -I marks.py sandvik $CAT/sandvik.pdf $CAT/txt/sandvik.txt $CAT/out/sandvik.json
python3 -I marks.py iscar1 $CAT/iscar1.pdf $CAT/txt/iscar1.txt $CAT/out/iscar1.json
python3 -I marks.py iscar2 $CAT/iscar2.pdf $CAT/txt/iscar2.txt $CAT/out/iscar2.json
python3 -I hoffmann.py $CAT/hoffmann.pdf $CAT/txt/hoffmann.txt $CAT/out/hoffmann.json
python3 -I grades.py $CAT
python3 -I build_constructeur.py $CAT/out ../../../Huiles-solubles-suivi/donnees/constructeur.json
```

| Script | Rôle |
|---|---|
| `vert.py` | Lit les en-têtes de colonnes écrits à la verticale (noms de nuances) |
| `marks.py` | Tableaux Sandvik et Iscar : une ligne par plaquette, repères ●/○/• rattachés à la nuance de la colonne, ap et f (Iscar) |
| `hoffmann.py` | Tableaux Hoffmann : article, désignation, nuance, domaine ISO, brise-copeaux, ap, f, Vc |
| `grades.py` | Nuances : domaine ISO et zone d'application (tableau des nuances Iscar, guides de choix Sandvik), matériau de coupe (Hoffmann) |
| `build_constructeur.py` | Assemble le fichier final et le premier choix du manuel de tournage Sandvik |

Les textes descriptifs des catalogues ne sont pas recopiés : seuls des mots-clés deviennent des libellés courts.
Après une mise à jour du fichier, augmentez `VER` dans `outils/lib_constructeur.js` pour que les applis le rechargent.
