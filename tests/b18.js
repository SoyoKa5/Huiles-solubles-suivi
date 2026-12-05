// Test du module commun (données fictives) : listes partagées, renommage, menu, sauvegarde, Power BI, QR, clôture, lien Vie→Essais.
const {chromium}=require('playwright');const fs=require('fs');
const R='http://127.0.0.1:8774/Huiles-solubles-suivi/';const U={huiles:R,usicalc:R+'usicalc/',essais:R+'essais/',vie:R+'vie-outils/'};
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(p.url().split('/').slice(-2).join('/')+' : '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 const open=async(app,h='')=>{await p.goto(U[app]+h);await p.reload();await p.waitForTimeout(700)};
 const ls=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const dl=async(fn,out)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),fn()]);if(!d){console.log('   aucun fichier pour',out);return null}fs.copyFileSync(await d.path(),out);return d.suggestedFilename()};
 await p.goto(U.vie);await p.evaluate(()=>{localStorage.clear();const ev=(n,date,pos,o,pc,r)=>({id:'v'+n,n,date,heure:'08:00',machineId:'m1',posId:'p1',pos,outilId:o,pieces:pc,raison:r,by:'Régleur 1',at:date+'T08:00:00.000Z',source:'Saisie directe',hist:[]});
  localStorage.setItem('vieoutils.v1',JSON.stringify({seq:5,regleurs:['Régleur 1'],typos:[],trace:[],reg:{},outils:[{id:'a',ref:'REF-A',fourn:'Fournisseur 1',desig:'Plaquette CNMG',type:'Plaquette',aretes:4,prix:8.58},{id:'b',ref:'REF-B',fourn:'Fournisseur 2',desig:'Plaquette CNMG inox',type:'Plaquette',aretes:4,prix:10.4}],
   machines:[{id:'m1',nom:'Tour A',positions:[{id:'p1',pos:'T01',op:'',outilId:'a'}]},{id:'m2',nom:'Centre B',positions:[]}],
   events:[ev(1,'2026-11-03','T01','a',100,'Usure normale'),ev(2,'2026-11-10','T01','a',110,'Casse'),ev(3,'2026-11-20','T01','a',500,'Changement préventif'),ev(4,'2026-12-01','T01','b',150,'Usure normale'),ev(5,'2026-12-02','T01','a',120,'Usure normale')]}));
  localStorage.setItem('vieoutils.p.who','"Régleur 1"')});
 await open('vie');console.log('1. Vie : liste commune =',JSON.stringify((await ls('atelier.commun.v1')).machines.map(m=>m.nom)),'· outils communs',(await ls('atelier.commun.v1')).outils.length);
 await open('huiles');console.log('2. Huiles (vide au départ) : machines =',JSON.stringify((await ls('suivisoluble.v1')).machines.map(m=>m.nom)));
 await p.evaluate(()=>localStorage.setItem('usicalc.v1',JSON.stringify({machines:[{id:'u1',marque:'Marque X',modele:'TX200'}],plans:[],pieces:[],alarmes:[],journal:[{id:'j1',machine:'u1',date:'2026-11-05',type:'Curatif',duree:2,note:'Test'}],fluide:[],essais:[]})));
 await open('usicalc');await p.click('#at-btn');await p.waitForTimeout(200);console.log('3. UsiCalc, menu :',(await p.textContent('#at-sheet')).replace(/\s+/g,' ').match(/Pas encore[^.]*?(?=Ajouter)/)?.[0]);
 await p.screenshot({path:'at-menu.png'});await p.click('#at-add');await p.waitForTimeout(200);console.log('   après Ajouter :',JSON.stringify((await ls('usicalc.v1')).machines.map(m=>[m.marque,m.modele].filter(Boolean).join(' '))));
 await p.click('#at-x');
 await open('vie');await p.click('#at-btn');await p.waitForTimeout(200);await p.click('#at-sheet li:has-text("Tour A") [data-ren]');await p.fill('#at-sheet li input','Tour A1');await p.click('#at-sheet li button:has-text("Renommer partout")');await p.waitForTimeout(200);
 console.log('4. Renommage commun → Vie :',JSON.stringify((await ls('vieoutils.v1')).machines.map(m=>m.nom)),'· trace :',(await ls('vieoutils.v1')).trace.slice(-1)[0].quoi);await p.click('#at-x');
 await open('huiles');console.log('   → Huiles :',JSON.stringify((await ls('suivisoluble.v1')).machines.map(m=>m.nom)));
 await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('suivisoluble.v1'));o.machines.find(m=>m.nom==='Tour A1').nom='Tour A2';localStorage.setItem('suivisoluble.v1',JSON.stringify(o))});await open('huiles');await open('vie');console.log('5. Renommage dans Huiles → Vie :',JSON.stringify((await ls('vieoutils.v1')).machines.map(m=>m.nom)));
 await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('usicalc.v1'));o.machines=o.machines.filter(m=>m.modele!=='Centre B');localStorage.setItem('usicalc.v1',JSON.stringify(o))});await open('usicalc');await open('usicalc');await p.click('#at-btn');await p.waitForTimeout(150);
 console.log('6. Suppression dans UsiCalc : machines',JSON.stringify((await ls('usicalc.v1')).machines.map(m=>m.modele)),'· proposée à nouveau ?',/Pas encore/.test(await p.textContent('#at-sheet')),'· liste commune',JSON.stringify((await ls('atelier.commun.v1')).machines.map(m=>m.nom)));await p.click('#at-x');
 // Outils : Essais ajoute REF-C et corrige le prix de REF-A
 await p.evaluate(()=>localStorage.setItem('essaisoutils.v1',JSON.stringify({reg:{},cat:[{id:'c1',ref:'REF-C',fourn:'Fournisseur 3',desig:'Foret 6',type:'Foret',aretes:1,prix:32.5},{id:'c2',ref:'REF-A',fourn:'Fournisseur 1',desig:'Plaquette CNMG',type:'Plaquette',aretes:4,prix:9.99}],
  essais:[{id:'e1',num:'E2026-001',type:'Plaquette',statut:'En cours',machine:'Tour A2',debut:'2026-11-01',refs:[{id:'r1',role:'Actuelle',ref:'REF-A',fourn:'Fournisseur 1',prix:8.58,aretes:4},{id:'r2',role:'Testée',ref:'REF-B',fourn:'Fournisseur 2',prix:10.4,aretes:4}],res:[],actions:[]}]})));
 await open('essais');const cat=(await ls('essaisoutils.v1')).cat;console.log('7. Essais : plaquettes',cat.map(c=>c.ref+' '+c.prix+(c.vie?' vie '+c.vie+' ('+c.nVie+')':'')).join(' | '));
 await open('vie');const vo=(await ls('vieoutils.v1'));console.log('   Vie : outils',vo.outils.map(o=>o.ref+' '+o.prix).join(' | '),'· traces',vo.trace.slice(-2).map(t=>t.quoi).join(' / '));
 // QR : ouverture directe
 await p.goto(U.huiles+'#machine=Tour%20A2');await p.reload();await p.waitForTimeout(800);console.log('8. QR Huiles :',p.url().split('#')[1],'· machine du relevé =',await p.textContent('#rmach .chip.on').catch(()=>'?'));
 await p.goto(U.vie+'#machine=Centre%20B');await p.reload();await p.waitForTimeout(800);console.log('   QR Vie :',p.url().split('#')[1],'· machine =',await p.textContent('#mchips .chip.on').catch(()=>'?'));
 await p.goto(U.huiles);await p.reload();await p.waitForTimeout(600);await p.click('#at-btn');await p.waitForTimeout(150);console.log('   étiquettes :',await dl(()=>p.click('#at-qr'),'etiq.pdf'));await p.click('#at-x');
 // Sauvegarde, Power BI
 await p.click('#at-btn');await p.waitForTimeout(150);await p.fill('#at-nom','PC atelier');await p.click('#at-nom-ok');console.log('9. Sauvegarde :',await dl(()=>p.click('#at-sv'),'sauv.json'),'· Power BI :',await dl(()=>p.click('#at-pbi'),'pbi.xlsx'));
 const sv=JSON.parse(fs.readFileSync('sauv.json'));console.log('   clés sauvegardées :',Object.keys(sv.donnees).join(', '));await p.click('#at-x');
 // Lien Vie → Essais
 await open('essais','#essais');await p.click('[data-open="e1"]').catch(()=>{});await p.waitForTimeout(200);await p.click('[data-vie="e1"]');await p.waitForTimeout(200);
 console.log('10. Vie → Essais :',(await p.$$eval('#sheet tbody tr',a=>a.map(r=>r.innerText.replace(/\s+/g,' ').trim()))).join(' || '));await p.screenshot({path:'vie-essai.png'});
 await p.click('#v-go');await p.waitForTimeout(200);console.log('    résultats :',JSON.stringify((await ls('essaisoutils.v1')).essais[0].res.map(r=>[r.date,r.pieces,r.fin])));
 await p.click('[data-vie="e1"]');await p.waitForTimeout(150);console.log('    2e ouverture, bouton :',await p.textContent('#v-go'),await p.$eval('#v-go',b=>b.disabled));await p.click('#sheet [data-x]');
 // Clôture
 await open('vie','#donnees');console.log('11. Mois proposés :',await p.$$eval('#cl-mois option',a=>a.map(o=>o.textContent).join(' | ')));await p.selectOption('#cl-mois','2026-11');await p.click('#cl-go');
 console.log('    PDF :',await dl(()=>p.click('#cl-go'),'cloture.pdf'));await p.waitForTimeout(400);console.log('    liste :',(await p.textContent('#cl-list')).replace(/\s+/g,' ').trim().slice(0,240));
 await p.goto(U.vie+'#journal');await p.waitForTimeout(300);await p.click('[data-ev="v2"]');await p.waitForTimeout(200);console.log('    saisie de novembre :',(await p.textContent('#sheet')).includes('Mois clôturé')?'verrouillée':'NON verrouillée','· bouton Modifier :',!!(await p.$('#sheet [data-evmod]')));await p.click('#sheet [data-x]');
 await p.goto(U.vie+'#donnees');await p.waitForTimeout(300);await p.click('[data-clrouv]');await p.fill('#m-motif','Correction d’une saisie');await p.click('#mform button[type=submit]');await p.waitForTimeout(200);console.log('    après réouverture :',(await p.textContent('#cl-list')).replace(/\s+/g,' ').trim().slice(0,200));
 await p.screenshot({path:'cloture.png',fullPage:true});
 // Rappel de sauvegarde
 await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('atelier.commun.v1'));delete c.sauv;c.premier=new Date(Date.now()-10*864e5).toISOString();localStorage.setItem('atelier.commun.v1',JSON.stringify(c))});
 await open('essais');console.log('12. Rappel :',await p.textContent('#at-rappel').catch(()=>'absent'));await p.click('#at-rappel button:has-text("Plus tard")');await open('essais');console.log('    après Plus tard :',await p.$('#at-rappel')?'visible':'masqué');
 // Restauration sur un autre appareil
 const c2=await br.newContext({viewport:{width:1366,height:768}});const q=await c2.newPage();q.on('pageerror',e=>errs.push('c2 '+e.message));await q.goto(U.essais);await q.waitForTimeout(500);await q.click('#at-btn');await q.setInputFiles('#at-rf','sauv.json');await q.waitForTimeout(300);
 console.log('13. Restauration :',(await q.textContent('#at-rp')).replace(/\s+/g,' ').slice(0,260));await q.click('#at-go');await q.waitForTimeout(1500);console.log('    après :',await q.evaluate(()=>Object.keys(localStorage).filter(k=>/\.v1$/.test(k)).join(', ')),'· essais',await q.evaluate(()=>JSON.parse(localStorage.getItem('essaisoutils.v1')).essais.length));
 // Téléphone : en-têtes et menu
 const m=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const st=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));await m.addInitScript(s=>{if(!localStorage.length)Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v))},st);
 const t=await m.newPage();t.on('pageerror',e=>errs.push('mobile '+e.message));for(const a of Object.keys(U)){await t.goto(U[a]);await t.waitForTimeout(500);const o=await t.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('header.top *')].some(e=>e.getBoundingClientRect().right>innerWidth+1));await t.screenshot({path:'m-'+a+'.png'});console.log('14. mobile',a,'débordement :',o)}
 await t.click('#at-btn');await t.waitForTimeout(200);console.log('    menu mobile débordement :',await t.evaluate(()=>[...document.querySelectorAll('#at-sheet *')].some(e=>e.getBoundingClientRect().right>innerWidth+1)));await t.screenshot({path:'m-menu.png',fullPage:false});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
