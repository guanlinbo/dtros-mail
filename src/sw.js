const CACHE='dtros-mail-v__RELEASE__';
const SHELL=['/login.__RELEASE__.js','/app.__RELEASE__.js','/app.__RELEASE__.css','/icon.svg','/manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('dtros-mail-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.startsWith('/jmap')||u.pathname.startsWith('/google-oauth')||u.pathname.startsWith('/bulwark')||u.pathname.startsWith('/extra')||u.pathname.startsWith('/t/')||u.pathname.startsWith('/f/')||u.pathname==='/version.json')return;
  if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'||u.pathname==='/sw.js'){
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(u.pathname==='/'||u.pathname==='/index.html'){const c=r.clone();caches.open(CACHE).then(x=>x.put('/index.html',c))}return r})
      .catch(()=>caches.match('/index.html')));
    return;
  }
  if(/\.(js|css)$/.test(u.pathname)&&/\.[a-f0-9]{16}\.(js|css)$/.test(u.pathname)){
    e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{
      if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r;})));
    return;
  }
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});

self.addEventListener('push',e=>{
  let d={title:'DTROS Mail',body:'有新邮件',url:'/'};
  try{if(e.data)d={...d,...e.data.json()}}catch(err){if(e.data)d.body=e.data.text()}
  e.waitUntil(self.registration.showNotification(d.title||'DTROS Mail',{
    body:d.body||'',icon:'/icon.svg',badge:'/icon.svg',data:{url:d.url||'/'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL(e.notification.data?.url||'/',self.location.origin);
  if(url.origin!==self.location.origin)return;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c){c.navigate(url);return c.focus()}}
    return clients.openWindow(url);
  }));
});
self.addEventListener('sync',e=>{
  if(e.tag==='dtros-send-queue')e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true})
    .then(cs=>cs.forEach(c=>c.postMessage({type:'dtros-flush-queue'}))));
});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
