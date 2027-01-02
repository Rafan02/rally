'use strict';
/* ---------- match state ---------- */
const ball=newBall();
const pads=[{p:V(0,.95,1.65),v:V(),goal:V(0,.95,1.65),last:V(0,.95,1.65),iv:V(),tg:V(),sp:0,swing:0},{p:V(0,.95,-1.6),v:V(),goal:V(0,.95,-1.6),last:V(0,.95,-1.6),iv:V(),tg:V(),sp:0,swing:0}]; // 0 = you (+z), 1 = opponent
const side=i=>i?-1:1;
let score=[0,0],games=[0,0],firstServer=0,server=0,state='serve',hitter=0,isServe=true,legal=0,ownDone=false,rally=0,timer=1,demo=true,paused=false,longest=0,fastest=0,plan=null,landing=null,lastSpin=0,lastSpeed=0;
let shot={mouse:0,key:0,touch:0},keys=new Set(),points=[],tally,target={x:0,z:-.9,balls:15,score:0},shake=0,netted=false,blocked=false,toss=null,help=null,pvol=1,tape=[],replay=null,pending=[],steps=0;
let net=null,pend=null,kept=null,brk=null,lesson={i:0,n:0},lastShot=0;
const DRILLS=[['Serve','Click, tap or press Space to serve.'],['Aim','Land your return in the ring. Sweep sideways to aim.'],['Loop','Backspin is coming. Swing forward as you hit, or hold left button or Z.'],['Chop','Topspin is coming. Pull back as you hit, or hold right button or X.']];
const isAI=i=>demo||(i===1&&!net); // online, side 1 is the other player
const send=m=>{try{if(net&&net.conn&&net.conn.open)net.conn.send(m)}catch(e){}};
const emit=(...e)=>{if(net&&net.role==='host')net.ev.push(e)};
// a message for this screen, and the other player's version of it
function tell(t,s,gt=t,gs=s){say(t,s);emit('s',gt,gs)}
const cue=(k,vol=1)=>{sfx(k,1,vol,ball.p.x);pending.push(k);pvol=vol;emit('c',k,vol)};
function record(){
 if(net||demo||state==='serve'||steps++%4)return;
 tape.push({f:[...ball.p.toArray(),...pads[0].p.toArray(),...pads[1].p.toArray()],e:pending,v:pvol});pending=[];
 if(tape.length>1800)tape.shift();
}
const shotNow=()=>shot.touch||shot.key||shot.mouse;

