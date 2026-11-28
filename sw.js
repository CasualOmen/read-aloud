// Read Aloud service worker: offline copy of the app, plus the headers that let the natural voice use several processor cores.
const CACHE='read-aloud-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function isolate(res){
  if(!res||res.status===0||res.type==='opaqueredirect') return res;
  const h=new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy','same-origin');
  h.set('Cross-Origin-Embedder-Policy','credentialless');
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});
}
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    // the app itself: newest copy when online, saved copy when offline
    e.respondWith((async()=>{
      const c=await caches.open(CACHE); let res;
      try{ res=await fetch(r); if(res.ok) c.put(r,res.clone()); }
      catch(err){ res=await c.match(r,{ignoreSearch:true}); if(!res) throw err; }
      return isolate(res);
    })());
  } else if(u.hostname==='cdn.jsdelivr.net'||u.hostname==='cdnjs.cloudflare.com'){
    // versioned helper libraries never change: saved copy first
    e.respondWith((async()=>{
      const c=await caches.open(CACHE); const hit=await c.match(r); if(hit) return hit;
      const res=await fetch(r); if(res.ok) c.put(r,res.clone()); return res;
    })());
  }
});
