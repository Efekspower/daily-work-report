// Only the public app shell is cached here. Logins and photos are never cached; app.js keeps the offline copy of the jobs.
const CACHE="dwr-shell-v22";
const FILES=["./","./index.html","./styles.css","./app.js","./config.js","./quotes.js","./manifest.webmanifest","./icon.svg","./icon-192.png","./icon-512.png","./icon-maskable-192.png","./icon-maskable-512.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("dwr-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=="GET"||url.origin!==self.location.origin||!FILES.some(p=>new URL(p,self.location.href).pathname===url.pathname))return;
 // Network first: new deployed code/config takes precedence.
 e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(url.origin+url.pathname,copy));}return r;}).catch(()=>caches.match(url.origin+url.pathname).then(r=>r||Response.error())));
});
