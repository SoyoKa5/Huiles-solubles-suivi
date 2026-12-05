// Test : besoins en plaquettes dans Vie des outils (données fictives).
const {chromium}=require('playwright');const fs=require('fs');const U='http://127.0.0.1:8776/Huiles-solubles-suivi/vie-outils/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];const ctx=await br.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 const td=new Date();const d=n=>new Date(td.getTime()-n*864e5).toISOString().slice(0,10);
 await p.goto(U);await p.evaluate(D=>{localStorage.clear();const ev=(n,date,m,p,pos,o,c,pc,r)=>({id:'v'+n,n,date,heure:'08:00',machineId:m,posId:p,pos,outilId:o,compteur:c,pieces:pc,raison:r,by:'Régleur 1',at:date+'T08:00:00.000Z',hist:[]});
  localStorage.setItem('vieoutils.v1',JSON.stringify({seq:6,regleurs:['Régleur 1'],typos:[],trace:[],reg:{},
   outils:[{id:'a',ref:'REF-A',fourn:'Fournisseur 1',code:'A00000001',desig:'Plaquette CNMG',type:'Plaquette',aretes:4,prix:8.58,boite:10},{id:'b',ref:'REF-B',fourn:'Fournisseur 2',desig:'Plaquette tronçonnage',type:'Plaquette',aretes:2,prix:12.1},{id:'c',ref:'FOR-6',fourn:'Fournisseur 3',desig:'Foret 6',type:'Foret',aretes:1,prix:32.5}],
   machines:[{id:'m1',nom:'Tour A',positions:[{id:'p1',pos:'T01',outilId:'a'},{id:'p2',pos:'T02',outilId:'b'}]},{id:'m2',nom:'Tour B',positions:[{id:'p3',pos:'T01',outilId:'a'},{id:'p4',pos:'T05',outilId:'c'}]}],
   events:[ev(1,D[0],'m1','p1','T01','a',1000,100,'Usure normale'),ev(2,D[1],'m1','p1','T01','a',1120,120,'Usure normale'),ev(3,D[1],'m1','p2','T02','b',1120,300,'Casse'),ev(4,D[2],'m1','p2','T02','b',1450,330,'Usure normale'),ev(5,D[2],'m2','p3','T01','a',500,90,'Changement préventif'),ev(6,D[3],'m1','p1','T01','a',1230,110,'Usure normale')]}));
  localStorage.setItem('vieoutils.p.who','"Régleur 1"')},[d(20),d(12),d(6),d(2)]);
 await p.goto(U+'#saisie');await p.reload();await p.waitForTimeout(700);console.log('carte T01 :',(await p.textContent('.pcard:has-text("T01")')).replace(/\s+/g,' ').trim());
 await p.goto(U+'#besoins');await p.waitForTimeout(300);console.log('repères :',await p.$$eval('#b-vols tbody tr',a=>a.map(r=>r.innerText.replace(/\s+/g,' ').trim()).join(' | ')));
 await p.fill('[data-vol="m1"]','2000');await p.dispatchEvent('[data-vol="m1"]','change');await p.fill('[data-vol="m2"]','1500');await p.dispatchEvent('[data-vol="m2"]','change');await p.fill('#b-per','janvier 2027');await p.press('#b-per','Tab');await p.waitForTimeout(200);console.log('focus après Tab :',await p.evaluate(()=>document.activeElement.id||document.activeElement.dataset.vol));
 await p.fill('[data-stk="a"]','12');await p.press('[data-stk="a"]','Tab');await p.waitForTimeout(200);
 console.log('à commander :\n  '+(await p.$$eval('#b-refs tbody tr',a=>a.map(r=>r.innerText.replace(/\s+/g,' ').trim()).join('\n  '))));
 console.log('par position :\n  '+(await p.$$eval('#b-pos tbody tr',a=>a.map(r=>r.innerText.replace(/\s+/g,' ').trim()).join('\n  '))));
 console.log('alerte :',await p.textContent('#b-pos .w').catch(()=>'aucune'));await p.screenshot({path:'besoins.png',fullPage:true});
 for(const [b,f] of [['#b-pdf','besoins.pdf'],['#b-xlsx','besoins.xlsx']]){const [x]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click(b)]);if(x){fs.copyFileSync(await x.path(),f);console.log(b,x.suggestedFilename())}else console.log(b,'aucun fichier')}
 await p.reload();await p.waitForTimeout(500);console.log('après rechargement, période :',await p.inputValue('#b-per'),'· Tour A :',await p.inputValue('[data-vol="m1"]'));
 const m=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const st=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));await m.addInitScript(s=>{if(!localStorage.length)Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v))},st);
 const t=await m.newPage();t.on('pageerror',e=>errs.push('mobile '+e.message));await t.goto(U+'#besoins');await t.waitForTimeout(600);console.log('mobile débordement :',await t.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('nav.tabs a')].some(e=>e.getBoundingClientRect().right>innerWidth+1)));await t.screenshot({path:'besoins-m.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
