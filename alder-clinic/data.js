/* Everything a clinic changes lives here. Edit this one file and every page updates.
   Demo content for Alder Clinic — names, hours and prices are fictional placeholders. */
const CFG={
  key:'alder:',word:'open',lunch:['12:00','13:00'],
  sheet:'',          // REPLACE: paste your Google Sheet ID. When set, the schedule, days off, notices, popup and self-pay prices are read from the sheet (see clinic-cms-google-sheet-en.xlsx).
  reserveLink:'',    // REPLACE: paste your booking URL (Calendly, Zocdoc, Acuity, your EMR portal…). When set, every "Book a Visit" button opens it instead of the demo form.
  reserveSend:''     // REPLACE: optional endpoint URL that receives appointment requests as JSON (Formspree, Netlify Forms, your own API). Leave empty for the local demo, which stores requests on this device only.
};
const DEPT={os:'Orthopedics',ns:'Spine & Neurosurgery',rm:'Rehab Medicine',im:'Internal Medicine'};
const DATA={
  /* Weekly opening hours, 24-hour times. 0 = Sunday … 6 = Saturday. holiday: null means closed. */
  hours:{0:null,1:['08:00','17:00'],2:['08:00','17:00'],3:['08:00','17:00'],4:['08:00','17:00'],5:['08:00','17:00'],6:['09:00','13:00'],holiday:null},
  /* plan: Monday to Saturday. First letter = morning, second = afternoon. o clinic, s surgery, - off */
  doctors:[
    {id:'seo',name:'Dr. Evelyn Seo',initial:'ES',role:'Medical Director',dept:'os',field:'Shoulder, hip & knee',cert:'Board-certified orthopedic surgeon',color:'#0f3f45',plan:['oo','os','oo','os','o-','o-'],say:'Bring a note of when it hurts and which movements set it off — it speeds up your visit.'},
    {id:'moon',name:'Dr. Marcus Moon',initial:'MM',role:'Attending Physician',dept:'os',field:'Wrist, elbow & ankle',cert:'Board-certified orthopedic surgeon',color:'#2c6a70',plan:['os','oo','s-','oo','oo','--'],say:'Knowing the date and how the injury happened helps us plan the exam.'},
    {id:'noh',name:'Dr. Hannah Noh',initial:'HN',role:'Attending Physician',dept:'ns',field:'Neck & back',cert:'Board-certified neurosurgeon',color:'#b8623a',plan:['oo','os','oo','-o','os','o-'],say:'If you have an MRI from another clinic, bring the disc with you.'},
    {id:'baek',name:'Dr. Lauren Baek',initial:'LB',role:'Attending Physician',dept:'rm',field:'Post-surgical rehab & gait',cert:'Board-certified physiatrist',color:'#0f3f45',plan:['oo','oo','oo','oo','oo','--'],say:'Wear the shoes you normally walk in so we can watch your gait.'},
    {id:'chae',name:'Dr. Daniel Chae',initial:'DC',role:'Attending Physician',dept:'im',field:'Chronic care & annual exams',cert:'Board-certified internist',color:'#2c6a70',plan:['oo','oo','o-','oo','oo','o-'],say:'Please bring your home blood pressure and glucose log if you keep one.'}
  ],
  /* Single-day closures. who: 'all' for the whole clinic, or a doctor id. part: 'All day' | 'AM' | 'PM' */
  closures:[],
  notices:[
    {id:'n1',date:'2026-12-14',pin:true,title:'New Year’s Day (Jan 1) — clinic closed',text:'Alder Clinic will be closed on Friday, January 1 for New Year’s Day. We reopen Saturday, January 2 from 9:00 AM to 1:00 PM. Inpatient visiting follows the holiday schedule.'},
    {id:'n2',date:'2026-12-07',title:'Please wear a mask when visiting inpatient rooms this winter',text:'If you have a cough or a fever, please hold off on visiting. Masks are available at the front desk on the first floor.'},
    {id:'n3',date:'2026-11-30',title:'The parking garage entrance has moved',text:'The Alder Street entrance is now exit-only. To enter, use the garage lane behind the building, off NW 18th Avenue.'},
    {id:'n4',date:'2026-11-16',title:'Ask for your forms at billing on the day of your visit',text:'Itemized receipts and visit summaries are printed on request at checkout. For copies of medical records, what you need depends on who is asking — start with the Records & Forms guide on the Patient Guide page.'}
  ],
  popup:{on:false,title:'New Year’s Day closure',text:'We will be closed on Friday, January 1. On Saturday, January 2 we are open from 9:00 AM to 1:00 PM.',from:'2026-12-22',to:'2027-01-01'},
  prices:[]
};
/* Self-pay price list: category, item, unit, low, high, notes (USD) */
DATA.prices=[
  ['Diagnostics & Exams','MRI — one spinal region','per scan',1250,1250,'May be covered by insurance; we confirm after your exam'],
  ['Diagnostics & Exams','MRI — knee','per scan',1100,1100,'May be covered by insurance; we confirm after your exam'],
  ['Diagnostics & Exams','Musculoskeletal ultrasound','per region',280,420,'Varies by region'],
  ['Therapy','Manual therapy (physical therapy)','45 min',150,150,'Session length may vary by therapist'],
  ['Therapy','Extracorporeal shockwave','per region',250,350,'Varies by region'],
  ['Inpatient','Private room upgrade','per night',450,450,'Meals billed separately'],
  ['Supplies','Knee brace','each',90,220,'Varies by product'],
  ['Prevention','Shingles vaccine (Shingrix)','per dose',180,240,'Exam required before vaccination'],
  ['Records & Forms','Standard medical letter','per letter',40,40,''],
  ['Records & Forms','Work or school excuse note','per note',25,25,''],
  ['Records & Forms','Disability / FMLA form','per form',60,90,'Varies by form'],
  ['Records & Forms','Medical records copy (1–5 pages)','first pages',15,15,'$0.50 per page after page 5'],
  ['Records & Forms','Imaging CD or USB copy','each',35,35,''],
  ['Records & Forms','Itemized statement','per statement',15,15,'No charge if requested at checkout']
].map(([cat,name,unit,lo,hi,memo],i)=>({id:'p'+i,cat,name,unit,lo,hi,memo,date:'2026-12-01'}));
/* Google Sheets tab names and how each tab is read. The template is clinic-cms-google-sheet-en.xlsx */
const docId=n=>{n=String(n||'').replace(/^Dr\.\s*/,'').trim();return DATA.doctors.find(d=>d.name===n||d.name.replace(/^Dr\.\s*/,'')===n)?.id};
const SHEET={
  doctors:['Schedule',r=>DATA.doctors.map(d=>{const n=d.name.replace(/^Dr\.\s*/,'');const x=r.find(q=>q['Physician']===d.name||q['Physician']===n);if(!x)return d;const f=s=>({'Clinic':'o','Surgery':'s'}[s]||'-');return{...d,plan:['Mon','Tue','Wed','Thu','Fri','Sat'].map(y=>f(x[y+' AM'])+f(x[y+' PM']))}})],
  closures:['Days Off',r=>r.map(x=>({who:x['Who']==='All'?'all':docId(x['Who']),date:ymd(x['Date']),part:x['When']||'All day',memo:x['Reason']})).filter(x=>x.who&&x.date)],
  notices:['Notices',r=>r.map((x,i)=>({id:'s'+i,date:ymd(x['Date']),title:x['Title'],text:x['Body'],pin:x['Pin to top']==='Yes'})).filter(x=>x.title&&x.date)],
  popup:['Popup',r=>r[0]&&{on:r[0]['Show']==='Yes',title:r[0]['Title'],text:r[0]['Body'],from:ymd(r[0]['Start date']),to:ymd(r[0]['End date'])}],
  prices:['Self-Pay',r=>{const n=s=>+String(s).replace(/[^\d.]/g,'')||0;const v=r.map((x,i)=>({id:'s'+i,cat:x['Category'],name:x['Item'],unit:x['Unit'],lo:n(x['Low']),hi:n(x['High']||x['Low']),memo:x['Notes'],date:ymd(x['Updated'])})).filter(x=>x.name);return v.length?v:null}]
};
