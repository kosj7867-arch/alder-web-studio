/* Shared by the clinic pages: dates, local storage, Google Sheet loading, open-now status, menu, popup, larger text */
'use strict';
const $=i=>document.getElementById(i),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Storage: kept only in the visitor's browser. If storage is blocked, it lives in memory until the page changes. */
const mem={};
const store={
  get(k,d){try{const v=localStorage.getItem(CFG.key+k);if(v!==null)return JSON.parse(v)}catch{}return k in mem?mem[k]:d},
  set(k,v){mem[k]=v;try{localStorage.setItem(CFG.key+k,JSON.stringify(v));return true}catch{return false}},
  del(k){delete mem[k];try{localStorage.removeItem(CFG.key+k)}catch{}},
  clear(){for(const k in mem)delete mem[k];try{Object.keys(localStorage).filter(k=>k.startsWith(CFG.key)).forEach(k=>localStorage.removeItem(k))}catch{}}
};
/* All dates use the clinic's time zone. REPLACE 'America/Los_Angeles' if your clinic is elsewhere. */
const TZ='America/Los_Angeles';
const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(window.__now||Date.now())).map(x=>[x.type,x.value]));return{day:`${p.year}-${p.month}-${p.day}`,min:+p.hour*60+ +p.minute}};
const utc=d=>new Date(d+'T00:00:00Z'),add=(d,n)=>{const t=utc(d);t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)},dow=d=>utc(d).getUTCDay();
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const day=(d,y)=>`${DOW[dow(d)]}, ${MON[+d.slice(5,7)-1]} ${+d.slice(8)}${y?', '+d.slice(0,4):''}`;
const dot=d=>`${MON[+d.slice(5,7)-1]} ${+d.slice(8)}, ${d.slice(0,4)}`;
/* Minutes since midnight for a 24-hour "HH:MM" string, and back */
const M=t=>{const[a,b]=String(t).split(':');return+a*60+ +b},T=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
/* 12-hour display: 08:00 → 8:00 AM */
const T12=t=>{const m=typeof t==='number'?t:M(t);const h=Math.floor(m/60),r=m%60;return `${((h+11)%12)+1}:${String(r).padStart(2,'0')} ${h<12?'AM':'PM'}`};
/* U.S. holidays the clinic is closed. Update this list once a year. Observed dates included. */
const HOLI={
  '2026-01-01':'New Year’s Day','2026-01-19':'Martin Luther King Jr. Day','2026-02-16':'Presidents’ Day','2026-05-25':'Memorial Day','2026-06-19':'Juneteenth','2026-07-03':'Independence Day (observed)','2026-09-07':'Labor Day','2026-11-26':'Thanksgiving','2026-11-27':'Day after Thanksgiving','2026-12-25':'Christmas Day',
  '2027-01-01':'New Year’s Day','2027-01-18':'Martin Luther King Jr. Day','2027-02-15':'Presidents’ Day','2027-05-31':'Memorial Day','2027-06-18':'Juneteenth (observed)','2027-07-05':'Independence Day (observed)','2027-09-06':'Labor Day','2027-11-25':'Thanksgiving','2027-11-26':'Day after Thanksgiving','2027-12-24':'Christmas Day (observed)'
};
/* Content: defaults in data.js → values from Google Sheets (if connected) or the demo admin screen */
const DB={};
function csv(t){const R=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===','){r.push(c);c=''}else if(x==='\n'){r.push(c);R.push(r);r=[];c=''}else if(x!=='\r')c+=x}if(c||r.length){r.push(c);R.push(r)}const h=(R.shift()||[]).map(s=>s.trim());return R.filter(r=>r.some(s=>s.trim())).map(r=>Object.fromEntries(h.map((k,i)=>[k,(r[i]??'').trim()])))}
/* Reads 2027-01-08, Jan 8 2027, January 8, 2027, 1/8/2027 and 1/8. A date without a year is matched to the nearest year. */
const ymd=s=>{s=String(s??'').trim();let y,a,b;let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)[,y,a,b]=m;
  else if(m=s.match(/^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?$/)){a=MON.findIndex(x=>x.toLowerCase()===m[1].slice(0,3).toLowerCase())+1;b=m[2];y=m[3]}
  else if(m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))[,a,b,y]=m;
  else if(m=s.match(/^(\d{1,2})\/(\d{1,2})$/)){[,a,b]=m}
  else if(m=s.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/))[,y,a,b]=m;
  else return '';
  if(!a||!b)return '';
  if(!y){const t=new Date;y=t.getFullYear();const d=(new Date(y,a-1,b)-t)/864e5;if(d<-180)y++;else if(d>185)y--}
  return +a>=1&&+a<=12&&+b>=1&&+b<=31?`${y}-${String(+a).padStart(2,'0')}-${String(+b).padStart(2,'0')}`:''};
