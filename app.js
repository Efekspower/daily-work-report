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
 arrow:'<path d="m10 6 6 6-6 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const ic=n=>'<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.log)+'</svg>';
const navItems=[['dashboard','Home'],['history','Job history'],['report','Reports'],['settings','Settings']];
const statuses=['Pending','In progress','Completed','Blocked'];
const categories=['Inspection','Maintenance','Project execution','Engineering','Procurement','Documentation','Meeting','Safety','Other'];
const formatDate=v=>{if(!v)return '—';const d=new Date(v+'T12:00:00+08:00');return Number.isNaN(d.valueOf())?'—':new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Kuala_Lumpur'}).format(d)};
const localDay=()=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kuala_Lumpur'}).format(new Date());
const monthStart=()=>localDay().slice(0,7)+'-01';
const weekStart=()=>{const d=new Date(localDay()+'T12:00:00+08:00'); const weekday=new Intl.DateTimeFormat('en-GB',{weekday:'short',timeZone:'Asia/Kuala_Lumpur'}).format(d);const offset=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(weekday);d.setUTCDate(d.getUTCDate()-Math.max(0,offset));return new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kuala_Lumpur'}).format(d)};
const uid=()=>crypto.randomUUID();
const labelStatus=s=>'<span class="status '+esc(s.toLowerCase().replaceAll(' ','-'))+'">'+esc(s)+'</span>';
const pathEncode=p=>p.split('/').map(encodeURIComponent).join('/');
const sessionKey='dwr.session.'+base;
const photoUrls=new Map();
let session=null,demo=false,logs=[],profile={},page='dashboard',editing=null,removedPhotos=new Set(),busy=false,refreshPromise=null;
let historyFilters={q:'',start:'',end:'',project:'',status:'',category:''};
let reportFilters={start:localDay(),end:localDay(),project:'',includePhotos:true};
const reportPresets={daily:()=>[localDay(),localDay()],weekly:()=>[weekStart(),localDay()],monthly:()=>[monthStart(),localDay()]};
let toastTimer;
function tell(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),4200);}
function setSession(data){session={...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+(data.expires_in||3600)};if(configured)localStorage.setItem(sessionKey,JSON.stringify(session))}
function clearSession(){session=null;for(const url of photoUrls.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);photoUrls.clear();if(configured)localStorage.removeItem(sessionKey)}
async function authFetch(route,body){const res=await fetch(base+'/auth/v1/'+route,{method:'POST',cache:'no-store',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.msg||data.message||data.error_description||'Authentication failed.');return data;}
async function refresh(){if(!session?.refresh_token)throw Error('Session expired. Sign in again.');if(refreshPromise)return refreshPromise;refreshPromise=authFetch('token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(setSession).catch(err=>{clearSession();throw err}).finally(()=>refreshPromise=null);return refreshPromise;}
async function request(path,options={},retry=true){if(!session)throw Error('Sign in to access your records.');if(session.expires_at<Date.now()/1000+45)await refresh();const h={apikey:key,Authorization:'Bearer '+session.access_token,...options.headers};const res=await fetch(base+path,{cache:'no-store',...options,headers:h});if(res.status===401&&retry){await refresh();return request(path,options,false)}if(!res.ok){const err=await res.json().catch(()=>({}));throw Error(err.message||err.error_description||err.msg||'Request failed ('+res.status+')');}if(res.status===204)return null;return res.json().catch(()=>null);}
const rest=(table,q='',method='GET',body,extra={})=>request('/rest/v1/'+table+(q?'?'+q:''),{method,headers:{'Content-Type':'application/json',Prefer:'return=representation',...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
async function loadData(){
 if(demo)return;
 const all=[];let offset=0;
 while(true){const chunk=await rest('job_logs','select=*&order=job_date.desc,created_at.desc&limit=500&offset='+offset);if(!Array.isArray(chunk))throw Error('Unable to load job logs.');all.push(...chunk);if(chunk.length<500)break;offset+=500;}
 logs=all;const p=await rest('profiles','select=*&limit=1');profile=p?.[0]||{user_id:session.user.id,full_name:'',company:'',position:''};
}
async function getPhoto(path){if(photoUrls.has(path))return photoUrls.get(path);
 if(demo)return '';
 try{const res=await request('/storage/v1/object/sign/job-photos/'+pathEncode(path),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:300})});const signed=res?.signedURL??res?.signedUrl;if(!signed)throw Error('Photo unavailable.');const url=signed.startsWith('http')?signed:base+'/storage/v1'+signed;return url;}catch{return '';}
}
async function fillPhotos(){const nodes=[...document.querySelectorAll('[data-photo-path]')];await Promise.all(nodes.map(async node=>{const url=await getPhoto(node.dataset.photoPath);if(url&&node.isConnected)node.src=url;else if(node.isConnected)node.alt='Photo unavailable';}));}
const brand=()=>'<div class="brand"><img src="./icon.svg" alt=""><div>Daily Work Report<small>Engineering work log</small></div></div>';
const button=(text,action,kind='secondary',icon='')=>'<button type="button" class="btn '+kind+'" data-action="'+action+'">'+(icon?ic(icon):'')+esc(text)+'</button>';
function login(error=''){
 app.innerHTML='<main class="login-page"><section class="login-aside">'+brand()+'<div><h1>Your work.<br>Your record.</h1><p>Document daily engineering activities, retrieve past work and create professional reports wherever you are.</p></div><div class="login-footer">Private records • Independent workspace</div></section><section class="login-content"><div class="login-box"><div><h1>Sign in</h1><p class="sub">Access your daily work records.</p></div>'+(error?'<div class="error" role="alert">'+esc(error)+'</div>':'')+(!configured?'<div class="notice">Supabase is not configured yet. Set up the new project or try the local sample demo.</div>':'')+'<form id="login-form"><div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" placeholder="you@example.com" required></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><button class="btn primary" type="submit" '+(!configured?'disabled':'')+'>Sign in</button></form>'+(!configured?button('Try sample demo','demo','secondary'):'')+'<p class="login-footer">Account access is managed in your dedicated Supabase project. No public registration.</p></div></section></main>';
}
function nav(mobile=false){return '<nav class="'+(mobile?'mobile-nav':'nav')+'" aria-label="'+(mobile?'Mobile navigation':'Main navigation')+'">'+navItems.map(([id,text])=>'<button type="button" class="'+(page===id||page==='entry'&&id==='history'?'active':'')+'" data-action="go:'+id+'">'+ic(id)+'<span>'+esc(text)+'</span></button>').join('')+'</nav>';}
function header(title,sub,action=''){return '<header class="pagehead"><div><h1>'+esc(title)+'</h1><p class="sub">'+esc(sub)+'</p></div>'+action+'</header>'}
function shell(content){const name=profile.full_name||session?.user?.email||'Demo user';app.innerHTML='<div class="shell"><aside class="sidebar">'+brand()+nav()+'<div class="side-bottom"><div class="side-account"><div class="avatar">'+esc(name.charAt(0).toUpperCase())+'</div><div><strong>'+esc(name)+'</strong><small>'+esc(profile.position||'Work log')+'</small></div></div>'+button('Sign out','logout','ghost','logout')+'</div></aside><main class="main">'+(demo?'<div class="demo-banner">Sample demo — records are temporary and are not uploaded.</div>':'')+content+'</main>'+nav(true)+'</div>';fillPhotos();}
function empty(title='No job logs',description='Add a job entry to start your record.'){return '<div class="empty">'+ic('log')+'<strong>'+esc(title)+'</strong>'+esc(description)+'</div>'}
function stat(c,n,sub){return '<div class="stat"><span class="caption">'+esc(c)+'</span><strong>'+n+'</strong><span class="stat-note">'+esc(sub)+'</span></div>'}
function logRow(l){return '<article class="log-row"><div class="log-icon">'+ic('log')+'</div><div><div class="log-title">'+esc(l.title)+'</div><div class="log-meta">'+esc([formatDate(l.job_date),l.project,l.location,l.category].filter(Boolean).join(' • '))+'</div>'+(l.description?'<p class="log-summary">'+esc(l.description.length>160?l.description.slice(0,160)+'…':l.description)+'</p>':'')+'</div><div class="row-actions">'+labelStatus(l.status)+'<button type="button" aria-label="Edit '+esc(l.title)+'" title="Edit job" class="icon-btn" data-action="edit:'+esc(l.id)+'">'+ic('edit')+'</button><button type="button" aria-label="Delete '+esc(l.title)+'" title="Delete job" class="icon-btn" data-action="delete:'+esc(l.id)+'">'+ic('trash')+'</button></div></article>';}
function dashboard(){
 const now=localDay(),thisMonth=logs.filter(l=>l.job_date.startsWith(now.slice(0,7))),today=logs.filter(l=>l.job_date===now),open=logs.filter(l=>l.status!=='Completed');
 const recent=logs.slice().sort((a,b)=>b.job_date.localeCompare(a.job_date)||b.created_at.localeCompare(a.created_at)).slice(0,6);
 const projects=Object.entries(logs.reduce((acc,l)=>{if(l.project)acc[l.project]=(acc[l.project]||0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
 shell(header('Work dashboard',formatDate(now)+' · '+(profile.full_name?'Hello, '+profile.full_name:'Your daily work overview'),button('New job entry','new','primary','plus'))+
 '<div class="stats">'+stat('Today',today.length,'Activities recorded')+stat('This month',thisMonth.length,'Activities recorded')+stat('Open jobs',open.length,'Not yet completed')+'</div><div class="layout"><section class="card"><div class="card-title"><h2>Recent activities</h2>'+button('View all','go:history')+'</div><div class="log-list">'+(recent.length?recent.map(logRow).join(''):empty())+'</div></section><div class="stack"><section class="card"><div class="card-title"><h2>Quick report</h2></div><p class="sub">Prepare a report for your daily records.</p><div class="form-actions" style="justify-content:flex-start">'+button('Today’s report','report:daily','primary','report')+button('This month','report:monthly')+'</div></section><section class="card"><div class="card-title"><h2>Projects</h2></div>'+(projects.length?projects.map(([p,n])=>'<div class="mini-item"><strong>'+esc(p)+'</strong><span class="chip">'+n+'</span></div>').join(''):empty('No projects yet','Project names appear with your entries.'))+'</section></div></div>');
}
const projectNames=()=>[...new Set(logs.map(l=>l.project).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const selectOptions=(opts,current,placeholder=null)=>(placeholder===null?'':'<option value="">'+esc(placeholder)+'</option>')+opts.map(o=>'<option value="'+esc(o)+'" '+(o===current?'selected':'')+'>'+esc(o)+'</option>').join('');
const field=(label,name,value='',type='text',attrs='')=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><input id="'+name+'" name="'+name+'" value="'+esc(value)+'" type="'+type+'" '+attrs+'></div>';
const sel=(label,name,options,value='',placeholder=null)=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><select id="'+name+'" name="'+name+'">'+selectOptions(options,value,placeholder)+'</select></div>';
const area=(label,name,value='',placeholder='')=>'<div class="field span2"><label for="'+name+'">'+esc(label)+'</label><textarea id="'+name+'" name="'+name+'" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea></div>';
function filtered(f){const q=(f.q||'').trim().toLowerCase();return logs.filter(l=>(!f.start||l.job_date>=f.start)&&(!f.end||l.job_date<=f.end)&&(!f.project||l.project===f.project)&&(!f.status||l.status===f.status)&&(!f.category||l.category===f.category)&&(!q||[l.title,l.project,l.location,l.description,l.findings,l.follow_up,l.category].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.job_date.localeCompare(a.job_date)||b.created_at.localeCompare(a.created_at));}
function history(){const f=historyFilters;const rows=filtered(f);
 shell(header('Job history','Search, review and update your saved daily work logs.',button('New job entry','new','primary','plus'))+'<section class="card"><form id="history-filter" class="filter"><div class="wide">'+field('Search','q',f.q,'search','placeholder="Job title, equipment, findings…"')+'</div>'+sel('Project','project',projectNames(),f.project,'All projects')+field('From','start',f.start,'date')+field('To','end',f.end,'date')+sel('Status','status',statuses,f.status,'All statuses')+sel('Category','category',categories,f.category,'All categories')+'<div class="action-group" style="align-items:end"><button class="btn primary" type="submit">Apply filters</button>'+button('Reset','reset-history')+'</div></form><div class="card-title"><h2>Job logs</h2><span class="muted">'+rows.length+' '+(rows.length===1?'record':'records')+'</span></div><div class="log-list">'+(rows.length?rows.map(logRow).join(''):empty('No matching job logs','Change the filters or add a new activity.'))+'</div></section>');}
function photoBlock(path){return '<div class="photo" data-existing-photo="'+esc(path)+'"><img data-photo-path="'+esc(path)+'" alt="Job attachment"><button type="button" class="icon-btn" data-action="remove-photo:'+esc(path)+'" aria-label="Remove attachment">'+ic('close')+'</button></div>';}
function entry(){
 const l=editing||{job_date:localDay(),status:'Pending',category:'Inspection',progress:0,photo_paths:[]};
 shell(header(editing?'Edit job entry':'New job entry','Record the work performed and any follow-up actions.',button('Back to history','go:history','secondary'))+
 '<form id="entry-form"><section class="card form-section"><h2>Job details</h2><div class="form-grid">'+field('Work date','job_date',l.job_date,'date','required')+sel('Job category','category',categories,l.category)+
 '<div class="span2">'+field('Job title','title',l.title,'text','required maxlength="200" placeholder="e.g. Emergency shower inspection"')+'</div>'+
 field('Project / client','project',l.project,'text','list="project-list" maxlength="120" placeholder="e.g. MLNG"')+'<datalist id="project-list">'+projectNames().map(p=>'<option value="'+esc(p)+'">').join('')+'</datalist>'+field('Location / equipment','location',l.location,'text','maxlength="160" placeholder="Site or equipment reference"')+'</div></section>'+
 '<section class="card form-section"><h2>Work activity</h2><div class="form-grid">'+area('Work performed','description',l.description,'Describe the activities carried out…')+area('Findings / issues','findings',l.findings,'Observations, defects or concerns…')+area('Follow-up action','follow_up',l.follow_up,'What needs to happen next?')+sel('Status','status',statuses,l.status)+field('Progress (%)','progress',l.progress,'number','min="0" max="100" required')+'</div></section>'+
 '<section class="card form-section"><h2>Photo evidence</h2><div class="field"><label for="photos">Attach site photographs</label><input type="file" id="photos" name="photos" accept="image/jpeg,image/png,image/webp" multiple><small>JPEG, PNG or WEBP. Up to 6 photos per entry, each 5 MB maximum.</small></div><div class="photo-grid" id="existing-photos">'+(l.photo_paths||[]).map(photoBlock).join('')+'</div><div class="photo-grid" id="new-photos"></div></section><div class="form-actions">'+button('Cancel','go:history')+'<button type="submit" class="btn primary">'+(editing?'Save changes':'Save job entry')+'</button></div><div id="form-error" role="alert"></div></form>');
 $('#status').addEventListener('change',()=>{if($('#status').value==='Completed')$('#progress').value=100;else if($('#status').value==='Pending')$('#progress').value=0;});
 $('#photos').addEventListener('change',()=>{const out=$('#new-photos');out.replaceChildren();for(const file of $('#photos').files){const card=document.createElement('div');card.className='photo';const caption=document.createElement('small');caption.textContent=file.name;card.append(caption);out.append(card)}});
}
function reports(){
 const f=reportFilters, rows=filtered(f).slice().reverse(),title='Daily Work Report';
 const period=f.start===f.end&&f.start?formatDate(f.start):(f.start?formatDate(f.start):'All dates')+' – '+(f.end?formatDate(f.end):'Present');
 const actions=button('Print / Save PDF','print','primary','print');
 const reportRows=rows.map((l,i)=>'<section class="report-section"><div style="display:flex;justify-content:space-between;align-items:start;gap:12px"><h3>'+(i+1)+'. '+esc(l.title)+'</h3>'+labelStatus(l.status)+'</div><p class="log-meta">'+esc([formatDate(l.job_date),l.project,l.location,l.category].filter(Boolean).join(' | '))+'</p><dl><dt>Work performed</dt><dd>'+esc(l.description||'—')+'</dd><dt>Findings</dt><dd>'+esc(l.findings||'—')+'</dd><dt>Follow-up</dt><dd>'+esc(l.follow_up||'—')+'</dd><dt>Progress</dt><dd>'+esc(l.progress)+'%</dd></dl>'+(f.includePhotos&&(l.photo_paths||[]).length?'<div class="report-photos">'+l.photo_paths.map(p=>'<img data-photo-path="'+esc(p)+'" alt="Job photograph">').join('')+'</div>':'')+'</section>').join('');
 shell(header('Reports','Preview a report and print or save it as an A4 PDF.',actions)+'<section class="card no-print"><div class="card-title"><h2>Report period</h2></div><div class="action-group" style="margin-bottom:14px">'+button('Today','report:daily')+button('This week','report:weekly')+button('This month','report:monthly')+'</div><form id="report-filter" class="filter">'+field('From','start',f.start,'date','required')+field('To','end',f.end,'date','required')+sel('Project','project',projectNames(),f.project,'All projects')+'<label style="display:flex;align-items:center;gap:8px"><input type="checkbox" name="includePhotos" '+(f.includePhotos?'checked':'')+'> Include photos</label><button class="btn secondary" type="submit">Update preview</button></form><p class="muted">Print / Save PDF uses your phone or browser’s print dialog. Choose Save as PDF, or select a connected printer.</p></section>'+
 '<article class="report-paper" id="print-report"><header class="report-head"><div><h2>'+title+'</h2><p>'+esc(profile.company||'Engineering work log')+'</p></div><div><strong>'+esc(period)+'</strong><p>'+esc(f.project||'All projects')+'</p></div></header><div style="display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap"><div><strong>Prepared by:</strong> '+esc(profile.full_name||session?.user?.email||'Demo user')+(profile.position?'<div>'+esc(profile.position)+'</div>':'')+'</div><div><strong>Total activities:</strong> '+rows.length+'<div><strong>Completed:</strong> '+rows.filter(l=>l.status==='Completed').length+'</div></div></div>'+(rows.length?reportRows:'<div class="empty">No activities in the selected report period.</div>')+'<footer class="report-foot">Generated '+esc(formatDate(localDay()))+' · Daily Work Report'+(demo?' · SAMPLE DATA':'')+'</footer></article>');
}
function settings(){shell(header('Settings','Manage your report identity and account.')+'<section class="card"><div class="card-title"><h2>Report identity</h2></div><form id="profile-form"><div class="form-grid">'+field('Full name','full_name',profile.full_name,'text','maxlength="120"')+field('Company','company',profile.company,'text','maxlength="160"')+field('Position','position',profile.position,'text','maxlength="120"')+'</div><div class="form-actions"><button type="submit" class="btn primary">Save profile</button></div></form></section><section class="card" style="margin-top:16px"><h2>Account</h2><p class="sub">'+esc(session?.user?.email||'Local sample demo')+'</p><div class="form-actions" style="justify-content:flex-start">'+button('Sign out','logout','secondary','logout')+'</div></section>');}
function render(){if(!demo&&!session){login();return}({dashboard,history,entry,report:reports,settings}[page]||dashboard)();}
function go(p){page=p;window.scrollTo({top:0,behavior:'instant'});render();}
function demoStart(){
 demo=true;profile={full_name:'Demo Engineer',company:'Sample Engineering Company',position:'Mechanical Engineer'};
 const day=localDay(),created_at=new Date().toISOString();
 const make=(title,project,category,description,status,progress)=>({id:uid(),job_date:day,created_at,title,project,location:'',category,description,findings:'',follow_up:'',status,progress,photo_paths:[]});
 logs=[make('Emergency shower inspection','MLNG','Inspection','Checked water flow, nozzle condition and accessibility.','Completed',100),make('Material preparation','Samalaju','Procurement','Reviewed spare parts availability for the upcoming maintenance work.','In progress',60),make('Technical documentation','Office','Documentation','Updated job records and prepared the technical report.','Pending',0)];
 go('dashboard');
}
async function uploadPhotos(id,files){const paths=[];try{for(const file of files){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];const path=session.user.id+'/'+id+'/'+uid()+'.'+ext;await request('/storage/v1/object/job-photos/'+pathEncode(path),{method:'POST',headers:{'Content-Type':file.type,'x-upsert':'false'},body:file});paths.push(path);}return paths;}catch(e){for(const p of paths)await deletePhoto(p).catch(()=>{});throw e}}
async function deletePhoto(p){if(demo){const u=photoUrls.get(p);if(u)URL.revokeObjectURL(u);photoUrls.delete(p);return;}await request('/storage/v1/object/job-photos/'+pathEncode(p),{method:'DELETE'});}
function setFormBusy(form,value){busy=value;for(const btn of form.querySelectorAll('button'))btn.disabled=value;}
async function saveEntry(form){
 const f=Object.fromEntries(new FormData(form));const files=[...$('#photos').files];
 const existing=(editing?.photo_paths||[]).filter(p=>!removedPhotos.has(p));
 if(existing.length+files.length>6)throw Error('A maximum of six photos is allowed per entry.');
 if(files.some(x=>x.size>5242880||!['image/jpeg','image/png','image/webp'].includes(x.type)))throw Error('Use JPEG, PNG or WEBP photos up to 5 MB each.');
 const id=editing?.id||uid();const record={id,job_date:f.job_date,title:f.title.trim(),project:f.project.trim(),location:f.location.trim(),category:f.category,description:f.description.trim(),findings:f.findings.trim(),follow_up:f.follow_up.trim(),status:f.status,progress:f.status==='Completed'?100:Number(f.progress)};
 if(!record.title)throw Error('Enter a job title.');
 let added=[];
 if(demo){added=files.map(file=>{const p='demo/'+uid();photoUrls.set(p,URL.createObjectURL(file));return p;});const l={...(editing||{created_at:new Date().toISOString()}),...record,photo_paths:[...existing,...added]};logs=logs.filter(row=>row.id!==id).concat(l);}
 else{added=await uploadPhotos(id,files);try{const data={...record,user_id:session.user.id,photo_paths:[...existing,...added]};if(editing)await rest('job_logs','id=eq.'+id,'PATCH',data);else await rest('job_logs','','POST',data);}catch(e){for(const p of added)await deletePhoto(p).catch(()=>{});throw e}}
 let cleanupFailed=false;
 for(const p of removedPhotos){try{await deletePhoto(p);}catch{cleanupFailed=true;}}
 editing=null;removedPhotos.clear();
 if(!demo){try{await loadData();}catch(e){tell('Saved, but refreshing the logs failed. Please sign in again.');go('history');return;}}
 go('history');tell(cleanupFailed?'Job saved. An old photo could not be removed from storage.':'Job entry saved.');
}
async function removeJob(id){const l=logs.find(x=>x.id===id);if(!l||!confirm('Delete "'+l.title+'"? This cannot be undone.'))return;
 if(!demo)await rest('job_logs','id=eq.'+id,'DELETE');
 logs=logs.filter(x=>x.id!==id);let failed=false;for(const p of l.photo_paths||[]){try{await deletePhoto(p)}catch{failed=true;}}render();tell(failed?'Job deleted; some photo files could not be removed.':'Job entry deleted.');
}
async function printReport(){
 if(!filtered(reportFilters).length){tell('There are no records to print for this period.');return;}
 const btn=$('[data-action="print"]');if(btn)btn.disabled=true;
 try{await fillPhotos();const imgs=[...$('#print-report').querySelectorAll('img')];await Promise.all(imgs.map(img=>img.decode().catch(()=>{})));if(imgs.some(img=>!img.naturalWidth)){tell('Some photos could not load. Reopen the report or exclude photos before printing.');return;}window.print();}finally{if(btn)btn.disabled=false;}
}
app.addEventListener('click',async e=>{
 const target=e.target.closest('[data-action]');if(!target||busy)return;
 const [action,...restAction]=target.dataset.action.split(':');const arg=restAction.join(':');
 try{
 if(action==='demo'){demoStart();return;}
 if(action==='go'){go(arg);return;}
 if(action==='new'){editing=null;removedPhotos.clear();go('entry');return;}
 if(action==='edit'){editing=logs.find(l=>l.id===arg)||null;removedPhotos.clear();if(editing)go('entry');return;}
 if(action==='delete'){busy=true;await removeJob(arg);return;}
 if(action==='remove-photo'){removedPhotos.add(arg);target.closest('.photo').remove();return;}
 if(action==='reset-history'){historyFilters={q:'',start:'',end:'',project:'',status:'',category:''};render();return;}
 if(action==='report'){const [start,end]=reportPresets[arg]();reportFilters={...reportFilters,start,end};go('report');return;}
 if(action==='print'){await printReport();return;}
 if(action==='logout'){if(!demo&&session){try{await request('/auth/v1/logout',{method:'POST'})}catch{}}clearSession();demo=false;logs=[];profile={};editing=null;removedPhotos.clear();historyFilters={q:'',start:'',end:'',project:'',status:'',category:''};reportFilters={start:localDay(),end:localDay(),project:'',includePhotos:true};page='dashboard';login();return;}
 }catch(err){tell(err.message||'Something went wrong.');}finally{busy=false;}
});
app.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;const form=e.target;if(!(form instanceof HTMLFormElement))return;
 const f=Object.fromEntries(new FormData(form));
 setFormBusy(form,true);
 try{
 if(form.id==='login-form'){setSession(await authFetch('token?grant_type=password',{email:f.email,password:f.password}));await loadData();go('dashboard');}
 if(form.id==='entry-form'){await saveEntry(form);}
 if(form.id==='history-filter'){if(f.start&&f.end&&f.start>f.end)throw Error('Start date must be before end date.');historyFilters=f;render();}
 if(form.id==='report-filter'){if(f.start>f.end)throw Error('Start date must be before end date.');reportFilters={...f,includePhotos:f.includePhotos==='on'};render();}
 if(form.id==='profile-form'){const p={...f};if(demo)profile={...profile,...p};else {p.user_id=session.user.id;await rest('profiles','on_conflict=user_id','POST',p,{Prefer:'resolution=merge-duplicates,return=representation'});profile={...profile,...p};}render();tell('Report identity saved.');}
 }catch(err){if(form.id==='login-form'){clearSession();logs=[];profile={};login(err.message);}else if(form.id==='entry-form'){const error=$('#form-error');if(error){error.className='error';error.style.marginTop='12px';error.textContent=err.message}}else {tell(err.message||'Something went wrong.');}}finally{setFormBusy(form,false);}
});
async function init(){if(configured){try{session=JSON.parse(localStorage.getItem(sessionKey)||'null');if(session){if(session.expires_at<Date.now()/1000+45)await refresh();await loadData();go('dashboard');return;}}catch{clearSession();login('Please sign in again.');return;}}login();if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});}
init();
