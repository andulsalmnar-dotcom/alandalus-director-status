{
const $=i=>document.getElementById(i),MIN=6e4,KEY='office-ui';
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const clock=t=>new Date(t).toLocaleTimeString('ar-u-nu-latn',{hour:'numeric',minute:'2-digit',hour12:true});
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const SRC={manual:'أضافه السكرتير',google:'Google Calendar',outlook:'Outlook',planner:'Planner'};
const DUR=[[15,'15 دقيقة'],[30,'30 دقيقة'],[60,'ساعة'],[0,'بدون وقت']];

const day0=t=>new Date(t).setHours(0,0,0,0);
const iso=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const plus=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return +d};
const DF=(t,o)=>new Date(t).toLocaleDateString('ar-u-nu-latn-ca-gregory',o);
const dayName=t=>{const n=Math.round((day0(t)-day0(Date.now()))/864e5);return n===0?'اليوم':n===1?'غدًا':n===-1?'أمس':DF(t,{weekday:'long',day:'numeric',month:'long'})};
function month(){const d=new Date();return{k:'month',a:iso(new Date(d.getFullYear(),d.getMonth(),1)),b:iso(new Date(d.getFullYear(),d.getMonth()+1,0))}}
function week(){const d=day0(Date.now()),a=plus(d,-new Date(d).getDay());return{k:'week',a:iso(a),b:iso(plus(a,6))}}
const PER={day:['اليوم',()=>({k:'day',a:iso(Date.now()),b:iso(Date.now())})],week:['هذا الأسبوع',week],month:['هذا الشهر',month],all:['الكل',()=>({k:'all',a:'',b:''})]};
// what the office shares comes from the database; only screen choices and drafts stay in this browser
let S={ov:null,ev:[],rq:[],view:'man',tab:'wait',fe:null,ferr:'',miss:null,mw:'',rep:month()},B=null,back=null,role=null;
const UI=['view','tab','fe','miss','mw'];
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch(e){}

const shown=()=>true;
const ended=e=>e.a!=null&&e.b<=Date.now();
const evs=()=>S.ev.filter(e=>shown(e)&&e.on&&e.res!=='missed'&&e.a!=null&&e.b>e.a);
const at=t=>evs().filter(e=>e.a<=t&&t<e.b).sort((x,y)=>y.b-x.b)[0];
function status(){
  const n=Date.now();
  if(S.ov&&S.ov.until!=null&&n>=S.ov.until)S.ov=null;
  if(S.ov?.s==='free')return{s:'free'};
  let end=S.ov?S.ov.until:at(n)?.b,e;
  if(S.ov&&end==null)return{s:'busy',end:null};
  if(end==null)return{s:'free'};
  while(e=at(end))end=e.b;
  return{s:'busy',end};
}
const by=st=>S.rq.filter(r=>r.st===st);

const card=(r,btn)=>`<li><h3>${esc(r.name)}</h3><small>${r.why?esc(r.why)+'، ':''}طلب الساعة ${clock(r.at)}</small>${btn}</li>`;

