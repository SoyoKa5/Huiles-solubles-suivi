/* Module commun aux 4 applis de l'atelier (même site, même appareil) :
   listes communes des machines et des outils, menu Applis, sauvegarde des 4 applis,
   export Power BI, étiquettes QR des machines. Données dans ce navigateur uniquement. */
const ATELIER=(()=>{
const K='atelier.commun.v1';
const APPS=[{id:'huiles',nom:'Suivi huiles solubles',cle:'suivisoluble.v1',dossier:''},{id:'usicalc',nom:'UsiCalc',cle:'usicalc.v1',dossier:'usicalc/'},
  {id:'essais',nom:'Essais outils',cle:'essaisoutils.v1',dossier:'essais/'},{id:'vie',nom:'Vie des outils',cle:'vieoutils.v1',dossier:'vie-outils/'}];
const FO=['code','ref','fourn','desig','type','nuance','aretes','prix'];
/* Restauration en attente : appliquée avant que l'appli ne lise ses données (ce script passe avant le sien). */
try{const P=localStorage.getItem('atelier.restauration');if(P){const D=JSON.parse(P);localStorage.removeItem('atelier.restauration');
  Object.entries(D).forEach(([k,v])=>{if(k===K||APPS.some(a=>a.cle===k))localStorage.setItem(k,JSON.stringify(v))})}}catch(e){}
let bloque=false,perime=false;
const FIN=['Usure normale','Casse','Écaillage','Arête rapportée','Cote hors tolérance','État de surface hors tolérance'];
let A=null,cfg=null;
const $q=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nk=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
const okey=o=>nk(o.fourn)+'|'+nk(o.ref||o.code||o.desig);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const nv=v=>v==null||(typeof v==='number'&&!isFinite(v))?'':String(v);
const sig=o=>FO.map(f=>nv(o[f])).join('\u0001');
const num=v=>{if(v===''||v==null)return NaN;const n=typeof v==='number'?v:parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:NaN};
const say=m=>{try{if(cfg&&cfg.toast){cfg.toast(m);return}}catch(e){}console.log(m)};
const root=()=>new URL(A&&A.dossier?'../':'./',location.href.split('#')[0].split('?')[0]).href;
const jour=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('fr-FR')};
const ilya=d=>{const n=Math.floor((Date.now()-new Date(d))/864e5);return n<=0?'aujourd’hui':n===1?'hier':'il y a '+n+' jours'};

/* ---------- Données communes ---------- */
function rd(){let o=null;try{o=JSON.parse(localStorage.getItem(K))}catch(e){}o=o&&typeof o==='object'?o:{};
  ['machines','outils'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=[]});['alias','pres','ign','opres','oign','auto'].forEach(k=>{if(!o[k]||typeof o[k]!=='object')o[k]={}});
  if(!o.premier)o.premier=new Date().toISOString();return o}
function wr(C){try{localStorage.setItem(K,JSON.stringify(C));return true}catch(e){say('Mémoire de l’appareil pleine : liste commune non enregistrée');return false}}
function stores(){const D={};APPS.forEach(a=>{try{const v=JSON.parse(localStorage.getItem(a.cle));if(v)D[a.id]=v}catch(e){}});return D}

/* Machines : liaison par nom, renommage dans les deux sens, ajout proposé, suppression locale respectée */
function syncM(C){const M=cfg.machines;if(!M)return{ch:false,manque:[]};const L=M.list(),now=Date.now();let ch=false;
  const ign=new Set(C.ign[A.id]||[]),avant=new Set(C.pres[A.id]||[]);
  L.forEach(m=>{let g=0;while(m.cid&&C.alias[m.cid]&&g++<20){m.cid=C.alias[m.cid];ch=true}});
  L.forEach(m=>{const n=String(M.nom(m)||'').trim();if(!n)return;let c=m.cid&&C.machines.find(x=>x.id===m.cid);
    if(!c){c=C.machines.find(x=>nk(x.nom)===nk(n));if(!c){c={id:uid(),nom:n,maj:now};C.machines.push(c)}m.cid=c.id;m.cnom=n;ch=true;return}
    if(m.cnom!==undefined&&n!==m.cnom){const o=C.machines.find(x=>x!==c&&nk(x.nom)===nk(n));
      if(o){C.alias[c.id]=o.id;C.machines=C.machines.filter(x=>x!==c);m.cid=o.id;c=o}else{c.nom=n;c.maj=now}m.cnom=c.nom;ch=true}
    else if(c.nom!==n){M.renommer(m,c.nom,n);m.cnom=c.nom;ch=true}
    else if(m.cnom===undefined){m.cnom=n;ch=true}});
  const pres=new Set(L.map(m=>m.cid).filter(Boolean));avant.forEach(id=>{if(!pres.has(id))ign.add(id)});pres.forEach(id=>ign.delete(id));
  C.pres[A.id]=[...pres];C.ign[A.id]=[...ign];
  let manque=C.machines.filter(c=>!pres.has(c.id)&&!ign.has(c.id));
  if(!L.length&&manque.length&&!C.auto[A.id]){manque.forEach(c=>{const m=M.creer(c.nom);m.cid=c.id;m.cnom=c.nom});C.pres[A.id]=manque.map(c=>c.id);ch=true;
    say(manque.length+' machine'+(manque.length>1?'s':'')+' reprise'+(manque.length>1?'s':'')+' de la liste commune');manque=[]}
  C.auto[A.id]=1;
  const vus=new Set(Object.values(C.pres).flat());C.machines=C.machines.filter(c=>vus.has(c.id)||!Object.values(C.ign).some(l=>l.includes(c.id)));
  return{ch,manque}}
