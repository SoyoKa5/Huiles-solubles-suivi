// Test Essais outils : synthèse PDF et Excel (deux boutons) + import des plaquettes actuelles (données fictives).
const {chromium}=require('playwright');const fs=require('fs');
const B='http://127.0.0.1:8772/Huiles-solubles-suivi/essais/';
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const ctx=await br.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 await p.goto(B);await p.evaluate(()=>{
  const r=(id,refId,d,pc,fin)=>({id,refId,date:d,pieces:pc,fin:fin||'Usure normale',copeau:'Non noté'});
  localStorage.setItem('essaisoutils.v1',JSON.stringify({reg:{taux:60,chgt:2,min:3},essais:[
   {id:'e1',num:'E2026-001',type:'Plaquette',statut:'Validé',machine:'Tour A',piece:'Axe 12',operation:'Ébauche',matiere:'Inox 316L',objectif:'Augmenter la durée de vie',volume:20000,debut:'2026-10-01',finDate:'2026-11-15',conclusion:'Référence testée retenue.',
    refs:[{id:'a1',role:'Actuelle',ref:'REF-A',fourn:'Fournisseur 1',prix:8.58,aretes:4,cycle:95},{id:'t1',role:'Testée',ref:'REF-T',fourn:'Fournisseur 2',prix:11.2,aretes:4,cycle:92}],
    res:[r('x1','a1','2026-10-02',90),r('x2','a1','2026-10-03',100),r('x3','a1','2026-10-04',95),r('x4','t1','2026-10-10',150),r('x5','t1','2026-10-12',160),r('x6','t1','2026-10-14',140)],actions:[]},
   {id:'e2',num:'E2026-002',type:'Foret',statut:'En cours',machine:'Centre B',piece:'Bride',operation:'Perçage Ø6',matiere:'Acier',debut:'2026-11-20',refs:[{id:'a2',role:'Testée',ref:'FOR-6X',fourn:'Fournisseur 3',prix:32.5,aretes:1}],res:[r('y1','a2','2026-11-22',400)],actions:[]}]}));
  localStorage.setItem('vieoutils.v1',JSON.stringify({seq:3,outils:[{id:'o1',ref:'REF-A',fourn:'Fournisseur 1',desig:'Plaquette CNMG acier',type:'Plaquette',aretes:4,prix:8.58,code:'A00000001'},{id:'o2',ref:'REF-C',fourn:'Fournisseur 1',desig:'Plaquette tronçonnage',type:'Plaquette',aretes:2,prix:12.1}],machines:[],typos:[],regleurs:[],
   events:[{id:'v1',outilId:'o1',pieces:100,raison:'Usure normale'},{id:'v2',outilId:'o1',pieces:110,raison:'Casse'},{id:'v3',outilId:'o1',pieces:500,raison:'Changement préventif'}],trace:[],reg:{}}))});
 await p.goto(B+'#essais');await p.reload();await p.waitForTimeout(700);
 console.log('boutons :',await p.$$eval('.exrow button',a=>a.map(x=>x.textContent).join(' | ')));
 const dl=async(sel,out)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click(sel)]);if(!d){console.log(sel,': aucun fichier');return}fs.copyFileSync(await d.path(),out);console.log(sel,':',d.suggestedFilename(),fs.statSync(out).size,'octets')};
 await p.click('#echips [data-e="tous"]');await p.waitForTimeout(200);await dl('#x-spdf','synth.pdf');await dl('#x-sxlsx','synth.xlsx');
 await p.click('#echips [data-e="fini"]');await p.waitForTimeout(200);await dl('#x-spdf','synth-fini.pdf');
 // Plaquettes actuelles
 await p.click('#echips [data-e="tous"]');await p.click('#b-cat');await p.waitForTimeout(200);console.log('fenêtre :',(await p.textContent('#sheet')).replace(/\s+/g,' ').slice(0,330));
 await p.click('[data-cv]');await p.waitForTimeout(200);console.log('après Vie des outils :',(await p.textContent('#c-list')).replace(/\s+/g,' ').slice(0,260));
 await p.click('[data-ci]');await p.waitForTimeout(150);
 await p.fill('#i-ta',['articlesource.article.articleNumber\tarticlesource.article.label\tarticlesource.sourceArticleNumber\tarticlesource.supplier.name\tarticlesource.article.description\tarticlesource.price',
  'A00000001\tPlaquette CNMG acier\tREF-A\tFournisseur 1\tPlaquette tournage\t870','A00000007\tPlaquette DNMG inox\tREF-D\tFournisseur 4\tPlaquette tournage\t1325','A00000008\tPied a coulisse\tMET-1\tMetrologie\tMesure\t5000'].join('\n'));
 await p.dispatchEvent('#i-ta','input');await p.waitForTimeout(150);console.log('aperçu :',await p.textContent('#i-prev'));await p.click('#i-go');await p.waitForTimeout(250);
 console.log('liste :',await p.$$eval('#c-list tbody tr',a=>a.map(r=>r.innerText.replace(/\t/g,' | ')).join(' || ')));
 await p.fill('#c-q','dnmg');await p.waitForTimeout(150);console.log('recherche dnmg :',await p.$$eval('#c-list tbody tr',a=>a.length));
 await p.screenshot({path:'cat.png'});await p.click('#sheet [data-x]');
 // Ajout de la référence actuelle sur l'essai en cours (foret) : choix dans la liste
 await p.click('[data-open="e2"]').catch(()=>{});await p.waitForTimeout(200);await p.click('[data-addref="e2"]');await p.waitForTimeout(200);
 console.log('options proposées :',await p.$$eval('#sheet datalist option',a=>a.slice(0,4).map(o=>o.value+' ['+o.label+']').join(' || ')));
 await p.selectOption('#m-role','Actuelle');await p.fill('#m-ref','REF-A');await p.dispatchEvent('#m-ref','input');await p.waitForTimeout(100);
 console.log('remplissage :',JSON.stringify(await p.evaluate(()=>['fourn','desig','prix','aretes','vie'].map(k=>k+'='+document.getElementById('m-'+k).value))));
 console.log('note :',await p.textContent('#sheet .note'));await p.screenshot({path:'ref-fill.png'});
 await p.click('#mform button[type=submit]');await p.waitForTimeout(200);
 console.log('essai e2 :',await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('essaisoutils.v1')).essais[1].refs.map(r=>[r.role,r.ref,r.fourn,r.prix,r.aretes,r.vie]))));
 await p.screenshot({path:'essais-tab.png'});
 // Téléphone
 const c2=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const st=await p.evaluate(()=>[localStorage.getItem('essaisoutils.v1'),localStorage.getItem('vieoutils.v1')]);await c2.addInitScript(s=>{localStorage.setItem('essaisoutils.v1',s[0]);localStorage.setItem('vieoutils.v1',s[1])},st);
 const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(B+'#essais');await q.waitForTimeout(600);console.log('mobile débordement :',await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth));await q.screenshot({path:'essais-mobile.png'});
 await q.click('#b-cat');await q.waitForTimeout(200);console.log('mobile fenêtre débordement :',await q.evaluate(()=>[...document.querySelectorAll('#sheet > *')].some(e=>e.getBoundingClientRect().right>innerWidth+1)));await q.screenshot({path:'cat-mobile.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close();
})();
