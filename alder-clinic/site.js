/* Each page runs only the parts it needs */
const doc=i=>DB.doctors.find(d=>d.id===i);
const planOf=(d,date)=>{const w=dow(date);return w?d.plan[w-1]:'--'};
/* That doctor's morning/afternoon state on a date. '-' when off; closures override the weekly plan */
function part(d,date){let[a,b]=planOf(d,date);const h=hours(date);if(!h)return'--';if(dow(date)===6||h.c<=M('13:00'))b='-';
  for(const c of DB.closures)if(c.date===date&&(c.who===d.id)){if(c.part!=='PM')a='-';if(c.part!=='AM')b='-'}return a+b}
function slots(d,date){const p=part(d,date),h=hours(date),R=[];if(!h)return R;const sat=dow(date)===6;
  if(p[0]==='o')for(let m=M('08:00');m<M('12:00');m+=30)R.push(T(m));
  if(p[1]==='o')for(let m=M('13:00');m<=M('16:00');m+=30)R.push(T(m));return R.filter(t=>M(t)>=h.o&&M(t)<h.c)}
/* Appointment requests. In the demo they live only on this device. First open seeds three fictional requests. */
function books(){let B=store.get('books',null);if(B&&B.some(b=>!b.seed||b.date>=now().day))return B;
  const mine=(B||[]).filter(b=>!b.seed),S=[['Jordan Avery','noh',1,'Pending'],['Casey Morgan','seo',2,'Pending'],['Taylor Brooks','chae',1,'Confirmed']].map(([name,id,skip,state],i)=>{const d=doc(id);let date=now().day,k=0,s=[];while(k<skip||!s.length){date=add(date,1);s=slots(d,date);if(s.length)k++;if(k>=skip&&s.length)break}
    return{id:'seed'+i,seed:true,code:'DEMO-'+(101+i),dept:d.dept,doc:id,date,time:s[Math.min(i*2+1,s.length-1)],name,phone:'(503) 555-010'+(i+1),first:i!==1,state,at:now().day}});
  B=[...S,...mine];store.set('books',B);return B}
const taken=(id,date)=>books().filter(b=>b.doc===id&&b.date===date&&b.state!=='Canceled').map(b=>b.time);
const goReserve=(o)=>{store.set('pick',o)};
document.addEventListener('click',e=>{const a=e.target.closest('[data-reserve]');if(!a)return;if(CFG.reserveLink){e.preventDefault();window.open(CFG.reserveLink,'_blank','noopener')||(location.href=CFG.reserveLink);return}goReserve(a.dataset.reserve?JSON.parse(a.dataset.reserve):{})},true);
const face=d=>`<div class="ph sf" style="--c:${d.color}" aria-hidden="true">${esc(d.initial||d.name[0])}</div>`;
const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

