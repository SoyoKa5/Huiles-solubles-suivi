/* ---------- Rapport PDF et classeur Excel (sélection de l'Analyse) ---------- */
function expData(){const P=period(),X=frows(P.fr,P.to).slice().sort((a,b)=>a.r.date.localeCompare(b.r.date)||String(a.r.cree||'').localeCompare(String(b.r.cree||'')));
  const opt=s=>{const o=s.selectedOptions[0];return o?o.textContent:''},ds=X.map(x=>x.r.date),fr=P.fr||ds[0]||P.to,to=P.to,weeks=(C.days(fr,to)+1)/7;
  const rows=X.map(x=>{const r=x.r,b=rRange(r,x.m),c=num(r.conc),ok=isFinite(b[0])&&isFinite(b[1]);
    return{date:r.date,mid:x.m.id,m:x.m.nom,p:(getP(x.pid)||{}).nom||'',mat:matName(r.matiere),type:r.type==='vidange'?'Vidange':'Relevé',brix:num(r.brix),fac:num(r.facteur),conc:c,lo:ok?b[0]:NaN,hi:ok?b[1]:NaN,
      st:!isFinite(c)||!ok?'':c<b[0]?'Trop bas':c>b[1]?'Trop haut':'Dans la plage',ph:num(r.ph),ca:num(r.concAjout),ea:num(r.eauAjout),asp:(r.aspect||[]).join(', '),op:r.operateur||'',note:r.note||''}});
  const mach=S.machines.filter(m=>rows.some(r=>r.mid===m.id)).map(m=>({m,p:getP(m.produit),rows:rows.filter(r=>r.mid===m.id),st:statsOf(X.filter(x=>x.m.id===m.id),weeks)}));
  return{fr,to,per:opt($('#f-per')),filt:[['Machine',opt($('#f-m'))],['Produit',opt($('#f-p'))],['Matière',opt($('#f-mat'))]],rows,mach,all:statsOf(X,weeks),at:new Date()}}
