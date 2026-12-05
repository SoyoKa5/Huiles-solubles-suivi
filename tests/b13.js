// Test complet de l'appli Essais outils (données fictives).
const {chromium}=require('playwright');const fs=require('fs');
const B='http://127.0.0.1:8769/Huiles-solubles-suivi/essais/';
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const errs=[];
 const usi={machines:[{id:'m1',marque:'Tour',modele:'B'}],plans:[],pieces:[],alarmes:[],journal:[],fluide:[],essais:[{id:'u1',type:'Foret',statut:'En cours',machine:'m1',debut:'2026-11-01',piece:'Bride',volume:5000,refA:'FORET-A',fournA:'Fourn A',prixA:30,aretesA:1,vieA:400,refT:'FORET-B',fournT:'Fourn B',prixT:36,aretesT:1,res:[{id:'x',date:'2026-11-02',ref:'Testée',pieces:600,fin:'Usure normale'}]}]};
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 await ctx.addInitScript(s=>{if(!localStorage.getItem('usicalc.v1'))localStorage.setItem('usicalc.v1',s)},JSON.stringify(usi));
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 const sub=async()=>{await p.tap('#mform button[type=submit]');await p.waitForTimeout(250)};
 await p.goto(B);await p.waitForTimeout(1200);
 console.log('onglets :',await p.$$eval('nav.tabs a',a=>a.map(x=>x.textContent.trim()).join(' | ')),'/ débordement :',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 console.log('vide :',(await p.textContent('#todo')).slice(0,80));
 // Réglages
 await p.goto(B+'#reglages');await p.waitForTimeout(300);await p.fill('#r-taux','60');await p.fill('#r-chgt','2');await p.fill('#r-qui','Méthodes');
 console.log('import UsiCalc proposé :',await p.textContent('#imp-u'));
 // Nouvel essai
 await p.goto(B+'#bord');await p.waitForTimeout(300);await p.tap('#v-bord [data-add]');await p.waitForTimeout(250);
 await p.fill('#m-machine','Tour A');await p.fill('#m-piece','Axe 12');await p.fill('#m-operation','Ébauche Ø20');await p.fill('#m-matiere','Inox 316L');await p.fill('#m-volume','20000');await p.fill('#m-critVie','20');await p.fill('#m-critCout','10');
 await p.fill('#m-aRef','REF-A');await p.fill('#m-aFourn','Fourn A');await p.fill('#m-aPrix','12');await p.fill('#m-aAretes','4');await p.fill('#m-aVie','100');
 await p.fill('#m-tRef','REF-T');await p.fill('#m-tFourn','Fourn B');await p.fill('#m-tPrix','14');await p.fill('#m-tAretes','4');await sub();await p.waitForTimeout(400);
 console.log('vue après création :',await p.evaluate(()=>location.hash),'/',await p.textContent('#edet h2'));
 // Deuxième référence testée
 await p.tap('#edet [data-addref]');await p.waitForTimeout(200);await p.fill('#m-ref','REF-T2');await p.fill('#m-fourn','Fourn C');await p.fill('#m-prix','13');await p.fill('#m-aretes','4');await sub();
 // Résultats
 const add=async(lbl,n,fin)=>{await p.tap('#edet [data-res]');await p.waitForTimeout(200);const v=await p.$$eval('#m-refId option',(o,l)=>o.find(x=>x.textContent.endsWith('· '+l.trim())).value,lbl);await p.selectOption('#m-refId',v);await p.fill('#m-pieces',String(n));if(fin)await p.selectOption('#m-fin',fin);await sub()};
 await add('REF-T ',150);await add('REF-T ',140);await add('REF-T ',160);await add('REF-T2',120);await add('REF-T2',125,'Casse');await add('REF-A',95);
 console.log('verdict :',await p.textContent('#edet .w'));
 console.log('critères :',await p.$$eval('#edet .crit span',a=>a.map(x=>x.textContent).join(' | ')));
 console.log('tableau :\n  '+await p.$$eval('#edet table.cmp tr',a=>a.map(r=>r.innerText.replace(/\t/g,' | ')).join('\n  ')));
 await p.screenshot({path:'essais-fiche.png',fullPage:true});
 const dl=async(sel,out)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.tap(sel)]);if(!d){console.log(sel,': aucun fichier');return}fs.copyFileSync(await d.path(),out);console.log(sel,':',d.suggestedFilename(),fs.statSync(out).size,'octets')};
 await dl('#edet [data-pdf]','essai.pdf');
 // Validation
 await p.tap('#edet [data-dec$=":Validé"]');await p.waitForTimeout(200);console.log('choix retenu proposé :',await p.$eval('#m-gagnant',s=>s.selectedOptions[0].textContent));await p.fill('#m-conclusion','Validée pour la série');await sub();
 console.log('actions de suivi :',await p.$$eval('#edet .acts label',a=>a.length));await p.tap('#edet .acts input');await p.waitForTimeout(200);
 // Import UsiCalc
 await p.goto(B+'#reglages');await p.waitForTimeout(300);await p.tap('#b-usi');await p.waitForTimeout(300);console.log('après import :',await p.textContent('#st-info'));
 // Tableau de bord et analyse
 await p.goto(B+'#bord');await p.waitForTimeout(300);console.log('KPI :',await p.$$eval('#bk div',a=>a.map(x=>x.innerText.replace(/\n/g,' : ')).join(' / ')));console.log('à faire :',await p.$$eval('#todo .item',a=>a.map(x=>x.innerText.replace(/\n/g,' ')).join(' || ')));
 await p.goto(B+'#analyse');await p.waitForTimeout(300);await p.selectOption('#aper','all');await p.waitForTimeout(200);
 console.log('analyse :',await p.$$eval('#ak div',a=>a.map(x=>x.innerText.replace(/\n/g,' : ')).join(' / ')));console.log('fournisseurs :',await p.$$eval('#afourn tr',a=>a.map(x=>x.innerText.replace(/\t/g,' | ')).join(' || ')));
 await dl('#x-xlsx','essais.xlsx');await p.waitForTimeout(300);await dl('#x-bilan','bilan.pdf');
 // Hors connexion
 await p.reload();await p.waitForTimeout(800);await ctx.setOffline(true);await p.goto(B+'#essais');await p.waitForTimeout(600);console.log('hors connexion :',await p.title(),'/',await p.$$eval('#elist .item',a=>a.length),'essai(s) listé(s)');await ctx.setOffline(false);
 // Mode sombre
 const c2=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});const st=await p.evaluate(()=>localStorage.getItem('essaisoutils.v1'));
 await c2.addInitScript(s=>{localStorage.setItem('essaisoutils.v1',s)},st);const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(B+'#bord');await q.waitForTimeout(700);await q.screenshot({path:'essais-bord-dark.png',fullPage:true});
 console.log('erreurs :',errs.length?errs:'aucune');
 await br.close();
})();