/* Body finder */
function bodyFinder(){if(!$('dots'))return;const B={"neck":[50.0,25.5],"chest":[53.66,33.26],"back":[50.0,43.34],"shoulder":[36.31,30.84],"wrist":[29.0,54.6],"knee":[44.13,66.59],"elbow":[68.52,43.37],"hip":[55.18,52.34],"ankle":[56.1,80.57]};
const P=[['shoulder','Shoulder','os','You can’t lift your arm, or it aches at night',['seo','moon'],'Range-of-motion check, X-ray or ultrasound','When it started and which movements are hard','l'],
['neck','Neck','ns','Your neck feels stiff or pain travels down your arm',['noh'],'Neurologic check, X-ray','Which fingers are numb and on which side',''],
['elbow','Elbow','os','Pain when you lift or twist something',['moon'],'Hands-on exam, ultrasound','The work or sport you do most',''],
['wrist','Wrist & hand','os','A dull ache in the wrist or tingling fingertips',['moon'],'Motion and sensation check, X-ray','Whether your work uses your hands heavily','l'],
['back','Back','ns','Back pain, or pain that shoots down your leg',['noh'],'Neurologic check, X-ray or MRI','Whether it is worse when you sit or when you walk',''],
['hip','Hip','os','Trouble sitting cross-legged, or groin pain',['seo'],'Motion check, X-ray','Whether you are walking shorter distances than before',''],
['knee','Knee','os','Stairs are hard, or the knee is swollen',['seo'],'Joint exam, X-ray','Any past injury, and when it swells','l'],
['ankle','Ankle & foot','os','A sprain, or pain when you walk',['seo','moon'],'Hands-on exam, X-ray','The date you hurt it and the shoes you wear',''],
['chest','Chest & abdomen','im','Chest tightness or stomach discomfort',['chae'],'Blood pressure, ECG, blood tests','Your medications and recent results. If chest pain is severe, call 911 right away','']];
$('dots').innerHTML=P.map((p,i)=>`<button class="dot ${p[7]}" data-i="${i}" aria-pressed="false" aria-label="${p[1]}" style="left:${B[p[0]][0]}%;top:${B[p[0]][1]}%"><span>${p[1]}</span></button>`).join('');
$('chips').innerHTML=P.map((p,i)=>`<button data-i="${i}" aria-pressed="false">${p[1]}</button>`).join('');
const sel=i=>{const p=P[i];$$('#dots button,#chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.i==i));
$('res').innerHTML=`<h3 class="sf">${DEPT[p[2]]}</h3><p>${p[3]}</p><dl><div><dt>Providers</dt><dd>${p[4].map(d=>esc(doc(d).name)).join(', ')}</dd></div><div><dt>First visit</dt><dd>${p[5]}</dd></div><div><dt>Have ready</dt><dd>${p[6]}</dd></div></dl><p class="go2"><a class="btn pet" href="reserve.html" data-reserve='${JSON.stringify({dept:p[2],doc:p[4].length===1?p[4][0]:''})}'>Book ${DEPT[p[2]]}</a><a class="lnk" href="dept-${p[2]}.html">Department details</a></p>`};
[$('dots'),$('chips')].forEach(e=>e.addEventListener('click',v=>{const b=v.target.closest('button');if(b)sel(b.dataset.i)}));sel(6)}

/* Doctors in clinic today (or on the next clinic day) */
function todayDocs(){const el=$('today');if(!el)return;let d=now().day;const h=hours(d);if(!h||now().min>=h.c)d=nextOpen(d).n;const isT=d===now().day;
$('todayh').innerHTML=`<span style="white-space:nowrap">${isT?'Today · ':''}${day(d)}</span> · Clinic physicians`;
el.innerHTML=DB.doctors.map(x=>({x,p:part(x,d)})).filter(({p})=>p.includes('o')).map(({x,p})=>`<li><a href="doctors.html#d-${x.id}">${face(x)}<div><b>${esc(x.name)}</b><span>${DEPT[x.dept]}</span><i>${[p[0]==='o'&&'AM',p[1]==='o'&&'PM'].filter(Boolean).join(', ')}</i></div></a></li>`).join('')}

/* Weekly timetable (next 6 days, closures applied) */
let docF='';
function timetable(){const el=$('tb');if(!el)return;const only=el.dataset.dept,t=now().day;let s=t;if(dow(s)===0||!hours(s)&&dow(s)===6||(hours(s)&&dow(s)===6&&now().min>=hours(s).c))do s=add(s,1);while(dow(s)!==1);
const mon=add(s,-(dow(s)-1)),W=[0,1,2,3,4,5].map(i=>add(mon,i)),N={o:'Clinic',s:'Surgery'};
if($('fil')){$('fil').innerHTML=[['','All'],...Object.entries(DEPT)].map(([k,n])=>`<button data-f="${k}" aria-pressed="${docF===k}">${n}</button>`).join('');$('fil').onclick=e=>{const b=e.target.closest('button');if(b){docF=b.dataset.f;timetable()}}}
el.innerHTML='<div class="tr th"><span style="text-align:left">'+esc(`Week of ${MON[+mon.slice(5,7)-1]} ${+mon.slice(8)}`)+'</span>'+W.map(d=>`<span class="${d===t?'t':''}">${DOW[dow(d)]} <small>${+d.slice(8)}</small></span>`).join('')+'</div>'+
DB.doctors.filter(d=>(!docF||d.dept===docF)&&(!only||d.dept===only)).map(d=>`<div class="tr" id="d-${d.id}"><div class="dr">${face(d)}<div><b>${esc(d.name)}<small>${esc(d.role)}, ${DEPT[d.dept]}</small></b><p>${esc(d.field)} · ${esc(d.cert)}</p><p class="say">${esc(d.say)}</p><a class="lnk" href="reserve.html" data-reserve='${JSON.stringify({dept:d.dept,doc:d.id})}'>Book a visit</a></div></div>${W.map(x=>{const p=part(d,x),q=planOf(d,x);return`<div class="sl" data-d="${DOW[dow(x)]}">${(dow(x)===6?['AM']:['AM','PM']).map((a,j)=>{const off=p[j]!==q[j],c=p[j];return`<i class="${off?'x':c==='-'?'':c}" aria-label="${DOW[dow(x)]} ${a} ${off?'Day off':N[c]||'Off'}">${off?'Off':c==='-'?'–':a}</i>`}).join('')}</div>`}).join('')}</div>`).join('');
if(location.hash.startsWith('#d-'))$(location.hash.slice(1))?.scrollIntoView({block:'center'})}

/* Tour */
function tour(){const el=$('fl');if(!el)return;const F=JSON.parse(el.dataset.f),im=$$('#fimg img');
const show=i=>{$$('button',el).forEach((b,k)=>b.setAttribute('aria-pressed',k===i));im.forEach((m,k)=>{m.classList.toggle('on',k===i);if(k===i)m.loading='eager'})};
el.innerHTML=F.map((f,i)=>`<li><button aria-pressed="false" data-i="${i}"><b>${f[0]}</b><div><strong>${f[1]}</strong><span>${f[2]}</span></div></button></li>`).join('');
el.addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(+b.dataset.i)});show(+el.dataset.on||0)}

