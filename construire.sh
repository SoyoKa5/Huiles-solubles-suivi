#!/bin/sh
# Reconstruit les 4 applis publiées (branche main) à partir des sources de cette branche.
# Usage : sh construire.sh <dossier de la branche main>
# Besoins : Python 3 avec Pillow (icônes d'UsiCalc).
set -e
ICI=$(cd "$(dirname "$0")" && pwd)
SITE=${1:?Indiquez le dossier de la branche main, par exemple ../Huiles-solubles-suivi}

# 1. UsiCalc d'abord : Essais outils et Vie des outils reprennent sa feuille de style.
python3 "$ICI/outils/pwa_usicalc.py" "$ICI/usicalc/index.html" "$SITE"
# 2. Suivi huiles solubles : la page publiée est aussi la source ; on y remet le moteur d'export.
python3 "$ICI/outils/build_exports.py" huiles "$SITE/index.html"
# 3. Essais outils et Vie des outils.
python3 "$ICI/outils/build_essais.py" "$ICI/essais/index.html" "$SITE"
python3 "$ICI/outils/build_vie.py" "$ICI/vie-outils/index.html" "$SITE"
# 4. Module commun (bouton Applis, listes partagées, sauvegarde, Power BI, QR) dans les 4 applis.
python3 "$ICI/outils/build_commun.py" "$SITE"
echo "Applis reconstruites dans $SITE"
