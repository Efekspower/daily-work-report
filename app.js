const $ = (selector, root=document) => root.querySelector(selector);
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cfg=window.DWR_CONFIG||{};
const base=String(cfg.supabaseUrl||'').replace(/\/$/,'');
const key=String(cfg.supabasePublishableKey||'');
function acceptableKey(value){
 if(!value||value.startsWith('sb_secret_'))return false;
 if(value.startsWith('sb_publishable_'))return true;
 try{const body=value.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(body)).role==='anon';}catch{return false;}
}
const configured=base.startsWith('https://')&&acceptableKey(key);
const app=$('#app'), toast=$('#toast');
const icons={
 back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
 inspect:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8.5 9.5 1.5 1.5 3-3M8 16h8"/>',
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', history:'<path d="M3 12a9 9 0 1 1 3 6.7M3 12V5m0 7h7M12 7v5l4 2"/>',
 report:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8"/>',
 settings:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
 log:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
 edit:'<path d="m14 5 5 5M4 20l4-1L20 7a2.1 2.1 0 0 0-3-3L5 16z"/>',
 trash:'<path d="M4 7h16M10 3h4l1 4M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
 print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 15h12v7H6z"/>',
 logout:'<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m5-4 5-5-5-5m-8 5h13"/>',
 camera:'<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/>',
 identity:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="2"/><path d="M5.5 16c.4-1.8 1.5-2.5 3-2.5s2.6.7 3 2.5M14.5 10H18M14.5 14H18"/>',
 theme:'<path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.9 2-1.9 0-1.2-.9-1.5-.9-2.6 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><path d="M7.5 12h.01M9.5 7.8h.01M14.5 7.8h.01" stroke-width="2.6"/>',
 map:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 number:'<path d="M9 4 7 20M17 4l-2 16M4 9h16M3.5 15h16"/>',
 letters:'<path d="m3 18 4.5-12L12 18M4.5 14h6"/><circle cx="17.5" cy="15" r="3"/><path d="M20.5 12v6"/>',
 guide:'<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>',
 arrow:'<path d="m10 6 6 6-6 6"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>',
 table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 10v10"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const ic=n=>'<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.log)+'</svg>';
const navItems=[['dashboard','Home'],['history','Job history'],['report','Reports'],['inspection','Inspection'],['guide','Guide'],['settings','Account']];
const statuses=['Pending','In progress','Completed','Blocked'];
const categories=['Inspection','Maintenance','Project execution','Engineering','Procurement','Inventory','Documentation','Administration','Meeting','HSE','Housekeeping','Other'];
const formatDate=v=>{if(!v)return '—';const d=new Date(v+'T12:00:00+08:00');return Number.isNaN(d.valueOf())?'—':new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Kuala_Lumpur'}).format(d)};
const localDay=()=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kuala_Lumpur'}).format(new Date());
const monthStart=()=>localDay().slice(0,7)+'-01';
const weekStart=()=>{const d=new Date(localDay()+'T12:00:00+08:00'); const weekday=new Intl.DateTimeFormat('en-GB',{weekday:'short',timeZone:'Asia/Kuala_Lumpur'}).format(d);const offset=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(weekday);d.setUTCDate(d.getUTCDate()-Math.max(0,offset));return new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kuala_Lumpur'}).format(d)};
const uid=()=>crypto.randomUUID();
const labelStatus=s=>'<span class="status '+esc(s.toLowerCase().replaceAll(' ','-'))+'">'+esc(s)+'</span>';
const pathEncode=p=>p.split('/').map(encodeURIComponent).join('/');
const sessionKey='dwr.session.'+base;
const photoUrls=new Map();
let draftId='new',entryId='',threadId=null,continuing=null,dirty=false,preparing=false,pending=[],captions={},waitingForSignal=false;
let session=null,demo=false,logs=[],profile={},page='dashboard',editing=null,removedPhotos=new Set(),busy=false,refreshPromise=null;
let inspections=[],inspForms={},inspId=null,inspKind=null,inspPhotos=[],inspGone=[];
let historyView='list',calMonth=localDay().slice(0,7),calDay=localDay(),newDate=null;
try{if(localStorage.getItem('dwr.view')==='calendar')historyView='calendar';}catch{}
// Colour theme: kept on this device. index.html sets it before the first paint.
const themes={emerald:['Emerald','#0D2D1E'],cobalt:['Cobalt','#162B56'],night:['Night','#111928']};
let theme=themes[document.documentElement.dataset.theme]?document.documentElement.dataset.theme:'cobalt';document.documentElement.dataset.theme=theme; // a removed theme (Blue, Day, Glass) becomes Cobalt
function setTheme(name){
 theme=themes[name]?name:'cobalt';document.documentElement.dataset.theme=theme;try{localStorage.setItem('dwr.theme',theme)}catch{}
 const meta=$('meta[name=theme-color]');if(meta)meta.content=themes[theme][1];
 for(const el of document.querySelectorAll('[data-theme-pick]')){el.value=theme;}
}
const wide=matchMedia('(min-width:900px)');
let pageTitle='',lastUpdate=null;
const noFilters=()=>({q:'',start:'',end:'',project:'',status:'',category:''});
let historyFilters=noFilters();
let reportFilters={start:localDay(),end:localDay(),project:'',includePhotos:true};
const reportPresets={daily:()=>[localDay(),localDay()],weekly:()=>[weekStart(),localDay()],monthly:()=>[monthStart(),localDay()]};
let toastTimer;
function tell(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),4200);}
function setSession(data){session={...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+(data.expires_in||3600)};if(configured)localStorage.setItem(sessionKey,JSON.stringify(session))}
function clearSession(){session=null;dropCopies();setFromCopy(false);for(const url of photoUrls.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);photoUrls.clear();if(configured)localStorage.removeItem(sessionKey)}
// A lost connection must never look like a rejected login: only the server can end a session.
class ConnectionError extends Error{constructor(message='No connection. Check your signal and try again.'){super(message);this.name='ConnectionError';}}
async function send(url,options={},timeout=30000){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);
 let res;try{res=await fetch(url,{cache:'no-store',...options,signal:ctl.signal});}catch{throw new ConnectionError();}finally{clearTimeout(timer);}
 if(res.status>=500||res.status===429)throw new ConnectionError('The server is busy or unavailable. Please try again shortly.');
 return res;
}
async function authFetch(route,body){const res=await send(base+'/auth/v1/'+route,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.msg||data.message||data.error_description||'Authentication failed.');return data;}
async function refresh(){if(!session?.refresh_token)throw Error('Session expired. Sign in again.');if(refreshPromise)return refreshPromise;refreshPromise=authFetch('token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(setSession).catch(err=>{if(err instanceof ConnectionError)throw err;clearSession();throw Error('Your session has ended. Please sign in again.');}).finally(()=>refreshPromise=null);return refreshPromise;}
async function request(path,options={},retry=true){if(!session)throw Error('Sign in to access your records.');if(session.expires_at<Date.now()/1000+45)await refresh();const h={apikey:key,Authorization:'Bearer '+session.access_token,...options.headers};const res=await send(base+path,{...options,headers:h},options.body instanceof Blob?120000:30000);if(res.status===401&&retry){await refresh();return request(path,options,false)}if(!res.ok){const err=await res.json().catch(()=>({}));throw Error(err.message||err.error_description||err.msg||'Request failed ('+res.status+')');}if(res.status===204)return null;return res.json().catch(()=>null);}
const rest=(table,q='',method='GET',body,extra={})=>request('/rest/v1/'+table+(q?'?'+q:''),{method,headers:{'Content-Type':'application/json',Prefer:'return=representation',...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
async function fetchJobs(){
 const all=[];let offset=0;
 while(true){const chunk=await rest('job_logs','select=*&order=job_date.desc,created_at.desc&limit=500&offset='+offset);if(!Array.isArray(chunk))throw Error('Unable to load job logs.');all.push(...chunk);if(chunk.length<500)break;offset+=500;}
 return all;
}
async function loadData(){
 if(demo)return;
 // Everything is collected first and swapped in at the end, because the offline copy may be on screen meanwhile.
 const all=await fetchJobs(),at=new Date();let allowed=false,done=[],forms={};
 // The database says whether this account may use Inspection; any failure means no.
 try{allowed=(await request('/rest/v1/rpc/dwr_can_inspect',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}))===true;}catch{}
 if(allowed){try{const r=await rest('inspections','select=*&order=month.desc&limit=400');if(Array.isArray(r))done=r;const f=await rest('inspection_forms','select=*');if(Array.isArray(f))forms=Object.fromEntries(f.map(x=>[x.kind,x]));}catch{}}
 const p=await rest('profiles','select=*&limit=1');
 logs=all;lastUpdate=at;inspAllowed=allowed;inspections=done;inspForms=forms;profile=p?.[0]||{user_id:session.user.id,full_name:'',company:'',position:''};
 setFromCopy(false);keepCopy();
}
// Offline copy: the last loaded records, kept on this device so they can be read without internet. Signing out deletes it.
const copyPrefix='dwr.copy.';
let fromCopy=false;
function dropCopies(){try{for(const k of Object.keys(localStorage))if(k.startsWith(copyPrefix))localStorage.removeItem(k)}catch{}}
function keepCopy(){
 if(demo||!session?.user?.id||fromCopy)return;
 const store=data=>localStorage.setItem(copyPrefix+session.user.id,JSON.stringify({at:(lastUpdate||new Date()).toISOString(),profile,...data}));
 const newest=[...logs].sort((a,b)=>b.job_date.localeCompare(a.job_date));
 try{store({logs:newest.slice(0,500),inspAllowed,inspections,inspForms});}
 catch{dropCopies();try{store({logs:newest.slice(0,100)});}catch{dropCopies();}} // little space left: jobs only
}
function useCopy(){
 let c=null;try{c=JSON.parse(localStorage.getItem(copyPrefix+session?.user?.id)||'null')}catch{}
 if(!Array.isArray(c?.logs))return false;
 logs=c.logs;profile=c.profile||{};inspAllowed=!!c.inspAllowed;inspections=c.inspections||[];inspForms=c.inspForms||{};lastUpdate=new Date(c.at);setFromCopy(true);return true;
}
function setFromCopy(on){fromCopy=on;showNet();}
// One line that says there is no internet, for as long as that is true.
function showNet(){
 const off=!demo&&!!session&&!waitingForSignal&&(fromCopy||!navigator.onLine);let bar=$('#net');document.body.classList.toggle('no-net',off);
 if(!off){bar?.remove();return;}
 if(!bar){bar=document.createElement('div');bar.id='net';bar.setAttribute('role','status');document.body.append(bar);bar.addEventListener('click',e=>{if(e.target.closest('button'))reconnect(true);});}
 const when=lastUpdate?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kuala_Lumpur'}).format(lastUpdate):'';
 bar.innerHTML='<span><strong>No internet.</strong> Showing your records'+(when?' from '+esc(when):'')+'. You can read, but not save yet.</span><button type="button">Try again</button>';
}
let reconnecting=false;
async function reconnect(asked=false){
 if(!session||demo||reconnecting||busy)return;
 reconnecting=true;const b=$('#net button');if(b){b.disabled=true;b.textContent='Trying…';}
 try{if(session.expires_at<Date.now()/1000+45)await refresh();await loadData();showNet();
  if(!['entry','inspform'].includes(page))render(); // never redraw a form that is being filled in
  if(asked)tell('Back online. Your records are up to date.');}
 catch(err){if(!session){login(err.message);return;}showNet();if(asked)tell('Still no connection.');}
 finally{reconnecting=false;const again=$('#net button');if(again){again.disabled=false;again.textContent='Try again';}}
}
// Text of an unfinished entry is kept on this device until it is saved, discarded or the user signs out.
const draftPrefix=()=>'dwr.draft.'+(session?.user?.id||'demo')+'.';
const readDraft=id=>{try{return JSON.parse(localStorage.getItem(draftPrefix()+id)||'null')}catch{return null}};
const dropDraft=id=>{try{localStorage.removeItem(draftPrefix()+id)}catch{}};
function hasDrafts(){try{return Object.keys(localStorage).some(k=>k.startsWith(draftPrefix()))}catch{return false}}
function dropAllDrafts(){try{const prefix=draftPrefix();for(const k of Object.keys(localStorage))if(k.startsWith(prefix))localStorage.removeItem(k)}catch{}}
function saveDraft(form){const values=Object.fromEntries(new FormData(form));delete values.photos;try{localStorage.setItem(draftPrefix()+draftId,JSON.stringify({id:entryId,values,captions}))}catch{}}
function clearPending(){for(const p of pending)URL.revokeObjectURL(p.url);pending=[];}
// Large phone photos are resized to 2000 px JPEG so they upload quickly and stay under the storage limit.
async function shrinkPhoto(file){
 const allowed=['image/jpeg','image/png','image/webp'].includes(file.type);
 if(allowed&&file.size<=800*1024)return file;
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();
  const scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.85));if(!blob||blob.size>5242880)throw Error();return blob;
 }catch{throw Error('"'+file.name+'" could not be read as a photo. Use a JPEG, PNG or WEBP image.');}finally{URL.revokeObjectURL(url);}
}
const keptPhotos=()=>(editing?.photo_paths||[]).filter(p=>!removedPhotos.has(p));
const captionInput=(attr,value)=>'<input type="text" class="photo-caption" '+attr+' value="'+esc(value)+'" maxlength="100" placeholder="Photo description" aria-label="Photo description">';
function drawPending(){const out=$('#new-photos');if(!out)return;out.innerHTML=pending.map(p=>'<div class="photo"><img data-action="zoom-photo" tabindex="0" role="button" src="'+p.url+'" alt="'+esc(p.name)+'"><button type="button" class="icon-btn" data-action="remove-new:'+p.key+'" aria-label="Remove '+esc(p.name)+'">'+ic('close')+'</button>'+captionInput('data-caption-new="'+p.key+'"',p.caption)+'</div>').join('');}
async function addPhotos(input){
 const files=[...input.files],form=input.form,note=$('#photo-note');input.value='';if(!files.length)return;
 const room=6-keptPhotos().length-pending.length,problems=[];
 if(files.length>room)problems.push('Only 6 photos fit in one entry; '+(files.length-Math.max(0,room))+' not added.');
 preparing=true;input.disabled=true;note.textContent='Preparing photos…';
 try{for(const file of files.slice(0,Math.max(0,room))){
  try{const blob=await shrinkPhoto(file);if(!form.isConnected)return;pending.push({key:uid(),name:file.name,blob,url:URL.createObjectURL(blob),path:null,caption:''});dirty=true;drawPending();}catch(e){problems.push(e.message);}
 }}finally{if(form.isConnected){preparing=false;input.disabled=false;note.textContent=problems.join(' ');}}
}
async function getPhoto(path){if(photoUrls.has(path))return photoUrls.get(path);
 if(demo)return '';
 try{const res=await request('/storage/v1/object/sign/job-photos/'+pathEncode(path),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:300})});const signed=res?.signedURL??res?.signedUrl;if(!signed)throw Error('Photo unavailable.');const url=signed.startsWith('http')?signed:base+'/storage/v1'+signed;return url;}catch{return '';}
}
async function fillPhotos(){const nodes=[...document.querySelectorAll('[data-photo-path]')];await Promise.all(nodes.map(async node=>{const url=await getPhoto(node.dataset.photoPath);if(url&&node.isConnected){node.addEventListener('load',fitPhotos,{once:true});node.src=url;}else if(node.isConnected)node.alt='Photo unavailable';}));}
const brand=()=>'<div class="brand"><img src="./icon.svg" alt=""><div>Daily Work Report<small>Engineering work log</small></div></div>';
const button=(text,action,kind='secondary',icon='')=>'<button type="button" class="btn '+kind+'" data-action="'+action+'">'+(icon?ic(icon):'')+esc(text)+'</button>';
function login(error=''){
 app.innerHTML='<main class="login-page"><section class="login-aside">'+brand()+'<div><h1>Your work.<br>Your record.</h1><p>Document daily engineering activities, retrieve past work and create professional reports wherever you are.</p></div><div class="login-footer">Private records • Independent workspace</div></section><section class="login-content"><div class="login-box"><div><h1>Sign in</h1><p class="sub">Access your daily work records.</p></div>'+(error?'<div class="error" role="alert">'+esc(error)+'</div>':'')+(!configured?'<div class="notice">Supabase is not configured yet. Set up the new project or try the local sample demo.</div>':'')+'<form id="login-form"><div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" placeholder="you@example.com" required></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><button class="btn primary" type="submit" '+(!configured?'disabled':'')+'>Sign in</button></form>'+(!configured?button('Try sample demo','demo','secondary'):'')+'<p class="login-footer">Account access is managed in your dedicated Supabase project. No public registration.</p></div></section></main>';
}
const menuNow=id=>page===id||page==='entry'&&id==='history'||page==='inspform'&&id==='inspection';
// The phone has room for five; Guide moves to the Account page when Inspection is shown.
function nav(mobile=false){
 const items=navItems.filter(([id])=>id==='inspection'?canInspect():!(mobile&&id==='guide'&&canInspect()));
 return '<nav class="'+(mobile?'mobile-nav':'nav')+'" aria-label="'+(mobile?'Mobile navigation':'Main navigation')+'">'+items.map(([id,text])=>{const on=menuNow(id)||mobile&&id==='settings'&&page==='guide'&&canInspect()||id==='settings'&&page==='identity';return '<button type="button" class="'+(on?'active':'')+'"'+(on?' aria-current="page"':'')+' data-action="go:'+id+'">'+ic(id)+'<span>'+esc(text)+'</span></button>';}).join('')+'</nav>';
}
// A page that is in the menu does not repeat its name; the heading stays for screen readers.
const inMenu=()=>page!=='entry'&&page!=='inspform'&&!(page==='inspection'&&inspKind);
function header(title,sub,action=''){pageTitle=title;return '<header class="pagehead'+(inMenu()?' plain':'')+(action?'':' bare')+'"><div><h1>'+esc(title)+'</h1><p class="sub">'+esc(sub)+'</p></div>'+action+'</header>'}
function topbar(bar){
 const searches=inMenu()&&['dashboard','history'].includes(page),listed=page==='history';
 const back=bar?.back||(page==='entry'?'go:history':page==='inspection'&&inspKind?'go:inspection':page==='guide'&&canInspect()?'go:'+guideFrom:page==='identity'?'go:settings':'');
 const box='<input type="search" name="q" '+(listed?'form="history-filter" value="'+esc(historyFilters.q)+'"':'')+' placeholder="Search job ID, title, findings…" aria-label="Search jobs" enterkeyhint="search">';
 return '<header class="appbar'+(page==='settings'?' no-title':'')+'">'+dayBlock()+(searches?'':(back?'<button type="button" class="back" data-action="'+back+'" aria-label="Back">'+ic('back')+'</button>':'')+'<strong class="bar-title">'+esc(bar?.title||pageTitle)+'</strong>')+
 (listed?'<div class="search" role="search">'+ic('search')+box+'</div>':searches?'<form class="search phone-only" id="bar-search" role="search">'+ic('search')+box+'</form>':'')+(bar?.extra||'')+'</header>';
}
function shell(content,cls='',bar=null,banner=''){
 const old=$('.main'),view=page+'|'+(inspKind||''),top=old&&app.dataset.view===view?old.scrollTop:0;
 app.innerHTML='<div class="shell'+(cls?' '+cls:'')+(banner?' has-banner':'')+'"><aside class="sidebar">'+brand()+nav()+'<div class="side-bottom"><button type="button" class="side-out" data-action="logout">'+ic('logout')+'<span>Sign out</span></button></div></aside><div class="top">'+topbar(bar)+banner+'</div><main class="main">'+(demo?'<div class="demo-banner">Sample demo — records are temporary and are not uploaded.</div>':'')+content+'</main>'+nav(true)+'</div>';
 app.dataset.view=view;$('.main').scrollTop=top;fillPhotos();
}
function empty(title='No job logs',description='Add your first job in Job history.'){return '<div class="empty">'+ic('log')+'<strong>'+esc(title)+'</strong>'+esc(description)+'</div>'}
function stat(c,n,sub){return '<div class="stat"><span class="caption">'+esc(c)+'</span><strong>'+n+'</strong><span class="stat-note">'+esc(sub)+'</span></div>'}
// A job worked on over several days is a thread of entries that share the first entry's id (thread_id).
const threadKey=l=>l.thread_id||l.id;
const thread=l=>logs.filter(x=>threadKey(x)===threadKey(l)).sort((a,b)=>a.job_date.localeCompare(b.job_date)||a.created_at.localeCompare(b.created_at));
const isOpen=l=>l.status!=='Completed'&&thread(l).at(-1)?.id===l.id;
// In lists, an earlier entry of a continued job shows what came next, so a finished job never looks open. Reports keep the status of that day.
const shortDate=(day,from)=>{const [y,m,d]=day.split('-');return Number(d)+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]+(y===from.slice(0,4)?'':' '+y);};
function listStatus(l){
 const all=thread(l),at=all.findIndex(x=>x.id===l.id),last=all.at(-1);if(l.status==='Completed'||at<0||at===all.length-1)return labelStatus(l.status);
 const done=last.status==='Completed';return '<span class="status '+(done?'completed':'continued')+'" title="On '+esc(formatDate(l.job_date))+' the status was '+esc(l.status)+'">'+(done?'Completed ':'Continued ')+esc(shortDate((done?last:all[at+1]).job_date,l.job_date))+'</span>';
}
// Which entries this one links to. Tapping the line lists every entry of the job.
function linkLine(l){
 const all=thread(l),at=all.findIndex(x=>x.id===l.id),next=all[at+1],prev=all[at-1],parts=[];if(at<0||all.length<2)return '';
 if(prev&&'Started '+formatDate(prev.job_date)!==startedText(l))parts.push('Continued from the '+formatDate(prev.job_date)+' report');
 if(next)parts.push(next.job_date===l.job_date?'Continued later the same day':(next.status==='Completed'?'Continued and completed in the ':'Continued in the ')+formatDate(next.job_date)+' report');
 if(!parts.length)return '';const text=esc(parts.join(' • '));
 return l.job_no?'<button type="button" class="log-link" data-action="job:'+esc(l.job_no)+'" title="Show all entries of job '+esc(l.job_no)+'">'+text+'</button>':'<div class="log-link">'+text+'</div>';
}
const isWaiting=l=>l.status==='Blocked'||l.status==='Pending';
const waitText=(l,when='')=>(l.status==='Pending'?'Pending':'On hold')+when+(l.hold_reason?': '+l.hold_reason:'');
const dayBefore=day=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10);};
// Work starts at the first entry that is not Pending.
const startedText=l=>{const all=thread(l),first=all.findIndex(x=>x.status!=='Pending');return first>=0&&first<all.findIndex(x=>x.id===l.id)?'Started '+formatDate(all[first].job_date):'';};
// The story of a job up to entry l, one step per line: pending, started, on hold, continued, completed.
function timeline(l){
 const all=thread(l),at=all.findIndex(x=>x.id===l.id);if(at<0||at===0&&!isWaiting(l))return [];
 const steps=[];let wait=null,started=false;
 for(const x of all.slice(0,at+1)){
  if(wait&&x.status===wait.entry.status&&(x.hold_reason||'')===(wait.entry.hold_reason||''))continue;
  // Waiting lasts until the day before the next step.
  if(wait){const before=dayBefore(x.job_date);wait.end=before>wait.day?before:wait.day;wait=null;}
  const last=steps.at(-1),begins=!started&&x.status!=='Pending';
  if(begins){steps.push({type:'start',day:x.job_date});started=true;}
  if(x.status==='Completed')steps.push({type:'done',day:x.job_date});
  else if(!begins&&x.status!=='Pending'){if(last.type==='work'){if(!last.days.includes(x.job_date))last.days.push(x.job_date);}else if(last.day!==x.job_date||last.type==='wait')steps.push({type:'work',day:x.job_date,days:[x.job_date]});}
  if(isWaiting(x))steps.push(wait={type:'wait',day:x.job_date,entry:x,end:null});
 }
 return steps.map(p=>p.type==='start'?'Started '+formatDate(p.day):p.type==='done'?'Completed '+formatDate(p.day)
  :p.type==='work'?'Continued '+(p.days.length>4?formatDate(p.days[0])+' to '+formatDate(p.days.at(-1))+' ('+p.days.length+' days)':p.days.map(formatDate).join(', '))
  :waitText(p.entry,!p.end?' from '+formatDate(p.day):' '+formatDate(p.day)+(p.end===p.day?'':' to '+formatDate(p.end))));
}
const jobNo=l=>l.job_no?'<span class="job-no">'+esc(l.job_no)+'</span>':'';
function logRow(l){return '<article class="log-row"><div class="log-icon">'+ic('log')+'</div><div><div class="log-head"><div class="log-title">'+esc(l.title)+jobNo(l)+'</div><span class="log-state phone-only">'+listStatus(l)+'</span></div><div class="log-meta">'+(l.job_no?'<span class="meta-id">#'+esc(l.job_no)+' • </span>':'')+esc([formatDate(l.job_date),l.project,l.location,l.category,startedText(l),isWaiting(l)&&l.hold_reason?waitText(l):''].filter(Boolean).join(' • '))+'</div>'+linkLine(l)+(l.description?'<p class="log-summary">'+esc(l.description.length>160?l.description.slice(0,160)+'…':l.description)+'</p>':'')+'</div><div class="row-actions"><span class="web-only">'+listStatus(l)+'</span>'+(isOpen(l)?'<button type="button" class="btn secondary compact" data-action="continue:'+esc(l.id)+'" aria-label="Continue '+esc(l.title)+'">Continue</button>':'')+'<button type="button" aria-label="Edit '+esc(l.title)+'" title="Edit job" class="icon-btn" data-action="edit:'+esc(l.id)+'">'+ic('edit')+'</button><button type="button" aria-label="Delete '+esc(l.title)+'" title="Delete job" class="icon-btn" data-action="delete:'+esc(l.id)+'">'+ic('trash')+'</button></div></article>';}
// Day number since 1970 in Malaysian time: even days show a proverb, odd days an ancient quote.
function dailyQuote(){
 const all=window.DWR_QUOTES;if(!all)return '';
 const day=Math.round(Date.parse(localDay()+'T00:00:00Z')/864e5),pick=list=>list[Math.floor(day/2)%list.length];
 if(day%2){const [text,who,book]=pick(all.ancient);return '<figure class="quote"><blockquote>'+esc(text)+'</blockquote><figcaption><strong>'+esc(who)+'</strong>, '+esc(book)+'</figcaption></figure>';}
 const [text,meaning]=pick(all.malay);return '<figure class="quote"><blockquote lang="ms">'+esc(text)+'</blockquote><figcaption>'+esc(meaning)+' <strong>Peribahasa Melayu</strong></figcaption></figure>';
}
// ===== Monthly warehouse inspection: only for approved accounts. The list is kept in the database, never in this public file. =====
let inspAllowed=false;
const canInspect=()=>demo||inspAllowed;
const warehouseSections=[
 ['Warehouse housekeeping and cleanliness',['Warehouse floor is clean and free from rubbish','Walkways and aisles are clear and unobstructed','Materials are properly arranged and organised','No unnecessary items or unused materials lying around','Waste bins are available and emptied regularly','No signs of water leakage or dampness']],
 ['Stock and inventory management',['All items are properly labelled','Stock is arranged according to designated locations','Stock quantity matches inventory records (spot check)','Incoming items are properly recorded','Outgoing items are properly recorded','Damaged or defective items are identified and separated','Items are stored properly to prevent damage','Slow-moving or obsolete stock is identified and reported']],
 ['Safety and security',['Fire extinguishers are accessible and within inspection validity','Emergency exits are clear and accessible','First aid kit is available and adequately stocked','Electrical sockets and wiring are in good condition','No overloaded electrical sockets or extension cables','PPE is available and properly stored','Safety signs are visible and in good condition','No hazardous materials stored improperly']],
 ['Storage and warehouse facilities',['Racks and shelves are stable and in good condition','Heavy items are stored at lower levels','Materials are stacked safely and securely','Doors, locks and windows are functioning properly','Lighting and ventilation are adequate','No signs of pest or rodent infestation']],
 ['Tools, equipment and documentation',['Tools and equipment are properly stored','Tools and equipment are in good working condition','Damaged tools or equipment are tagged and reported','Equipment maintenance records are updated','Stock records and inventory lists are updated','Delivery orders and goods received records are properly filed']]
];
const forkliftSections=[
 ['Operating controls',['Emergency stop & brakes','Operation levers & control','Foot controls (if applicable)','Safety signs & load charts']],
 ['Boom & forks',['Hydraulic leaks','Extension cylinders & chains','Pivot pins','Electrical line','Vent mast sliding & rolling parts']],
 ['Based (visual)',['Broken, cracked or loose parts','Lights & mirrors cleaned','Seat belt & its mounts','Tires & outriggers','Back-up alarm, horn & manual','Reflectors','Engine compartment (visual)','Oil level','Battery & electrical','Belt, hose and motor condition']]
];
const generatorSections=[
 ['A. Generator inspection',['Oil leaks (engine)','Radiator (water leaks, water sufficient)','Cooling water hoses','Exhaust system (spark arrestor)','Electrical control panel','Electrical distribution board connections','GFCI / ELCB unit','Earthing (bonding connections)','Machine lifting eye (if any)','Fire extinguisher (for genset)','Fuel line (leaks)','Fuel tank caps and filler','Sound dampers','Battery condition','Secondary containment (spill tray)','Emergency stop']]
];
// machine: one machine per form, with quantity, three sign-offs and a photo page. The item totals are also in dwr_inspection_job().
const inspTypes={
 forklift:{name:'Forklift inspection',form:'Forklift inspection form',sections:forkliftSections,machine:true,photos:5},
 generator:{name:'Generator set inspection',form:'Generator set inspection form',sections:generatorSections,machine:true,photos:6},
 warehouse:{name:'Warehouse inspection',form:'Monthly warehouse inspection checklist',sections:warehouseSections,machine:false,photos:0,from:'2027-01'}
};
for(const t of Object.values(inspTypes))t.items=t.sections.flatMap(([,items],s)=>items.map((text,i)=>({k:(s+1)+'.'+(i+1),text,s,i})));
const kindOf=x=>inspTypes[x?.kind]?x.kind:'warehouse';
const inspOf=kind=>inspections.filter(x=>kindOf(x)===kind);
// Forklift and generator are inspected after the month has ended, so the month before this one is due.
// The warehouse is inspected during the month itself, starting with the month in 'from'.
const inspDue=kind=>inspTypes[kind].machine?addDays(monthStart(),-1).slice(0,7):localDay().slice(0,7);
const inspWaits=kind=>!!inspTypes[kind].from&&inspDue(kind)<inspTypes[kind].from&&!inspOf(kind).length;
const inspNow=kind=>{const cur=inspOf(kind).find(x=>x.month===inspDue(kind));return cur?inspBadge(cur):inspWaits(kind)?'<span class="chip">Starts '+esc(monthName(inspTypes[kind].from))+'</span>':'<span class="status pending">Not done</span>';};
const inspDraftKey=()=>'insp-'+(inspId||(inspKind==='warehouse'?'new':'new-'+inspKind));
const inspStatuses=['Open','In progress','Closed'];
const monthName=m=>new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-15T12:00:00Z'));
function inspCount(results,kind){const c={y:0,n:0,x:0};for(const it of inspTypes[kind].items){const r=results?.[it.k]?.r;if(c[r]!==undefined)c[r]++;}return c;}
const inspOpen=rec=>inspTypes[kindOf(rec)].machine?inspCount(rec.results,kindOf(rec)).n:(rec.findings||[]).filter(f=>f.status!=='Closed').length;
const inspOpenText=(kind,n)=>inspTypes[kind].machine?(n?n+' item'+(n>1?'s':'')+' not OK':'All OK'):(n?n+' open action'+(n>1?'s':''):'No open actions');
// Work not finished shows before anything else, so a half-filled form never reads as "All OK".
function inspBadge(x){const kind=kindOf(x),c=inspCount(x.results,kind),left=inspTypes[kind].items.length-c.y-c.n-c.x,o=inspOpen(x);return '<span class="status '+(left||o?'in-progress':'completed')+'">'+(o||!left?inspOpenText(kind,o):left+' items left')+'</span>';}
const inspPercent=c=>c.y+c.n?Math.round(c.y*100/(c.y+c.n))+'% satisfactory':'No result yet';
function demoInspections(){
 const m=localDay().slice(0,7),prev=addDays(m+'-01',-1).slice(0,7),prev2=addDays(prev+'-01',-1).slice(0,7);
 inspForms={forklift:{details:{brand:'Sample',model:'FD-25',id_label:'Plate number',id_no:'ABC 1234',location:'Main warehouse',doc_no:'FORM-01',rev:'Rev 0',qty:{}}},generator:{details:{brand:'Sample',model:'GS-6000',id_label:'Serial number',id_no:'000123',location:'Main warehouse',doc_no:'FORM-02',rev:'Rev 0',qty:{}}}};
 const make=(kind,month,day,no)=>{const results={},t=inspTypes[kind];t.items.forEach(it=>{results[it.k]={r:no.includes(it.k)?'n':'y',n:no.includes(it.k)?'Needs repair':''};});return {id:uid(),kind,month,inspection_date:month+'-'+day,results,findings:no.length&&!t.machine?[{finding:'Boxes left in aisle 3',action:'Move to rack B2',person:'Demo Engineer',date:month+'-28',status:'Open'}]:[],comments:'',extra:{},photo_paths:[],photo_captions:{},prepared_by:'Demo Engineer',prepared_date:month+'-'+day,reviewed_by:'',reviewed_date:'',created_at:new Date().toISOString()};};
 return [make('warehouse',prev,'28',['1.2','5.4']),make('warehouse',prev2,'27',[]),make('forklift',prev,'06',['3.1']),make('generator',prev,'06',[])];
}
// First page of the tab: one card for each kind of inspection.
function inspHub(){
 const nextFirst=formatDate(addDays(monthStart(),32).slice(0,7)+'-01');
 const cards=Object.entries(inspTypes).map(([kind,t])=>{
  const list=inspOf(kind),due=inspDue(kind),waits=inspWaits(kind),cur=list.find(x=>x.month===due),last=list[0],d=inspForms[kind]?.details||{},machine=[d.brand,d.model,d.id_no].filter(Boolean).join(' ');
  return '<section class="card insp-card"><div class="insp-card-head"><h2>'+esc(t.name)+'</h2>'+inspNow(kind)+'</div><p class="sub">'+esc(t.machine?machine||'Machine details not set':'Whole warehouse')+'</p><dl><div><dt>'+esc(monthName(waits?t.from:due))+'</dt><dd>'+(cur?esc(formatDate(cur.inspection_date)):'Not started')+'</dd></div><div><dt>'+(cur||waits?'Next inspection':'Due')+'</dt><dd>'+(cur||waits?'From '+esc(nextFirst):t.machine?'Now':'By the end of this month')+'</dd></div><div><dt>Checklist</dt><dd>'+t.items.length+' items</dd></div></dl><div class="insp-card-actions">'+button(cur?'Open '+monthName(due).split(' ')[0]:'New inspection',cur?'insp-open:'+cur.id:'insp-new:'+kind,cur||waits?'secondary':'primary',cur?'':'plus')+button('Past records','insp-kind:'+kind)+'</div></section>';
 }).join('');
 shell(header('Inspection','Choose an inspection.')+'<div class="insp-hub">'+cards+'</div>','desk');
}
function inspection(){
 if(!inspTypes[inspKind]){inspHub();return;}
 const kind=inspKind,t=inspTypes[kind],all=inspOf(kind),month=inspDue(kind),waits=inspWaits(kind),cur=all.find(x=>x.month===month),last=all[0],openAll=all.reduce((n,x)=>n+inspOpen(x),0);
 const rows=all.map(x=>{const c=inspCount(x.results,kind);return '<div class="insp-row"><div><strong>'+esc(monthName(x.month))+'</strong><small>Inspected '+esc(formatDate(x.inspection_date))+'</small></div><div class="insp-counts"><span>'+c.y+(t.machine?' OK':' Yes')+'</span><span>'+c.n+(t.machine?' Not OK':' No')+'</span><span>'+c.x+' N/A</span></div>'+inspBadge(x)+'<div class="row-actions">'+button('Open','insp-open:'+x.id,'secondary compact')+'</div></div>';}).join('');
 const years=[...new Set(all.map(x=>x.month.slice(0,4)))],curCount=cur?inspCount(cur.results,kind):null,curDone=curCount&&curCount.y+curCount.n+curCount.x===t.items.length;
 shell('<div class="insp-screen">'+header(t.name,t.machine?'One for each month, done after the month ends.':'One for each month, done during the month.','<div class="head-actions">'+button('All inspections','go:inspection','secondary','back')+button('New inspection','insp-new:'+kind,'primary','plus')+'</div>')+
 '<div class="stats insp-stats">'+stat(monthName(waits?t.from:month),cur?(curDone?'Done':'Started'):waits?'Not started':'Not done',cur?'Inspected '+formatDate(cur.inspection_date):waits?'First inspection':t.machine?'Due now':'Due this month')+stat('Last inspection',last?esc(monthName(last.month).slice(0,3)+' '+last.month.slice(0,4)):'None',last?inspPercent(inspCount(last.results,kind)):'No inspection saved yet')+(t.machine?stat('Items not OK',last?inspOpen(last):0,'In the last inspection'):stat('Open actions',openAll,'From all months'))+'</div>'+
 '<section class="card"><div class="card-title"><h2>Past records</h2></div>'+(rows?'<div class="insp-printbar"><div class="field"><label for="print-month">Month</label><select id="print-month"></select></div><div class="field"><label for="print-year">Year</label><select id="print-year">'+selectOptions(years,last.month.slice(0,4))+'</select></div>'+button('Print report','insp-print-list','primary','print')+'</div><div class="insp-list">'+rows+'</div>':empty('No inspections yet','Press New inspection to start.'))+'</section></div><div class="insp-sheet" id="print-insp"></div>','desk');
 if(rows){fillPrintMonths(last.month.slice(5));$('#print-year').addEventListener('change',()=>fillPrintMonths($('#print-month').value));}
}
function findRow(f={},n=0){
 const cell=(label,name,val,type='text')=>'<td data-l="'+label+'"><input type="'+type+'" data-f="'+name+'" value="'+esc(val||'')+'" aria-label="'+label+'" maxlength="300"></td>';
 return '<tr class="find-row"><td data-l="No." class="find-no">'+n+'</td>'+cell('Finding / issue','finding',f.finding)+cell('Corrective action','action',f.action)+cell('Person responsible','person',f.person)+cell('Target date','date',f.date,'date')+'<td data-l="Status"><select data-f="status" aria-label="Status">'+selectOptions(inspStatuses,f.status||'Open')+'</select></td><td data-l="">'+button('Remove','insp-rm','secondary compact')+'</td></tr>';
}
function numberFindings(){[...document.querySelectorAll('.find-row .find-no')].forEach((td,i)=>td.textContent=i+1);}
function addFinding(){const body=$('#finds');body.insertAdjacentHTML('beforeend',findRow({},body.children.length+1));inspRecalc();dirty=true;body.lastElementChild.querySelector('input').focus();}
// Everything typed into the form, in the shape that is stored.
function inspCollect(form){
 const t=inspTypes[inspKind],f=Object.fromEntries(new FormData(form)),results={},text=n=>(f[n]||'').trim();
 // The item text is stored with a "No", so the job entry can say what was wrong.
 for(const it of t.items){const r=f['r_'+it.k]||'',n=text('n_'+it.k),q=text('q_'+it.k);if(r||n||q)results[it.k]={r,n,...(q?{q}:{}),...(r==='n'?{t:it.text}:{})};}
 const findings=[...form.querySelectorAll('.find-row')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-f]')].map(el=>[el.dataset.f,el.value.trim()]))).filter(x=>x.finding||x.action||x.person);
 const {qty,prepared_by,prepared_position,reviewed_by,reviewed_position,...machine}=inspForms[inspKind]?.details||{};
 const extra=t.machine?{machine:inspections.find(x=>x.id===inspId)?.extra?.machine||machine,prepared_position:text('prepared_position'),reviewed_position:text('reviewed_position'),ack_by:text('ack_by'),ack_position:text('ack_position'),ack_date:f.ack_date||''}:{};
 return {kind:inspKind,month:f.month,inspection_date:f.inspection_date,results,findings,comments:text('comments'),prepared_by:text('prepared_by'),prepared_date:f.prepared_date||'',reviewed_by:text('reviewed_by'),reviewed_date:f.reviewed_date||'',extra};
}
function inspRecalc(){
 const form=$('#insp-form');if(!form)return;
 const t=inspTypes[inspKind],d=inspCollect(form),c=inspCount(d.results,inspKind),by=t.sections.map(()=>0),put=(id,v)=>{const el=$(id);if(el)el.textContent=v;};
 for(const it of t.items)if(d.results[it.k]?.r)by[it.s]++;
 by.forEach((n,i)=>put('#sc'+i,n+' of '+t.sections[i][1].length+' answered'));
 put('#t-y',c.y);put('#t-n',c.n);put('#t-x',c.x);put('#t-o',[...form.querySelectorAll('.find-row [data-f=status]')].filter(el=>el.value!=='Closed'&&el.closest('.find-row').querySelector('[data-f=finding]').value.trim()).length);
 const done=c.y+c.n+c.x,total=t.items.length;put('#pill-n',done+' / '+total);put('#t-l',total-done);$('#pill-ring').style.setProperty('--p',Math.round(done*100/total)+'%');$('#pill').setAttribute('aria-label',done+' of '+total+' items answered');
 put('#t-p',c.y+c.n?Math.round(c.y*100/(c.y+c.n))+'%':'—');
}
// Photos of a machine inspection. New ones upload when the inspection is saved.
function drawInspPhotos(){
 const out=$('#insp-photos');if(!out)return;
 out.innerHTML=inspPhotos.map(p=>'<div class="photo"><img data-action="zoom-photo" tabindex="0" role="button" '+(p.url?'src="'+p.url+'"':'data-photo-path="'+esc(p.path)+'"')+' alt="'+esc(p.caption||'Inspection photo')+'"><button type="button" class="icon-btn" data-action="insp-photo-rm:'+p.key+'" aria-label="Remove photo">'+ic('close')+'</button>'+captionInput('data-insp-caption="'+p.key+'"',p.caption)+'</div>').join('');
 fillPhotos();
}
async function addInspPhotos(input){
 const files=[...input.files],form=input.form,note=$('#insp-photo-note'),max=inspTypes[inspKind].photos,problems=[];input.value='';if(!files.length)return;
 const room=Math.max(0,max-inspPhotos.length);if(files.length>room)problems.push('Only '+max+' photos fit on this form; '+(files.length-room)+' not added.');
 preparing=true;input.disabled=true;note.textContent='Preparing photos…';
 try{for(const file of files.slice(0,room)){try{const blob=await shrinkPhoto(file);if(!form.isConnected)return;inspPhotos.push({key:uid(),blob,url:URL.createObjectURL(blob),path:null,caption:''});dirty=true;drawInspPhotos();}catch(e){problems.push(e.message);}}}
 finally{preparing=false;if(form.isConnected){input.disabled=false;note.textContent=problems.join(' ');}}
}
function clearInspPhotos(){for(const p of inspPhotos)if(p.url)URL.revokeObjectURL(p.url);inspPhotos=[];inspGone=[];}
function machineTail(rec,ex,t){
 const box=(title,by,pos,date,a,b,c)=>'<div class="box"><strong>'+title+'</strong>'+field('Name',by,a||'','text','maxlength="120"')+field('Position',pos,b||'','text','maxlength="120"')+field('Date',date,c||'','date')+'</div>';
 return '<section class="card form-section"><h2>Other observation</h2><div class="form-grid">'+area('Anything else you saw','comments',rec.comments,'Leave blank if nothing to add')+'</div></section>'+
 '<section class="card form-section"><h2>Pictorial report</h2><div class="field"><label for="insp-files">Attach photos</label><input type="file" id="insp-files" accept="image/jpeg,image/png,image/webp" multiple><small>Up to '+t.photos+' photos. Type a short description under each one.</small><small id="insp-photo-note" role="status"></small></div><div class="photo-grid" id="insp-photos"></div></section>'+
 '<section class="card form-section"><h2>Summary</h2><div class="stats insp-sum four" aria-live="polite">'+stat('OK','<span id="t-y">0</span>','√')+stat('Not OK','<span id="t-n">0</span>','X')+stat('Not applicable','<span id="t-x">0</span>','N/A')+stat('Not answered','<span id="t-l">0</span>','Still to check')+'</div></section>'+
 '<section class="card form-section"><h2>Sign-off</h2><div class="insp-sign three">'+box('Inspected by','prepared_by','prepared_position','prepared_date',rec.prepared_by,ex.prepared_position,rec.prepared_date)+box('Verified by','reviewed_by','reviewed_position','reviewed_date',rec.reviewed_by,ex.reviewed_position,rec.reviewed_date)+box('Acknowledged by','ack_by','ack_position','ack_date',ex.ack_by,ex.ack_position,ex.ack_date)+'</div><p class="sub" style="margin-top:12px">Sign by hand on the printed page.</p></section>';
}
function inspform(){
 const existing=inspections.find(x=>x.id===inspId)||null;if(existing)inspKind=kindOf(existing);
 const kind=inspKind,t=inspTypes[kind],draftKey=inspDraftKey(),draft=readDraft(draftKey),base0=inspForms[kind]?.details||{},prev=inspOf(kind)[0];
 clearInspPhotos();if(existing)inspPhotos=(existing.photo_paths||[]).map(path=>({key:uid(),path,caption:existing.photo_captions?.[path]||''}));
 const now=localDay(),due=inspDue(kind),rec={month:inspOf(kind).some(x=>x.month===due)?now.slice(0,7):due,inspection_date:now,results:{},findings:[],comments:'',prepared_by:t.machine?prev?.prepared_by||base0.prepared_by||'':profile.full_name||'',prepared_date:now,reviewed_by:t.machine?prev?.reviewed_by||base0.reviewed_by||'':'',reviewed_date:'',extra:t.machine?{prepared_position:prev?.extra?.prepared_position||base0.prepared_position||'',reviewed_position:prev?.extra?.reviewed_position||base0.reviewed_position||'',ack_by:prev?.extra?.ack_by||'',ack_position:prev?.extra?.ack_position||''}:{},...existing,...draft?.values};
 // A new form starts with the fixed quantities of the machine, or last month's when it has none.
 const fixedQty=Object.keys(base0.qty||{}).length?base0.qty:null,qtyOf=k=>existing||draft?rec.results?.[k]?.q||'':(fixedQty?fixedQty[k]:prev?.results?.[k]?.q)??'',ex=rec.extra||{},m=ex.machine||base0;
 const months=[...new Set([rec.month,...Array.from({length:12},(_,i)=>{let m=now.slice(0,7);for(let k=0;k<i;k++)m=addDays(m+'-01',-1).slice(0,7);return m;})])].sort().reverse();
 const radio=(k,v,label,val)=>'<label class="'+v+'"><input type="radio" name="r_'+k+'" value="'+v+'" '+(val===v?'checked':'')+'>'+label+'</label>';
 const sections=t.sections.map(([title,items],s)=>'<section class="card form-section'+(t.machine?' machine':'')+'"><div class="sec-head"><h2>'+(t.machine?'':(s+1)+'. ')+esc(title)+'</h2></div><div class="insp-cols" aria-hidden="true"><span>No.</span><span>'+(t.machine?'Content':'Inspection item')+'</span><span class="mid">Result</span>'+(t.machine?'<span class="mid">Qty</span>':'')+'<span class="rem">Remarks</span></div>'+items.map((text,i)=>{const k=(s+1)+'.'+(i+1),r=rec.results?.[k]||{};return '<div class="insp-item"><span class="no">'+(t.machine?(i+1)+'.':k)+'</span><span class="txt" id="q'+k.replace('.','_')+'">'+esc(text)+'</span><span class="seg" role="radiogroup" aria-labelledby="q'+k.replace('.','_')+'">'+radio(k,'y',t.machine?'√ OK':'Yes',r.r)+radio(k,'n',t.machine?'X Not OK':'No',r.r)+radio(k,'x','N/A',r.r)+'</span>'+(t.machine?'<label class="qty"><span>Qty</span><input type="text" inputmode="numeric" name="q_'+k+'" value="'+esc(qtyOf(k))+'" maxlength="6" readonly placeholder="–" title="Click to change" aria-label="Quantity for '+esc(text)+', press Enter to change"></label>':'')+'<input type="text" name="n_'+k+'" value="'+esc(r.n||'')+'" placeholder="Remarks" maxlength="300" aria-label="Remarks for '+esc(text)+'"></div>';}).join('')+'<p class="sec-foot" id="sc'+s+'"></p></section>').join('');
 const finds=(rec.findings.length?rec.findings:[]).map((f,i)=>findRow(f,i+1)).join('');
 const appbar={back:'insp-kind:'+kind,title:(t.machine?t.name.split(' ')[0]+' ':'')+(existing?monthName(existing.month).replace(/^(\w{3})\w*/,t.machine?'$1':'$&'):t.machine?'inspection':'New inspection'),extra:'<span class="pill" id="pill" role="img"><i class="ring" id="pill-ring"></i><span id="pill-n">0 / '+t.items.length+'</span></span>'};
 shell('<div class="insp-screen">'+header(t.name+(existing?': '+monthName(existing.month):''),'Tick one result for each item. The totals are counted for you.','<div class="head-actions">'+button('Back to list','insp-kind:'+kind)+'</div>')+
 (draft?'<div class="notice draft-note draft-slim"><span>Draft restored from this device</span>'+button('Discard','insp-discard','secondary compact')+'</div>':'')+
 '<form id="insp-form"><section class="card form-section"><h2>Inspection details</h2>'+(t.machine?'<dl class="insp-machine">'+[['Brand',m.brand],['Model',m.model],[m.id_label||'Number',m.id_no],['Location',m.location]].map(([a,b])=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(b||'—')+'</dd></div>').join('')+'</dl>':'')+'<div class="form-grid">'+sel('Month','month',months,rec.month).replace(/<option value="([^"]+)"/g,(m,v)=>'<option value="'+v+'"').replace(/<option value="(\d{4}-\d{2})" ?(selected)?>[^<]*/g,(m,v,sl)=>'<option value="'+v+'" '+(sl||'')+'>'+monthName(v))+field('Inspection date','inspection_date',rec.inspection_date,'date','required')+'</div></section>'+sections+
 (t.machine?machineTail(rec,ex,t):'<section class="card form-section"><h2>6. Findings and corrective actions</h2><div class="table-wrap"><table class="insp-finds"><thead><tr><th>No.</th><th>Finding / issue</th><th>Corrective action</th><th>Person responsible</th><th>Target date</th><th>Status</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody id="finds">'+finds+'</tbody></table></div><div style="margin-top:12px">'+button('Add finding','insp-add','secondary compact','plus')+'</div></section>'+
 '<section class="card form-section"><h2>7. Inspection summary</h2><div class="stats insp-sum" aria-live="polite">'+stat('Total items',t.items.length,'In this checklist')+stat('Satisfactory','<span id="t-y">0</span>','Yes')+stat('Unsatisfactory','<span id="t-n">0</span>','No')+stat('Not applicable','<span id="t-x">0</span>','N/A')+stat('Open actions','<span id="t-o">0</span>','Not closed')+'</div><p class="sub">Satisfactory rate (Yes out of Yes and No): <strong id="t-p">—</strong></p><div class="form-grid" style="margin-top:14px">'+area('Remarks / comments','comments',rec.comments,'Anything else to record this month…')+'</div></section>'+
 '<section class="card form-section"><h2>Inspection acknowledgement</h2><div class="insp-sign"><div class="box"><strong>Prepared / inspected by</strong>'+field('Name','prepared_by',rec.prepared_by,'text','maxlength="120"')+field('Date','prepared_date',rec.prepared_date,'date')+'</div><div class="box"><strong>Reviewed / verified by</strong>'+field('Name','reviewed_by',rec.reviewed_by,'text','maxlength="120"')+field('Date','reviewed_date',rec.reviewed_date,'date')+'</div></div><p class="sub" style="margin-top:12px">Sign by hand on the printed page.</p></section>')+
 '<div class="form-actions">'+(existing?button('Delete','insp-del:'+existing.id,'danger','trash'):'')+button('Print / PDF','insp-print','secondary','print')+'<button type="submit" class="btn primary">Save inspection</button></div><div id="form-error" role="alert"></div></form></div><div class="insp-sheet" id="print-insp"></div>','bound',appbar);
 const form=$('#insp-form');
 const keep=()=>{dirty=true;inspRecalc();try{localStorage.setItem(draftPrefix()+draftKey,JSON.stringify({values:inspCollect(form),saved:Date.now()}))}catch{}};
 form.addEventListener('input',e=>{const key=e.target.dataset?.inspCaption;if(key){const p=inspPhotos.find(x=>x.key===key);if(p)p.caption=e.target.value;dirty=true;return;}if(e.target.type!=='file')keep();});
 form.addEventListener('change',e=>{if(e.target.id==='insp-files')addInspPhotos(e.target);else if(!e.target.dataset?.inspCaption)keep();});inspRecalc();drawInspPhotos();
 // Quantities stay fixed until one is clicked (or Enter is pressed on it), and lock again when you leave it.
 const unlock=q=>{if(!q.readOnly)return;q.readOnly=false;q.blur();q.focus();q.select();};
 form.addEventListener('click',e=>{const q=e.target.closest('.qty')?.querySelector('input');if(q)unlock(q);});
 form.addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target.closest('.qty'))return;e.preventDefault();if(e.target.readOnly)unlock(e.target);else{e.target.readOnly=true;}});
 form.addEventListener('focusout',e=>{if(e.target.closest('.qty')&&e.relatedTarget!==e.target)setTimeout(()=>{if(document.activeElement!==e.target)e.target.readOnly=true;});});
 draftId=draftKey;
}
// Printable page in the layout of the machine inspection form: the checklist, then the photo page.
function machineSheet(kind,d,pics){
 const t=inspTypes[kind],x=d.extra||{},m=x.machine||{},logo=inspForms[kind]?.logo,up=v=>esc(v).toUpperCase().replace(/&AMP;/g,'&amp;');
 const head='<table class="mf mf-head"><tr><td class="lg">'+(logo?'<img src="data:image/png;base64,'+esc(logo)+'" alt="">':'<strong>'+esc(profile.company||'')+'</strong>')+'</td><td class="tt">'+up(t.form)+'</td></tr></table>',foot='<div class="mf-foot"><span>'+esc(m.doc_no||'')+'</span><span>'+esc(m.rev||'')+'</span><span></span></div>';
 const mark={y:'√',n:'X',x:'NA'},cols='<colgroup><col style="width:6%"><col style="width:39%"><col style="width:8%"><col style="width:13%"><col style="width:34%"></colgroup>';
 const body=t.sections.map(([title,items],s)=>'<tr class="sec"><td colspan="5">'+up(title)+'</td></tr>'+items.map((text,i)=>{const r=d.results[(s+1)+'.'+(i+1)]||{};return '<tr><td class="c">'+(i+1)+'.</td><td>'+esc(text)+'</td><td class="c">'+esc(r.q||'')+'</td><td class="c'+(r.r==='n'?' bad':'')+'"><b>'+(mark[r.r]||'')+'</b></td><td>'+esc(r.n||'')+'</td></tr>';}).join('')).join('');
 const [month,year]=monthName(d.month).split(' '),day=v=>v?esc(v.split('-').reverse().join('/')):'';
 const sign=(a,b,c)=>'<td>'+a+'</td><td>'+b+'</td>';
 const photos=pics.map(p=>({src:p.url,path:p.path,caption:p.caption}));while(photos.length<t.photos)photos.push({});
 const cell=(p,span='')=>'<td'+span+'><div class="ph">'+(p.src||p.path?'<img '+(p.src?'src="'+p.src+'"':'data-photo-path="'+esc(p.path)+'"')+' alt="">':'')+'</div><div class="cap">'+esc(p.caption||'')+'</div></td>';
 let grid='';for(let i=0;i<photos.length;i+=2)grid+='<tr>'+(photos[i+1]?cell(photos[i])+cell(photos[i+1]):cell(photos[i],' colspan="2"'))+'</tr>';
 return paper('<div class="mf-page">'+head+'<table class="mf mf-info"><tr><th>BRAND</th><td>'+esc(m.brand||'')+'</td><th>MODEL</th><td>'+esc(m.model||'')+'</td></tr><tr><th>'+up(m.id_label||'Number')+'</th><td>'+esc(m.id_no||'')+'</td><th>LOCATION</th><td>'+esc(m.location||'')+'</td></tr><tr><th>REPORT MONTH</th><td class="hl">'+esc(month)+'</td><th>YEAR</th><td class="hl">'+esc(year)+'</td></tr></table>'+
 '<table class="mf mf-items">'+cols+'<thead><tr><th>NO</th><th>CONTENT</th><th>QTY</th><th>RESULT<br>(√ / X / NA)</th><th>REMARK</th></tr></thead><tbody>'+body+'<tr class="sec"><td colspan="5">OTHER OBSERVATION:</td></tr><tr><td colspan="5" class="obs">'+esc(d.comments)+'</td></tr></tbody></table>'+
 '<table class="mf mf-sign"><tr><td colspan="2" class="c"><i>Inspected by,</i></td><td colspan="2" class="c"><i>Verified by,</i></td><td colspan="2" class="c"><i>Acknowledge by,</i></td></tr><tr class="sg"><td colspan="2"></td><td colspan="2"></td><td colspan="2"></td></tr><tr>'+sign('Name:',esc(d.prepared_by))+sign('Name:',esc(d.reviewed_by))+sign('Name:',esc(x.ack_by))+'</tr><tr>'+sign('Position:',esc(x.prepared_position))+sign('Position:',esc(x.reviewed_position))+sign('Position:',esc(x.ack_position))+'</tr><tr>'+sign('Date:',day(d.prepared_date))+sign('Date:',day(d.reviewed_date))+sign('Date:',day(x.ack_date))+'</tr></table>'+foot+'</div>')+
 paper('<div class="mf-page">'+head+'<h2>PICTORIAL REPORT</h2><table class="mf mf-photos">'+grid+'</table>'+foot+'</div>');
}
// Printable page: built from what is on the screen now, so unsaved changes print too.
function warehouseSheet(d){
 const c=inspCount(d.results,'warehouse'),mark=(r,v)=>r===v?'&#9746;':'&#9744;';
 const sec=warehouseSections.map(([title,items],s)=>'<h3>'+(s+1)+'. '+esc(title)+'</h3><table class="ps"><colgroup><col style="width:6%"><col style="width:44%"><col style="width:7%"><col style="width:7%"><col style="width:7%"><col style="width:29%"></colgroup><thead><tr><th>No.</th><th>Inspection items</th><th>Yes</th><th>No</th><th>N/A</th><th>Remarks</th></tr></thead><tbody>'+items.map((t,i)=>{const k=(s+1)+'.'+(i+1),r=d.results[k]||{};return '<tr><td>'+(i+1)+'</td><td>'+esc(t)+'</td><td class="c">'+mark(r.r,'y')+'</td><td class="c">'+mark(r.r,'n')+'</td><td class="c">'+mark(r.r,'x')+'</td><td>'+esc(r.n||'')+'</td></tr>';}).join('')+'</tbody></table>').join('');
 const rowsF=(d.findings.length?d.findings:[{},{},{}]).map((f,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(f.finding||'')+'</td><td>'+esc(f.action||'')+'</td><td>'+esc(f.person||'')+'</td><td>'+(f.date?esc(formatDate(f.date)):'')+'</td><td>'+esc(f.status||'')+'</td></tr>').join('');
 const open=d.findings.filter(f=>f.status!=='Closed'&&f.finding).length;
 return '<h1>Monthly warehouse inspection checklist</h1><table class="ps meta"><tr><th>Month:</th><td>'+esc(monthName(d.month))+'</td></tr><tr><th>Inspection date:</th><td>'+esc(formatDate(d.inspection_date))+'</td></tr></table>'+sec+
 '<h3>6. Inspection findings and corrective actions</h3><table class="ps"><colgroup><col style="width:6%"><col style="width:28%"><col style="width:28%"><col style="width:15%"><col style="width:13%"><col style="width:10%"></colgroup><thead><tr><th>No.</th><th>Findings / issues identified</th><th>Required corrective action</th><th>Person responsible</th><th>Target completion date</th><th>Status</th></tr></thead><tbody>'+rowsF+'</tbody></table>'+
 '<h3>7. Inspection summary</h3><table class="ps meta"><tr><th>Total items checked</th><td>'+inspTypes.warehouse.items.length+'</td></tr><tr><th>Satisfactory</th><td>'+c.y+'</td></tr><tr><th>Unsatisfactory</th><td>'+c.n+'</td></tr><tr><th>Not applicable</th><td>'+c.x+'</td></tr><tr><th>Outstanding corrective actions</th><td>'+open+'</td></tr></table>'+
 '<p class="pc"><strong>Remarks / comments:</strong> '+esc(d.comments)+'</p><h3>Inspection acknowledgement</h3><table class="ps sign"><thead><tr><th>Prepared / inspected by</th><th>Reviewed / verified by</th></tr></thead><tbody><tr><td>Name: '+esc(d.prepared_by)+'</td><td>Name: '+esc(d.reviewed_by)+'</td></tr><tr><td class="sg">Signature:</td><td class="sg">Signature:</td></tr><tr><td>Date: '+(d.prepared_date?esc(formatDate(d.prepared_date)):'')+'</td><td>Date: '+(d.reviewed_date?esc(formatDate(d.reviewed_date)):'')+'</td></tr></tbody></table>';
}
// Paper margins are made by this table, not by the page, so the browser has no room to print its own date and web address.
const paper=html=>'<table class="pg" role="presentation"><thead><tr><td></td></tr></thead><tbody><tr><td>'+html+'</td></tr></tbody><tfoot><tr><td></td></tr></tfoot></table>';
const recordSheet=x=>inspTypes[kindOf(x)].machine?machineSheet(kindOf(x),x,(x.photo_paths||[]).map(path=>({path,caption:x.photo_captions?.[path]||''}))):paper(warehouseSheet({...x,findings:x.findings||[]}));
async function printSheets(sheets,title){
 const out=$('#print-insp');out.innerHTML=sheets.map(h=>'<div class="insp-one">'+h+'</div>').join('');
 await fillPhotos();const imgs=[...out.querySelectorAll('img')];await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));
 if(imgs.some(i=>!i.naturalWidth)){tell('Some photos could not load. Check your signal and press Print again.');return;}
 document.title=title;window.print();setTimeout(()=>{document.title='Daily Work Report'},500);
}
function inspPrint(){
 const t=inspTypes[inspKind],d=inspCollect($('#insp-form'));
 return printSheets([t.machine?machineSheet(inspKind,d,inspPhotos):paper(warehouseSheet(d))],t.name+' '+d.month);
}
// Print from the list: one saved month, or every saved month of a year in order.
function inspPicked(){const y=$('#print-year')?.value,m=$('#print-month')?.value;return inspOf(inspKind).filter(x=>m==='all'?x.month.startsWith(y+'-'):x.month===y+'-'+m).sort((a,b)=>a.month.localeCompare(b.month));}
function fillPrintMonths(want){
 const y=$('#print-year').value,saved=inspOf(inspKind).filter(x=>x.month.startsWith(y+'-')).map(x=>x.month.slice(5)),pick=want==='all'||saved.includes(want)?want:saved[0];
 $('#print-month').innerHTML='<option value="all">All saved months ('+saved.length+')</option>'+Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(m=>'<option value="'+m+'"'+(saved.includes(m)?'':' disabled')+(m===pick?' selected':'')+'>'+monthName('2026-'+m).split(' ')[0]+(saved.includes(m)?'':' (none)')+'</option>').join('');
 if(pick==='all')$('#print-month').value='all';
}
async function inspPrintPicked(){
 const list=inspPicked();if(!list.length){tell('There is no saved inspection for that month.');return;}
 const y=$('#print-year').value,name=inspTypes[inspKind].name;await printSheets(list.map(recordSheet),name+' '+($('#print-month').value==='all'?y:list[0].month));
}
// The database keeps a job entry for each inspection, so job history is read again after a change.
async function reloadJobs(){if(demo)return;try{const all=await fetchJobs();logs=all;lastUpdate=new Date();keepCopy();}catch{}}
async function saveInspection(form){
 if(preparing)throw Error('Photos are still being prepared. Try again in a moment.');
 const kind=inspKind,d=inspCollect(form),key=inspDraftKey(),id=inspId||(form.dataset.id||=uid());
 if(!d.month||!d.inspection_date)throw Error('Choose the month and the inspection date.');
 const clash=inspOf(kind).find(x=>x.month===d.month&&x.id!==id);
 if(clash)throw Error('An inspection for '+monthName(d.month)+' already exists. Open it from the list.');
 let saved;
 // An empty date must be sent as null; the database rejects an empty text.
 const record=()=>({...d,prepared_date:d.prepared_date||null,reviewed_date:d.reviewed_date||null,id,photo_paths:inspPhotos.map(p=>p.path),photo_captions:Object.fromEntries(inspPhotos.filter(p=>p.caption.trim()).map(p=>[p.path,p.caption.trim()])),updated_at:new Date().toISOString()});
 if(demo){for(const p of inspPhotos)if(!p.path){p.path='demo/'+uid();photoUrls.set(p.path,URL.createObjectURL(p.blob));}saved={...(inspections.find(x=>x.id===id)||{created_at:new Date().toISOString()}),...record()};}
 else{
  try{
   for(const p of inspPhotos){if(p.path)continue;const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[p.blob.type],path='inspections/'+id+'/'+uid()+'.'+ext;await request('/storage/v1/object/job-photos/'+pathEncode(path),{method:'POST',headers:{'Content-Type':p.blob.type,'x-upsert':'false'},body:p.blob});p.path=path;}
   const rows=await rest('inspections','on_conflict=id','POST',record(),{Prefer:'resolution=merge-duplicates,return=representation'});if(!Array.isArray(rows)||!rows.length)throw new ConnectionError('The reply was cut off. Press save again to make sure it is stored.');saved=rows[0];
  }catch(e){
   // After a lost connection the photos stay uploaded for the retry; after a refusal they are cleaned up.
   if(!(e instanceof ConnectionError)&&session)for(const p of inspPhotos)if(p.path&&p.blob){await deletePhoto(p.path).catch(()=>{});p.path=null;}
   if(/inspections_kind_month_key/.test(e.message))throw Error('An inspection for '+monthName(d.month)+' was already saved on another device. Go back to the list and refresh the page to see it.');
   throw e;
  }
 }
 dropDraft(key);dirty=false;for(const path of inspGone)await deletePhoto(path).catch(()=>{});
 inspections=inspections.filter(x=>x.id!==id).concat(saved).sort((a,b)=>b.month.localeCompare(a.month));
 clearInspPhotos();await reloadJobs();
 inspId=null;go('inspection',true);tell('Inspection saved.');
}
async function removeInspection(id){
 const x=inspections.find(r=>r.id===id);if(!x||!confirm('Delete the '+inspTypes[kindOf(x)].name.toLowerCase()+' for '+monthName(x.month)+'? This cannot be undone.'))return;
 if(!demo)await rest('inspections','id=eq.'+id,'DELETE');
 for(const p of x.photo_paths||[])await deletePhoto(p).catch(()=>{});
 inspections=inspections.filter(r=>r.id!==id);dropDraft('insp-'+id);dirty=false;clearInspPhotos();await reloadJobs();inspId=null;go('inspection',true);tell('Inspection deleted.');
}

