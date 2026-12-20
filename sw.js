const CACHE="tabstudio-v1.0.1";
const FILES=["./","./index.html","./styles.css?v=1.0.1","./music.js","./app.js?v=1.0.1","./manifest.json","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("tabstudio-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  try{const response=await fetch(event.request);if(response.ok){const cache=await caches.open(CACHE);await cache.put(event.request,response.clone())}return response}
  catch{const cached=await caches.match(event.request);if(cached)return cached;if(event.request.mode==="navigate")return await caches.match("./index.html");return Response.error()}
 })());
});