function resetBall(){
 keepBest();
 const n=cfg.points,turn=score[0]>=n-1&&score[1]>=n-1?score[0]+score[1]:Math.floor((score[0]+score[1])/(n===21?5:2));
 server=(!demo&&cfg.mode)?(cfg.mode===3&&!lesson.i?0:1):(firstServer+turn)%2; // practice, targets and lessons: opponent feeds
 if(!demo&&cfg.mode===2){const n=15-target.balls;target.x=daily?dayRand(n,1)-.5:rnd(.5);target.z=-(.5+(daily?dayRand(n,2):Math.random())*.7);target.t=0;if(daily&&n%5===0)tag(STAGES[n/5])}
 if(!demo&&cfg.mode===3)target.x=lesson.n%2?-.4:.4,target.z=-.65;
 state='serve';toss=null;help=null;pads.forEach(p=>{p.whiff=-1;p.lunge&&p.lunge.set(0,0,0)});rally=0;plan=null;landing=null;ball.v.set(0,0,0);ball.w.set(0,0,0);trailClear();
 timer=isAI(server)?1.1:0;
 hud();
 if(!demo&&server===0&&cfg.mode!==3)$('#hint').textContent=coarse?'Tap to serve. Drag while serving to aim.':'Click or press Space to serve. Move sideways as you serve to aim.';

}
// a click or the opponent's timer tosses the ball; it is struck as it falls back
const TOSS_V=1.6,TOSS_T=2*TOSS_V/G;
function serve(){
 if(state!=='serve'||paused||replay||toss!==null)return;
 if(net&&net.role==='guest'){if(server===0)send({t:'serve'});return}
 toss=0;$('#hint').textContent='';
}
function hitServe(){
 toss=null;
 const i=server,d=side(i),pd=pads[i],L=isAI(i)?opp():LEVELS[0];
 const from=V(clamp(pd.p.x,-.65,.65),.98,d*1.47);
 const aim=isAI(i)?rnd(.45):clamp(pd.iv.x*.35+rnd(.05),-.55,.55);
 let spin=isAI(i)?rnd(60)+40*L.pace:clamp(-pd.iv.z*60*d,-120,160);
 if(!demo&&cfg.mode===3&&i===1)spin=[0,20,-120,150][lesson.i];
 let b=solveServe(from,aim,-d*(.75+rnd(.25)),spin);
 if((demo||!cfg.mode)&&Math.random()<LET_RATE)b=clipNet(b,true);
 netted=blocked=false;ball.soft=1;
 ball.p.copy(b.p);ball.v.copy(b.v);ball.w.copy(b.w);
 pd.p.x=from.x;pd.p.z=d*1.52;pd.swing=1;
 if(!i)stroke={serve:true};else stroke=null;
 tape=[];pending=[];state='play';hitter=i;isServe=true;legal=0;ownDone=false;rally=1;
 $('#hint').textContent='';cue('paddle');stats();onStruck();
}
function onStruck(){
 lastSpeed=ball.v.length()*3.6;if(hitter===0&&stroke)stroke.out=Math.round(lastSpeed);lastSpin=ball.w.x*Math.sign(ball.v.z||1);
 fastest=Math.max(fastest,lastSpeed);longest=Math.max(longest,rally);
 const r=fly(ball,isServe?2:1);landing=r.out?null:r;
 plan=null;help=null;
 const rcv=1-hitter;
 if(isAI(rcv))plan=aiPlan(rcv);
 else help=aiPlan(rcv,true);
 stats();
}
// Predict where the incoming ball can be struck by side i.
function aiPlan(i,exact){
 const s=copy(ball),d=side(i),L=opp();let n=0;
 for(let k=0;k<720;k++){
  for(const e of step(s,DT)){
   if(e==='table'&&Math.sign(s.p.z)===d)n++;
   if(e==='floor')return null;
  }
  // strike as the ball starts to drop, or before it gets too deep
  if(n&&(s.v.y<0||Math.abs(s.p.z)>1.7)&&s.p.z*d>.12){
   if(exact)return{x:s.p.x,y:s.p.y,z:s.p.z};
   // fast, spinning and wide balls are harder to read
   const miss=!(cfg.level===2&&isServe)&&Math.random()<L.miss*(.4+lastSpeed/35+Math.abs(lastSpin)/150+Math.abs(s.p.x-pads[i].p.x)*1.5);
   return{x:s.p.x+(miss?(Math.random()<.5?-.19:.19):rnd(.02)),y:s.p.y,z:s.p.z,wait:demo||cfg.mode?0:REACT[cfg.level]};
  }
 }
 return null;
}
function strike(i,off){
 const inKmh=lastSpeed;
 const pd=pads[i],d=side(i),L=opp();
 let tx,tz,T,spin,effect=0,smash=false,label='',soft=1,curl=0;const inSide=ball.w.y;
 const vy=ball.v.y,inSpin=ball.w.x*Math.sign(ball.v.z); // + topspin, - backspin
 if(isAI(i)){
  smash=ball.p.y>1.08&&Math.random()<L.pace;
  tx=clamp(rnd(.35+.4*L.pace)+rnd(L.err),-.9,.9);
  if(!demo&&!cfg.mode&&Math.random()<L.pace*.6)tx=-(Math.sign(pads[0].p.x)||1)*(.4+rnd(.15)); // into the open court
  tz=-d*clamp(.95+rnd(.3)+rnd(L.err*2.6),.3,1.65);
  T=smash?.27:.66-.22*L.pace+rnd(.05);spin=smash?120:rnd(80)+160*L.pace;
  if(!demo&&!cfg.mode&&cfg.level&&!smash&&Math.random()<.2)curl=(Math.random()<.5?-1:1)*(90+rnd(40));
  const wide=[.9,.72,.68][cfg.level];tx=clamp(tx-d*inSide/200*L.err,-wide,wide);tz=-d*Math.min(Math.abs(tz),[1.65,1.33,1.27][cfg.level]);
  if(!demo&&!smash&&(cfg.style===2||cfg.style===0&&Math.random()<.25)){spin=-90-rnd(60);T+=.08}
  if(!demo&&!cfg.mode&&!smash&&Math.random()<[.22,.15,.09][cfg.level]){T=.92;spin=20;tz=-d*(.75+rnd(.2))}
  if(cfg.mode&&!demo){tx=rnd(.3);tz=.95+rnd(.2);T=.68;spin=40;if(stage()===2){T=1.05;spin=20}} // power balls sit up high
 }else{
  const h=i?net.in.shot:shotNow();
  const flick=pd.flick||0;
  let fwd=clamp(-pd.iv.z*d/2.2,-1,1);
  if(flick>1.4)fwd=Math.max(fwd,Math.min(1,flick/2.2));
  if(h===1)fwd=Math.max(fwd,.75);else if(h===-1)fwd=-.8;
  const pw=Math.max(0,fwd);
  smash=ball.p.y>SMASH_Y&&h!==-1&&(flick>1.6||h===1);
  const early=vy>.5,late=vy<-1.2;
  const wild=off*off*[.1,.2,.3][cfg.level]+pw*pw*.08+(early?.05:0); // off-centre and full-power shots stray
  // a fast sideways brush curves the ball; their sidespin pushes your return unless you brush too
  if(Math.abs(pd.iv.x)>1.2)curl=clamp(pd.iv.x*70,-200,200)*d;
  tx=clamp(pd.iv.x*.3+pd.p.x*.15+rnd(wild)-(curl?0:d*inSide/200*[.12,.22,.32][cfg.level]),-.85,.85);
  tz=-d*(.45+.7*pw+rnd(wild*1.6));soft=Math.min(1,(fwd<-.3?.6:.32)+.9*pw);
  const dist=Math.hypot(tx-ball.p.x,tz-ball.p.z); // fixed flight times made short shots crawl
  T=smash?clamp(dist*.07,.14,.24):(.72-.32*pw+Math.max(0,-fwd)*.06)*(early?.9:late?1.1:1)*(1-pw*(1-clamp(dist/2.8,.65,1)));
  // loop beats backspin, chop beats topspin; otherwise the spin bends your return
  const countered=inSpin<0?fwd>.3:fwd<-.3;
  if(!countered)effect=clamp(inSpin/350,-1,1)*SPIN_EFFECT[cfg.level];
  spin=fwd>=0?40+300*pw:260*fwd;
  label=smash?'Smash':off<.25?'Sweet spot':off>.8?'Off the edge':h===1?'Loop':h===-1?'Chop':early?'Early':late?'Late':'';
  if(!i){lastShot=smash||fwd>.3?1:fwd<-.3?-1:0;if(smash)shake=1}
 }
 let b=solveShot(ball.p,tx,tz,T,spin,curl);
 // close to the net a fast shot cannot clear it: the CPU lifts the ball instead
 if(isAI(i))for(const k of[.15,.3,.5]){const r=fly(b,1);if(!r.net&&Math.sign(r.z)===-d)break;b=solveShot(ball.p,tx,tz,T+k,spin,curl)}
 b.v.y+=effect;
 if(T>.4&&(demo||!cfg.mode)&&Math.random()<NET_RATE)b=clipNet(b,false);
 b=keepIn(b,tx,T,spin,d,curl,smash);
 if(!i)stroke={in:inKmh,off,smash,spin,curl,tx,tz};
 ball.v.copy(b.v);ball.w.copy(b.w);ball.soft=smash?.7:soft;
 hitter=i;isServe=false;blocked=false;legal=0;rally++;pd.swing=1;pd.whiff=0;if(pd.lunge)pd.lunge.set(0,0,0);cue('paddle');if(smash)pending.push('smash');onStruck();
 if(!demo){if(smash)tally.smash[i]=Math.max(tally.smash[i],Math.round(lastSpeed));else if(spin>150)tally.loops[i]++;else if(spin<-60)tally.chops[i]++}
 if((!label||label==='Sweet spot')&&!isAI(i)&&Math.abs(curl)>80)label='Sidespin';
 if(smash&&label)label+=' '+Math.round(lastSpeed)+' km/h';
 if(label){if(i)emit('g',label);else tag(label)}
 if(smash&&!isAI(i)&&!i&&lastSpeed>=80)award('smash80');
}
// where a shot may miss the table without bouncing: Club never, National only off the sides, World class anywhere
function keepIn(b,tx,T,spin,d,side,smash){
 if(cfg.level>1&&(!smash||Math.random()<.2))return b;
 const bad=s=>{const r=fly(s,1);return Math.abs(r.z)>TL/2||cfg.level!==1&&Math.abs(r.x)>TW/2};
 const x=cfg.level===1?tx:clamp(tx,-.55,.55);
 for(const depth of[.95,.7,.5]){if(!bad(b))break;b=solveShot(ball.p,x,-d*depth,T,spin,side)}
 return b;
}
// a swing at a ball that is out of reach: the paddle lunges toward it and just misses (looks only)
function whiff(i){
 const pd=pads[i];if(!isAI(i)||pd.whiff===rally)return;
 pd.whiff=rally;pd.swing=1;
 const v=(pd.lunge||(pd.lunge=V())).set(ball.p.x-pd.p.x,ball.p.y-pd.p.y,ball.p.z-pd.p.z),n=v.length();
 v.setLength(clamp(n-.14,0,.55));if(n<.2)v.x+=ball.p.x>pd.p.x?-.12:.12;
}
// your stroke: {in, off, smash, spin, curl, tx, tz, out}; null until you have touched the ball
let stroke=null;
function grade(why){
 const s=stroke,won=why==='Winner'||why==='Double bounce';
 let name='Free point',marks=1;
 if(s&&won&&!hitter){
  [name,marks]=s.serve?['Ace',8]:s.smash?['Smash winner',s.out>=80?9:8]:s.in>=55?['Counter-attack',9]:s.off>.7?['Full-stretch winner',8]:
   Math.abs(s.curl)>80?['Curve winner',7]:Math.abs(s.tz)<.65?['Drop shot',7]:Math.abs(s.tx)>.5?['Corner winner',7]:['Clean winner',6];
 }else if(s){
  [name,marks]=s.serve?['Tricky serve',5]:s.in>=55?['Lightning save',9]:s.off>.75?['Desperate save',7]:s.smash?['Pressure smash',7]:
   Math.abs(s.spin)>150?['Spin trap',7]:Math.abs(s.curl)>80?['Swerve trap',7]:['Opponent error',3];
 }
 if(rally>=10&&marks>1)marks=Math.min(10,marks+1);
 return{name,marks,speed:s&&s.out||0};
}
function point(w,why){
 if(state!=='play')return;
 if(legal&&w===hitter)whiff(1-hitter);
 // the opponent's feed failed: no ball used up, no blame on the player
 if(!demo&&cfg.mode>=2&&hitter===1&&!legal){state='over';timer=1;pending.push('point');say('Again','Feed missed');return}
 if(!demo&&cfg.mode===3)return drill(false,why);
 state='over';timer=1.5;pending.push('point');
 const g=!demo&&!cfg.mode&&!net&&!w?grade(why):null;
 if(!demo&&!cfg.mode)lastPoint={winner:why==='Winner'||why==='Double bounce',grade:g};
 if(!demo){if(rally>=20)award('rally20');rec.rally=Math.max(rec.rally,rally);rec.speed=Math.max(rec.speed,Math.round(fastest));saveRec()}
 if(!demo&&cfg.mode===1){say(w?'Again':'Good point',why);hud();return}
 if(!demo&&cfg.mode===2)return targetShot(null,why);
 score[w]++;
 const done=score[w]>=cfg.points&&score[w]-score[1-w]>=2;
 if(!done||w&&games[w]+1<=cfg.best/2)sfx(w?'lose':'win');
 emit('p',w);
 if(!demo){
  points.push(w);
  const winner=why==='Winner'||why==='Double bounce';
  if(winner)tally.winners[w]++;else{tally.errors[1-w]++;if(why==='Into the net')tally.net[1-w]++;else if(why==='Out')tally.out[1-w]++}
  if(w===server)tally.onServe[w]++;
  if(rally===1&&w===server)tally.aces[w]++;
  if(!w&&cfg.fx)burst(ball.p,24,{spread:.8,up:1.6,life:1.4});
 }
 const n=cfg.points,a=score[w],o=score[1-w];
 let text=demo?'':(w?(net?'Their point':'Point '+(cup!==null?foe():foe().toLowerCase())):'Your point'),sub=g?`${g.name} ${g.marks}/10`:why,theirs=w?'Your point':'Their point';
 if(a>=n&&a-o>=2){
  games[w]++;
  if(games[w]>cfg.best/2){state='end';hud();if(!demo)return endMatch(w);games=[0,0];score=[0,0];state='over'}
  else{text=w?'Game lost':'Game won';theirs=w?'Game won':'Game lost';if(!w&&!demo){burst(T0,200,{spread:2.2,up:3.5,life:3});sfx('fanfare')}sub=score.join(' : ');if(!demo&&!net)brk={w,sub};score=[0,0];points=[];firstServer=1-firstServer;timer=2.4}
 }else if(a>=n-1&&a>o&&!demo)sub=(games[w]+1>cfg.best/2?'Match point':'Game point')+'. '+sub,timer=2.2;
 if(!demo)tell(text,sub,theirs,sub.split(' : ').reverse().join(' : '));
 hud();
}
// lessons: three good shots move on to the next drill
function drill(ok,why){
 state='over';timer=1.3;pending.push('point');sfx(ok?'win':'lose');
 const tip=hitter?'Get your paddle to the ball':['Try the serve again','Missed the ring','Swing forward, or hold left button or Z','Pull back, or hold right button or X'][lesson.i];
 say(ok?'Good':'Again',ok?'':why||tip);
 if(ok&&++lesson.n===3){lesson.i++;lesson.n=0}
 if(lesson.i===DRILLS.length){
  lesson.i=0;state='end';mode='end';$('#tools').hidden=$('#shots').hidden=true;say('');
  $('#lesson').hidden=true;screen('Ready','All four lessons done. Try a match.','Run again',false);celebrate(true);return;
 }
 hud();lessonCard(ok);
}
// targets mode: one ball, scored by where your return lands
// which part of the daily challenge this ball belongs to
const stage=()=>daily?Math.min(2,Math.floor((15-target.balls)/5)):0;
const STAGES=['Stage 1: hit the ring','Stage 2: the ring moves','Stage 3: hit it hard'];
function targetShot(at,why){
 state='over';timer=target.balls===1?2.2:1.2;pending.push('point');
 const power=stage()===2,dist=at?Math.hypot(at.x-target.x,at.z-target.z):9,got=power?(!at?0:lastSpeed>=70?10:lastSpeed>=50?5:2):dist<.1?10:dist<.22?5:dist<.38?2:0;
 target.score+=got;target.balls--;sfx(got?'win':'lose');
 say(got?'+'+got:'Missed',!at?why:power?Math.round(lastSpeed)+' km/h':Math.round(dist*100)+' cm from centre');hud();
}
function finishTargets(){
  if(daily){state='end';mode='end';$('#tools').hidden=$('#shots').hidden=true;say('');return dailyEnd()}
  const best=target.score>rec.target;rec.target=Math.max(rec.target,target.score);saveRec();
  state='end';mode='end';$('#tools').hidden=$('#shots').hidden=true;say('');
  screen(best?'New best':'Done',`${target.score} points from 15 balls. Best: ${rec.target}.`,'Play again',false);
  celebrate(best);
}
// one table bounce, judged by the rules
function onTableBounce(){
 if(state!=='play')return; // a dead ball keeps bouncing
 const half=ball.p.z>0?0:1;
 if(isServe&&!ownDone){ if(half===hitter){ownDone=true;return} return point(1-hitter,'Serve missed own side') }
 if(!legal){
  if(half===hitter)return point(1-hitter,blocked?'Into the net':isServe?'Double bounce on serve':'Ball landed on own side');
  legal=1;
  if(isServe&&netted){ // let: no score, same server
   state='over';timer=1.3;pending.push('point');if(!demo)tell('Let','Net on serve. Play it again');return;
  }
  if(!demo&&cfg.mode===2&&hitter===0&&state==='play')targetShot(ball.p,'');
  if(!demo&&cfg.mode===3&&hitter===0&&state==='play'){
   const hit=[true,Math.hypot(ball.p.x-target.x,ball.p.z-target.z)<.38,lastShot===1,lastShot===-1][lesson.i];
   drill(hit,'');
  }
  return;
 }
 point(hitter,half===hitter?'Spun back over':'Double bounce');
}

