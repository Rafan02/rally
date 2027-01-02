'use strict';
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,fine=matchMedia('(pointer: fine)').matches;

// size a canvas to its box at device resolution
function fit(c){
 const r=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;
 if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
 const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);return[g,w,h];
}
// run draw() every frame, only while the canvas is on screen
function loop(c,draw){
 let on=false,id=0;
 const tick=t=>{draw(t/1000);id=still||!on?0:requestAnimationFrame(tick)};
 new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on&&!id)id=requestAnimationFrame(tick)}).observe(c);
 addEventListener('resize',()=>draw(performance.now()/1000));
}

/* hero: a table in perspective with an endless rally */
const court=$('#court'),look={x:0,y:0,tx:0,ty:0},trail=[];
addEventListener('pointermove',e=>{look.tx=e.clientX/innerWidth-.5;look.ty=e.clientY/innerHeight-.5});
loop(court,t=>{
 const [g,w,h]=fit(court),wide=w>760;
 look.x+=(look.tx-look.x)*.05;look.y+=(look.ty-look.y)*.05;
 const f=Math.min(h*1.15,w*(wide?.95:1.5)),cx=w*(wide?.69:.5)-look.x*30,cy=h*(wide?.36:.5)-look.y*20;
 // camera sits above and behind the near end
 const P=(x,y,z)=>{const d=3.4-z,s=f/d;return[cx+(x+look.x*.3*(z+1.4))*s,cy+(1.05-y)*s,s]};
 const poly=(pts,fill)=>{g.beginPath();pts.forEach((p,i)=>{const q=P(...p);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();g.fillStyle=fill;g.fill()};
 const line=(a,b,c,width)=>{const p=P(...a),q=P(...b);g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()};
 for(const x of[-.65,.65])for(const z of[-1.2,1.2])line([x,0,z],[x,-.76,z],'#1c2431',6);
 poly([[-.76,0,-1.37],[.76,0,-1.37],[.76,0,1.37],[-.76,0,1.37]],'#1565c8');
 for(const x of[-.75,0,.75])line([x,0,-1.37],[x,0,1.37],'#dfe8f5',x?3:1.5);
 for(const z of[-1.37,1.37])line([-.76,0,z],[.76,0,z],'#dfe8f5',3);
 // ball: one crossing per 0.9 s, bouncing once on the receiving side
 const half=.9,n=Math.floor(t/half),u=t/half-n,dir=n%2?-1:1;
 const at=i=>Math.sin(i*2.4)*.5,x=at(n)+(at(n+1)-at(n))*u,z=dir*(1.45-2.9*u);
 const y=u<.72?.22*(1-u/.72)+Math.sin(u/.72*Math.PI)*.34:Math.sin((u-.72)/.56*Math.PI)*.3;
 const paddle=(px,pz,c)=>{const p=P(px,.2,pz),r=.13*p[2];g.fillStyle='#6b4226';g.fillRect(p[0]-r*.2,p[1]+r*.7,r*.4,r*1.1);g.fillStyle=c;g.beginPath();g.ellipse(p[0],p[1],r,r*1.05,0,0,7);g.fill()};
 const far=dir>0?x:at(n+1),near=dir>0?at(n+1):x;
 paddle(far*.9,-1.5,'#1d1f24');
 const net=()=>{poly([[-.91,0,0],[.91,0,0],[.91,.15,0],[-.91,.15,0]],'#0008');line([-.91,.15,0],[.91,.15,0],'#fff',3)};
 const shadow=()=>{const p=P(x,0,z);if(Math.abs(z)<1.37){g.fillStyle='#0006';g.beginPath();g.ellipse(p[0],p[1],p[2]*.035,p[2]*.014,0,0,7);g.fill()}};
 const ball=()=>{const p=P(x,y+.03,z);trail.unshift([p[0],p[1],p[2]*.03]);trail.length=Math.min(trail.length,9);
  trail.forEach(([a,b,r],i)=>{g.globalAlpha=(1-i/9)**2;g.fillStyle='#ff7a1a';g.beginPath();g.arc(a,b,r*(1-i/14),0,7);g.fill()});g.globalAlpha=1};
 if(z<0){shadow();ball();net()}else{net();shadow();ball()}
 paddle(near*.9,1.5,'#c4151c');
});

/* spin lab: the same serve-height ball with topspin, none or backspin */
const lab=$('#lab'),NOTES={1:'Topspin dips early, then kicks forward off the table. Answer it with a chop.',0:'No spin follows a plain arc and bounces evenly.','-1':'Backspin floats, then checks on the bounce. Answer it with a loop.'};
let spin=1,started=0,path=[];
function fly(k){
 let x=0,y=.3,vx=3.6,vy=1.3,hit=0;const out=[[x,y]],dt=1/120;
 for(let i=0;i<300&&x<2.74;i++){
  vy+=(-9.81-k*4.5)*dt;vx*=1-.25*dt;x+=vx*dt;y+=vy*dt;
  if(y<0&&!hit){hit=1;y=0;vy=-vy*.85;vx*=1+k*.3}
  if(y<-.05)break;out.push([x,y]);
 }
 return out;
}
function choose(k){
 spin=k;path=fly(k);started=performance.now()/1000;$('#labNote').textContent=NOTES[k];
 all('[data-spin]').forEach((b,i)=>{const on=+b.dataset.spin===k;b.setAttribute('aria-pressed',on);if(on)$('.thumb').style.transform=`translateX(${i*100}%)`});
 if(still)drawLab(1e9);
}
function drawLab(t){
 const [g,w,h]=fit(lab),s=(w-24)/2.9,base=h-50,P=(x,y)=>[12+x*s,base-y*Math.min(s,h*1.1)];
 g.fillStyle='#1565c8';g.fillRect(12,base,2.74*s,8);
 g.fillStyle='#dfe8f5';g.fillRect(...P(1.37,.1525),2,.1525*Math.min(s,h*1.1));
 const i=Math.min(path.length-1,Math.max(0,Math.floor(((t-started)%2.2)*90)));
 g.setLineDash([3,7]);g.strokeStyle={1:'#ff2d55',0:'#ff7a1a','-1':'#19c3ff'}[spin];g.lineWidth=2;g.beginPath();path.forEach((p,n)=>n?g.lineTo(...P(...p)):g.moveTo(...P(...p)));g.stroke();g.setLineDash([]);
 const [bx,by]=P(...path[still?path.length-1:i]);
 g.fillStyle={1:'#ff2d55',0:'#ff7a1a','-1':'#19c3ff'}[spin];g.beginPath();g.arc(bx,by-7,9,0,7);g.fill();
 const a=(t*spin*14)%7;g.strokeStyle='#140800';g.beginPath();g.moveTo(bx,by-7);g.lineTo(bx+Math.cos(a)*9,by-7+Math.sin(a)*9);g.stroke();
}
all('[data-spin]').forEach(b=>b.onclick=()=>choose(+b.dataset.spin));
choose(1);loop(lab,drawLab);

/* reveals, counters, nav, hover light */
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}}),{threshold:.12});
all('.reveal').forEach(e=>seen.observe(e));
if(!still)all('[data-count]').forEach(e=>{const n=+e.dataset.count,t0=performance.now();const up=t=>{const u=Math.min(1,(t-t0)/1200);e.textContent=Math.round(n*u);if(u<1)requestAnimationFrame(up)};requestAnimationFrame(up)});
let lastY=0;
addEventListener('scroll',()=>{
 const y=scrollY;$('.nav').classList.toggle('away',y>lastY&&y>200);lastY=y;
 $('.progress').style.transform=`scaleX(${y/Math.max(1,document.documentElement.scrollHeight-innerHeight)})`;
},{passive:true});
if(fine&&!still){
 all('.card').forEach(c=>{
  c.onpointermove=e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   c.style.setProperty('--x',x*100+'%');c.style.setProperty('--y',y*100+'%');c.style.transform=`perspective(900px) rotateX(${(.5-y)*4}deg) rotateY(${(x-.5)*4}deg)`};
  c.onpointerleave=()=>c.style.transform='';
 });
 all('.magnetic').forEach(b=>{
  b.onpointermove=e=>{const r=b.getBoundingClientRect();b.style.translate=`${(e.clientX-r.left-r.width/2)*.15}px ${(e.clientY-r.top-r.height/2)*.25}px`};
  b.onpointerleave=()=>b.style.translate='';
 });
}
$('#join').onsubmit=e=>{e.preventDefault();location.href='play.html#room='+$('#room').value.trim().toUpperCase()};

// club board: stays hidden where there is no server or store
fetch('/api/scores?day='+new Date().toLocaleDateString('en-CA')).then(r=>r.ok?r.json():Promise.reject()).then(top=>{
 $('.board').replaceChildren(...(top.length?top:[{name:'No scores yet today'}]).map(t=>{
  const li=document.createElement('li');li.textContent=t.name;
  if(t.score!==undefined)li.append(Object.assign(document.createElement('b'),{textContent:t.score}));
  return li}));
 $('#board').hidden=false;
}).catch(()=>{});
