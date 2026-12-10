# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Atelier de décolletage (tours à poupée fixe et poupée mobile : Star, Tornos, Nakamura-Tome, CMZ, Gildemeister, Tsugami, Bechler).

- **Régleur, au PC d'atelier** (utilisateur principal) : note sur le moment chaque changement d'arête ou d'outil, entre deux réglages, souvent avec des gants. Il veut finir la saisie en quelques secondes et revenir à sa machine.
- **Opérateur, au téléphone, au pied de la machine** : consulte et fait des relevés rapides (concentration d'huile soluble, calcul de coupe, fiche machine), souvent ouvert depuis le QR code de la machine.
- **Responsable / méthodes, au bureau** : analyse, décisions d'essai, besoins en plaquettes, clôture mensuelle signée, rapports PDF et Excel, export Power BI.

## Product Purpose

Quatre applis d'atelier hors connexion qui remplacent les feuilles papier et les calculs de tête, et qui transforment les gestes notés au poste en chiffres fiables (durée de vie réelle, coût par pièce, concentration, décision d'essai) :

- **Suivi huiles solubles** (`/`) : concentration au réfractomètre × facteur, plage visée par matière, appoint, analyse et comparaison des produits.
- **UsiCalc atelier** (`/usicalc/`) : calculs d'usinage, vitesses de coupe par fournisseur (Iscar, Seco, Hoffmann, Walter, Sandvik), fiches machines.
- **Essais outils** (`/essais/`) : essai de plaquettes, forets ou fraises face à la référence actuelle, coût complet par pièce, critères, décision, rapports.
- **Vie des outils** (`/vie-outils/`) : changements d'arête par machine et position, durée de vie réelle, coût par pièce, besoins en plaquettes, clôture mensuelle, fiche papier.

Réussite : la saisie au poste est plus rapide que le papier, et le responsable obtient des chiffres qu'il peut signer et décider.

## Positioning

Fait par et pour cet atelier : machines, positions, outils et catalogues réels de l'atelier, partagés entre les 4 applis sur un même appareil ; tout fonctionne sans réseau et rien ne quitte l'appareil ; la traçabilité (saisies numérotées, motif de correction, empreinte de clôture) permet de signer les chiffres.

## Operating Context

- PC d'atelier (Vie des outils, saisie au clavier et à la souris, parfois tactile), téléphones Android et iPhone (relevés, calculs, QR code), PC de bureau (analyse et rapports).
- Ambiance d'atelier : gants, mains huileuses, lumière variable, interruptions fréquentes.
- Documents et rituels : fiche papier de suivi par machine (à remplir et viser), clôture mensuelle à imprimer et faire signer, sauvegarde hebdomadaire, export Power BI, étiquettes QR collées sur les machines.

## Capabilities and Constraints

- Applis web installables (PWA), chacune un fichier HTML autonome, publiées par GitHub Pages depuis ce dépôt ; données dans le stockage local de l'appareil, aucune synchronisation serveur.
- Communs aux 4 : menu « Applis », liste de machines partagée, liste d'outils partagée (Vie des outils ↔ Essais), sauvegarde unique des 4 applis, export Power BI à colonnes fixes, étiquettes QR.
- Données constructeur : `donnees/constructeur.json` (catalogues Sandvik, Iscar, Hoffmann, Walter) ; les valeurs de coupe restent indicatives, les données du fabricant priment.
- Problèmes confirmés par l'utilisateur (déc. 2026) : **trop d'onglets et d'informations à l'écran**, **trop de saisie pour une action simple**.
- Une refonte doit conserver toutes les fonctions, les formats d'export (Power BI, PDF, Excel), les clés de stockage et la compatibilité des sauvegardes existantes.
- Ouvert : garder 4 applis séparées ou une seule appli à 4 espaces (à décider pendant la refonte de structure).

## Brand Commitments

Langue : français, vocabulaire de l'atelier (régleur, position T01, arête, nuance, brise-copeaux, compteur pièces, OF). Aucune identité graphique imposée.

## Evidence on Hand

- Applis en service : `index.html`, `usicalc/index.html`, `essais/index.html`, `vie-outils/index.html`.
- Mode d'emploi : doc « Modes d'emploi des applis d'atelier » (claude.ai).
- Catalogues fournis par l'atelier (Korloy, Iscar, Hoffmann, Seco, Walter, Sandvik) et brochures machines (Nakamura-Tome, Star).
- Aucun témoignage ni chiffre de gain mesuré : ne pas en inventer.

## Product Principles

1. **Le geste du poste d'abord** : l'action la plus fréquente (noter un changement, un relevé) est accessible en un toucher et se termine en quelques secondes ; le reste attend.
2. **Moins à l'écran, pas moins de fonctions** : l'écran montre ce qui sert maintenant ; analyse, réglages et exports se rangent ailleurs, sans disparaître.
3. **Ne jamais redemander ce que l'appli sait** : machine, position, outil en place, régleur, compteur précédent sont pré-remplis.
4. **Des chiffres qu'on peut signer** : traçabilité, sources et motifs restent visibles et intacts.
5. **Une famille, pas quatre applis étrangères** : mêmes gestes, même navigation, mêmes mots d'une appli à l'autre.

## Accessibility & Inclusion

Usage avec des gants : cibles tactiles de 48 px minimum, textes de 14 px minimum, contraste WCAG AA dans les deux thèmes, fenêtres de saisie utilisables au clavier (PC d'atelier). Audit du 10/12/2026 : boutons « Applis », « Données » et choix du régleur trop petits, focus des fenêtres de saisie non retenu, défilement horizontal à 200 %.
