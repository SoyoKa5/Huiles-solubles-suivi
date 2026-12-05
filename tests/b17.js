// Test : remettre « Toutes » dans les filtres de l'onglet Analyse (Suivi huiles solubles).
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await (await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));const U='http://127.0.0.1:8773/Huiles-solubles-suivi/';
 await p.goto(U);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('suivisoluble.v1',JSON.stringify({machines:[{id:'m1',nom:'Machine 1'},{id:'m2',nom:'Machine 2'}],produits:[{id:'p1',nom:'Produit 1'}],rel:{}}))});
 await p.goto(U+'#analyse');await p.reload();await p.waitForTimeout(600);
 const st=async()=>JSON.stringify(await p.evaluate(()=>['#f-m','#f-p','#f-mat'].map(s=>document.querySelector(s).value)));
 await p.selectOption('#f-m','m2');await p.waitForTimeout(150);console.log('machine 2 :',await st());
 await p.selectOption('#f-m','');await p.waitForTimeout(150);console.log('Toutes :',await st());
 await p.selectOption('#f-mat',{index:1});await p.waitForTimeout(150);await p.selectOption('#f-mat','');await p.waitForTimeout(150);console.log('matière puis Toutes :',await st());
 await p.selectOption('#f-m','m1');await p.waitForTimeout(150);await p.reload();await p.waitForTimeout(600);console.log('après rechargement (Machine 1 gardée) :',await st());
 await p.selectOption('#f-m','');await p.waitForTimeout(150);await p.reload();await p.waitForTimeout(600);console.log('après rechargement (Toutes gardée) :',await st());
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
