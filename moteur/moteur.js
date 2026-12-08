/* Moteur commun « JeuxLive » : transport, voyant de synchro, test final, exports.
   Partagé par tous les jeux en direct du projet (règle 30). Ne contient rien de propre à un jeu.
   © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* ---- transport ---- */
function mkId(){return 'bc'+Math.random().toString(36).slice(2,6).toUpperCase()}
function Host(code,onMsg){ // returns {send(to,msg),broadcast(msg)}
  const conns={};
  if(MOCK){const ch=new BroadcastChannel('bc-'+code);ch.onmessage=e=>{const m=e.data;if(m.to==='host'){conns[m.from]=1;onMsg(m.from,m.msg)}};
    return {send:(to,msg)=>ch.postMessage({to,msg}),broadcast:msg=>ch.postMessage({to:'*',msg}),ready:Promise.resolve()}}
  const peer=new Peer('BC-'+code);
  const ready=new Promise((ok,ko)=>{peer.on('open',ok);peer.on('error',ko)});
  peer.on('connection',c=>{c.on('open',()=>{conns[c.peer]=c});c.on('data',d=>onMsg(c.peer,d));c.on('close',()=>{onMsg(c.peer,{t:'bye'});delete conns[c.peer]})});
  return {send:(to,msg)=>conns[to]&&conns[to].send(msg),broadcast:msg=>Object.values(conns).forEach(c=>c.send(msg)),ready}
}
function Client(code,onMsg){
  const me='p'+Math.random().toString(36).slice(2,8);
  if(MOCK){const ch=new BroadcastChannel('bc-'+code);ch.onmessage=e=>{const m=e.data;if(m.to===me||m.to==='*')onMsg(m.msg)};
    return {send:msg=>ch.postMessage({to:'host',from:me,msg}),ready:Promise.resolve()}}
  const peer=new Peer();let c;
  const ready=new Promise((ok,ko)=>{peer.on('open',()=>{c=peer.connect('BC-'+code,{reliable:true});c.on('open',ok);c.on('data',onMsg);c.on('close',()=>onMsg({t:'lost'}))});peer.on('error',ko)});
  return {send:msg=>c&&c.open&&c.send(msg),ready}
}
function syncState(){
  if(!H||!G)return{k:'coupee',t:'■ COUPÉE'};
  const ids=G.order.filter(i=>!G.teams[i].off);
  if(!ids.length)return{k:'coupee',t:'■ COUPÉE · aucune équipe connectée'};
  const late=ids.filter(i=>Date.now()-(G.teams[i].seen||0)>12000);
  if(late.length)return{k:'secours',t:'▲ SECOURS · '+late.length+' équipe(s) muette(s)'};
  return{k:'ok',t:'● OK · '+ids.length+' équipe(s) synchronisée(s)'};
}
function syncColor(k){return k==='ok'?'#56B4E9':k==='secours'?'#F0E442':'#FF8A3D'}
function badge(){const s=syncState();return `<span class="chip" id="sync" style="font-weight:700;background:${syncColor(s.k)};color:#06122b">${s.t}</span>`}
function refreshSync(){const e=$('#sync');if(!e||!G||G.phase==='lobby')return;const s=syncState();e.textContent=s.t;e.style.background=syncColor(s.k)}
/* ---- test final (regle 33) : banque chargee par l'enseignant, jamais publiee ---- */
let BANK=null,TEST=null,SHOWTEST=false,TQ=null;
const TESTN=50,PASS=10,COPY='© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.';
const enc=new TextEncoder();
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function fmt(n){return Number(n).toFixed(1).replace('.',',')}
function drawTest(){
  const pool=BANK.questions.filter(q=>!q.masquee);
  const days=[...new Set(pool.map(q=>q.jour))].sort((a,b)=>a-b);
  const per=days.length>1?[TESTN/2,TESTN/2]:[TESTN];
  const out=[];
  days.forEach((d,k)=>{
    const want=per[k]||0,items=pool.filter(q=>q.jour===d);
    const th={};items.forEach(q=>{(th[q.theme]=th[q.theme]||[]).push(q)});
    const names=Object.keys(th),total=items.length;
    const exact=names.map(n=>want*th[n].length/total);
    const alloc=exact.map((x,j)=>Math.min(th[names[j]].length,Math.floor(x)));
    let rest=want-alloc.reduce((a,b)=>a+b,0);
    const ord=names.map((n,j)=>j).sort((a,b)=>(exact[b]%1)-(exact[a]%1));
    for(let pass=0;rest>0&&pass<100;pass++)for(const j of ord){if(rest>0&&alloc[j]<th[names[j]].length){alloc[j]++;rest--}}
    names.forEach((n,j)=>{out.push(...shuffle(th[n].slice()).slice(0,alloc[j]))});
  });
  return shuffle(out).slice(0,TESTN);
}
function loadBank(f){
  if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.questions)||!d.questions.length)throw 0;BANK=d;hostView()}catch(e){alert('Fichier de banque non valide.')}};
  r.readAsText(f);
}
function startTest(){
  if(!BANK)return;
  TEST={qs:drawTest().map(q=>({id:q.id,jour:q.jour,theme:q.theme,page:q.page,q:q.q,o:q.o,ok:q.ok,exp:q.exp,src:q.src})),players:{},exported:false,debut:new Date().toISOString()};
  saveTest();hostView();
}
function openTest(){if(!TEST||!H)return;TEST.opened=true;saveTest();H.broadcast({t:'test'});hostView()}
function saveTest(){try{localStorage.setItem('bc-test-'+(G?G.code:'x'),JSON.stringify(TEST))}catch(e){}}
function testScore(p){
  let b=0,m=0,s=0;
  TEST.qs.forEach((q,qi)=>{const a=p.rep[qi];if(a==null||a===4){s++;return}if(p.perm[qi][a]===q.ok)b++;else m++});
  return{b,m,s,note:Math.max(0,0.4*(b-m/3))};
}
/* ---- export : zip (sans compression) et xlsx minimaux, mis en forme ---- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function concat(parts){let n=0;parts.forEach(p=>n+=p.length);const o=new Uint8Array(n);let k=0;parts.forEach(p=>{o.set(p,k);k+=p.length});return o}
function zipStore(files){
  const parts=[],central=[];let off=0;
  for(const f of files){
    const nb=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length;
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,0,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nb.length,true);lh.setUint16(28,0,true);
    parts.push(new Uint8Array(lh.buffer),nb,f.data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,0,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
    central.push(new Uint8Array(ch.buffer),nb);
    off+=30+nb.length+sz;
  }
  let csize=0;central.forEach(p=>csize+=p.length);
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,csize,true);end.setUint32(16,off,true);
  return concat([...parts,...central,new Uint8Array(end.buffer)]);
}
function colName(i){let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
function xmlEsc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function sheetXml(sh,idx){
  const rows=sh.rows,nc=Math.max(...rows.map(r=>r.length),1);
  let x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"'+(idx===0?' tabSelected="1"':'')+'><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
  x+='<cols>'+sh.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols><sheetData>';
  rows.forEach((r,ri)=>{
    x+=`<row r="${ri+1}">`;
    r.forEach((v,ci)=>{
      const ref=colName(ci)+(ri+1),st=ri===0?1:((sh.dec||[]).includes(ci)&&typeof v==='number'?2:0);
      if(v===null||v===undefined||v==='')x+=`<c r="${ref}" s="${st}"/>`;
      else if(typeof v==='number')x+=`<c r="${ref}" s="${st}"><v>${v}</v></c>`;
      else x+=`<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
    });
    x+='</row>';
  });
  x+='</sheetData>';
  if(sh.filter&&rows.length>2)x+=`<autoFilter ref="A1:${colName(nc-1)}${rows.length-1}"/>`;
  return x+'</worksheet>';
}
function xlsxBuild(sheets){
  const H0='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const files=[];
  files.push({name:'[Content_Types].xml',data:enc.encode(H0+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>')});
  files.push({name:'_rels/.rels',data:enc.encode(H0+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')});
  files.push({name:'xl/workbook.xml',data:enc.encode(H0+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${xmlEsc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets><definedNames>'+sheets.map((s,i)=>s.filter?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xmlEsc(s.name)}'!$A$1:$${colName(Math.max(...s.rows.map(r=>r.length))-1)}$${s.rows.length-1}</definedName>`:'').join('')+'</definedNames></workbook>')});
  files.push({name:'xl/_rels/workbook.xml.rels',data:enc.encode(H0+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`)});
  files.push({name:'xl/styles.xml',data:enc.encode(H0+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>')});
  sheets.forEach((s,i)=>files.push({name:`xl/worksheets/sheet${i+1}.xml`,data:enc.encode(sheetXml(s,i))}));
  return zipStore(files);
}
function exportTest(){
  if(!TEST)return;
  const day=new Date().toISOString().slice(0,10),ids=Object.keys(TEST.players);
  const fin=ids.filter(i=>TEST.players[i].fin).map(i=>({id:i,p:TEST.players[i],r:testScore(TEST.players[i])}));
  const ok=fin.filter(x=>x.r.note>=PASS).length,notes=fin.map(x=>x.r.note).sort((a,b)=>a-b);
  const moy=notes.length?notes.reduce((a,b)=>a+b,0)/notes.length:0;
  const med=notes.length?(notes.length%2?notes[(notes.length-1)/2]:(notes[notes.length/2-1]+notes[notes.length/2])/2):0;
  const synth=[['Indicateur','Valeur'],['Jeu','24 · Briser la chaîne'],['Test final','Tirage de '+TEST.qs.length+' questions'],['Étudiants inscrits',ids.length],['Tests validés',fin.length],['Moyenne /20',Math.round(moy*10)/10],['Médiane /20',Math.round(med*10)/10],['Réussite (≥ 10/20)',ok+' '+(ok>=0?'':'')],['Seuil de réussite','10/20'],['Date d’export',day],[COPY]];
  synth[7]=['Réussite (≥ 10/20)',fin.length?ok+' sur '+fin.length+' · '+'✓ '+ok+' réussi(s) / ✗ '+(fin.length-ok)+' non réussi(s)':'—'];
  const sortedF=fin.slice().sort((a,b)=>b.r.note-a.r.note);
  const classRows=[['Rang','Équipe','Nom','Prénom','Note /20','Résultat','Bonnes','Mauvaises','Sans réponse']];
  sortedF.forEach((x,k)=>classRows.push([k+1,x.p.equipe,x.p.eleve,x.p.prenom,Math.round(x.r.note*10)/10,x.r.note>=PASS?'✓ Réussi':'✗ Non réussi',x.r.b,x.r.m,x.r.s]));
  ids.filter(i=>!TEST.players[i].fin).forEach(i=>{const p=TEST.players[i];classRows.push(['—',p.equipe,p.eleve,p.prenom,'','● en cours'])});
  classRows.push([]);classRows.push([COPY]);
  const files=[{name:'24_01_synthese.xlsx',data:xlsxBuild([{name:'Synthèse',rows:synth,widths:[30,60],dec:[1],filter:false}])},
    {name:'24_02_classement.xlsx',data:xlsxBuild([{name:'Classement',rows:classRows,widths:[8,18,20,18,11,16,10,11,13],dec:[4],filter:true}])}];
  fin.concat(ids.filter(i=>!TEST.players[i].fin).map(i=>({id:i,p:TEST.players[i],r:testScore(TEST.players[i]),draft:1}))).forEach((x,k)=>{
    const p=x.p,rows=[['N°','Identifiant','Thème','Page','Question','Réponse donnée','Bonne réponse','Résultat']];
    TEST.qs.forEach((q,qi)=>{
      const a=p.rep[qi];let donnee,res;
      if(a==null){donnee='— aucune réponse';res='– Sans réponse'}
      else if(a===4){donnee='Je ne sais pas';res='– Je ne sais pas (0 point)'}
      else{donnee=(a+1)+'. '+q.o[p.perm[qi][a]];res=p.perm[qi][a]===q.ok?'✓ Bonne':'✗ Mauvaise'}
      rows.push([qi+1,q.id,q.theme,q.page,q.q,donnee,q.o[q.ok],res]);
    });
    rows.push([]);
    rows.push(['Note /20','','','','','','',x.draft?'● en cours':(Math.round(x.r.note*10)/10)]);
    rows.push([COPY]);
    const nom=(p.eleve+'_'+p.prenom).replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'')||('eleve'+(k+1));
    files.push({name:`24_03_detail_${String(k+1).padStart(2,'0')}_${nom}.xlsx`,data:xlsxBuild([{name:'Détail',rows,widths:[6,10,22,8,60,40,40,24],dec:[],filter:true}])});
  });
  const zip=zipStore(files);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([zip],{type:'application/zip'}));
  a.download=`24_test-final_briser-la-chaine_${day}.zip`;
  document.body.appendChild(a);a.click();a.remove();
  TEST.exported=true;saveTest();hostView();
}
