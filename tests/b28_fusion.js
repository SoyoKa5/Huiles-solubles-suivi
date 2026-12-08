// Test : « Fusionner une sauvegarde » entre deux postes (deux navigateurs séparés). Données fictives.
const {chromium}=require('playwright');const R='http://127.0.0.1:8779/Huiles-solubles-suivi/';
const now='2026-12-08T09:00:00.000Z';
const base={seq:2,outils:[{id:'o1',ref:'TX200',fourn:'Marque X',prix:'10',type:'Plaquette',aretes:'2'}],machines:[{id:'m1',nom:'Machine 1',positions:[{id:'p1',pos:'T1',outilId:'o1',outils:['o1']}]}],typos:['Axes'],regleurs:['R1','R2'],
  events:[{id:'e1',n:1,date:'2026-11-03',heure:'08:00',at:'2026-11-03T08:00:00Z',machineId:'m1',posId:'p1',pos:'T1',outilId:'o1',pieces:'500',raison:'Usure normale',by:'R1',hist:[]},
          {id:'e2',n:2,date:'2026-12-01',heure:'09:00',at:'2026-12-01T09:00:00Z',machineId:'m1',posId:'p1',pos:'T1',outilId:'o1',pieces:'450',raison:'Usure normale',by:'R1',hist:[]}],trace:[],clotures:[],reg:{},prev:{}};
