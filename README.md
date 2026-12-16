# Suivi huiles solubles

Appli mobile de suivi de la concentration des huiles solubles, machine par machine :
lecture au réfractomètre × facteur du produit, plage visée selon la matière usinée,
calcul d'appoint, graphiques, analyse et comparaison des produits.

Elle s'installe sur le téléphone, fonctionne sans connexion et garde les relevés sur l'appareil.

Le dépôt contient aussi **UsiCalc atelier** (dossier `usicalc/`) : calculs d'usinage et fiches machines.
Le fluide de coupe se suit dans le Suivi huiles solubles et les essais dans Essais outils ; la maintenance
aura son appli. Les données de maintenance, de fluide et d'essais déjà saisies dans UsiCalc restent dans
sa sauvegarde et dans l'export Power BI.

| Appli | Adresse |
|---|---|
| Suivi huiles solubles | https://soyoka5.github.io/Huiles-solubles-suivi/ |
| UsiCalc atelier | https://soyoka5.github.io/Huiles-solubles-suivi/usicalc/ |
| Essais outils | https://soyoka5.github.io/Huiles-solubles-suivi/essais/ |
| Vie des outils | https://soyoka5.github.io/Huiles-solubles-suivi/vie-outils/ |

**Essais outils** (dossier `essais/`) : essais de nouvelles plaquettes, forets ou fraises face à la référence actuelle,
avec plusieurs références comparées, coût complet par pièce (outil, temps machine, changements d'arête),
critères de réussite, décision et actions de suivi, rapport PDF par essai, bilan PDF et classeur Excel.
Onglet Essais : synthèse PDF et synthèse Excel des essais affichés (deux boutons), et liste des plaquettes actuelles
importée depuis Excel ou CSV (base de l'armoire comprise) ou reprise de Vie des outils sur le même appareil,
pour remplir une référence d'essai en un clic (fournisseur, prix, arêtes, durée de vie mesurée).

**Vie des outils** (dossier `vie-outils/`) : prévue pour un poste informatique d'atelier. Le régleur note chaque
changement d'arête ou d'outil (machine, position, outil retiré, compteur pièces, raison, typologie de pièce).
L'appli calcule la durée de vie réelle par position, par référence et par typologie, et le coût par pièce
(prix ÷ arêtes ÷ pièces par arête). Saisies numérotées et horodatées au nom du régleur ; une correction exige un motif
et garde l'historique ; une saisie annulée reste visible. Référentiel outils importable depuis Excel ou CSV.
Fiche papier PDF par machine, rapport PDF et classeur Excel (journal et traçabilité inclus).
Un **changement de série** remet la position à vierge (plus d'outil en place ni de référence gardée, compteur reparti) ;
quand un autre outil est monté, l'ancien est retiré de la position. La fiche papier reprend les positions avec leur réalisation
(durée de vie moyenne, dernier et prochain changement), les changements déjà saisis du mois (pièces réalisées, visa du régleur),
une grille pré-remplie par position avec colonne Visa, et le visa du responsable.

**Rapports** : l'appli des huiles solubles sort un rapport PDF et un classeur Excel avec graphiques
(vue Analyse, selon la période et les filtres choisis). Tous les fichiers sont fabriqués sur le téléphone.


## Commun aux 4 applis (bouton « Applis » en haut de chaque appli)

Sur un même appareil, les 4 applis partagent :
- **une liste de machines** : une machine ajoutée dans une appli est proposée dans les autres (reprise d'office
  dans une appli encore vide) ; un nouveau nom donné dans le menu ou dans une appli suit partout ;
  une machine retirée d'une appli n'y est plus proposée ;
- **une liste d'outils** entre Vie des outils et Essais outils (même fournisseur + même référence),
  avec la durée de vie mesurée dans Vie des outils ;
- **la sauvegarde des 4 applis** en un seul fichier, avec restauration et rappel chaque semaine ;
- **l'export Power BI** : un classeur Excel, une table par feuille, colonnes fixes (Machines, Huiles_Releves,
  Vie_Changements, Outils, Essais, Essais_References, Essais_Resultats, UsiCalc_*), dates au format date,
  colonne Appareil pour assembler les fichiers de plusieurs appareils dans Power BI (connecteur Dossier) ;
- **les étiquettes QR des machines** (PDF) : le QR code ouvre l'appli directement sur la machine.

Vie des outils calcule aussi les **besoins en plaquettes** (onglet Besoins) : pièces prévues par machine,
plaquettes et boîtes à commander d'après la durée de vie mesurée, stock déduit, export PDF et Excel.
Vie des outils propose aussi la **clôture mensuelle** (Données) : PDF du mois à signer avec l'empreinte
SHA-256 des saisies, saisies du mois verrouillées, réouverture avec motif tracée.
Essais outils reprend les fins de vie notées dans Vie des outils comme résultats d'essai (bouton
« Depuis Vie des outils » dans un essai), depuis le même appareil ou un fichier de sauvegarde.

Rien n'est envoyé : tout reste dans le navigateur de l'appareil. Chaque appareil a ses propres données.

## Données constructeur (Vie des outils et Essais outils)

`donnees/constructeur.json` regroupe les plaquettes relevées dans les catalogues Sandvik Coromant
(General turning tools 2026), Iscar (Turning catalog), Hoffmann Group (catalogue 57) et Walter
(Outils de tournage 2026, Perçage 2026 : plaquettes et forets carbure) : désignation,
brise-copeaux, nuances proposées, domaine ISO, conditions de départ (ap, f, Vc quand le catalogue les donne)
et page du catalogue. Le fichier est téléchargé une fois puis gardé hors connexion.
- **Vie des outils** complète tout seul les arêtes, la nuance et le domaine ISO restés vides au référentiel
  (jamais une valeur saisie), note l'opération au journal et affiche la fiche constructeur dans la fiche outil.
- **Essais outils** cherche aussi dans ces catalogues depuis le filtre des listes de plaquettes et affiche
  la fiche constructeur sous la référence saisie.
Le nombre d'arêtes vient de la désignation ISO (forme, dépouille, plaquette une ou deux faces).
Les « nuances comparables » sont des nuances d'autres marques classées dans le même domaine ISO par les
catalogues : une piste d'essai, pas une équivalence garantie par les fabricants.

## Publication : sources privées, version compressée publique

- **Ce dépôt (`atelier-sources`, privé)** contient les sources, le README, les notes et les outils.
- **Le dépôt public `Huiles-solubles-suivi`** ne contient que la version compressée (sans commentaires), produite par `outils/construire.mjs`. Il est servi par GitHub Pages à l'adresse `https://soyoka5.github.io/Huiles-solubles-suivi/`, inchangée.
- À chaque envoi sur `main`, l'action **Publier la version compressée** (`.github/workflows/publier.yml`) construit puis remplace le contenu du dépôt public par un seul commit : ni l'historique ni les sources n'y apparaissent.
- Secret requis dans ce dépôt : **`JETON_PUBLICATION`**, un jeton GitHub « fine-grained » limité au dépôt public, droit **Contents : Read and write**. Il expire : le renouveler avant la date indiquée par GitHub, sinon la publication échoue (le site reste en ligne avec la version précédente).
- Construire en local : `npm ci` puis `npm run construire` (résultat dans `publie/`, non suivi par git).
- Limite : le code téléchargé par le navigateur reste lisible par qui le cherche. La compression le rend seulement plus difficile à lire.

## Installer sur le téléphone

- **Android (Chrome)** : ouvrez l'adresse, puis touchez « Installer » dans l'appli
  (ou menu ⋮ > « Installer l'application »).
- **iPhone (Safari)** : ouvrez l'adresse, touchez Partager > « Sur l'écran d'accueil » > « Ajouter ».

## Reprendre les relevés de la version Claude

Dans la version Claude : Réglages > « Copier une sauvegarde ».
Dans l'appli installée : Réglages > « Restaurer une sauvegarde », collez le texte, puis « Remplacer les données ».

Pour UsiCalc : version Claude, Données > « Copier les données » ; appli installée, Données > Restaurer,
collez le texte, puis « Remplacer les données ».

## À savoir

- Chaque téléphone garde ses propres relevés : pas de partage entre appareils ni entre opérateurs.
- Enregistrez une sauvegarde régulièrement (Réglages > « Enregistrer une sauvegarde ») ;
  elle sert aussi à changer de téléphone. L'appli le rappelle au bout de 30 jours.
- Dépôt public : le code et les produits préréglés sont visibles, aucune machine n'est préenregistrée.
  Les données saisies ne quittent jamais le téléphone : pas de compte, aucun envoi.
  Seules les polices d'écriture sont chargées depuis Google Fonts.
- Mise à jour : remplacez les fichiers du dépôt ; l'appli se met à jour à la prochaine ouverture avec connexion.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | L'appli (interface, calculs, stockage sur le téléphone) |
| `sw.js` | Fonctionnement hors connexion et mises à jour |
| `manifest.webmanifest` | Nom, couleurs et icônes pour l'installation |
| `icon-*.png`, `apple-touch-icon.png` | Icônes |

Les plages par matière préréglées sont des propositions de départ, à valider avec les fournisseurs
(IGOL pour l'USISPACE 6100 BF, Quaker Houghton pour le HOCUT 4260). Les valeurs de facteur et de
concentration globale viennent des fiches techniques des produits.

## Sources et reconstruction

Les sources des applis, les scripts de construction et les tests sont sur la branche
[`sources`](https://github.com/SoyoKa5/Huiles-solubles-suivi/tree/sources) (non publiée sur le site).
Son fichier README explique comment modifier une appli et reconstruire les pages de cette branche.


## Atelier (`/atelier/`)
Appli unique qui regroupe les 4 applis : **Machines** (positions, saisie express d'un changement d'arête, relevé d'huile, calcul de coupe, fiche papier), **Calculs** et **Bureau**. Les écrans de Bureau et de Calculs (journal, analyse, huiles, essais, besoins, référentiel, données, réglages, calculs UsiCalc) sont ceux des applis existantes, affichés dans Atelier sans leur bandeau ni leurs onglets (mode `embed`, activé automatiquement quand une appli est affichée dans Atelier). Les données restent les mêmes (localStorage partagé).

### Anciennes adresses
Depuis l'étape 4, les adresses des 4 applis renvoient vers l'écran correspondant d'Atelier (racine → accueil, `vie-outils/#journal` → Journal, `essais/#analyse` → Essais > Analyse…). Les étiquettes QR `…#machine=<nom>` ouvrent la page de la machine dans Atelier. Pour ouvrir une ancienne appli telle quelle, ajouter `?direct=1` à son adresse (ex. `vie-outils/?direct=1`).

### Mises à jour et accessibilité
- La version d'Atelier est affichée en bas de **Bureau**. Atelier vérifie les nouvelles versions au retour sur l'appli et toutes les 30 minutes : il se recharge seul sur l'accueil, ou affiche « Recharger » si un écran du Bureau est ouvert. Les pages sont toujours redemandées au serveur (pas de copie périmée du cache navigateur).
- Les écrans repris des anciennes applis ont un correctif commun (`#a11y-commun`) : zones à toucher de 48 px, textes de 14 px minimum, fenêtres utilisables au clavier (focus dedans, Tab gardé, retour au bouton d'origine), tableaux défilants atteignables au clavier.

### Sauvegarde automatique
- Atelier garde chaque jour une copie de toutes les applis sur l'appareil (14 jours, base `atelier-sauvegardes`), mise à jour après chaque enregistrement. **Bureau > Revenir à une copie** restaure une journée ; les données remplacées sont gardées sous « Données d'avant la dernière restauration ».
- Sur PC (Chrome, Edge), **Bureau > Choisir un dossier de sauvegarde** : un fichier `atelier-sauvegarde_<appareil>_<date>.json` y est écrit chaque jour, au même format que « Sauvegarder les 4 applis ».
- Ailleurs, un bandeau rappelle de sauvegarder après 7 jours ; « Sauvegarder » ouvre le partage du téléphone.

### Sécurité
- Chaque page déclare une règle de sécurité (Content-Security-Policy) : seules les ressources du site et les polices Google sont chargées, et aucune donnée ne peut être envoyée vers un autre site. Les pages refusent d'être affichées dans un autre site.
- L'export CSV neutralise les textes commençant par `=`, `+`, `-` ou `@` (apostrophe ajoutée) pour qu'Excel ne les exécute pas comme des formules. Les exports Excel écrivent les textes sans formule.
- Toute autre appli publiée sur `soyoka5.github.io` partagerait le stockage de ces applis : n'en publier aucune autre sur ce compte, ou utiliser un nom de domaine dédié.
