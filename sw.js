const root = self.registration.scope;
const prefix = 'buying:'+root+':';
const version = prefix+'1';
const assets = ['index.html','style.css','app.js','manifest.json','icon.svg','192.png','512.png'].map(x=>new URL(x,root).href);
self.addEventListener('install', e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()) if(k.startsWith(prefix)&&k!==version) await caches.delete(k);
 await clients.claim();
})()));
self.addEventListener('fetch', e=>{
 if(e.request.method!=='GET') return;
 const url=e.request.url.split('?')[0];
 const key=url===root?assets[0]:url;
 if(assets.includes(key)) e.respondWith(caches.open(version).then(c=>c.match(key)).then(hit=>hit||fetch(e.request)));
});
