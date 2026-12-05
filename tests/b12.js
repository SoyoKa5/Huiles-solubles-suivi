// Test des exports PDF et Excel de l'appli huiles solubles (données fictives).
const {chromium}=require('playwright');const fs=require('fs');
const URL='http://127.0.0.1:8768/';
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const errs=[];
 const rel=(n,base,brix0)=>{const o=[];for(let i=0;i<n;i++){const d=new Date(Date.UTC(2026,9,1+i*4));const b=brix0+Math.sin(i)*1.4;o.push({id:'r'+base+i,date:d.toISOString().slice(0,10),type:i===5?'vidange':'releve',matiere:i<8?'acier':'inox',brix:+b.toFixed(1),facteur:1.6,conc:+(b*1.6).toFixed(2),ph:+(9.2-i*0.03).toFixed(2),concAjout:i%3?0:2,eauAjout:i%3?0:18,aspect:i===7?['Odeur']:[],note:i===3?'Mousse légère':'',cree:d.toISOString()})}return o};
 const seed={machines:[{id:'m1',nom:'Tour A',produit:'p1',matiere:'acier',bac:300,freq:7},{id:'m2',nom:'Tour B',produit:'p1',matiere:'inox',bac:250,freq:7}],
   produits:[{id:'p1',nom:'Produit test',fournisseur:'Fournisseur X',facteur:1.6,cmin:7,cmax:12,phmin:8.8,phmax:9.6,plages:{acier:[7,10],inox:[8,12]}}],rel:{m1:rel(16,'a',5.5),m2:rel(12,'b',6.5)}};
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 await ctx.addInitScript(s=>{if(!localStorage.getItem('suivisoluble.v1')){localStorage.setItem('suivisoluble.v1',s);localStorage.setItem('suivisoluble.p.seeded','1')}},JSON.stringify(seed));
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|net::|favicon|404/.test(m.text()))errs.push(m.text())});
 await p.goto(URL+'#analyse');await p.waitForTimeout(900);
 await p.selectOption('#f-per','all');await p.waitForTimeout(400);
 const get=async(sel,out)=>{const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.tap(sel)]);if(!dl){console.log(sel,': aucun fichier');return}fs.copyFileSync(await dl.path(),out);console.log(sel,':',dl.suggestedFilename(),fs.statSync(out).size,'octets')};
 await get('#x-pdf','huiles.pdf');await p.waitForTimeout(300);
 await get('#x-xlsx','huiles.xlsx');
 await p.screenshot({path:'huiles-analyse-boutons.png'});
 console.log('erreurs :',errs.length?errs:'aucune');
 await br.close();
})();
