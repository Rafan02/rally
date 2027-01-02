'use strict';
/* ---------- interface ---------- */
const coarse=matchMedia('(pointer: coarse)').matches;
function say(t,s=''){const m=$('#msg');
 const p=s.match(/^(Match|Game) point\.? ?(.*)/); // the stakes are the headline, who scored goes under it
 if(p){s=t+(p[2]?'. '+p[2]:'');t=p[1]+' point'}
 if(t)m.classList.toggle('big',!!p||/^Game (won|lost)$/.test(t));
 m.textContent=t;if(t&&s){const e=document.createElement('small');e.textContent=s;m.append(e)}m.classList.toggle('on',!!t)}
let tagTimer;
function tag(t){const e=$('#tag');e.textContent=t;e.classList.add('on');clearTimeout(tagTimer);tagTimer=setTimeout(()=>e.classList.remove('on'),700)}
// each lesson has its own card, art and motion
const CARDS=[['Serve','Click, tap or press Space.'],['Aim','Sweep sideways as you hit to land in the ring.'],['Loop','Blue ball. Swing forward, or hold left button or Z.'],['Chop','Red ball. Pull back, or hold right button or X.']];
function lessonCard(result){
 const e=$('#lesson'),on=!demo&&cfg.mode===3&&state!=='end';e.hidden=!on;if(!on){e.dataset.l='';return}
 const [t,p]=CARDS[lesson.i];
 if(e.dataset.l!==String(lesson.i)){e.dataset.l=lesson.i;e.querySelector('h2').textContent=t;e.querySelector('p').textContent=p}
 e.querySelectorAll('.dots i').forEach((d,i)=>d.classList.toggle('on',i<lesson.n));
 if(result!==undefined){e.classList.remove('good','bad');void e.offsetWidth;e.classList.add(result?'good':'bad')}
}
function hud(){
 const m=demo?0:cfg.mode;
 lessonCard();
 [0,1].forEach(i=>{const r=$('#r'+i);r.classList.toggle('serving',server===i);const pts=r.querySelector('.pts'),val=String(m===2?(i?target.balls:target.score):score[i]);
  if(pts.textContent!==val){pts.textContent=val;pts.classList.remove('pop');void pts.offsetWidth;pts.classList.add('pop')}r.querySelector('.games').textContent=m?'':games[i]});
 $('#r1').hidden=$('#r0').hidden=m===1||m===3;
 $('#cpuName').textContent=m===2?'BALLS LEFT':cup!==null?foe().toUpperCase():foe();
 $('#info').textContent=m===3?`${DRILLS[lesson.i][0]} lesson, ${lesson.n} of 3`:m===2?'Targets':m===1?'Practice':`Game ${Math.min(games[0]+games[1]+1,cfg.best)} of ${cfg.best}, to ${cfg.points}`;
 const mo=$('#momentum');mo.hidden=!(m===0&&points.length);
 mo.textContent='';
 if(m===0)for(const w of points.slice(-14)){const i=document.createElement('i');if(w)i.className='cpu';mo.append(i)}
}
function stats(){
 $('#tSpeed').textContent=Math.round(lastSpeed);
 $('#tSpin').textContent=Math.round(Math.abs(lastSpin)/6.283);
 $('#tSpinL').textContent=(lastSpin>30?'topspin':lastSpin<-30?'backspin':'spin')+' rps';
 $('#tRally').textContent=rally;
}
function newMatch(isDemo){
 endParty();clearTimeout(hiTimer);best={n:0,tape:null};bestShot=lastPoint=null;rally=0;tape=[];demo=isDemo;brk=null;lesson={i:0,n:0};points=[];tape=[];replay=null;keys.clear();tally={winners:[0,0],errors:[0,0],aces:[0,0],onServe:[0,0],smash:[0,0],net:[0,0],out:[0,0],loops:[0,0],chops:[0,0]};target.balls=15;target.score=0;score=[0,0];games=[0,0];firstServer=0;longest=0;fastest=0;paused=false;lastSpeed=lastSpin=0;
 pads[0].goal.set(0,.95,1.65);pads.forEach(p=>{p.iv.set(0,0,0);p.flick=0;p.last.copy(p.goal)});say('');$('#hint').textContent='';
 $('#board').hidden=$('#tele').hidden=$('#tools').hidden=isDemo;$('#shots').hidden=isDemo||!coarse;
 resetBall();stats();
}
function tabs(t){
 for(const b of document.querySelectorAll('.tabs button')){const on=b.dataset.tab===t;b.setAttribute('aria-selected',on);$('#p-'+b.dataset.tab).hidden=!on}
 if(t==='rec'){records();club()}
 $('#bGo').hidden=t==='net'&&mode==='menu';
}
function list(el,rows){el.textContent='';for(const [k,v] of rows){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;el.append(a,b)}}
function records(){list($('#records'),[['Matches won',rec.wins+' of '+rec.matches],['Longest rally',rec.rally+' shots'],['Fastest ball',rec.speed+' km/h'],['Targets best',rec.target+' points'],['Daily streak',(rec.day>=dayOf(Date.now()-864e5)?rec.streak:0)+' days'],
 ...ACH.map(([id,name,how])=>[name,has(id)?'Done':how])])}
