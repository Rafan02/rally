'use strict';
/* ---------- physics (shared by the game, the shot solver and the AI) ---------- */
function step(b,dt){
 const p=b.p,v=b.v,w=b.w,pz=p.z,sp=v.length(),ev=[];
 const ax=-.125*sp*v.x+.004*(w.y*v.z-w.z*v.y), ay=-G-.125*sp*v.y+.004*(w.z*v.x-w.x*v.z), az=-.125*sp*v.z+.004*(w.x*v.y-w.y*v.x);
 v.x+=ax*dt;v.y+=ay*dt;v.z+=az*dt;
 const py=p.y;p.addScaledVector(v,dt);w.multiplyScalar(1-.15*dt);
 // net
 if((pz>0)!==(p.z>0)&&Math.abs(p.x)<NW/2&&p.y<TH+NH+R&&p.y>TH-.02){
  if(p.y>TH+NH-.006){const c=clamp((p.y-(TH+NH-.006))/(R+.006),0,1);v.z*=.3+.5*c;v.y=Math.abs(v.y)*.3+.25+.5*c;ev.push('cord')} // higher on the tape carries further
  else{p.z=pz>0?R:-R;v.z*=-.18;v.x*=.5;v.y*=.5;w.multiplyScalar(.3);ev.push('net')}
 }
 const onTable=Math.abs(p.x)<=TW/2+R*.5&&Math.abs(p.z)<=TL/2+R*.5;
 if(onTable&&py>=TH+R&&p.y<TH+R&&v.y<0){
  p.y=TH+R;v.y*=-.9;
  const jx=-.25*(v.x+w.z*R), jz=-.25*(v.z-w.x*R);
  v.x+=jx;v.z+=jz;w.x+=-1.5*jz/R;w.z+=1.5*jx/R;ev.push('table');
  if(b.soft<1){v.x*=b.soft;v.z*=b.soft;v.y*=.5+.5*b.soft}
  const ex=Math.abs(p.x)-TW/2,ez=Math.abs(p.z)-TL/2;
  if(ex>0||ez>0){if(ex>0)v.x+=Math.sign(p.x)*ex/R*1.4;if(ez>0)v.z+=Math.sign(p.z)*ez/R*1.4;v.y*=.7;ev.push('edge')} // edge ball kicks away
 }else if(p.y<R){p.y=R;if(v.y<0){v.y*=-.75;v.x*=.8;v.z*=.8;ev.push('floor')}}
 return ev;
}
const newBall=()=>({p:V(0,1,0),v:V(),w:V()});
const copy=b=>({p:b.p.clone(),v:b.v.clone(),w:b.w.clone(),soft:b.soft});
// Where does a shot first land (or, for a serve, land the second time)?
function fly(b,bounces){
 const s=copy(b);let n=0,net=false,first=null;
 for(let i=0;i<600;i++){
  for(const e of step(s,DT*2)){
   if(e==='net'||e==='cord')net=true;
   if(e==='table'){n++;if(n===1)first=s.p.clone();if(n===bounces)return{x:s.p.x,z:s.p.z,net,first}}
   if(e==='floor')return{x:s.p.x,z:s.p.z,net,first,out:true};
  }
 }
 return{x:s.p.x,z:s.p.z,net,first,out:true};
}
// Find the launch velocity that lands on (tx,tz), correcting against the real physics.
function solveShot(from,tx,tz,T,spin,side=0){
 const b={p:from.clone(),v:V(),w:V(spin*Math.sign(tz-from.z),side,0)};
 for(let tries=0;tries<6;tries++,T+=.09){
  b.v.set((tx-from.x)/T,(TH+R-from.y)/T+G*T/2,(tz-from.z)/T);
  let r;
  for(let i=0;i<7;i++){
   r=fly(b,1);
   b.v.x+=(tx-r.x)/T*.85;b.v.z+=(tz-r.z)/T*.85;
  }
  if(!fly(b,1).net)break;
 }
 return b;
}
function solveServe(from,tx,tz,spin){
 let best=null,score=1e9;
 const dir=Math.sign(tz-from.z);
 for(const [vz,vy] of [[4.4,-.9],[4.4,-.5],[4.4,-1.4],[4.4,-.2],[3.8,-.5],[3.8,0],[3.8,.4],[5.2,-1.4],[5.2,-.9],[3.4,.6],[6,-2]]){
  const b={p:from.clone(),v:V(0,vy,dir*vz),w:V(spin*dir,0,0)};
  let r;
  for(let i=0;i<14;i++){r=fly(b,2);b.v.x+=(tx-r.x)*1.1;b.v.z+=(tz-r.z)*.9}
  r=fly(b,2);
  const ok=!r.out&&!r.net&&r.first&&Math.sign(r.first.z)===-dir&&Math.sign(r.z)===dir;
  const s=Math.hypot(r.x-tx,r.z-tz)+(ok?0:10);
  if(s<score){score=s;best=b}
  if(s<.08)break;
 }
 return best;
}

// Lower a good shot until it clips the tape and still drops in. Rare, so net drama stays special.
const NET_RATE=.05,LET_RATE=.025;
function clipNet(b,serve){
 const dir=Math.sign(b.v.z);
 // a serve bounces on your side first, so it also needs other forward speeds to reach the tape
 for(const k of serve?[1,.9,1.12,.8,1.25,.7,1.4]:[1])for(let dv=serve?-.6:.04;dv<1.4;dv+=.04){
  const t=copy(b);t.v.y-=dv;t.v.z*=k;const s=copy(t);let cord=false,own=!serve;
  sim:for(let i=0;i<720;i++)for(const e of step(s,DT)){
   if(e==='net'||e==='floor')break sim;
   if(e==='cord')cord=true;
   if(e==='table'){
    if(!own){if(Math.sign(s.p.z)===dir||cord)break sim;own=true;continue}
    if(cord&&Math.sign(s.p.z)===dir&&Math.abs(s.p.z)>(serve?.38:.45))return t; // reachable by the receiver
    break sim;
   }
  }
 }
 return b;
}

