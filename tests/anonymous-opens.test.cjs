const assert=require('node:assert/strict');
const src=require('fs').readFileSync(require('path').join(__dirname,'../public/anonymous-opens.js'),'utf8');
function start({off=false,online=true,visibility='visible',origin='https://pool-maja.onrender.com',brokenStorage=false,ready='loading',prerender=false}={}){
 const nodes=Object.fromEntries(['anonymousCountSummary','anonymousCountToggle','anonymousCountStatus'].map(id=>[id,{textContent:'',disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=String(v)}}]));
 const events={},requests=[],map=new Map(off?[['household-anonymous-count-disabled','1']]:[]);
 const add=(target)=>(name,fn)=>{target[name]=fn};
 const doc={getElementById:id=>nodes[id],visibilityState:visibility,prerendering:prerender,readyState:ready,addEventListener:add(events)};
 const window={location:{origin},addEventListener:add(events)};
 const storage={getItem:k=>{if(brokenStorage)throw Error('disabled');return map.get(k)??null},setItem:(k,v)=>{if(brokenStorage)throw Error('disabled');map.set(k,v)},removeItem:k=>{if(brokenStorage)throw Error('disabled');map.delete(k)}};
 const nav={onLine:online};
 new Function('document','window','navigator','localStorage','fetch',src)(doc,window,nav,storage,(...args)=>{requests.push(args);return Promise.resolve({ok:true})});
 return{nodes,events,requests,map,doc,nav};
}
let a=start();a.events.load();assert.equal(a.requests.length,1);
 const [url,opt]=a.requests[0];assert(url.endsWith('/household-anonymous-open'));assert.equal(opt.method,'POST');assert.equal(opt.credentials,'omit');assert.equal(opt.referrerPolicy,'no-referrer');assert.equal(opt.body,undefined);assert.equal(opt.headers,undefined);
 a.events.visibilitychange();a.events.load();assert.equal(a.requests.length,1);
 a=start({visibility:'hidden'});a.events.load();assert.equal(a.requests.length,0);a.doc.visibilityState='visible';a.events.visibilitychange();assert.equal(a.requests.length,1);a.events.visibilitychange();assert.equal(a.requests.length,1);
 a=start({off:true});a.events.load();assert.equal(a.requests.length,0);a.nodes.anonymousCountToggle.onclick();assert.equal(a.map.size,0);a.events.visibilitychange();assert.equal(a.requests.length,0);
 a=start();a.nodes.anonymousCountToggle.onclick();assert.equal(a.map.get('household-anonymous-count-disabled'),'1');a.events.load();assert.equal(a.requests.length,0);
 a=start({online:false});a.events.load();a.nav.onLine=true;a.events.visibilitychange();assert.equal(a.requests.length,0);
 a=start({brokenStorage:true});a.events.load();assert.equal(a.requests.length,0);assert.equal(a.nodes.anonymousCountToggle.disabled,true);
 a=start({origin:'http://localhost:3000'});a.events.load();assert.equal(a.requests.length,0);
 a=start({prerender:true});a.events.load();assert.equal(a.requests.length,0);a.doc.prerendering=false;a.events.prerenderingchange();assert.equal(a.requests.length,1);
 a=start({ready:'complete'});assert.equal(a.requests.length,1);a.events.load();assert.equal(a.requests.length,1);
console.log('Anonymous opening count: privacy, online-only, one per document, opt-out and prerender tests passed.');
