'use strict';
/* ---------- online: peer to peer, the room creator runs the game ---------- */
// shortcut: no lag compensation or TURN relay; add them if friends on far or strict networks struggle
const PEER_SRC='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',ROOM='rally-tt-';
const status=(t,busy)=>{const e=$('#netStatus');e.textContent=t;e.classList.toggle('busy',!!busy);$('#bHost').disabled=!!busy;codeSync(busy)};
const codeSync=busy=>$('#bJoin').disabled=!!busy||$('#code').value.trim().length!==5;
// no code: the create/join view; with a code: the hosted room
function netView(code){
 $('#netHome').hidden=!!code;$('#netRoom').hidden=!code;
 if(code){$('#roomCode').textContent=code;$('#invite').value=location.href.split('#')[0]+'#room='+code}
}
const copyText=(b,text,field)=>(navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(
 ()=>{b.classList.add('done');if(b.textContent)b.textContent='Copied';setTimeout(()=>{b.classList.remove('done');if(b.textContent)b.textContent='Copy'},1500)},
 ()=>{field.select?field.select():getSelection().selectAllChildren(field)});
const loadPeer=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src=PEER_SRC;e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)});
const newCode=()=>Array.from({length:5},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*31|0]).join('');
const offline='Could not reach the matchmaking server. Online play does not work inside the Claude preview. Open the hosted web page.';
async function online(role){
 const code=role==='host'?newCode():$('#code').value.trim().toUpperCase();
 if(!/^[A-Z0-9]{5}$/.test(code))return status('A room code is 5 letters or numbers.');
 leave();if(cfg.sound)audio();status(role==='host'?'Creating your room...':'Connecting...',true);
 const me=pend={role,conn:null,peer:null,n:0,ev:[],in:{x:0,z:-1.65,shot:0},seen:Date.now(),hit:'',ranked:role==='host'&&$('#ranked').checked};
 const fail=t=>{if(pend===me||net===me){leave();status(t)}};
 try{await loadPeer()}catch(e){return fail(offline)}
 if(pend!==me)return;
 const ice=await fetch('/api/ice',{signal:AbortSignal.timeout(3000)}).then(r=>r.json()).catch(()=>[]);
 if(pend!==me)return;
 const opts=Array.isArray(ice)&&ice.length?{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},...ice]}}:undefined;
 const peer=me.peer=role==='host'?new Peer(ROOM+code,opts):new Peer(opts);
 const wait=setTimeout(()=>{if(!me.conn)fail(role==='host'&&peer.open?'':offline)},15000);
 const ready=c=>{me.conn=c;c.on('data',m=>{if(net===me)netData(m)});c.on('close',()=>{if(net===me)drop('The other player left.')});clearTimeout(wait);net=me;pend=null;begin()};
 peer.on('error',e=>fail(e.type==='peer-unavailable'?'No room with that code.':offline));
 peer.on('open',()=>{
  if(pend!==me)return;
  if(role==='host'){clearTimeout(wait);status('');netView(code)}
  else{const c=peer.connect(ROOM+code,{reliable:true});c.on('open',()=>{if(pend===me)ready(c)})}
 });
 if(role==='host')peer.on('connection',c=>c.on('open',()=>{if(pend!==me)return c.close();ready(c)}));
}
function leave(){
 const n=net||pend;net=pend=null;
 if(!n)return;
 netView();
 try{n.peer&&n.peer.destroy()}catch(e){}
 if(kept){Object.assign(cfg,kept);kept=null}
 lockFair(false);status('');
}
function drop(t){quit();options();tabs('net');status(t)}
function lockFair(on){
 for(const e of document.querySelectorAll('.seg[data-key=speed] button,.seg[data-key=assist] button,#sens'))e.disabled=on;
 $('#fair').hidden=!on;
}
// the host asks the server for a match ticket and shares it; only these two can report the result
function rankStart(){
 const n=net;if(!n||n.role!=='host'||!n.ranked)return;
 getJSON('/api/rank?start=1').then(r=>{if(net!==n)return;n.ticket=r.ticket;send({t:'rank',ticket:r.ticket});tag('Ranked match')}).catch(()=>tag('Ranked is not available: not counted'));
}
function begin(){
 kept=Object.fromEntries(['mode','level','speed','assist','sens','points','best'].map(k=>[k,cfg[k]]));cfg.mode=0;cfg.speed=1;cfg.assist=0;cfg.sens=1;if(net.ranked){cfg.points=11;cfg.best=3}lockFair(true);net.seen=Date.now();
 netView();status('');$('#menu').hidden=true;newMatch(false);mode='play';document.activeElement&&document.activeElement.blur();
 tag(net.role==='host'?'Friend joined':'Connected');rankStart();
}
setInterval(()=>{if(net&&net.conn){send({t:'hb',at:performance.now()});if(Date.now()-net.seen>8000)drop('Connection lost.')}},1000);
const nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
function snapshot(){
 const b=ball,p=pads;
 send({t:'s',b:[...b.p.toArray(),...b.v.toArray(),...b.w.toArray()],a:p[0].p.toArray(),c:p[1].p.toArray(),sw:[p[0].swing,p[1].swing],
  n:[...score,...games,server,hitter,legal,rally,lastSpeed,lastSpin,toss===null?-1:toss,+isServe,cfg.level,cfg.speed,cfg.assist,cfg.points,cfg.best,firstServer,ball.soft||1],st:state,ev:net.ev});
 net.ev=[];
}
function netData(m){
 if(!m||typeof m!=='object')return;
 net.seen=Date.now();
 if(m.t==='hb'){if(Number.isFinite(m.at))send({t:'hb2',at:m.at});return}
 if(m.t==='hb2'){if(Number.isFinite(m.at))net.rtt=clamp((performance.now()-m.at)/1000,0,.25);return}
 if(net.role==='host'){
  if(m.t==='i'&&nums([m.x,m.z,m.shot],3))net.in={x:clamp(-m.x,-1.15,1.15),z:-clamp(m.z,.7,2.2),shot:Math.sign(m.shot)}; // their end of the table is mirrored
  else if(m.t==='serve'&&server===1&&state==='serve')serve();
  else if(m.t==='again'&&mode==='end')offered();
  return;
 }
 if(m.t==='s')applySnapshot(m);
 else if(m.t==='rank'&&typeof m.ticket==='string'){net.ticket=m.ticket;tag('Ranked match')}
 else if(m.t==='again'&&mode==='end')offered();
 else if(m.t==='new'){net.mine=net.theirs=false;mode='menu';$('#menu').hidden=true;newMatch(false);mode='play'}
 else if(m.t==='end'&&nums(m.g,2)&&nums([m.w,m.rally,m.spd],3)&&m.tally){
  events(m.ev);games=[m.g[1],m.g[0]];longest=m.rally;fastest=m.spd;
  for(const k of Object.keys(tally)){const a=m.tally[k];if(nums(a,2))tally[k]=[a[1],a[0]]}
  state='end';hud();endMatch(m.w?0:1);
 }
}
// the friend asked for a rematch: start if this side already did, else offer it
function offered(){
 net.theirs=true;
 if(net.mine){if(net.role==='host')start();return}
 $('#sub').textContent='Your friend wants a rematch.';$('#bGo').textContent='Accept rematch';
}
// play back what happened on the host, seen from this end
function events(list){
 if(!Array.isArray(list))return;
 for(const [k,a,b] of list){
  if(k==='c'&&Number.isFinite(b)){sfx(a,1,b,ball.p.x);if(a==='table')puff()}
  else if(k==='s')say(String(a),String(b||''));
  else if(k==='g')tag(String(a));
  else if(k==='p'){sfx(a?'win':'lose');if(a&&cfg.fx)burst(ball.p,24,{spread:.8,up:1.6,life:1.4})}
 }
}
// the guest sits at +z on its own screen: swap the players and turn the table half way round
function applySnapshot(m){
 if(!nums(m.b,9)||!nums(m.a,3)||!nums(m.c,3)||!nums(m.sw,2)||!nums(m.n,19))return;
 const [x,y,z,vx,vy,vz,wx,wy,wz]=m.b,[s0,s1,g0,g1,sv,hit,lg,ra,spd,spin,ts,isv,level,speed,assist,pts,best,first,soft]=m.n;
 const now={p:V(-x,y,-z),v:V(-vx,vy,-vz),w:V(-wx,wy,-wz),soft};
 if(m.st==='play')for(let t=(net.rtt||0)*clamp(speed,.5,1);t>=DT;t-=DT)step(now,DT);
 if(state===m.st&&ball.p.distanceToSquared(now.p)<.09)ball.p.lerp(now.p,.35);else ball.p.copy(now.p);ball.v.copy(now.v);ball.w.copy(now.w);ball.soft=soft;
 const scored=score[0]!==s1||score[1]!==s0||games[0]!==g1||games[1]!==g0||server!==1-sv||state!==m.st;
 score=[s1,s0];games=[g1,g0];server=1-sv;hitter=1-hit;legal=lg;rally=ra;lastSpeed=spd;lastSpin=spin;toss=ts<0?null:ts;isServe=!!isv;firstServer=1-first;
 Object.assign(cfg,{level:LEVELS[level]?level:1,speed:clamp(speed,.5,1),assist,points:pts,best});
 pads[1].goal.set(-m.a[0],m.a[1],-m.a[2]);pads[1].swing=m.sw[0];pads[0].swing=m.sw[1];
 const was=state;state=['serve','play','over'].includes(m.st)?m.st:'over';
 if(state==='serve'&&was!=='serve'){trailClear();if(server===0)$('#hint').textContent=coarse?'Tap to serve.':'Click or press Space to serve.'}
 if(state!=='serve')$('#hint').textContent='';
 const key=state+rally+hitter;
 if(key!==net.hit){net.hit=key;help=landing=null;
  if(state==='play'){const r=fly(ball,isServe?2:1);landing=r.out?null:r;if(hitter===1)help=aiPlan(0,true)}}
 events(m.ev);if(scored)hud();stats();
}
function guestUpdate(dt){
 movePads(dt);
 if(state==='play')step(ball,dt);
 if(++net.n%4===0)send({t:'i',x:pads[0].goal.x,z:pads[0].goal.z,shot:shotNow()});
}
$('#bHost').onclick=()=>online('host');$('#bJoin').onclick=()=>online('guest');
$('#bCancel').onclick=()=>leave();
$('#bCopy').onclick=e=>copyText(e.currentTarget,$('#invite').value,$('#invite'));
$('#bCopyCode').onclick=e=>copyText(e.currentTarget,$('#roomCode').textContent,$('#roomCode'));
$('#invite').addEventListener('keydown',e=>e.stopPropagation()); // keep Ctrl+C away from the game keys
$('#code').addEventListener('input',()=>codeSync());
// a pasted invite link becomes its code (maxlength would cut it to "https")
$('#code').addEventListener('paste',e=>{const m=e.clipboardData.getData('text').match(/room=([A-Za-z0-9]{5})/);if(m){e.preventDefault();$('#code').value=m[1].toUpperCase();codeSync()}});
$('#code').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')online('guest')});

