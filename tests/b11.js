// Test de la version installable d'UsiCalc (sous-dossier usicalc/) à côté de l'appli des huiles.
const {chromium}=require('playwright');
const B='http://127.0.0.1:8767/Huiles-solubles-suivi/';
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const errs=[],reqs=new Set();
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 ctx.on('request',r=>{const u=new URL(r.url());reqs.add(u.origin+(u.origin.includes('127.0.0.1')?'':' ('+r.resourceType()+')'))});
 const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_TUNNEL|ERR_PROXY|net::|favicon|404/.test(m.text()))errs.push('console: '+m.text())});
 // 1) L'appli des huiles d'abord (son service worker s'installe)
 await p.goto(B);await p.waitForTimeout(1500);await p.reload();await p.waitForTimeout(800);
 console.log('huiles :',await p.title(),'/ SW actif :',await p.evaluate(()=>!!navigator.serviceWorker.controller));
 // 2) UsiCalc : la page doit bien être UsiCalc, avec son propre service worker
 await p.goto(B+'usicalc/');await p.waitForTimeout(1500);
 console.log('usicalc :',await p.title(),'/ onglets :',await p.$$eval('nav.tabs a',a=>a.map(x=>x.textContent.trim()).join(' | ')));
 await p.reload();await p.waitForTimeout(800);
 console.log('SW UsiCalc :',await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?r.scope:'aucun'}));
 console.log('manifeste :',await p.evaluate(async()=>{const j=await (await fetch('manifest.webmanifest')).json();return j.name+' / '+j.start_url+' / '+j.icons.length+' icônes'}));
 // 3) Saisie : un essai, puis rechargement
 await p.goto(B+'usicalc/#essais');await p.waitForTimeout(500);
 await p.tap('[data-add="essais"]');await p.waitForTimeout(200);
 await p.fill('#m-refA','REF-A');await p.fill('#m-prixA','10');await p.fill('#m-aretesA','2');await p.fill('#m-vieA','50');await p.fill('#m-refT','REF-T');await p.fill('#m-prixT','11');await p.fill('#m-aretesT','2');
 await p.tap('#mform button[type=submit]');await p.waitForTimeout(300);
 await p.reload();await p.waitForTimeout(800);
 console.log('après rechargement :',await p.textContent('#elist .item b'));
 console.log('stockage :',await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('usicalc')).join(', ')));
 // 4) Hors connexion : UsiCalc et les huiles restent chacun eux-mêmes
 await ctx.setOffline(true);
 await p.goto(B+'usicalc/#calcul');await p.waitForTimeout(600);
 console.log('hors connexion usicalc :',await p.title(),'/ résultat :',await p.textContent('#cres .big'));
 await p.goto(B);await p.waitForTimeout(600);
 console.log('hors connexion huiles :',await p.title());
 await ctx.setOffline(false);
 // 5) Données : texte de confidentialité et sauvegarde en fichier
 await p.goto(B+'usicalc/#donnees');await p.waitForTimeout(500);
 console.log('texte Données :',await p.textContent('#st-info'));
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),p.tap('#exp-dl')]);
 console.log('sauvegarde :',dl?dl.suggestedFilename():'aucune');
 if(dl){const fs=require('fs');const f=await dl.path();const j=JSON.parse(fs.readFileSync(f,'utf8'));console.log('contenu :',j.app,'/ essais :',j.essais.length)}
 console.log('après sauvegarde :',await p.textContent('#st-info'));
 await p.screenshot({path:'pwa-usicalc-donnees.png'});
 // 6) Serveurs contactés
 console.log('serveurs contactés :',[...reqs].join(' ; '));
 console.log('erreurs :',errs.length?errs:'aucune');
 await br.close();
})();