function man(st){
  const busy=st.s==='busy',m=by('mgr');
  $('man').innerHTML=`<p class="who">المدير</p><div class="sw" role="group" aria-label="حالتك"><button id="busy" data-a="busy" aria-pressed="${busy}">مشغول</button><button id="free" data-a="free" aria-pressed="${!busy}">متاح</button></div>
<p>${busy?(st.end?`تعود متاحًا الساعة ${clock(st.end)}`:'مشغول حتى تغيّرها بنفسك'):'لا يدخل أحد قبل موافقتك'}</p>
${S.ov?.s==='busy'?`<div class="row chips" role="group" aria-label="مدة الانشغال">${DUR.map(([d,t])=>`<button class="b" id="d${d}" data-a="dur" data-v="${d}" aria-pressed="${S.ov.m===d}">${t}</button>`).join('')}</div>`:''}
<h2>يطلبون الدخول</h2>${m.length?`<ul class="list">${m.map(r=>card(r,`<div class="row"><button class="b go" id="y${r.id}" data-a="yes" data-v="${r.id}">يتفضّل</button><button class="b" id="n${r.id}" data-a="no" data-v="${r.id}">ليس الآن</button></div>`)).join('')}</ul>`:'<p class="none">لا أحد الآن. يظهر هنا من يرسله السكرتير، ومن يطلب الدخول وأنت متاح.</p>'}`;
}
function sec(st){
  const busy=st.s==='busy',w=by('wait'),m=by('mgr'),c=by('come');let h;
  if(S.tab==='wait'){
    h=`<p class="now ${st.s}">${busy?'المدير مشغول'+(st.end?` حتى ${clock(st.end)}`:''):'المدير متاح'}</p><div class="row chips"><button class="b" id="flip" data-a="${busy?'free':'busy'}">${busy?'اجعله متاحًا':'اجعله مشغولًا'}</button></div>
<h2>المنتظرون</h2>${w.length?`${busy?'<p class="none">ترسل الطلب عندما يصبح المدير متاحًا.</p>':''}<ul class="list">${w.map(r=>card(r,`${r.no?'<br><small>قال المدير: ليس الآن</small>':''}<div class="row"><button class="b go" id="s${r.id}" data-a="send" data-v="${r.id}" ${busy?'disabled':''}>أرسله إلى المدير</button><button class="b" id="x${r.id}" data-a="del" data-v="${r.id}">احذف</button></div>`)).join('')}</ul>`:'<p class="none">لا أحد في الانتظار. يظهر هنا من يضغط «أبلغني عندما يتاح».</p>'}
${m.length?`<h2>عند المدير</h2><ul class="list">${m.map(r=>card(r,'<p>ينتظر موافقة المدير</p>')).join('')}</ul>`:''}
${c.length?`<h2>وافق المدير</h2><ul class="list">${c.map(r=>card(r,`<div class="row"><button class="b" id="e${r.id}" data-a="in" data-v="${r.id}">دخل</button></div>`)).join('')}</ul>`:''}`;
  }else if(S.tab==='rep')h=repTab();
  else{
    const l=S.ev.filter(shown).sort((x,y)=>(x.a??1/0)-(y.a??1/0)),ask=l.filter(e=>ended(e)&&!e.res),up=l.filter(e=>!ended(e)&&!e.res);
    const del=e=>`<button class="b" id="k${e.id}" data-a="delev" data-v="${e.id}" aria-label="احذف ${esc(e.t)}">احذف</button>`;
    h=`${S.fe?evForm():'<div class="row chips"><button class="b go" id="add" data-a="add">أضف موعدًا</button></div>'}
${ask.length?`<h2>هل تمّت هذه المواعيد؟</h2><ul class="list">${ask.map(e=>`<li><h3>${esc(e.t)}</h3><small>${when(e)}</small>${S.miss===e.id?`<form class="ef" data-f="miss" novalidate><label>سبب عدم الإتمام (اختياري)<input id="mw" name="reason" autocomplete="off" maxlength="80" placeholder="مثال: اعتذر الضيف…" value="${esc(S.mw)}"></label><div class="row"><button class="b go" id="mk">احفظ</button><button class="b" type="button" id="mx" data-a="missx">رجوع</button></div></form>`:`<div class="row"><button class="b go" id="o${e.id}" data-a="ok" data-v="${e.id}">تم</button><button class="b" id="m${e.id}" data-a="miss" data-v="${e.id}">لم يتم</button>${del(e)}</div>`}</li>`).join('')}</ul>`:''}
<h2>المواعيد القادمة</h2><p class="none">شغّل المفتاح ليصبح الضوء أحمر وقت الموعد.</p>${up.length?`<ul class="list">${up.map(e=>`<li class="ev"><div><h3 id="t${e.id}">${esc(e.t)}</h3><small>${when(e)}، ${SRC[e.src]}</small></div><button class="swt" role="switch" id="v${e.id}" data-a="ev" data-v="${e.id}" aria-checked="${e.on}" aria-labelledby="t${e.id}"></button>${e.src==='planner'&&e.a!=null?`<div class="tm"><label>من<input type="time" id="a${e.id}" data-t="a" data-v="${e.id}" value="${hm(e.a)}"></label><label>إلى<input type="time" id="b${e.id}" data-t="b" data-v="${e.id}" value="${hm(e.b)}"></label></div>${e.b<=e.a?'<p role="alert">اجعل وقت النهاية بعد البداية.</p>':''}`:''}<div class="row tl">${e.src==='manual'?`<button class="b" id="g${e.id}" data-a="edit" data-v="${e.id}" aria-label="عدّل ${esc(e.t)}">عدّل</button>`:''}${del(e)}</div></li>`).join('')}</ul>`:'<p class="none">لا توجد مواعيد قادمة. اضغط «أضف موعدًا».</p>'}
<h2>ربط التقويمات</h2><p class="none">Google Calendar وOutlook وPlanner غير مربوطة بعد. اكتب المواعيد هنا حتى يتم الربط.</p>`;
  }
  $('sec').innerHTML=`<p class="who">السكرتير</p><div class="tabs"><button id="tw" data-a="tab" data-v="wait" aria-pressed="${S.tab==='wait'}">المنتظرون</button><button id="tc" data-a="tab" data-v="cal" aria-pressed="${S.tab==='cal'}">المواعيد</button><button id="tr" data-a="tab" data-v="rep" aria-pressed="${S.tab==='rep'}">التقرير</button></div>${h}`;
}
const when=e=>e.a==null?'بلا وقت':`${dayName(e.a)}، ${clock(e.a)} إلى ${clock(e.b)}`;
function evForm(){
  const f=S.fe;
  return`<form class="ef" data-f="ev" novalidate><h2>${f.id?'تعديل الموعد':'موعد جديد'}</h2><label>عنوان الموعد<input id="ft" name="title" autocomplete="off" maxlength="80" placeholder="مثال: اجتماع مع ولي أمر…" value="${esc(f.t)}"></label>
<label>التاريخ<input type="date" id="fd" name="date" value="${esc(f.d)}"></label><div class="tm"><label>من<input type="time" id="fa" name="from" value="${esc(f.a)}"></label><label>إلى<input type="time" id="fb" name="to" value="${esc(f.b)}"></label></div>
<label class="ck"><input type="checkbox" id="fo" name="red" ${f.on?'checked':''}>اجعل الضوء أحمر وقت الموعد</label>${S.ferr?`<p id="ferr" role="alert">${S.ferr}</p>`:''}
<div class="row"><button class="b go" id="fs">${f.id?'احفظ التعديل':'أضف الموعد'}</button><button class="b" type="button" id="fx" data-a="addx">رجوع</button></div></form>`;
}
const GR=[['done','تمّت'],['missed','لم تتم'],['plan','مجدولة'],['ask','بانتظار التأكيد']];
const kind=e=>e.res||(ended(e)?'ask':'plan');
function repData(){
  const{a,b}=S.rep,lo=a?+new Date(a+'T00:00'):-1/0,hi=b?plus(new Date(b+'T00:00'),1):1/0,n=Date.now();
  const l=S.ev.filter(shown).filter(e=>{const t=e.a??n;return t>=lo&&t<hi}).sort((x,y)=>(x.a??1/0)-(y.a??1/0));
  return GR.map(([k,t])=>({k,t,l:l.filter(e=>kind(e)===k)}));
}
const perText=()=>{const f=d=>DF(d+'T00:00',{day:'numeric',month:'long',year:'numeric'}),{a,b}=S.rep;return a&&b?(a===b?f(a):`من ${f(a)} إلى ${f(b)}`):a?`من ${f(a)}`:b?`حتى ${f(b)}`:'كل المواعيد'};
const framed=!!window.claude?.use;
function repTab(){
  const g=repData(),n=g.reduce((s,x)=>s+x.l.length,0),bad=S.rep.a&&S.rep.b&&S.rep.a>S.rep.b;
  return`<h2>تقرير المواعيد</h2><div class="row chips" role="group" aria-label="الفترة">${Object.entries(PER).map(([k,[t]])=>`<button class="b" id="p-${k}" data-a="per" data-v="${k}" aria-pressed="${S.rep.k===k}">${t}</button>`).join('')}</div>
<div class="tm"><label>من<input type="date" id="ra" data-r="a" value="${S.rep.a}"></label><label>إلى<input type="date" id="rb" data-r="b" value="${S.rep.b}"></label></div>${bad?'<p role="alert">اجعل تاريخ النهاية بعد البداية.</p>':''}
<dl class="cnt">${g.map(x=>`<div><dt>${x.t}</dt><dd>${x.l.length}</dd></div>`).join('')}</dl>
${framed?'<p class="none">حفظ التقرير بصيغة PDF أو Excel يعمل من الموقع الرسمي.</p>':`<div class="row"><button class="b go" id="pdf" data-a="pdf" ${n?'':'disabled'}>اطبع أو احفظ PDF</button><button class="b" id="xls" data-a="xls" ${n?'':'disabled'}>نزّل Excel</button></div>`}
${n?g.filter(x=>x.l.length).map(x=>`<h2>${x.t}</h2><ul class="list">${x.l.map(e=>`<li><h3>${esc(e.t)}</h3><small>${when(e)}، ${SRC[e.src]}</small>${e.why?`<p>السبب: ${esc(e.why)}</p>`:''}${e.res?`<div class="row tl"><button class="b" id="u${e.id}" data-a="unres" data-v="${e.id}" aria-label="ألغِ نتيجة ${esc(e.t)}">غيّر النتيجة</button></div>`:''}</li>`).join('')}</ul>`).join(''):'<p class="none">لا توجد مواعيد في هذه الفترة.</p>'}`;
}
function paper(){
  const g=repData();
  $('paper').innerHTML=`<img src="logo.png" alt="شركة الأندلس التعليمية" width="560" height="321"><h1>تقرير مواعيد المدير العام</h1><p>${perText()}</p><p>${g.map(x=>`${x.t}: ${x.l.length}`).join('، ')}</p>${g.filter(x=>x.l.length).map(x=>`<h2>${x.t}</h2><table><thead><tr><th>الموعد</th><th>التاريخ</th><th>الوقت</th><th>المصدر</th>${x.k==='missed'?'<th>السبب</th>':''}</tr></thead><tbody>${x.l.map(e=>`<tr><td>${esc(e.t)}</td><td>${e.a==null?'بلا وقت':DF(e.a,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</td><td>${e.a==null?'':clock(e.a)+' إلى '+clock(e.b)}</td><td>${SRC[e.src]}</td>${x.k==='missed'?`<td>${esc(e.why||'')}</td>`:''}</tr>`).join('')}</tbody></table>`).join('')}<p>صدر التقرير ${DF(Date.now(),{day:'numeric',month:'long',year:'numeric'})} الساعة ${clock(Date.now())}</p>`;
}
let lib;
const loadX=()=>lib??=new Promise((ok,no)=>{const c=document.createElement('script');c.src='xlsx.mini.min.js';c.onload=ok;c.onerror=()=>{lib=null;no()};document.head.append(c)});
async function excel(){
  try{await loadX()}catch(e){toast('تعذّر تجهيز الملف. تحقق من الاتصال ثم حاول مرة أخرى.',false);return}
  const g=repData(),rows=[['الموعد','النتيجة','التاريخ','من','إلى','المصدر','السبب']];
  for(const x of g)for(const e of x.l)rows.push([e.t,x.t,e.a==null?'':iso(e.a),e.a==null?'':hm(e.a),e.a==null?'':hm(e.b),SRC[e.src],e.why||'']);
  const ws=XLSX.utils.aoa_to_sheet(rows),sm=XLSX.utils.aoa_to_sheet([['تقرير مواعيد المدير العام'],[perText()],[],...g.map(x=>[x.t,x.l.length])]),wb=XLSX.utils.book_new();
  ws['!cols']=[34,16,13,9,9,18,30].map(wch=>({wch}));ws['!autofilter']={ref:ws['!ref']};sm['!cols']=[{wch:44},{wch:10}];
  wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,sm,'الملخص');XLSX.utils.book_append_sheet(wb,ws,'المواعيد');
  XLSX.writeFile(wb,`تقرير-المواعيد-${iso(Date.now())}.xlsx`);
}
let seen='';
const sig=()=>{const s=status();return s.s+s.end+S.ev.filter(ended).length};
function draw(){
  const f=document.activeElement,id=f?.id,pos=f?.type==='text'?f.selectionStart:null,st=status();
  man(st);sec(st);
  const cnt={man:by('mgr').length,sec:by('wait').length};
  $('nav').innerHTML=[['man','المدير'],['sec','السكرتير']].map(([k,t])=>`<button id="n-${k}" data-a="view" data-v="${k}" aria-pressed="${S.view===k}">${t}${cnt[k]?`<i>${cnt[k]}</i>`:''}</button>`).join('');
  for(const k of['man','sec'])$(k).classList.toggle('on',S.view===k);
  document.title=(cnt.man&&role!=='secretary'?`(${cnt.man}) `:role==='secretary'&&cnt.sec?`(${cnt.sec}) `:'')+'مكتب المدير العام';
  if(id&&$(id)&&document.activeElement!==$(id)){$(id).focus({preventScroll:true});if(pos!=null)$(id).setSelectionRange(pos,pos)}
  seen=sig();keep();
}
function keep(){try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(UI.map(k=>[k,S[k]]))))}catch(e){}}
let tt;
function toast(t,un=true){$('undo').hidden=!un;$('toast').firstElementChild.textContent=t;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,7000)}
const set=(v,o)=>Object.assign(S.rq.find(r=>r.id===+v)||{},o);
const drop=v=>{S.rq=S.rq.filter(r=>r.id!==+v)};
const find=v=>S.ev.find(e=>e.id===+v);
const hold=m=>S.ov={s:'busy',m,until:m?Date.now()+m*MIN:null};
const A={
  view:v=>{S.view=v;scrollTo(0,0)},tab:v=>S.tab=v,
  busy:()=>{if(status().s!=='busy')hold(30)},
  free:()=>{if(status().s==='free')return;const e=at(Date.now());S.ov=e?{s:'free',until:e.b}:null},
  dur:v=>hold(+v),
  yes:v=>set(v,{st:'come',no:false}),no:v=>set(v,{st:'wait',no:true}),
  send:v=>set(v,{st:'mgr',no:false}),in:v=>drop(v),
  del:v=>{const r=S.rq.find(x=>x.id===+v);back=['rq',{...r}];drop(v);toast(`حُذف طلب ${r.name}`)},
  ev:v=>{const e=S.ev.find(x=>x.id===+v);e.on=!e.on;if(e.on&&e.a==null){e.a=Math.ceil(Date.now()/(30*MIN))*30*MIN;e.b=e.a+60*MIN}},
  add:()=>{const a=Math.ceil((Date.now()+1)/(30*MIN))*30*MIN,b=a+60*MIN;S.ferr='';S.fe={id:null,t:'',d:iso(a),a:hm(a),b:day0(b)===day0(a)?hm(b):'23:59',on:true}},
  addx:()=>{S.fe=null;S.ferr=''},
  edit:v=>{const e=find(v);S.ferr='';S.fe={id:e.id,t:e.t,d:iso(e.a),a:hm(e.a),b:hm(e.b),on:e.on}},
  delev:v=>{const e=find(v);back=['ev',{...e}];S.ev=S.ev.filter(x=>x!==e);if(S.fe?.id===e.id)S.fe=null;toast(e.src==='manual'?`حُذف «${e.t}»`:`حُذف «${e.t}» من هنا، ويبقى في ${SRC[e.src]}`)},
  ok:v=>Object.assign(find(v),{res:'done',why:''}),miss:v=>{S.miss=+v;S.mw=''},missx:()=>S.miss=null,
  unres:v=>{const e=find(v);e.res=null;e.why='';S.tab='cal'},
  per:v=>S.rep=PER[v][1](),pdf:()=>{paper();print()},xls:excel
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;A[a](b.dataset.v);draw();push();if(a==='add'||a==='edit'){$('ft').focus();$('ft').scrollIntoView({block:'center'})}if(a==='miss')$('mw').focus()});
function saveEv(){
  const f=S.fe,t=f.t.trim(),a=+new Date(f.d+'T'+f.a),b=+new Date(f.d+'T'+f.b);
  const[m,id]=!t?['اكتب عنوان الموعد.','ft']:!f.d?['اختر تاريخ الموعد.','fd']:isNaN(a)?['حدّد وقت البداية.','fa']:isNaN(b)?['حدّد وقت النهاية.','fb']:b<=a?['اجعل وقت النهاية بعد البداية.','fb']:['',''];
  S.ferr=m;if(m){draw();$(id).focus();return}
  const o={t,a,b,on:f.on},clash=S.ev.find(e=>shown(e)&&e.id!==f.id&&e.a!=null&&e.res!=='missed'&&e.a<b&&a<e.b);
  if(f.id)Object.assign(find(f.id),o);else S.ev.push({id:Date.now(),src:'manual',res:null,why:'',...o});
  const w=f.id?'حُفظ التعديل':'أُضيف الموعد';S.fe=null;draw();push();toast(clash?`${w}، ويتعارض مع «${clash.t}»`:w,false);$('add')?.focus({preventScroll:true});
}
document.addEventListener('submit',e=>{
  const k=e.target.dataset.f;if(!k)return;e.preventDefault();if(k==='ev')return saveEv();
  if(k==='miss'){Object.assign(find(S.miss),{res:'missed',why:S.mw.trim()});S.miss=null;S.mw='';draw();push()}
});
document.addEventListener('input',e=>{if(e.target.id==='mw')S.mw=e.target.value;const k={ft:'t',fd:'d',fa:'a',fb:'b'}[e.target.id];if(S.fe&&k)S.fe[k]=e.target.value;if(S.fe&&e.target.id==='fo')S.fe.on=e.target.checked;keep()});
document.addEventListener('change',e=>{const q=e.target.dataset.r;if(q){S.rep={...S.rep,k:'',[q]:e.target.value};draw();return}const t=e.target.dataset.t;if(!t||!e.target.value)return;const v=S.ev.find(x=>x.id===+e.target.dataset.v),[h,m]=e.target.value.split(':'),d=new Date(v.a);d.setHours(h,m,0,0);v[t]=+d;draw();push()});
$('undo').onclick=()=>{if(back){const[k,o]=back;if(!S[k].some(x=>x.id===o.id))S[k].push(o);back=null;push()}$('toast').hidden=true;draw()};