/* Outils : même référence = fournisseur + référence ; ajouts et modifications partagés, suppression locale respectée */
function syncO(C){const O=cfg.outils;if(!O)return false;if(O.prep)O.prep();const L=O.list(),now=Date.now();let ch=false;const cm=new Map(C.outils.map(c=>[okey(c),c]));
  const ign=new Set(C.oign[A.id]||[]),avant=new Set(C.opres[A.id]||[]),ici=new Set();
  L.forEach(o=>{const k=okey(o);if(k==='|')return;ici.add(k);ign.delete(k);let c=cm.get(k);const s=sig(o);
    if(!c){c={id:uid(),maj:now};FO.forEach(f=>c[f]=nv(o[f])===''?'':o[f]);C.outils.push(c);cm.set(k,c);o.csig=s;ch=true}
    else if(o.csig===undefined){FO.forEach(f=>{if(nv(o[f])==='')o[f]=c[f]??'';else c[f]=o[f]});c.maj=now;o.csig=sig(o);ch=true}
    else if(o.csig!==s){FO.forEach(f=>c[f]=o[f]??'');c.maj=now;o.csig=s;ch=true}
    else if(sig(c)!==s){FO.forEach(f=>o[f]=c[f]??'');o.csig=sig(o);ch=true;if(O.maj)O.maj(o)}
    if(O.mesure){const v=O.mesure(o);c.vie=v?v.vie:'';c.nVie=v?v.nVie:0}else if(O.recoit&&c.nVie!==undefined&&(nv(o.vie)!==nv(c.vie)||(o.nVie||0)!==(c.nVie||0))){o.vie=c.vie;o.nVie=c.nVie;ch=true}});
  avant.forEach(k=>{if(!ici.has(k))ign.add(k)});
  C.outils.forEach(c=>{const k=okey(c);if(ici.has(k)||ign.has(k))return;const o={};FO.forEach(f=>o[f]=c[f]??'');if(O.recoit&&c.nVie!==undefined){o.vie=c.vie;o.nVie=c.nVie}const x=O.creer(o);x.csig=sig(x);ici.add(k);ch=true});
  C.opres[A.id]=[...ici];C.oign[A.id]=[...ign];return ch}
let manque=[];
function sync(redraw){if(!cfg||bloque||perime)return;const C=rd();const r=syncM(C);const o=syncO(C);manque=r.manque;wr(C);if(r.ch||o)cfg.enregistrer(!!redraw);if(redraw)rappel()}

