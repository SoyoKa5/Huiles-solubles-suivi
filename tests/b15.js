// Test : plusieurs références d'outil sur la même position d'une machine (données fictives).
const {chromium}=require('playwright');const fs=require('fs');
const B='http://127.0.0.1:8771/Huiles-solubles-suivi/vie-outils/';
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 const sub=async()=>{await p.click('#mform button[type=submit]');await p.waitForTimeout(200)};
 const A='REF-A · Fournisseur 1 · Plaquette CNMG acier',Bb='REF-B · Fournisseur 2 · Plaquette CNMG inox',C='REF-C · Fournisseur 1 · Plaquette tronçonnage';
 // Ancien format de données : position avec un seul outil (sans liste)
 await p.goto(B);await p.evaluate(()=>localStorage.setItem('vieoutils.v1',JSON.stringify({seq:0,outils:[{id:'a',ref:'REF-A',fourn:'Fournisseur 1',desig:'Plaquette CNMG acier',type:'Plaquette',aretes:4,prix:8.58},{id:'b',ref:'REF-B',fourn:'Fournisseur 2',desig:'Plaquette CNMG inox',type:'Plaquette',aretes:4,prix:10.4},{id:'c',ref:'REF-C',fourn:'Fournisseur 1',desig:'Plaquette tronçonnage',type:'Plaquette',aretes:2,prix:12.1}],machines:[{id:'m1',nom:'Tour A',positions:[{id:'p1',pos:'T01',op:'Ébauche',outilId:'a'},{id:'p2',pos:'T02',op:'',outilId:''}]}],typos:['Axes acier','Axes inox'],regleurs:['Régleur 1'],events:[],trace:[],reg:{}})));
 await p.reload();await p.waitForTimeout(600);await p.selectOption('#who','Régleur 1');
 console.log('carte T01 (ancien format) :',(await p.textContent('.pcard:has-text("T01")')).replace(/\s+/g,' ').trim());
 // Position : ajouter REF-B et REF-C, puis retirer REF-C
 await p.click('.pcard:has-text("T01") [data-editp]');await p.waitForTimeout(150);
 await p.fill('#m-addref',Bb);await p.press('#m-addref','Enter');await p.fill('#m-addref',C);await p.click('[data-addref]');
 console.log('puces :',await p.$$eval('.rchip',a=>a.map(x=>x.innerText.replace(/\s+/g,' ')).join(' | ')));
 await p.click('.rchip:has-text("REF-C") button');console.log('après retrait :',await p.$$eval('.rchip',a=>a.map(x=>x.innerText.replace(/\s+/g,' ')).join(' | ')));
 await p.screenshot({path:'multi-pos.png'});await sub();
 console.log('carte T01 :',(await p.textContent('.pcard:has-text("T01")')).replace(/\s+/g,' ').trim());
 // Changements avec le choix rapide
 const chg=async(o)=>{await p.click('.pcard:has-text("T01") [data-chg]');await p.waitForTimeout(150);
   if(o.q)await p.click(`[data-q="outil"]:has-text("${o.q}")`);if(o.qm)await p.click(`[data-q="monte"]:has-text("${o.qm}")`);
   await p.fill('#m-compteur',String(o.compteur));await p.dispatchEvent('#m-compteur','input');if(o.pieces)await p.fill('#m-pieces',String(o.pieces));
   await p.selectOption('#m-typo',o.typo);const v=await p.inputValue('#m-outil'),pc=await p.inputValue('#m-pieces');if(o.shot)await p.screenshot({path:o.shot});await sub();return v+' / '+pc+' pièces'};
 console.log('1 :',await chg({compteur:1000,pieces:100,typo:'Axes acier'}));
 console.log('2 :',await chg({q:'REF-B',compteur:1120,typo:'Axes inox',shot:'multi-chg.png'}));
 console.log('3 :',await chg({compteur:1250,qm:'REF-A',typo:'Axes inox'}));
 console.log('4 :',await chg({compteur:1340,typo:'Axes acier'}));
 console.log('carte T01 :',(await p.textContent('.pcard:has-text("T01")')).replace(/\s+/g,' ').trim());
 // T02 sans liste : un changement avec une référence nouvelle l'ajoute à la position
 await p.click('.pcard:has-text("T02") [data-chg]');await p.waitForTimeout(150);await p.fill('#m-outil',C);await p.fill('#m-pieces','300');await sub();
 console.log('carte T02 :',(await p.textContent('.pcard:has-text("T02")')).replace(/\s+/g,' ').trim());
 await p.goto(B+'#ref');await p.click('[data-r="machines"]');await p.waitForTimeout(150);console.log('référentiel machines :',(await p.textContent('#rbody .item')).replace(/\s+/g,' ').trim());
 await p.goto(B+'#analyse');await p.selectOption('#ap','all');await p.waitForTimeout(200);console.log('comparaison :',(await p.textContent('#acmp')).replace(/\s+/g,' ').slice(0,260));
 await p.goto(B+'#donnees');await p.waitForTimeout(200);console.log('traçabilité :\n  '+(await p.$$eval('#trace .item',a=>a.map(x=>x.innerText.replace(/\s+/g,' ')).join('\n  '))));
 await p.goto(B+'#saisie');await p.waitForTimeout(200);await p.screenshot({path:'multi-saisie.png'});
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('#b-fiche')]);if(d){fs.copyFileSync(await d.path(),'fiche2.pdf');console.log('fiche :',fs.statSync('fiche2.pdf').size,'octets')}
 // Téléphone : fenêtre de changement avec les puces
 const c2=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const st=await p.evaluate(()=>localStorage.getItem('vieoutils.v1'));await c2.addInitScript(s=>{localStorage.setItem('vieoutils.v1',s);localStorage.setItem('vieoutils.p.who','"Régleur 1"')},st);
 const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(B+'#saisie');await q.waitForTimeout(600);await q.selectOption('#who','Régleur 1');
 await q.click('.pcard:has-text("T01") [data-chg]');await q.waitForTimeout(200);console.log('mobile débordement :',await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('#sheet *')].some(e=>e.getBoundingClientRect().right>innerWidth+1)));await q.screenshot({path:'multi-mobile.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close();
})();