function update(dt){
 if(paused||replay||state==='end')return; // a finished match stays silent
 const kx=(keys.has('arrowright')||keys.has('d'))-(keys.has('arrowleft')||keys.has('a')),kz=(keys.has('arrowdown')||keys.has('s'))-(keys.has('arrowup')||keys.has('w'));
 if(kx||kz)aimAt(pads[0].goal.x+kx*2.4*dt,pads[0].goal.z+kz*1.8*dt);
 if(net&&net.role==='guest')return guestUpdate(dt);
 if(net){const g=pads[1].goal,q=Math.min(1,dt*40);g.x+=(net.in.x-g.x)*q;g.z+=(net.in.z-g.z)*q;if(++net.n%8===0)snapshot()}
 movePads(dt);
 if(state==='serve'){
  const pd=pads[server],d=side(server);
  if(toss!==null)toss+=dt;
  const t=toss||0;ball.p.set(clamp(pd.p.x,-.65,.65),.98+TOSS_V*t-G*t*t/2,d*1.47);
  if(toss>=TOSS_T)return hitServe();
  if(timer>0){timer-=dt;if(timer<=0&&isAI(server))serve()}
  return;
 }
 if(daily&&stage()===1&&state==='play'){target.t+=dt;target.x=Math.sin(target.t*1.6+dayRand(15-target.balls,3)*6)*.45}
 const ev=step(ball,dt);
 for(const e of ev){
  const hard=Math.abs(ball.v.y),loud=hard>.6,vol=clamp(hard/2.5,.12,1); // quieter as the ball dies
  if(e==='table'){if(loud){cue('table',vol);puff()}onTableBounce()}
  else if(e==='net'||e==='cord'){cue('net');if(e==='net')blocked=true;if(e==='cord'&&state==='play'){tag('Net!');emit('g','Net!');if(isServe)netted=true}}
  else if(e==='edge'){cue('floor');tag('Edge ball');emit('g','Edge ball')}
  else if(e==='floor'){if(loud)cue('floor',vol);point(legal?hitter:1-hitter,legal?'Winner':(Math.sign(ball.p.z)===side(hitter)?'Into the net':'Out'))}
 }
 if(state==='play'){
  const i=1-hitter,pd=pads[i],d=side(i);
  // the ball crossed the paddle face, after its bounce
  const rel=(ball.p.z-pd.p.z)*d,you=!isAI(i);
  if(legal&&ball.v.z*d>0&&rel>=-.04&&rel<(you?.3:.08)){
   const off=Math.hypot(ball.p.x-pd.p.x,(ball.p.y-pd.p.y)*.6)/(you?REACH[cfg.level]*(cfg.assist&&!net?1:1.25):.13); // wider when you position it yourself
   if(off<=1)strike(i,off);
   else if(rel>=0)whiff(i);
  }
 }else if(state==='over'){timer-=dt;if(timer<=0){
  if(brk){const b=brk;brk=null;mode='break';paused=true;say('');$('#shots').hidden=true;screen(b.w?'Game lost':'Game won',`${b.sub}. Games ${games[0]} : ${games[1]}.`,'Next game',false)}
  else if(!demo&&cfg.mode===2&&target.balls<=0){tell('','');finishTargets()}
  else{tell('','');resetBall()}
 }}
 record();
}
function movePads(dt){
 pads.forEach((pd,i)=>{
  const d=side(i),ai=isAI(i),ox=pd.p.x,oz=pd.p.z;
  if(ai){
   if(plan&&plan.wait>0&&hitter!==i)plan.wait-=dt;
   const incoming=state==='play'&&hitter!==i&&plan&&!(plan.wait>0);
   const g=incoming?plan:pd.tg.set(state==='play'?ball.p.x*.35:(demo?Math.sin(clock*.7+i*2)*.15:0),.95,d*1.6);
   const dx=g.x-pd.p.x,dz=g.z-pd.p.z,dist=Math.hypot(dx,dz),top=opp().speed*(demo?1.4:1);
   pd.sp=dist>.02?Math.min(top,pd.sp+25*dt):0;
   const m=Math.min(dist,Math.max(pd.sp,.3)*dt);
   if(dist>1e-5){pd.p.x+=dx/dist*m;pd.p.z+=dz/dist*m}
   pd.p.y+=(clamp(g.y,.82,1.35)-pd.p.y)*Math.min(1,dt*14);
  }else{
   const a=cfg.assist&&!net&&help&&state==='play'&&hitter!==i?HELP[cfg.level]:0;
   const gx=pd.goal.x+(a?(help.x-pd.goal.x)*a:0),gz=pd.goal.z+(a?(help.z-pd.goal.z)*a:0);
   pd.p.x+=clamp(gx-pd.p.x,-9*dt,9*dt);pd.p.z+=clamp(gz-pd.p.z,-6*dt,6*dt);
   // the swing comes from what the player does, not from the assist
   const q=Math.min(1,dt*14);
   pd.iv.x+=((pd.goal.x-pd.last.x)/dt*cfg.speed-pd.iv.x)*q;pd.iv.z+=((pd.goal.z-pd.last.z)/dt*cfg.speed-pd.iv.z)*q;
   pd.flick=Math.max((pd.flick||0)-dt*10,Math.min(8,-pd.iv.z*d)); // a quick swing still counts for a moment after its peak
   pd.last.copy(pd.goal);
   const near=state==='play'&&hitter!==i&&ball.p.z*d>-.2;
   pd.p.y+=((near?clamp(ball.p.y,.82,1.4):.95)-pd.p.y)*Math.min(1,dt*22);
  }
  const k=Math.min(1,dt*25);
  pd.v.x+=((pd.p.x-ox)/dt-pd.v.x)*k;pd.v.z+=((pd.p.z-oz)/dt-pd.v.z)*k;
  pd.swing=Math.max(0,pd.swing-dt*4);
 });
}

