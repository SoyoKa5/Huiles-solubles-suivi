# Sources des applis d'atelier

Cette branche contient de quoi modifier et reconstruire les 4 applis publiées sur la branche `main`
(https://soyoka5.github.io/Huiles-solubles-suivi/). Elle n'est pas publiée sur le site : seules les pages
de `main` le sont.

| Dossier | Contenu |
| --- | --- |
| `usicalc/index.html` | Source d'UsiCalc (aussi la version utilisée comme artefact Claude) |
| `essais/index.html` | Source d'Essais outils |
| `vie-outils/index.html` | Source de Vie des outils |
| `outils/` | Scripts de construction, moteur PDF et Excel (`lib_export.js`), module commun (`lib_commun.js`), données constructeur (`lib_constructeur.js`) |
| `outils/catalogues/` | Extraction des catalogues Sandvik, Iscar, Hoffmann vers `donnees/constructeur.json` (voir son LISEZMOI) |
| `tests/` | Tests automatiques avec des données fictives (Playwright) |

Le Suivi huiles solubles n'a pas de source à part : sa page publiée (`index.html` de `main`) est aussi sa source.

## Modifier une appli

1. Récupérer les deux branches côte à côte :
   ```sh
   git clone https://github.com/SoyoKa5/Huiles-solubles-suivi.git
   cd Huiles-solubles-suivi
   git worktree add ../sources-applis sources
   ```
2. Modifier la source dans `../sources-applis` (ou `index.html` de `main` pour le Suivi huiles).
3. Reconstruire les pages publiées :
   ```sh
   sh ../sources-applis/construire.sh .
   ```
   Besoins : Python 3 avec Pillow. Relancer le script ne double rien : chaque bloc inséré est remplacé.
4. Vérifier avec les tests (voir plus bas), puis enregistrer les deux branches : les sources sur `sources`,
   les pages reconstruites sur `main`. Le site se met à jour en une à deux minutes.

## Ce que fait la construction

1. `pwa_usicalc.py` : version installable d'UsiCalc (manifeste, service worker, icônes, lien vers Essais outils).
2. `build_exports.py huiles` : remet le moteur d'export dans le Suivi huiles.
3. `build_essais.py` et `build_vie.py` : reprennent la feuille de style d'UsiCalc et le moteur d'export.
4. `build_commun.py` : ajoute à chaque appli le bouton « Applis » (listes communes, sauvegarde des 4 applis,
   export Power BI, étiquettes QR) et relie l'appli au module commun.

## Tests

Les tests ouvrent les applis dans Chrome avec des données fictives et vérifient écrans, calculs et fichiers produits.
Servir le dossier qui contient le dépôt, puis lancer un test :

```sh
cd ..                       # dossier qui contient Huiles-solubles-suivi
python3 -m http.server 8774 &
node sources-applis/tests/b18.js
```

Chaque test indique dans son adresse le port qu'il attend. Adapter dans le test le chemin de Chrome
(`/usr/bin/google-chrome`).

## Règles

- Le dépôt est public : aucun nom de client, de machine réelle, de personne ni de donnée de production dans le code ou les tests.
- Les données des utilisateurs restent dans leur navigateur ; rien n'est envoyé.
