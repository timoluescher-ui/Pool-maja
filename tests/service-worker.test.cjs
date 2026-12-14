const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),origin='https://household-test.example.invalid/';
const events={},stores=new Map([['zuhause-static-old',new Map()],['unrelated-cache',new Map()]]);
let claimed=0,skipped=0,fetches=0;
const caches={
  async keys(){return [...stores.keys()]},async delete(name){return stores.delete(name)},
  async open(name){if(!stores.has(name))stores.set(name,new Map());const rows=stores.get(name);return{
    async addAll(requests){const next=[];for(const req of requests){const relative=new URL(req.url).pathname.slice(1);const file=relative?path.join(root,'public',relative):path.join(root,'index.html');assert(fs.existsSync(file),'Offline asset missing: '+relative);assert.equal(req.cache,'reload');next.push([req.url,new Response(fs.readFileSync(file))])}for(const [key,value]of next)rows.set(key,value)},
    async match(request,opts){const raw=typeof request==='string'?request:request.url;const url=new URL(raw);if(opts?.ignoreSearch)url.search='';return rows.get(url.href)?.clone()}
  }}
};
const self={registration:{scope:origin,active:null},clients:{async claim(){claimed++}},async skipWaiting(){skipped++},addEventListener:(name,fn)=>events[name]=fn};
const context={self,caches,URL,Request,Response,Set,fetch:async()=>{fetches++;throw Error('Network disabled for offline test')}};
vm.runInNewContext(fs.readFileSync(path.join(root,'public/service-worker.js'),'utf8'),context);
async function life(name){let result;events[name]({waitUntil:p=>result=p});await result}
async function get(url,mode='cors',method='GET'){let promise;events.fetch({request:{url,mode,method},respondWith:p=>promise=p});return promise?await promise:null}
(async()=>{
  await life('install');assert.equal(skipped,1);await life('activate');assert.equal(claimed,1);assert(!stores.has('zuhause-static-old'));assert(stores.has('unrelated-cache'));
  const page=await get(origin,'navigate');assert((await page.text()).includes('Mein Zuhause'));
  const image=await get(origin+'assets/products/buderus-rc35-user.jpg');assert((await image.arrayBuffer()).byteLength>1000);
  const script=await get(origin+'household-sync.js');assert((await script.text()).includes('household_access'));
  assert.equal(await get('https://iugdjbczrxwdahpcynnb.supabase.co/rest/v1/household_records'),null);
  assert.equal(await get('https://iugdjbczrxwdahpcynnb.supabase.co/auth/v1/token','cors','POST'),null);
  assert.equal(await get('https://iugdjbczrxwdahpcynnb.supabase.co/functions/v1/household-anonymous-open','cors','POST'),null);
  assert((await (await get(origin+'anonymous-opens.js')).text()).includes('credentials:\'omit\''));
  assert.equal(await get(origin+'unknown-private-data.json'),null);assert.equal(fetches,0);
  events.message({data:{type:'ACTIVATE_UPDATE'}});assert.equal(skipped,2);
  console.log('Offline cache: complete public assets, cached navigation/images/scripts, private API exclusion, explicit updates and scoped cleanup passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
