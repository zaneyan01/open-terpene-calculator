
const key='open-terpene-'+"2389dd54f5cfb639"
const files=["./DATA.md","./Inter-LICENSE.txt","./METHODS.md","./chemicals-license.txt","./home.html","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./inter.woff2","./llms.txt","./manifest.webmanifest","./materials.json","./spectrum.svg","./structures.svg","./third-party.txt","./assets/index-DHrOsa6Q.css","./assets/index-DvSjcucO.js","./assets/pdf-DipdKTYB.js","./assets/src-Bsa_VbkE.js","./assets/workspace-TI8LsoIh.js","./ocr/chi_sim.traineddata.gz","./ocr/core-license.txt","./ocr/eng.traineddata.gz","./ocr/engine-license.txt","./ocr/pdf.worker.min.mjs","./ocr/pdfjs-license.txt","./ocr/tesseract-core-lstm.wasm.js","./ocr/worker.min.js","./ocr/worker.min.js.LICENSE.txt","./schemas/adjust.json","./schemas/application.json","./schemas/audit.json","./schemas/basis.json","./schemas/batch.json","./schemas/bulk.json","./schemas/coa.json","./schemas/compare.json","./schemas/convert.json","./schemas/costing.json","./schemas/dilution.json","./schemas/documents.json","./schemas/dose.json","./schemas/expand.json","./schemas/formula.json","./schemas/intent.json","./schemas/lookup.json","./schemas/merge.json","./schemas/normalize.json","./schemas/optimize.json","./schemas/planning.json","./schemas/purity.json","./schemas/report.json","./schemas/reverse.json","./schemas/servings.json","./schemas/solve.json","./schemas/temperature.json","./schemas/tools.json"]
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
})