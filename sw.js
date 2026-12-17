// Strike Lab offline cache: app files network-first, tracker/model/fonts cache-first.
const C='strike-lab-v8';
const CORE=['./','index.html','manifest.json','review.html','studio/index.html','studio/studio.css','studio/studio.js','studio/model.js','course.svg','practice.css','lab.css','lab.js','icon-192.png','icon.svg','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>(x.startsWith('strike-live-v')||x.startsWith('strike-lab-v'))&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),same=u.origin===location.origin;
  if(same&&!u.href.startsWith(self.registration.scope))return;
  const cdn=/(^|\.)cdn\.jsdelivr\.net$|(^|\.)storage\.googleapis\.com$|^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!same&&!cdn)return;
  if(same){
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
  }else{
    e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})));
  }
});
