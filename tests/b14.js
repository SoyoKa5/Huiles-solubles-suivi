// Test de l'appli Vie des outils sur un écran de PC d'atelier (données fictives).
const {chromium}=require('playwright');const fs=require('fs');
const B='http://127.0.0.1:8770/Huiles-solubles-suivi/vie-outils/';
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 const sub=async()=>{await p.click('#mform button[type=submit]');await p.waitForTimeout(200)};
 await p.goto(B);await p.waitForTimeout(1000);console.log('accueil :',(await p.textContent('#mhead')).slice(0,90));
 // Référentiel : régleur, typologies
 await p.goto(B+'#ref');await p.click('[data-r="regleurs"]');await p.fill('#nl','Régleur 1');await p.click('[data-addl="regleurs"]');await p.waitForTimeout(150);
 console.log('régleur choisi :',await p.$eval('#who',s=>s.value));
 await p.click('[data-r="typos"]');await p.fill('#nl','Axes inox');await p.click('[data-addl="typos"]');await p.fill('#nl','Douilles laiton');await p.click('[data-addl="typos"]');
 // Import au format de la base de l'armoire (prix en centimes)
 await p.click('[data-r="outils"]');await p.click('[data-imp]');await p.waitForTimeout(150);
 const T=['articlesource.article.articleNumber\tarticlesource.article.label\tarticlesource.sourceArticleNumber\tarticlesource.supplier.name\tarticlesource.article.description\tarticlesource.article.detailedDescription\tarticlesource.price',
  'A00000001\tPlaquette tournage CNMG\tREF-A\tFournisseur 1\tPlaquette tournage\tTexte long\t858',
  'A00000002\tPlaquette tournage CNMG premium\tREF-B\tFournisseur 2\tPlaquette tournage\tTexte long\t1040',
  'A00000003\tForet carbure 6 mm 5xD\tFOR-6\tFournisseur 3\tForet 5xD\t\t3250',
  'A00000004\tPied a coulisse\tMET-1\tMetrologie\tMesure\t\t5000',
  'A00000005\tPlaquette tronçonnage\tREF-C\tFournisseur 1\tPlaquette tronconnage\t\t1210'].join('\n');
 await p.fill('#i-ta',T);await p.waitForTimeout(200);console.log('aperçu import :',await p.textContent('#i-prev'));await p.click('#i-go');await p.waitForTimeout(250);
 console.log('référentiel :',await p.$$eval('#rbody tbody tr',a=>a.map(r=>r.innerText.replace(/\t/g,' | ')).join(' || ')));
 // Arêtes des plaquettes
 for(const ref of ['REF-A','REF-B']){await p.click(`#rbody tr:has-text("${ref}")`);await p.waitForTimeout(150);await p.fill('#m-aretes','4');await sub()}
 // Machine et positions
 await p.goto(B+'#saisie');await p.click('[data-addm]');await p.fill('#m-nom','Tour A');await p.fill('#m-pos','T01, T02, T03');await sub();
 await p.click('[data-editp]');await p.fill('#m-op','Ébauche');await p.fill('#m-outil','REF-A · Fournisseur 1 · Plaquette tournage CNMG');await sub();
 // Changements sur T01
 const chg=async(o)=>{await p.click('.pcard:has-text("T01") [data-chg]');await p.waitForTimeout(150);if(o.compteur!==undefined){await p.fill('#m-compteur',String(o.compteur));await p.dispatchEvent('#m-compteur','input')}
   if(o.pieces!==undefined)await p.fill('#m-pieces',String(o.pieces));if(o.raison)await p.selectOption('#m-raison',o.raison);if(o.monte)await p.fill('#m-monte',o.monte);await p.selectOption('#m-typo',o.typo||'Axes inox');const pc=await p.inputValue('#m-pieces');await sub();return pc};
 await chg({compteur:1000,pieces:100});console.log('auto 1095 ->',await chg({compteur:1095}));await chg({compteur:1195});
 await chg({compteur:1290,monte:'REF-B · Fournisseur 2 · Plaquette tournage CNMG premium'});
 await chg({compteur:1440});await chg({compteur:1600,raison:'Casse'});await chg({compteur:1650,raison:'Changement préventif'});
 console.log('carte T01 :',(await p.textContent('.pcard:has-text("T01")')).replace(/\s+/g,' '));
 // Modification motivée puis annulation
 await p.goto(B+'#journal');await p.waitForTimeout(200);await p.click('#jtab tr[data-ev]:has(td:text-is("2"))');await p.waitForTimeout(150);await p.click('[data-evmod]');await p.waitForTimeout(150);
 await p.fill('#m-pieces','96');await p.fill('#m-motif','Erreur de lecture du compteur');await sub();
 await p.click('#jtab tr[data-ev]:has(td:text-is("7"))');await p.waitForTimeout(150);await p.click('[data-evcan]');await p.waitForTimeout(150);await p.fill('#m-motif','Doublon de saisie');await sub();
 console.log('journal :\n  '+await p.$$eval('#jtab tbody tr',a=>a.map(r=>r.innerText.replace(/\t/g,' | ')).join('\n  ')));
 // Analyse
 await p.goto(B+'#analyse');await p.selectOption('#ap','all');await p.waitForTimeout(200);
 console.log('KPI :',await p.$$eval('#ak div',a=>a.map(x=>x.innerText.replace(/\n/g,' : ')).join(' / ')));
 console.log('comparaison :',await p.textContent('#acmp'));
 console.log('par poste :',await p.$$eval('#apos tbody tr',a=>a.map(r=>r.innerText.replace(/\t/g,' | ')).join(' || ')));
 await p.screenshot({path:'vie-analyse.png',fullPage:true});
 const dl=async(sel,out)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click(sel)]);if(!d){console.log(sel,': aucun fichier');return}fs.copyFileSync(await d.path(),out);console.log(sel,':',d.suggestedFilename(),fs.statSync(out).size,'octets')};
 await dl('#x-xlsx','vie.xlsx');await dl('#x-pdf','vie.pdf');
 await p.goto(B+'#saisie');await p.waitForTimeout(200);await p.screenshot({path:'vie-saisie.png'});await dl('#b-fiche','fiche.pdf');
 await p.goto(B+'#donnees');await p.waitForTimeout(200);console.log('traçabilité :',await p.$$eval('#trace .item',a=>a.length),'ligne(s)');
 // Téléphone
 const c2=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const st=await p.evaluate(()=>localStorage.getItem('vieoutils.v1'));await c2.addInitScript(s=>localStorage.setItem('vieoutils.v1',s),st);
 const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(B+'#saisie');await q.waitForTimeout(600);console.log('mobile débordement :',await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth));await q.screenshot({path:'vie-mobile.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close();
})();
