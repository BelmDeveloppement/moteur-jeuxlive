/* Transport commun des jeux en direct (règles 30 et 41).
   Relais Cloudflare en voie principale, ntfy en secours seulement.
   Dépend, côté jeu, des constantes MOCK (test local), WS (adresse du relais),
   NTFY (adresse de secours) et rid() (identifiant aléatoire), définies par le jeu
   avant le chargement de ce fichier. Copie verbatim du jeu 24 (commit 14e077c),
   sans changement de comportement.
   © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
*/
/* ================= Bus : relais Cloudflare (voie principale), ntfy en secours seulement ================= */
function Bus(room,onstat){
  const b={room,ws:null,up:false,subs:{},seen:new Set(),fails:0,sig:0,es:{},esOk:false,acks:{},ntfyAt:0,dead:false,onup:[]};
  const stat=()=>{try{onstat&&onstat()}catch(e){}};
  b.state=()=>MOCK||b.up?'ok':(b.esOk?'sec':'off');
  const deliver=(t,o,ts)=>{if(o&&o._u){if(b.seen.has(o._u))return;b.seen.add(o._u);if(b.seen.size>5000)b.seen.clear()}b.sig=Date.now();const s=b.subs[t];if(s)s.cb(o,ts)};
  function closeES(){Object.values(b.es).forEach(e=>{try{e.close()}catch(x){}});b.es={};b.esOk=false}
  function openES(){if(b.up||MOCK||b.dead)return;Object.keys(b.subs).forEach(t=>{if(b.es[t])return;
    const es=new EventSource(NTFY+'/'+t+'/sse?since='+(b.subs[t].nlast||'10m'));
    es.onopen=()=>{b.esOk=true;stat()};es.onerror=()=>{b.esOk=false;stat()};
    es.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.event&&m.event!=='message')return;if(m.id)b.subs[t].nlast=m.id;let o;try{o=JSON.parse(m.message)}catch(x){return}deliver(t,o,(m.time||0)*1000)};
    b.es[t]=es})}
  b.open=()=>{
    if(MOCK||b.dead||b.ws)return;
    let w;try{w=new WebSocket(WS+'?room='+encodeURIComponent(room))}catch(e){return setTimeout(b.open,3000)}
    b.ws=w;let ping=null,closed=false;
    w.onopen=()=>{b.up=true;b.fails=0;b.sig=Date.now();closeES();Object.keys(b.subs).forEach(t=>w.send(JSON.stringify({a:'sub',t,since:b.subs[t].last||0})));
      ping=setInterval(()=>{try{w.send('ping')}catch(e){}},25000);const q=b.onup.slice();q.forEach(f=>{try{f()}catch(e){}});stat()};
    w.onmessage=e=>{if(e.data==='pong'){b.sig=Date.now();return}let m;try{m=JSON.parse(e.data)}catch(x){return}
      if(m.a==='ack'){const k=b.acks[m.u];if(k){clearTimeout(k.t);delete b.acks[m.u];if(m.n===0)k.fb()}return}
      if(m.a!=='msg')return;const s=b.subs[m.t];if(!s)return;s.last=m.id;let o;try{o=JSON.parse(m.m)}catch(x){return}deliver(m.t,o,m.ts)};
    const end=()=>{if(closed)return;closed=true;clearInterval(ping);b.ws=null;b.up=false;b.fails++;stat();setTimeout(()=>{if(!b.up)openES()},4000);setTimeout(b.open,Math.min(15000,1000*Math.pow(2,Math.min(b.fails,4))))};
    w.onclose=end;w.onerror=end};
  if(MOCK){b.ch=new BroadcastChannel('qz-'+room);b.ch.onmessage=e=>{const m=e.data;let o;try{o=JSON.parse(m.m)}catch(x){return}deliver(m.t,o,Date.now())}}
  b.sub=(t,cb)=>{b.subs[t]={last:0,cb};if(b.up)b.ws.send(JSON.stringify({a:'sub',t,since:0}));else if(!MOCK){b.open();if(b.fails>0)openES()}};
  b.pub=(t,obj)=>{obj._u=rid();const body=JSON.stringify(obj);
    const post=()=>fetch(NTFY+'/'+t,{method:'POST',body}).catch(()=>{});
    const fb=()=>{const n=Date.now();if(n-b.ntfyAt<20000)return;b.ntfyAt=n;post()};  // ntfy ménagé : au plus 1 envoi / 20 s si le relais est joignable
    if(MOCK){b.ch.postMessage({t,m:body});return}
    if(b.up){const k={fb};k.t=setTimeout(()=>{delete b.acks[obj._u];fb()},2500);b.acks[obj._u]=k;try{b.ws.send(JSON.stringify({a:'pub',t,m:body,u:obj._u}));return}catch(e){clearTimeout(k.t);delete b.acks[obj._u]}}
    post()};
  b.resync=()=>{Object.keys(b.subs).forEach(t=>{b.subs[t].last=0;b.subs[t].nlast=null});
    if(MOCK)return;if(b.ws){try{b.ws.close()}catch(e){}}else b.open();closeES();setTimeout(()=>{if(!b.up)openES()},4000)};
  b.close=()=>{b.dead=true;try{b.ws&&b.ws.close()}catch(e){}closeES()};
  return b}