const cp=x=>JSON.parse(JSON.stringify(x));
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const poste=async()=>{const c=await br.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return p};
 const A=await poste(),B=await poste();
 // Poste A : un changement de plus ; poste B : deux changements, une annulation, une machine
 const dA=cp(base);dA.seq=3;dA.events.push({id:'eA',n:3,date:'2026-12-05',heure:'10:00',at:'2026-12-05T10:00:00Z',machineId:'m1',posId:'p1',pos:'T1',outilId:'o1',pieces:'480',raison:'Usure normale',by:'R1',hist:[]});
 const dB=cp(base);dB.seq=4;dB.machines.push({id:'mB',nom:'Machine 2',positions:[{id:'pB',pos:'T1'}]});dB.typos.push('Douilles');
 dB.events.push({id:'eB1',n:3,date:'2026-12-04',heure:'07:00',at:'2026-12-04T07:00:00Z',machineId:'m1',posId:'p1',pos:'T1',outilId:'o1',pieces:'300',raison:'Casse',by:'R2',hist:[]},
   {id:'eB2',n:4,date:'2026-12-06',heure:'07:00',at:'2026-12-06T07:00:00Z',machineId:'mB',posId:'pB',pos:'T1',outilTxt:'TX300',pieces:'200',raison:'Usure normale',by:'R2',hist:[]});
 dB.events[1].annule={at:'2026-12-06T08:00:00Z',by:'R2',motif:'erreur de saisie'};
 const usiA={machines:[{id:'u1',marque:'Marque X',modele:'TX200',nmaxBroche:6000}]},usiB={machines:[{id:'u9',marque:'Marque X',modele:'TX200'},{id:'u2',marque:'Marque Y',modele:'Z100'}]};
 const esA={essais:[{id:'x1',num:'E2026-001',statut:'En cours',machine:'Machine 1',refs:[],res:[],actions:[]}],reg:{},cat:[]},esB={essais:[{id:'x2',num:'E2026-001',statut:'En cours',machine:'Machine 2',refs:[],res:[],actions:[]}],reg:{},cat:[]};
 const huA={machines:[{id:'h1',nom:'Machine 1',produit:'pr1',freq:7}],produits:[{id:'pr1',nom:'Huile test',fournisseur:'Fournisseur X'}],rel:{h1:[{id:'r1',cree:now,date:'2026-12-01',type:'releve',brix:'5'}]}};
 const huB={machines:[{id:'h9',nom:'Machine 1',produit:'pr9',freq:7}],produits:[{id:'pr9',nom:'Huile test',fournisseur:'Fournisseur X'}],rel:{h9:[{id:'r2',cree:now,date:'2026-12-03',type:'releve',brix:'6'}]}};
 const charge=async(p,D)=>{await p.goto(R);await p.evaluate(D=>{localStorage.clear();Object.entries(D).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)));localStorage.setItem('vieoutils.p.who','"R1"')},D)};
 await charge(A,{'vieoutils.v1':dA,'usicalc.v1':usiA,'essaisoutils.v1':esA,'suivisoluble.v1':huA});
 await charge(B,{'vieoutils.v1':dB,'usicalc.v1':usiB,'essaisoutils.v1':esB,'suivisoluble.v1':huB});
 // 1. Fusion dans Vie des outils seule (sauvegarde de B collée sur A)
 const sauvB=JSON.stringify({app:'Vie des outils',version:1,date:now,...dB});
 await A.goto(R+'vie-outils/#donnees');await A.waitForTimeout(600);await A.click('details:has(#b-ta) summary');await A.fill('#b-ta',sauvB);
 await A.click('#b-fu');await A.waitForTimeout(200);console.log('aperçu :',(await A.textContent('#b-fr')).replace(/\s+/g,' ').trim());
 console.log('bouton :',await A.textContent('#b-fu'));
 await A.click('#b-fu');await A.waitForTimeout(400);
 const vA=await A.evaluate(()=>JSON.parse(localStorage.getItem('vieoutils.v1')));
 console.log('Vie des outils A : changements =',vA.events.length,'| n° =',vA.events.map(e=>e.n+(e.nOrig?'(B'+e.nOrig+')':'')).join(','),'| e2 annulé =',!!vA.events.find(e=>e.id==='e2').annule,'| machines =',vA.machines.map(m=>m.nom).join('+'),'| typos =',vA.typos.join('+'));
 console.log('trace :',vA.trace.slice(-1)[0].quoi.slice(0,120));
 await A.fill('#b-ta',sauvB);await A.click('#b-fu');await A.waitForTimeout(200);console.log('refaire la même fusion :',(await A.textContent('#b-fr')).replace(/\s+/g,' ').trim(),'| bouton :',await A.textContent('#b-fu'));
 // 2. Sauvegarde des 4 applis de B, fusionnée sur A depuis le menu Applis
 const tout=await B.evaluate(now=>{const D={};['suivisoluble.v1','usicalc.v1','essaisoutils.v1','vieoutils.v1','atelier.commun.v1'].forEach(k=>{const v=localStorage.getItem(k);if(v)D[k]=JSON.parse(v)});return JSON.stringify({app:'Atelier',version:1,date:now,appareil:'Poste B',donnees:D})},now);
 await A.goto(R);await A.waitForTimeout(700);await A.click('#at-btn');await A.waitForTimeout(300);
 await A.setInputFiles('#at-rf',{name:'atelier.json',mimeType:'application/json',buffer:Buffer.from(tout)});await A.waitForTimeout(300);
 await A.click('#at-fu');await A.waitForTimeout(300);console.log('aperçu 4 applis :',(await A.textContent('#at-fr')).replace(/\s+/g,' ').trim().slice(0,400));
 await Promise.all([A.waitForNavigation(),A.click('#at-fok')]);await A.waitForTimeout(900);
 const L=await A.evaluate(()=>({u:JSON.parse(localStorage.getItem('usicalc.v1')),e:JSON.parse(localStorage.getItem('essaisoutils.v1')),h:JSON.parse(localStorage.getItem('suivisoluble.v1')),v:JSON.parse(localStorage.getItem('vieoutils.v1'))}));
 console.log('après fusion 4 applis : UsiCalc machines =',L.u.machines.map(m=>m.marque+' '+m.modele).join(' + '),'| essais =',L.e.essais.map(e=>e.num+(e.numOrig?'(B '+e.numOrig+')':'')).join(', '),'| huiles relevés Machine 1 =',(L.h.rel.h1||[]).length,'| produits =',L.h.produits.length,'| vie changements =',L.v.events.length);
 // 3. La zone de restauration d'une appli accepte aussi la sauvegarde des 4 applis
 await A.goto(R+'essais/#reglages');await A.waitForTimeout(600);const has=await A.$('#b-ta');
 if(has){await A.evaluate(()=>{const d=document.querySelector('details:has(#b-ta)');if(d)d.open=true});await A.fill('#b-ta',tout);await A.click('#b-fu');await A.waitForTimeout(200);console.log('Essais, sauvegarde 4 applis collée :',(await A.textContent('#b-fr')).replace(/\s+/g,' ').trim())}
 // 4. Huiles et UsiCalc : bouton présent
 await A.goto(R+'#reglages');await A.waitForTimeout(500);console.log('Suivi huiles : bouton Fusionner visible =',await A.$eval('#js-fu',b=>!b.hidden));
 await A.goto(R+'usicalc/#donnees');await A.waitForTimeout(500);console.log('UsiCalc : bouton Fusionner visible =',await A.$eval('#imp-fu',b=>!b.hidden));
 await A.goto(R+'vie-outils/#donnees');await A.waitForTimeout(500);await A.click('details:has(#b-ta) summary');await A.screenshot({path:'/tmp/fusion-vie.png'});
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
