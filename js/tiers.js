'use strict';
/* ---------- ranked tiers and the two leaderboards, shared by the home page and the game ---------- */
const TIERS=[['Bronze',0,'#c9803f','<path d="M7 11l5 4 5-4"/>'],['Silver',1050,'#b9c4d6','<path d="M7 9l5 4 5-4M7 13l5 4 5-4"/>'],
 ['Gold',1125,'#ffc531','<path d="M7 7l5 4 5-4M7 11l5 4 5-4M7 15l5 4 5-4"/>'],['Platinum',1200,'#45d6c4','<path d="M12 6l1.8 3.8 4 .5-3 2.8.8 4-3.6-2-3.6 2 .8-4-3-2.8 4-.5z"/>'],
 ['Diamond',1300,'#5ab0ff','<path d="M8 8h8l2 3-6 7-6-7zM6 11h12"/>'],['Champion',1400,'#ff5d73','<path d="M6 16l-1-8 4 3 3-5 3 5 4-3-1 8z"/>']];
const tierOf=r=>TIERS.filter(t=>r>=t[1]).length-1;
// a shield in the tier's colour with its own mark
function tierIcon(r){
 const [name,,colour,mark]=TIERS[tierOf(r)],s=document.createElement('span');s.className='tier';s.title=name;s.setAttribute('role','img');s.setAttribute('aria-label',name);
 s.innerHTML=`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${colour}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M12 1l10 3v8c0 6-4 9-10 11C6 21 2 18 2 12V4z" fill="${colour}" fill-opacity=".18"/>${mark}</svg>`;
 return s;
}
// rows are [text before, value]; names come from other players, so only ever as text
function boardRows(ol,rows,empty){
 ol.replaceChildren(...(rows.length?rows:[[empty]]).map(([name,value,icon])=>{
  const li=document.createElement('li'),b=document.createElement('b');li.textContent=name;
  if(value!==undefined){b.textContent=value;if(icon)b.prepend(icon);li.append(b)}
  return li}));
}
const getJSON=u=>fetch(u).then(r=>r.ok?r.json():Promise.reject());
const dailyRows=(ol,top)=>boardRows(ol,top.map(t=>[t.name,t.score]),'No scores yet today');
const rankRows=(ol,top)=>boardRows(ol,top.map(t=>[t.name,t.rating,tierIcon(t.rating)]),'No ranked matches yet');
function tierKey(el){if(el.childElementCount)return;el.replaceChildren(...TIERS.map(([n,min])=>{const s=document.createElement('span');s.append(tierIcon(min),` ${n}${min?' '+min:''}`);return s}))}
