
const key='open-terpene-'+"291f2cb29e53109f"
const files=["./Inter-LICENSE.txt","./METHODS.md","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./inter.woff2","./llms.txt","./manifest.webmanifest","./assets/index-DnHc01uc.css","./assets/index-r8OHwZoH.js","./schemas/adjust.json","./schemas/batch.json","./schemas/coa.json","./schemas/convert.json","./schemas/dose.json","./schemas/formula.json","./schemas/lookup.json","./schemas/normalize.json","./schemas/reverse.json","./schemas/servings.json","./schemas/tools.json"]
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('open-terpene-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
const url=new URL(e.request.url)
if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
e.respondWith(caches.open(key).then(async c=>(await c.match(url.pathname===new URL(self.registration.scope).pathname?'./index.html':url.href,{ignoreSearch:true}))||fetch(e.request)))
})