/* Tabs */
function tabs(){const t=$('tabs');if(!t)return;const B=[...t.children],P=[...$('pans').children],go=i=>{B.forEach((x,k)=>x.setAttribute('aria-selected',k===i));P.forEach((x,k)=>x.hidden=k!==i)};
B.forEach((b,i)=>b.addEventListener('click',()=>go(i)));const h=B.findIndex(b=>'#'+b.dataset.h===location.hash);if(h>=0)go(h)}

/* Records checklist: HIPAA-style authorization. Demo guidance only — not legal advice. */
function papers(){const f=$('paper');if(!f)return;
const calc=()=>{const w=f.who.value,s=f.st.value,R=[];$('stbox').hidden=w!=='fam';let h='',n='';
if(w==='me'){h='Requesting your own records';R.push(['Government-issued photo ID','Driver’s license, state ID or passport'],['Signed authorization form','Complete one at the front desk or bring a printed copy']);}
else if(w==='fam'){h={'ok':'You are the patient’s spouse, parent or adult child','minor':'Requesting for a patient under 18','deceased':'Requesting as the patient’s personal representative','incap':'Requesting because the patient cannot sign'}[s];
 if(s==='minor'){R.push(['Your photo ID',''],['Proof of parenthood or guardianship','Birth certificate or court guardianship order'],['Parent or guardian signature on the authorization','An adult signs on the patient’s behalf']);n='For patients under 18, a parent or legal guardian signs the authorization.'}
 else if(s==='deceased'){R.push(['Your photo ID',''],['Proof of personal representative status','Death certificate plus will, court appointment or next-of-kin affidavit'],['Signed authorization','The personal representative signs on the patient’s behalf']);n='A personal representative is the executor of the estate, or the next of kin when there is no estate.'}
 else if(s==='incap'){R.push(['Your photo ID',''],['Proof of authority','Healthcare power of attorney or legal guardianship letter'],['Signed authorization','The representative signs on the patient’s behalf']);n='Bring the document that names you as the patient’s authorized decision-maker.'}
 else{R.push(['Your photo ID',''],['Signed patient authorization','The patient signs the HIPAA authorization naming you'],['Proof of relationship (if asked)','A birth or marriage certificate may be requested']);n='An adult child or spouse may be asked for proof of relationship.'}}
else{h='Requesting as an authorized representative';R.push(['Your photo ID',''],['Signed HIPAA authorization from the patient','Must name who may receive the records, what records, and an expiry date'],['Copy of the patient’s photo ID','May be requested to verify the signature']);n='Friends, employers, attorneys and family members not listed above need the patient’s written authorization. We cannot release records without it.'}
$('pout').innerHTML=`<h3 class="sf">${h}</h3><ol>${R.map(r=>`<li><b>${r[0]}</b>${r[1]?`<span>${r[1]}</span>`:''}</li>`).join('')}</ol>${n?`<p class="note">${n}</p>`:''}<button class="btn pet" id="pcopy" type="button">Copy checklist</button>`;
$('pcopy').onclick=()=>copy(`[Alder Clinic — What to bring]\n${R.map(r=>'- '+r[0]).join('\n')}`,'Copied. Paste it into a note or text message.');};
f.addEventListener('change',calc);f.addEventListener('submit',e=>e.preventDefault());calc()}