const hors=r=>!!r.st&&r.st!=='Dans la plage';
function huilesPDF(D){const d=EXP.pdf(),K=d.C,f1=v=>fmt(v,1),pc=v=>isFinite(v)?fmt(v,0)+' %':'—';
  d.header('Rapport de suivi des huiles solubles',`Période du ${frDate(D.fr)} au ${frDate(D.to)} · ${D.per}`);
  d.text(d.M,d.y,D.filt.map(f=>f[0]+' : '+f[1]).join('   ·   '),9,{c:K.GREY});d.text(d.PW-d.M,d.y,'Édité le '+EXP.stamp(D.at),9,{al:'r',c:K.GREY});d.y+=14;
  const A=D.all;d.kpis([['Relevés',String(A.nc)],['Dans la plage',pc(A.inPct),isFinite(A.inPct)?(A.inPct>=80?K.GREEN:K.ORANGE):K.INK],['Conc. moyenne',isFinite(A.mean)?f1(A.mean)+' %':'—'],['Concentré ajouté',f1(A.conc)+' L'],['pH moyen',f1(A.ph)]]);
  d.h2('Synthèse par machine');
  d.table([{h:'Machine',w:95},{h:'Produit',w:88},{h:'Relevés',w:44,r:1},{h:'Dans la plage',w:64,r:1},{h:'Moyenne',w:50,r:1},{h:'Mini – maxi',w:66,r:1},{h:'pH',w:34,r:1},{h:'Concentré',w:62,r:1}],
    D.mach.map(x=>{const s=x.st;return[{t:x.m.nom,b:1},(x.p||{}).nom||'—',String(s.nc),{t:pc(s.inPct),c:isFinite(s.inPct)?(s.inPct>=80?K.GREEN:K.ORANGE):K.INK,b:1},isFinite(s.mean)?f1(s.mean)+' %':'—',isFinite(s.min)?f1(s.min)+' – '+f1(s.max)+' %':'—',f1(s.ph),f1(s.conc)+' L']}),{rh:16,sz:8.5});
  d.h2('Concentration dans le temps','Zone verte : plage visée · points orange : hors plage');
  D.mach.forEach(x=>{const s=x.st,last=x.rows.filter(r=>isFinite(r.conc)).slice(-1)[0];d.need(226);
    d.text(d.M,d.y+10,x.m.nom,11.5,{b:1});d.text(d.PW-d.M,d.y+10,d.fit([(x.p||{}).nom,x.m.matiere?matName(x.m.matiere):''].filter(Boolean).join(' · '),300,8.5),8.5,{al:'r',c:K.GREY});
    d.text(d.M,d.y+25,d.fit(`${s.nc} relevé${s.nc>1?'s':''} · dans la plage : ${pc(s.inPct)} · moyenne : ${isFinite(s.mean)?f1(s.mean)+' %':'—'}`+(last?` · dernier : ${f1(last.conc)} % le ${frDate(last.date)}`:'')+(isFinite(s.ph)?` · pH moyen ${f1(s.ph)}`:'')+` · concentré ajouté ${f1(s.conc)} L`,d.CW,8.5),8.5,{c:K.GREY});
    d.timeChart(d.M,d.y+33,d.CW,170,x.rows.map(r=>({date:r.date,v:r.conc,lo:r.lo,hi:r.hi,out:hors(r)})),{empty:'Aucune concentration sur la période'});d.y+=216});
  d.need(130);d.h2('Détail des relevés');
  d.table([{h:'Date',w:50},{h:'Machine',w:72},{h:'Matière',w:88},{h:'°Brix',w:34,r:1},{h:'Facteur',w:36,r:1},{h:'Conc. %',w:38,r:1},{h:'Plage %',w:52,r:1},{h:'pH',w:28,r:1},{h:'Appoint',w:40,r:1},{h:'Observations',w:77}],
    D.rows.map(r=>[frDate(r.date),r.m,r.mat||'—',f1(r.brix),fmt(r.fac,2),{t:f1(r.conc),c:hors(r)?K.ORANGE:K.INK,b:hors(r)},isFinite(r.lo)?f1(r.lo)+'–'+f1(r.hi):'—',f1(r.ph),
      isFinite(r.ca)&&r.ca>0?f1(r.ca)+' L':'',[r.type==='Vidange'?'Vidange':'',r.asp,r.note,r.op].filter(Boolean).join(' · ')]));
  d.para('Concentration = lecture du réfractomètre (°Brix) × facteur du produit. Plage visée selon la matière usinée au moment du relevé. Rapport fabriqué sur le téléphone à partir des relevés saisis dans l’appli Suivi huiles solubles.',7.5,K.GREY);
  return d.finish('Suivi huiles solubles · rapport édité le '+EXP.stamp(D.at),'Rapport de suivi des huiles solubles',D.at)}
