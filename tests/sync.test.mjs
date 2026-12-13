import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const sourcePath=new URL('../public/household-sync.js',import.meta.url).pathname;
const source=fs.readFileSync(sourcePath,'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
const empty=()=>({checks:{},settings:{},readings:[],utilities:{electric:{readings:[],tariff:{}},gas:{readings:[],tariff:{}},water:{readings:[],tariff:{}}}});
export async function until(fn,timeout=7000){const start=Date.now();while(!fn()){if(Date.now()-start>timeout)throw Error('Timeout waiting for expected state');await delay(5);}}
export function client(backend,{actualFetch,db=empty(),storage:seed={}}={}){
 const elements=new Map(),storage=new Map(Object.entries(seed)),timeouts=new Set(),intervals=new Set(),events={};let storageBlocked=false;
 const element=id=>{if(!elements.has(id))elements.set(id,{id,hidden:false,textContent:'',value:'',checked:false,disabled:false,open:false,scrollIntoView(){},click(){this.onclick?.()}});return elements.get(id);};
 const c={console,URL,URLSearchParams,TextEncoder,AbortController,JSON,Date,Map,Set,Object,Number,Array,String,Error,Blob,Promise,db:clone(db),navigator:{onLine:true},location:{hash:'',pathname:'/',search:''},history:{replaceState(){}},confirm:()=>true,
   $:element,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(storageBlocked)throw Error('QuotaExceeded');storage.set(k,String(v));},removeItem:k=>storage.delete(k)},
   document:{hidden:false,addEventListener:(name,fn)=>{events['document:'+name]=fn;},createElement:()=>({click(){}})},
   setTimeout:(fn,ms)=>{let id=setTimeout(()=>{timeouts.delete(id);fn()},ms);timeouts.add(id);return id;},clearTimeout:id=>{clearTimeout(id);timeouts.delete(id);},
   setInterval:(fn,ms)=>{let id=setInterval(fn,ms);intervals.add(id);return id;},clearInterval:id=>{clearInterval(id);intervals.delete(id);},
   tasks(){},readings(){},uRender(){},uFields(){},key(){return '2026-12-13';},
   uTypes:{electric:{price:[['price'],['base']]},gas:{price:[['price'],['base'],['factor'],['z']]},water:{price:[['price'],['base'],['sewer']]}}};
 c.window=c;c.addEventListener=(name,fn)=>{events[name]=fn;};
 c.save=()=>{try{c.localStorage.setItem('majaPoolV1',JSON.stringify(c.db));c.householdChanged?.();}catch{}};c.calculate=()=>c.save();
 c.fetch=async (url,options)=>{if(!c.navigator.onLine)throw TypeError('Network offline');return actualFetch?actualFetch(url,options):backend.fetch(url,options);};
 vm.createContext(c);vm.runInContext(source,c,{filename:sourcePath});
 return {context:c,e:element,storage,data:()=>clone(c.db),base:()=>JSON.parse(storage.get('householdSyncV1')||'null'),edit:fn=>{fn(c.db);c.save();},status:()=>element('syncMessage').textContent,
   offline:value=>{c.navigator.onLine=!value;if(!value)events.online?.();},storageBlocked:value=>{storageBlocked=value;},
   consent:enabled=>{element('syncConsent').checked=enabled;element('syncConsent').onchange();},
   login:async(email,password='long-test-password',consent=true)=>{element('syncEmail').value=email;element('syncPass').value=password;await element('syncLogin').onclick();assert.equal(element('syncAccount').hidden,false,'login failed: '+element('syncMessage').textContent);if(consent){element('syncConsent').checked=true;element('syncConsent').onchange();}},
   sync:async(button='syncNow',expected='Gemeinsame Daten abgeglichen.')=>{element('syncMessage').textContent='QA waiting';element(button).onclick();await until(()=>element('syncMessage').textContent.includes(expected));},
   close:()=>{for(const t of timeouts)clearTimeout(t);for(const t of intervals)clearInterval(t);}}
}
class Backend{
 constructor(){this.rows=new Map();this.calls=[];this.hold=null;this.failKey=null;}
 holdNext(predicate){let arrived,release;const a=new Promise(r=>arrived=r),b=new Promise(r=>release=r);this.hold={predicate,arrived,wait:b};return {arrived:a,release};}
 async fetch(url,options){
  const u=new URL(url),path=u.pathname,method=options.method||'GET',body=options.body?JSON.parse(options.body):null;this.calls.push({path,method,body});
  let result=null,status=200;
  if(options.signal?.aborted)throw new DOMException('Aborted','AbortError');
  if(this.hold?.predicate(method,path,body)){const h=this.hold;this.hold=null;h.arrived();await Promise.race([h.wait,new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))]);}
  if(options.signal?.aborted)throw new DOMException('Aborted','AbortError');
  if(path==='/auth/v1/token'){const name=(body.email||body.refresh_token||'qa').split('@')[0];result={user:{id:name,email:name+'@example.invalid'},access_token:'token-'+name,refresh_token:name,expires_in:3600};}
  else if(path==='/auth/v1/logout'){}
  else if(path==='/rest/v1/rpc/household_access')result=true;
  else if(path==='/rest/v1/household_records'){
   if(method==='GET')result=[...this.rows.values()].map(clone);
   else if(method==='POST'){
    const k=body.record_key;if(k===this.failKey){status=503;result={message:'Simulated unavailable'};}
    else if(this.rows.has(k)){status=409;result={message:'Duplicate'};}
    else{this.rows.set(k,clone(body));status=201;}
   }else if(method==='PATCH'){
    const k=u.searchParams.get('record_key').slice(3),revision=Number(u.searchParams.get('revision').slice(3)),row=this.rows.get(k);
    if(k===this.failKey){status=503;result={message:'Simulated unavailable'};}
    else if(row&&row.revision===revision){Object.assign(row,clone(body));result=[clone(row)];}else result=[];
   }
  }else throw Error('Unhandled request '+url);
  return new Response(JSON.stringify(result),{status,headers:{'Content-Type':'application/json'}});
 }
}
const results=[];
async function test(name,fn){const s=new Backend(),a=client(s),b=client(s);try{await a.login('qa-a@example.invalid');await b.login('qa-b@example.invalid');await fn(a,b,s);results.push({name,result:'PASS'});console.log('PASS',name);}finally{a.close();b.close();}}
if(process.argv[1]===new URL(import.meta.url).pathname){
await test('Two isolated clients merge independent tasks, readings and meter values',async(a,b,s)=>{a.edit(d=>{d.checks.first=true;d.utilities.electric.readings.push({date:'2026-12-10',value:100})});await a.sync();b.edit(d=>{d.checks.second=true;d.readings.push({date:'13.12.2026, 12:00:00',values:['pH 7,3']})});await b.sync();await a.sync();assert.deepEqual(a.data(),b.data());assert.equal(s.rows.size,4);});
await test('Concurrent edits require explicit local or remote resolution',async(a,b,s)=>{a.edit(d=>d.settings.price='30');await a.sync();await b.sync();a.edit(d=>d.settings.price='31');b.edit(d=>d.settings.price='32');await a.sync();await b.sync('syncNow','unterschiedliche Werte');assert.equal(b.data().settings.price,'32');assert.equal(s.rows.get('pool:price').value.data,'31');await b.sync('syncKeepLocal');await a.sync();assert.equal(a.data().settings.price,'32');a.edit(d=>d.settings.price='34');b.edit(d=>d.settings.price='33');await a.sync();await b.sync('syncNow','unterschiedliche Werte');await b.sync('syncKeepRemote');assert.equal(b.data().settings.price,'34');});
await test('Offline changes survive and merge after reconnection',async(a,b,s)=>{a.edit(d=>d.settings.price='30');await a.sync();await b.sync();b.offline(true);b.edit(d=>d.checks.offline=true);await b.sync('syncNow','Keine Internetverbindung');a.edit(d=>d.checks.online=true);await a.sync();b.offline(false);await b.sync();await a.sync();assert.deepEqual(a.data(),b.data());});
await test('An edit made during an in-flight write is sent automatically',async(a,b,s)=>{const h=s.holdNext((m,p,d)=>m==='POST'&&d?.record_key==='pool:price');a.edit(d=>d.settings.price='30');a.e('syncNow').onclick();await h.arrived;a.edit(d=>d.settings.price='35');h.release();await until(()=>s.rows.get('pool:price')?.value.data==='35');assert.equal(a.base().base['pool:price'].data,'35');});
await test('Opt-out cancels in-flight fetch and prevents later uploads',async(a,b,s)=>{const h=s.holdNext((m,p)=>m==='GET');a.edit(d=>d.checks.pending=true);a.e('syncNow').onclick();await h.arrived;a.consent(false);h.release();await delay(30);assert.equal(s.rows.size,0);assert(a.data().checks.pending);assert(a.status().includes('ausgeschaltet'));a.consent(true);await a.sync();assert.equal(s.rows.size,1);});
await test('Logout during sync preserves local data and cannot resurrect the session',async(a,b,s)=>{const h=s.holdNext((m,p)=>m==='GET');a.edit(d=>d.checks.pending=true);a.e('syncNow').onclick();await h.arrived;await a.e('syncLogout').onclick();h.release();await delay(30);assert(!a.storage.has('householdSessionV1'));assert.equal(s.rows.size,0);assert(a.status().includes('abgemeldet'));assert(a.data().checks.pending);});
await test('Partial failure preserves acknowledged baselines for subsequent remote edits',async(a,b,s)=>{s.failKey='check:second';a.edit(d=>{d.checks.first=true;d.checks.second=true});await a.sync('syncNow','nicht abgeschlossen');assert.equal(a.base().base['check:first'].data,true);s.rows.get('check:first').value={data:false};s.rows.get('check:first').revision=2;s.failKey=null;await a.sync();assert.equal(a.data().checks.first,false);assert.equal(s.rows.get('check:second').value.data,true);});
await test('Meter deletions and removed tariff fields propagate without resurrection',async(a,b,s)=>{a.edit(d=>{d.utilities.electric.readings=[{date:'2026-12-10',value:100}];d.utilities.electric.tariff={base:'10'}});await a.sync();await b.sync();a.edit(d=>{d.utilities.electric.readings=[];delete d.utilities.electric.tariff.base});await a.sync();await b.sync();assert.deepEqual(b.data().utilities.electric.readings,[]);assert.deepEqual(b.data().utilities.electric.tariff,{});assert(s.rows.get('meter:electric:2026-12-10').value.deleted);});
await test('CAS revision race preserves both edits and raises a conflict',async(a,b,s)=>{a.edit(d=>d.settings.price='30');await a.sync();await b.sync();const h=s.holdNext(m=>m==='PATCH');a.edit(d=>d.settings.price='31');a.e('syncNow').onclick();await h.arrived;b.edit(d=>d.settings.price='32');await b.sync();h.release();await until(()=>a.status().includes('unterschiedliche Werte'));assert.equal(a.data().settings.price,'31');assert.equal(s.rows.get('pool:price').value.data,'32');});
await test('Malformed remote data is ignored without corrupting local records',async(a,b,s)=>{s.rows.set('pool:price',{record_key:'pool:price',revision:1,value:{data:{bad:1}}});a.edit(d=>d.checks.safe=true);await a.sync('syncNow','übersprungen');assert.equal(a.data().settings.price,undefined);assert(s.rows.get('check:safe').value.data);});
await test('Consent is required before any household data is uploaded',async(a,b,s)=>{a.consent(false);a.edit(d=>d.checks.private=true);a.e('syncNow').onclick();await delay(1100);assert.equal(s.rows.size,0);assert(a.status().includes('Freigabe'));});
await test('Local storage errors are handled without breaking sync controls',async(a,b,s)=>{a.storageBlocked(true);a.edit(d=>d.checks.quota=true);await a.sync('syncNow','Speicherung ist eingeschränkt');assert(s.rows.get('check:quota').value.data);await a.e('syncLogout').onclick();assert(a.status().includes('abgemeldet'));});
}
