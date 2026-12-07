// Test : la liste des essais reprend le référentiel importé dans Vie des outils (gros import type armoire, données fictives).
const {chromium}=require('playwright');const fs=require('fs');const R='http://127.0.0.1:8778/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];const ctx=await br.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 await p.goto(R+'vie-outils/');await p.evaluate(()=>{localStorage.clear();const F=['Fournisseur 1','Fournisseur 2','Fournisseur 3','Fournisseur 4'],O=[];
  for(let i=1;i<=3000;i++){const pl=i%5!==0;O.push({id:'o'+i,code:'A'+String(i).padStart(8,'0'),ref:i%2?'':'SRC'+i,desig:(pl?'DCMT11T3'+String(i%100).padStart(2,'0')+' NUANCE'+(i%7):'FORET '+(i%12+3)+' mm'),fourn:F[i%4],type:pl?'Plaquette':'Foret',aretes:pl?2:1,prix:(800+i)/100})}
  const ev=[];for(let n=1;n<=6;n++)ev.push({id:'v'+n,n,date:'2026-11-0'+n,machineId:'m1',posId:'p1',pos:'T01',outilId:'o1',pieces:100+n*10,raison:'Usure normale',by:'R',at:'2026-11-0'+n+'T08:00:00Z',hist:[]});
  localStorage.setItem('vieoutils.v1',JSON.stringify({seq:6,outils:O,machines:[{id:'m1',nom:'Tour A',positions:[{id:'p1',pos:'T01',outilId:'o1'}]}],typos:[],regleurs:['R'],events:ev,trace:[],reg:{}}));
  localStorage.setItem('essaisoutils.v1',JSON.stringify({reg:{},cat:[{id:'c1',ref:'DCMT11T302',fourn:'Fournisseur 9',desig:'Plaquette saisie à la main',type:'Plaquette',aretes:2,prix:9.5}],essais:[{id:'e1',num:'E2026-001',type:'Plaquette',statut:'En cours',machine:'Tour A',refs:[{id:'r1',role:'Actuelle',ref:'DCMT11T302',fourn:'Fournisseur 9',prix:9.5,aretes:2}],res:[],actions:[]}]}))});
 await p.reload();await p.waitForTimeout(800);console.log('taille liste commune :',await p.evaluate(()=>(localStorage.getItem('atelier.commun.v1')||'').length),'caractères · outils dedans :',await p.evaluate(()=>'outils' in JSON.parse(localStorage.getItem('atelier.commun.v1'))));
 await p.goto(R+'essais/#essais');await p.reload();await p.waitForTimeout(800);
 let t0=Date.now();await p.click('#v-essais button:has-text("+ Essai")');await p.waitForSelector('#m-pick-a');console.log('ouverture « + Essai » :',Date.now()-t0,'ms');
 console.log('liste actuelle :',await p.$eval('#m-pick-a option',o=>o.textContent),'·',await p.$$eval('#m-pick-a optgroup',a=>a.map(g=>g.label+' ('+g.children.length+')').join(' | ')));
 await p.fill('#m-pf-a','dcmt11t303 fournisseur 4');await p.waitForTimeout(150);const op=await p.$$eval('#m-pick-a option',a=>a.slice(1,4).map(o=>o.value+' = '+o.textContent));console.log('filtre :',op.join(' || '));
 await p.selectOption('#m-pick-a',op[0].split(' = ')[0]);await p.waitForTimeout(100);console.log('remplissage :',JSON.stringify(await p.evaluate(()=>['aRef','aFourn','aPrix','aAretes','aVie'].map(k=>document.getElementById('m-'+k).value))));
 await p.fill('#m-pf-t','a00000001');await p.waitForTimeout(150);await p.selectOption('#m-pick-t','vie:o1');await p.waitForTimeout(100);console.log('code A00000001 :',JSON.stringify(await p.evaluate(()=>['tRef','tFourn','tPrix','tAretes'].map(k=>document.getElementById('m-'+k).value))));
 await p.keyboard.press('Escape');await p.waitForTimeout(200);
 await p.click('[data-open="e1"]').catch(()=>{});await p.waitForTimeout(200);t0=Date.now();await p.click('[data-addref="e1"]');await p.waitForSelector('#m-pick');console.log('ouverture « + Référence » :',Date.now()-t0,'ms · choix :',await p.$eval('#m-pick option',o=>o.textContent));
 await p.fill('#m-pf','dcmt11t302');await p.waitForTimeout(100);console.log('DCMT11T302 :',await p.$$eval('#m-pick option',a=>a.slice(1,3).map(o=>o.textContent).join(' || ')));await p.screenshot({path:'pick-armoire.png'});await p.keyboard.press('Escape');
 await p.click('#b-cat');await p.waitForTimeout(200);console.log('fenêtre Plaquettes actuelles :',(await p.textContent('#sheet .note')).replace(/\s+/g,' ').slice(0,220));await p.click('#sheet [data-x]');
 await p.click('#at-btn');await p.waitForTimeout(200);console.log('menu :',(await p.textContent('#at-sheet')).replace(/\s+/g,' ').match(/Outils partagés.{0,200}/)[0]);
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.click('#at-pbi')]);fs.copyFileSync(await d.path(),'pbi3.xlsx');console.log('Power BI :',d.suggestedFilename());
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