function screen(title,sub,go,opts){
 $('#menu').hidden=false;$('#title').textContent=title;$('#menu').classList.remove('ended','won','lost','cupwin','cupchamp','cupout');$('#menu').classList.toggle('paused',mode==='pause'||mode==='break');$('#sub').textContent=sub;$('#bGo').textContent=go;$('#bRally').hidden=$('#bShot').hidden=true;
 $('.tabs [data-tab=play]').hidden=$('.tabs [data-tab=net]').hidden=!opts;$('#bQuit').hidden=opts;$('#bQuit').textContent=net?'Leave match':'Quit to menu';$('#hint').textContent='';$('#summary').textContent='';
 tabs(opts?'play':'set');
 if(mode==='end')for(const b of document.querySelectorAll('.panel[id^=p-]'))b.hidden=true;
 document.querySelector('.tabs').hidden=mode==='end';
}
const intro=$('#sub').textContent;
let mode='menu';
function start(){
 if(cfg.sound)audio();
 if(pend)leave();
 if(net&&mode==='end'){
  net.mine=true;send({t:'again'});
  if(net.role==='guest'||!net.theirs){$('#sub').textContent=net.theirs?'Starting the rematch.':'Rematch offered. Waiting for your friend.';return}
  net.mine=net.theirs=false;send({t:'new'});rankStart();
 }
 if(mode==='end'&&cup!==null)return startCup(cupWon&&cup<CUP.length-1?cup+1:0);
 if(mode==='end'&&daily)return startDaily();
 if(mode==='break'){paused=false;$('#menu').hidden=true;$('#shots').hidden=!coarse;mode='play';resetBall();return}
 jumped=true;
 if(mode==='pause'){paused=false;$('#menu').hidden=true;$('#shots').hidden=!coarse;if(state==='serve'&&server===0)$('#hint').textContent=coarse?'Tap to serve.':'Click or press Space to serve.'}
 else{$('#menu').hidden=true;newMatch(false)}
 mode='play';document.activeElement&&document.activeElement.blur();
}
function pause(){if(mode!=='play')return;if(replay)endReplay();mode='pause';paused=!net;hush(!net);keys.clear();shot={mouse:0,key:0,touch:0};$('#shots').hidden=true;screen(net?'Menu':'Paused',cfg.mode===0?`Games ${games[0]} : ${games[1]}, points ${score[0]} : ${score[1]}`:cfg.mode===2?`${target.score} points, ${target.balls} balls left`:cfg.mode===3?'Lessons':'Practice','Resume',false)}
function endMatch(w){
 mode='end';say('');$('#tools').hidden=$('#shots').hidden=true;
 if(!net){rec.matches++;if(!w)rec.wins++;saveRec()}
 else{reportRank(!w);if(net.role==='host'){send({t:'end',w,g:games,rally:longest,spd:fastest,tally,ev:net.ev});net.ev=[]}}
 cupWon=!w;
 if($('#vs'))$('#vs').className='';
 screen(cup===null?(w?'Defeat':'Victory'):w?'Knocked out':cup===CUP.length-1?'Champion':'Round won',`Games ${games[0]} : ${games[1]}. Longest rally ${longest} shots. Fastest ball ${Math.round(fastest)} km/h.`,cup===null||!w&&cup===CUP.length-1?'Play again':w?'Start again':'Next: '+CUP[cup+1][0],false);
 const pair=a=>a[0]+' : '+a[1];
 celebrate(!w);
 if(!w&&cup===CUP.length-1)party.champ=true;
 if(cup!==null)$('#menu').classList.add(w?'cupout':cup===CUP.length-1?'cupchamp':'cupwin');
 if(!net){if(!w){award('win');if(cup===CUP.length-1)award('champ')}hiTimer=setTimeout(offerClips,1500)}
 list($('#summary'),[['You : opponent',''],['Winners',pair(tally.winners)],['Errors',pair(tally.errors)],['Points won on serve',pair(tally.onServe)],['Aces',pair(tally.aces)],['Into the net',pair(tally.net)],['Hit out',pair(tally.out)],['Topspin shots',pair(tally.loops)],['Backspin shots',pair(tally.chops)],['Top smash',pair(tally.smash.map(v=>v?v+' km/h':'none'))]]);
}
function quit(){leave();endRun();if($('#vs'))$('#vs').className='';mode='menu';newMatch(true);screen('Rally',intro,'Play match',true);options()}
function soundIcon(){const b=$('#bSound');b.classList.toggle('muted',!cfg.sound);b.setAttribute('aria-label',cfg.sound?'Mute sound':'Turn sound on')}
function toggleSound(){cfg.sound^=1;audio();soundIcon();save()}
function nextCam(){cfg.cam=(cfg.cam+1)%CAMS.length;save()}
/* ---------- tournament, daily challenge, achievements, best-rally replay ---------- */
const CUP=[['Rafi',0,0],['Nadia',1,2],['Tanvir',1,1],['Meher',2,0]]; // name, level, style
const NAMES=['Liam','Sofia','Kenji','Amara','Lucas','Mei','Omar','Elena','Mateo','Priya','Noah','Yuki','Zara','Hugo','Ingrid','Diego','Aisha','Viktor','Chloe','Jun'];
const foe=()=>net?'FRIEND':cup!==null?CUP[cup][0]:LEVELS[cfg.level].name;
function draw4(){const pool=NAMES.filter(n=>!CUP.some(c=>c[0]===n));for(const c of CUP)c[0]=pool.splice(Math.random()*pool.length|0,1)[0]}
const ACH=[['win','First win','Win a match'],['rally20','Marathon','A 20-shot rally',4],['smash80','Cannon','An 80 km/h smash',5],['champ','Champion','Win the tournament',6],['streak3','Regular','Daily challenge 3 days running']];
let cup=null,cupWon=false,daily=false,best={n:0,tape:null},bestShot=null,lastPoint=null,hiTimer;
const dayOf=ms=>new Date(ms).toLocaleDateString('en-CA');
// the same 15 targets all day: a hash of the date and the ball number
const dayRand=(n,k)=>{const x=Math.sin(+dayOf(Date.now()).replace(/-/g,'')*.01+n*7.13+k*3.7)*43758.5453;return x-Math.floor(x)};
const has=id=>(rec.ach||[]).includes(id);
function award(id){
 if(demo||has(id))return;
 rec.ach=[...(rec.ach||[]),id];saveRec();tag('Unlocked: '+ACH.find(a=>a[0]===id)[1]);locks();
}
function locks(){
 for(const [id,,how,paddle] of ACH)if(paddle){const b=$(`.seg[data-key=paddle] [data-v="${paddle}"]`);b.disabled=!has(id);b.title=has(id)?'':'Locked: '+how}
 const a=ACH.find(a=>a[3]===cfg.paddle);if(a&&!has(a[0])){cfg.paddle=0;repaint();document.querySelectorAll('.seg[data-key=paddle] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='0'))}
}
// tournament and daily borrow the level and mode, then give them back
function endRun(){if(kept&&!net){Object.assign(cfg,kept);kept=null}cup=null;daily=false}
function run(set,i){
 if(pend)leave();if(cfg.sound)audio();endRun();
 kept={mode:cfg.mode,level:cfg.level,style:cfg.style};Object.assign(cfg,set);
 if(i===undefined)daily=true;else cup=i;
 $('#menu').hidden=true;newMatch(false);mode='play';document.activeElement&&document.activeElement.blur();
}
function versus(i){
 const v=$('#vs')||$('#app').appendChild(Object.assign(document.createElement('div'),{id:'vs'}));
 v.replaceChildren(...[['small',i===CUP.length-1?'The final':`Round ${i+1} of ${CUP.length}`],['i','You'],['b','VS'],['i',CUP[i][0]]].map(([t,s])=>Object.assign(document.createElement(t),{textContent:s})));
 v.className='';v.offsetWidth;v.className=i===CUP.length-1?'on final':'on'; // restart the animation
}
function startCup(i){if(!i)draw4();const [name,level,style]=CUP[i];run({mode:0,level,style},i);versus(i)}
let dailyTok;
function startDaily(){dailyTok=fetch('/api/scores?start=1').then(r=>r.json()).then(j=>j.token||'').catch(()=>'');run({mode:2,level:1,style:0});tag('Daily challenge')}
function dailyEnd(){
 const today=dayOf(Date.now());
 if(rec.day!==today){rec.streak=rec.day===dayOf(Date.now()-864e5)?rec.streak+1:1;rec.day=today;rec.dayBest=0;rec.dayTok=''}
 const top=target.score>rec.dayBest;rec.dayBest=Math.max(rec.dayBest,target.score);saveRec();
 screen('Done',`${target.score} points. Today's best: ${rec.dayBest}. Streak: ${rec.streak} day${rec.streak>1?'s':''}.`,'Try again',false);
 dailyTok.then(t=>{if(top){rec.dayTok=t;saveRec()}club(rec.dayBest)}); // the ticket belongs to the best run
 celebrate(top);if(rec.streak>=3)award('streak3');
}
// the longest exchange, and the fastest point you won outright
function keepBest(){
 const p=lastPoint;lastPoint=null;
 if(!p||demo||net||tape.length<31)return;
 const hits=tape.flatMap((x,i)=>x.e.includes('paddle')?[i]:[]);
 // a rally ends before the miss: drop the stroke that went out or into the net
 if(rally>best.n)best={n:rally,shots:p.winner?rally:rally-1,to:p.winner?tape.length-1:Math.min(tape.length-1,(hits.at(-1)??0)+4),tape:tape.slice()};
 const g=p.grade;
 if(g&&g.marks>=4&&(!bestShot||g.marks>bestShot.marks||g.marks===bestShot.marks&&g.speed>bestShot.speed))bestShot={...g,tape:tape.slice()};
}
function offerClips(){
 keepBest(); // take it now: the tape keeps rolling behind the result screen
 if(mode!=='end')return;
 $('#bRally').hidden=!(best.n>=4);$('#bShot').hidden=!bestShot;
}
function watch(shot){
 if(mode!=='end'||replay)return;
 endParty();tape=(shot?bestShot:best).tape;$('#menu').hidden=true;
 replay=shot?planReplay():{t:0,done:-1,to:best.to,moments:[]}; // the rally runs at full speed
 trailClear();say(shot?bestShot.name+' '+bestShot.marks+'/10':'Best rally',shot?(bestShot.speed?bestShot.speed+' km/h':'Your best shot'):best.shots+' shots');
}
async function club(score){
 const day=dayOf(Date.now()),post=score!==undefined&&cfg.name&&rec.dayTok,show=()=>$('#club').hidden=false;
 fetch(post?'/api/scores':'/api/scores?day='+day,post?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({day,name:cfg.name,score,token:rec.dayTok})}:undefined)
  .then(r=>r.ok?r.json():Promise.reject()).then(top=>{dailyRows($('#board10'),top);show()}).catch(()=>{});
 getJSON('/api/rank?key='+myKey()).then(r=>{rankRows($('#rank10'),r.top);tierKey($('#club .tierkey'));
  $('#myRank').textContent='';if(r.me!==null)$('#myRank').append(tierIcon(r.me),` You: ${TIERS[tierOf(r.me)][0]}, ${r.me}`);show()}).catch(()=>{});
}
// no accounts: this browser keeps a secret key, and the server knows you only by its hash
function myKey(){
 let k='';try{k=localStorage.getItem('rally-id')||''}catch(e){}
 if(!/^[0-9a-f]{32}$/.test(k)){k=myKey.k||(myKey.k=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''));try{localStorage.setItem('rally-id',k)}catch(e){}}
 return k;
}
function reportRank(won){
 const ticket=net&&net.ticket;if(!ticket)return;net.ticket=null;
 const key=myKey();
 fetch('/api/rank',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ticket,key,name:cfg.name||'',won})})
  // the rating changes once the other side has reported too
  .then(r=>r.ok?new Promise(f=>setTimeout(f,3000)):Promise.reject()).then(()=>getJSON('/api/rank?key='+key))
  .then(r=>{if(r.me!==null)tag(`Ranked: ${TIERS[tierOf(r.me)][0]} ${r.me}`)}).catch(()=>tag('Ranked result not saved'));
}
$('#nick').value=cfg.name||'';
$('#nick').addEventListener('keydown',e=>e.stopPropagation());
$('#nick').addEventListener('change',e=>{cfg.name=e.target.value.replace(/[^\p{L}\p{N} _-]/gu,'').trim();e.target.value=cfg.name;save();const today=rec.day===dayOf(Date.now());club(today?rec.dayBest:undefined)});
$('#bTour').onclick=()=>startCup(0);$('#bDaily').onclick=startDaily;
$('#bGo').onclick=start;$('#bQuit').onclick=quit;$('#bPause').onclick=pause;
$('#bCam').onclick=e=>{nextCam();e.target.blur()};$('#bSound').onclick=e=>{toggleSound();e.target.blur()};
soundIcon();locks();
{const e=$('#sens'),paint=()=>{$('#sensOut').textContent=Math.round(cfg.sens*100)+'%';e.style.setProperty('--fill',(cfg.sens-.5)/1.5*100+'%')};
 e.value=cfg.sens;e.oninput=()=>{cfg.sens=+e.value;save();paint()};paint()}
