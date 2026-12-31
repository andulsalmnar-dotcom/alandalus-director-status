{
const $=i=>document.getElementById(i),MIN=6e4,KEY='director-v2';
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
const past=()=>{const d=day0(Date.now()),h=60*MIN,p=(id,src,t,n,a,b,res,why='')=>({id,src,t,a:plus(d,n)+a*h,b:plus(d,n)+b*h,on:true,res,why});
  return[p(5,'manual','اجتماع مديري المدارس',-1,9,10.5,'done'),p(6,'google','زيارة وفد الجامعة',-1,13,14,'missed','اعتذر الوفد'),p(7,'outlook','متابعة مشروع النقل',-2,11,12,null)]};
function fresh(){
  const h=30*MIN,n=Math.floor(Date.now()/h)*h,e=(id,src,t,a,b,on)=>({id,src,t,a,b,on,res:null,why:''});
  return{ver:3,ov:null,view:'emp',tab:'wait',form:false,err:'',me:null,draft:{name:'',why:''},fe:null,ferr:'',miss:null,mw:'',rep:month(),
    src:{google:true,outlook:true,planner:true},
    ev:[e(1,'outlook','اجتماع الميزانية',n,n+2*h,true),e(2,'google','مكالمة مع المورّد',n+3*h,n+4*h,false),
      e(3,'outlook','مقابلة مرشّح',n+5*h,n+7*h,true),e(4,'planner','مراجعة عقد الصيانة',null,null,false),...past()],
    rq:[{id:1,name:'سارة العتيبي',why:'توقيع خطاب',st:'wait',at:Date.now()-14*MIN},
      {id:2,name:'خالد الحربي',why:'',st:'wait',at:Date.now()-5*MIN}]};
}
function month(){const d=new Date();return{k:'month',a:iso(new Date(d.getFullYear(),d.getMonth(),1)),b:iso(new Date(d.getFullYear(),d.getMonth()+1,0))}}
function week(){const d=day0(Date.now()),a=plus(d,-new Date(d).getDay());return{k:'week',a:iso(a),b:iso(plus(a,6))}}
const PER={day:['اليوم',()=>({k:'day',a:iso(Date.now()),b:iso(Date.now())})],week:['هذا الأسبوع',week],month:['هذا الشهر',month],all:['الكل',()=>({k:'all',a:'',b:''})]};
let S,back=null;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.rq)S=fresh();
else if(S.ver!==3){for(const e of S.ev){e.res??=null;e.why??=''}S.ev.push(...past());Object.assign(S,{ver:3,fe:null,ferr:'',miss:null,mw:'',rep:month()})}

const shown=e=>e.src==='manual'||S.src[e.src];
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
const mine=()=>S.rq.find(r=>r.id===S.me);
const by=st=>S.rq.filter(r=>r.st===st);

