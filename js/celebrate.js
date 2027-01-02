'use strict';
/* ---------- win and loss scenes ---------- */
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const N=450,bits=new THREE.InstancedMesh(new THREE.PlaneGeometry(.028,.016),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),N);
bits.frustumCulled=false;scene.add(bits);
const parts=[...Array(N)].map(()=>({p:V(0,-9,0),v:V(),a:0,spin:0,life:0,fall:1})),dummy=new THREE.Object3D(),tint=new THREE.Color();
const GOLD=['#ffc93c','#ff7a1a','#ffffff','#4da3ff','#e5484d'],GREY=['#8b9bbd','#5d6b8a','#c3cde0'];
for(let i=0;i<N;i++)bits.setColorAt(i,tint.set('#ffffff')); // must exist before first render or colours are ignored
let nextBit=0,busy=0,party=null;
function burst(at,n,{spread=1,up=2,colors=GOLD,fall=1,life=3}={}){
 if(calm)return;
 for(let k=0;k<n;k++){
  const i=nextBit++%N,q=parts[i];
  q.p.set(at.x+rnd(.05*spread),at.y+rnd(.05),at.z+rnd(.05*spread));q.v.set(rnd(spread),Math.random()*up,rnd(spread));
  q.a=rnd(3);q.spin=rnd(9);q.life=life*(.6+Math.random()*.4);q.fall=fall;
  bits.setColorAt(i,tint.set(colors[k%colors.length]).convertSRGBToLinear());
 }
 bits.instanceColor.needsUpdate=true;busy=life;
}
function moveBits(dt){
 if(busy<=0)return;busy-=dt;
 parts.forEach((q,i)=>{
  q.life-=dt;
  if(q.life>0){
   q.v.y-=2.2*q.fall*dt;q.v.multiplyScalar(1-1.4*dt);q.p.addScaledVector(q.v,dt);q.a+=q.spin*dt;
   if(q.p.y<.004){q.p.y=.004;q.v.set(0,0,0);q.spin=0}
  }
  dummy.position.copy(q.p);dummy.rotation.set(q.a,q.a*.7,q.a*.4);dummy.scale.setScalar(q.life>0?Math.min(1,q.life*2):0);
  dummy.updateMatrix();bits.setMatrixAt(i,dummy.matrix);
 });
 bits.instanceMatrix.needsUpdate=true;
}
const lone=ballMesh.clone();lone.visible=false;scene.add(lone);
const cupGroup=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:0xffc531,metalness:.75,roughness:.28,emissive:0x4a3000,side:THREE.DoubleSide});
{const v=(r,y)=>new THREE.Vector2(r,y);
 cupGroup.add(new THREE.Mesh(new THREE.LatheGeometry([v(0,0),v(.13,0),v(.13,.035),v(.05,.05),v(.03,.09),v(.03,.15),v(.06,.18),v(.12,.23),v(.15,.32),v(.165,.43),v(.15,.43),v(.135,.33),v(.1,.25),v(0,.21)],40),gold));
 for(const s of[-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(.075,.016,10,28,Math.PI*1.25),gold);h.position.set(s*.165,.33,0);h.rotation.z=s>0?-Math.PI*.62:Math.PI*.38;cupGroup.add(h)}}
