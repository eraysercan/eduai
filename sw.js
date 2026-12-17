importScripts('inbox.js')
const prefix='eduai4-'+self.registration.scope+'-', cache=prefix+'7'
const files='./ index.html studio.css studio.js about.js online.js core.js inbox.js tools.js flow.js room.js learn-worker.js catalog.js reader.js pdf.min.mjs pdf.worker.min.mjs manifest.webmanifest icon.svg icon-192.png icon-512.png legal.html classic.html app.js content.js pro.js redesign.js workspace.js style.css'.split(' ')
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='POST'&&e.request.url===new URL('incoming',self.registration.scope).href){
 e.respondWith((async()=>{
 try{
 const file=(await e.request.formData()).get('file')
 if(!file||file.size>15000000||!file.name.toLowerCase().endsWith('.pdf'))throw Error()
 await inbox('put',file)
 return Response.redirect(new URL('index.html#subjects',self.registration.scope),303)
 }catch{return new Response('PDF · 15 MB',{status:400})}
 })());return
 }
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(fetch(e.request).catch(async()=>await (await caches.open(cache)).match(e.request,{ignoreSearch:true})||Response.error()))
}
