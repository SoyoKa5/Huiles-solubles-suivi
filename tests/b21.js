// Test : liste déroulante des plaquettes dans une référence d'essai (données fictives).
const {chromium}=require('playwright');const U='http://127.0.0.1:8777/Huiles-solubles-suivi/essais/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];const p=await (await br.newContext({viewport:{width:1366,height:768}})).newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 const seed=async cat=>{await p.goto(U);await p.evaluate(c=>{localStorage.clear();localStorage.setItem('essaisoutils.v1',JSON.stringify({reg:{},cat:c,essais:[{id:'e1',num:'E2026-001',type:'Plaquette',statut:'Préparation',machine:'Tour A',refs:[{id:'r1',role:'Actuelle',ref:'REF-03',fourn:'Fournisseur 1',prix:9.03,aretes:4}],res:[],actions:[]}]}))},cat);await p.goto(U+'#essais');await p.reload();await p.waitForTimeout(600)};
 const cat=[];for(let i=1;i<=18;i++)cat.push({id:'c'+i,ref:'REF-'+String(i).padStart(2,'0'),fourn:'Fournisseur '+(i%3+1),desig:'Plaquette CNMG',nuance:'P'+(10+i),type:'Plaquette',aretes:4,prix:8+i*0.01,code:'A0000'+i,...(i===5?{vie:142,nVie:3}:{})});
 cat.push({id:'f1',ref:'FOR-6',fourn:'Fournisseur 4',desig:'Foret 6',type:'Foret',aretes:1,prix:32.5},{id:'f2',ref:'REF-SANS-PRIX',fourn:'Fournisseur 5',desig:'Plaquette DNMG',type:'Plaquette',aretes:4});
 await seed(cat);await p.click('[data-open="e1"]').catch(()=>{});await p.waitForTimeout(200);await p.click('[data-addref="e1"]');await p.waitForTimeout(200);
 console.log('groupes :',await p.$$eval('#m-pick optgroup',a=>a.map(g=>g.label+' ('+g.children.length+')').join(' | ')),'· 1re option :',await p.$eval('#m-pick option',o=>o.textContent));
 await p.fill('#m-pf','fournisseur 2 p15');await p.waitForTimeout(100);console.log('filtre « fournisseur 2 p15 » :',await p.$$eval('#m-pick option',a=>a.map(o=>o.textContent).join(' | ')));
 await p.fill('#m-pf','');await p.selectOption('#m-pick','c5');await p.waitForTimeout(100);const vals=async()=>JSON.stringify(await p.evaluate(()=>['ref','fourn','desig','prix','aretes','vie'].map(k=>document.getElementById('m-'+k).value)));
 console.log('choix REF-05 :',await vals());console.log('note :',await p.textContent('#sheet .pk-nt'));
 await p.selectOption('#m-pick','f2');await p.waitForTimeout(100);console.log('puis REF-SANS-PRIX :',await vals());await p.screenshot({path:'pick.png'});
 await p.selectOption('#m-role','Testée');await p.click('#mform button[type=submit]');await p.waitForTimeout(200);
 console.log('enregistré :',await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('essaisoutils.v1')).essais[0].refs.map(r=>[r.role,r.ref,r.fourn,r.prix,r.aretes]))));
 await p.click('[data-refed="e1:r1"]');await p.waitForTimeout(200);console.log('modification REF-03, présélection :',await p.$eval('#m-pick',s=>s.options[s.selectedIndex].textContent).catch(()=>'?'));await p.keyboard.press('Escape');
 const p2=await (await br.newContext({viewport:{width:1366,height:768}})).newPage();p2.on('pageerror',e=>errs.push('vide '+e.message));await p2.goto(U);await p2.evaluate(()=>localStorage.setItem('essaisoutils.v1',JSON.stringify({reg:{},cat:[],essais:[{id:'e1',num:'E2026-001',type:'Plaquette',statut:'Préparation',refs:[],res:[],actions:[]}]})));await p2.reload();await p2.goto(U+'#essais');await p2.waitForTimeout(600);
 await p2.click('[data-open="e1"]').catch(()=>{});await p2.waitForTimeout(200);await p2.click('[data-addref="e1"]');await p2.waitForTimeout(200);console.log('liste vide :',(await p2.textContent('#sheet .pickbox')).trim());
 await p2.click('[data-gocat]');await p2.waitForTimeout(200);console.log('→ fenêtre :',await p2.textContent('#sheet h2'));
 // Nouvel essai : deux listes (actuelle, testée)
 await p.goto(U+'#essais');await p.waitForTimeout(300);await p.click('#v-essais button:has-text("+ Essai")').catch(async()=>{await p.click('text=+ Essai')});await p.waitForTimeout(300);
 console.log('nouvel essai, listes :',await p.$$eval('#sheet select[id^="m-pick"]',a=>a.map(s=>s.id+' ('+(s.options.length-1)+')').join(' | ')));
 await p.selectOption('#m-pick-a','c3');await p.selectOption('#m-pick-t','c5');await p.waitForTimeout(100);
 console.log('remplissage :',JSON.stringify(await p.evaluate(()=>['aRef','aFourn','aPrix','aAretes','aVie','tRef','tFourn','tPrix','tAretes'].map(k=>document.getElementById('m-'+k).value))));
 await p.selectOption('#m-type','Foret');await p.waitForTimeout(100);console.log('type Foret, 1er groupe :',await p.$eval('#m-pick-t optgroup',g=>g.label+' ('+g.children.length+')'),'· choix gardé :',await p.$eval('#m-pick-t',s=>s.value));
 await p.selectOption('#m-type','Plaquette');await p.screenshot({path:'pick-essai.png'});await p.click('#mform button[type=submit]');await p.waitForTimeout(300);
 console.log('essai créé :',await p.evaluate(()=>{const E=JSON.parse(localStorage.getItem('essaisoutils.v1')).essais;return JSON.stringify(E[E.length-1].refs.map(r=>[r.role,r.ref,r.fourn,r.desig,r.prix,r.aretes,r.vie]))}));
 // Restauration depuis un onglet pendant qu'un autre onglet d'une autre appli est ouvert
 const c3=await br.newContext({viewport:{width:1366,height:768}});const V='http://127.0.0.1:8777/Huiles-solubles-suivi/vie-outils/';const ta=await c3.newPage();ta.on('pageerror',e=>errs.push('onglet A '+e.message));
 await ta.goto(V);await ta.evaluate(()=>{localStorage.setItem('vieoutils.v1',JSON.stringify({seq:0,outils:[{id:'o1',ref:'ANCIEN',fourn:'F',aretes:4,prix:5}],machines:[{id:'m1',nom:'Machine ancienne',positions:[]}],typos:[],regleurs:[],events:[],trace:[],reg:{}}))});await ta.reload();await ta.waitForTimeout(600);
 const fs=require('fs');fs.writeFileSync('/tmp/sauv-test.json',JSON.stringify({app:'Atelier',version:1,date:new Date().toISOString(),appareil:'Test',donnees:{'vieoutils.v1':{seq:0,outils:[{id:'o9',ref:'RESTAURE',fourn:'F',aretes:4,prix:6}],machines:[{id:'m9',nom:'Machine restaurée',positions:[]}],typos:[],regleurs:[],events:[],trace:[],reg:{}},'essaisoutils.v1':{reg:{},cat:[],essais:[]}}}));
 const tb=await c3.newPage();tb.on('pageerror',e=>errs.push('onglet B '+e.message));await tb.goto(U);await tb.waitForTimeout(600);await tb.click('#at-btn');await tb.setInputFiles('#at-rf','/tmp/sauv-test.json');await tb.waitForTimeout(300);await tb.click('#at-go');await tb.waitForTimeout(1800);
 await ta.bringToFront();await ta.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await ta.waitForTimeout(1500);
 console.log('après restauration, Vie (onglet A) :',await ta.evaluate(()=>JSON.parse(localStorage.getItem('vieoutils.v1')).machines.map(m=>m.nom).join(', ')),'· affiché :',await ta.textContent('#mchips').catch(()=>'?'));
 const m=await (await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();m.on('pageerror',e=>errs.push('mobile '+e.message));
 await m.goto(U);await m.evaluate(c=>{localStorage.setItem('essaisoutils.v1',JSON.stringify({reg:{},cat:c,essais:[{id:'e1',num:'E2026-001',type:'Plaquette',statut:'Préparation',refs:[],res:[],actions:[]}]}))},cat);await m.goto(U+'#essais');await m.reload();await m.waitForTimeout(600);
 await m.click('[data-open="e1"]').catch(()=>{});await m.waitForTimeout(200);await m.click('[data-addref="e1"]');await m.waitForTimeout(200);console.log('mobile débordement :',await m.evaluate(()=>[...document.querySelectorAll('#sheet *')].some(e=>e.getBoundingClientRect().right>innerWidth+1)));await m.screenshot({path:'pick-m.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