/* Self-pay prices (USD) */
function prices(){const el=$('plist');if(!el)return;const cats=['All',...new Set(DB.prices.map(p=>p.cat))];let c='All';
const usd=p=>p.lo===p.hi||!p.hi?'$'+p.lo.toLocaleString('en-US'):`$${p.lo.toLocaleString('en-US')}–$${p.hi.toLocaleString('en-US')}`;
const draw=()=>{const q=$('pq').value.trim().replace(/\s/g,'').toLowerCase();$('pcat').innerHTML=cats.map(k=>`<button aria-pressed="${k===c}" data-c="${esc(k)}">${esc(k)}</button>`).join('');
const L=DB.prices.filter(p=>(c==='All'||p.cat===c)&&(!q||(p.name+p.cat).replace(/\s/g,'').toLowerCase().includes(q)));
el.innerHTML=L.length?L.map(p=>`<tr><td data-l="Category">${esc(p.cat)}</td><td data-l="Item"><b>${esc(p.name)}</b></td><td data-l="Unit">${esc(p.unit)}</td><td data-l="Price (USD)" class="n">${usd(p)}</td><td data-l="Notes">${esc(p.memo)}</td><td data-l="Updated">${esc(dot(p.date))}</td></tr>`).join(''):'<tr><td colspan="6">No matching items. Call the front desk and we will look it up for you.</td></tr>';
$('pdate').textContent='Most recently updated: '+dot([...DB.prices].map(p=>p.date).sort().pop()||'')};
$('pcat').addEventListener('click',e=>{const b=e.target.closest('button');if(b){c=b.dataset.c;draw()}});$('pq').addEventListener('input',draw);draw()}

/* Notices */
function news(){const s=$('news3');if(s)s.innerHTML=notices().slice(0,3).map(n=>`<li><a href="notice.html#${esc(n.id)}"><time>${esc(dot(n.date))}</time><b>${esc(n.title)}</b>${arrow}</a></li>`).join('');
const l=$('news');if(l){l.innerHTML=notices().map(n=>`<details id="${esc(n.id)}"><summary><span>${n.pin?'<em>Pinned</em>':''}${esc(n.title)}</span><time>${esc(dot(n.date))}</time></summary><p>${esc(n.text)}</p></details>`).join('');const h=location.hash.slice(1),t=(h&&$(h))||l.firstElementChild;if(t)t.open=true}}

