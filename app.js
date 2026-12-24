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
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',
 log:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
 edit:'<path d="m14 5 5 5M4 20l4-1L20 7a2.1 2.1 0 0 0-3-3L5 16z"/>',
 trash:'<path d="M4 7h16M10 3h4l1 4M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
 print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 15h12v7H6z"/>',
 logout:'<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m5-4 5-5-5-5m-8 5h13"/>',
 camera:'<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/>',
 guide:'<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>',
 arrow:'<path d="m10 6 6 6-6 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const ic=n=>'<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.log)+'</svg>';
const navItems=[['dashboard','Home'],['history','Job history'],['report','Reports'],['inspection','Inspection'],['guide','Guide'],['settings','Settings']];
const statuses=['Pending','In progress','Completed','Blocked'];
const categories=['Inspection','Maintenance','Project execution','Engineering','Procurement','Inventory','Documentation','Meeting','Safety','Other'];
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
let inspections=[],inspId=null;
let historyView='list',calMonth=localDay().slice(0,7),calDay=localDay(),newDate=null;
try{if(localStorage.getItem('dwr.view')==='calendar')historyView='calendar';}catch{}
let historyFilters={q:'',start:'',end:'',project:'',status:'',category:''};
let reportFilters={start:localDay(),end:localDay(),project:'',includePhotos:true};
const reportPresets={daily:()=>[localDay(),localDay()],weekly:()=>[weekStart(),localDay()],monthly:()=>[monthStart(),localDay()]};
let toastTimer;
function tell(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),4200);}
function setSession(data){session={...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+(data.expires_in||3600)};if(configured)localStorage.setItem(sessionKey,JSON.stringify(session))}
function clearSession(){session=null;for(const url of photoUrls.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);photoUrls.clear();if(configured)localStorage.removeItem(sessionKey)}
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
 const all=await fetchJobs();
 logs=all;inspections=[];inspAllowed=false;
 // The database says whether this account may use Inspection; any failure means no.
 try{inspAllowed=(await request('/rest/v1/rpc/dwr_can_inspect',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}))===true;}catch{}
 if(inspAllowed){try{const r=await rest('inspections','select=*&order=month.desc&limit=120');if(Array.isArray(r))inspections=r;}catch{}}
 const p=await rest('profiles','select=*&limit=1');profile=p?.[0]||{user_id:session.user.id,full_name:'',company:'',position:''};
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
function drawPending(){const out=$('#new-photos');if(!out)return;out.innerHTML=pending.map(p=>'<div class="photo"><img src="'+p.url+'" alt="'+esc(p.name)+'"><button type="button" class="icon-btn" data-action="remove-new:'+p.key+'" aria-label="Remove '+esc(p.name)+'">'+ic('close')+'</button>'+captionInput('data-caption-new="'+p.key+'"',p.caption)+'</div>').join('');}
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
function nav(mobile=false){return '<nav class="'+(mobile?'mobile-nav':'nav')+'"'+(mobile&&canInspect()?' style="--n:6"':'')+' aria-label="'+(mobile?'Mobile navigation':'Main navigation')+'">'+navItems.filter(([id])=>id!=='inspection'||canInspect()).map(([id,text])=>'<button type="button" class="'+(page===id||page==='entry'&&id==='history'||page==='inspform'&&id==='inspection'?'active':'')+'" data-action="go:'+id+'">'+ic(id)+'<span>'+esc(text)+'</span></button>').join('')+'</nav>';}
function header(title,sub,action=''){return '<header class="pagehead"><div><h1>'+esc(title)+'</h1><p class="sub">'+esc(sub)+'</p></div>'+action+'</header>'}
function shell(content,cls='',top=''){const name=profile.full_name||session?.user?.email||'Demo user';app.innerHTML='<div class="shell'+(cls?' '+cls:'')+'"><aside class="sidebar">'+brand()+nav()+'<div class="side-bottom"><div class="side-account"><div class="avatar">'+esc(name.charAt(0).toUpperCase())+'</div><div><strong>'+esc(name)+'</strong><small>'+esc(profile.position||'Work log')+'</small></div></div>'+button('Sign out','logout','ghost','logout')+'</div></aside>'+top+'<main class="main">'+(demo?'<div class="demo-banner">Sample demo — records are temporary and are not uploaded.</div>':'')+content+'</main>'+nav(true)+'</div>';fillPhotos();}
function empty(title='No job logs',description='Add your first job in Job history.'){return '<div class="empty">'+ic('log')+'<strong>'+esc(title)+'</strong>'+esc(description)+'</div>'}
function stat(c,n,sub){return '<div class="stat"><span class="caption">'+esc(c)+'</span><strong>'+n+'</strong><span class="stat-note">'+esc(sub)+'</span></div>'}
// A job worked on over several days is a thread of entries that share the first entry's id (thread_id).
const threadKey=l=>l.thread_id||l.id;
const thread=l=>logs.filter(x=>threadKey(x)===threadKey(l)).sort((a,b)=>a.job_date.localeCompare(b.job_date)||a.created_at.localeCompare(b.created_at));
const isOpen=l=>l.status!=='Completed'&&thread(l).at(-1)?.id===l.id;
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
function logRow(l){return '<article class="log-row"><div class="log-icon">'+ic('log')+'</div><div><div class="log-title">'+esc(l.title)+jobNo(l)+'</div><div class="log-meta">'+esc([formatDate(l.job_date),l.project,l.location,l.category,startedText(l),isWaiting(l)&&l.hold_reason?waitText(l):''].filter(Boolean).join(' • '))+'</div>'+(l.description?'<p class="log-summary">'+esc(l.description.length>160?l.description.slice(0,160)+'…':l.description)+'</p>':'')+'</div><div class="row-actions">'+labelStatus(l.status)+(isOpen(l)?'<button type="button" class="btn secondary compact" data-action="continue:'+esc(l.id)+'" aria-label="Continue '+esc(l.title)+'">Continue</button>':'')+'<button type="button" aria-label="Edit '+esc(l.title)+'" title="Edit job" class="icon-btn" data-action="edit:'+esc(l.id)+'">'+ic('edit')+'</button><button type="button" aria-label="Delete '+esc(l.title)+'" title="Delete job" class="icon-btn" data-action="delete:'+esc(l.id)+'">'+ic('trash')+'</button></div></article>';}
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
const inspSections=[
 ['Warehouse housekeeping and cleanliness',['Warehouse floor is clean and free from rubbish','Walkways and aisles are clear and unobstructed','Materials are properly arranged and organised','No unnecessary items or unused materials lying around','Waste bins are available and emptied regularly','No signs of water leakage or dampness']],
 ['Stock and inventory management',['All items are properly labelled','Stock is arranged according to designated locations','Stock quantity matches inventory records (spot check)','Incoming items are properly recorded','Outgoing items are properly recorded','Damaged or defective items are identified and separated','Items are stored properly to prevent damage','Slow-moving or obsolete stock is identified and reported']],
 ['Safety and security',['Fire extinguishers are accessible and within inspection validity','Emergency exits are clear and accessible','First aid kit is available and adequately stocked','Electrical sockets and wiring are in good condition','No overloaded electrical sockets or extension cables','PPE is available and properly stored','Safety signs are visible and in good condition','No hazardous materials stored improperly']],
 ['Storage and warehouse facilities',['Racks and shelves are stable and in good condition','Heavy items are stored at lower levels','Materials are stacked safely and securely','Doors, locks and windows are functioning properly','Lighting and ventilation are adequate','No signs of pest or rodent infestation']],
 ['Tools, equipment and documentation',['Tools and equipment are properly stored','Tools and equipment are in good working condition','Damaged tools or equipment are tagged and reported','Equipment maintenance records are updated','Stock records and inventory lists are updated','Delivery orders and goods received records are properly filed']]
];
const inspItems=inspSections.flatMap(([,items],s)=>items.map((text,i)=>({k:(s+1)+'.'+(i+1),text,s,i})));
const inspStatuses=['Open','In progress','Closed'];
const monthName=m=>new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-15T12:00:00Z'));
function inspCount(results){const c={y:0,n:0,x:0};for(const it of inspItems){const r=results?.[it.k]?.r;if(c[r]!==undefined)c[r]++;}return c;}
const inspOpen=rec=>(rec.findings||[]).filter(f=>f.status!=='Closed').length;
const inspPercent=c=>c.y+c.n?Math.round(c.y*100/(c.y+c.n))+'% satisfactory':'No result yet';
function demoInspections(){
 const m=localDay().slice(0,7),prev=addDays(m+'-01',-1).slice(0,7),prev2=addDays(prev+'-01',-1).slice(0,7);
 const make=(month,day,no)=>{const results={};inspItems.forEach(it=>{results[it.k]={r:no.includes(it.k)?'n':it.k==='4.6'?'x':'y',n:no.includes(it.k)?'See finding 1':''};});return {id:uid(),month,inspection_date:month+'-'+day,results,findings:no.length?[{finding:'Boxes left in aisle 3',action:'Move to rack B2',person:'James',date:month+'-28',status:'Open'}]:[],comments:'',prepared_by:'James',prepared_date:month+'-'+day,reviewed_by:'',reviewed_date:'',created_at:new Date().toISOString()};};
 return [make(prev,'28',['1.2','5.4']),make(prev2,'29',[])];
}
function inspection(){
 const month=localDay().slice(0,7),cur=inspections.find(x=>x.month===month),last=inspections[0],openAll=inspections.reduce((n,x)=>n+inspOpen(x),0);
 const rows=inspections.map(x=>{const c=inspCount(x.results),o=inspOpen(x);return '<div class="insp-row"><div><strong>'+esc(monthName(x.month))+'</strong><small>Inspected '+esc(formatDate(x.inspection_date))+'</small></div><div class="insp-counts"><span>'+c.y+' Yes</span><span>'+c.n+' No</span><span>'+c.x+' N/A</span></div><span class="status '+(o?'in-progress':'completed')+'">'+(o?o+' open action'+(o>1?'s':''):'No open actions')+'</span><div class="row-actions">'+button('Open','insp-open:'+x.id,'secondary compact')+'</div></div>';}).join('');
 shell(header('Inspection','Monthly warehouse inspection checklist.','<div class="head-actions">'+button(cur?'Open this month':'New inspection',cur?'insp-open:'+cur.id:'insp-new','primary','plus')+'</div>')+
 '<div class="stats insp-stats">'+stat('This month',cur?'Started':'Not done',monthName(month))+stat('Last inspection',last?esc(monthName(last.month).split(' ')[0].slice(0,3)+' '+last.month.slice(0,4)):'None',last?inspPercent(inspCount(last.results)):'No inspection saved yet')+stat('Open actions',openAll,'From all months')+'</div>'+
 '<section class="card"><div class="card-title"><h2>Past inspections</h2><span class="badge-private">Private: 2 users only</span></div>'+(rows?'<div class="insp-list">'+rows+'</div>':empty('No inspections yet','Press New inspection to start this month.'))+'</section>');
}
function findRow(f={},n=0){
 const cell=(label,name,val,type='text')=>'<td data-l="'+label+'"><input type="'+type+'" data-f="'+name+'" value="'+esc(val||'')+'" aria-label="'+label+'" maxlength="300"></td>';
 return '<tr class="find-row"><td data-l="No." class="find-no">'+n+'</td>'+cell('Finding / issue','finding',f.finding)+cell('Corrective action','action',f.action)+cell('Person responsible','person',f.person)+cell('Target date','date',f.date,'date')+'<td data-l="Status"><select data-f="status" aria-label="Status">'+selectOptions(inspStatuses,f.status||'Open')+'</select></td><td data-l="">'+button('Remove','insp-rm','secondary compact')+'</td></tr>';
}
function numberFindings(){[...document.querySelectorAll('.find-row .find-no')].forEach((td,i)=>td.textContent=i+1);}
function addFinding(){const body=$('#finds');body.insertAdjacentHTML('beforeend',findRow({},body.children.length+1));inspRecalc();dirty=true;body.lastElementChild.querySelector('input').focus();}
// Everything typed into the form, in the shape that is stored.
function inspCollect(form){
 const f=Object.fromEntries(new FormData(form)),results={};
 for(const it of inspItems){const r=f['r_'+it.k]||'',n=(f['n_'+it.k]||'').trim();if(r||n)results[it.k]={r,n};}
 const findings=[...form.querySelectorAll('.find-row')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-f]')].map(el=>[el.dataset.f,el.value.trim()]))).filter(x=>x.finding||x.action||x.person);
 return {month:f.month,inspection_date:f.inspection_date,results,findings,comments:(f.comments||'').trim(),prepared_by:(f.prepared_by||'').trim(),prepared_date:f.prepared_date||'',reviewed_by:(f.reviewed_by||'').trim(),reviewed_date:f.reviewed_date||''};
}
function inspRecalc(){
 const form=$('#insp-form');if(!form)return;
 const d=inspCollect(form),c=inspCount(d.results),by=inspSections.map(()=>0);
 for(const it of inspItems)if(d.results[it.k]?.r)by[it.s]++;
 by.forEach((n,i)=>{const el=$('#sc'+i);if(el)el.textContent=n+' of '+inspSections[i][1].length;});
 $('#t-y').textContent=c.y;$('#t-n').textContent=c.n;$('#t-x').textContent=c.x;$('#t-o').textContent=[...form.querySelectorAll('.find-row [data-f=status]')].filter(el=>el.value!=='Closed'&&el.closest('.find-row').querySelector('[data-f=finding]').value.trim()).length;
 const done=c.y+c.n+c.x;$('#pill-n').textContent=done+' / '+inspItems.length;$('#pill-ring').style.setProperty('--p',Math.round(done*100/inspItems.length)+'%');$('#pill').setAttribute('aria-label',done+' of '+inspItems.length+' items answered');
 $('#t-p').textContent=c.y+c.n?Math.round(c.y*100/(c.y+c.n))+'%':'—';
}
function inspform(){
 const existing=inspections.find(x=>x.id===inspId)||null,draftKey='insp-'+(inspId||'new'),draft=readDraft(draftKey);
 const now=localDay(),rec={month:now.slice(0,7),inspection_date:now,results:{},findings:[],comments:'',prepared_by:profile.full_name||'',prepared_date:now,reviewed_by:'',reviewed_date:'',...existing,...draft?.values};
 const months=[...new Set([rec.month,...Array.from({length:12},(_,i)=>{let m=now.slice(0,7);for(let k=0;k<i;k++)m=addDays(m+'-01',-1).slice(0,7);return m;})])].sort().reverse();
 const radio=(k,v,label,val)=>'<label class="'+v+'"><input type="radio" name="r_'+k+'" value="'+v+'" '+(val===v?'checked':'')+'>'+label+'</label>';
 const sections=inspSections.map(([title,items],s)=>'<section class="card form-section"><div class="sec-head"><h2>'+(s+1)+'. '+esc(title)+'</h2><small id="sc'+s+'"></small></div>'+items.map((text,i)=>{const k=(s+1)+'.'+(i+1),r=rec.results?.[k]||{};return '<div class="insp-item"><span class="no">'+k+'</span><span class="txt" id="q'+k.replace('.','_')+'">'+esc(text)+'</span><span class="seg" role="radiogroup" aria-labelledby="q'+k.replace('.','_')+'">'+radio(k,'y','Yes',r.r)+radio(k,'n','No',r.r)+radio(k,'x','N/A',r.r)+'</span><input type="text" name="n_'+k+'" value="'+esc(r.n||'')+'" placeholder="Remarks" maxlength="300" aria-label="Remarks for item '+k+'"></div>';}).join('')+'</section>').join('');
 const finds=(rec.findings.length?rec.findings:[]).map((f,i)=>findRow(f,i+1)).join('');
 const appbar='<header class="appbar"><button type="button" class="back" data-action="go:inspection" aria-label="Back to list">'+ic('back')+'</button><h1>'+esc(existing?monthName(existing.month):'New inspection')+'</h1><span class="pill" id="pill" role="img"><i class="ring" id="pill-ring"></i><span id="pill-n">0 / '+inspItems.length+'</span></span></header>';
 shell('<div class="insp-screen">'+header(existing?'Inspection: '+monthName(existing.month):'New inspection','Tick one result for each item. The totals are counted for you.','<div class="head-actions">'+button('Back to list','go:inspection')+'</div>')+
 (draft?'<div class="notice draft-note draft-slim"><span>Draft restored from this device</span>'+button('Discard','insp-discard','secondary compact')+'</div>':'')+
 '<form id="insp-form"><section class="card form-section"><h2>Inspection details</h2><div class="form-grid">'+sel('Month','month',months,rec.month).replace(/<option value="([^"]+)"/g,(m,v)=>'<option value="'+v+'"').replace(/<option value="(\d{4}-\d{2})" ?(selected)?>[^<]*/g,(m,v,sl)=>'<option value="'+v+'" '+(sl||'')+'>'+monthName(v))+field('Inspection date','inspection_date',rec.inspection_date,'date','required')+'</div></section>'+sections+
 '<section class="card form-section"><h2>6. Findings and corrective actions</h2><div class="table-wrap"><table class="insp-finds"><thead><tr><th>No.</th><th>Finding / issue</th><th>Corrective action</th><th>Person responsible</th><th>Target date</th><th>Status</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody id="finds">'+finds+'</tbody></table></div><div style="margin-top:12px">'+button('Add finding','insp-add','secondary compact','plus')+'</div></section>'+
 '<section class="card form-section"><h2>7. Inspection summary</h2><div class="stats insp-sum" aria-live="polite">'+stat('Total items',inspItems.length,'In this checklist')+stat('Satisfactory','<span id="t-y">0</span>','Yes')+stat('Unsatisfactory','<span id="t-n">0</span>','No')+stat('Not applicable','<span id="t-x">0</span>','N/A')+stat('Open actions','<span id="t-o">0</span>','Not closed')+'</div><p class="sub">Satisfactory rate (Yes out of Yes and No): <strong id="t-p">—</strong></p><div class="form-grid" style="margin-top:14px">'+area('Remarks / comments','comments',rec.comments,'Anything else to record this month…')+'</div></section>'+
 '<section class="card form-section"><h2>Inspection acknowledgement</h2><div class="insp-sign"><div class="box"><strong>Prepared / inspected by</strong>'+field('Name','prepared_by',rec.prepared_by,'text','maxlength="120"')+field('Date','prepared_date',rec.prepared_date,'date')+'</div><div class="box"><strong>Reviewed / verified by</strong>'+field('Name','reviewed_by',rec.reviewed_by,'text','maxlength="120"')+field('Date','reviewed_date',rec.reviewed_date,'date')+'</div></div><p class="sub" style="margin-top:12px">Sign by hand on the printed page.</p></section>'+
 '<div class="form-actions">'+(existing?button('Delete','insp-del:'+existing.id,'secondary','trash'):'')+button('Print / PDF','insp-print','secondary','print')+'<button type="submit" class="btn primary">Save inspection</button></div><div id="form-error" role="alert"></div></form></div><div class="insp-sheet" id="print-insp"></div>','bound',appbar);
 const form=$('#insp-form');
 const keep=()=>{dirty=true;inspRecalc();try{localStorage.setItem(draftPrefix()+draftKey,JSON.stringify({values:inspCollect(form),saved:Date.now()}))}catch{}};
 form.addEventListener('input',keep);form.addEventListener('change',keep);inspRecalc();
 draftId=draftKey;
}
// Printable page: built from what is on the screen now, so unsaved changes print too.
function inspPrint(){
 const form=$('#insp-form'),d=inspCollect(form),c=inspCount(d.results),mark=(r,v)=>r===v?'&#9746;':'&#9744;';
 const sec=inspSections.map(([title,items],s)=>'<h3>'+(s+1)+'. '+esc(title)+'</h3><table class="ps"><colgroup><col style="width:6%"><col style="width:44%"><col style="width:7%"><col style="width:7%"><col style="width:7%"><col style="width:29%"></colgroup><thead><tr><th>No.</th><th>Inspection items</th><th>Yes</th><th>No</th><th>N/A</th><th>Remarks</th></tr></thead><tbody>'+items.map((t,i)=>{const k=(s+1)+'.'+(i+1),r=d.results[k]||{};return '<tr><td>'+(i+1)+'</td><td>'+esc(t)+'</td><td class="c">'+mark(r.r,'y')+'</td><td class="c">'+mark(r.r,'n')+'</td><td class="c">'+mark(r.r,'x')+'</td><td>'+esc(r.n||'')+'</td></tr>';}).join('')+'</tbody></table>').join('');
 const rowsF=(d.findings.length?d.findings:[{},{},{}]).map((f,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(f.finding||'')+'</td><td>'+esc(f.action||'')+'</td><td>'+esc(f.person||'')+'</td><td>'+(f.date?esc(formatDate(f.date)):'')+'</td><td>'+esc(f.status||'')+'</td></tr>').join('');
 const open=d.findings.filter(f=>f.status!=='Closed'&&f.finding).length;
 $('#print-insp').innerHTML='<h1>Monthly warehouse inspection checklist</h1><table class="ps meta"><tr><th>Month:</th><td>'+esc(monthName(d.month))+'</td></tr><tr><th>Inspection date:</th><td>'+esc(formatDate(d.inspection_date))+'</td></tr></table>'+sec+
 '<h3>6. Inspection findings and corrective actions</h3><table class="ps"><colgroup><col style="width:6%"><col style="width:28%"><col style="width:28%"><col style="width:15%"><col style="width:13%"><col style="width:10%"></colgroup><thead><tr><th>No.</th><th>Findings / issues identified</th><th>Required corrective action</th><th>Person responsible</th><th>Target completion date</th><th>Status</th></tr></thead><tbody>'+rowsF+'</tbody></table>'+
 '<h3>7. Inspection summary</h3><table class="ps meta"><tr><th>Total items checked</th><td>'+inspItems.length+'</td></tr><tr><th>Satisfactory</th><td>'+c.y+'</td></tr><tr><th>Unsatisfactory</th><td>'+c.n+'</td></tr><tr><th>Not applicable</th><td>'+c.x+'</td></tr><tr><th>Outstanding corrective actions</th><td>'+open+'</td></tr></table>'+
 '<p class="pc"><strong>Remarks / comments:</strong> '+esc(d.comments)+'</p><h3>Inspection acknowledgement</h3><table class="ps sign"><thead><tr><th>Prepared / inspected by</th><th>Reviewed / verified by</th></tr></thead><tbody><tr><td>Name: '+esc(d.prepared_by)+'</td><td>Name: '+esc(d.reviewed_by)+'</td></tr><tr><td class="sg">Signature:</td><td class="sg">Signature:</td></tr><tr><td>Date: '+(d.prepared_date?esc(formatDate(d.prepared_date)):'')+'</td><td>Date: '+(d.reviewed_date?esc(formatDate(d.reviewed_date)):'')+'</td></tr></tbody></table>';
 document.title='Inspection '+d.month;window.print();setTimeout(()=>{document.title='Daily Work Report'},500);
}
// The database keeps a job entry for each inspection, so job history is read again after a change.
async function reloadJobs(){if(demo)return;try{const all=await fetchJobs();logs=all;}catch{}}
async function saveInspection(form){
 const d=inspCollect(form),id=inspId||uid();
 if(!d.month||!d.inspection_date)throw Error('Choose the month and the inspection date.');
 const clash=inspections.find(x=>x.month===d.month&&x.id!==id);
 if(clash)throw Error('An inspection for '+monthName(d.month)+' already exists. Open it from the list.');
 // An empty date must be sent as null; the database rejects an empty text.
 const record={...d,prepared_date:d.prepared_date||null,reviewed_date:d.reviewed_date||null,id,updated_at:new Date().toISOString()};let saved;
 if(demo)saved={...(inspections.find(x=>x.id===id)||{created_at:new Date().toISOString()}),...record};
 else{const rows=await rest('inspections','on_conflict=id','POST',record,{Prefer:'resolution=merge-duplicates,return=representation'});if(!Array.isArray(rows)||!rows.length)throw new ConnectionError('The reply was cut off. Press save again to make sure it is stored.');saved=rows[0];}
 dropDraft('insp-'+(inspId||'new'));dirty=false;
 inspections=inspections.filter(x=>x.id!==id).concat(saved).sort((a,b)=>b.month.localeCompare(a.month));
 await reloadJobs();
 inspId=null;go('inspection',true);tell('Inspection saved.');
}
async function removeInspection(id){
 const x=inspections.find(r=>r.id===id);if(!x||!confirm('Delete the inspection for '+monthName(x.month)+'? This cannot be undone.'))return;
 if(!demo)await rest('inspections','id=eq.'+id,'DELETE');
 inspections=inspections.filter(r=>r.id!==id);dropDraft('insp-'+id);dirty=false;await reloadJobs();inspId=null;go('inspection',true);tell('Inspection deleted.');
}

function dashboard(){
 const now=localDay(),thisMonth=logs.filter(l=>l.job_date.startsWith(now.slice(0,7))),today=logs.filter(l=>l.job_date===now),open=logs.filter(isOpen);
 const recent=logs.slice().sort((a,b)=>b.job_date.localeCompare(a.job_date)||b.created_at.localeCompare(a.created_at)).slice(0,6);
 const projects=Object.entries(logs.reduce((acc,l)=>{if(l.project)acc[l.project]=(acc[l.project]||0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
 shell(header('Work dashboard',formatDate(now)+' · '+(profile.full_name?'Hello, '+profile.full_name:'Your daily work overview'))+
 dailyQuote()+(readDraft('new')?'<div class="notice draft-note"><span>You have an unfinished job entry.</span>'+button('Continue','new')+'</div>':'')+
 '<div class="stats">'+stat('Today',today.length,'Activities recorded')+stat('This month',thisMonth.length,'Activities recorded')+stat('Open jobs',open.length,'Not yet completed')+'</div><div class="layout"><section class="card"><div class="card-title"><h2>Recent activities</h2>'+button('View all','go:history')+'</div><div class="log-list">'+(recent.length?recent.map(logRow).join(''):empty())+'</div></section><div class="stack"><section class="card"><div class="card-title"><h2>Quick report</h2></div><p class="sub">Prepare a report for your daily records.</p><div class="form-actions" style="justify-content:flex-start">'+button('Today’s report','report:daily','primary','report')+button('This month','report:monthly')+'</div></section><section class="card"><div class="card-title"><h2>Projects</h2></div>'+(projects.length?projects.map(([p,n])=>'<div class="mini-item"><strong>'+esc(p)+'</strong><span class="chip">'+n+'</span></div>').join(''):empty('No projects yet','Project names appear with your entries.'))+'</section></div></div>');
}
const projectNames=()=>[...new Set(logs.map(l=>l.project).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const selectOptions=(opts,current,placeholder=null)=>(placeholder===null?'':'<option value="">'+esc(placeholder)+'</option>')+opts.map(o=>'<option value="'+esc(o)+'" '+(o===current?'selected':'')+'>'+esc(o)+'</option>').join('');
const field=(label,name,value='',type='text',attrs='')=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><input id="'+name+'" name="'+name+'" value="'+esc(value)+'" type="'+type+'" '+attrs+'></div>';
const sel=(label,name,options,value='',placeholder=null)=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><select id="'+name+'" name="'+name+'">'+selectOptions(options,value,placeholder)+'</select></div>';
const area=(label,name,value='',placeholder='')=>'<div class="field span2"><label for="'+name+'">'+esc(label)+'</label><textarea id="'+name+'" name="'+name+'" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea></div>';
function filtered(f){const q=(f.q||'').trim().toLowerCase();return logs.filter(l=>(!f.start||l.job_date>=f.start)&&(!f.end||l.job_date<=f.end)&&(!f.project||l.project===f.project)&&(!f.status||l.status===f.status)&&(!f.category||l.category===f.category)&&(!q||[l.title,l.project,l.location,l.description,l.findings,l.follow_up,l.category,l.hold_reason,l.job_no].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.job_date.localeCompare(a.job_date)||b.created_at.localeCompare(a.created_at));}
const calMarks={Completed:['completed','m3 8.5 3.2 3L13 5'],'In progress':['in-progress','M3 8h.01M8 8h.01M13 8h.01'],Blocked:['blocked','M5.5 4v8M10.5 4v8'],Pending:['pending','M8 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z'],'On hold':['on-hold','M5.5 4v8M10.5 4v8']};
const calIcon=name=>'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+calMarks[name][1]+'"/></svg>';
const addDays=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
// Jobs by day, plus the idle days of a blocked job (until work resumes, or until today).
function calendarItems(rows){
 const days={},add=(day,item)=>(days[day]=days[day]||[]).push(item);
 for(const l of rows.slice().sort((a,b)=>a.created_at.localeCompare(b.created_at)))add(l.job_date,{l,name:l.status});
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
  list.slice(0,shown).map(x=>'<button type="button" class="cal-job '+calMarks[x.name][0]+'" data-action="edit:'+esc(x.l.id)+'" title="'+esc(x.l.title+' ('+x.name+')')+'" aria-label="'+esc(x.l.title+', '+x.name)+'">'+calIcon(x.name)+'<span>'+esc(x.l.title)+'</span></button>').join('')+
  (list.length>shown?'<button type="button" class="cal-more" data-action="more:'+day+'">+'+(list.length-shown)+' more</button>':'')+
  '<div class="cal-dots" aria-hidden="true">'+list.slice(0,4).map(x=>'<i class="'+calMarks[x.name][0]+'"></i>').join('')+'</div></div>';
 }
 const chosen=calDay.startsWith(calMonth)?items[calDay]||[]:[];
 return '<div class="cal-head"><h2 aria-live="polite">'+title+'</h2><button type="button" class="btn secondary" data-action="month:today">Today</button><button type="button" class="icon-btn" data-action="month:-1" aria-label="Previous month"><span class="flip">'+ic('arrow')+'</span></button><button type="button" class="icon-btn" data-action="month:1" aria-label="Next month">'+ic('arrow')+'</button></div>'+
 '<div class="calendar">'+grid+'</div><div class="cal-legend">'+Object.keys(calMarks).map(n=>'<span class="cal-job '+calMarks[n][0]+'">'+calIcon(n)+'<span>'+n+'</span></span>').join('')+'</div>'+
 '<div class="cal-list" id="cal-list"><div class="card-title"><h2>'+(calDay.startsWith(calMonth)?formatDate(calDay):'Select a day')+'</h2>'+(chosen.length?'<span class="muted">'+chosen.length+(chosen.length===1?' job':' jobs')+'</span>':'')+'</div><div class="log-list">'+
 (chosen.length?chosen.map(x=>x.name==='On hold'?'<article class="log-row"><div class="log-icon">'+ic('log')+'</div><div><div class="log-title">'+esc(x.l.title)+jobNo(x.l)+'</div><div class="log-meta">'+esc(waitText(x.l,' since '+formatDate(x.l.job_date)))+'</div></div><div class="row-actions"><span class="status blocked">On hold</span><button type="button" class="icon-btn" title="Edit job" aria-label="Edit '+esc(x.l.title)+'" data-action="edit:'+esc(x.l.id)+'">'+ic('edit')+'</button></div></article>':logRow(x.l)).join(''):'<p class="muted">'+(calDay.startsWith(calMonth)?'No jobs on this day. New job entry will use this date.':'Tap a day to see its jobs.')+'</p>')+'</div></div>';
}
function history(){
 const f=historyFilters,cal=historyView==='calendar',rows=filtered(cal?{...f,start:'',end:''}:f),active=[f.q,f.project,f.status,f.category].filter(Boolean).length;
 const toggle='<div class="view-switch" role="group" aria-label="View">'+[['list','List'],['calendar','Calendar']].map(([id,text])=>'<button type="button" data-action="view:'+id+'" aria-pressed="'+(historyView===id)+'">'+text+'</button>').join('')+'</div>';
 const form='<form id="history-filter" class="filter"><div class="wide">'+field('Search','q',f.q,'search','placeholder="Job ID, title, findings…"')+'</div><div class="project">'+sel('Project','project',projectNames(),f.project,'All projects')+'</div>'+(cal?'':field('From','start',f.start,'date')+field('To','end',f.end,'date'))+sel('Status','status',statuses,f.status,'All statuses')+sel('Category','category',categories,f.category,'All categories')+'<div class="filter-actions"><button class="btn primary" type="submit">Apply filters</button>'+button('Reset','reset-history')+'</div></form>';
 shell(header('Job history','Add, find and update your daily work logs.','<div class="head-actions">'+toggle+button('New job entry','new','primary','plus')+'</div>')+'<section class="card">'+
 (cal?'<details class="cal-filter"'+(active?' open':'')+'><summary>Filters'+(active?' ('+active+' on)':'')+'</summary>'+form+'</details>'+calendar(rows)
 :form+'<div class="card-title"><h2>Job logs</h2><span class="muted">'+rows.length+' '+(rows.length===1?'record':'records')+'</span></div><div class="log-list">'+(rows.length?rows.map(logRow).join(''):empty('No matching job logs','Change the filters or add a new activity.'))+'</div>')+'</section>');
}
function photoBlock(path){return '<div class="photo" data-existing-photo="'+esc(path)+'"><img data-photo-path="'+esc(path)+'" alt="Job attachment"><button type="button" class="icon-btn" data-action="remove-photo:'+esc(path)+'" aria-label="Remove attachment">'+ic('close')+'</button>'+captionInput('data-caption-path="'+esc(path)+'"',captions[path]||'')+'</div>';}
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
 const img=$('img',figure);if(!img.naturalWidth){tell('This photo has not loaded. Check your connection.');return;}
 const box=document.createElement('dialog');box.className='viewer';box.setAttribute('aria-label','Photo');
 box.innerHTML='<img src="'+esc(img.src)+'" alt="'+esc(img.alt)+'"><div><p>'+$('figcaption',figure).innerHTML+'</p><button type="button" class="btn secondary">Close</button></div>';
 box.addEventListener('click',e=>{if(e.target===box||e.target.closest('button'))box.close();});box.addEventListener('close',()=>box.remove());
 document.body.append(box);box.showModal();
}
function reports(){
 const f=reportFilters, rows=filtered(f).slice().reverse(),title='Daily Work Report';
 const period=f.start===f.end&&f.start?formatDate(f.start):(f.start?formatDate(f.start):'All dates')+' – '+(f.end?formatDate(f.end):'Present');
 const actions=button('Print / Save PDF','print','primary','print');
 const reportRows=rows.map((l,i)=>'<section class="report-section"><div style="display:flex;justify-content:space-between;align-items:start;gap:12px"><h3>'+(i+1)+'. '+esc(l.title)+jobNo(l)+'</h3>'+labelStatus(l.status)+'</div><p class="log-meta">'+esc([formatDate(l.job_date),l.project,l.location,l.category].filter(Boolean).join(' | '))+'</p>'+timeline(l).map(x=>'<p class="report-dates">'+esc(x)+'</p>').join('')+'<dl><dt>Work performed</dt><dd>'+esc(l.description||'—')+'</dd><dt>Findings</dt><dd>'+esc(l.findings||'—')+'</dd><dt>Follow-up</dt><dd>'+esc(l.follow_up||'—')+'</dd><dt>Progress</dt><dd>'+esc(l.progress)+'%</dd></dl>'+(f.includePhotos?reportPhotos(l,i+1):'')+'</section>').join('');
 shell(header('Reports','Preview a report and print or save it as an A4 PDF.',actions)+'<section class="card no-print"><div class="card-title"><h2>Report period</h2></div><div class="action-group" style="margin-bottom:14px">'+button('Today','report:daily')+button('This week','report:weekly')+button('This month','report:monthly')+'</div><form id="report-filter" class="filter">'+field('From','start',f.start,'date','required')+field('To','end',f.end,'date','required')+'<div class="project">'+sel('Project','project',projectNames(),f.project,'All projects')+'</div><label class="check"><input type="checkbox" name="includePhotos" '+(f.includePhotos?'checked':'')+'> Include photos</label><div class="filter-actions"><button class="btn secondary" type="submit">Update preview</button></div></form><p class="muted">Print / Save PDF uses your phone or browser’s print dialog. Choose Save as PDF, or select a connected printer.</p></section>'+
 '<article class="report-paper" id="print-report"><header class="report-head"><div><h2>'+title+'</h2><p>'+esc(profile.company||'Engineering work log')+'</p></div><div><strong>'+esc(period)+'</strong><p>'+esc(f.project||'All projects')+'</p></div></header><div style="display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap"><div><strong>Prepared by:</strong> '+esc(profile.full_name||session?.user?.email||'Demo user')+(profile.position?'<div>'+esc(profile.position)+'</div>':'')+'</div><div><strong>Total activities:</strong> '+rows.length+'<div><strong>Completed:</strong> '+rows.filter(l=>l.status==='Completed').length+'</div></div></div>'+(rows.length?reportRows:'<div class="empty">No activities in the selected report period.</div>')+'<footer class="report-foot">Generated '+esc(formatDate(localDay()))+' · Daily Work Report'+(demo?' · SAMPLE DATA':'')+'</footer></article>');
}
function guide(){
 const row=(...cells)=>'<tr>'+cells.map((c,i)=>i?'<td>'+c+'</td>':'<th scope="row">'+c+'</th>').join('')+'</tr>';
 const table=(heads,rows)=>'<div class="table-wrap"><table class="guide-table"><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
 const names=Object.entries(logs.reduce((acc,l)=>{if(l.project)acc[l.project]=(acc[l.project]||0)+1;return acc},{})).sort((a,b)=>a[0].localeCompare(b[0]));
 shell(header('Guide','How to fill in job entries so every report stays consistent.')+
 '<section class="card guide"><h2>1. Status</h2><p>Choose the status that was true at the end of that work day.</p>'+
 table(['Status','Use it when','Progress'],[
  row(labelStatus('Pending'),'The job has not started. Fill in <strong>Pending due to</strong>, e.g. schedule not confirmed.','Set to 0%'),
  row(labelStatus('In progress'),'Work has started but is not finished.','Your estimate, e.g. 50%'),
  row(labelStatus('Blocked'),'Work has started but must stop and wait. Fill in <strong>Waiting for</strong>, e.g. spare part purchase.','Where the work stopped'),
  row(labelStatus('Completed'),'All the work is finished.','Set to 100%')])+
 '<h3>Pending or Blocked?</h3><p>If no work has been done yet, choose <strong>Pending</strong>. If you have started and cannot go on, choose <strong>Blocked</strong>.</p><h3>When a job takes more than one day</h3><p>Tap <strong>Continue</strong> on the unfinished job each day you work on it. Do not change the earlier entry to Completed. The report then shows the steps in order:</p>'+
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
  row('Striped job','The job was on hold that day, so no work was done on it.')])+(canInspect()?'<section class="card guide"><h2>5. Inspection</h2><p>The monthly warehouse checklist. Only approved accounts see this tab.</p>'+table(['To do this','How'],[row('Start the month','Open <strong>Inspection</strong>, then <strong>New inspection</strong>. There is one inspection for each month.'),row('Tick the items','Choose <strong>Yes</strong>, <strong>No</strong> or <strong>N/A</strong> for every item. Use Remarks for anything you want to note.'),row('Record a problem','Add it under <strong>Findings and corrective actions</strong>, with who will fix it and by when. Set it to Closed when it is done.'),row('Print','Press <strong>Print / PDF</strong>. The page looks like the Word checklist, ready for signatures.')])+'</section>':'')+'');
}
function settings(){shell(header('Settings','Manage your report identity and account.')+'<section class="card"><div class="card-title"><h2>Report identity</h2></div><form id="profile-form"><div class="form-grid">'+field('Full name','full_name',profile.full_name,'text','maxlength="120"')+field('Company','company',profile.company,'text','maxlength="160"')+field('Position','position',profile.position,'text','maxlength="120"')+'</div><div class="form-actions"><button type="submit" class="btn primary">Save profile</button></div></form></section><section class="card" style="margin-top:16px"><h2>Account</h2><p class="sub">'+esc(session?.user?.email||'Local sample demo')+'</p><div class="form-actions" style="justify-content:flex-start">'+button('Sign out','logout','secondary','logout')+'</div>'+(version?'<p class="muted" style="margin-top:14px">App version '+esc(version)+'</p>':'')+'</section>');}
function reportName(){const f=reportFilters,names=[...new Set(filtered(f).map(l=>l.project))],project=f.project||(names.length===1?names[0]:'');
 return ['Daily Work Report',f.start===f.end?f.start:f.start+' to '+f.end,project].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g,'-');}
function offline(message){waitingForSignal=true;app.innerHTML='<main class="status-page">'+brand()+'<h1>No connection</h1><p class="sub">'+esc(message)+' You are still signed in.</p>'+button('Retry','retry','primary')+'</main>';}
function loading(){app.innerHTML='<main class="status-page">'+brand()+'<p class="sub" role="status">Loading your records…</p></main>';}
function render(){$('.viewer')?.close();document.title=page==='report'&&(demo||session)?reportName():'Daily Work Report';if(!demo&&!session){login();return}({dashboard,history,entry,report:reports,guide,settings,inspection,inspform}[page]||dashboard)();}
const pageState=()=>({insp:page==='inspform'?inspId||'new':null,page,edit:page==='entry'?editing?.id||null:null,cont:page==='entry'&&!editing?continuing?.id||null:null,date:page==='entry'?newDate:null});
function go(p,replace=false){const same=p===page;page=p;dirty=false;window.history[replace||same?'replaceState':'pushState'](pageState(),'');window.scrollTo({top:0,behavior:'instant'});render();}
const mayLeaveForGood=()=>!hasDrafts()||confirm('Sign out? Your unfinished draft on this device will be deleted.');
const mayLeave=()=>page==='inspform'?!dirty||confirm('Leave this inspection? Your changes are kept as a draft on this device.'):page!=='entry'||!dirty||confirm('Leave this entry? Your text is kept as a draft, but photo changes are not.');
// Restore the page held in browser history (Back button, reload, or signing in again).
function resume(state=window.history.state){
 removedPhotos.clear();editing=null;continuing=null;newDate=state?.date||null;let next=['dashboard','history','entry','report','guide','settings','inspection','inspform'].includes(state?.page)?state.page:'dashboard';
 inspId=null;if(next.startsWith('insp')&&!canInspect())next='dashboard';
 if(next==='inspform'){inspId=state.insp&&state.insp!=='new'?state.insp:null;if(inspId&&!inspections.find(x=>x.id===inspId)){inspId=null;next='inspection';}}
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
window.addEventListener('online',()=>{if(waitingForSignal)start();});
function demoStart(){
 demo=true;profile={full_name:'Demo Engineer',company:'Sample Engineering Company',position:'Mechanical Engineer'};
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
 logs=logs.filter(x=>x.id!==id);let failed=false;for(const p of l.photo_paths||[]){try{await deletePhoto(p)}catch{failed=true;}}render();tell(failed?'Job deleted; some photo files could not be removed.':'Job entry deleted.');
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
 if(action==='go'){if(mayLeave())go(arg);return;}
 if(action==='retry'){await start();return;}
 if(action==='discard-draft'){if(!confirm('Discard this draft? The text cannot be recovered.'))return;dropDraft(draftId);removedPhotos.clear();if(draftId!==editing?.id)editing=null;render();return;}
 if(action==='remove-new'){const p=pending.find(x=>x.key===arg);if(p){URL.revokeObjectURL(p.url);pending=pending.filter(x=>x!==p);if(p.path)deletePhoto(p.path).catch(()=>{});drawPending();}return;}
 if(action==='continue'){const l=logs.find(x=>x.id===arg);if(l){editing=null;continuing=l;removedPhotos.clear();go('entry');}return;}
 if(action==='view'){historyView=arg==='calendar'?'calendar':'list';try{localStorage.setItem('dwr.view',historyView)}catch{}render();$('[data-action="view:'+historyView+'"]')?.focus({preventScroll:true});return;}
 if(action==='day'||action==='more'){calDay=arg;render();$('.cal-num[data-action="day:'+arg+'"]')?.focus({preventScroll:true});if(action==='more')$('#cal-list').scrollIntoView({block:'nearest'});return;}
 if(action==='month'){const today=localDay();calMonth=arg==='today'?today.slice(0,7):addDays(calMonth+(arg==='1'?'-28':'-01'),arg==='1'?7:-1).slice(0,7);calDay=calMonth===today.slice(0,7)?today:'';render();$('[data-action="month:'+arg+'"]')?.focus({preventScroll:true});return;}
 if(action==='new'){newDate=page==='history'&&historyView==='calendar'&&calDay?calDay:null;editing=null;continuing=null;removedPhotos.clear();go('entry');return;}
 if(action==='edit'){continuing=null;editing=logs.find(l=>l.id===arg)||null;removedPhotos.clear();if(editing)go('entry');return;}
 if(action==='insp-new'){inspId=null;go('inspform');return;}
 if(action==='insp-open'){inspId=arg;go('inspform');return;}
 if(action==='insp-add'){addFinding();return;}
 if(action==='insp-rm'){target.closest('.find-row').remove();numberFindings();inspRecalc();dirty=true;return;}
 if(action==='insp-print'){inspPrint();return;}
 if(action==='insp-del'){busy=true;await removeInspection(arg);return;}
 if(action==='delete'){busy=true;await removeJob(arg);return;}
 if(action==='remove-photo'){dirty=true;removedPhotos.add(arg);target.closest('.photo').remove();return;}
 if(action==='reset-history'){historyFilters={q:'',start:'',end:'',project:'',status:'',category:''};render();return;}
 if(action==='report'){const [start,end]=reportPresets[arg]();reportFilters={...reportFilters,start,end};go('report');return;}
 if(action==='zoom'){zoomPhoto(target.closest('figure'));return;}
 if(action==='print'){await printReport();return;}
 if(action==='logout'){if(!mayLeaveForGood())return;dropAllDrafts();dirty=false;clearPending();if(!demo&&session){try{await request('/auth/v1/logout',{method:'POST'})}catch{}}clearSession();demo=false;logs=[];inspections=[];inspAllowed=false;inspId=null;profile={};editing=null;continuing=null;removedPhotos.clear();historyFilters={q:'',start:'',end:'',project:'',status:'',category:''};reportFilters={start:localDay(),end:localDay(),project:'',includePhotos:true};page='dashboard';window.history.replaceState(pageState(),'');render();return;}
 }catch(err){if(!demo&&!session)login(err.message);else tell(err.message||'Something went wrong.');}finally{busy=false;}
});
app.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;const form=e.target;if(!(form instanceof HTMLFormElement))return;
 const f=Object.fromEntries(new FormData(form));
 setFormBusy(form,true);
 try{
 if(form.id==='login-form'){setSession(await authFetch('token?grant_type=password',{email:f.email,password:f.password}));await loadData();resume();}
 if(form.id==='entry-form'){await saveEntry(form);}
 if(form.id==='insp-form'){await saveInspection(form);}
 if(form.id==='history-filter'){if(f.start&&f.end&&f.start>f.end)throw Error('Start date must be before end date.');historyFilters={...historyFilters,...f};render();}
 if(form.id==='report-filter'){if(f.start>f.end)throw Error('Start date must be before end date.');reportFilters={...f,includePhotos:f.includePhotos==='on'};render();}
 if(form.id==='profile-form'){const p={...f};if(demo)profile={...profile,...p};else {p.user_id=session.user.id;await rest('profiles','on_conflict=user_id','POST',p,{Prefer:'resolution=merge-duplicates,return=representation'});profile={...profile,...p};}render();tell('Report identity saved.');}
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
 try{if(session.expires_at<Date.now()/1000+45)await refresh();await loadData();resume();}
 catch(err){if(session)offline(err.message);else login(err.message);}
}
async function init(){
 if(await updateOnOpen())return;
 if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 if(configured){try{session=JSON.parse(localStorage.getItem(sessionKey)||'null')}catch{clearSession()}}
 if(session)await start();else login();
}
init();
