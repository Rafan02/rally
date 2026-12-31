'use strict';
/* ---------- sound (synthesised) ---------- */
let ac,out,comp,sleeper;
// fade and drop everything already scheduled, so nothing resumes half-played later
function hush(sleep){
 if(!ac)return;
 const old=out;old.gain.setTargetAtTime(0,ac.currentTime,.012);setTimeout(()=>old.disconnect(),90);
 out=ac.createGain();out.gain.value=cfg.sound?cfg.vol:0;out.connect(comp);
 if(sleep)sleeper=setTimeout(()=>ac.suspend(),100);
}
function audio(){
 clearTimeout(sleeper);
 if(!ac){
  ac=new(window.AudioContext||window.webkitAudioContext)();
  comp=ac.createDynamicsCompressor();comp.connect(ac.destination);out=ac.createGain();out.connect(comp);
 }
 out.gain.value=cfg.sound?cfg.vol:0;ac.resume();
}
function sfx(kind,rate=1,vol=1,x=0){
 if(!cfg.sound||!ac||demo)return;
 if(ac.state!=='running')ac.resume();
 const t=ac.currentTime;
 const env=(level,at,dur)=>{const g=ac.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level*vol,at+.003);g.gain.exponentialRampToValueAtTime(.0001,at+dur);
  if(x&&ac.createStereoPanner){const pan=ac.createStereoPanner();pan.pan.value=clamp(x*.7,-.8,.8);g.connect(pan).connect(out)}else g.connect(out);return g}; // short attack avoids clicks
 const jitter=kind==='win'||kind==='lose'?1:.95+Math.random()*.1; // no two hits sound identical
 const tone=(f,dur,level,type='sine',at=0)=>{f*=jitter;const o=ac.createOscillator(),d=dur/rate,w=t+at;o.type=type;o.frequency.setValueAtTime(f*rate,w);o.frequency.exponentialRampToValueAtTime(f*rate*.7,w+d);o.connect(env(level,w,d));o.start(w);o.stop(w+d)};
 if(kind==='paddle'){tone(1150,.05,.35,'triangle');tone(2600,.02,.12,'square')}
 else if(kind==='table')tone(1900,.045,.28);
 else if(kind==='net')tone(220,.09,.25,'triangle');
 else if(kind==='floor')tone(900,.05,.1);
 else if(kind==='win'){tone(660,.1,.12);tone(990,.16,.12,'sine',.1)}
 else if(kind==='fanfare'){[523,659,784,1047].forEach((f,i)=>{tone(f,.22,.16,'triangle',i*.13);tone(f*2,.12,.04,'sine',i*.13)});[523,659,784,1047].forEach(f=>tone(f,.9,.08,'triangle',.58))}
 else if(kind==='defeat'){[392,330,277,208].forEach((f,i)=>tone(f,.5,.14,'triangle',i*.26))}
 else if(kind==='lose'){tone(392,.1,.12);tone(262,.18,.12,'sine',.1)}
}

