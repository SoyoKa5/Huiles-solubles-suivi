/* Données constructeur (Sandvik, Iscar, Hoffmann, Walter) pour Vie des outils et Essais outils.
   Le fichier ../donnees/constructeur.json est téléchargé une fois puis gardé par le service worker (hors connexion).
   Rien n'est envoyé : la recherche se fait dans le téléphone ou le PC. */
(function () {
  'use strict';
  const VER = '3';
  const URLD = '../donnees/constructeur.json?v=' + VER;
  const FOURN = { S: 'Sandvik', I: 'Iscar', H: 'Hoffmann', W: 'Walter' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fr = x => String(x).replace(/\./g, ',');
  let D = null, P = null, IX = null, LST = null;

  /* ---------- Désignation ISO 1832 ---------- */
  const FORMES = { C: ['losange 80°', 2], D: ['losange 55°', 2], E: ['losange 75°', 2], M: ['losange 86°', 2], V: ['losange 35°', 2], K: ['parallélogramme 55°', 2],
    A: ['parallélogramme 85°', 2], B: ['parallélogramme 82°', 2], S: ['carrée', 4], T: ['triangulaire', 3], W: ['trigone 80°', 3], L: ['rectangulaire', 2],
    P: ['pentagonale', 5], H: ['hexagonale', 6], O: ['octogonale', 8], R: ['ronde', 0] };
  const DEP = { A: '3°', B: '5°', C: '7°', D: '15°', E: '20°', F: '25°', G: '30°', N: '0° (négative)', P: '11°', O: 'spéciale' };
  const IC = { C: { '06': 6.35, '09': 9.525, '12': 12.7, '16': 15.875, '19': 19.05, '25': 25.4 }, D: { '07': 6.35, '11': 9.525, '15': 12.7, '19': 15.875 },
    S: { '09': 9.525, '12': 12.7, '15': 15.875, '19': 19.05, '25': 25.4 }, T: { '11': 6.35, '16': 9.525, '22': 12.7, '27': 15.875 },
    V: { '11': 6.35, '16': 9.525, '22': 12.7 }, W: { '06': 9.525, '08': 12.7 } };
  const EP = { '01': 1.59, T1: 1.98, '02': 2.38, '03': 3.18, T3: 3.97, '04': 4.76, '05': 5.56, '06': 6.35, '07': 7.94, '09': 9.52 };
  const RX = /(^|[^A-Z0-9])([CDEMVKABSTWLPHOR])([ABCDEFGNPO])([A-Z])([A-Z])\s?(\d{2})\s?([0-9T][0-9X]|X[0-9])\s?(\d{2}|M0)(?![0-9])/;

  function iso(txt) {
    const T = String(txt || '').toUpperCase();
    const m = T.match(RX);
    if (!m) return null;
    const [all, pre, f, dep, tol, t4, sz, ep, rc] = m;
    const per = FORMES[f][1];
    let faces = 1, doute = '';
    if (dep === 'N') {
      if ('AGNFQUCJ'.includes(t4)) faces = 2;
      else if (t4 === 'X') { faces = null; doute = 'forme spéciale (X) : une ou deux faces selon le fabricant'; }
    }
    const raw = all.slice(pre.length);
    const r = {
      k: f + dep + tol + t4 + sz + ep + rc, raw, rest: T.slice(m.index + all.length),
      forme: f, nom: FORMES[f][0], dep, depL: DEP[dep] || dep, t4, faces, parFace: per,
      aretes: f === 'R' || faces == null ? null : per * faces, doute,
      ic: f === 'R' ? +sz : (IC[f] || {})[sz] || null, ep: EP[ep] || null,
      re: rc === 'M0' ? null : rc === '00' ? 0 : +rc / 10
    };
    if (f === 'R') r.doute = 'plaquette ronde : nombre de positions selon le porte-outil';
    return r;
  }

  /* ---------- Chargement et index ---------- */
  const gn = n => { const x = String(n || '').toUpperCase().replace(/\s+/g, ''); return /^(GC|CB|CC|CT)\d/.test(x) ? x.slice(2) : x; };
  const nb = x => String(x || '').toUpperCase().replace(/[\s\-]/g, '');
  function index() {
    IX = { k: new Map(), a: new Map(), w: [] };
    const wild = new Map();
    D.pl.forEach(r => {
      if (r.k.slice(0, 4).includes('.')) { if (!wild.has(r.k)) wild.set(r.k, []); wild.get(r.k).push(r); }
      else { if (!IX.k.has(r.k)) IX.k.set(r.k, []); IX.k.get(r.k).push(r); }
      if (r.a) { const a = r.a.replace(/\s/g, ''); if (!IX.a.has(a)) IX.a.set(a, []); IX.a.get(a).push(r); }
    });
    wild.forEach((L, k) => IX.w.push([new RegExp('^' + k.replace(/\./g, '[A-Z]') + '$'), L]));
  }
  function charger() {
    if (D) return Promise.resolve(D);
    if (P) return P;
    P = fetch(URLD).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; index(); return D; })
      .catch(e => { P = null; throw e; });
    return P;
  }

  /* ---------- Recherche d'une référence ---------- */
  function info(s, n) { return D && D.nu[s + '|' + String(n || '').split(' ')[0]] || null; }
  function trouver(txt, fourn) {
    const T = String(txt || '').toUpperCase();
    const is = iso(T);
    const res = { iso: is, rows: [], grade: null, bc: '' };
    if (!D) return res;
    let rows = [];
    const am = T.match(/(?:^|[^0-9])(2\d)\s?(\d{4})(?![0-9])/);
    if (am) rows = (IX.a.get(am[1] + am[2]) || []).slice();
    const parArticle = rows.length > 0;
    if (!rows.length && is) {
      rows = (IX.k.get(is.k) || []).slice();
      IX.w.forEach(([re, L]) => { if (re.test(is.k)) rows.push(...L); });
    }
    const extra = [];
    if (!rows.length) {
      // code non ISO : forets (DC160-05-08.500A1-WJ30EJ), plaquettes spéciales ; on retire les segments de fin un à un
      const tk = T.split(/\s+/).filter(Boolean);
      const cands = tk.concat(tk.slice(0, -1).map((t, i) => t + tk[i + 1]));
      for (const t0 of cands) {
        let c = t0.replace(/[,;]+$/, ''), cut = [];
        for (let n = 0; n < 4 && c && !rows.length; n++) {
          if (IX.k.has(c)) { rows = IX.k.get(c).slice(); extra.push(...cut); break; }
          const m = c.match(/^(.+)-([^-]*)$/);
          if (!m) break;
          cut.unshift(m[2]); c = m[1];
        }
        if (rows.length) break;
      }
    }
    if (!rows.length) return res;
    const rest = is ? T.replace(is.raw, ' ') : T;
    const toks = rest.split(/[\s,;:/()·]+/).filter(Boolean).concat(extra);
    const bset = new Set(rows.map(x => nb(x.b)).filter(Boolean));
    const first = is ? is.rest.replace(/^[\s\-]+/, '').split(/[\s]+/)[0] : '';
    const bc = parArticle ? '' : [first, ...toks].map(t => nb(String(t).replace(/^-/, ''))).find(t => t && bset.has(t)) || '';
    if (bc) { const F = rows.filter(x => nb(x.b) === bc); if (F.length) rows = F; }
    const gt = new Set();
    toks.forEach((t, i) => { gt.add(gn(t)); if (toks[i + 1]) gt.add(gn(t + toks[i + 1])); });
    let grade = null;
    outer: for (const x of rows) for (const g of x.g) if (gt.has(gn(g[0].split(' ')[0]))) { grade = { s: x.s, n: g[0], z: g[1] }; break outer; }
    if (!grade && parArticle && rows.length === 1) grade = { s: 'H', n: rows[0].g[0][0], z: rows[0].g[0][1] };
    if (grade) { const F = rows.filter(x => x.s === grade.s && x.g.some(g => gn(g[0]) === gn(grade.n))); if (F.length) rows = F; }
    const fo = String(fourn || '').toLowerCase();
    const pref = /sandvik|coromant/.test(fo) ? 'S' : /iscar/.test(fo) ? 'I' : /hoffmann|garant|holex/.test(fo) ? 'H' : /walter/.test(fo) ? 'W' : '';
    if (pref && !grade) { const F = rows.filter(x => x.s === pref); if (F.length) rows = F; }
    res.rows = rows; res.grade = grade; res.bc = bc; res.k = is ? is.k : rows[0].k;
    res.foret = rows[0].t === 'Foret' ? rows[0] : null;
    return res;
  }

  /* Zone ISO de la nuance trouvée, ex. « P20 » ou « P » */
  const matTxt = m => String(m || '').split(' ').filter(Boolean).map(x => x[0] + (x[1] === '+' ? ' (principal)' : ' (possible)')).join(', ');
  function zoneOf(res) {
    if (res.foret && res.foret.mat) return res.foret.mat.split(' ').filter(x => x[1] === '+').map(x => x[0]).join(', ');
    if (!res.grade) return '';
    const e = info(res.grade.s, res.grade.n);
    if (e && e.z) return e.z.replace(/\s+/g, ', ');
    const zs = new Set();
    res.rows.forEach(r => r.g.forEach(g => { if (gn(g[0]) === gn(res.grade.n) && /^[PMKNSH]$/.test(g[1]) && (r.s !== 'S' || g[2] === 1)) zs.add(g[1]); }));
    if (!zs.size && e && e.zt) e.zt.split('').forEach(z => zs.add(z));
    return [...zs].join(', ');
  }

  function comparables(s, n) {
    const e = info(s, n);
    if (!D || !e || !e.z) return [];
    const mine = e.z.split(' ').map(z => [z[0], +z.slice(1)]).filter(x => isFinite(x[1]));
    const fam = t => /Carbure/.test(t || '') ? 'carbure' : (t || '').split(' ')[0];
    const out = [];
    Object.entries(D.nu).forEach(([k, v]) => {
      const [s2, n2] = k.split('|');
      if (s2 === s || !v.z) return;
      if (/gorges/.test(v.u || '') !== /gorges/.test(e.u || '')) return;
      if (e.t && v.t && fam(e.t) !== fam(v.t)) return;
      let best = 99;
      v.z.split(' ').forEach(z => mine.forEach(([L, x]) => { if (z[0] === L && isFinite(+z.slice(1))) best = Math.min(best, Math.abs(+z.slice(1) - x)); }));
      if (best <= 5) out.push({ s: s2, n: n2, d: best + (v.t === e.t ? 0 : 3), r: v.r || v.z, t: v.t });
    });
    out.sort((a, b) => a.d - b.d || a.s.localeCompare(b.s));
    const per = {};
    return out.filter(x => (per[x.s] = (per[x.s] || 0) + 1) <= 3);
  }

  /* Champs vides à compléter pour un outil {ref, code, desig, fourn, type, nuance, aretes, iso} */
  function completer(o) {
    const out = {};
    const txt = [o.ref, o.code, o.desig].filter(Boolean).join(' ');
    if (!txt) return out;
    const res = trouver(txt, o.fourn);
    const plq = !o.type || /plaquette/i.test(o.type);
    const ar = parseFloat(String(o.aretes ?? '').replace(',', '.'));
    const is = res.iso || (res.rows.length ? iso(res.rows[0].r) : null);
    if (plq && !(ar > 0) && is && is.aretes) out.aretes = is.aretes;
    if (res.grade && !String(o.nuance || '').trim()) {
      const e = info(res.grade.s, res.grade.n);
      out.nuance = res.grade.n.split(' ')[0] + (e && e.t ? ' · ' + e.t : '');
    }
    if (!String(o.iso || '').trim()) { const z = zoneOf(res); if (z) out.iso = z; }
    return out;
  }
  function completerTous(L) {
    const champs = { aretes: 0, nuance: 0, iso: 0 };
    let n = 0;
    (L || []).forEach(o => {
      const c = completer(o);
      const ks = Object.keys(c);
      if (!ks.length) return;
      ks.forEach(k => { o[k] = c[k]; champs[k]++; });
      o.cstr = [...new Set([...(o.cstr || []), ...ks])];
      n++;
    });
    return { n, champs };
  }

  /* ---------- Fiche lisible ---------- */
  const pg = r => typeof r.p === 'string' ? `${r.p[0] === 'T' ? 'tournage' : 'perçage'}, p. ${r.p.slice(1)}` : r.s === 'I' && r.p > 10000 ? `partie 2, p. ${r.p - 10000}` : `p. ${r.p}`;
  const mk = (m, s) => s === 'W' ? ([, ' ☺', ' 😐', ' ☹'][m] || '') : m === 1 ? ' (1er choix)' : m === 2 ? ' (bon choix)' : '';
  function cond(r) {
    const L = [];
    if (r.ap) L.push(`ap ${fr(r.ap)} mm`);
    if (r.f) L.push(`f ${fr(r.f)} mm/tr`);
    if (r.vc) L.push(`Vc ${fr(r.vc)} m/min`);
    if (r.vc2) L.push(`Vc ${fr(r.vc2)} m/min en 2e domaine${r.i2 ? ' (' + r.i2 + ')' : ''}`);
    return L.join(' · ');
  }
  function ficheHTML(txt, fourn) {
    const res = trouver(txt, fourn);
    const is = res.iso || (res.rows.length ? iso(res.rows[0].r) : null);
    if (!is && !res.rows.length) return '';
    const H = [];
    if (is) {
      const ar = is.aretes ? `<b>${is.aretes} arête${is.aretes > 1 ? 's' : ''}</b>` : '<b>arêtes : à vérifier</b>';
      const dims = [is.ic ? `IC ${fr(is.ic)} mm` : '', is.ep ? `ép. ${fr(is.ep)} mm` : '', is.re != null ? (is.re ? `rayon ${fr(is.re.toFixed(1))} mm` : 'arête vive') : ''].filter(Boolean).join(' · ');
      H.push(`<div>${esc(is.k.slice(0, 4))} : ${esc(is.nom)}, dépouille ${esc(is.depL)}${is.faces === 2 ? ', double face' : is.faces === 1 ? ', une face' : ''} → ${ar}${dims ? ' · ' + esc(dims) : ''}${is.doute ? `<br><em>${esc(is.doute)}</em>` : ''}</div>`);
    }
    if (!D) {
      H.push(`<div class="cstr-m">${P ? 'Chargement des catalogues…' : 'Catalogues non chargés (connexion nécessaire la première fois).'}</div>`);
    } else if (!res.rows.length) {
      H.push('<div class="cstr-m">Référence absente des catalogues fournis (Sandvik, Iscar, Hoffmann, Walter).</div>');
    } else {
      const r0 = res.rows[0];
      const g = res.grade;
      if (res.foret) {
        const f = res.foret;
        H.push(`<div>Foret ${esc(FOURN[f.s])} <b>${esc(f.fam || f.r.split('-')[0])}</b>${f.typ ? ' · ' + esc(f.typ.toLowerCase()) : ''} : Ø <b>${esc(fr(f.dc))} mm</b> · ${esc(f.ld)}×Dc${f.ang ? ' · pointe ' + esc(f.ang) + '°' : ''}</div>`);
        if (f.mat) H.push(`<div>Matières : ${esc(matTxt(f.mat))}</div>`);
      }
      const marques = [...new Set(res.rows.map(r => FOURN[r.s]))].join(', ');
      if (!res.foret) H.push(`<div>Trouvée chez ${esc(marques)} : ${esc(r0.r)}${r0.b ? ` · brise-copeaux <b>${esc(r0.b)}</b>` : ''}${r0.o ? ' (' + esc(r0.o.toLowerCase()) + ')' : ''}</div>`);
      if (g) {
        const e = info(g.s, g.n);
        const zs = [];
        res.rows.filter(r => r.s === g.s).forEach(r => r.g.forEach(x => { if (gn(x[0]) === gn(g.n) && x[1]) zs.push(x[1] + mk(x[2], r.s)); }));
        H.push(`<div>Nuance <b>${esc(g.n.split(' ')[0])}</b> (${esc(FOURN[g.s])})${e && e.t ? ' : ' + esc(e.t) : ''}${e && e.r ? ', application ' + esc(e.r) : ''}${zs.length ? ' · domaines conseillés pour cette plaquette : ' + esc([...new Set(zs)].join(', ')) : ''}${e && e.u ? ' · ' + esc(e.u) : ''}</div>`);
        const cmp = comparables(g.s, g.n.split(' ')[0]);
        if (cmp.length) H.push(`<div>Nuances comparables (même domaine ISO d’après les catalogues, à valider par un essai) : ${cmp.map(c => esc(`${FOURN[c.s]} ${c.n} (${c.r})`)).join(' · ')}</div>`);
      } else {
        const L = [];
        res.rows.forEach(r => r.g.forEach(x => L.push(`${x[0].split(' ')[0]}${x[1] ? ' ' + x[1] + (r.s === 'W' ? mk(x[2], 'W') : x[2] === 1 ? ' 1er choix' : '') : ''}`)));
        const u = [...new Set(L)];
        if (u.length) H.push(`<div>Nuances proposées : ${esc(u.slice(0, 14).join(' · '))}${u.length > 14 ? ' …' : ''}</div>`);
      }
      const rc = res.rows.find(r => r.vc) || res.rows.find(r => cond(r)) || null;
      if (rc) H.push(`<div>Conditions de départ (${esc(FOURN[rc.s])}${rc.g.length === 1 ? ', ' + esc(rc.g[0][0].split(' ')[0]) : ''}) : <b>${esc(cond(rc))}</b></div>`);
      // Vc absente : même plaquette et même nuance vendues par un autre catalogue (ex. nuance Iscar au catalogue Hoffmann)
      if (g && !(rc && rc.vc)) {
        const alt = (IX.k.get(res.k) || []).find(r => r.vc && r.s !== g.s && r.g.some(x => gn(x[0].split(' ')[0]) === gn(g.n.split(' ')[0])));
        if (alt) H.push(`<div>Vc ${esc(fr(alt.vc))} m/min pour la nuance ${esc(g.n.split(' ')[0])} d’après le catalogue ${esc(FOURN[alt.s])} (${esc(pg(alt))})</div>`);
      }
      if (!rc) H.push('<div class="cstr-m">Conditions de coupe : non indiquées dans le catalogue fourni pour cette référence.</div>');
      const srcs = [...new Set(res.rows.map(r => `${D.src[r.s]}, ${pg(r)}`))].slice(0, 3);
      H.push(`<div class="cstr-s">Source : ${esc(srcs.join(' ; '))}${r0.a ? ' · article ' + esc(r0.a) : ''}</div>`);
    }
    return `<div class="cstr"><div class="cstr-h">Données constructeur</div>${H.join('')}</div>`;
  }

  /* ---------- Liste pour les menus déroulants (une ligne par plaquette et par nuance) ---------- */
  function liste() {
    if (!D) return [];
    if (LST) return LST;
    LST = [];
    D.pl.forEach((r, i) => {
      const is = iso(r.r);
      const per = new Map();
      r.g.forEach(g => { const n = g[0]; if (!per.has(n)) per.set(n, []); if (g[1]) per.get(n).push(g[1] + (r.s === 'W' ? mk(g[2], 'W') : g[2] === 1 ? ' 1er choix' : '')); });
      per.forEach((zs, n) => {
        const e = info(r.s, n);
        const ref = r.s === 'S' ? `${r.r} ${n.replace(/^GC(?=\d)/, '')}` : r.t === 'Foret' ? `${r.r}-${n}` : `${r.r} ${n.split(' ')[0]}`;
        LST.push({
          id: `cstr:${i}:${n}`, cstr: r.s, ref, fourn: FOURN[r.s], nuance: n.split(' ')[0],
          desig: r.t === 'Foret' ? [r.fam || r.r.split('-')[0], 'Ø ' + fr(r.dc) + ' mm', r.ld + '×Dc', r.mat ? matTxt(r.mat) : ''].filter(Boolean).join(' · ')
            : [e && e.t, zs.join(', ') || (e && e.r) || '', r.b ? 'brise-copeaux ' + r.b : '', r.o].filter(Boolean).join(' · '),
          code: r.a || '', aretes: r.t === 'Foret' ? 1 : is && is.aretes ? is.aretes : '', prix: NaN, type: r.t || 'Plaquette', cond: cond(r)
        });
      });
    });
    return LST;
  }

  /* ---------- Encadré qui se met à jour pendant la saisie ---------- */
  function encadre(box, lire, opt) {
    opt = opt || {};
    let t = null, last = null;
    const draw = () => {
      const [txt, fo] = lire();
      const k = txt + '|' + fo + '|' + !!D;
      if (k === last) return;
      last = k;
      const h = txt && txt.trim() ? ficheHTML(txt, fo) : '';
      box.innerHTML = h;
      box.hidden = !h;
      if (opt.apres) opt.apres(trouver(txt, fo));
    };
    const plan = () => { clearTimeout(t); t = setTimeout(draw, 180); };
    draw();
    if (!D) charger().then(() => { last = null; draw(); }).catch(() => { last = null; draw(); });
    return { maj: plan, forcer: () => { last = null; draw(); } };
  }

  if (!document.getElementById('cstr-css')) {
    const st = document.createElement('style');
    st.id = 'cstr-css';
    st.textContent = '.cstr{border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:8px 10px;font-size:.88em;line-height:1.45;display:grid;gap:3px}' +
      '.cstr-h{font-weight:700;font-size:.8em;letter-spacing:.04em;text-transform:uppercase;opacity:.75}.cstr-m,.cstr-s{opacity:.75}.cstr-s{font-size:.9em}';
    document.head.appendChild(st);
  }

  window.CONSTR = { charger, pret: () => !!D, iso, trouver, completer, completerTous, comparables, ficheHTML, liste, encadre, zoneOf, sources: () => (D ? D.src : {}) };
})();
