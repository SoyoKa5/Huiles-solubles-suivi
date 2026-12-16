// Produit la version publiée des applis dans « publie/ » : HTML, CSS et JavaScript compressés, sans commentaires.
// Seuls les fichiers de l'appli sont copiés : pas de README, notes, outils ni tests.
// Les noms globaux (fonctions appelées d'une appli à l'autre, ex. fichePDF) sont gardés : seules les variables locales sont renommées.
import { minify as htmlMin } from 'html-minifier-terser';
import { minify as jsMin } from 'terser';
import fs from 'node:fs';
import path from 'node:path';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SORTIE = path.join(RACINE, 'publie');
const DOSSIERS = ['atelier', 'vie-outils', 'essais', 'usicalc', 'donnees'];
const FICHIERS = ['index.html', 'sw.js', 'manifest.webmanifest', '.nojekyll', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const JS = { compress: { passes: 2 }, mangle: true, format: { comments: false } };
// minifyJS désactivé : l'option intégrée de html-minifier-terser abîme certaines chaînes (guillemets non échappés).
// Les scripts sont compressés à part avec terser, qui produit toujours un code valide, puis vérifiés.
const HTML = { collapseWhitespace: true, conservativeCollapse: true, removeComments: true, minifyCSS: true, minifyJS: false, keepClosingSlash: true };
async function scripts(html, rel) {
  const parts = []; let last = 0;
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    const r = await jsMin(m[1], JS);
    try { new Function(r.code); } catch (e) { throw new Error(`Script invalide après compression dans ${rel} : ${e.message}`); }
    parts.push(html.slice(last, m.index), '<script>', r.code, '</script>'); last = m.index + m[0].length;
  }
  parts.push(html.slice(last)); return parts.join('');
}

const liste = [...FICHIERS];
for (const d of DOSSIERS) for (const f of fs.readdirSync(path.join(RACINE, d))) liste.push(path.join(d, f));

fs.rmSync(SORTIE, { recursive: true, force: true });
let avant = 0, apres = 0;
for (const rel of liste) {
  const src = path.join(RACINE, rel), dst = path.join(SORTIE, rel);
  if (!fs.statSync(src).isFile()) continue;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const buf = fs.readFileSync(src); let out = buf;
  if (rel.endsWith('.html')) {
    out = await htmlMin(await scripts(buf.toString('utf8'), rel), HTML);
    for (const m of out.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]); // contrôle final : aucun script abîmé
  }
  else if (rel.endsWith('.js')) { const r = await jsMin(buf.toString('utf8'), JS); out = r.code; }
  else if (rel.endsWith('.json') || rel.endsWith('.webmanifest')) out = JSON.stringify(JSON.parse(buf.toString('utf8')));
  fs.writeFileSync(dst, out);
  avant += buf.length; apres += Buffer.byteLength(out);
  if (rel.endsWith('.html') && !String(out).includes('http-equiv="Content-Security-Policy"')) throw new Error(`CSP perdue dans ${rel}`);
}
console.log(`${liste.length} fichiers : ${Math.round(avant / 1024)} Ko → ${Math.round(apres / 1024)} Ko dans publie/`);
