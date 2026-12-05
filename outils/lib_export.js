/* ===== Exports PDF et Excel fabriqués sur l'appareil (aucun envoi, aucune bibliothèque externe) ===== */
const EXP=(()=>{
/*HW*/
const WIN={0x20AC:128,0x201A:130,0x192:131,0x201E:132,0x2026:133,0x2020:134,0x2021:135,0x2C6:136,0x2030:137,0x160:138,0x2039:139,0x152:140,0x17D:142,0x2018:145,0x2019:146,0x201C:147,0x201D:148,0x2022:149,0x2013:150,0x2014:151,0x2DC:152,0x2122:153,0x161:154,0x203A:155,0x153:156,0x17E:158,0x178:159};
const enc=s=>{let o='';for(const ch of String(s??'')){const c=ch.codePointAt(0);let b=c<128||(c>=160&&c<256)?c:WIN[c];if(b===undefined)b=c===0x202F||c===0x2009?32:c===0x2212?45:c===0x2265?62:c===0x2264?60:63;o+=String.fromCharCode(b<32?32:b)}return o};
const tw=(t,sz,b)=>{const W=b?HBW:HW;let s=0;for(let i=0;i<t.length;i++)s+=W[t.charCodeAt(i)-32]||556;return s*sz/1000};
const nf=(x,d)=>isFinite(x)?Number(x).toLocaleString('fr-FR',{maximumFractionDigits:d}):'—';
const frD=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const stamp=d=>d.toLocaleDateString('fr-FR')+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const C={INK:[.06,.07,.1],GREY:[.36,.4,.48],BLUE:[.07,.25,.88],ORANGE:[.86,.42,.04],RED:[.76,.07,.18],GREEN:[.04,.48,.24],ZONE:[.93,.95,1],LINE:[.83,.86,.93],WHITE:[1,1,1],BAND:[.84,.95,.88],MUTED:[.6,.64,.72],PAPER:[.975,.98,1]};

/* ---------- PDF A4 ---------- */
function pdf(){const PW=595.28,PH=841.89,M=40,CW=PW-2*M,pages=[];let ops=null;
  const n=v=>String(Math.round(v*100)/100),cl=c=>c.map(n).join(' ');
  const d={PW,PH,M,CW,C,y:M,nf,frD};
  d.page=()=>{ops=[];pages.push(ops);d.y=M};
  d.need=h=>{if(!ops||d.y+h>PH-M-22)d.page()};
  d.text=(x,y,s,sz,o={})=>{const t=enc(s),w=tw(t,sz,o.b),xx=o.al==='r'?x-w:o.al==='c'?x-w/2:x;
    ops.push(`BT /${o.b?'F2':'F1'} ${sz} Tf ${cl(o.c||C.INK)} rg 1 0 0 1 ${n(xx)} ${n(PH-y)} Tm (${t.replace(/[\\()]/g,'\\$&')}) Tj ET`)};
  d.width=(s,sz,b)=>tw(enc(s),sz,b);
  d.fit=(s,w,sz,b)=>{s=String(s??'');if(tw(enc(s),sz,b)<=w)return s;while(s.length>1&&tw(enc(s+'…'),sz,b)>w)s=s.slice(0,-1);return s+'…'};
  d.rect=(x,y,w,h,c)=>ops.push(`${cl(c)} rg ${n(x)} ${n(PH-y-h)} ${n(w)} ${n(h)} re f`);
  d.box=(x,y,w,h,c,lw)=>ops.push(`${cl(c)} RG ${lw||.6} w [] 0 d ${n(x)} ${n(PH-y-h)} ${n(w)} ${n(h)} re S`);
  d.line=(x1,y1,x2,y2,c,lw,dash)=>ops.push(`${cl(c)} RG ${lw||.6} w ${dash?'[3 2] 0 d':'[] 0 d'} ${n(x1)} ${n(PH-y1)} m ${n(x2)} ${n(PH-y2)} l S`);
  d.poly=(P,c,lw,dash)=>ops.push(`${cl(c)} RG ${lw} w ${dash?'[3 2] 0 d':'[] 0 d'} 1 J 1 j ${P.map((p,i)=>`${n(p[0])} ${n(PH-p[1])} ${i?'l':'m'}`).join(' ')} S`);
  d.fillPoly=(P,c)=>ops.push(`${cl(c)} rg ${P.map((p,i)=>`${n(p[0])} ${n(PH-p[1])} ${i?'l':'m'}`).join(' ')} h f`);
  d.dot=(x,y,r,c)=>{const k=r*.5523,Y=PH-y;ops.push(`${cl(c)} rg ${n(x+r)} ${n(Y)} m ${n(x+r)} ${n(Y+k)} ${n(x+k)} ${n(Y+r)} ${n(x)} ${n(Y+r)} c ${n(x-k)} ${n(Y+r)} ${n(x-r)} ${n(Y+k)} ${n(x-r)} ${n(Y)} c ${n(x-r)} ${n(Y-k)} ${n(x-k)} ${n(Y-r)} ${n(x)} ${n(Y-r)} c ${n(x+k)} ${n(Y-r)} ${n(x+r)} ${n(Y-k)} ${n(x+r)} ${n(Y)} c f`)};
  d.header=(title,sub)=>{d.page();d.rect(0,0,PW,70,C.BLUE);d.text(M,32,d.fit(title,CW,18,1),18,{b:1,c:C.WHITE});if(sub)d.text(M,52,d.fit(sub,CW,10),10,{c:C.WHITE});d.y=88};
  d.h2=(t,right)=>{d.need(46);d.y+=8;d.text(M,d.y+8,t,13,{b:1});if(right)d.text(PW-M,d.y+8,d.fit(right,CW-d.width(t,13,1)-20,8),8,{al:'r',c:C.GREY});d.y+=18};
  d.para=(s,sz,c,lead)=>{sz=sz||9;const lh=lead||sz*1.35,words=String(s??'').split(/\s+/).filter(Boolean);let line='';
    const flush=()=>{if(!line)return;d.need(lh);d.text(M,d.y+sz,line,sz,{c});d.y+=lh;line=''};
    words.forEach(w=>{const t=line?line+' '+w:w;if(d.width(t,sz)>CW&&line){flush();line=w}else line=t});flush()};
  d.kv=(pairs,cols)=>{cols=cols||2;const cw=CW/cols;for(let i=0;i<pairs.length;i+=cols){d.need(15);pairs.slice(i,i+cols).forEach((p,j)=>{const x=M+j*cw,lw=Math.min(d.width(p[0]+' : ',8.5),cw*.45);
      d.text(x,d.y+10,p[0]+' :',8.5,{c:C.GREY});d.text(x+lw+3,d.y+10,d.fit(p[1]||'—',cw-lw-10,8.5,1),8.5,{b:1})});d.y+=15}};
  d.kpis=K=>{const g=8,w=(CW-g*(K.length-1))/K.length;d.need(52);K.forEach((k,i)=>{const x=M+i*(w+g);d.rect(x,d.y,w,44,C.ZONE);d.text(x+8,d.y+15,d.fit(k[0],w-14,8),8,{c:C.GREY});d.text(x+8,d.y+35,d.fit(k[1],w-14,14,1),14,{b:1,c:k[2]||C.INK})});d.y+=54};
  d.table=(cols,rows,o={})=>{const sz=o.sz||8,rh=o.rh||14,W=cols.reduce((s,c)=>s+c.w,0),k=CW/W;cols=cols.map(c=>({...c,w:c.w*k}));
    const head=()=>{d.rect(M,d.y,CW,rh+2,C.BLUE);let x=M;cols.forEach(c=>{d.text(c.r?x+c.w-3:x+3,d.y+rh-3,d.fit(c.h,c.w-6,sz,1),sz,{b:1,c:C.WHITE,al:c.r?'r':''});x+=c.w});d.y+=rh+2};
    d.need(rh*3+4);head();
    rows.forEach((r,i)=>{if(d.y+rh>PH-M-22){d.page();head()}if(i%2)d.rect(M,d.y,CW,rh,C.ZONE);if(r.bold)d.rect(M,d.y,CW,rh,C.LINE);let x=M;
      cols.forEach((c,j)=>{const v=r[j],s=v&&typeof v==='object'?v:{t:v};d.text(c.r?x+c.w-3:x+3,d.y+rh-4,d.fit(s.t,c.w-6,sz,s.b||r.bold),sz,{al:c.r?'r':'',c:s.c,b:s.b||r.bold});x+=c.w});
      if(o.grid){d.box(M,d.y,CW,rh,C.MUTED,.5);let gx=M;cols.slice(0,-1).forEach(c=>{gx+=c.w;d.line(gx,d.y,gx,d.y+rh,C.MUTED,.5)})}d.y+=rh});
    d.y+=6};
  const nice=x=>{const p=10**Math.floor(Math.log10(x)),m=x/p;return(m<1.5?1:m<3.5?2:m<7.5?5:10)*p};
  /* Courbe datée : P=[{date,v,lo,hi,out}] ; zone verte = plage visée */
  d.timeChart=(x0,y0,w,h,P,o={})=>{d.rect(x0,y0,w,h,C.PAPER);P=P.filter(p=>isFinite(p.v)&&p.date);
    if(!P.length){d.text(x0+w/2,y0+h/2,o.empty||'Aucune valeur sur la période',9,{al:'c',c:C.GREY});return}
    const L=x0+36,R=x0+w-12,T=y0+10,B=y0+h-22;let v=P.map(p=>p.v).concat(P.flatMap(p=>[p.lo,p.hi]).filter(isFinite)),lo=Math.min(...v),hi=Math.max(...v);
    if(hi-lo<1){lo-=.5;hi+=.5}const pd=(hi-lo)*.12;lo-=pd;hi+=pd;if(o.zero&&lo>0&&lo<(hi-lo))lo=0;
    const t=s=>new Date(s+'T12:00:00').getTime(),t0=t(P[0].date),t1=t(P[P.length-1].date);
    const X=s=>t1>t0?L+(R-L)*(t(s)-t0)/(t1-t0):(L+R)/2,Y=v=>T+(B-T)*(1-(v-lo)/(hi-lo));
    const st=nice((hi-lo)/4);for(let k=Math.ceil(lo/st);k*st<=hi+1e-9;k++){const g=k*st;d.line(L,Y(g),R,Y(g),C.LINE,.5);d.text(L-4,Y(g)+2.5,nf(g,st<1?1:0),7,{al:'r',c:C.GREY})}
    const bd=p=>isFinite(p.lo)&&isFinite(p.hi);
    for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1];if(bd(a)&&bd(b))d.fillPoly([[X(a.date),Y(a.hi)],[X(b.date),Y(b.hi)],[X(b.date),Y(b.lo)],[X(a.date),Y(a.lo)]],C.BAND)}
    if(P.length===1&&bd(P[0]))d.rect(X(P[0].date)-12,Y(P[0].hi),24,Y(P[0].lo)-Y(P[0].hi),C.BAND);
    if(P.length>1)d.poly(P.map(p=>[X(p.date),Y(p.v)]),C.BLUE,1.4);
    P.forEach(p=>d.dot(X(p.date),Y(p.v),2.4,p.out?C.ORANGE:C.BLUE));
    d.line(L,B,R,B,C.GREY,.6);d.text(L,B+12,frD(P[0].date),7,{c:C.GREY});if(t1>t0)d.text(R,B+12,frD(P[P.length-1].date),7,{al:'r',c:C.GREY});
    if(P.length>2&&t1>t0){const m=P[Math.floor(P.length/2)];if(X(m.date)-L>60&&R-X(m.date)>60)d.text(X(m.date),B+12,frD(m.date),7,{al:'c',c:C.GREY})}};
  /* Barres verticales : items=[{label,v,c}] ; o.ref={v,label} trace une ligne de référence */
  d.barChart=(x0,y0,w,h,items,o={})=>{d.rect(x0,y0,w,h,C.PAPER);const I=items.filter(i=>isFinite(i.v));
    if(!I.length){d.text(x0+w/2,y0+h/2,o.empty||'Aucune valeur',9,{al:'c',c:C.GREY});return}
    const L=x0+36,R=x0+w-10,T=y0+14,B=y0+h-20;let mx=Math.max(...I.map(i=>i.v),o.ref&&isFinite(o.ref.v)?o.ref.v:0,0),mn=Math.min(0,...I.map(i=>i.v));if(mx===mn)mx=mn+1;mx*=1.12;
    const Y=v=>T+(B-T)*(1-(v-mn)/(mx-mn)),st=nice((mx-mn)/4);
    for(let k=Math.ceil(mn/st);k*st<=mx+1e-9;k++){const g=k*st;d.line(L,Y(g),R,Y(g),C.LINE,.5);d.text(L-4,Y(g)+2.5,nf(g,st<1?1:0),7,{al:'r',c:C.GREY})}
    const sl=(R-L)/items.length,bw=Math.min(34,sl*.68),every=Math.ceil(items.length/Math.max(1,Math.floor((R-L)/46)));
    items.forEach((it,i)=>{if(!isFinite(it.v))return;const cx=L+sl*(i+.5),y1=Y(Math.max(0,it.v)),y2=Y(Math.min(0,it.v));d.rect(cx-bw/2,y1,bw,Math.max(.8,y2-y1),it.c||C.BLUE);
      if(sl>=18)d.text(cx,(it.v>=0?y1:y2+8)-3,nf(it.v,o.dec??0),6.5,{al:'c',c:C.INK});
      if(i%every===0)d.text(cx,B+11,d.fit(it.label,Math.max(sl*every-4,20),6.5),6.5,{al:'c',c:C.GREY})});
    d.line(L,Y(0),R,Y(0),C.GREY,.6);
    if(o.ref&&isFinite(o.ref.v)){d.line(L,Y(o.ref.v),R,Y(o.ref.v),C.RED,.8,1);d.text(R,Y(o.ref.v)-3,o.ref.label||'',6.5,{al:'r',c:C.RED})}};
  d.signatures=labels=>{d.need(70);d.y+=10;const w=(CW-20*(labels.length-1))/labels.length;labels.forEach((l,i)=>{const x=M+i*(w+20);d.text(x,d.y+10,l,8.5,{c:C.GREY});d.box(x,d.y+16,w,42,C.LINE)});d.y+=66};
  d.finish=(foot,title,at)=>{pages.forEach((p,i)=>{ops=p;d.line(M,PH-30,PW-M,PH-30,C.LINE,.5);d.text(M,PH-20,foot,7.5,{c:C.GREY});d.text(PW-M,PH-20,`Page ${i+1} / ${pages.length}`,7.5,{al:'r',c:C.GREY})});
    const objs=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],kids=[];
    pages.forEach(p=>{const s=p.join('\n'),id=objs.length+1;kids.push(id+' 0 R');objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id+1} 0 R >>`,`<< /Length ${s.length} >>\nstream\n${s}\nendstream`)});
    objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`;
    const z=v=>String(v).padStart(2,'0');objs.push(`<< /Title (${enc(title).replace(/[\\()]/g,'\\$&')}) /Producer (Appli atelier) /CreationDate (D:${at.getFullYear()}${z(at.getMonth()+1)}${z(at.getDate())}${z(at.getHours())}${z(at.getMinutes())}${z(at.getSeconds())}) >>`);
    let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const off=[];objs.forEach((o,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
    const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
    const b=new Uint8Array(out.length);for(let i=0;i<out.length;i++)b[i]=out.charCodeAt(i)&255;return new Blob([b],{type:'application/pdf'})};
  return d}

/* ---------- Excel .xlsx avec graphiques natifs ---------- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let k=0;k<256;k++){let c=k;for(let j=0;j<8;j++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[k]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipBlob(files,type){const te=new TextEncoder(),parts=[],cen=[];let off=0;
  const u16=v=>[v&255,v>>8&255],u32=v=>[v&255,v>>>8&255,v>>>16&255,v>>>24&255],dt=new Date();
  const tm=(dt.getHours()<<11)|(dt.getMinutes()<<5)|(dt.getSeconds()>>1),dd=((dt.getFullYear()-1980)<<9)|((dt.getMonth()+1)<<5)|dt.getDate();
  files.forEach(([name,data])=>{const nb=te.encode(name),b=te.encode(data),c=crc32(b);
    const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(tm),...u16(dd),...u32(c),...u32(b.length),...u32(b.length),...u16(nb.length),...u16(0)]);
    parts.push(lh,nb,b);cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(tm),...u16(dd),...u32(c),...u32(b.length),...u32(b.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nb);
    off+=lh.length+nb.length+b.length});
  const cs=cen.reduce((s,a)=>s+a.length,0);
  return new Blob([...parts,...cen,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)])],{type})}
const xe=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const colL=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
const xdate=s=>(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))-Date.UTC(1899,11,30))/864e5;
const XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NM='http://schemas.openxmlformats.org/spreadsheetml/2006/main',NR='http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  NC='http://schemas.openxmlformats.org/drawingml/2006/chart',NA='http://schemas.openxmlformats.org/drawingml/2006/main';
const xrels=L=>XH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${L.map((x,i)=>`<Relationship Id="rId${i+1}" Type="${NR}/${x[0]}" Target="${x[1]}"/>`).join('')}</Relationships>`;
/* Styles : 0 texte, 1 en-tête, 2 date, 3 0,0, 4 0,00, 5 entier, 6 titre, 7 texte vert, 8 texte orange gras, 9 0,0 orange gras, 10 gras, 11 0,0 gras, 12 0,000, 13 entier séparé, 14 0,000 gras, 15 entier séparé gras, 16 texte rouge gras */
const XSTYLES=XH+`<styleSheet xmlns="${NM}"><numFmts count="5"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.0"/><numFmt numFmtId="166" formatCode="0.00"/><numFmt numFmtId="167" formatCode="0.000"/><numFmt numFmtId="168" formatCode="#,##0"/></numFmts>`+
  `<fonts count="7"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="15"/><color rgb="FF1240E0"/><name val="Calibri"/><family val="2"/></font><font><sz val="11"/><color rgb="FF0B7A3E"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFC04A00"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFC3112E"/><name val="Calibri"/><family val="2"/></font></fonts>`+
  `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1240E0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`+
  `<cellXfs count="17">`+[[0,0],[0,1,2,'<alignment vertical="center" wrapText="1"/>'],[164,0],[165,0],[166,0],[1,0],[0,2],[0,3],[0,4],[165,4],[0,5],[165,5],[167,0],[168,0],[167,5],[168,5],[0,6]]
    .map(([f,fo,fi,al])=>`<xf numFmtId="${f}" fontId="${fo}" fillId="${fi||0}" borderId="0" xfId="0"${f?' applyNumberFormat="1"':''}${fo?' applyFont="1"':''}${fi?' applyFill="1"':''}${al?' applyAlignment="1">'+al+'</xf>':'/>'}`).join('')+
  `</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const unwrap=c=>Array.isArray(c)?c:[c,0];
function book(){const SH=[],used=new Set();
  const sname=s=>{let b=String(s).replace(/[\[\]:*?\/\\]/g,' ').trim().slice(0,28)||'Feuille',x=b,k=2;while(used.has(x.toLowerCase()))x=b.slice(0,25)+' ('+k+++')';used.add(x.toLowerCase());return x};
  const cellX=(ref,v,s)=>{const st=s?` s="${s}"`:'';if(v==null||v===''||(typeof v==='number'&&!isFinite(v)))return s?`<c r="${ref}"${st}/>`:'';
    return typeof v==='number'?`<c r="${ref}"${st}><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xe(v)}</t></is></c>`};
  /* rows : tableaux de cellules [valeur, style] ; charts : [{title,kind:'line'|'bar',dates,cat:col,head:ligne,r1,r2,series:[{col,color,marker,dash}],at:[c1,r1,c2,r2],min}] */
  const b={sheet(name,rows,o={},charts=[]){const nm=sname(name),q=`'${nm.replace(/'/g,"''")}'`,last=rows.reduce((m,r)=>Math.max(m,r.length),1);
      const data=rows.map((r,i)=>`<row r="${i+1}"${o.hr&&o.hr[i]?` ht="${o.hr[i]}" customHeight="1"`:''}>${r.map((c,j)=>{const[v,s]=unwrap(c);return cellX(colL(j)+(i+1),v,s)}).join('')}</row>`).join('');
      const fr=o.filter?`A${o.filter}:${colL(last-1)}${rows.length}`:'';
      const xml=XH+`<worksheet xmlns="${NM}" xmlns:r="${NR}"><sheetViews><sheetView workbookViewId="0"${SH.length?'':' tabSelected="1"'}>${o.freeze?`<pane ySplit="${o.freeze}" topLeftCell="A${o.freeze+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>`+
        (o.cols?`<cols>${o.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>`:'')+`<sheetData>${data}</sheetData>`+(fr?`<autoFilter ref="${fr}"/>`:'')+
        `<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>`+(charts.length?'<drawing r:id="rId1"/>':'')+`</worksheet>`;
      const val=(r,c)=>{const x=unwrap((rows[r-1]||[])[c]||'')[0];return x};
      const ch=charts.map(g=>{const bar=g.kind==='bar',ref=c=>`${q}!$${colL(c)}$${g.r1}:$${colL(c)}$${g.r2}`,rng=[];for(let r=g.r1;r<=g.r2;r++)rng.push(r);
        const nc=(v,f)=>`<c:numCache><c:formatCode>${f}</c:formatCode><c:ptCount val="${v.length}"/>${v.map((x,i)=>typeof x==='number'&&isFinite(x)?`<c:pt idx="${i}"><c:v>${x}</c:v></c:pt>`:'').join('')}</c:numCache>`;
        const sc=v=>`<c:strCache><c:ptCount val="${v.length}"/>${v.map((x,i)=>`<c:pt idx="${i}"><c:v>${xe(x)}</c:v></c:pt>`).join('')}</c:strCache>`;
        const cv=rng.map(r=>val(r,g.cat));
        const ser=g.series.map((s,i)=>`<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${q}!$${colL(s.col)}$${g.head}</c:f>${sc([val(g.head,s.col)])}</c:strRef></c:tx>`+
          (bar?`<c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>`
            :`<c:spPr><a:ln w="${s.dash?19050:28575}" cap="rnd"><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill>${s.dash?'<a:prstDash val="dash"/>':''}<a:round/></a:ln></c:spPr>`+
             (s.marker?`<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:marker>`:'<c:marker><c:symbol val="none"/></c:marker>'))+
          `<c:cat>${g.dates?`<c:numRef><c:f>${ref(g.cat)}</c:f>${nc(cv,'dd/mm/yyyy')}</c:numRef>`:`<c:strRef><c:f>${ref(g.cat)}</c:f>${sc(cv.map(x=>x??''))}</c:strRef>`}</c:cat>`+
          `<c:val><c:numRef><c:f>${ref(s.col)}</c:f>${nc(rng.map(r=>val(r,s.col)),'General')}</c:numRef></c:val>${bar?'':'<c:smooth val="0"/>'}</c:ser>`).join('');
        const cat=g.dates?`<c:dateAx><c:axId val="1001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="dd/mm" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:crossAx val="1002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblOffset val="100"/><c:baseTimeUnit val="days"/></c:dateAx>`
          :`<c:catAx><c:axId val="1001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:crossAx val="1002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
        const vax=`<c:valAx><c:axId val="1002"/><c:scaling><c:orientation val="minMax"/>${isFinite(g.min)?`<c:min val="${g.min}"/>`:''}</c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="D9DEEA"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="1001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`;
        const plot=bar?`<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="80"/><c:axId val="1001"/><c:axId val="1002"/></c:barChart>`
          :`<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}<c:marker val="1"/><c:axId val="1001"/><c:axId val="1002"/></c:lineChart>`;
        return XH+`<c:chartSpace xmlns:c="${NC}" xmlns:a="${NA}" xmlns:r="${NR}"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="fr-FR" sz="1200" b="1"/><a:t>${xe(g.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}${cat}${vax}</c:plotArea>`+
          (g.series.length>1?'<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>':'')+`<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`});
      SH.push({name:nm,xml,charts:ch,at:charts.map(g=>g.at),filter:fr?`${q}!$A$${o.filter}:$${colL(last-1)}$${rows.length}`:''});return nm},
    blob(){const F=[],CT=[];let nd=0,nc=0;
      SH.forEach((s,i)=>{F.push([`xl/worksheets/sheet${i+1}.xml`,s.xml]);CT.push([`/xl/worksheets/sheet${i+1}.xml`,'spreadsheetml.worksheet']);if(!s.charts.length)return;nd++;
        F.push([`xl/worksheets/_rels/sheet${i+1}.xml.rels`,xrels([['drawing',`../drawings/drawing${nd}.xml`]])]);
        F.push([`xl/drawings/drawing${nd}.xml`,XH+`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="${NA}">`+s.at.map((p,k)=>`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${p[0]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p[1]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${p[2]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p[3]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>`+
          `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k+2}" name="Graphique ${k+1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${NC}"><c:chart xmlns:c="${NC}" xmlns:r="${NR}" r:id="rId${k+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join('')+`</xdr:wsDr>`]);
        CT.push([`/xl/drawings/drawing${nd}.xml`,'drawing']);F.push([`xl/drawings/_rels/drawing${nd}.xml.rels`,xrels(s.charts.map((c,k)=>['chart',`../charts/chart${nc+k+1}.xml`]))]);
        s.charts.forEach(c=>{nc++;F.push([`xl/charts/chart${nc}.xml`,c]);CT.push([`/xl/charts/chart${nc}.xml`,'drawingml.chart'])})});
      const flt=SH.map((s,i)=>s.filter?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${s.filter}</definedName>`:'').join('');
      F.unshift(['[Content_Types].xml',XH+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`+
          CT.map(c=>`<Override PartName="${c[0]}" ContentType="application/vnd.openxmlformats-officedocument.${c[1]}+xml"/>`).join('')+`</Types>`],
        ['_rels/.rels',xrels([['officeDocument','xl/workbook.xml']])],
        ['xl/workbook.xml',XH+`<workbook xmlns="${NM}" xmlns:r="${NR}"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="16000" windowHeight="9000"/></bookViews><sheets>${SH.map((s,i)=>`<sheet name="${xe(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${flt?`<definedNames>${flt}</definedNames>`:''}</workbook>`],
        ['xl/_rels/workbook.xml.rels',xrels(SH.map((s,i)=>['worksheet',`worksheets/sheet${i+1}.xml`]).concat([['styles','styles.xml']]))],['xl/styles.xml',XSTYLES]);
      return zipBlob(F,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}};
  return b}

/* ---------- Remise du fichier : téléchargement (ou partage sur iPhone) ---------- */
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function deliver(name,blob,msg){const say=m=>{if(typeof toast==='function')toast(m)};const f=new File([blob],name,{type:blob.type});
  if(ios&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:name});return}catch(e){if(e&&e.name==='AbortError')return}}
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);say(msg||'Fichier enregistré dans vos téléchargements')}
  catch(e){say('Enregistrement du fichier impossible sur cet appareil')}}
return{pdf,book,deliver,stamp,xdate,nf,frD,C}})();