/* ---------- Ouverture d'une machine par l'adresse (QR code) ---------- */
function ouvrirParAdresse(){let h=location.hash||'';try{h=decodeURIComponent(h)}catch(e){}const m=h.match(/^#machine=(.+)$/);if(!m||!cfg.machines||!cfg.ouvrirMachine)return;
  const n=m[1].trim(),x=cfg.machines.list().find(y=>nk(cfg.machines.nom(y))===nk(n));
  if(x)cfg.ouvrirMachine(x);else{say('Machine « '+n+' » introuvable sur cet appareil');history.replaceState(null,'',location.pathname+location.search)}}

/* ---------- Sauvegarde des 4 applis ---------- */
function livrer(nom,blob,msg){if(typeof EXP!=='undefined'&&EXP.deliver){EXP.deliver(nom,blob,msg);return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nom;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);say(msg)}
const slug=s=>nk(s||'appareil').slice(0,24)||'appareil';
function sauvegarder(){sync(false);const C=rd(),D={};APPS.forEach(a=>{const v=localStorage.getItem(a.cle);if(v)D[a.cle]=JSON.parse(v)});D[K]=C;
  const o={app:'Atelier',version:1,date:new Date().toISOString(),appareil:C.appareil||'',donnees:D};
  livrer(`atelier-sauvegarde_${slug(C.appareil)}_${new Date().toISOString().slice(0,10)}.json`,new Blob([JSON.stringify(o)],{type:'application/json'}),'Sauvegarde des applis enregistrée dans vos téléchargements');
  C.sauv=o.date;delete C.plusTard;wr(C);rappel()}
function contenu(D){const n=(x,k)=>x&&Array.isArray(x[k])?x[k].length:0,L=[];const h=D['suivisoluble.v1'];if(h)L.push(`Suivi huiles : ${n(h,'machines')} machine(s), ${Object.values(h.rel||{}).reduce((s,x)=>s+(x||[]).length,0)} relevé(s)`);
  const u=D['usicalc.v1'];if(u)L.push(`UsiCalc : ${n(u,'machines')} machine(s), ${n(u,'journal')} entrée(s) de journal`);const e=D['essaisoutils.v1'];if(e)L.push(`Essais outils : ${n(e,'essais')} essai(s), ${n(e,'cat')} plaquette(s)`);
  const v=D['vieoutils.v1'];if(v)L.push(`Vie des outils : ${n(v,'machines')} machine(s), ${n(v,'events')} changement(s), ${n(v,'outils')} outil(s)`);return L}

/* ---------- Export Power BI : une feuille par table, colonnes fixes ---------- */
const DT=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m&&typeof EXP!=='undefined'?[EXP.xdate(m[0]),2]:''};
const ON=b=>b?'Oui':'Non',N=v=>{const x=num(v);return isFinite(x)?x:''};
const MATS={acier:'Acier non allié / décolletage',allie:'Acier allié / traité',inox:'Inox',alu:'Aluminium',cuivreux:'Laiton / cuivreux',fonte:'Fonte',refractaire:'Titane / base nickel'};
function powerbi(){if(typeof EXP==='undefined'){say('Export indisponible dans cette appli');return}sync(false);const C=rd(),D=stores(),ap=C.appareil||'Cet appareil',bk=EXP.book();
  const sheet=(nom,H,R)=>bk.sheet(nom,[H.map(h=>[h,1])].concat(R),{cols:H.map(h=>Math.max(10,Math.min(28,h.length+4))),freeze:1,filter:1});
  const mN=(L,id)=>(L||[]).find(x=>x.id===id)||null;
  const h=D.huiles||{},u=D.usicalc||{},v=D.vie||{},e=D.essais||{};const uName=m=>m?([m.marque,m.modele].filter(Boolean).join(' ')||'Machine sans nom'):'';
  // Machines
  const noms=new Map();const add=(n,app)=>{n=String(n||'').trim();if(!n)return;const k=nk(n);if(!noms.has(k))noms.set(k,{nom:n,apps:new Set()});noms.get(k).apps.add(app)};
  (h.machines||[]).forEach(m=>add(m.nom,'huiles'));(u.machines||[]).forEach(m=>add(uName(m),'usicalc'));(v.machines||[]).forEach(m=>add(m.nom,'vie'));(e.essais||[]).forEach(x=>add(x.machine,'essais'));C.machines.forEach(c=>add(c.nom,'liste'));
  sheet('Machines',['Appareil','Machine','Suivi huiles','UsiCalc','Vie des outils','Essais outils'],[...noms.values()].map(x=>[ap,x.nom,ON(x.apps.has('huiles')),ON(x.apps.has('usicalc')),ON(x.apps.has('vie')),ON(x.apps.has('essais'))]));
  // Huiles
  const P=id=>(h.produits||[]).find(p=>p.id===id)||{};
  const plage=(m,r)=>{if(isFinite(num(r.cmin))&&isFinite(num(r.cmax)))return[num(r.cmin),num(r.cmax)];if(isFinite(num(m.cmin))&&isFinite(num(m.cmax)))return[num(m.cmin),num(m.cmax)];const p=P(r.produit||m.produit),pl=p.plages&&p.plages[r.matiere];
    if(pl&&isFinite(num(pl[0]))&&isFinite(num(pl[1])))return[num(pl[0]),num(pl[1])];return[num(p.cmin),num(p.cmax)]};
  const RH=[];(h.machines||[]).forEach(m=>{((h.rel||{})[m.id]||[]).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).forEach(r=>{let c=num(r.conc);if(!isFinite(c)&&isFinite(num(r.brix))&&isFinite(num(r.facteur)))c=num(r.brix)*num(r.facteur);const[lo,hi]=plage(m,r);
    RH.push([ap,m.nom||'',P(r.produit||m.produit).nom||'',DT(r.date),r.type==='vidange'?'Vidange':'Relevé',MATS[r.matiere]||r.matiere||'',N(r.brix),N(r.facteur),isFinite(c)?Math.round(c*100)/100:'',N(lo),N(hi),isFinite(c)&&isFinite(lo)&&isFinite(hi)?ON(c>=lo&&c<=hi):'',N(r.ph),N(r.concAjout),N(r.eauAjout),r.operateur||'',Array.isArray(r.aspects)?r.aspects.join(', '):(r.aspects||''),r.note||''])})});
  sheet('Huiles_Releves',['Appareil','Machine','Produit','Date','Type','Matière','Brix','Facteur','Concentration','Plage mini','Plage maxi','Dans la plage','pH','Concentré ajouté (L)','Eau ajoutée (L)','Opérateur','Aspects','Observation'],RH);
  // Vie des outils
  const RV=(v.events||[]).slice().sort((a,b)=>(a.n||0)-(b.n||0)).map(x=>{const m=mN(v.machines,x.machineId),o=(v.outils||[]).find(y=>y.id===x.outilId)||x.outil||{},fin=FIN.includes(x.raison),pc=num(x.pieces),pr=num(o.prix),ar=num(o.aretes)>0?num(o.aretes):1;
    return[ap,x.n||'',DT(x.date),x.heure||'',m?m.nom:'',x.pos||'',o.ref||x.outilTxt||'',o.fourn||'',o.desig||'',o.type||'',o.code||'',N(pr),N(o.aretes),N(x.compteur),N(pc),x.raison||'',ON(fin),fin&&!x.annule&&pc>0&&isFinite(pr)?Math.round(pr/ar/pc*10000)/10000:'',x.arete||'',x.typo||'',x.piece||'',x.source||'',x.by||'',DT(x.at),ON(!!x.annule),x.annule?x.annule.motif||'':'',x.note||'']});
  sheet('Vie_Changements',['Appareil','N°','Date','Heure','Machine','Position','Outil','Fournisseur','Désignation','Type','Code article','Prix','Arêtes','Compteur','Pièces','Raison','Fin de vie','Coût par pièce','N° arête','Typologie','Pièce ou OF','Origine','Régleur','Saisi le','Annulée','Motif annulation','Note'],RV);
  // Outils (liste commune)
  sheet('Outils',['Appareil','Code article','Référence','Fournisseur','Désignation','Type','Nuance','Arêtes','Prix','Durée de vie mesurée','Fins de vie mesurées'],C.outils.map(c=>[ap,c.code||'',c.ref||'',c.fourn||'',c.desig||'',c.type||'',c.nuance||'',N(c.aretes),N(c.prix),N(c.vie),N(c.nVie)]));
  // Essais
  const E=e.essais||[],ref=(x,id)=>(x.refs||[]).find(r=>r.id===id)||{};
  sheet('Essais',['Appareil','Essai','Type','Statut','Machine','Pièce','Opération','Matière','Objectif','Volume par an','Début','Échéance','Décision le','Demandeur','Référence retenue','Conclusion'],E.map(x=>[ap,x.num||'',x.type||'',x.statut||'',x.machine||'',x.piece||'',x.operation||'',x.matiere||'',x.objectif||'',N(x.volume),DT(x.debut),DT(x.echeance),DT(x.finDate),x.demandeur||'',x.gagnant?ref(x,x.gagnant).ref||'':'',x.conclusion||'']));
  sheet('Essais_References',['Appareil','Essai','Rôle','Référence','Fournisseur','Désignation','Prix','Arêtes','Réaffûtages','Prix réaffûtage','Temps de cycle (s)','Durée de vie connue'],E.flatMap(x=>(x.refs||[]).map(r=>[ap,x.num||'',r.role||'',r.ref||'',r.fourn||'',r.desig||'',N(r.prix),N(r.aretes),N(r.reaff),N(r.prixReaff),N(r.cycle),N(r.vie)])));
  sheet('Essais_Resultats',['Appareil','Essai','Référence','Rôle','Date','Pièces','Fin','Usure VB','Ra','Temps de cycle (s)','Copeau','Opérateur','Note','Source'],E.flatMap(x=>(x.res||[]).map(r=>{const f=ref(x,r.refId);return[ap,x.num||'',f.ref||'',f.role||'',DT(r.date),N(r.pieces),r.fin||'',N(r.vb),N(r.ra),N(r.cycle),r.copeau||'',r.op||'',r.note||'',r.src?'Vie des outils':'Saisie']})));
  // UsiCalc : colonnes fixes (mêmes champs que les formulaires de l'appli)
  const UT={journal:[['date','Date','d'],['machine','Machine','m'],['type','Type'],['alarme','Code alarme'],['symptome','Symptôme'],['cause','Cause'],['action','Action réalisée'],['pieces','Pièces utilisées'],['intervenant','Intervenant'],['temps','Temps d’intervention (h)','n'],['arret','Arrêt machine (h)','n']],
    fluide:[['date','Date','d'],['machine','Machine','m'],['produit','Produit'],['brix','Brix','n'],['facteur','Facteur','n'],['_conc','Concentration','n'],['ph','pH','n'],['note','Observation']],
    essais:[['type','Type d’outil'],['statut','Statut'],['machine','Machine','m'],['debut','Début','d'],['piece','Pièce'],['matiere','Matière'],['objectif','Objectif'],['volume','Volume','n'],['refA','Référence actuelle'],['fournA','Fournisseur actuel'],['prixA','Prix actuel','n'],['aretesA','Arêtes actuelle','n'],['vieA','Durée de vie actuelle','n'],['condA','Conditions actuelle'],['refT','Référence testée'],['fournT','Fournisseur testé'],['prixT','Prix testé','n'],['aretesT','Arêtes testée','n'],['condT','Conditions testée'],['conclusion','Conclusion']],
    alarmes:[['machine','Machine','m'],['cn','Commande numérique'],['code','Code alarme'],['libelle','Libellé'],['niveau','Qui intervient'],['cause','Cause probable'],['action','Action corrective']],
    plans:[['machine','Machine','m'],['tache','Tâche'],['unite','Fréquence en'],['freq','Fréquence','n'],['derniere','Dernière réalisation','d'],['derniereH','Compteur à la dernière réalisation (h)','n'],['duree','Durée estimée (min)','n'],['consigne','Consigne']],
    pieces:[['machine','Machine','m'],['categorie','Catégorie'],['designation','Désignation'],['refConst','Référence constructeur'],['refFourn','Référence fournisseur'],['fournisseur','Fournisseur'],['codeInterne','Code article interne'],['emplacement','Emplacement'],['stock','Stock','n'],['seuil','Seuil mini','n'],['prix','Prix unitaire','n'],['notes','Notes']]};
  Object.entries(UT).forEach(([k,F])=>{const L=Array.isArray(u[k])?u[k]:[];
    sheet('UsiCalc_'+k,['Appareil'].concat(F.map(f=>f[1])),L.map(r=>[ap].concat(F.map(([f,,t])=>{if(f==='_conc'){const c=num(r.brix)*num(r.facteur);return isFinite(c)?Math.round(c*100)/100:''}const v=r[f];return t==='d'?DT(v):t==='n'?N(v):t==='m'?uName(mN(u.machines,v))||v||'':Array.isArray(v)?v.join(', '):v==null?'':String(v)}))))});
  sheet('Export',['Appareil','Exporté le','Version'],[[ap,[EXP.xdate(new Date().toISOString().slice(0,10)),2],1]]);
  livrer(`atelier_powerbi_${slug(C.appareil)}.xlsx`,bk.blob(),'Fichier Power BI enregistré dans vos téléchargements')}

