'use strict';
const was=[V(),V(),V()],kept3=[V(),V(),V()],moving=()=>[ball.p,pads[0].p,pads[1].p];
let clock=0,acc=0,last=performance.now(),slowMs=16,frames=0,skip=0;
// shortcut: quality only steps down; add step-up if short stalls prove common
let shown=0;
function adapt(raw){
 if(raw>200)return; // tab was hidden
 slowMs+=(raw-slowMs)*.04;
 if(cfg.fps&&!(++shown%30))$('#fps').textContent=Math.round(1000/slowMs)+' fps';
 if(cfg.gfx||++frames<90||slowMs<19||scale<=.55)return;
 frames=0;scale-=.15;resize();
}
function frame(now){
 const raw=now-last,dt=Math.min(.05,Math.max(0,raw/1000));last=now;
 acc+=dt*(demo?1:cfg.speed);while(acc>=DT){moving().forEach((v,i)=>was[i].copy(v));clock+=DT;update(DT);acc-=DT}
 adapt(raw);
 const smooth=!paused&&!replay&&state!=='end';
 if(smooth)moving().forEach((v,i)=>{kept3[i].copy(v);if(was[i].distanceToSquared(v)<.04)v.lerpVectors(was[i],kept3[i],acc/DT)}); // a reset jumps, don't blend it
 if(!paused||(skip^=1))draw(paused?dt*2:dt);
 if(smooth)moving().forEach((v,i)=>v.copy(kept3[i]));
 requestAnimationFrame(frame);
}
resize();camera.position.set(2.1,1.75,2.9);newMatch(true);options();tabs('play');$('#fps').hidden=!cfg.fps;
const invite=location.hash.match(/room=([A-Za-z0-9]{5})$/);if(invite){$('#code').value=invite[1].toUpperCase();tabs('net');status('Press Join room to play.')}
if(location.hash==='#online')tabs('net');
if(location.hash==='#learn'){cfg.mode=3;options();document.querySelector('.seg[data-key=mode] [data-v="3"]').click()}
// a hidden tab stops animation frames; keep the host's match running for the friend
new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)']))).onmessage=()=>{
 if(!document.hidden||!net||net.role!=='host')return;
 const now=performance.now();acc+=Math.min(.05,(now-last)/1000)*cfg.speed;last=now;
 while(acc>=DT){clock+=DT;update(DT);acc-=DT}
};
requestAnimationFrame(frame);
