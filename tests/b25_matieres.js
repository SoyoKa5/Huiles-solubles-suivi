// Test : matières Iscar dans UsiCalc (recherche, choix, vitesses, anciens réglages). Données fictives.
const {chromium}=require('playwright');const R='http://127.0.0.1:8779/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 await p.goto(R+'usicalc/');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('usicalc.v1',JSON.stringify({machines:[{id:'u1',marque:'Marque X',modele:'TX200',nmaxBroche:6000,puissance:5.5}]}));
  localStorage.setItem('usicalc.p.active',JSON.stringify('u1'));localStorage.setItem('usicalc.p.cv.tournage',JSON.stringify({base:'vc',vc:'500',d:'20',f:'0,15',ap:'1',L:'30',re:'0,4',kr:'95',mat:'316l',sp:'pr',eta:'0,8'}))});
 await p.reload();await p.waitForTimeout(600);
 const txt=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
 console.log('tournage, ancien réglage 316L :',(await txt('[data-pick="mat"]')).slice(0,90));
 console.log('  alerte Vc :',(await p.$$eval('#cres .w',a=>a.map(x=>x.textContent))).find(t=>/Iscar/.test(t))||'aucune');
 console.log('  tableau :',await p.$$eval('#cres table.t tbody tr',r=>r.length+' nuances, 1re : '+r[0].textContent));
 await p.click('[data-pick="mat"]');await p.waitForSelector('#msearch');console.log('fenêtre :',await txt('#mcount'));
 for(const q of ['1.4404','XC 48','6082','1.4301','zzzz']){await p.fill('#msearch',q);await p.waitForTimeout(150);
  console.log(' recherche',q,'→',await txt('#mcount'),'|',((await p.$$eval('#mres [data-mid]',a=>a.slice(0,2).map(x=>x.textContent.replace(/\s+/g,' ').trim())))).join(' || ')||await txt('#mres'))}
 await p.fill('#msearch','42CrMo4');await p.waitForTimeout(150);await p.press('#msearch','Enter');await p.waitForTimeout(300);
 console.log('choisi :',(await txt('[data-pick="mat"]')).slice(0,100),'| modal ouvert :',await p.$eval('#modal',m=>m.classList.contains('on')));
 await p.click('[data-calc="vitesses"]');await p.waitForTimeout(300);
 console.log('vitesses, matière reprise :',(await txt('[data-pick="mat"]')).slice(0,60));
 await p.click('[data-pick="mat"]');await p.fill('#msearch','Ti6Al4V');await p.waitForTimeout(150);await p.click('#mres [data-mid]');await p.waitForTimeout(300);
 for(const op of ['t','g','p','r','f']){await p.selectOption('#cf-op',op);await p.waitForTimeout(150);
  console.log(' op',op,':',await txt('#cres .lbl'),await txt('#cres .bigrow'),'|',await p.$$eval('#cres table.t tbody tr',r=>r.length+' lignes'))}
 await p.click('#cres details summary');console.log('désignations :',(await txt('#cres dl.desig')).slice(0,140));
 await p.click('[data-pick="mat"]');await p.fill('#msearch','');await p.waitForTimeout(100);await p.click('#mres details summary');await p.click('[data-mid="g40"]');await p.waitForTimeout(200);
 await p.selectOption('#cf-op','t');await p.waitForTimeout(150);console.log('groupe 40 tournage :',(await p.$$eval('#cres .w',a=>a.map(x=>x.textContent).join(' / '))).slice(0,140));
 await p.click('[data-calc="barre"]');await p.waitForTimeout(200);console.log('barre :',(await txt('[data-pick="mat"]')).slice(0,50),'|',(await p.$$eval('#cres .w',a=>a.map(x=>x.textContent).join(' / '))).slice(0,120));
 await p.click('[data-calc="filetage"]');await p.waitForTimeout(200);console.log('filetage :',await p.$$eval('#cres table.t',t=>t.length+' tableaux'),(await p.$$eval('#cres .note',a=>a.map(x=>x.textContent).find(t=>/Filetage/.test(t))||'')).slice(0,90));
 console.log('mobile débordement :',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 await p.click('[data-calc="vitesses"]');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/usicalc-vitesses.png',fullPage:false});
 await p.click('[data-pick="mat"]');await p.fill('#msearch','316L');await p.waitForTimeout(150);await p.screenshot({path:'/tmp/usicalc-recherche.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