/* ---------- QR code (mode octet, correction M, versions 1 à 10) ---------- */
const QRT=[[0,0,0],[10,1,16],[16,1,28],[26,1,44],[18,2,32],[24,2,43],[16,4,27],[18,4,31],[22,0,0,2,38,2,39],[22,0,0,3,36,2,37],[26,0,0,4,43,1,44]];
const QRA=[[],[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
function qr(text){const data=[...new TextEncoder().encode(text)];let ver=0,tot=0;
  for(let v=1;v<=10;v++){const t=QRT[v],dc=t[3]?t[3]*t[4]+t[5]*t[6]:t[1]*t[2];if(4+(v<10?8:16)+data.length*8<=dc*8){ver=v;tot=dc;break}}if(!ver)throw new Error('Adresse trop longue pour le QR code');
  const T=QRT[ver],ecl=T[0],blocks=T[3]?[...Array(T[3]).fill(T[4]),...Array(T[5]).fill(T[6])]:Array(T[1]).fill(T[2]);
  const bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};put(4,4);put(data.length,ver<10?8:16);data.forEach(b=>put(b,8));
  put(0,Math.min(4,tot*8-bits.length));while(bits.length%8)bits.push(0);const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0;cw.length<tot;p^=1)cw.push(p?0x11:0xEC);
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
  const div=[];for(let i=0;i<ecl-1;i++)div.push(0);div.push(1);let rt=1;for(let i=0;i<ecl;i++){for(let j=0;j<div.length;j++){div[j]=mul(div[j],rt);if(j+1<div.length)div[j]^=div[j+1]}rt=mul(rt,2)}
  const rem=d=>{const r=Array(ecl).fill(0);d.forEach(b=>{const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))});return r};
  let k=0;const B=blocks.map(n=>{const d=cw.slice(k,k+n);k+=n;return{d,e:rem(d)}});const all=[];const mx=Math.max(...blocks);
  for(let i=0;i<mx;i++)B.forEach(b=>{if(i<b.d.length)all.push(b.d[i])});for(let i=0;i<ecl;i++)B.forEach(b=>all.push(b.e[i]));
  const n=ver*4+17,M=[...Array(n)].map(()=>Array(n).fill(false)),F=[...Array(n)].map(()=>Array(n).fill(false));
  const set=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  [[3,3],[n-4,3],[3,n-4]].forEach(([cx,cy])=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<n&&y>=0&&y<n)set(x,y,d!==2&&d!==4)}});
  const al=QRA[ver],la=al.length-1;al.forEach((a,i)=>al.forEach((b,j)=>{if((i===0&&j===0)||(i===0&&j===la)||(i===la&&j===0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
  const fmt=mask=>{const d=mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(d<<10|r)^0x5412,g=i=>((b>>>i)&1)===1;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
    for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,true)};
  fmt(0);
  if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=ver<<12|r;for(let i=0;i<18;i++){const bit=((b>>>i)&1)===1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,bit);set(c,a,bit)}}
  let i=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?n-1-vert:vert;
    if(!F[y][x]&&i<all.length*8){M[y][x]=((all[i>>>3]>>>(7-(i&7)))&1)===1;i++}}}
  const MK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!F[y][x]&&MK[m](x,y))M[y][x]=!M[y][x]};
  const pen=()=>{let p=0;const line=g=>{for(let a=0;a<n;a++){let run=1;for(let b=1;b<=n;b++){if(b<n&&g(a,b)===g(a,b-1))run++;else{if(run>=5)p+=run-2;run=1}}}};line((a,b)=>M[a][b]);line((a,b)=>M[b][a]);
    for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
    const pat=[1,0,1,1,1,0,1,0,0,0,0],tp=[0,0,0,0,1,0,1,1,1,0,1];for(let y=0;y<n;y++)for(let x=0;x+11<=n;x++){let a=true,b=true,c=true,d=true;for(let t=0;t<11;t++){const h=M[y][x+t]?1:0,v=M[x+t][y]?1:0;if(h!==pat[t])a=false;if(h!==tp[t])b=false;if(v!==pat[t])c=false;if(v!==tp[t])d=false}p+=40*(a+b+c+d)}
    let dk=0;M.forEach(r=>r.forEach(c=>{if(c)dk++}));p+=10*Math.floor(Math.abs(dk*20-n*n*10)/(n*n));return p};
  let best=0,bp=Infinity;for(let m=0;m<8;m++){apply(m);fmt(m);const s=pen();if(s<bp){bp=s;best=m}apply(m)}apply(best);fmt(best);return M}