document.querySelectorAll('.seg').forEach(seg=>{
 const key=seg.dataset.key,paint=()=>seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===cfg[key]));
 seg.onclick=e=>{if(e.target.dataset.v===undefined)return;cfg[key]=+e.target.dataset.v;save();paint();options();if(key==='gfx'){scale=1;resize()}if(key==='vol')audio();if(key==='fps')$('#fps').hidden=!cfg.fps};paint();
});

// pointer: x places the paddle across, y moves it toward or away from the net
let lastTouch=null,moved=0,finger=null,jumped=true;
function aimAt(x,z){pads[0].goal.x=clamp(x,-1.15,1.15);pads[0].goal.z=clamp(z,.12,2.2)}
canvas.addEventListener('pointerenter',()=>jumped=true);
canvas.addEventListener('pointermove',e=>{
 if(mode!=='play'){jumped=true;return}
 const r=canvas.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top)/r.height;
 const flip=cfg.cam===2; // side view: left and right of screen follow the table's length
 if(e.pointerType==='touch'){
  if(!lastTouch||e.pointerId!==finger)return;
  const dx=(e.clientX-lastTouch[0])/r.width*2.6,dy=(e.clientY-lastTouch[1])/r.height*3;
  lastTouch=[e.clientX,e.clientY];moved+=Math.abs(dx)+Math.abs(dy);
  aimAt(pads[0].goal.x+(flip?dy:dx)*cfg.sens,pads[0].goal.z+(flip?-dx:dy)*cfg.sens);
 }else if(flip)aimAt((ny-.6)*3*cfg.sens,1.6-(nx-.7)*2.5*cfg.sens);
 else aimAt((nx-.5)*2.6*cfg.sens,1.65+(ny-.7)*2.2*cfg.sens);
 if(jumped&&e.pointerType!=='touch'){jumped=false;pads[0].last.copy(pads[0].goal)}
});
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'){if(lastTouch)return;finger=e.pointerId;lastTouch=[e.clientX,e.clientY];moved=0;canvas.setPointerCapture(e.pointerId);return}
 shot.mouse=e.button===2?-1:e.button?0:1;
 if(mode==='play'&&server===0&&e.button===0)serve();
});
canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&e.pointerId===finger){if(moved<.08&&mode==='play'&&server===0)serve();lastTouch=null}});
canvas.addEventListener('pointercancel',e=>{if(e.pointerId===finger)lastTouch=null});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointerup',e=>{if(e.pointerType!=='touch')shot.mouse=0});
for(const b of document.querySelectorAll('#shots button')){
 const set=on=>{shot.touch=on?+b.dataset.shot:0;b.classList.toggle('held',on)};
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);set(true)};b.onpointerup=b.onpointercancel=()=>set(false);
}
addEventListener('keyup',e=>{const k=/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();keys.delete(k);if((k==='z'||k==='x')&&shot.key===(k==='z'?1:-1))shot.key=0});
addEventListener('blur',()=>{keys.clear();shot={mouse:0,key:0,touch:0}});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.target.type==='range'&&/^(Arrow|Page|Home|End)/.test(e.key))return; // the slider keeps its keys
 const k=/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase(); // by position, so a non-English layout still works
 if(/^([pcmfrhzxwasd]|arrow\w+)$/.test(k)||(k===' '&&mode==='play'))e.preventDefault();
 if(e.repeat&&/^[pcmfr]$|^escape$/.test(k))return;
 if(k==='p'||k==='escape'){mode==='pause'?start():pause()}
 else if(k==='c')nextCam();
 else if(k==='h')help_();
 else if(k==='m')toggleSound();
 else if(k==='f')fullscreen();
 else if(k==='r')replay?endReplay():startReplay();
 else if(k==='z'||k==='x')shot.key=k==='z'?1:-1;
 else if(mode==='play'&&/^(arrow|[wasd]$)/.test(k)){e.preventDefault();keys.add(k)}
 else if(k===' '&&mode==='play'){e.preventDefault();if(server===0&&!replay)serve()}
});
// a mouse gesture or stray shortcut must not throw away a match
addEventListener('beforeunload',e=>{if(mode==='play'||mode==='pause'||mode==='break'){e.preventDefault();e.returnValue=''}});
function fullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})}
function options(){
 repaint();$('#matchOpts').hidden=cfg.mode!==0;
 if(mode==='menu')$('#bGo').textContent=['Play match','Start practice','Start targets','Start lessons'][cfg.mode];
 hud();
}
const help_=()=>{if(mode==='end')return;pause();tabs('how')};$('#bHelp').onclick=e=>{e.currentTarget.blur();help_()};
$('#bFull').onclick=e=>{fullscreen();e.target.blur()};$('#bReplay').onclick=e=>{replay?endReplay():startReplay();e.target.blur()};
$('#bRally').onclick=()=>watch(false);$('#bShot').onclick=()=>watch(true);
for(const b of document.querySelectorAll('.tabs button'))b.onclick=()=>tabs(b.dataset.tab);
$('#bReset').onclick=e=>{const b=e.target;if(b.textContent!=='Press again to reset'){b.textContent='Press again to reset';return}rec={...blank};saveRec();records();locks();b.textContent='Reset records'};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});


