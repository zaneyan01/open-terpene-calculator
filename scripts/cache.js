import fs from "node:fs";
import crypto from "node:crypto";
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
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('open-terpene-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
const url=new URL(e.request.url)
if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
e.respondWith(caches.open(key).then(async c=>(await c.match(url.pathname===new URL(self.registration.scope).pathname?'./index.html':url.href,{ignoreSearch:true}))||fetch(e.request)))
})`,
);
