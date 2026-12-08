// Test : vitesses de coupe Iscar, Seco et Hoffmann dans UsiCalc. Données fictives.
const {chromium}=require('playwright');const R='http://127.0.0.1:8779/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 await p.goto(R+'usicalc/');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('usicalc.v1',JSON.stringify({machines:[{id:'u1',marque:'Marque X',modele:'TX200',nmaxBroche:8000}]}));
  localStorage.setItem('usicalc.p.active',JSON.stringify('u1'));localStorage.setItem('usicalc.p.calc',JSON.stringify('vitesses'));localStorage.setItem('usicalc.p.cv.vitesses',JSON.stringify({mat:'316l',op:'t',fo:'tous',d:'16',sp:'pr',q:''}))});
 await p.reload();await p.waitForTimeout(700);
 const txt=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
 const sup=async()=>p.$$eval('#cres table.vct tr.sup b',a=>a.map(x=>x.textContent).join('+'));
 for(const op of ['t','g','p','r','f','d','x','m']){await p.selectOption('#cf-op',op);await p.waitForTimeout(150);
  console.log('316L',op,':',await txt('#cres .bigrow'),'|',await sup(),'|',await p.$$eval('#cres table.vct tbody tr:not(.sup)',r=>r.length+' lignes'))}
 for(const fo of ['I','S','H','W','V']){await p.selectOption('#cf-op','t');await p.selectOption('#cf-fo',fo);await p.waitForTimeout(150);console.log('tournage',fo,':',await txt('#cres .bigrow'),'|',await sup())}
 await p.selectOption('#cf-fo','tous');await p.selectOption('#cf-op','d');await p.fill('#cf-q','HPC');await p.waitForTimeout(200);
 console.log('perçage filtre HPC :',await p.$$eval('#cres table.vct tbody tr:not(.sup)',r=>r.length+' lignes, 1re : '+r[0].textContent.replace(/\s+/g,' ').slice(0,90)));
 await p.fill('#cf-q','zzz');await p.waitForTimeout(200);console.log('filtre sans résultat :',(await p.$$eval('#cres .w',a=>a.map(x=>x.textContent).join(' / '))).slice(0,140));
 await p.fill('#cf-q','');await p.selectOption('#cf-op','t');await p.waitForTimeout(200);
 console.log('lignes du résultat :',(await p.$$eval('#cres table.kv tr',r=>r.map(x=>x.textContent.replace(/\s+/g,' ').trim()).filter(t=>/Seco|Lignes/.test(t)).join(' | '))));
 await p.click('[data-calc="percage"]');await p.waitForTimeout(250);console.log('perçage :',await p.$eval('#cres details summary',s=>s.textContent).catch(()=>'pas de tableau'));
 await p.click('[data-calc="taraudage"]');await p.waitForTimeout(250);console.log('taraudage :',await p.$eval('#cres details summary',s=>s.textContent).catch(()=>'pas de tableau'),'| matière :',(await txt('[data-pick="mat"]')).slice(0,30));
 await p.click('[data-calc="tournage"]');await p.waitForTimeout(250);console.log('tournage :',await p.$eval('#cres details summary',s=>s.textContent).catch(()=>'pas de tableau'));
 console.log('mobile débordement :',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 await p.click('[data-calc="vitesses"]');await p.waitForTimeout(250);await p.evaluate(()=>document.querySelector('#cres table.vct').scrollIntoView());await p.screenshot({path:'/tmp/usicalc-fourn.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
