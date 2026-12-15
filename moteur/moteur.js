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
function exportTest(){
  if(!TEST)return;
  // Numéro et titre du jeu : configuration du jeu (CONFIG_JEU), jamais écrits en dur dans le moteur (règle 34).
  const cfg=Object.assign({numero:'',titre:'',seuil:PASS,date:new Date().toISOString().slice(0,10)},(typeof CONFIG_JEU!=='undefined'&&CONFIG_JEU)||{});
  const joueurs=Object.keys(TEST.players).map(i=>Object.assign({id:i},TEST.players[i]));
  const r=JeuxLiveExport.exporterTestFinal(cfg,{qs:TEST.qs,joueurs,score:testScore});
  const zip=JeuxLiveExport.zipStore(r.fichiers);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([zip],{type:'application/zip'}));
  a.download=r.nomZip;
  document.body.appendChild(a);a.click();a.remove();
  TEST.exported=true;saveTest();hostView();
}