function urlMachine(nom,app){return root()+(app?app.dossier:A.dossier)+'#machine='+encodeURIComponent(nom)}
function dessinQR(d,u,X,Y,taille,ink){const Q=qr(u),s=taille/(Q.length+2);Q.forEach((r,yy)=>r.forEach((c,xx)=>{if(c)d.rect(X+s+xx*s,Y+s+yy*s,s+.06,s+.06,ink)}))}
function etiquettes(){if(typeof EXP==='undefined'||!cfg.machines){say('Étiquettes indisponibles dans cette appli');return}const L=cfg.machines.list();if(!L.length){say('Aucune machine dans cette appli');return}
  const d=EXP.pdf(),C2=d.C;d.header('Étiquettes QR des machines',A.nom+' · à découper et coller sur chaque machine');let x=0,y=d.y+6;const W=(d.CW-20)/2,H=200;
  L.forEach(m=>{if(y+H>d.PH-50){d.page();y=d.y+6}const X=d.M+x*(W+20),nom=cfg.machines.nom(m),u=urlMachine(nom);
    d.box(X,y,W,H,C2.MUTED,.8);dessinQR(d,u,X+(W-140)/2,y+8,140,C2.INK);
    d.text(X+W/2,y+H-36,d.fit(nom,W-16,13,1),13,{b:1,al:'c'});d.text(X+W/2,y+H-20,'Scanner pour ouvrir '+A.nom,9,{al:'c',c:C2.GREY});d.text(X+W/2,y+H-8,d.fit(u.replace(/^https?:\/\//,''),W-16,6.5),6.5,{al:'c',c:C2.GREY});
    x++;if(x>1){x=0;y+=H+16}});
  livrer(`etiquettes-qr_${slug(A.nom)}.pdf`,d.finish(A.nom+' · étiquettes QR des machines','Étiquettes QR des machines',new Date()),'Étiquettes QR enregistrées dans vos téléchargements')}

/* ---------- Interface : bouton Applis, menu, rappel de sauvegarde ---------- */
const CSS=`.at-btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 12px;border:0;border-radius:99px;background:rgba(255,255,255,.16);color:#fff;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
.at-btn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8}.at-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (max-width:560px){.at-btn span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.at-btn{padding:4px 9px}}
.at-apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0 4px}.at-apps a{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;color:var(--ink);text-decoration:none;background:var(--card);min-height:44px}
.at-apps a b{font-size:15px}.at-apps a span{font-size:12.5px;color:var(--mut)}.at-apps a[aria-current]{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.at-sec{margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}.at-sec h3{font-size:16px;margin:0 0 6px}.at-sec p{margin:4px 0;font-size:14px;color:var(--mut)}
.at-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.at-row input[type=text]{flex:1;min-width:160px}
.at-ml{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}.at-ml li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-size:14px}
.at-ml li b{margin-right:auto}.at-ml .tg{font-size:12px;color:var(--mut);border:1px solid var(--line);border-radius:6px;padding:1px 6px}
.at-rappel{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 14px;padding:10px 12px;border:1px solid var(--warn);border-radius:12px;background:var(--card);font-size:14px;color:var(--ink)}.at-rappel span{flex:1 1 220px}`;
function ui(){if($q('#at-style'))return;const st=document.createElement('style');st.id='at-style';st.textContent=CSS;document.head.appendChild(st);
  const md=document.createElement('div');md.className='modal';md.id='at-modal';md.setAttribute('role','dialog');md.setAttribute('aria-modal','true');md.setAttribute('aria-labelledby','at-h');md.innerHTML='<div class="sheet" id="at-sheet"></div>';document.body.appendChild(md);
  md.addEventListener('click',e=>{if(e.target===md)fermer()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&md.classList.contains('on'))fermer()});
  const b=$q('#at-btn');if(b)b.addEventListener('click',menu)}
let retour=null;
function fermer(){$q('#at-modal').classList.remove('on');if(retour&&retour.focus)retour.focus()}
function menu(){sync(true);const C=rd(),sh=$q('#at-sheet');if(!$q('#at-modal').classList.contains('on'))retour=document.activeElement;
  const presence=c=>APPS.filter(a=>(C.pres[a.id]||[]).includes(c.id)).map(a=>`<span class="tg">${esc(a.nom.replace('Suivi huiles solubles','Huiles'))}</span>`).join('');
  sh.innerHTML=`<h2 id="at-h">Applis de l’atelier</h2>
   <div class="at-apps">${APPS.map(a=>`<a href="${esc(root()+a.dossier)}"${a.id===A.id?' aria-current="page"':''}><b>${esc(a.nom)}</b><span>${a.id===A.id?'Ouverte':'Ouvrir'}</span></a>`).join('')}</div>
   <div class="at-sec"><h3>Cet appareil</h3><p>Le nom de l’appareil apparaît dans les sauvegardes et dans l’export Power BI.</p>
    <div class="at-row"><input type="text" id="at-nom" value="${esc(C.appareil||'')}" placeholder="ex. PC atelier, téléphone" aria-label="Nom de cet appareil"><button class="btn ghost sm" type="button" id="at-nom-ok">Enregistrer le nom</button></div></div>
   <div class="at-sec"><h3>Sauvegarde des 4 applis</h3><p>${C.sauv?'Dernière sauvegarde : '+jour(C.sauv)+' ('+ilya(C.sauv)+').':'Aucune sauvegarde des applis sur cet appareil.'} Un seul fichier contient les données des 4 applis de cet appareil.</p>
    <div class="at-row"><button class="btn" type="button" id="at-sv">Sauvegarder les 4 applis</button><button class="btn ghost" type="button" id="at-rb">Restaurer une sauvegarde</button><input type="file" id="at-rf" accept=".json,application/json" hidden aria-label="Fichier de sauvegarde"></div><div id="at-rp"></div></div>
   <div class="at-sec"><h3>Export Power BI</h3><p>Un classeur Excel, une table par feuille, toujours les mêmes colonnes : machines, relevés d’huile, changements d’outils, outils, essais, références, résultats, tables UsiCalc. Enregistrez-le toujours au même endroit pour actualiser Power BI.</p>
    <div class="at-row"><button class="btn" type="button" id="at-pbi">Exporter pour Power BI</button></div></div>
   ${cfg.machines?`<div class="at-sec"><h3>Machines de l’atelier (${C.machines.length})</h3><p>Liste commune aux applis de cet appareil. Un nouveau nom ici renomme la machine partout.</p>
    ${manque.length?`<div class="at-row"><span>Pas encore dans ${esc(A.nom)} : ${manque.map(c=>esc(c.nom)).join(', ')}</span><button class="btn sm" type="button" id="at-add">Ajouter ${manque.length>1?'ces machines':'cette machine'}</button><button class="btn ghost sm" type="button" id="at-ign">Ne pas les ajouter</button></div>`:''}
    <ul class="at-ml">${C.machines.slice().sort((a,b)=>a.nom.localeCompare(b.nom)).map(c=>`<li><b>${esc(c.nom)}</b>${presence(c)}<button class="btn ghost sm" type="button" data-ren="${esc(c.id)}">Renommer</button></li>`).join('')||'<li>Aucune machine pour l’instant.</li>'}</ul>
    ${cfg.ouvrirMachine?`<div class="at-row"><button class="btn ghost" type="button" id="at-qr">Étiquettes QR des machines (PDF)</button></div><p>Collez l’étiquette sur la machine : le QR code ouvre ${esc(A.nom)} sur cette machine.</p>`:''}</div>`:''}
   ${cfg.outils?`<div class="at-sec"><h3>Outils partagés</h3><p>${C.outils.length} référence${C.outils.length>1?'s':''} commune${C.outils.length>1?'s':''} à Vie des outils et Essais outils sur cet appareil. Un ajout ou une correction dans l’une se retrouve dans l’autre.</p></div>`:''}
   <div class="at-row" style="margin-top:16px"><button class="btn ghost" type="button" id="at-x">Fermer</button></div>`;
  $q('#at-modal').classList.add('on');sh.scrollTop=0;$q('#at-x').focus();
  $q('#at-x').onclick=fermer;$q('#at-sv').onclick=sauvegarder;$q('#at-pbi').onclick=()=>{try{powerbi()}catch(x){console.error(x);say('Export Power BI impossible : '+x.message)}};
  $q('#at-nom-ok').onclick=()=>{const c=rd();c.appareil=$q('#at-nom').value.trim();wr(c);say('Nom de l’appareil enregistré')};
  $q('#at-rb').onclick=()=>$q('#at-rf').click();
  $q('#at-rf').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;let o;try{o=JSON.parse(await f.text())}catch(x){say('Fichier illisible');return}
    if(!o||o.app!=='Atelier'||!o.donnees){$q('#at-rp').innerHTML='<p>Ce fichier n’est pas une sauvegarde des 4 applis. Pour la sauvegarde d’une seule appli, utilisez la restauration de cette appli.</p>';return}
    $q('#at-rp').innerHTML=`<p>Sauvegarde du ${esc(jour(o.date))}${o.appareil?' ('+esc(o.appareil)+')':''} : ${contenu(o.donnees).map(esc).join(' · ')||'vide'}.</p><p><b>Les données actuelles de ces applis sur cet appareil seront remplacées.</b> Faites d’abord une sauvegarde si besoin.</p><div class="at-row"><button class="btn danger" type="button" id="at-go">Remplacer les données</button></div>`;
    $q('#at-go').onclick=()=>{bloque=true;const D={};Object.entries(o.donnees).forEach(([k,v])=>{if(k===K||APPS.some(a=>a.cle===k))D[k]=v});
      try{localStorage.setItem('atelier.restauration',JSON.stringify(D))}catch(x){try{Object.entries(D).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))}catch(y){bloque=false;say('Restauration impossible : mémoire pleine');return}}
      say('Sauvegarde restaurée : l’appli redémarre');setTimeout(()=>location.reload(),600)}};
  if(cfg.machines){const ad=$q('#at-add');if(ad)ad.onclick=()=>{manque.forEach(x=>{const m=cfg.machines.creer(x.nom);m.cid=x.id;m.cnom=x.nom});cfg.enregistrer(true);sync(true);say('Machines ajoutées');menu()};
    const ig=$q('#at-ign');if(ig)ig.onclick=()=>{const c=rd();c.ign[A.id]=[...new Set((c.ign[A.id]||[]).concat(manque.map(x=>x.id)))];wr(c);manque=[];menu()};
    sh.querySelectorAll('[data-ren]').forEach(b=>b.onclick=()=>{const c=rd(),m=c.machines.find(x=>x.id===b.dataset.ren);if(!m)return;const li=b.closest('li');
      li.innerHTML=`<input type="text" value="${esc(m.nom)}" aria-label="Nouveau nom de ${esc(m.nom)}" style="flex:1;min-width:160px"><button class="btn sm" type="button">Renommer partout</button>`;const inp=li.querySelector('input');inp.focus();
      li.querySelector('button').onclick=()=>{const n=inp.value.trim();if(!n)return;const c2=rd(),x=c2.machines.find(y=>y.id===m.id),o=c2.machines.find(y=>y!==x&&nk(y.nom)===nk(n));if(!x)return;
        if(o){c2.alias[x.id]=o.id;c2.machines=c2.machines.filter(y=>y!==x);say('Machines regroupées sous « '+o.nom+' »')}else{x.nom=n;x.maj=Date.now();say('Machine renommée : les autres applis suivront à leur ouverture')}wr(c2);sync(true);menu()}});
    const q=$q('#at-qr');if(q)q.onclick=()=>{try{etiquettes()}catch(x){console.error(x);say('Étiquettes impossibles : '+x.message)}}}}