function emp(st){
  const r=mine(),busy=st.s==='busy',come=r?.st==='come';let act,note='';
  const big=come?'تفضّل':busy?'مشغول':'متاح';
  const sub=come?'وافق المدير على دخولك الآن':busy?(st.end?`يتاح المدير الساعة ${clock(st.end)}`:'لم يُحدَّد وقت الانتهاء'):r?'':'اطلب الدخول، وانتظر موافقة المدير';
  if(r){
    const n={wait:0,mgr:1,come:2}[r.st];
    note=come?'':r.st==='mgr'?'طلبك عند المدير، انتظر موافقته.':r.no?'المدير لا يستطيع استقبالك الآن. ما زلت في قائمة الانتظار.':'أنت في قائمة الانتظار. أبقِ هذه الصفحة مفتوحة.';
    act=`<ol class="steps">${['في الانتظار','عند المدير','تفضّل'].map((t,i)=>`<li class="${i<=n?'did':''}" ${i===n?'aria-current="step"':''}>${t}</li>`).join('')}</ol>${note?`<p class="at">${note}</p>`:''}<button class="b ${come?'go':''}" id="end" data-a="${come?'done':'cancel'}">${come?'دخلت':'ألغِ طلبي'}</button>`;
  }else if(S.form)act=`<form id="ask" novalidate><label>اسمك<input id="name" name="visitor" autocomplete="name" maxlength="40" value="${esc(S.draft.name)}" ${S.err?'aria-invalid="true" aria-describedby="err"':''}></label>
${S.err?`<p class="err" id="err" role="alert">${S.err}</p>`:''}<label>الموضوع (اختياري)<input id="why" name="subject" autocomplete="off" maxlength="60" placeholder="مثال: توقيع خطاب…" value="${esc(S.draft.why)}"></label>
<div class="two"><button class="b go" id="sendreq">${busy?'أبلغني عندما يتاح':'أرسل الطلب'}</button><button class="b" id="back" type="button" data-a="close">رجوع</button></div></form>`;
  else act=`<button class="b go" id="openreq" data-a="open">${busy?'أبلغني عندما يتاح':'أريد الدخول'}</button>`;
  document.body.dataset.s=come?'free':st.s;
  document.title=come?'تفضّل، المدير ينتظرك':`${big}: حالة المدير العام`;
  if($('big').textContent!==big)$('big').textContent=big;
  if($('sub').textContent!==sub)$('sub').textContent=sub;
  $('act').innerHTML=act;
}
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
<h2>المواعيد القادمة</h2><p class="none">شغّل المفتاح ليصبح الضوء أحمر وقت الموعد.</p>${up.length?`<ul class="list">${up.map(e=>`<li class="ev"><div><h3 id="t${e.id}">${esc(e.t)}</h3><small>${when(e)}، ${SRC[e.src]}</small></div><button class="swt" role="switch" id="v${e.id}" data-a="ev" data-v="${e.id}" aria-checked="${e.on}" aria-labelledby="t${e.id}"></button>${e.src==='planner'&&e.a!=null?`<div class="tm"><label>من<input type="time" id="a${e.id}" data-t="a" data-v="${e.id}" value="${hm(e.a)}"></label><label>إلى<input type="time" id="b${e.id}" data-t="b" data-v="${e.id}" value="${hm(e.b)}"></label></div>${e.b<=e.a?'<p role="alert">اجعل وقت النهاية بعد البداية.</p>':''}`:''}<div class="row tl">${e.src==='manual'?`<button class="b" id="g${e.id}" data-a="edit" data-v="${e.id}" aria-label="عدّل ${esc(e.t)}">عدّل</button>`:''}${del(e)}</div></li>`).join('')}</ul>`:'<p class="none">لا توجد مواعيد قادمة. أضف موعدًا أو اربط تقويمًا.</p>'}
<h2>التقويمات المربوطة</h2><ul class="list">${Object.keys(S.src).map(k=>`<li class="src"><span><b translate="no">${SRC[k]}</b><br><small>${S.src[k]?'مربوط':'غير مربوط'}</small></span><button class="b" id="c${k}" data-a="src" data-v="${k}" aria-label="${S.src[k]?'افصل':'اربط'} ${SRC[k]}">${S.src[k]?'افصل':'اربط'}</button></li>`).join('')}</ul>`;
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
const EMP=!!$('act'),SHARED=['ver','made','ov','src','ev','rq'],EK=['form','err','me','draft'];
const sig=()=>{const s=status();return s.s+s.end+S.ev.filter(ended).length};
function draw(){
  const f=document.activeElement,id=f?.id,pos=f?.type==='text'?f.selectionStart:null,st=status();
  if(EMP)emp(st);else{man(st);sec(st);
  const cnt={man:by('mgr').length,sec:by('wait').length};
  $('nav').innerHTML=[['man','المدير'],['sec','السكرتير']].map(([k,t])=>`<button id="n-${k}" data-a="view" data-v="${k}" aria-pressed="${S.view===k}">${t}${cnt[k]?`<i>${cnt[k]}</i>`:''}</button>`).join('');
  for(const k of['man','sec'])$(k).classList.toggle('on',S.view===k)}
  if(id&&$(id)&&document.activeElement!==$(id)){$(id).focus({preventScroll:true});if(pos!=null)$(id).setSelectionRange(pos,pos)}
  seen=sig();keep();
}
// each page saves the shared data and its own fields only, so the two pages never overwrite each other's drafts
function keep(){try{
  const c=JSON.parse(localStorage.getItem(KEY))||{};
  for(const k in S)if(!(k in c)||SHARED.includes(k)||EK.includes(k)===EMP)c[k]=S[k];
  localStorage.setItem(KEY,JSON.stringify(c));
}catch(e){}}
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;const n=JSON.parse(e.newValue);for(const k of SHARED)S[k]=n[k];draw()});
let tt;
function toast(t,un=true){$('undo').hidden=!un;$('toast').firstElementChild.textContent=t;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,7000)}
const set=(v,o)=>Object.assign(S.rq.find(r=>r.id===+v)||{},o);
const drop=v=>{S.rq=S.rq.filter(r=>r.id!==+v);if(S.me===+v)S.me=null};
const snap=()=>back=JSON.stringify(S),find=v=>S.ev.find(e=>e.id===+v);
const hold=m=>S.ov={s:'busy',m,until:m?Date.now()+m*MIN:null};
const A={
  view:v=>{S.view=v;scrollTo(0,0)},tab:v=>S.tab=v,
  open:()=>{S.form=true;S.err=''},close:()=>{S.form=false;S.err=''},
  cancel:()=>drop(S.me),done:()=>drop(S.me),
  busy:()=>{if(status().s!=='busy')hold(30)},
  free:()=>{if(status().s==='free')return;const e=at(Date.now());S.ov=e?{s:'free',until:e.b}:null},
  dur:v=>hold(+v),
  yes:v=>set(v,{st:'come',no:false}),no:v=>set(v,{st:'wait',no:true}),
  send:v=>set(v,{st:'mgr',no:false}),in:v=>drop(v),
  del:v=>{snap();const r=S.rq.find(x=>x.id===+v);drop(v);toast(`حُذف طلب ${r.name}`)},
  ev:v=>{const e=S.ev.find(x=>x.id===+v);e.on=!e.on;if(e.on&&e.a==null){e.a=Math.ceil(Date.now()/(30*MIN))*30*MIN;e.b=e.a+60*MIN}},
  src:v=>S.src[v]=!S.src[v],
  add:()=>{const a=Math.ceil((Date.now()+1)/(30*MIN))*30*MIN,b=a+60*MIN;S.ferr='';S.fe={id:null,t:'',d:iso(a),a:hm(a),b:day0(b)===day0(a)?hm(b):'23:59',on:true}},
  addx:()=>{S.fe=null;S.ferr=''},
  edit:v=>{const e=find(v);S.ferr='';S.fe={id:e.id,t:e.t,d:iso(e.a),a:hm(e.a),b:hm(e.b),on:e.on}},
  delev:v=>{snap();const e=find(v);S.ev=S.ev.filter(x=>x!==e);if(S.fe?.id===e.id)S.fe=null;toast(e.src==='manual'?`حُذف «${e.t}»`:`حُذف «${e.t}» من هنا، ويبقى في ${SRC[e.src]}`)},
  ok:v=>Object.assign(find(v),{res:'done',why:''}),miss:v=>{S.miss=+v;S.mw=''},missx:()=>S.miss=null,
  unres:v=>{const e=find(v);e.res=null;e.why='';S.tab='cal'},
  per:v=>S.rep=PER[v][1](),pdf:()=>{paper();print()},xls:excel
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;A[a](b.dataset.v);draw();if(a==='open')$('name').focus();if(a==='add'||a==='edit'){$('ft').focus();$('ft').scrollIntoView({block:'center'})}if(a==='miss')$('mw').focus()});
function saveEv(){
  const f=S.fe,t=f.t.trim(),a=+new Date(f.d+'T'+f.a),b=+new Date(f.d+'T'+f.b);
  const[m,id]=!t?['اكتب عنوان الموعد.','ft']:!f.d?['اختر تاريخ الموعد.','fd']:isNaN(a)?['حدّد وقت البداية.','fa']:isNaN(b)?['حدّد وقت النهاية.','fb']:b<=a?['اجعل وقت النهاية بعد البداية.','fb']:['',''];
  S.ferr=m;if(m){draw();$(id).focus();return}
  const o={t,a,b,on:f.on},clash=S.ev.find(e=>shown(e)&&e.id!==f.id&&e.a!=null&&e.res!=='missed'&&e.a<b&&a<e.b);
  if(f.id)Object.assign(find(f.id),o);else S.ev.push({id:Date.now(),src:'manual',res:null,why:'',...o});
  const w=f.id?'حُفظ التعديل':'أُضيف الموعد';S.fe=null;draw();toast(clash?`${w}، ويتعارض مع «${clash.t}»`:w,false);$('add')?.focus({preventScroll:true});
}
document.addEventListener('submit',e=>{
  e.preventDefault();const k=e.target.dataset.f;if(k==='ev')return saveEv();
  if(k==='miss'){Object.assign(find(S.miss),{res:'missed',why:S.mw.trim()});S.miss=null;S.mw='';draw();return}
  const n=S.draft.name.trim();
  if(!n){S.err='اكتب اسمك ليعرف المدير من يطلب الدخول.';draw();$('name').focus();return}
  const id=Date.now();S.rq.push({id,name:n,why:S.draft.why.trim(),st:status().s==='busy'?'wait':'mgr',at:id});
  S.me=id;S.form=false;S.err='';S.draft.why='';draw();
});
document.addEventListener('input',e=>{if(e.target.id==='name')S.draft.name=e.target.value;if(e.target.id==='why')S.draft.why=e.target.value;if(e.target.id==='mw')S.mw=e.target.value;const k={ft:'t',fd:'d',fa:'a',fb:'b'}[e.target.id];if(S.fe&&k)S.fe[k]=e.target.value;if(S.fe&&e.target.id==='fo')S.fe.on=e.target.checked;keep()});
document.addEventListener('change',e=>{const q=e.target.dataset.r;if(q){S.rep={...S.rep,k:'',[q]:e.target.value};draw();return}const t=e.target.dataset.t;if(!t||!e.target.value)return;const v=S.ev.find(x=>x.id===+e.target.dataset.v),[h,m]=e.target.value.split(':'),d=new Date(v.a);d.setHours(h,m,0,0);v[t]=+d;draw()});
if(!EMP)$('undo').onclick=()=>{if(back)S=JSON.parse(back);back=null;$('toast').hidden=true;draw()};
if(!EMP)$('reset').onclick=()=>{snap();const{view,tab}=S;S=fresh();Object.assign(S,{view,tab});draw();toast('عادت البيانات التجريبية')};
setInterval(()=>{if(sig()!==seen)draw()},2000);
if(!EMP&&S.view==='emp')S.view='man';
draw();
}