// ---- database ----
const db=supabase.createClient(DB_URL,DB_KEY),copy=o=>JSON.parse(JSON.stringify(o)),iz=t=>t==null?null:new Date(t).toISOString();
const share=()=>copy({ov:S.ov,ev:S.ev,rq:S.rq});
const must=({data,error})=>{if(error)throw error;return data};
const evRow=e=>({id:e.id,source:e.src,title:e.t,starts_at:iz(e.a),ends_at:iz(e.b),turns_red:e.on,result:e.res,reason:e.why||''});
let line=Promise.resolve(),busyWrites=0,miss=0;

async function pull(){
  if(!role||busyWrites)return;
  try{
    const[st,ev,rq]=(await Promise.all([db.from('director_state').select('override,minutes,until_at').eq('id',1).single(),
      db.from('events').select('id,source,title,starts_at,ends_at,turns_red,result,reason').order('starts_at',{ascending:false}).limit(1000),
      db.from('requests').select('id,name,subject,status,declined,created_at').neq('status','closed').gte('created_at',iz(day0(Date.now()))).order('created_at')])).map(must);
    if(busyWrites)return;
    const until=st.until_at&&+new Date(st.until_at);
    const n={ov:st.override&&(!until||until>Date.now())?{s:st.override,m:st.minutes,until}:null,
      ev:ev.map(e=>({id:e.id,src:e.source,t:e.title,a:+new Date(e.starts_at),b:+new Date(e.ends_at),on:e.turns_red,res:e.result,why:e.reason})),
      rq:rq.map(q=>({id:q.id,name:q.name,why:q.subject,st:q.status,no:q.declined,at:+new Date(q.created_at)}))};
    const first=!B,same=B&&JSON.stringify(n)===JSON.stringify(B);
    B=copy(n);if(!same||JSON.stringify(share())!==JSON.stringify(n)){Object.assign(S,n);draw()}
    miss=0;$('net').hidden=true;if(first)document.body.dataset.in='1';
  }catch(e){
    if(++miss>1||!B)$('net').hidden=false;
  }
}
// sends only what this action changed since the last read
function push(){
  const now=share();busyWrites++;
  line=line.then(async()=>{
    const old=B,jobs=[],by=l=>new Map(l.map(x=>[x.id,x])),dif=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);B=now;
    if(dif(now.ov,old.ov))jobs.push(db.from('director_state').update({override:now.ov?.s??null,minutes:now.ov?.m??null,until_at:iz(now.ov?.until),updated_at:iz(Date.now())}).eq('id',1));
    const oe=by(old.ev),ne=by(now.ev),oq=by(old.rq),nq=by(now.rq);
    const up=now.ev.filter(e=>dif(e,oe.get(e.id))).map(evRow),gone=old.ev.filter(e=>!ne.has(e.id)).map(e=>e.id);
    if(up.length)jobs.push(db.from('events').upsert(up));
    if(gone.length)jobs.push(db.from('events').delete().in('id',gone));
    for(const q of now.rq)if(dif(q,oq.get(q.id)))jobs.push(db.from('requests').update({status:q.st,declined:!!q.no}).eq('id',q.id));
    for(const q of old.rq)if(!nq.has(q.id))jobs.push(db.from('requests').update({status:'closed'}).eq('id',q.id));
    (await Promise.all(jobs)).forEach(must);
  }).catch(()=>toast('لم يُحفظ التغيير. تحقق من الاتصال ثم أعد المحاولة.',false)).finally(()=>{if(!--busyWrites)pull()});
}

