'use strict';
const $=s=>document.querySelector(s), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=a=>(Math.random()*2-1)*a;
// ITTF dimensions, metres
// player forgiveness by level: paddle auto-reach, hit radius, effect of incoming spin; opponent reaction delay
const SMASH_Y=1.0; // contact height that can be smashed
const HELP=[.75,.6,.45],REACH=[.27,.23,.19],SPIN_EFFECT=[.06,.18,.4],REACT=[.16,.1,.05];
const TL=2.74,TW=1.525,TH=.76,NH=.1525,NW=TW+.305,R=.02,G=9.81,DT=1/240;
const LEVELS=[{name:'CLUB',speed:1.5,err:.17,pace:.15,miss:.09},{name:'NATIONAL',speed:2.6,err:.11,pace:.45,miss:.035},{name:'WORLD CLASS',speed:4.2,err:.07,pace:.75,miss:.01}];
const cfg={level:1,best:3,marker:1,cam:0,sound:1,mode:0,style:0,points:11,speed:1,fx:1,table:0,ball:0,assist:1,gfx:0,spinfx:1,shake:1,vol:1,sens:1,zoom:1,paddle:0,floor:0,fps:0};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('rally')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('rally',JSON.stringify({...cfg,...kept}))}catch(e){}};
const blank={matches:0,wins:0,rally:0,speed:0,target:0};
let rec={...blank};try{Object.assign(rec,JSON.parse(localStorage.getItem('rally-rec')||'{}'))}catch(e){}
const saveRec=()=>{try{localStorage.setItem('rally-rec',JSON.stringify(rec))}catch(e){}};
// opponent = level adjusted by playing style (and never misses in practice)
function opp(){
 const L={...LEVELS[cfg.level]};
 if(cfg.style===1){L.pace=Math.min(1,L.pace+.25);L.err*=1.3}
 if(cfg.style===2){L.speed*=1.25;L.miss*=.5;L.pace*=.4}
 if(cfg.mode){L.miss=0;L.err=.03;L.speed=Math.max(L.speed,8)}
 return L;
}