const pour=[...Array(24)].map(()=>{const m=ballMesh.clone();m.visible=false;scene.add(m);return m});
cupGroup.visible=false;scene.add(cupGroup);
// t seconds into the champion scene
function champScene(t){
 const drop=calm?1:clamp(t/1.6,0,1),e=1-(1-drop)**3;
 cupGroup.visible=true;cupGroup.scale.setScalar(1.25);cupGroup.position.set(0,TH+(1-e)*1.6,.65);cupGroup.rotation.y=(1-e)*9+t*.25;
 const rim=TH+.54;
 pour.forEach((m,i)=>{
  const u=t-1.8-i*.11;m.visible=!calm&&u>0&&t<40;if(!m.visible)return;
  const a=i*2.4,k=u%2.6;
  if(k<.6){m.position.set(Math.cos(a)*.06,rim+1.1*(1-(k/.6)**2),.65+Math.sin(a)*.06)} // fall into the cup
  else{const f=k-.6,h=1.5*f-4.9*f*f+.54,r=.1+f*.55;m.position.set(Math.cos(a)*r,TH+Math.max(R,h),.65+Math.sin(a)*r);m.visible=f<1.6} // spill out
 });
}
const T0=V(0,1.08,0),bp=V(),bl=V(),mine=padMeshes[0];
function celebrate(won){
 party={won,t:0,next:0,taps:0};
 $('#board').hidden=$('#tele').hidden=true;
 $('#menu').classList.add('ended',won?'won':'lost');
 const h=$('#title'),word=h.textContent;h.textContent='';
 [...word].forEach((c,i)=>{const e=document.createElement('span');e.textContent=c;e.style.animationDelay=.15+i*.07+'s';h.append(e)});
 const f=$('#flash');f.className='';void f.offsetWidth;f.className=won?'won':'lost';
 if(won){sfx('fanfare');burst(T0,260,{spread:2.6,up:4,life:5})}else sfx('defeat');
}
function endParty(){
 if(!party&&busy<=0)return;
 party=null;cupGroup.visible=false;for(const m of pour)m.visible=false;mine.visible=true;lone.visible=false;lone.scale.setScalar(1);mine.scale.setScalar(1);renderer.toneMappingExposure=1.05;$('#flash').className='';
 for(const q of parts)q.life=0;busy=.1;
}
// moves the camera and props while the result is on screen
function stageParty(dt){
 const P=party;P.t+=dt;
 const tall=camera.aspect<1.2,a=calm?.5:.5+P.t*(P.won?.25:.06);
 if((P.next-=dt)<=0){
  P.next=P.won?.12:.2;
  if(P.won)burst(bp.set(rnd(1.4),2.3,rnd(1.2)),7,{spread:.5,up:.2,fall:.35,life:5});
  else burst(bp.set(rnd(1),1.9,rnd(1)),5,{spread:.3,up:0,fall:.2,colors:GREY,life:6});
 }
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},t=calm?3:P.t;
 if(P.champ){
  mine.visible=lone.visible=false;champScene(P.t);
  const w=calm?.5:.5+P.t*.55,r=(tall?2.6:1.75)-Math.min(.35,P.t*.07);
  bl.set(0,TH+.3,.65);bp.set(Math.sin(w)*r,TH+.85+Math.sin(P.t*.5)*.12,.65+Math.cos(w)*r);
  if(tall)bl.y-=r*.2;else bl.x-=Math.cos(w)*r*.3,bl.z+=Math.sin(w)*r*.3;
  return;
 }
 if(P.won){
  // your paddle leaps up twirling, levels out, then juggles the ball
  const up=ease(t/1.2),flat=ease((t-1.2)/.5),beat=.75,since=t-1.7,u=since>0?(since%beat)/beat:0;
  const dip=since>0?.045*Math.exp(-u*9):0;
  mine.scale.setScalar(2);mine.position.set(0,TH+.1+up*.22-dip,0);
  mine.rotation.set(-Math.PI/2*flat,a*(1-flat)+a*flat+.5*flat,(1-up)*Math.PI*4,'YXZ');
  lone.visible=since>0&&!calm;lone.scale.setScalar(1.8);
  lone.position.set(0,mine.position.y+.05+4*.4*u*(1-u),0);lone.rotation.x+=dt*7;
  if(since>0&&!calm&&Math.floor(since/beat)+1>P.taps){P.taps++;sfx('paddle',1,.3)}
 }else{
  // your paddle drops to the table and the ball rolls away from it
  const h=t<.55?.75*(1-(t/.55)**2):t<.9?.11*Math.sin((t-.55)/.35*Math.PI):t<1.1?.03*Math.sin((t-.9)/.2*Math.PI):0;
  const lie=ease(t/.55),roll=.62*(1-Math.exp(-t*.55));
  mine.scale.setScalar(1.6);mine.position.set(-.05,TH+.02+h,.45);
  mine.rotation.set(-Math.PI/2*lie,.7,(1-lie)*.5+Math.sin(t*14)*.18*Math.exp(-t*2.5),'YXZ');
  lone.visible=true;lone.position.set(.12+roll,TH+R,.5-roll*.5);lone.rotation.z=-roll/R;
  renderer.toneMappingExposure=Math.max(.6,1.05-P.t*.3);
 }
 const d=(P.won?1.7:Math.max(.95,1.7-P.t*.12))*(tall?1.45:1);
 if(P.won)bp.set(T0.x,0,T0.z);else bp.set(.08,0,.45);
 // aim beside the subject so the result card doesn't cover it
 bl.set(bp.x,P.won?1.08:TH+.05,bp.z);
 bp.set(bp.x+Math.sin(a)*d,P.won?1.55:1.45,bp.z+Math.cos(a)*d);
 if(tall)bl.y-=d*.25;else bl.x-=Math.cos(a)*d*.3,bl.z+=Math.sin(a)*d*.3;
}

