/* Cache only the public handbook. Household records and sign-in stay network-only. */
const CACHE='zuhause-static-20261214-13';
const STATIC_FILES=[
  './','household-app.js','household-sync.js','household-assistant.js',
  'manuals.js','app-experience.js','household-dashboard.js','anonymous-opens.js','refinements.css','manifest.webmanifest',
  'app-icon.svg','apple-touch-icon.png','app-icon-192.png','app-icon-512.png',
  'assets/products/buderus-rc35-user.jpg','assets/products/desjoyaux-pfi181.jpg',
  'assets/products/desjoyaux-p18.jpg','assets/products/zodiac-z550iq.webp',
  'assets/products/jd-sel-premium.jpg','assets/products/fritzbox-6660-cable.png',
  'assets/products/fritz-repeater-1200.png','assets/products/hue-bridge-v2.jpg',
  'assets/products/eufy-homebase-2.png','assets/products/homepod-mini.jpg',
  'assets/products/homepod-2.jpg'
];
const ROOT=new URL(self.registration.scope);
const PATHS=new Set(STATIC_FILES.map(file=>new URL(file,ROOT).pathname));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{
    await cache.addAll(STATIC_FILES.map(file=>new Request(new URL(file,ROOT),{cache:'reload'})));
    if(!self.registration.active)await self.skipWaiting();
  }catch(error){await caches.delete(CACHE);throw error}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('zuhause-static-')&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==ROOT.origin)return;
  const isDocument=request.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===ROOT.pathname+'index.html');
  if(!isDocument&&!PATHS.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const target=isDocument?new URL('./',ROOT).href:request;
    const saved=await cache.match(target,{ignoreSearch:true});
    return saved||fetch(request);
  })());
});
