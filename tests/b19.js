// Test de l'export Power BI depuis UsiCalc avec relevés d'huile et tables UsiCalc (données fictives).
const {chromium}=require('playwright');const fs=require('fs');const R='http://127.0.0.1:8775/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];const ctx=await br.newContext({acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(R+'usicalc/');await p.evaluate(()=>{localStorage.clear();
  localStorage.setItem('suivisoluble.v1',JSON.stringify({machines:[{id:'m1',nom:'Tour A',produit:'p1',matiere:'acier'}],produits:[{id:'p1',nom:'Produit test',facteur:1.6,cmin:7,cmax:12,plages:{acier:[7,10],inox:[8,12]}}],
   rel:{m1:[{id:'r1',date:'2026-11-02',type:'releve',matiere:'acier',brix:5,facteur:1.6,conc:8,ph:9.1,operateur:'Op 1'},{id:'r2',date:'2026-11-09',type:'releve',matiere:'inox',brix:4,facteur:1.6,ph:8.9},{id:'r3',date:'2026-11-16',type:'vidange',matiere:'acier',brix:7,facteur:1.6,conc:11.2}]}}));
  localStorage.setItem('suivisoluble.p.seeded','1');
  localStorage.setItem('usicalc.v1',JSON.stringify({machines:[{id:'u1',marque:'Marque X',modele:'TX200'}],plans:[{id:'pl',machine:'u1',tache:'Graissage',unite:'jours',freq:7,derniere:'2026-11-20'}],pieces:[],alarmes:[],journal:[{id:'j1',machine:'u1',date:'2026-11-05',type:'Curatif',temps:2,arret:1.5,intervenant:'Maint 1'}],fluide:[{id:'f1',machine:'u1',date:'2026-11-06',produit:'Produit test',brix:5.5,facteur:1.6,ph:9}],essais:[]}))});
 await p.reload();await p.waitForTimeout(700);await p.click('#at-btn');await p.waitForTimeout(150);
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('#at-pbi')]);fs.copyFileSync(await d.path(),'pbi2.xlsx');console.log('fichier :',d.suggestedFilename());
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