function huilesXLSX(D){const b=EXP.book(),M=D.mach,A=D.all,BL='1240E0',GR='0B7A3E',VI='A855C8';
  const syn=[[['Suivi des huiles solubles',6]],[`Période du ${frDate(D.fr)} au ${frDate(D.to)} (${D.per})`],[D.filt.map(f=>f[0]+' : '+f[1]).join(' · ')],['Édité le '+EXP.stamp(D.at)],
    ['Concentration = lecture °Brix × facteur du produit ; plage visée selon la matière usinée à chaque relevé.'],[],
    ['Machine','Produit','Relevés','Dans la plage (%)','Moyenne (%)','Mini (%)','Maxi (%)','pH moyen','Concentré ajouté (L)','Eau ajoutée (L)'].map(h=>[h,1])];
  M.forEach(x=>{const s=x.st;syn.push([x.m.nom,(x.p||{}).nom||'',[s.nc,5],[s.inPct,s.inPct<80?9:3],[s.mean,3],[s.min,3],[s.max,3],[s.ph,3],[s.conc,3],[s.eau,3]])});
  syn.push([['Ensemble',10],'',[A.nc,10],[A.inPct,11],[A.mean,11],[A.min,11],[A.max,11],[A.ph,11],[A.conc,11],[A.eau,11]]);
  const r1=8,r2=7+M.length,top=r2+2;
  b.sheet('Synthèse',syn,{cols:[24,22,10,16,13,10,10,10,19,15],hr:{6:32}},M.length?[
    {title:'Relevés dans la plage (%)',kind:'bar',cat:0,head:7,r1,r2,min:0,series:[{col:3,color:GR}],at:[0,top,4,top+17]},
    {title:'Concentré ajouté (L)',kind:'bar',cat:0,head:7,r1,r2,min:0,series:[{col:8,color:BL}],at:[5,top,10,top+17]}]:[]);
  const rel=[['Date','Machine','Produit','Matière','Type','°Brix','Facteur','Concentration (%)','Plage mini (%)','Plage maxi (%)','Statut','pH','Concentré ajouté (L)','Eau ajoutée (L)','Aspect','Opérateur','Observation'].map(h=>[h,1])]
    .concat(D.rows.map(r=>[[EXP.xdate(r.date),2],r.m,r.p,r.mat,r.type,[r.brix,3],[r.fac,4],[r.conc,hors(r)?9:3],[r.lo,3],[r.hi,3],[r.st,hors(r)?8:r.st?7:0],[r.ph,3],[r.ca,3],[r.ea,3],r.asp,r.op,r.note]));
  b.sheet('Relevés',rel,{cols:[11,20,20,22,10,8,9,12,11,11,14,7,12,11,24,14,36],freeze:1,filter:1,hr:{0:32}});
  M.forEach(x=>{const R=x.rows.filter(r=>isFinite(r.conc));if(!R.length)return;const N=R.length+1;
    const rows=[['Date','Concentration (%)','Plage mini (%)','Plage maxi (%)','pH','Concentré ajouté (L)','Statut','Matière'].map(h=>[h,1])].concat(R.map(r=>[[EXP.xdate(r.date),2],[r.conc,hors(r)?9:3],[r.lo,3],[r.hi,3],[r.ph,3],[r.ca,3],[r.st,hors(r)?8:r.st?7:0],r.mat]));
    const ch=[{title:'Concentration – '+x.m.nom,kind:'line',dates:1,cat:0,head:1,r1:2,r2:N,series:[{col:1,color:BL,marker:1},{col:2,color:GR,dash:1},{col:3,color:GR,dash:1}],at:[9,0,19,20]}];
    if(R.filter(r=>isFinite(r.ph)).length>1)ch.push({title:'pH – '+x.m.nom,kind:'line',dates:1,cat:0,head:1,r1:2,r2:N,series:[{col:4,color:VI,marker:1}],at:[9,21,19,38]});
    b.sheet(x.m.nom,rows,{cols:[11,16,13,13,8,18,14,22],freeze:1,hr:{0:32}},ch)});
  return b.blob()}
$('#x-pdf').addEventListener('click',()=>{const D=expData();if(!D.rows.length){toast('Aucun relevé sur cette sélection');return}
  try{EXP.deliver(`rapport-huiles-solubles_${D.fr}_${D.to}.pdf`,huilesPDF(D),'Rapport PDF enregistré dans vos téléchargements')}catch(e){console.error(e);toast('Rapport impossible à créer')}});
$('#x-xlsx').addEventListener('click',()=>{const D=expData();if(!D.rows.length){toast('Aucun relevé sur cette sélection');return}
  try{EXP.deliver(`huiles-solubles_${D.fr}_${D.to}.xlsx`,huilesXLSX(D),'Fichier Excel enregistré dans vos téléchargements')}catch(e){console.error(e);toast('Fichier Excel impossible à créer')}});
