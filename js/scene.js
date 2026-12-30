'use strict';
/* ---------- scene ---------- */
const canvas=$('#c');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true})}
catch(e){$('#sub').textContent='This browser could not start 3D graphics (WebGL). Turn on hardware acceleration or try another browser.';$('#opts').hidden=$('#bGo').hidden=true;throw e}
let scale=1; // lowered by adapt() when frames run slow
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0d12);scene.fog=new THREE.Fog(0x0a0d12,7,17);
const camera=new THREE.PerspectiveCamera(42,1,.05,60);

function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
const mat=(color,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:new THREE.Color(color).convertSRGBToLinear(),roughness:.6},o));
function mesh(geo,m,x=0,y=0,z=0,parent=scene,cast=true){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cyl=(a,b,h,n=24)=>new THREE.CylinderGeometry(a,b,h,n);
const speckle=(c,w,h,n,a)=>{for(let i=0;i<n;i++){c.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},255,${a})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}};

scene.add(new THREE.HemisphereLight(0xbfd0ff,0x1a1210,.55));
const sun=new THREE.SpotLight(0xfff4e6,1.15,14,.75,.5,1);sun.position.set(.8,4.6,.6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0002;sun.shadow.camera.near=1;scene.add(sun);
const rim=new THREE.DirectionalLight(0x6f9bff,.45);rim.position.set(-3,2,-4);scene.add(rim);

// floor and surrounds
mesh(new THREE.PlaneGeometry(30,30),mat('#8e2f2a',{roughness:.85,map:tex(1024,1024,(c,w,h)=>{c.fillStyle='#e8d8d0';c.fillRect(0,0,w,h);speckle(c,w,h,9000,.12)})}),0,0,0,scene,false).rotation.x=-Math.PI/2;
const barrierTex=tex(512,160,(c,w,h)=>{c.fillStyle='#10306b';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font="700 84px 'Barlow Condensed','Arial Narrow',sans-serif";c.textAlign='center';c.textBaseline='middle';c.fillText('RALLY',w/2,h/2);c.fillStyle='#ff7a1a';c.beginPath();c.arc(w/2+c.measureText('RALLY').width/2+16,h/2+24,11,0,7);c.fill()});
const barrier=(x,z,ry)=>{const m=mesh(box(1.4,.7,.04),mat('#ffffff',{map:barrierTex,roughness:.7}),x,.38,z);m.rotation.y=ry};
for(let i=-2;i<=2;i++)barrier(i*1.43,-4.3,0);
for(let i=-2;i<=2;i++){barrier(-3.6,i*1.43,Math.PI/2);barrier(3.6,i*1.43,-Math.PI/2)}

// table
const paintTop=(c,w,h)=>{
 const px=w/TW;c.fillStyle=['#0f4f9e','#0e6b47','#23262d'][cfg.table]||'#0f4f9e';c.fillRect(0,0,w,h);speckle(c,w,h,22000,.05);
 c.fillStyle='#f4f7fb';const e=.02*px;c.fillRect(0,0,w,e);c.fillRect(0,h-e,w,e);c.fillRect(0,0,e,h);c.fillRect(w-e,0,e,h);c.fillRect(w/2-.0015*px,0,.003*px,h)};
const topTex=tex(1024,1840,paintTop);
const edge=mat('#0b2f60',{roughness:.45}),face=mat('#ffffff',{map:topTex,roughness:.42});
mesh(box(TW,.03,TL),[edge,edge,face,edge,edge,edge],0,TH-.015,0);
const steel=mat('#20242c',{metalness:.7,roughness:.35}),rubber=mat('#0c0d10',{roughness:.9}),grey=mat('#aeb6c2',{metalness:.8,roughness:.3});
for(const z of [-1,1]){
 mesh(box(TW-.06,.06,.035),steel,0,TH-.06,z*(TL/2-.06));
 for(const x of [-1,1]){
  mesh(box(.05,TH-.1,.05),steel,x*(TW/2-.17),(TH-.1)/2+.05,z*(TL/2-.36));
  mesh(cyl(.045,.045,.028),rubber,x*(TW/2-.17),.045,z*(TL/2-.36)).rotation.z=Math.PI/2;
  mesh(box(.035,.035,.42),steel,x*(TW/2-.17),TH-.13,z*(TL/2-.55));
 }
 mesh(box(TW-.34,.035,.035),steel,0,.26,z*(TL/2-.36));
}
for(const x of [-1,1])mesh(box(.035,.06,TL-.08),steel,x*(TW/2-.04),TH-.06,0);
mesh(box(.04,.04,TL-.72),steel,0,.26,0);

// net: mesh cloth, white tape, posts and clamps
const netTex=tex(32,32,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#cfd6e2';c.lineWidth=4;c.strokeRect(0,0,w,h)});
netTex.wrapS=netTex.wrapT=THREE.RepeatWrapping;netTex.repeat.set(NW/.014,NH/.014);
mesh(new THREE.PlaneGeometry(NW,NH-.012),new THREE.MeshBasicMaterial({map:netTex,transparent:true,side:THREE.DoubleSide,opacity:.75,depthWrite:false}),0,TH+NH/2-.004,0,scene,false);
mesh(box(NW,.015,.006),mat('#f5f7fa'),0,TH+NH-.0075,0);
mesh(box(NW,.004,.004),steel,0,TH+.004,0);
for(const x of [-1,1]){
 mesh(cyl(.009,.009,NH+.012),steel,x*NW/2,TH+NH/2,0);
 mesh(new THREE.SphereGeometry(.011,16,12),grey,x*NW/2,TH+NH+.008,0);
 mesh(box(.17,.012,.035),steel,x*(NW/2-.07),TH-.001,0);
 mesh(box(.17,.012,.035),steel,x*(NW/2-.07),TH-.044,0);
 mesh(box(.016,.056,.035),steel,x*(TW/2+.012),TH-.022,0);
 mesh(cyl(.014,.014,.022),grey,x*(TW/2-.03),TH-.062,0);
}

// paddle: 157 x 150 mm blade, 5-ply wood, sponge and pimpled rubber, flared handle
function bladeShape(s=1){
 const sh=new THREE.Shape(),a=.0755*s,b=.079*s;
 sh.moveTo(-.02,-.072*s);
 sh.bezierCurveTo(-.045,-.07*s,-a,-.045*s,-a,.008);
 sh.bezierCurveTo(-a,.053*s,-.044*s,b,0,b);
 sh.bezierCurveTo(.044*s,b,a,.053*s,a,.008);
 sh.bezierCurveTo(a,-.045*s,.045,-.07*s,.02,-.072*s);
 sh.closePath();return sh;
}
const slab=(shape,d,bev=0)=>{const g=new THREE.ExtrudeGeometry(shape,{depth:d,curveSegments:40,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:2});g.translate(0,0,-d/2);return g};
const woodTex=tex(256,256,(c,w,h)=>{c.fillStyle='#d9a86a';c.fillRect(0,0,w,h);for(let x=0;x<w;x+=3+Math.random()*7){c.strokeStyle=`rgba(110,60,25,${.15+Math.random()*.35})`;c.lineWidth=1+Math.random()*2;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+rnd(8),h*.3,x+rnd(8),h*.7,x+rnd(5),h);c.stroke()}});
woodTex.wrapS=woodTex.wrapT=THREE.RepeatWrapping;woodTex.repeat.set(7,7);
const pips=tex(64,64,c=>{c.fillStyle='#808080';c.fillRect(0,0,64,64);c.fillStyle='#fff';for(const[x,y]of[[16,16],[48,48]]){c.beginPath();c.arc(x,y,9,0,7);c.fill()}});
pips.wrapS=pips.wrapT=THREE.RepeatWrapping;pips.repeat.set(260,260);
function makePaddle(front,back){
 const g=new THREE.Group(),wood=mat('#ffffff',{map:woodTex,roughness:.5}),dark=mat('#4a2a16',{roughness:.45}),sponge=mat('#e0902f',{roughness:.95});
 const rub=c=>mat(c,{roughness:.55,bumpMap:pips,bumpScale:.00025});
 mesh(slab(bladeShape(),.006,.0004),wood,0,0,0,g);
 mesh(slab(bladeShape(.985),.0022),sponge,0,0,.0046,g);mesh(slab(bladeShape(.985),.0022),sponge,0,0,-.0046,g);
 mesh(slab(bladeShape(.985),.0018,.0003),rub(front),0,0,.0069,g);mesh(slab(bladeShape(.985),.0018,.0003),rub(back),0,0,-.0069,g);
 const h=new THREE.Shape();
 h.moveTo(-.0125,-.066);h.lineTo(-.0125,-.122);h.quadraticCurveTo(-.0125,-.152,-.018,-.172);h.quadraticCurveTo(0,-.178,.018,-.172);h.quadraticCurveTo(.0125,-.152,.0125,-.122);h.lineTo(.0125,-.066);h.closePath();
 mesh(slab(h,.015,.004),dark,0,0,0,g);
 mesh(box(.007,.092,.0236),wood,0,-.122,0,g);
 mesh(box(.0345,.007,.024),mat('#c9ced8',{metalness:.9,roughness:.25}),0,-.076,0,g);
 mesh(cyl(.0075,.0075,.0246),mat(front,{metalness:.5,roughness:.3}),0,-.103,0,g).rotation.x=Math.PI/2;
 scene.add(g);return g;
}
const padMeshes=[makePaddle('#c8181e','#15161a'),makePaddle('#15161a','#c8181e')];

const paintBall=(c,w,h)=>{c.fillStyle=cfg.ball?'#f4f4ee':'#ff8d1f';c.fillRect(0,0,w,h);c.strokeStyle='#d96b00';c.lineWidth=3;c.strokeRect(-5,h/2,w+10,0);c.fillStyle='#1b1b20';c.font='700 30px sans-serif';c.textAlign='center';for(const x of [w*.25,w*.75]){c.fillText('★★★',x,h*.42);c.fillText('40+',x,h*.66)}};
const ballTex=tex(512,256,paintBall);
function repaint(){for(const [t,f] of [[topTex,paintTop],[ballTex,paintBall]]){f(t.image.getContext('2d'),t.image.width,t.image.height);t.needsUpdate=true}trail.forEach(m=>m.material.color.set(cfg.ball?0xffffff:0xffa040))}
const ballMesh=mesh(new THREE.SphereGeometry(R,48,32),mat('#ffffff',{map:ballTex,roughness:.35,emissive:0x241000}));
const flat=(geo,color,op)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);return m};
const shadowDot=flat(new THREE.CircleGeometry(R*1.2,24),0x000000,.45);
const ring=flat(new THREE.RingGeometry(.045,.058,40),0xffffff,.7);
const goalDisc=new THREE.Group();scene.add(goalDisc);
for(const [a,b,op] of [[0,.1,.85],[.19,.22,.8],[.36,.38,.6]]){const m=flat(new THREE.RingGeometry(a,b,48),0xffc21a,op);goalDisc.add(m)}
const splash=flat(new THREE.RingGeometry(.022,.03,32),0xffffff,0);
const trail=[...Array(14)].map((_,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(R*(.8-i*.045),10,8),new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,opacity:.28*(1-i/14),depthWrite:false}));m.visible=false;scene.add(m);return m});
let history=[];
function trailClear(){history=[]}
function puff(){splash.position.set(ball.p.x,TH+.002,ball.p.z);splash.material.opacity=.8;splash.scale.setScalar(1)}

