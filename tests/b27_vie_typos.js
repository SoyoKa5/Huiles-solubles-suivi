// Test : filtre Typologie de l'analyse dans Vie des outils. Données fictives.
const {chromium}=require('playwright');const R='http://127.0.0.1:8779/Huiles-solubles-suivi/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
 const p=await (await br.newContext({viewport:{width:1280,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));
 const base={seq:2,outils:[{id:'o1',ref:'TX200 test'}],machines:[{id:'m1',nom:'Machine X',positions:[{id:'p1',pos:'T1',outilId:'o1'}]}],typos:[],regleurs:['R'],trace:[],clotures:[],
  events:[{id:'e1',n:1,date:'2026-12-01',heure:'08:00',machineId:'m1',posId:'p1',pos:'T1',outilId:'o1',pieces:'500',raison:'Usure normale',typo:'',by:'R'},
          {id:'e2',n:2,date:'2026-12-02',heure:'08:00',machineId:'m1',posId:'p1',pos:'T1',outilId:'o1',pieces:'400',raison:'Usure normale',typo:'',by:'R'}]};
 await p.goto(R+'vie-outils/#analyse');await p.evaluate(b=>{localStorage.clear();localStorage.setItem('vieoutils.v1',JSON.stringify(b));localStorage.setItem('vieoutils.p.who',JSON.stringify('R'))},base);
 await p.reload();await p.waitForTimeout(700);
 console.log('sans typologie : désactivé =',await p.$eval('#aty',s=>s.disabled),'| option =',await p.$eval('#aty',s=>s.options[0].text),'| aide visible =',await p.$eval('#atyh',h=>!h.hidden));
 await p.click('#a-typos');await p.waitForTimeout(400);console.log('bouton → vue',await p.evaluate(()=>location.hash),'| onglet',await p.$eval('#rchips .chip.on',b=>b.textContent));
 base.events[0].typo='Axes inox';await p.evaluate(b=>localStorage.setItem('vieoutils.v1',JSON.stringify(b)),base);await p.goto(R+'vie-outils/#analyse');await p.reload();await p.waitForTimeout(600);
 console.log('typologie saisie hors référentiel : options =',await p.$$eval('#aty option',o=>o.map(x=>x.text).join(' | ')),'| aide visible =',await p.$eval('#atyh',h=>!h.hidden));
 base.typos=['Douilles laiton'];await p.evaluate(b=>localStorage.setItem('vieoutils.v1',JSON.stringify(b)),base);await p.reload();await p.waitForTimeout(600);
 console.log('avec référentiel : options =',await p.$$eval('#aty option',o=>o.map(x=>x.text).join(' | ')));
 await p.selectOption('#aty','Axes inox');await p.waitForTimeout(200);console.log('filtre Axes inox → changements :',await p.$eval('#ak div b',b=>b.textContent));
 console.log('erreurs :',errs.length?errs:'aucune');await br.close()})();