async function load(){
  for(const k in DATA)DB[k]=CFG.sheet?DATA[k]:store.get('data.'+k,DATA[k]);
  if(!CFG.sheet)return;
  await Promise.all(Object.entries(SHEET).map(async([k,[tab,fn]])=>{try{const u=CFG.sheet.includes('{tab}')?CFG.sheet.replace('{tab}',encodeURIComponent(tab)):`https://docs.google.com/spreadsheets/d/${CFG.sheet}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;const r=await fetch(u);if(!r.ok)throw r.status;const v=fn(csv(await r.text()));if(v)DB[k]=v}catch(e){console.warn('Could not read sheet — using defaults:',tab,e)}}));
}
const save=(k,v)=>{DB[k]=v;return store.set('data.'+k,v)};
/* Opening hours: {o,c} in minutes. null = closed that day */
const allOff=d=>(DB.closures||[]).find(c=>c.who==='all'&&c.date===d);
function hours(d){const c=allOff(d);if(c)return null;const h=HOLI[d]?DB.hours.holiday:DB.hours[dow(d)];return h?{o:M(h[0]),c:M(h[1]),why:HOLI[d]}:null}
function nextOpen(d){for(let i=1;i<20;i++){const n=add(d,i),h=hours(n);if(h)return{n,h,i}}}
function status(){
  const n=now(),h=hours(n.day),W=CFG.word,next=()=>{const x=nextOpen(n.day);return x?`Opens ${x.i===1?'tomorrow':day(x.n)} at ${T12(x.h.o)}`:''};
  if(!h){const why=allOff(n.day)?.memo||HOLI[n.day]||(dow(n.day)?'':'Sunday');return{on:false,a:'Closed today',b:`${why?why+' · ':''}${next()}`}}
  if(n.min<h.o)return{on:false,a:`Opens at ${T12(h.o)}`,b:`Open until ${T12(h.c)}`};
  if(n.min>=h.c)return{on:false,a:'Closed for today',b:next()};
  const l=CFG.lunch;if(l&&h.c>M(l[1])&&n.min>=M(l[0])&&n.min<M(l[1]))return{on:false,a:'At lunch',b:`Back at ${T12(l[1])}`};
  return{on:true,a:`${W==='open'?'Open now':'Open now'}`,b:`Closes at ${T12(h.c)}`};
}
/* Toast message */
const tip=document.createElement('div');tip.className='toast';tip.setAttribute('role','status');document.body.append(tip);let tipT;
function toast(m){tip.textContent=m;tip.classList.add('on');clearTimeout(tipT);tipT=setTimeout(()=>tip.classList.remove('on'),3000)}
async function copy(t,m='Copied'){try{await navigator.clipboard.writeText(t);toast(m)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();toast(ok?m:'Copying is blocked here. Press and hold the text to copy it.')}}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-toast]');if(b){e.preventDefault();toast(b.dataset.toast);return}
  const a=e.target.closest('a[href^="#"]');if(a){const g=$(a.getAttribute('href').slice(1));if(g){e.preventDefault();g.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}
});
/* Menu and larger text */
{const hd=document.querySelector('header.top'),mb=document.querySelector('.menu');
if(mb)mb.addEventListener('click',()=>{const o=hd.classList.toggle('open');mb.setAttribute('aria-expanded',o);mb.textContent=o?'Close':'Menu'});
const big=on=>{document.body.classList.toggle('big',on);$$('.bigbtn').forEach(b=>{b.setAttribute('aria-pressed',on);b.textContent=on?'Reset text size':'Larger text'})};
big(store.get('big',false));$$('.bigbtn').forEach(b=>b.addEventListener('click',()=>{const v=!document.body.classList.contains('big');store.set('big',v);big(v)}))}
/* Homepage popup: disappears on its own after its end date */
function popup(){const p=DB.popup,t=now().day;if(!$('pop')||!p||!p.on||(p.from&&t<p.from)||(p.to&&t>p.to)||store.get('popoff')===t+p.title)return;
  $('pop').innerHTML=`<div role="dialog" aria-label="Notice"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>${p.to?`<small>This notice shows until ${esc(day(p.to))}</small>`:''}<div><button data-x="1">Don’t show again today</button><button data-x="0">Close</button></div></div>`;$('pop').hidden=false;
  $('pop').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x==='1')store.set('popoff',t+p.title);$('pop').hidden=true}}
function showStatus(){const s=status();$$('[data-status]').forEach(e=>{e.innerHTML=`<b>${esc(s.a)}</b><span>${esc(s.b)}</span>`;e.classList.toggle('on',s.on)})}
/* Notices: pinned first, then newest */
const notices=()=>[...DB.notices].sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(b.date>a.date?1:-1));
function boot(fn){load().then(()=>{fn();showStatus();popup();setInterval(showStatus,30000)})}