const longDay=day=>new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
// Today and the last update, at the left of the dark header on every page of a computer.
function dayBlock(){
 const time=lastUpdate?new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Kuala_Lumpur'}).format(lastUpdate):'';
 return '<div class="banner-day web-only"><strong>'+esc(longDay(localDay()))+'</strong>'+(time?'<span>Last update '+esc(time)+'</span>':'')+'</div>';
}
// Dark header on Home: today, the numbers that matter (each opens its page).
function homeBanner(){
 const now=localDay(),month=now.slice(0,7);
 const nums=[[logs.filter(l=>l.job_date===now).length,'Today','show:today'],[logs.filter(l=>l.job_date.startsWith(month)).length,'This month','show:month'],[logs.filter(isOpen).length,'Open jobs','show:open']];
 return '<section class="banner" aria-label="Today at a glance"><svg class="tri" viewBox="0 0 260 60" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path class="t1" d="M40 0H140L90 50Z"/><path class="t2" d="M140 0L200 60H80Z"/><path class="t1" d="M140 0H260L200 60Z"/><path class="t3" d="M260 0V60H200Z"/></svg><i class="fade" aria-hidden="true"></i><div class="banner-name">Daily Work<br>Report</div>'+dayBlock()+'<div class="banner-side"><div class="stats">'+
 nums.map(([n,name,action])=>'<button type="button" class="stat" data-action="'+action+'"><strong>'+n+'</strong><span>'+name+'</span></button>').join('')+'</div></div></section>';
}
function dashboard(){
 const month=localDay().slice(0,7);
 const recent=logs.slice().sort((a,b)=>b.job_date.localeCompare(a.job_date)||b.created_at.localeCompare(a.created_at)).slice(0,6);
 const projects=Object.entries(logs.reduce((acc,l)=>{if(l.project)acc[l.project]=(acc[l.project]||0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const short=[['New job','new','plus'],['Today','report:daily','report'],['Month','report:monthly','print'],['Calendar','view:calendar','calendar'],['Guide','go:guide','guide']];
 const insp=canInspect()?'<section class="card"><div class="card-title"><h2>Inspections</h2></div>'+Object.entries(inspTypes).map(([kind,t])=>'<button type="button" class="mini-item" data-action="insp-kind:'+kind+'"><span><strong>'+esc(t.name)+'</strong>'+(inspWaits(kind)?'':'<small class="mini-sub">'+esc(monthName(inspDue(kind)))+'</small>')+'</span>'+inspNow(kind)+'</button>').join('')+'</section>':'';
 shell(header('Home','Your daily work overview')+
 '<nav class="shortcuts" aria-label="Shortcuts">'+short.map(([text,action,icon])=>'<button type="button" data-action="'+action+'"><i>'+ic(icon)+'</i><span>'+text+'</span></button>').join('')+'</nav>'+
 (readDraft('new')?'<div class="notice draft-note"><span>You have an unfinished job entry.</span>'+button('Continue','new')+'</div>':'')+
 '<div class="pair"><section class="card"><div class="card-title"><h2>Recent activities</h2></div>'+dailyQuote()+'<div class="log-list">'+(recent.length?recent.map(logRow).join(''):empty())+'</div></section><div class="side"><section class="card"><div class="card-title"><h2>Quick report</h2></div><p class="sub">Prepare a report for your daily records.</p><div class="form-actions start">'+button('Today’s report','report:daily','primary','report')+button('This month','report:monthly')+'</div></section>'+insp+
 '<section class="card projects"><div class="card-title"><h2>Projects</h2></div>'+(projects.length?projects.map(([p,n])=>'<div class="mini-item"><strong>'+esc(p)+'</strong><span class="chip">'+n+(n===1?' job':' jobs')+'</span></div>').join(''):empty('No projects yet','Project names appear with your entries.'))+'</section></div></div>','',null,homeBanner());
}
const projectNames=()=>[...new Set(logs.map(l=>l.project).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const selectOptions=(opts,current,placeholder=null)=>(placeholder===null?'':'<option value="">'+esc(placeholder)+'</option>')+opts.map(o=>'<option value="'+esc(o)+'" '+(o===current?'selected':'')+'>'+esc(o)+'</option>').join('');
const field=(label,name,value='',type='text',attrs='')=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><input id="'+name+'" name="'+name+'" value="'+esc(value)+'" type="'+type+'" '+attrs+'></div>';
const sel=(label,name,options,value='',placeholder=null)=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><select id="'+name+'" name="'+name+'">'+selectOptions(options,value,placeholder)+'</select></div>';
const area=(label,name,value='',placeholder='')=>'<div class="field span2"><label for="'+name+'">'+esc(label)+'</label><textarea id="'+name+'" name="'+name+'" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea></div>';
function filtered(f){const q=(f.q||'').trim().toLowerCase();return logs.filter(l=>(!f.start||l.job_date>=f.start)&&(!f.end||l.job_date<=f.end)&&(!f.project||l.project===f.project)&&(!f.status||(f.status==='Open'?isOpen(l):l.status===f.status))&&(!f.category||l.category===f.category)&&(!q||[l.title,l.project,l.location,l.description,l.findings,l.follow_up,l.category,l.hold_reason,l.job_no].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.job_date.localeCompare(a.job_date)||b.created_at.localeCompare(a.created_at));}
const calMarks={Completed:['completed','m3 8.5 3.2 3L13 5'],'Completed later':['completed later','M3 8h10M9 4l4 4-4 4'],Continued:['continued','M3 8h10M9 4l4 4-4 4'],'In progress':['in-progress','M3 8h.01M8 8h.01M13 8h.01'],Blocked:['blocked','M5.5 4v8M10.5 4v8'],Pending:['pending','M8 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z'],'On hold':['on-hold','M5.5 4v8M10.5 4v8']};
const calIcon=name=>'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+calMarks[name][1]+'"/></svg>';
const addDays=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
// Like the lists: an earlier day of a continued job shows that it went on. A blocked day stays, because its waiting days follow it.
function calName(l){
 const all=thread(l),last=all.at(-1);if(l.status==='Completed'||l.status==='Blocked'||!last||last.id===l.id)return l.status;
 return last.status==='Completed'?'Completed later':'Continued';
}
const calTitle=x=>{const last=thread(x.l).at(-1);return x.l.title+' ('+(x.name==='Completed later'?'completed '+formatDate(last.job_date):x.name)+')';};
// Jobs by day, plus the idle days of a blocked job (until work resumes, or until today).
function calendarItems(rows){
 const days={},add=(day,item)=>(days[day]=days[day]||[]).push(item);
 for(const l of rows.slice().sort((a,b)=>a.created_at.localeCompare(b.created_at)))add(l.job_date,{l,name:calName(l)});
 for(const l of rows.filter(x=>x.status==='Blocked')){
  const next=thread(l).find(x=>x.job_date>l.job_date),last=next?addDays(next.job_date,-1):localDay();
  if(thread(l).filter(x=>x.job_date===l.job_date).at(-1).id!==l.id)continue;
  for(let day=addDays(l.job_date,1),n=0;day<=last&&n<366;day=addDays(day,1),n++)add(day,{l,name:'On hold'});
 }
 return days;
}
function calendar(rows){
 const items=calendarItems(rows),today=localDay(),first=calMonth+'-01',lead=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7,start=addDays(first,-lead);
 const count=new Date(Date.UTC(+calMonth.slice(0,4),+calMonth.slice(5),0)).getUTCDate(),cells=Math.ceil((lead+count)/7)*7;
 const title=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(first+'T12:00:00Z'));
 let grid=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<div class="cal-dow"><span>'+d[0]+'</span>'+d.slice(1)+'</div>').join('');
 for(let i=0;i<cells;i++){
  const day=addDays(start,i),inside=day.startsWith(calMonth),list=inside?items[day]||[]:[],shown=list.length>3?2:3;
  grid+='<div class="cal-day'+(inside?'':' outside')+(day===today?' today':'')+(inside&&day===calDay?' selected':'')+'"'+(inside?' data-action="day:'+day+'"':'')+'>'+
  (inside?'<button type="button" class="cal-num" data-action="day:'+day+'" aria-pressed="'+(day===calDay)+'" aria-label="'+formatDate(day)+', '+list.length+(list.length===1?' job':' jobs')+'">'+Number(day.slice(8))+'</button>':'<span class="cal-num">'+Number(day.slice(8))+'</span>')+
  list.slice(0,shown).map(x=>'<button type="button" class="cal-job '+calMarks[x.name][0]+'" data-action="edit:'+esc(x.l.id)+'" title="'+esc(calTitle(x))+'" aria-label="'+esc(calTitle(x))+'">'+calIcon(x.name)+'<span>'+esc(x.l.title)+'</span></button>').join('')+
  (list.length>shown?'<button type="button" class="cal-more" data-action="more:'+day+'">+'+(list.length-shown)+' more</button>':'')+
  '<div class="cal-dots" aria-hidden="true">'+list.slice(0,4).map(x=>'<i class="'+calMarks[x.name][0]+'"></i>').join('')+'</div></div>';
 }
 const chosen=calDay.startsWith(calMonth)?items[calDay]||[]:[];
 return '<div class="cal-head"><h2 aria-live="polite">'+title+'</h2><button type="button" class="btn secondary" data-action="month:today">Today</button><button type="button" class="icon-btn" data-action="month:-1" aria-label="Previous month"><span class="flip">'+ic('arrow')+'</span></button><button type="button" class="icon-btn" data-action="month:1" aria-label="Next month">'+ic('arrow')+'</button></div>'+
 '<div class="calendar">'+grid+'</div><div class="cal-legend">'+Object.keys(calMarks).map(n=>'<span class="cal-job '+calMarks[n][0]+'">'+calIcon(n)+'<span>'+n+'</span></span>').join('')+'</div>'+
 '<div class="cal-list" id="cal-list"><div class="card-title"><h2>'+(calDay.startsWith(calMonth)?formatDate(calDay):'Select a day')+'</h2>'+(chosen.length?'<span class="muted">'+chosen.length+(chosen.length===1?' job':' jobs')+'</span>':'')+'</div><div class="log-list">'+
 (chosen.length?chosen.map(x=>x.name==='On hold'?'<article class="log-row"><div class="log-icon">'+ic('log')+'</div><div><div class="log-title">'+esc(x.l.title)+jobNo(x.l)+'</div><div class="log-meta">'+esc(waitText(x.l,' since '+formatDate(x.l.job_date)))+'</div></div><div class="row-actions"><span class="status blocked">On hold</span><button type="button" class="icon-btn" title="Edit job" aria-label="Edit '+esc(x.l.title)+'" data-action="edit:'+esc(x.l.id)+'">'+ic('edit')+'</button></div></article>':logRow(x.l)).join(''):'<p class="muted">'+(calDay.startsWith(calMonth)?'No jobs on this day. New job entry will use this date.':'Tap a day to see its jobs.')+'</p>')+'</div></div>';
}
const jobNote=l=>linkLine(l)||(startedText(l)||isWaiting(l)&&l.hold_reason?'<div class="log-link plain">'+esc([startedText(l),isWaiting(l)&&l.hold_reason?waitText(l):''].filter(Boolean).join(' • '))+'</div>':'');
const jobButtons=l=>(isOpen(l)?'<button type="button" class="btn secondary compact" data-action="continue:'+esc(l.id)+'" aria-label="Continue '+esc(l.title)+'">Continue</button>':'')+'<button type="button" aria-label="Edit '+esc(l.title)+'" title="Edit job" class="icon-btn" data-action="edit:'+esc(l.id)+'">'+ic('edit')+'</button><button type="button" aria-label="Delete '+esc(l.title)+'" title="Delete job" class="icon-btn del" data-action="delete:'+esc(l.id)+'">'+ic('trash')+'</button>';
const jobName=l=>'<button type="button" class="job-name" data-action="edit:'+esc(l.id)+'">'+esc(l.title)+'</button>';
function jobTable(rows){return '<div class="table-box"><table class="jobs"><thead><tr><th>Job</th><th class="c-date">Date</th><th class="c-work">Work performed</th><th class="c-proj">Project</th><th class="c-stat">Status</th><th class="c-act"><span class="sr-only">Actions</span></th></tr></thead><tbody>'+rows.map(l=>'<tr class="job-row"><td>'+jobName(l)+'<div class="job-sub">'+jobNo(l)+jobNote(l)+'</div></td><td class="nowrap">'+esc(formatDate(l.job_date))+'</td><td class="c-work"><span class="clamp">'+esc(l.description||'—')+'</span></td><td>'+esc(l.project||'—')+'<small>'+esc([l.location,l.category].filter(Boolean).join(' • '))+'</small></td><td>'+listStatus(l)+'</td><td><div class="row-actions">'+jobButtons(l)+'</div></td></tr>').join('')+'</tbody></table></div>';}
function history(){
 const f=historyFilters,cal=historyView==='calendar',rows=filtered(cal?{...f,start:'',end:''}:f).filter(l=>!f.status||f.status==='Completed'||isOpen(l)||cal&&l.status==='Blocked'),active=[f.project,f.category,!cal&&f.start,!cal&&f.end].filter(Boolean).length;
 const tabs='<div class="tabs" role="group" aria-label="Show jobs by status">'+[['','All'],['Open','Open'],['In progress','In progress'],['Pending','Pending'],['Blocked','Blocked'],['Completed','Completed']].map(([id,text])=>'<button type="button" data-action="tab:'+id+'" aria-pressed="'+(f.status===id)+'">'+text+'</button>').join('')+'</div>';
 const views='<div class="view-switch" role="group" aria-label="View">'+[['list','List'],['calendar','Calendar']].map(([id,text])=>'<button type="button" data-action="view:'+id+'" aria-pressed="'+(cal===(id==='calendar'))+'" aria-label="'+text+'" title="'+text+'">'+ic(id==='list'?'table':id)+'<span>'+text+'</span></button>').join('')+'</div>';
 const form='<details class="job-filter"><summary class="btn secondary">Filters'+(active?' ('+active+')':'')+'</summary><form id="history-filter" class="filter"><input type="hidden" name="status" value="'+esc(f.status)+'">'+sel('Project','project',projectNames(),f.project,'All projects')+sel('Category','category',categories,f.category,'All categories')+(cal?'':field('From','start',f.start,'date')+field('To','end',f.end,'date'))+'<div class="filter-actions"><button class="btn primary" type="submit">Apply filters</button>'+button('Reset','reset-history')+'</div></form></details>';
 const count=rows.length+' '+(rows.length===1?'record':'records')+(f.q?' for “'+esc(f.q)+'”':'');
 const found=count+(f.q||f.status||active?' <button type="button" class="text-btn" data-action="reset-history">Show all</button>':'');
 shell(header('Job history','Add, find and update your daily work logs.')+'<section class="card jobs-page"><div class="job-bar">'+tabs+'<div class="toolbar">'+form+button('New job entry','new','primary','plus')+views+'</div></div>'+'<p class="count job-count'+(f.q||f.status||active?'':' web-only')+'" role="status">'+found+'</p>'+
 (cal?calendar(rows):rows.length?(wide.matches?jobTable(rows):'<div class="log-list job-list">'+rows.map(logRow).join('')+'</div>'):empty('No matching job logs','Change the filters or add a new activity.'))+'</section>');
 // Emptying the search box shows every job again.
 $('.appbar [name=q]')?.addEventListener('input',e=>{if(!e.target.value&&historyFilters.q){historyFilters={...historyFilters,q:''};render();$('.appbar [name=q]')?.focus();}});
}
function photoBlock(path){return '<div class="photo" data-existing-photo="'+esc(path)+'"><img data-action="zoom-photo" tabindex="0" role="button" data-photo-path="'+esc(path)+'" alt="Job photo"><button type="button" class="icon-btn" data-action="remove-photo:'+esc(path)+'" aria-label="Remove attachment">'+ic('close')+'</button>'+captionInput('data-caption-path="'+esc(path)+'"',captions[path]||'')+'</div>';}
function showHold(){const status=$('#status').value,pending=status==='Pending',blocked=status==='Blocked',input=$('#hold_reason');$('#hold-field').hidden=!pending&&!blocked;input.required=blocked;$('#hold-field label').textContent=pending?'Pending due to':'Waiting for';input.placeholder=pending?'e.g. Schedule not confirmed':'e.g. Spare part purchase, permit approval';}
function entry(){
 clearPending();preparing=false;dirty=false;draftId=editing?.id||(continuing?'continue-'+threadKey(continuing):'new');
 const draft=readDraft(draftId);entryId=editing?.id||draft?.id||uid();
 // The server may have stored the entry even though the reply was lost: continue as an edit, not a duplicate.
 if(!editing&&draft)editing=logs.find(x=>x.id===draft.id)||null;
 threadId=editing?editing.thread_id||null:continuing?threadKey(continuing):null;
 const carried=!editing&&continuing?{title:continuing.title,project:continuing.project,location:continuing.location,category:continuing.category,status:'In progress',progress:continuing.progress}:{};
 captions={...editing?.photo_captions,...draft?.captions};
 const l={job_date:!editing&&!continuing&&newDate||localDay(),status:'Pending',category:'Inspection',progress:0,photo_paths:[],...carried,...editing,...draft?.values};
 shell(header(editing?'Edit job entry':continuing?'Continue job':'New job entry',!editing&&continuing?(continuing.job_no?'Job '+continuing.job_no+'. ':'')+'Last entry '+formatDate(continuing.job_date)+': '+continuing.status+', '+continuing.progress+'%'+(continuing.hold_reason?' ('+(continuing.status==='Pending'?'due to':'waiting for')+': '+continuing.hold_reason+')':'')+'. Record the work done since then.':(editing?.job_no?'Job '+editing.job_no+'. ':'')+'Record the work performed and any follow-up actions.',button('Back to history','go:history','secondary'))+(draft?'<div class="notice draft-note"><span>Your unsaved draft was restored. Photos need to be added again.</span>'+button('Discard draft','discard-draft')+'</div>':'')+
 '<form id="entry-form"><section class="card form-section"><h2>Job details</h2><div class="form-grid">'+field('Work date','job_date',l.job_date,'date','required')+sel('Job category','category',categories,l.category)+
 '<div class="span2">'+field('Job title','title',l.title,'text','required maxlength="200" placeholder="e.g. Emergency shower inspection"')+'</div>'+
 field('Project / client','project',l.project,'text','list="project-list" maxlength="120" placeholder="e.g. WBE, MLNG"')+'<datalist id="project-list">'+projectNames().map(p=>'<option value="'+esc(p)+'">').join('')+'</datalist>'+field('Location / equipment','location',l.location,'text','maxlength="160" placeholder="Site or equipment reference"')+'</div></section>'+
 '<section class="card form-section"><h2>Work activity</h2><div class="form-grid">'+area('Work performed','description',l.description,'Describe the activities carried out…')+area('Findings / issues','findings',l.findings,'Observations, defects or concerns…')+area('Follow-up action','follow_up',l.follow_up,'What needs to happen next?')+sel('Status','status',statuses,l.status)+field('Progress (%)','progress',l.progress,'number','min="0" max="100" required')+'<div class="span2" id="hold-field">'+field('Waiting for','hold_reason',l.hold_reason,'text','maxlength="160" placeholder="e.g. Spare part purchase, permit approval"')+'</div></div></section>'+
 '<section class="card form-section"><h2>Photo evidence</h2><div class="field"><label for="photos">Attach site photographs</label><input type="file" id="photos" name="photos" accept="image/jpeg,image/png,image/webp" multiple><small>Up to 6 photos per entry. Large photos are resized automatically.</small><small id="photo-note" role="status"></small></div><div class="photo-grid" id="existing-photos">'+(l.photo_paths||[]).map(photoBlock).join('')+'</div><div class="photo-grid" id="new-photos"></div></section><div class="form-actions">'+button('Cancel','go:history')+'<button type="submit" class="btn primary">'+(editing?'Save changes':'Save job entry')+'</button></div><div id="form-error" role="alert"></div></form>');
 $('#status').addEventListener('change',()=>{if($('#status').value==='Completed')$('#progress').value=100;else if($('#status').value==='Pending')$('#progress').value=0;showHold();});showHold();
 $('#photos').addEventListener('change',e=>addPhotos(e.target));
 const form=$('#entry-form'),keep=e=>{const d=e.target.dataset;if(e.target.id==='photos')return;if(d.captionPath)captions[d.captionPath]=e.target.value;if(d.captionNew){const p=pending.find(x=>x.key===d.captionNew);if(p)p.caption=e.target.value;}dirty=true;saveDraft(form);};
 form.addEventListener('input',keep);form.addEventListener('change',keep);
}
// Photos in a row share one height and are never cropped: each takes width in proportion to its shape (--r).
function reportPhotos(l,number){
 const paths=l.photo_paths||[],size=paths.length===4?2:3,rows=[];if(!paths.length)return '';
 for(let i=0;i<paths.length;i+=size)rows.push(paths.slice(i,i+size).map((p,j)=>{const name='Photo '+number+'.'+(i+j+1),text=l.photo_captions?.[p]||'';
  return '<figure><button type="button" class="photo-open" data-action="zoom" aria-label="Enlarge '+esc(name)+'"><img data-photo-path="'+esc(p)+'" alt="'+esc(text||name)+'"></button><figcaption><strong>'+name+'</strong> '+esc(text)+'</figcaption></figure>';}).join(''));
 return '<div class="report-photos'+(paths.length===1?' single':'')+'"><h4>'+(paths.length===1?'Photo':'Photos')+'</h4>'+rows.map(x=>'<div class="photo-row">'+x+'</div>').join('')+'</div>';
}
function fitPhotos(){for(const row of document.querySelectorAll('.photo-row')){let total=0;const figures=[...row.children];for(const f of figures){const img=$('img',f),ratio=img.naturalWidth?img.naturalWidth/img.naturalHeight:.75;f.style.setProperty('--r',ratio);total+=ratio;}row.style.setProperty('--total',total);row.style.setProperty('--gaps',figures.length-1);}}
function zoomPhoto(figure){
 const img=$('img',figure),note=$('figcaption',figure)?.innerHTML||esc($('.photo-caption',figure)?.value||'');if(!img.naturalWidth){tell('This photo has not loaded. Check your connection.');return;}
 const box=document.createElement('dialog');box.className='viewer';box.setAttribute('aria-label','Photo');
 box.innerHTML='<img src="'+esc(img.src)+'" alt="'+esc(img.alt)+'"><div><p>'+note+'</p><button type="button" class="btn secondary">Close</button></div>';
 box.addEventListener('click',e=>{if(e.target===box||e.target.closest('button'))box.close();});box.addEventListener('close',()=>box.remove());
 document.body.append(box);box.showModal();
}
function reports(){
 const f=reportFilters, rows=filtered(f).slice().reverse(),title='Daily Work Report';
 const period=f.start===f.end&&f.start?formatDate(f.start):(f.start?formatDate(f.start):'All dates')+' – '+(f.end?formatDate(f.end):'Present');
 const onPreset=Object.values(reportPresets).some(get=>{const [a,b]=get();return f.start===a&&f.end===b;}),extra=(onPreset?0:1)+(f.project?1:0)+(f.includePhotos?0:1); // shown on the phone's Filters button
 const preset=(text,id)=>{const [a,b]=reportPresets[id]();return '<button type="button" class="btn secondary" data-action="report:'+id+'" aria-pressed="'+(f.start===a&&f.end===b)+'">'+text+'</button>';};
 const reportRows=rows.map((l,i)=>'<section class="report-section"><div style="display:flex;justify-content:space-between;align-items:start;gap:12px"><h3>'+(i+1)+'. '+esc(l.title)+jobNo(l)+'</h3>'+labelStatus(l.status)+'</div><p class="log-meta">'+esc([formatDate(l.job_date),l.project,l.location,l.category].filter(Boolean).join(' | '))+'</p>'+timeline(l).map(x=>'<p class="report-dates">'+esc(x)+'</p>').join('')+'<dl><dt>Work performed</dt><dd>'+esc(l.description||'—')+'</dd><dt>Findings</dt><dd>'+esc(l.findings||'—')+'</dd><dt>Follow-up</dt><dd>'+esc(l.follow_up||'—')+'</dd><dt>Progress</dt><dd>'+esc(l.progress)+'%</dd></dl>'+(f.includePhotos?reportPhotos(l,i+1):'')+'</section>').join('');
 shell(header('Reports','Preview a report and print or save it as an A4 PDF.')+'<div class="rep"><section class="card no-print rep-panel"><div class="card-title"><h2>Report period</h2></div><div class="action-group presets">'+preset('Today','daily')+preset('This week','weekly')+preset('This month','monthly')+'</div><div class="rep-tools"><details class="job-filter rep-filter"'+(wide.matches?' open':'')+'><summary class="btn secondary">Filters'+(extra?' ('+extra+')':'')+'</summary><form id="report-filter" class="filter">'+field('From','start',f.start,'date','required')+field('To','end',f.end,'date','required')+'<div class="project">'+sel('Project','project',projectNames(),f.project,'All projects')+'</div><label class="check"><input type="checkbox" name="includePhotos" '+(f.includePhotos?'checked':'')+'> Include photos</label><div class="filter-actions"><button class="btn secondary" type="submit">Update preview</button></div></form></details><div class="rep-print">'+button('Print / Save PDF','print','primary','print')+'<p class="muted">In the print window, choose Save as PDF or your printer.</p></div></div></section><div class="rep-desk">'+
 paper('<article class="report-paper" id="print-report"><header class="report-head"><div><h2>'+title+'</h2><p>'+esc(profile.company||'Engineering work log')+'</p></div><div><strong>'+esc(period)+'</strong><p>'+esc(f.project||'All projects')+'</p></div></header><div style="display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap"><div><strong>Prepared by:</strong> '+esc(profile.full_name||session?.user?.email||'Demo user')+(profile.position?'<div>'+esc(profile.position)+'</div>':'')+'</div><div><strong>Total activities:</strong> '+rows.length+'<div><strong>Completed:</strong> '+rows.filter(l=>l.status==='Completed').length+'</div></div></div>'+(rows.length?reportRows:'<div class="empty">No activities in the selected report period.</div>')+'<footer class="report-foot">Generated '+esc(formatDate(localDay()))+' · Daily Work Report'+(demo?' · SAMPLE DATA':'')+'</footer></article>')+'</div></div>','reports');
}
// Chart at the top of the Guide: how the pages feed each other. Accounts without Inspection see the job side only.
function guideMap(){
 const all=canInspect(),box=(x,y,w,title,sub,cls='')=>'<g class="'+cls+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+(sub?52:36)+'" rx="8"/><text class="mt" x="'+(x+w/2)+'" y="'+(y+(sub?22:23))+'">'+title+'</text>'+(sub?'<text class="ms" x="'+(x+w/2)+'" y="'+(y+39)+'">'+sub+'</text>':'')+'</g>',line=(d,cls='')=>'<path class="ml '+cls+'" d="'+d+'" marker-end="url(#map-arrow)"/>';
 const jobs=box(8,84,152,'New job entry','You type the work','job')+line('M84 136V177')+box(8,184,152,'Job history','List and calendar','job')+line('M43 236V277')+line('M125 236V277')+box(8,284,70,'Home','Totals','out')+box(90,284,70,'Reports','PDF','out')+line('M125 384V343')+box(8,384,152,'Account','Your name on reports');
 const insp=box(200,84,152,'New inspection','3 monthly checklists','insp')+line('M276 136V177')+box(200,184,152,'Past records','One for each month','insp')+line('M276 236V277')+box(200,284,152,'Inspection form','Print and sign','out')+line('M200 210H167','auto');
 const svg='<svg class="map'+(all?'':' half')+'" viewBox="0 0 '+(all?360:168)+' 444" role="img" aria-label="Flow chart. Sign in, then add a job entry'+(all?' or an inspection. A saved inspection also adds a job to Job history':'')+'. Job history feeds Home and Reports."><defs><marker id="map-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="context-stroke" stroke-width="1.4"/></marker></defs>'+box(all?120:24,8,120,'Sign in','')+(all?line('M180 44V62H84V77')+line('M180 44V62H276V77'):line('M84 44V77'))+jobs+(all?insp:'')+'</svg>';
 const say=[['Job entry','Every job you add is kept in Job history. Home and Reports are made from it, so you never type the same work twice.'],...(all?[['Inspection','Each saved inspection is kept in Past records, where you print the form for signatures.'],['The link between them','When you save an inspection, the app adds one job to Job history by itself. This is the thick arrow.']]:[]),['Reports','Choose a day, week or month, then print it or save it as a PDF. Your name and company come from the Account page.'],['Phone and computer','Records are stored online under your login, so both show the same after you save.']];
 return '<section class="card guide"><h2>How everything connects</h2><div class="map-wrap">'+svg+'<dl class="map-notes">'+say.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></div></section>';
}
// Guide for the Inspection tab, shown only to accounts that have the tab.
function inspGuide(row,table){
 const step=(n,title,text)=>'<li><b>'+n+'</b><strong>'+title+'</strong><span>'+text+'</span></li>',tag=(text,cls)=>'<span class="status '+cls+'">'+text+'</span>';
 return '<section class="card guide" id="guide-insp"><h2>5. Inspection</h2><p>Three inspections, one for each month: forklift, generator set and warehouse. Only approved accounts see this tab.</p>'+
 '<h3>When to do it</h3>'+table(['Inspection','When','Example'],[
  row('Forklift, generator','After the month has ended.','From 1 January, do the inspection for December.'),
  row('Warehouse','During the month, before it ends.','In January, do the inspection for January.')])+
 '<ol class="guide-steps">'+step(1,'Start','Open Inspection and press New inspection on the card you need.')+step(2,'Answer','Choose a result for every item. Write a remark for any problem.')+step(3,'Add photos','Forklift and generator only. Type a short description under each photo.')+step(4,'Save','Press Save inspection at the end of the form.')+step(5,'Print and sign','Press Print / PDF, then sign the paper by hand.')+'</ol>'+
 '<h3>Which result to choose</h3>'+table(['Forklift, generator','Warehouse','Use it when'],[
  row('√ OK','Yes','The item is good. For a leak item, √ OK means there is no leak.'),
  row('X Not OK','No','There is a problem. Always write what is wrong in Remarks.'),
  row('N/A','N/A','The machine or warehouse does not have this item.')])+
 '<h3>Filling in the form</h3>'+table(['Part','What to do'],[
  row('Quantity','It is fixed. Click the number only if it changed this month. A dash means no quantity.'),
  row('Problem found','Forklift and generator: write it in Remarks and add a photo. Warehouse: add it under <strong>Findings and corrective actions</strong> with who will fix it and by when. Change it to Closed when it is fixed.'),
  row('Photos','Up to 5 for the forklift and 6 for the generator. Photos are kept only after you save.'),
  row('Sign-off','Names and positions are copied from last month. Check them, then fill in the dates.'),
  row('Not finished?','Your answers stay on this device as a draft. You can also save now and open it again later.')])+
 '<h3>What the card shows</h3>'+table(['Label','Meaning'],[
  row(tag('Not done','pending'),'The inspection that is due now is not saved yet.'),
  row(tag('5 items left','in-progress'),'Saved, but some items have no answer.'),
  row(tag('2 items not OK','in-progress'),'Finished, with problems to fix.'),
  row(tag('All OK','completed'),'Finished with no problem. The warehouse card says No open actions.')])+
 '<h3>Print old reports</h3><p>Press <strong>Past records</strong> on a card, choose the month and year, then <strong>Print report</strong>. Choose <strong>All saved months</strong> to print the whole year.</p>'+
 '<h3>Job history</h3><p>A saved inspection is added to the Job history of the person who created it, so do not add it again as a new job. Editing the inspection updates that job.</p></section>';
}
function guide(){
 const row=(...cells)=>'<tr>'+cells.map((c,i)=>i?'<td>'+c+'</td>':'<th scope="row">'+c+'</th>').join('')+'</tr>';
 const table=(heads,rows)=>'<div class="table-wrap"><table class="guide-table"><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
 const names=Object.entries(logs.reduce((acc,l)=>{if(l.project)acc[l.project]=(acc[l.project]||0)+1;return acc},{})).sort((a,b)=>a[0].localeCompare(b[0]));
 shell(header('Guide','How to fill in job entries so every report stays consistent.','')+
 '<div class="guide-page"><nav class="guide-index" aria-label="On this page"></nav><div class="guide-body">'+guideMap()+'<section class="card guide"><h2>1. Status</h2><p>Choose the status that was true at the end of that work day.</p>'+
 table(['Status','Use it when','Progress'],[
  row(labelStatus('Pending'),'The job has not started. Fill in <strong>Pending due to</strong>, e.g. schedule not confirmed.','Set to 0%'),
  row(labelStatus('In progress'),'Work has started but is not finished.','Your estimate, e.g. 50%'),
  row(labelStatus('Blocked'),'Work has started but must stop and wait. Fill in <strong>Waiting for</strong>, e.g. spare part purchase.','Where the work stopped'),
  row(labelStatus('Completed'),'All the work is finished.','Set to 100%')])+
 '<h3>Pending or Blocked?</h3><p>If no work has been done yet, choose <strong>Pending</strong>. If you have started and cannot go on, choose <strong>Blocked</strong>.</p><h3>When a job takes more than one day</h3><p>Tap <strong>Continue</strong> on the unfinished job each day you work on it. Do not change the earlier entry to Completed. In the lists, the earlier entry shows <strong>Continued</strong> or <strong>Completed</strong> with the date by itself. The report shows the steps in order:</p>'+
 '<div class="guide-example"><p>Pending 18 Dec 2026 to 20 Dec 2026: Schedule not confirmed</p><p>Started 21 Dec 2026</p><p>On hold 21 Dec 2026 to 22 Dec 2026: Spare part purchase</p><p>Completed 23 Dec 2026</p></div></section>'+
 '<section class="card guide"><h2>2. Numbering</h2>'+
 table(['Number','Example','Meaning'],[
  row('Job ID','<span class="job-no first">211226/1</span>','Start date (21-12-26), then the number of the job that day. Made by the app. It stays the same when the job is continued.'),
  row('List number','1, 2, 3','The position in that report only. It changes with the dates you choose, so do not use it as a reference.'),
  row('Photo number','Photo 2.1','First photo of job number 2 in that report.')])+
 '<p>When you talk about a job, use its <strong>Job ID</strong>. Search for it in Job history to see every entry of that job.</p></section>'+
 '<section class="card guide"><h2>3. Short forms</h2><p>In <strong>Project / client</strong>, write who the work is for. Use the same short form all year, because the app treats each spelling as a different project.</p>'+
 table(['Always write','For','Do not write'],[
  row('WBE','Whitebeard Engineering: internal work such as warehouse, forklift, stock count and office work','Whitebeard, Whitebeard Engineering, W.B.E.'),
  row('MLNG','Work for Malaysia LNG','Malaysia LNG, MLNG Bintulu, M.L.N.G.')])+
 '<p>For a new client, choose one short form at the first job and keep it. Put the place or equipment in <strong>Location / equipment</strong>, not in the project name.</p>'+
 (names.length?'<h3>Names in your saved jobs</h3><p>If the same client appears twice with different spelling, edit those jobs so they match.</p><div class="name-list">'+names.map(([n,c])=>'<span class="chip">'+esc(n)+' ('+c+')</span>').join('')+'</div>':'')+'</section>'+
 '<section class="card guide"><h2>4. Adding jobs and the calendar</h2><p>Add every new job in <strong>Job history</strong>. Use <strong>List</strong> to search and <strong>Calendar</strong> to see the whole month.</p>'+
 table(['To do this','In the calendar'],[
  row('See a day','Tap the day. Its jobs appear below the calendar.'),
  row('Add a job','Tap the day, then <strong>New job entry</strong>. The date is filled in.'),
  row('Open a job','Tap its title, or the pencil in the list below.'),
  row('Arrow on a job','The job went on after that day. Blue or green means it is completed now. Grey means it is not finished yet.'),
  row('Striped job','The job was on hold that day, so no work was done on it.')])+'</section>'+(canInspect()?inspGuide(row,table):'')+'</div></div>');
 const topicIcons={How:'map',Status:'check',Numbering:'number',Short:'letters',Adding:'calendar',Inspection:'inspection'};
 $('.guide-index').innerHTML='<strong class="web-only">On this page</strong>'+[...document.querySelectorAll('.guide-body>.guide>h2')].map((h,i)=>{const text=h.textContent.replace(/^\d+\. /,'');return '<button type="button" data-action="guide-to:'+i+'">'+ic(topicIcons[text.split(' ')[0]]||'guide')+'<span>'+esc(text)+'</span></button>';}).join('');
 guideMark(0);guideHold=0;$('.main').addEventListener('scroll',guideSpy,{passive:true});
}
// Guide on a computer: the list at the left marks the topic being read. A pressed topic stays marked while the page moves to it.
let guideHold=0;
function guideMark(at){if(!wide.matches)return;document.querySelectorAll('.guide-index button').forEach((b,i)=>{b.classList.toggle('now',i===at);i===at?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');});}
function guideSpy(){
 if(page!=='guide'||Date.now()<guideHold)return;
 const main=$('.main'),line=main.getBoundingClientRect().top+main.clientHeight/4,cards=[...document.querySelectorAll('.guide-body>.guide')];
 guideMark(main.scrollTop+main.clientHeight>=main.scrollHeight-4?cards.length-1:Math.max(0,cards.findLastIndex(c=>c.getBoundingClientRect().top<=line)));
}
let profileEdit=false; // Account: saved details are shown as text until Edit profile is pressed
const profileFields=[['Full name','full_name',120],['Company','company',160],['Position','position',120]];
function profileCard(){
 const open=profileEdit||!profile.full_name;
 return '<section class="card form-section identity"><h2 class="web-only">Report identity</h2><p class="sub">Printed at the top of your reports.</p>'+(open?
 '<form id="profile-form"><div class="form-grid">'+profileFields.map(([label,name,max])=>field(label,name,profile[name],'text','maxlength="'+max+'"')).join('')+'</div><div class="form-actions"><button type="submit" class="btn primary">Save profile</button>'+(profileEdit&&profile.full_name?button('Cancel','cancel-me'):'')+'</div></form>':
 '<dl class="me-list">'+profileFields.map(([label,name])=>'<div><dt>'+label+'</dt><dd>'+esc(profile[name]||'—')+'</dd></div>').join('')+'</dl><div class="form-actions start">'+button('Edit profile','edit-me','secondary','edit')+'</div>')+'</section>';
}
// Its own page, opened from Account. The phone has the back arrow in the header; the computer has this button.
function identity(){shell(header('Report identity','Printed at the top of your reports.')+'<div class="web-only back-row">'+button('Back to Account','go:settings','secondary','back')+'</div>'+profileCard());}
function settings(){
 const name=profile.full_name||session?.user?.email||'Demo user',pick='<select id="theme-pick" data-theme-pick aria-label="Colour theme">'+Object.entries(themes).map(([id,[text]])=>'<option value="'+id+'"'+(id===theme?' selected':'')+'>'+text+'</option>').join('')+'</select>';
 shell(header('Account','Your name, colour theme and account.')+
 '<section class="card form-section me"><div class="me-top"><button type="button" class="avatar avatar-edit" data-action="edit-me" aria-label="Edit your name, company and position" title="Edit your details">'+esc(name.charAt(0).toUpperCase())+'<span class="badge">'+ic('edit')+'</span></button><div><h2>'+esc(name)+'</h2><p class="sub">'+esc(profile.position||'Work log')+'</p><p class="sub web-only">'+esc(session?.user?.email||'Local sample demo')+'</p></div><span class="me-dot" aria-hidden="true"></span></div></section>'+
 '<section class="card form-section me-menu"><button type="button" class="mini-item" data-action="go:identity"><span class="me-link">'+ic('identity')+'<strong>Report identity</strong></span>'+ic('arrow')+'</button><div class="mini-item theme-row"><span class="me-link">'+ic('theme')+'<strong>Theme</strong></span>'+pick+'</div>'+
 (canInspect()?'<button type="button" class="mini-item phone-only" data-action="go:guide"><span class="me-link">'+ic('guide')+'<strong>Guide</strong></span>'+ic('arrow')+'</button>':'')+'</section>'+
 '<section class="card form-section"><div class="form-actions start">'+button('Sign out','logout','secondary','logout')+'</div>'+(version?'<p class="muted app-version">App version '+esc(version)+'</p>':'')+'</section>');
}
function reportName(){const f=reportFilters,names=[...new Set(filtered(f).map(l=>l.project))],project=f.project||(names.length===1?names[0]:'');
 return ['Daily Work Report',f.start===f.end?f.start:f.start+' to '+f.end,project].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g,'-');}
function offline(message){waitingForSignal=true;showNet();app.innerHTML='<main class="status-page">'+brand()+'<h1>No connection</h1><p class="sub">'+esc(message)+' You are still signed in.</p>'+button('Retry','retry','primary')+'</main>';}
function loading(){app.innerHTML='<main class="status-page">'+brand()+'<p class="sub" role="status">Loading your records…</p></main>';}
function render(){$('.viewer')?.close();document.title=page==='report'&&(demo||session)?reportName():'Daily Work Report';if(!demo&&!session){login();return}({dashboard,history,entry,report:reports,guide,settings,identity,inspection,inspform}[page]||dashboard)();}
let guideFrom='settings'; // where the phone's back arrow on Guide returns to
const pageState=()=>({insp:page==='inspform'?inspId||'new':null,kind:page.startsWith('insp')?inspKind:null,page,edit:page==='entry'?editing?.id||null:null,cont:page==='entry'&&!editing?continuing?.id||null:null,date:page==='entry'?newDate:null});
function go(p,replace=false){app.dataset.view='';if(p==='guide'&&page!=='guide')guideFrom=page==='dashboard'?'dashboard':'settings';const same=p===page&&(window.history.state?.kind||null)===(p.startsWith('insp')?inspKind:null);page=p;dirty=profileEdit=false;window.history[replace||same?'replaceState':'pushState'](pageState(),'');window.scrollTo({top:0,behavior:'instant'});render();}
const mayLeaveForGood=()=>!hasDrafts()||confirm('Sign out? Your unfinished draft on this device will be deleted.');
const mayLeave=()=>page==='inspform'?!dirty||confirm('Leave this inspection? Your changes are kept as a draft on this device, but new photos are not.'):page!=='entry'||!dirty||confirm('Leave this entry? Your text is kept as a draft, but photo changes are not.');
// Restore the page held in browser history (Back button, reload, or signing in again).
function resume(state=window.history.state){
 removedPhotos.clear();editing=null;continuing=null;newDate=state?.date||null;let next=['dashboard','history','entry','report','guide','settings','identity','inspection','inspform'].includes(state?.page)?state.page:'dashboard';
 inspId=null;inspKind=inspTypes[state?.kind]?state.kind:null;if(next.startsWith('insp')&&!canInspect())next='dashboard';
 if(next==='inspform'){inspId=state.insp&&state.insp!=='new'?state.insp:null;if(inspId&&!inspections.find(x=>x.id===inspId)){inspId=null;next='inspection';}else if(!inspId&&!inspKind)inspKind='warehouse';}
 if(next==='entry'&&state.edit){editing=logs.find(l=>l.id===state.edit)||null;if(!editing)next='history';}
 if(next==='entry'&&state.cont){continuing=logs.find(l=>l.id===state.cont)||null;if(!continuing)next='history';}
 go(next,true);
}
window.addEventListener('popstate',e=>{
 if(!demo&&!session){login();return;}
 if(waitingForSignal)return;
 if(busy||!mayLeave()){window.history.pushState(pageState(),'');return;}
 resume(e.state);
});
window.addEventListener('beforeunload',e=>{if((page==='entry'||page==='inspform')&&dirty)e.preventDefault();});
window.addEventListener('online',()=>{if(waitingForSignal)start();else if(fromCopy)reconnect();else showNet();});
window.addEventListener('offline',showNet);
function demoStart(){
 demo=true;lastUpdate=new Date();profile={full_name:'Demo Engineer',company:'Sample Engineering Company',position:'Mechanical Engineer'};
 const day=localDay(),created_at=new Date().toISOString();
 const make=(title,project,category,description,status,progress)=>({id:uid(),job_date:day,created_at,title,project,location:'',category,description,findings:'',follow_up:'',status,progress,photo_paths:[]});
 inspections=demoInspections();
 logs=[make('Emergency shower inspection','MLNG','Inspection','Checked water flow, nozzle condition and accessibility.','Completed',100),make('Material preparation','Samalaju','Procurement','Reviewed spare parts availability for the upcoming maintenance work.','In progress',60),make('Technical documentation','Office','Documentation','Updated job records and prepared the technical report.','Pending',0)];
 go('dashboard');
}
async function uploadPhotos(id){for(const p of pending){if(p.path)continue;const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[p.blob.type];const path=session.user.id+'/'+id+'/'+uid()+'.'+ext;await request('/storage/v1/object/job-photos/'+pathEncode(path),{method:'POST',headers:{'Content-Type':p.blob.type,'x-upsert':'false'},body:p.blob});p.path=path;}}
async function deletePhoto(p){if(demo){const u=photoUrls.get(p);if(u)URL.revokeObjectURL(u);photoUrls.delete(p);return;}await request('/storage/v1/object/job-photos/'+pathEncode(p),{method:'DELETE'});}
function setFormBusy(form,value){busy=value;for(const btn of form.querySelectorAll('button'))btn.disabled=value;}
const savedCaptions=existing=>Object.fromEntries([...existing.map(p=>[p,captions[p]]),...pending.map(p=>[p.path,p.caption])].map(([p,c])=>[p,(c||'').trim()]).filter(([,c])=>c));
async function saveEntry(form){
 if(preparing)throw Error('Photos are still being prepared. Try again in a moment.');
 const f=Object.fromEntries(new FormData(form)),existing=keptPhotos(),id=entryId;
 const record={id,thread_id:threadId,job_date:f.job_date,title:f.title.trim(),project:f.project.trim(),location:f.location.trim(),category:f.category,description:f.description.trim(),findings:f.findings.trim(),follow_up:f.follow_up.trim(),status:f.status,hold_reason:isWaiting(f)?f.hold_reason.trim():'',progress:f.status==='Completed'?100:Number(f.progress)};
 if(!record.title)throw Error('Enter a job title.');
 saveDraft(form);
 let saved;
 if(demo){for(const p of pending){p.path='demo/'+uid();photoUrls.set(p.path,URL.createObjectURL(p.blob));}saved={...(editing||{created_at:new Date().toISOString()}),...record,photo_paths:[...existing,...pending.map(p=>p.path)],photo_captions:savedCaptions(existing)};}
 else{
  try{
   await uploadPhotos(id);
   const data={...record,user_id:session.user.id,photo_paths:[...existing,...pending.map(p=>p.path)],photo_captions:savedCaptions(existing)};
   // Fixed id + upsert: retrying after a lost reply updates the same record instead of adding a second one.
   const rows=editing?await rest('job_logs','id=eq.'+id,'PATCH',data):await rest('job_logs','on_conflict=id','POST',data,{Prefer:'resolution=merge-duplicates,return=representation'});
   if(!Array.isArray(rows))throw new ConnectionError('The reply was cut off. Press save again to make sure it is stored.');
   if(!rows.length){
    editing=null;entryId=uid();removedPhotos.clear();$('#existing-photos')?.replaceChildren();
    throw Error('Not saved: this job was deleted on another device. Press save again to store it as a new job.');
   }
   saved=rows[0];
  }catch(e){
   // After a lost connection the photos stay uploaded for the retry; after a refusal they are cleaned up.
   if(!(e instanceof ConnectionError)&&session)for(const p of pending)if(p.path){await deletePhoto(p.path).catch(()=>{});p.path=null;}
   throw e;
  }
 }
 dropDraft(draftId);logs=logs.filter(row=>row.id!==id).concat(saved);
 let cleanupFailed=false;
 for(const p of removedPhotos){try{await deletePhoto(p);}catch{cleanupFailed=true;}}
 editing=null;continuing=null;removedPhotos.clear();clearPending();
 let stale=false;if(!demo){try{await loadData();}catch{stale=true;}}
 calDay=record.job_date;calMonth=calDay.slice(0,7);go('history',true);tell(cleanupFailed?'Job saved. An old photo could not be removed from storage.':stale?'Job saved. The list could not be refreshed yet.':'Job entry saved.');
}
async function removeJob(id){const l=logs.find(x=>x.id===id);if(!l||!confirm('Delete "'+l.title+'"? This cannot be undone.'))return;
 if(!demo)await rest('job_logs','id=eq.'+id,'DELETE');
 logs=logs.filter(x=>x.id!==id);keepCopy();let failed=false;for(const p of l.photo_paths||[]){try{await deletePhoto(p)}catch{failed=true;}}render();tell(failed?'Job deleted; some photo files could not be removed.':'Job entry deleted.');
}
async function printReport(){
 if(!filtered(reportFilters).length){tell('There are no records to print for this period.');return;}
 const btn=$('[data-action="print"]');if(btn)btn.disabled=true;
 try{await fillPhotos();const imgs=[...$('#print-report').querySelectorAll('img')];await Promise.all(imgs.map(img=>img.decode().catch(()=>{})));if(imgs.some(img=>!img.naturalWidth)){tell('Some photos could not load. Reopen the report or exclude photos before printing.');return;}fitPhotos();window.print();}finally{if(btn)btn.disabled=false;}
}
app.addEventListener('click',async e=>{
 const target=e.target.closest('[data-action]');if(!target||busy)return;
 const [action,...restAction]=target.dataset.action.split(':');const arg=restAction.join(':');
 try{
 if(action==='demo'){demoStart();return;}
 if(action==='go'){if(mayLeave()){if(arg==='inspection')inspKind=null;
  // Opening Job history from the menu starts fresh. Cancel or Back from a job entry keeps the search.
  if(arg==='history'&&(page!=='entry'||target.closest('.mobile-nav,.sidebar'))){historyFilters=noFilters();try{historyView=localStorage.getItem('dwr.view')==='calendar'?'calendar':'list';}catch{}}
  go(arg);}return;}
 if(action==='cancel-me'){profileEdit=dirty=false;render();$('.main [data-action=edit-me].btn')?.focus({preventScroll:true});return;}
 if(action==='edit-me'){if(page!=='identity')go('identity');if(!$('#profile-form')){profileEdit=true;render();}const el=$('#profile-form [name=full_name]');el.focus({preventScroll:true});el.closest('.card').scrollIntoView({block:'nearest'});return;}
 if(action==='guide-to'){guideHold=Date.now()+400;guideMark(+arg);document.querySelectorAll('.guide-body>.guide')[+arg]?.scrollIntoView({block:'start'});return;}
 if(action==='insp-kind'){if(mayLeave()){inspKind=arg;inspId=null;go('inspection');}return;}
 if(action==='retry'){await start();return;}
 if(action==='discard-draft'){if(!confirm('Discard this draft? The text cannot be recovered.'))return;dropDraft(draftId);removedPhotos.clear();if(draftId!==editing?.id)editing=null;render();return;}
 if(action==='remove-new'){const p=pending.find(x=>x.key===arg);if(p){URL.revokeObjectURL(p.url);pending=pending.filter(x=>x!==p);if(p.path)deletePhoto(p.path).catch(()=>{});drawPending();}return;}
 if(action==='continue'){const l=logs.find(x=>x.id===arg);if(l){editing=null;continuing=l;removedPhotos.clear();go('entry');}return;}
 if(action==='tab'){historyFilters={...historyFilters,status:arg};render();$('[data-action="tab:'+arg+'"]')?.focus({preventScroll:true});return;}
 if(action==='show'){const today=localDay();historyFilters={...noFilters(),...(arg==='open'?{status:'Open'}:arg==='today'?{start:today,end:today}:{start:monthStart(),end:today})};historyView='list';go('history');return;}
 if(action==='view'){historyView=arg==='calendar'?'calendar':'list';try{localStorage.setItem('dwr.view',historyView)}catch{}if(page!=='history'){historyFilters=noFilters();go('history');return;}render();$('[data-action="view:'+arg+'"]')?.focus({preventScroll:true});return;}
 if(action==='day'||action==='more'){calDay=arg;render();$('.cal-num[data-action="day:'+arg+'"]')?.focus({preventScroll:true});if(action==='more')$('#cal-list').scrollIntoView({block:'nearest'});return;}
 if(action==='month'){const today=localDay();calMonth=arg==='today'?today.slice(0,7):addDays(calMonth+(arg==='1'?'-28':'-01'),arg==='1'?7:-1).slice(0,7);calDay=calMonth===today.slice(0,7)?today:'';render();$('[data-action="month:'+arg+'"]')?.focus({preventScroll:true});return;}
 if(action==='new'){newDate=page==='history'&&historyView==='calendar'&&calDay?calDay:null;editing=null;continuing=null;removedPhotos.clear();go('entry');return;}
 if(action==='edit'){continuing=null;editing=logs.find(l=>l.id===arg)||null;removedPhotos.clear();if(editing)go('entry');return;}
 if(action==='insp-new'){inspId=null;inspKind=arg;go('inspform');return;}
 if(action==='insp-open'){inspId=arg;go('inspform');return;}
 if(action==='insp-add'){addFinding();return;}
 if(action==='insp-rm'){target.closest('.find-row').remove();numberFindings();inspRecalc();dirty=true;return;}
 if(action==='insp-print-list'){target.disabled=true;try{await inspPrintPicked();}finally{target.disabled=false;}return;}
 if(action==='insp-print'){await inspPrint();return;}
 if(action==='insp-photo-rm'){const p=inspPhotos.find(x=>x.key===arg);if(p){if(p.url)URL.revokeObjectURL(p.url);if(p.path)inspGone.push(p.path);inspPhotos=inspPhotos.filter(x=>x!==p);dirty=true;drawInspPhotos();}return;}
 if(action==='insp-del'){busy=true;await removeInspection(arg);return;}
 if(action==='delete'){busy=true;await removeJob(arg);return;}
 if(action==='remove-photo'){dirty=true;removedPhotos.add(arg);target.closest('.photo').remove();return;}
 if(action==='job'){historyFilters={...noFilters(),q:arg};historyView='list';go('history');return;}
 if(action==='reset-history'){historyFilters=noFilters();render();return;}
 if(action==='report'){const [start,end]=reportPresets[arg]();reportFilters={...reportFilters,start,end};go('report');return;}
 if(action==='zoom'){zoomPhoto(target.closest('figure'));return;}
 if(action==='zoom-photo'){zoomPhoto(target.closest('.photo'));return;}
 if(action==='print'){await printReport();return;}
 if(action==='logout'){if(!mayLeaveForGood())return;dropAllDrafts();dirty=false;clearPending();if(!demo&&session){try{await request('/auth/v1/logout',{method:'POST'})}catch{}}clearSession();demo=false;logs=[];inspections=[];inspAllowed=false;inspForms={};inspId=null;inspKind=null;clearInspPhotos();profile={};editing=null;continuing=null;removedPhotos.clear();historyFilters=noFilters();reportFilters={start:localDay(),end:localDay(),project:'',includePhotos:true};page='dashboard';window.history.replaceState(pageState(),'');render();return;}
 }catch(err){if(!demo&&!session)login(err.message);else tell(err.message||'Something went wrong.');}finally{busy=false;}
});
document.addEventListener('change',e=>{if(e.target.matches?.('[data-theme-pick]'))setTheme(e.target.value);});
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.photo img')){e.preventDefault();e.target.click();}
});
// Only Job history: printing also changes the width, and drawing Inspection again would empty the sheet being printed.
wide.addEventListener('change',()=>{const box=$('.rep-filter');if(box)box.open=wide.matches;if(page==='history'&&(demo||session))render();});
app.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;const form=e.target;if(!(form instanceof HTMLFormElement))return;
 const f=Object.fromEntries(new FormData(form));
 setFormBusy(form,true);
 try{
 if(form.id==='login-form'){setSession(await authFetch('token?grant_type=password',{email:f.email,password:f.password}));await loadData();resume();}
 if(form.id==='entry-form'){await saveEntry(form);}
 if(form.id==='insp-form'){await saveInspection(form);}
 if(form.id==='bar-search'){historyFilters={...noFilters(),q:f.q.trim()};historyView='list';go('history');}
 if(form.id==='history-filter'){if(f.start&&f.end&&f.start>f.end)throw Error('Start date must be before end date.');historyFilters={...historyFilters,...f};render();}
 if(form.id==='report-filter'){if(f.start>f.end)throw Error('Start date must be before end date.');reportFilters={...f,includePhotos:f.includePhotos==='on'};render();}
 if(form.id==='profile-form'){const p={...f};if(demo)profile={...profile,...p};else {p.user_id=session.user.id;await rest('profiles','on_conflict=user_id','POST',p,{Prefer:'resolution=merge-duplicates,return=representation'});profile={...profile,...p};}profileEdit=dirty=false;render();tell('Profile saved.');}
 }catch(err){if(form.id!=='login-form'&&!demo&&!session){dirty=false;login(err.message+(form.id==='entry-form'?' Your text is kept as a draft.':''));}else if(form.id==='login-form'){clearSession();logs=[];profile={};login(err.message);}else if(form.id==='entry-form'||form.id==='insp-form'){const error=$('#form-error');if(error){error.className='error';error.style.marginTop='12px';error.textContent=err.message}}else {tell(err.message||'Something went wrong.');}}finally{setFormBusy(form,false);}
});
// index.html names the current version in "app.js?v=…"; this file knows its own from the address it was loaded with.
const version=new URL(import.meta.url).searchParams.get('v')||'';
async function newerVersion(){try{const res=await fetch('./index.html',{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!res.ok)return '';const latest=(await res.text()).match(/app\.js\?v=([\w.]+)/)?.[1]||'';return latest!==version?latest:'';}catch{return '';}}
// On opening, move to the newest version at once (only one try per version, so it can never loop).
async function updateOnOpen(){
 const latest=await newerVersion();if(!latest)return false;
 try{if(sessionStorage.getItem('dwr.updated')===latest)return false;sessionStorage.setItem('dwr.updated',latest);}catch{return false;}
 location.reload();return true;
}
// While in use, only offer it, so nobody loses what they are doing.
async function offerUpdate(){
 if($('#update')||!await newerVersion()||$('#update'))return;
 const bar=document.createElement('div');bar.id='update';bar.setAttribute('role','status');bar.innerHTML='<span>A new version is ready.</span><button type="button" class="btn primary">Update now</button>';
 $('button',bar).addEventListener('click',()=>{if(busy||!mayLeave())return;dirty=false;location.reload();});document.body.append(bar);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')offerUpdate();});
async function start(){
 waitingForSignal=false;loading();
 // Weak signal: after 6 seconds show the offline copy, and swap in the new records when they arrive.
 const slow=setTimeout(()=>{if(session&&useCopy())resume();},6000);
 try{if(session.expires_at<Date.now()/1000+45)await refresh();await loadData();clearTimeout(slow);if($('.status-page'))resume();else if(!['entry','inspform'].includes(page))render();}
 catch(err){clearTimeout(slow);if(!session)login(err.message);else if(fromCopy)showNet();else if(err instanceof ConnectionError&&useCopy())resume();else offline(err.message);}
}
async function init(){
 if(await updateOnOpen())return;
 if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 if(configured){try{session=JSON.parse(localStorage.getItem(sessionKey)||'null')}catch{clearSession()}}
 if(session)await start();else login();
}
init();
