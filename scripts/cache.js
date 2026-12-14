import fs from "node:fs";
import crypto from "node:crypto";
// A fresh entry path also works with the older cache-first service worker.
fs.copyFileSync("docs/index.html", "docs/home.html");
const files = fs
  .readdirSync("docs", { recursive: true })
  .filter(
    (p) =>
      fs.statSync("docs/" + p).isFile() && !p.startsWith("design-options/"),
  );
const hash = crypto.createHash("sha256");
for (const f of files) hash.update(fs.readFileSync("docs/" + f));
fs.writeFileSync("docs/.nojekyll", "");
fs.writeFileSync(
  "docs/sw.js",
  `
const key='open-terpene-'+${JSON.stringify(hash.digest("hex").slice(0, 16))}
const files=${JSON.stringify(files.map((f) => "./" + f))}
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('open-terpene-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
const url=new URL(e.request.url)
if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
e.respondWith(caches.open(key).then(async cache=>{
  const root = new URL(self.registration.scope).pathname
  const asset = url.pathname===root ? './index.html' : url.href
  const cached = await cache.match(asset,{ignoreSearch:true})
  if(e.request.mode==='navigate' && [root,root+'index.html',root+'home.html'].includes(url.pathname)){
    // Prefer a fresh page online. Never reload an open draft during an update.
    const controller = new AbortController()
    const timer = cached && setTimeout(()=>controller.abort(), 3500)
    try {
      const res = await fetch(e.request,{cache:'no-cache',signal:controller.signal})
      if(res.ok || !cached) return res
    } catch(error) {
      if(!cached) throw error
    } finally { clearTimeout(timer) }
  }
  return cached || fetch(e.request)
}))
})`,
);
