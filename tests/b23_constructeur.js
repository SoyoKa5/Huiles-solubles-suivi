// Test : données constructeur (catalogues Sandvik, Iscar, Hoffmann) dans Vie des outils et Essais outils. Données fictives.
const {chromium}=require('playwright');const R='http://127.0.0.1:8779/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:1366,height:800}});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon/.test(m.text()))errs.push(m.text())});
 await p.goto(R+'vie-outils/');await p.evaluate(()=>{localStorage.clear();
  const O=[{id:'o1',ref:'CNMG 12 04 08-PM 4425',fourn:'Sandvik',type:'Plaquette',aretes:'',nuance:''},
   {id:'o2',ref:'CNMG 120408-F3P IC8250',fourn:'Iscar',type:'Plaquette',aretes:''},
   {id:'o3',ref:'Plaquette tournage A',code:'250158 HB7020-2',fourn:'Hoffmann',type:'Plaquette',aretes:''},
   {id:'o4',ref:'DCMT 11T304',fourn:'Fournisseur 1',type:'Plaquette',aretes:3,nuance:'Saisie main'},
   {id:'o5',ref:'FORET 8',fourn:'Fournisseur 2',type:'Foret',aretes:''},
   {id:'o6',ref:'VBMT 160404-ZZ',fourn:'Fournisseur 3',type:'Plaquette',aretes:''},
   {id:'o7',ref:'DNMG 110404-FW5 WKP01G',fourn:'Walter',type:'Plaquette',aretes:''},
   {id:'o8',ref:'DD170-12-03.000A1-WJ30EY',fourn:'Walter',type:'Foret',aretes:''}];
  localStorage.setItem('vieoutils.v1',JSON.stringify({seq:0,outils:O,machines:[{id:'m1',nom:'Tour A',positions:[]}],typos:[],regleurs:['R'],events:[],trace:[],reg:{}}))});
 await p.reload();await p.waitForTimeout(2500);
 const V=await p.evaluate(()=>JSON.parse(localStorage.getItem('vieoutils.v1')));
 V.outils.forEach(o=>console.log(o.id,'|',o.ref,'| arêtes',o.aretes,'| nuance',o.nuance||'','| ISO',o.iso||'','| complété',(o.cstr||[]).join(',')));
 console.log('journal :',(V.trace.slice(-1)[0]||{}).quoi);
 await p.goto(R+'vie-outils/#ref');await p.waitForTimeout(400);await p.selectOption('#who','R');
 await p.click('#rbody [data-addo]');await p.waitForSelector('#m-ref');await p.fill('#m-ref','TNMG 16 04 08-PM 4415');await p.waitForTimeout(500);
 console.log('fiche Vie :',(await p.textContent('#sheet .cstr')||'').replace(/\s+/g,' ').slice(0,400));
 console.log('champs auto :',JSON.stringify(await p.evaluate(()=>['aretes','nuance','iso'].map(k=>document.getElementById('m-'+k).value))));
 await p.screenshot({path:'cstr-vie.png'});await p.keyboard.press('Escape');
 await p.goto(R+'essais/#essais');await p.waitForTimeout(600);
 await p.click('#v-essais button:has-text("+ Essai")');await p.waitForSelector('#m-pick-t');await p.waitForTimeout(800);
 await p.fill('#m-pf-t','cnmg120408 pm 4425');await p.waitForTimeout(300);
 console.log('groupes :',await p.$$eval('#m-pick-t optgroup',a=>a.map(g=>g.label+' ('+g.children.length+')').join(' | ')));
 const v=await p.$$eval('#m-pick-t option',a=>a.filter(o=>o.value.startsWith('cstr:')).map(o=>o.value+' = '+o.textContent));console.log('options :',v.slice(0,2).join(' || '));
 await p.selectOption('#m-pick-t',v[0].split(' = ')[0]);await p.waitForTimeout(400);
 console.log('remplissage :',JSON.stringify(await p.evaluate(()=>['tRef','tFourn','tPrix','tAretes'].map(k=>document.getElementById('m-'+k).value))));
 console.log('note :',(await p.textContent('#sheet .pk-nt')).slice(0,200));
 console.log('fiche Essais :',((await p.$$eval('#sheet .cstr',a=>a.map(x=>x.textContent)))[0]||'').replace(/\s+/g,' ').slice(0,500));
 await p.fill('#m-pf-a','dd170 12 03.000');await p.waitForTimeout(300);console.log('forets Walter :',await p.$$eval('#m-pick-a option',a=>a.filter(o=>o.value.startsWith('cstr:')).slice(0,2).map(o=>o.textContent).join(' || ')));
 await p.fill('#m-aRef','WNMG 080408 HB7020-2');await p.waitForTimeout(600);
 console.log('saisie main actuelle :',JSON.stringify(await p.evaluate(()=>['aAretes'].map(k=>document.getElementById('m-'+k).value))),'·',((await p.$$eval('#sheet .cstr',a=>a.map(x=>x.textContent)))[0]||'').replace(/\s+/g,' ').slice(0,300));
 await p.screenshot({path:'cstr-essais.png',fullPage:false});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);await p.screenshot({path:'cstr-essais-mobile.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
