'use strict';
let clock=0,acc=0,last=performance.now(),slowMs=16,frames=0,skip=0;
// shortcut: quality only steps down; add step-up if short stalls prove common
function adapt(raw){
 if(raw>200)return; // tab was hidden
 slowMs+=(raw-slowMs)*.04;
 if(++frames<150||slowMs<24)return;
 frames=0;
 if(ratio>1){ratio=Math.max(1,ratio-.25)}else if(sun.castShadow){sun.castShadow=false;return}else if(ratio>.75){ratio=.75}else return;
 renderer.setPixelRatio(ratio);resize();
}
function frame(now){
 const raw=now-last,dt=Math.min(.05,Math.max(0,raw/1000));last=now;
 acc+=dt*(demo?1:cfg.speed);while(acc>=DT){clock+=DT;update(DT);acc-=DT}
 adapt(raw);
 spinCue();
 if(!paused||(skip^=1))draw(paused?dt*2:dt);
 requestAnimationFrame(frame);
}
resize();camera.position.set(2.1,1.75,2.9);newMatch(true);options();tabs('play');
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