function gate(msg=''){role=null;B=null;Object.assign(S,{ov:null,ev:[],rq:[]});delete document.body.dataset.in;$('login').hidden=false;$('lerr').textContent=msg}
async function enter(){
  const{data,error}=await db.rpc('my_role');
  if(error){gate('تعذّر الاتصال. حاول مرة أخرى.');return}
  if(!data){await db.auth.signOut();gate('هذا الحساب غير مضاف إلى مكتب المدير. اطلب إضافته من المسؤول.');return}
  role=data;document.body.dataset.role=role;if(role!=='admin')S.view=role==='manager'?'man':'sec';
  $('login').hidden=true;$('lpass').value='';await pull();
}
$('login').addEventListener('submit',async e=>{
  e.preventDefault();const email=$('lmail').value.trim(),password=$('lpass').value;
  if(!email||!password){$('lerr').textContent='اكتب البريد وكلمة المرور.';(email?$('lpass'):$('lmail')).focus();return}
  $('lgo').disabled=true;$('lgo').textContent='جارٍ الدخول…';$('lerr').textContent='';
  const{error}=await db.auth.signInWithPassword({email,password});
  if(error)$('lerr').textContent=error.status===400?'البريد أو كلمة المرور غير صحيحة.':'تعذّر الدخول. تحقق من الاتصال ثم حاول مرة أخرى.';else await enter();
  $('lgo').disabled=false;$('lgo').textContent='دخول';
});
$('out').onclick=async()=>{await db.auth.signOut({scope:'local'});gate()};
db.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&role)gate()});
setInterval(()=>{if(role&&B&&sig()!==seen)draw()},2000);
let tick=0;setInterval(()=>{if(++tick%(document.hidden?5:1)===0)pull()},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()});
addEventListener('online',pull);
db.auth.getSession().then(({data})=>data.session?enter():gate());
}