const CAMS=[[V(0,1.78,3.35),V(0,.72,-.15)],[V(0,2.75,2.75),V(0,.5,0)],[V(3.5,1.75,1.2),V(0,.75,0)]];
const camLook=V(0,.72,0),camPos=V(),camAim=V();
function draw(dt){
 let live=null;
 let slow=0;
 if(replay){
  const f=replaySpeed(replay.t);slow=(1-f)/(1-SLOW);
  replay.t+=dt*60*cfg.speed*f;
  const i=Math.floor(replay.t);
  if(i>=replay.to)endReplay();
  else{
   while(replay.done<i){for(const k of tape[++replay.done].e){sfx(k,Math.max(.5,f),tape[replay.done].v,tape[replay.done].f[0]);if(k==='table'){splash.position.set(tape[replay.done].f[0],TH+.002,tape[replay.done].f[2]);splash.material.opacity=.8;splash.scale.setScalar(1)}}}
   live=[ball.p.clone(),pads[0].p.clone(),pads[1].p.clone()];
   const A=tape[i].f,B=tape[i+1].f,m=A.map((v,n)=>v+(B[n]-v)*(replay.t-i)); // interpolate so slow motion stays smooth
   ball.p.fromArray(m,0);pads[0].p.fromArray(m,3);pads[1].p.fromArray(m,6);
  }
 }
 goalDisc.visible=!demo&&(cfg.mode===2||cfg.mode===3&&lesson.i===1)&&state!=='end';goalDisc.position.set(target.x,TH+.004,target.z);
 $('#bReplay').hidden=!(mode==='play'&&!demo&&!net&&(replay||tape.length>30&&(state==='over'||state==='serve')));
 const label=replay?'Skip (R)':'Replay (R)';if($('#bReplay').textContent!==label)$('#bReplay').textContent=label;
 $('#app').classList.toggle('cine',!!replay);
 padMeshes.forEach((g,i)=>{
  const pd=pads[i],d=side(i),lean=clamp((pd.p.x)*1.6*d,-1,1),s=Math.sin(pd.swing*Math.PI);
  g.position.set(pd.p.x-lean*.045*d,pd.p.y-.02+s*.05,pd.p.z-d*s*.09+d*.022); // contact face sits at pd.p.z
  g.rotation.set(-.12-s*.45,i?Math.PI:0,-.5-lean*.85,'XYZ');
 });
 ballMesh.position.copy(ball.p);
 const w=ball.w.length();if(w>0&&state==='play'&&!paused)ballMesh.rotateOnWorldAxis(ball.w.clone().divideScalar(w),Math.min(w*dt,1));
 const over=Math.abs(ball.p.x)<TW/2&&Math.abs(ball.p.z)<TL/2;
 shadowDot.position.set(ball.p.x,(over?TH:0)+.001,ball.p.z);
 ring.visible=!!(cfg.marker&&!demo&&state==='play'&&landing&&hitter===1&&!legal);
 if(ring.visible)ring.position.set(landing.x,TH+.003,landing.z);
 if(!paused){
  splash.material.opacity=Math.max(0,splash.material.opacity-dt*3);splash.scale.addScalar(dt*5);
  history.unshift((history.length>14?history.pop():V()).copy(ball.p));
 }
 trail.forEach((m,i)=>{const p=history[i+1];m.visible=!!p&&!!cfg.fx&&(state==='play'||!!replay)&&lastSpeed>18;if(p)m.position.copy(p)});
 const portrait=camera.aspect<1,idle=demo&&$('#menu').hidden===false;
 const c=CAMS[replay?2:cfg.cam],pos=camPos.copy(c[0]),look=camAim.copy(c[1]);
 if(idle){pos.set(2.1,1.75,2.9);look.set(portrait?0:-.55,.75,0)}
 else if(cfg.cam===0&&!replay){pos.x+=pads[0].p.x*.22;look.x+=pads[0].p.x*.08}
 if(replay){pos.lerp(V(ball.p.x+1.15,ball.p.y+.4,ball.p.z+(ball.p.z>0?.55:-.55)),slow);look.lerp(ball.p,slow)}
 if(portrait)pos.sub(look).multiplyScalar(1.12).add(look);
 moveBits(dt);
 if(party){stageParty(dt);pos.copy(bp);look.copy(bl)}
 padMeshes[1].visible=!party;ballMesh.visible=shadowDot.visible=!party;
 const k=1-Math.exp(-dt*(party?2.5:5));camera.position.lerp(pos,k);camLook.lerp(look,k);camera.lookAt(camLook);
 const j=shake*shake*.025;shake=Math.max(0,shake-dt*3.5);
 camera.position.x+=rnd(j);camera.position.y+=rnd(j);
 renderer.render(scene,camera);
 if(live){ball.p.copy(live[0]);pads[0].p.copy(live[1]);pads[1].p.copy(live[2])}
}
// normal speed, easing into slow motion around the deciding shot, its landing and any smash
const SLOW=.18;
function replaySpeed(t){
 let d=1e9;for(const [a,b] of replay.moments)d=Math.min(d,Math.max(0,a-t,t-b));
 const u=Math.min(1,d/18);return SLOW+(1-SLOW)*u*u*(3-2*u);
}
function planReplay(){
 const at=k=>tape.flatMap((x,i)=>x.e.includes(k)?[i]:[]),hits=at('paddle'),last=hits.at(-1)??0;
 const end=at('point').find(i=>i>=last)??tape.length-1;
 const land=tape.findIndex((x,i)=>i>last&&(x.e.includes('table')||x.e.includes('net')));
 const moments=[[last-5,last+9],...at('smash').map(i=>[i-5,i+9])],l=land>0?land:end;
 moments.push([l-7,l+10]);
 const from=Math.max(0,(hits.at(-3)??0)-10);
 return{t:from,done:from-1,to:Math.min(tape.length-1,Math.max(end,l)+45),moments};
}
function startReplay(){if(replay||$('#bReplay').hidden)return;replay=planReplay();trailClear();say('Replay')}
function endReplay(){replay=null;hush();trailClear();say('')}
function resize(){
 const w=canvas.clientWidth||1,h=canvas.clientHeight||1,g=cfg.gfx; // 0 auto, 1 sharp, 2 fast
 renderer.setPixelRatio(g===2?Math.min(devicePixelRatio,1):Math.min(devicePixelRatio,g===1?2:1.5,Math.sqrt((g===1?5e6:2.1e6)/(w*h)))*scale);
 sun.castShadow=g===1||g===0&&scale>.6;
 renderer.setSize(w,h,false);camera.aspect=w/h;
 // keep the court's width in view on narrow screens
 camera.fov=camera.aspect<1.3?Math.min(75,2*Math.atan(Math.tan(21*Math.PI/180)*Math.pow(1.3/camera.aspect,.8))*180/Math.PI):42;
 camera.updateProjectionMatrix();
}
addEventListener('resize',resize);

