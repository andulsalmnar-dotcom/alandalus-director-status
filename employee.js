{
const $=i=>document.getElementById(i),KEY='visitor';
const clock=t=>new Date(t).toLocaleTimeString('ar-u-nu-latn',{hour:'numeric',minute:'2-digit',hour12:true});
let me={token:null,name:'',why:'',form:false},st=null,err='',sending=false,fails=0,seen='';
try{Object.assign(me,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
me.token??=crypto.randomUUID();
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(me))}catch(e){}};keep();

async function call(fn,body){
  const r=await fetch(`${DB_URL}/rest/v1/rpc/${fn}`,{method:'POST',headers:{apikey:DB_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:me.token,...body}),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Object.assign(new Error(fn),{code:(await r.json().catch(()=>({}))).code});
  return r.json();
}
function draw(){
  if(!st)return;
  const r=st.request,busy=st.busy,come=r?.status==='come',big=come?'تفضّل':busy?'مشغول':'متاح';
  const sub=come?'وافق المدير على دخولك الآن':busy?(st.ends?`يتاح المدير الساعة ${clock(st.ends)}`:'لم يُحدَّد وقت الانتهاء'):r?'':'اطلب الدخول، وانتظر موافقة المدير';
  let act;
  if(r){
    const n={wait:0,mgr:1,come:2}[r.status],note=come?'':r.status==='mgr'?'طلبك عند المدير، انتظر موافقته.':r.declined?'المدير لا يستطيع استقبالك الآن. ما زلت في قائمة الانتظار.':'أنت في قائمة الانتظار. أبقِ هذه الصفحة مفتوحة.';
    act=`<ol class="steps">${['في الانتظار','عند المدير','تفضّل'].map((t,i)=>`<li class="${i<=n?'did':''}" ${i===n?'aria-current="step"':''}>${t}</li>`).join('')}</ol>${note?`<p class="at" role="status">${note}</p>`:''}${err?`<p class="err at" role="alert">${err}</p>`:''}<button class="b ${come?'go':''}" id="end" ${sending?'disabled':''}>${come?'دخلت':'ألغِ طلبي'}</button>`;
  }else if(me.form)act=`<form id="ask" novalidate><label>اسمك<input id="name" name="visitor" autocomplete="name" maxlength="40" ${err?'aria-describedby="err"':''}></label>
${err?`<p class="err" id="err" role="alert">${err}</p>`:''}<label>الموضوع (اختياري)<input id="why" name="subject" autocomplete="off" maxlength="60" placeholder="مثال: توقيع خطاب…"></label>
<div class="two"><button class="b go" id="sendreq" ${sending?'disabled':''}>${sending?'جارٍ الإرسال…':busy?'أبلغني عندما يتاح':'أرسل الطلب'}</button><button class="b" id="back" type="button">رجوع</button></div></form>`;
  else act=`<button class="b go" id="openreq">${busy?'أبلغني عندما يتاح':'أريد الدخول'}</button>`;
  document.body.dataset.s=come||!busy?'free':'busy';
  document.title=come?'تفضّل، المدير ينتظرك':`${big}: حالة المدير العام`;
  if($('big').textContent!==big)$('big').textContent=big;
  if($('sub').textContent!==sub)$('sub').textContent=sub;
  if(act===seen)return;
  const f=document.activeElement,id=f?.id,pos=f?.type==='text'?f.selectionStart:null;
  $('act').innerHTML=seen=act;
  if($('name')){$('name').value=me.name;$('why').value=me.why}
  if(id&&$(id)){$(id).focus({preventScroll:true});if(pos!=null)$(id).setSelectionRange(pos,pos)}
}
let turn=0;
async function poll(){
  if(sending)return;const my=++turn;
  try{const n=await call('visitor_status');if(my!==turn||sending)return;st=n;fails=0;$('net').hidden=true;draw()}
  catch(e){if(++fails>1||!st){$('net').hidden=false;if(!st){$('big').textContent='لا اتصال';$('sub').textContent='نعيد المحاولة تلقائيًا'}}}
}
async function send(fn,body){
  sending=true;err='';turn++;draw();let ok=false;
  try{st=await call(fn,body);ok=true}catch(e){err=e.code==='54000'?'الطلبات كثيرة الآن. انتظر دقيقة ثم أرسل مرة أخرى.':'لم يصل الطلب. تحقق من الاتصال ثم حاول مرة أخرى.'}
  sending=false;if(ok&&fn==='visitor_request'){me.form=false;me.why='';keep()}draw();
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='openreq'){me.form=true;err='';keep();draw();$('name').focus()}
  if(b.id==='back'){me.form=false;err='';keep();draw();$('openreq').focus()}
  if(b.id==='end')send('visitor_close')});
document.addEventListener('submit',e=>{e.preventDefault();if(sending)return;
  if(!me.name.trim()){err='اكتب اسمك ليعرف المدير من يطلب الدخول.';draw();$('name').focus();return}
  send('visitor_request',{p_name:me.name.trim(),p_subject:me.why.trim()})});
document.addEventListener('input',e=>{const k=e.target.id;if(k==='name'||k==='why'){me[k]=e.target.value;keep()}});
// a waiting visitor is checked often; everyone else every 20 seconds, and only while the page is visible
let last=0;setInterval(()=>{const wait=!!st?.request,gap=wait?(document.hidden?15e3:5e3):!st||fails?8e3:20e3;if(document.hidden&&!wait)return;if(Date.now()-last>=gap){last=Date.now();poll()}},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=Date.now();poll()}});
last=Date.now();poll();
}
