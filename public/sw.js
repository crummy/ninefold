const cacheName='ninefold-v1'
self.addEventListener('install',event=>event.waitUntil(
 caches.open(cacheName).then(cache=>cache.addAll(['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/privacy.html'])).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(url.origin!==self.location.origin||event.request.method!=='GET'||!['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/privacy.html'].includes(url.pathname))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  try{
   const response=await fetch(event.request)
   if(response.ok)await cache.put(url.pathname,response.clone())
   return response
  }catch{return await cache.match(url.pathname)||Response.error()}
 })())
})
