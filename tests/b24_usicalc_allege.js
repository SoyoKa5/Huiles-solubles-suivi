// Test : UsiCalc sans Maintenance, Fluide ni Essais ; les anciennes données restent stockées. Données fictives.
const {chromium}=require('playwright');const R='http://127.0.0.1:8779/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:1366,height:800}});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 await p.goto(R+'usicalc/');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('usicalc.v1',JSON.stringify({machines:[{id:'u1',marque:'Marque X',modele:'TX200',type:'Poupée mobile'}],
  plans:[{id:'pl',machine:'u1',tache:'Graissage',unite:'jours',freq:7}],pieces:[{id:'pi',designation:'Filtre'}],alarmes:[{id:'al',code:'1001'}],journal:[{id:'j1',date:'2026-11-02',machine:'u1',type:'Curatif'}],
  fluide:[{id:'f1',date:'2026-11-03',machine:'u1',brix:5,facteur:1}],essais:[{id:'e1',type:'Plaquette',statut:'En cours',machine:'u1'}]}))});
 await p.reload();await p.waitForTimeout(800);
 console.log('onglets :',await p.$$eval('nav.tabs a',a=>a.map(x=>x.textContent.trim()).join(' | ')));
 for(const v of ['maintenance','fluide','essais']){await p.goto(R+'usicalc/#'+v);await p.waitForTimeout(300);console.log('#'+v,'→ vue affichée :',await p.$eval('.view.on',s=>s.id))}
 await p.goto(R+'usicalc/#machines');await p.waitForTimeout(400);console.log('fiche machine :',(await p.textContent('#mdet')).replace(/\s+/g,' ').slice(0,120));
 await p.click('[data-edit="machines:u1"]');await p.fill('#m-cn','CN test');await p.click('#mform button[type=submit]');await p.waitForTimeout(300);
 await p.goto(R+'usicalc/#donnees');await p.waitForTimeout(400);console.log('Données :',(await p.textContent('#st-info')).replace(/\s+/g,' '));
 const st=await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('usicalc.v1'));return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.length]))});console.log('stockage après modification :',JSON.stringify(st));
 const ex=await p.$eval('#exp-ta',t=>{const o=JSON.parse(t.value);return['plans','fluide','essais'].map(k=>k+':'+o[k].length).join(' ')});console.log('sauvegarde :',ex);
 await p.goto(R+'essais/#reglages');await p.waitForTimeout(600);console.log('reprise des essais UsiCalc :',((await p.textContent('#imp-u').catch(()=>''))||'').replace(/\s+/g,' ').slice(0,90));
 await p.setViewportSize({width:390,height:844});await p.goto(R+'usicalc/#calcul');await p.waitForTimeout(400);console.log('mobile débordement :',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 await p.screenshot({path:'usicalc-allege.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
