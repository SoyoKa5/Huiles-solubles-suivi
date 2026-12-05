"""Version installable d'UsiCalc pour GitHub Pages (sous-dossier usicalc/ du dépôt).

Usage : python3 tools/pwa_usicalc.py usicalc/index.html huiles-solubles-suivi
- écrit <dépôt>/usicalc/ : index.html, manifest.webmanifest, sw.js, icônes ;
- corrige <dépôt>/sw.js pour que l'appli des huiles ne gère plus les sous-dossiers.
Les données restent dans le navigateur du téléphone (localStorage) : rien n'est envoyé.
"""
import json
import math
import os
import sys
from PIL import Image, ImageChops, ImageDraw

src_path, repo = sys.argv[1], sys.argv[2]
out = os.path.join(repo, 'usicalc')
os.makedirs(out, exist_ok=True)
src = open(src_path, encoding='utf-8').read()


def rep(old, new):
    global src
    n = src.count(old)
    if n != 1:
        raise SystemExit(f"Texte trouvé {n} fois au lieu d'une : {old[:90]!r}")
    src = src.replace(old, new)


# ---------- En-tête de page : installation sur l'écran d'accueil ----------
rep('<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
rep('<title>UsiCalc atelier</title>', """<title>UsiCalc atelier</title>
<meta name="description" content="UsiCalc atelier : calculs d’usinage, machines, maintenance, fluide de coupe et essais outils. Les données restent sur le téléphone.">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#1240e0">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="UsiCalc">
<link rel="apple-touch-icon" href="apple-touch-icon.png">""")
rep('@media (min-width:700px){.modal{align-items:center}', """.top{padding-top:max(10px,env(safe-area-inset-top))}
.install{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 14px;align-items:center;margin:0 0 14px;padding:14px 16px;border-radius:14px;background:var(--zone)}
.install .row{justify-content:flex-end}
@media (max-width:520px){.install{grid-template-columns:minmax(0,1fr)}.install .row{justify-content:flex-start}}
@media (min-width:700px){.modal{align-items:center}""")

# ---------- Vues : bandeau d'installation, rappel de sauvegarde, téléchargement ----------
rep('<section class="view" id="v-calcul">\n', '<section class="view" id="v-calcul">\n  <div id="install" class="install" hidden></div>\n  <div id="bkp"></div>\n')
rep('<p id="st-info" class="desc" style="margin-top:10px"></p>',
    '<p id="st-info" class="desc" style="margin-top:10px"></p>\n  <div id="inst2" class="install" hidden></div>')
rep("""      <p class="note">Copie de toutes les machines, pièces, alarmes, plans, interventions, relevés et essais outils, au format JSON.</p>
      <div class="row"><button class="btn" id="exp-copy">Copier les données</button></div>""",
    """      <p class="note">Fichier de toutes les machines, pièces, alarmes, plans, interventions, relevés et essais outils. Il sert aussi à passer sur un autre téléphone.</p>
      <div class="row"><button class="btn" id="exp-dl">Télécharger une sauvegarde</button><button class="btn ghost" id="exp-copy">Copier les données</button></div>""")

# ---------- Texte de la vue Données ----------
rep(":'Données gardées dans ce navigateur uniquement : copiez-les régulièrement pour ne rien perdre. ')",
    ":'Les données restent sur ce téléphone : pas de compte, aucun envoi, personne d’autre n’y a accès. ')")
rep("${c[5]} relevé(s) fluide, ${c[6]} essai(s) outil.`;",
    "${c[5]} relevé(s) fluide, ${c[6]} essai(s) outil. `+(pref('lastBackup')?`Dernière sauvegarde le ${frDate(pref('lastBackup'))}.`:'Aucune sauvegarde pour l’instant : téléchargez-en une régulièrement.');drawInstall();")
rep("try{await navigator.clipboard.writeText(t);toast(",
    "try{await navigator.clipboard.writeText(t);pref('lastBackup',today());drawData();drawBkp();toast(")

# ---------- Sauvegarde en fichier, installation, hors connexion ----------
rep("/* ---------- Démarrage ---------- */", r"""/* ---------- Sauvegarde en fichier ---------- */
function saveFile(name,text,type){try{const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return true}catch(e){toast('Enregistrement du fichier impossible sur cet appareil');return false}}
const backup=()=>{const o={app:'UsiCalc',version:1,date:new Date().toISOString()};KEYS.forEach(k=>o[k]=S[k]);return JSON.stringify(o,null,1)};
$('#exp-dl').addEventListener('click',()=>{if(saveFile('sauvegarde-usicalc-'+today()+'.json',backup(),'application/json')){pref('lastBackup',today());drawData();drawBkp();toast('Sauvegarde enregistrée dans vos téléchargements')}});
function drawBkp(){const n=KEYS.reduce((t,k)=>t+S[k].length,0),lb=pref('lastBackup'),age=lb?Math.round((new Date(today()+'T12:00:00')-new Date(lb+'T12:00:00'))/864e5):1e9;
  $('#bkp').innerHTML=n>=5&&age>30?`<div class="w warn" style="margin:0 0 14px">Pensez à sauvegarder vos données : ${lb?'dernière sauvegarde il y a '+age+' jours':'aucune sauvegarde pour l’instant'}. <a href="#donnees">Sauvegarder</a></div>`:''}

/* ---------- Installation et fonctionnement hors connexion ---------- */
let deferred=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function drawInstall(){const h=standalone()?'':deferred
   ?`<div><b>Installer l’appli</b><div class="sub">Icône sur l’écran d’accueil, plein écran, utilisable sans connexion.</div></div><div class="row"><button class="btn" data-install>Installer</button><button class="btn ghost sm" data-inst-hide>Plus tard</button></div>`
   :isIOS?`<div><b>Installer l’appli sur l’iPhone</b><div class="sub">Dans Safari, touchez Partager, puis « Sur l’écran d’accueil », puis Ajouter.</div></div><div class="row"><button class="btn ghost sm" data-inst-hide>Plus tard</button></div>`:'';
  [$('#install'),$('#inst2')].forEach(el=>{el.innerHTML=h;el.hidden=!h||(el.id==='install'&&!!pref('instHide'))});
  const s2=$('#inst2 [data-inst-hide]');if(s2)s2.remove()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;drawInstall()});
window.addEventListener('appinstalled',()=>{deferred=null;drawInstall();toast('Appli installée sur le téléphone')});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-install]');if(b&&deferred){const d=deferred;deferred=null;d.prompt();try{await d.userChoice}catch(x){}drawInstall()}
  if(e.target.closest('[data-inst-hide]')){pref('instHide',1);drawInstall()}});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').then(r=>{r.addEventListener('updatefound',()=>{const w=r.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)toast('Nouvelle version prête : fermez et rouvrez l’appli')})})}).catch(()=>{});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

/* ---------- Démarrage ---------- */""")
rep("go(VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'calcul');\nsetBadge();",
    "go(VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'calcul');\nsetBadge();drawInstall();drawBkp();")
# Lien vers l'appli Essais outils (uniquement dans la version installable publiée avec les autres applis)
_ESS = 'coût outil par pièce, qualité obtenue.</p>'
if _ESS in src and '../essais/' not in src:
    src = src.replace(_ESS, 'coût outil par pièce, qualité obtenue. Pour comparer plusieurs références, calculer le coût complet '
                      'et sortir un rapport PDF, utilisez l’appli <a href="../essais/">Essais outils</a>.</p>', 1)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(src)

# ---------- Manifeste ----------
manifest = {
    "name": "UsiCalc atelier", "short_name": "UsiCalc",
    "description": "Calculs d’usinage, fiches machines, maintenance, fluide de coupe et essais outils. Les données restent sur le téléphone.",
    "lang": "fr", "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
    "background_color": "#ffffff", "theme_color": "#1240e0",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
open(os.path.join(out, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')

# ---------- Service worker d'UsiCalc ----------
SW = """/* Service worker d'UsiCalc : l'appli fonctionne sans connexion et se met à jour quand le réseau revient.
   Il ne fait que garder une copie des fichiers de l'appli ; les données saisies restent dans le téléphone. */
const VERSION = 'usicalc-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('usicalc-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const putInCache = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Page de l'appli : réseau d'abord (pour les mises à jour), copie locale hors connexion.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => putInCache('./index.html', res))
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Fichiers de l'appli et polices : copie locale d'abord, réseau sinon.
  const sameOrigin = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (sameOrigin || font) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => putInCache(req, res)).catch(() => hit))
    );
  }
});
"""
open(os.path.join(out, 'sw.js'), 'w', encoding='utf-8').write(SW)

# ---------- Service worker des huiles : ne plus gérer les sous-dossiers ----------
hsw_path = os.path.join(repo, 'sw.js')
hsw = open(hsw_path, encoding='utf-8').read()
for old, new in [
    ("const VERSION = 'huiles-solubles-v2';", "const VERSION = 'huiles-solubles-v3';"),
    ("      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))",
     "      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('huiles-solubles-') && k !== VERSION).map((k) => caches.delete(k))))"),
    ("  const url = new URL(req.url);\n",
     "  const url = new URL(req.url);\n"
     "  // Les sous-dossiers (ex. usicalc/) sont d'autres applis, avec leur propre service worker.\n"
     "  const base = new URL('./', self.location).pathname;\n"
     "  if (url.origin === self.location.origin && url.pathname.startsWith(base) && url.pathname.slice(base.length).includes('/')) return;\n"),
]:
    if new.strip() and hsw.count(new) >= 1:
        continue                                 # déjà appliqué : le script peut être relancé
    if hsw.count(old) != 1:
        raise SystemExit('sw.js des huiles : texte introuvable ' + old[:60])
    hsw = hsw.replace(old, new)
open(hsw_path, 'w', encoding='utf-8').write(hsw)

# ---------- Icônes : plaquette rhombique blanche à arête verte, sur fond cobalt ----------
COBALT, WHITE, GREEN = (18, 64, 224, 255), (255, 255, 255, 255), (69, 211, 145, 255)


def icon(size, rounded, scale):
    ss = 4
    S = size * ss
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    bg = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(bg)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
    else:
        d.rectangle([0, 0, S, S], fill=255)
    img.paste(Image.new('RGBA', (S, S), COBALT), (0, 0), bg)
    a = S * scale / 2                          # demi grande diagonale
    b = a * math.tan(math.radians(27.5))       # plaquette à 55° (type D)
    rot = math.radians(-35)
    cx = cy = S / 2

    def pt(x, y):
        return (cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot))
    pts = [pt(0, -a), pt(b, 0), pt(0, a), pt(-b, 0)]
    body = Image.new('L', (S, S), 0)
    ImageDraw.Draw(body).polygon(pts, fill=255)
    img.paste(Image.new('RGBA', (S, S), WHITE), (0, 0), body)
    nose = Image.new('L', (S, S), 0)           # arête de coupe verte à la pointe
    tx, ty = pts[0]
    r = a * 0.42
    ImageDraw.Draw(nose).ellipse([tx - r, ty - r, tx + r, ty + r], fill=255)
    inner = Image.new('L', (S, S), 0)
    k = 0.9
    ImageDraw.Draw(inner).polygon([pt(0, -a * k), pt(b * k, 0), pt(0, a * k), pt(-b * k, 0)], fill=255)
    img.paste(Image.new('RGBA', (S, S), GREEN), (0, 0), ImageChops.multiply(nose, inner))
    hole = a * 0.2                              # trou de fixation
    ImageDraw.Draw(img).ellipse([cx - hole, cy - hole, cx + hole, cy + hole], fill=COBALT)
    return img.resize((size, size), Image.LANCZOS)


icon(192, True, 0.78).save(os.path.join(out, 'icon-192.png'))
icon(512, True, 0.78).save(os.path.join(out, 'icon-512.png'))
icon(512, False, 0.6).save(os.path.join(out, 'icon-maskable-512.png'))
icon(180, False, 0.74).convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'))
print('UsiCalc installable écrit dans', out)