function rappel(){const C=rd(),old=$q('#at-rappel');if(old)old.remove();const D=stores();if(!Object.keys(D).length)return;
  const ref=C.sauv||C.premier,age=(Date.now()-new Date(ref))/864e5;if(age<7||(C.plusTard&&Date.now()<C.plusTard))return;const main=$q('main');if(!main)return;
  const d=document.createElement('div');d.className='at-rappel';d.id='at-rappel';d.setAttribute('role','status');
  d.innerHTML=`<span>${C.sauv?'Dernière sauvegarde des applis '+ilya(C.sauv)+'.':'Aucune sauvegarde des applis depuis '+Math.floor(age)+' jours.'} Un effacement du navigateur ferait tout perdre.</span><button class="btn sm" type="button">Sauvegarder les 4 applis</button><button class="btn ghost sm" type="button">Plus tard</button>`;
  main.prepend(d);const[b1,b2]=d.querySelectorAll('button');b1.onclick=sauvegarder;b2.onclick=()=>{const c=rd();c.plusTard=Date.now()+2*864e5;wr(c);d.remove()}}

function init(c){cfg=c;A=APPS.find(a=>a.id===c.app);const go=()=>{ui();sync(true);ouvrirParAdresse();
    document.addEventListener('visibilitychange',()=>{if(perime&&document.visibilityState==='visible'){location.reload();return}sync(document.visibilityState==='visible')});
    // Données de cette appli changées dans une autre fenêtre (restauration, même appli ouverte deux fois) : ne rien réécrire, recharger.
    window.addEventListener('storage',e=>{if(e.key!==null&&e.key!==A.cle&&e.key!=='atelier.restauration')return;perime=true;
      if(document.visibilityState!=='visible'||!document.querySelector('.modal.on'))location.reload();else say('Données modifiées dans une autre fenêtre : l’appli se rechargera à la fermeture de ce formulaire')});
    document.addEventListener('click',()=>{if(perime&&!document.querySelector('.modal.on'))location.reload()},true);
    window.addEventListener('pagehide',()=>sync(false));window.addEventListener('hashchange',ouvrirParAdresse)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}
return{init,sync,qr,dessinQR,urlMachine,sauvegarder,powerbi,etiquettes,menu,machines:()=>rd().machines.map(c=>c.nom),appli:()=>A}})();
