// JAM-ecosystem: ONE service worker for the menu and every app inside it.
// It lives at the site root, so its scope covers ./ and ./robomap/ (and future apps).
// Bump VERSION on every release to force everyone to refresh.
const VERSION='v4',CACHE='jam-ecosystem-'+VERSION;
// Add each new app's files here (e.g. './spike32/', './spike32/index.html', ...).
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png',
 './robomap/','./robomap/index.html','./robomap/manifest.webmanifest','./robomap/icon-192.png','./robomap/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
// drop every older JAM cache (also the old standalone jam-robomap-vNN ones)
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('jam-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
// only these folders belong to us. On username.github.io other repos share this origin, so leave them alone.
const APPS=new Set(FILES.filter(f=>f.split('/').length>2).map(f=>f.split('/')[1]));
const mine=url=>{const base=new URL('./',self.registration.scope).pathname,rest=new URL(url).pathname.slice(base.length);return !rest.includes('/')||APPS.has(rest.split('/')[0])};
// pick the right offline page for a navigation: the app folder it is in, else the menu
function fallback(url){
 const base=new URL('./',self.registration.scope).pathname,rest=new URL(url).pathname.slice(base.length),dir=rest.split('/')[0];
 return rest.includes('/')&&dir?'./'+dir+'/index.html':'./index.html';
}
// cache first (instant + offline), refresh in the background for next time
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||!mine(r.url))return;
 const fresh=fetch(r).then(async res=>{if(res.ok)await (await caches.open(CACHE)).put(r,res.clone());return res}).catch(()=>null);
 e.waitUntil(fresh);
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match(fallback(r.url)):null);
  return hit||await fresh||new Response('Offline',{status:503})}))});