/* Book a visit: department → provider → date & time → contact → sent */
function reserve(){const el=$('rsv');if(!el)return;const S={dept:'',doc:'',date:'',time:'',step:1,first:true,name:'',phone:'',...store.get('pick',{})};store.del('pick');if(S.doc)S.dept=doc(S.doc).dept;S.step=S.doc?3:S.dept?2:1;
let ym=now().day.slice(0,7);const first=add(now().day,1),last=add(now().day,42);
const docs=()=>DB.doctors.filter(d=>d.dept===S.dept),nextFree=d=>{for(let x=first;x<=last;x=add(x,1)){if(slots(d,x).some(t=>!taken(d.id,x).includes(t)))return x}return''};
const free=x=>{if(x<first||x>last)return 0;const d=doc(S.doc);return slots(d,x).filter(t=>!taken(d.id,x).includes(t)).length};
const cal=()=>{const f=ym+'-01',w=dow(f),n=new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5),0)).getUTCDate(),p=add(f,-1).slice(0,7),q=add(f,n).slice(0,7);
return`<div class="cal"><div class="cm"><button type="button" data-ym="${p}" aria-label="Previous month" ${p<first.slice(0,7)?'disabled':''}>‹</button><b>${MON[+ym.slice(5,7)-1]} ${ym.slice(0,4)}</b><button type="button" data-ym="${q}" aria-label="Next month" ${q>last.slice(0,7)?'disabled':''}>›</button></div><div class="cg">${DOW.map(y=>`<span>${y}</span>`).join('')}${'<i></i>'.repeat(w)}${Array.from({length:n},(_,i)=>{const d=`${ym}-${String(i+1).padStart(2,'0')}`,k=free(d);return`<button type="button" data-date="${d}" ${k?'':'disabled'} aria-pressed="${S.date===d}" aria-label="${day(d)}${k?` ${k} slots available`:HOLI[d]?' '+HOLI[d]:' no openings'}">${i+1}${HOLI[d]?'<small>Closed</small>':''}</button>`}).join('')}</div></div>`};
const times=()=>{if(!S.date)return'<p class="note">Pick a date to see appointment times.</p>';const d=doc(S.doc),k=taken(d.id,S.date),L=slots(d,S.date),g=(n,f)=>{const x=L.filter(f);return x.length?`<h4>${n}</h4><div class="ts">${x.map(t=>`<button type="button" data-time="${t}" ${k.includes(t)?'disabled':''} aria-pressed="${S.time===t}">${T12(t)}</button>`).join('')}</div>`:''};return`<b class="dd">${day(S.date)}</b>`+g('Morning',t=>M(t)<M('12:00'))+g('Afternoon',t=>M(t)>=M('12:00'))};
const head=(n,t,v)=>`<h3><i>${n}</i>${t}${v&&S.step!==n?`<span>${esc(v)}</span><button type="button" data-step="${n}">Change</button>`:''}</h3>`;
const draw=()=>{if(S.step===5){el.innerHTML=`<div class="done"><h3 class="sf">We’ve received your request</h3><p>Someone from the clinic will call to confirm your appointment.</p><dl><div><dt>Request no.</dt><dd>${esc(S.code)}</dd></div><div><dt>Visit</dt><dd>${DEPT[S.dept]} · ${esc(doc(S.doc).name)}</dd></div><div><dt>Date</dt><dd>${day(S.date,1)} ${T12(S.time)}</dd></div><div><dt>Requested by</dt><dd>${esc(S.name)}, ${esc(S.phone)}</dd></div></dl><p class="demo"><b>This is a demo screen.</b> Nothing was sent to a clinic — your request is stored only on this device. Open the <a href="admin.html">Admin demo</a> to see the request appear there.</p><div class="bt"><a class="btn pet" href="#mine" id="gm">View my requests</a><button class="lnk" type="button" id="again">Start a new request</button></div></div>`;$('again').onclick=()=>{Object.assign(S,{dept:'',doc:'',date:'',time:'',step:1});draw()};$('gm').addEventListener('click',()=>{$('mn').value=S.name;$('mp').value=S.phone;$('mf').requestSubmit()});return}
el.innerHTML=`<section class="${S.step===1?'on':''}">${head(1,'Which department?',DEPT[S.dept])}${S.step===1?`<div class="op">${Object.entries(DEPT).map(([k,n])=>`<button type="button" data-dept="${k}"><b>${n}</b><span>${{os:'Shoulder, wrist, knee, ankle',ns:'Neck, back, numbness',rm:'Post-op rehab, walking',im:'Blood pressure, diabetes, exams'}[k]}</span></button>`).join('')}</div><p class="note">Not sure which one? Try the <a class="lnk" href="index.html#find">body finder</a> on the home page.</p>`:''}</section>
<section class="${S.step===2?'on':''}">${head(2,'Choose a provider',S.doc&&doc(S.doc).name)}${S.step===2?`<div class="op dc">${docs().map(d=>{const n=nextFree(d);return`<button type="button" data-doc="${d.id}" ${n?'':'disabled'}>${face(d)}<div><b>${esc(d.name)}</b><span>${esc(d.field)}</span><em>${n?`Earliest opening: ${day(n)}`:'No openings within 6 weeks'}</em></div></button>`}).join('')}</div>`:''}</section>
<section class="${S.step===3?'on':''}">${head(3,'Date & time',S.time&&`${day(S.date)} ${T12(S.time)}`)}${S.step===3?`<div class="dt">${cal()}<div class="tm">${times()}</div></div>`:''}</section>
<section class="${S.step===4?'on':''}">${head(4,'Contact details')}${S.step===4?`<form id="rf" novalidate><div class="ff"><label>Name<input id="rn" name="name" autocomplete="name" maxlength="40" value="${esc(S.name)}"></label><label>Mobile phone<input id="rp" name="tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="14" placeholder="(503) 555-0100" value="${esc(S.phone)}"></label></div><fieldset><legend>Have you visited Alder Clinic before?</legend><label><input type="radio" name="fv" value="1" ${S.first?'checked':''}> First visit</label><label><input type="radio" name="fv" value="0" ${S.first?'':'checked'}> I’ve been here before</label></fieldset><div class="agree"><label><input type="checkbox" id="ra"> I agree to the privacy notice (required)</label><ul><li><b>Purpose</b>Scheduling and confirming your appointment</li><li><b>Fields</b>Name, phone number, department and requested date</li><li><b>Retention</b>Deleted 30 days after the visit date</li><li><b>Refusal</b>Not required — call us and we will book by phone instead</li></ul></div><p class="note">Please don’t include symptoms here. We will talk about them in the exam room.</p><p class="er" id="re" role="alert"></p><button class="btn" id="rs">Send request</button></form>`:''}</section>`;
const f=$('rf');if(f){$('rp').addEventListener('input',e=>{const n=e.target.value.replace(/\D/g,'').slice(0,10);e.target.value=n.length>6?`(${n.slice(0,3)}) ${n.slice(3,6)}-${n.slice(6)}`:n.length>3?`(${n.slice(0,3)}) ${n.slice(3)}`:n.length?`(${n}`:'';S.phone=e.target.value});$('rn').addEventListener('input',e=>S.name=e.target.value.trim());f.addEventListener('change',e=>{if(e.target.name==='fv')S.first=e.target.value==='1'});
f.addEventListener('submit',async e=>{e.preventDefault();const er=(m,i)=>{$('re').textContent=m;$(i).focus()};if(!S.name)return er('Please enter your name.','rn');if(!/^\d{10}$/.test(S.phone.replace(/\D/g,'')))return er('Please check your phone number.','rp');if(!$('ra').checked)return er('Please check the privacy consent box. If you prefer not to share this online, you can book by phone.','ra');
if(taken(S.doc,S.date).includes(S.time)){S.time='';S.step=3;draw();toast('That time was just taken. Please choose another.');return}
const B=books(),n=Math.max(200,...B.filter(b=>!b.seed).map(b=>+b.code.split('-')[1]||0))+1,b={id:'b'+Date.now(),code:'REQ-'+n,dept:S.dept,doc:S.doc,date:S.date,time:S.time,name:S.name,phone:S.phone,first:S.first,state:'Pending',at:now().day};
if(CFG.reserveSend){$('rs').disabled=true;try{const r=await fetch(CFG.reserveSend,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw r.status}catch{$('rs').disabled=false;return er('We couldn’t send your request just now. Please call to book.','rs')}}
store.set('books',[...B,b]);S.code=b.code;S.step=5;draw();el.scrollIntoView({block:'start'})})}};
const next=(o,s)=>{Object.assign(S,o);S.step=s;draw();const t=el.querySelector('section.on');if(t&&innerWidth<860)t.scrollIntoView({behavior:'smooth',block:'start'})};
const openDoc=(id)=>{const x=nextFree(doc(id));ym=(x||first).slice(0,7);next({doc:id,date:x,time:''},3)};
el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.dept){S.dept=d.dept;S.doc='';const L=docs();L.length===1?openDoc(L[0].id):next({},2)}else if(d.doc)openDoc(d.doc);else if(d.ym){ym=d.ym;draw()}else if(d.date){S.date=d.date;S.time='';draw()}else if(d.time)next({time:d.time},4);else if(d.step){const s=+d.step;S.step=s;draw()}});
if(S.doc){const x=nextFree(doc(S.doc));ym=(x||first).slice(0,7);S.date=x}draw();
/* Check my request */
const mf=$('mf'),mine=()=>{const n=$('mn').value.trim(),p=$('mp').value.replace(/\D/g,''),o=$('mo');if(!n||!p){o.innerHTML='<p class="note">Enter both your name and phone number.</p>';return}const L=books().filter(b=>b.name===n&&b.phone.replace(/\D/g,'')===p);
o.innerHTML=L.length?`<ul>${L.map(b=>`<li><div><em class="s-${b.state.toLowerCase()}">${b.state==='Pending'?'Waiting for confirmation':b.state==='Confirmed'?'Appointment confirmed':'Canceled'}</em><b>${day(b.date)} ${T12(b.time)}</b><span>${DEPT[b.dept]} · ${esc(doc(b.doc).name)}, ${esc(b.code)}</span></div>${b.state!=='Canceled'?`<button type="button" data-c="${b.id}">Cancel request</button>`:''}</li>`).join('')}</ul>`:'<p class="note">No requests found for that name and phone number.</p>'};
mf.addEventListener('submit',e=>{e.preventDefault();mine()});$('mo').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;if(b.dataset.sure){store.set('books',books().map(x=>x.id===b.dataset.c?{...x,state:'Canceled'}:x));mine();if(S.step<5)draw()}else{b.dataset.sure=1;b.textContent='Really cancel?'}})}

boot(()=>{bodyFinder();todayDocs();timetable();tour();tabs();papers();prices();news();reserve();window.adminBoot?.()});
