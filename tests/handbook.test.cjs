const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const {parseHTML}=require('linkedom');
const repo=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(repo,'index.html'),'utf8');
const {window,document}=parseHTML(source);const local=new Map(),session=new Map(),calls={area:[],scroll:[],focus:[],fetch:[]};
const storage=store=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)});
// Linkedom supplies real parsed markup and events; browser-only form/dialog APIs are minimal adapters.
Object.defineProperty(window.HTMLInputElement.prototype,'validity',{get(){let v=this.value;const n=Number(v),type=this.type;let valid=true;if(this.hasAttribute('required')&&!v)valid=false;if(type==='number'&&v!==''){if(!Number.isFinite(n))valid=false;for(const [attr,compare]of[['min',(a,b)=>a>=b],['max',(a,b)=>a<=b]])if(this.hasAttribute(attr)&&!compare(n,Number(this.getAttribute(attr))))valid=false}return {valid}},configurable:true});
window.HTMLInputElement.prototype.reportValidity=function(){return this.validity.valid};
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{get(){return this.__testValue??this.querySelector('option[selected]')?.getAttribute('value')??this.querySelector('option')?.getAttribute('value')??''},set(v){this.__testValue=String(v)},configurable:true});
window.HTMLElement.prototype.scrollIntoView=function(){calls.scroll.push(this.id||this.tagName)};
window.HTMLElement.prototype.focus=function(){calls.focus.push(this.id||this.tagName)};
const dialog=document.getElementById('photoViewer');dialog.showModal=function(){this.open=true;this.setAttribute('open','')};dialog.close=function(){this.open=false;this.removeAttribute('open')};
const location={hash:'',href:'https://pool-maja.onrender.com/',origin:'https://pool-maja.onrender.com',reload(){}};
window.matchMedia=()=>({matches:true});window.scrollTo=()=>{};window.location=location;window.history={replaceState(){}};
const timers=[];const later=(fn,ms)=>{timers.push({fn,ms});return timers.length};
const sandbox={window,document,console,localStorage:storage(local),sessionStorage:storage(session),navigator:{onLine:true},location,history:window.history,URL,URLSearchParams,Blob,AbortController,TextEncoder,TextDecoder,Intl,Date,setTimeout:later,clearTimeout(){},setInterval:later,clearInterval(){},requestAnimationFrame:fn=>fn(),confirm:()=>true,addEventListener:window.addEventListener.bind(window),removeEventListener:window.removeEventListener.bind(window),fetch:async(...a)=>{calls.fetch.push(a);throw new Error('unexpected network in local DOM regression')}};
vm.createContext(sandbox);
const scripts=Array.from(document.querySelectorAll('script[src]')).map(el=>el.getAttribute('src'));
const loaded=[];
for(const src of scripts){const file=[path.join(repo,'public',src),path.join(repo,src)].find(f=>fs.existsSync(f));assert(file,'Missing local script '+src);vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:src});loaded.push(src)}
const $=id=>document.getElementById(id);const visible=el=>{for(let node=el;node;node=node.parentElement)if(node.hidden)return false;return true};
const click=(el,label)=>{assert(el,'missing '+(label||'click target'));assert(!el.disabled,'disabled '+(label||el.textContent));el.click()};
const button=(root,text)=>Array.from(root.querySelectorAll('button')).find(b=>b.textContent===text);
const ids=new Map();for(const el of document.querySelectorAll('[id]')){assert(!ids.has(el.id),'duplicate ID '+el.id);ids.set(el.id,el)}
const areas=Array.from(document.querySelectorAll('[id$="Area"]'));assert.equal(areas.length,10);assert.deepEqual(areas.filter(visible).map(x=>x.id),['homeArea']);
assert(visible($('startAssistant')));assert(visible($('syncPanel')));
for(const area of areas){assert(!area.parentElement.closest('[id$="Area"]'),'nested area '+area.id);assert(area.querySelector('section'),'empty area '+area.id)}
for(const [buttonId,areaName]of[['homePool','pool'],['homeHeat','heat'],['homeInternet','internet'],['homeSmart','smart'],['homeUtilities','utilities'],['homeSafety','safety'],['homeHelp','help'],['homeToday','home']]){
 click($(buttonId),buttonId);assert.deepEqual(areas.filter(visible).map(x=>x.id),[areaName+'Area'],buttonId+' visibility');assert.equal(document.querySelector('header h1').textContent,'Mein Zuhause');assert(visible($('primaryNavigation')));}
for(const el of document.querySelectorAll('[data-open-area]')){click(el);assert(visible($(el.dataset.openArea+'Area')))}
for(const el of document.querySelectorAll('[data-guide-jump]')){click(el);assert($(el.dataset.guideJump),'invalid guide target '+el.dataset.guideJump);assert(visible($(el.dataset.guideJump)))}
const searches={};for(const [query,targetArea,needle]of[['kein WLAN','internet','WLAN'],['E05','pool','Fehlercode'],['Urlaub','heat','Urlaub'],['kein warmes Wasser','heat','Warmwasser']]){
 click($('homeHelp'));$('manualSearch').value=query;$('manualSearch').dispatchEvent(new window.Event('input'));
 const results=Array.from($('manualResults').querySelectorAll('button'));assert(results.length,query+' has no results');searches[query]=results.map(b=>b.textContent);
 const found=results.find(b=>b.textContent.includes(needle));assert(found,query+' has no relevant result');click(found);assert(visible($(targetArea+'Area')),query+' opens wrong area');if(query==='E05')assert($('zodiacCodes').open);if(query==='Urlaub')assert($('heatTitle').textContent.includes('Urlaub'));
}
click($('startAssistant'));click(button($('assistantBody'),'Heizung / Warmwasser ›'));click(button($('assistantBody'),'Räume bleiben kalt ›'));click(button($('assistantBody'),'Sommerbetrieb ›'));assert($('assistantBody').textContent.includes('Sommerbetrieb verstehen'));click(button($('assistantBody'),'Passende Anleitung öffnen ›'));assert(visible($('heatArea')));click(button($('heatArea'),'‹ Zur Fehlersuche zurück'));assert(visible($('helpArea')));assert($('assistantBody').textContent.includes('Sommerbetrieb verstehen'));click(button($('assistantBody'),'Noch nicht, weiter prüfen'));assert($('assistantBody').textContent.includes('Gewünschte Temperatur prüfen'));click(button($('assistantBody'),'Ja, funktioniert wieder'));assert($('assistantBody').textContent.includes('Das funktioniert wieder'));click($('assistantBack'));assert($('assistantBody').textContent.includes('Gewünschte Temperatur prüfen'));
const photos=Array.from(document.querySelectorAll('.manual-picture'));assert(photos.length>=9);for(const figure of photos){const img=figure.querySelector('img'),zoom=figure.querySelector('.photo-button');assert(img.alt);assert(!img.src.startsWith('http'),'photo not local '+img.src);assert(fs.existsSync(path.join(repo,'public',img.getAttribute('src'))),'photo file missing '+img.src);click(zoom);assert(dialog.open);assert.equal($('photoLarge').src,img.src);assert.equal($('photoLarge').alt,img.alt);assert($('photoCaption').textContent.length>0);click($('photoClose'));assert(!dialog.open)}
let stepped=0;for(const launch of document.querySelectorAll('.steps-launch')){const detail=launch.closest('details');detail.open=true;const list=Array.from(detail.children).find(e=>e.tagName==='OL'),reader=detail.querySelector('.step-reader');click(launch);assert(!reader.hidden);assert(list.hidden);assert.equal(launch.getAttribute('aria-expanded'),'true');const count=list.children.length;for(let i=0;i<count;i++){assert(reader.querySelector('p').textContent===list.children[i].textContent.trim());const next=button(reader,i===count-1?'Fertig':'Weiter');click(next)}assert(reader.textContent.includes('Alle Schritte angesehen.'));assert(button(reader,'Weitere Hilfe im Haushaltsassistenten'));click(launch);assert(reader.hidden);assert(!list.hidden);stepped++}
assert(stepped>=15);
const assistantFile=[path.join(repo,'public/household-assistant.js'),path.join(repo,'household-assistant.js')].find(f=>fs.existsSync(f));
const assistantSource=fs.readFileSync(assistantFile,'utf8');const extracted={};vm.runInNewContext(assistantSource.split("const root=$('assistantBody');")[0]+"globalThis.trees=trees;globalThis.nextChecks=nextChecks;})();",extracted);
const pending=[['start',[]]],paths=new Map();while(pending.length){const [id,path]=pending.shift();if(paths.has(id))continue;paths.set(id,path);const node=extracted.trees[id];assert(node,'broken graph '+id);for(const option of node.options||[])pending.push([option.next,[...path,option.label+' ›']]);if(extracted.nextChecks[id])pending.push([extracted.nextChecks[id],[...path,'Noch nicht, weiter prüfen']])}
let allManualReturns=0,allOutcomes=0;
for(const [id,path]of paths){click($('assistantReset'));for(const label of path)click(button($('assistantBody'),label),id+' / '+label);const node=extracted.trees[id];assert($('assistantBody').textContent.includes(node.title),id+' title');assert.equal($('assistantBody').classList.contains('urgent'),!!node.urgent,id+' urgency');if(node.options)continue;
if(node.areaName){click(button($('assistantBody'),'Passende Anleitung öffnen ›'));assert(visible($(node.areaName+'Area')),id+' guide area');if(node.target&&node.areaName!=='heat'){let target=$(node.target)||Array.from($(node.areaName+'Area').querySelectorAll('details')).find(d=>d.querySelector('summary')?.textContent.trim()===node.target);assert(target,id+' missing actual target '+node.target);assert(visible(target),id+' target hidden');if(target.tagName==='DETAILS')assert(target.open,id+' detail closed')}click(button($(node.areaName+'Area'),'‹ Zur Fehlersuche zurück'));assert(visible($('helpArea')));assert($('assistantBody').textContent.includes(node.title),id+' state lost on return');allManualReturns++}
if(!node.urgent){click(button($('assistantBody'),'Ja, funktioniert wieder'));assert($('assistantBody').textContent.includes('Das funktioniert wieder'));click($('assistantBack'));assert($('assistantBody').textContent.includes(node.title));const next=extracted.nextChecks[id];click(button($('assistantBody'),next?'Noch nicht, weiter prüfen':'Problem besteht weiter'));assert($('assistantBody').textContent.includes(next?extracted.trees[next].title:'Für die weitere Hilfe'));allOutcomes++}else{assert(!button($('assistantBody'),'Ja, funktioniert wieder'));click($('assistantBack'));assert(!$('assistantBody').classList.contains('urgent'))}}
for(const src of scripts){const file=[path.join(repo,'public',src),path.join(repo,src)].find(f=>fs.existsSync(f));const text=fs.readFileSync(file,'utf8');for(const match of text.matchAll(/\$\('([^']+)'\)/g))assert($(match[1]),src+' missing static DOM reference '+match[1])}
const heatNames=vm.runInContext('Object.keys(heatGuide)',sandbox);for(const element of document.querySelectorAll('[data-heat]'))assert(heatNames.includes(element.dataset.heat),'unknown heating action '+element.dataset.heat);
assert.equal(calls.fetch.length,0);
const result={status:'passed',parsedHTML:true,executedScripts:loaded,areaContainers:areas.length,navigationButtons:8,searches,assistant:{nodes:paths.size,manualReturns:allManualReturns,outcomeFlows:allOutcomes,urgentReset:true},localPhotosAndZoom:photos.length,stepReaders:stepped,uniqueIDs:ids.size,networkCalls:calls.fetch.length,limit:'Linkedom with form/dialog/browser API stubs; no visual layout or real browser network checks'};
console.log(JSON.stringify(result,null,2));

assert.ok(!/velux|shuttersArea|homeShutters|rol[l]l[aä]den/i.test(source), 'Removed VELUX must not appear in the HTML');

// The confirmed salt system display simulation is entirely local.
for(const [attribute,display,explain,count] of [['data-salt','saltDisplay','saltExplain',10]]){
 const controls=Array.from(document.querySelectorAll('['+attribute+']'));assert.equal(controls.length,count);for(const control of controls){click(control);assert($(display).textContent.length>0);assert($(explain).textContent.length>20);assert.equal(control.getAttribute('aria-pressed'),'true');assert.equal(controls.filter(el=>el.getAttribute('aria-pressed')==='true').length,1)}
}
for(const id of ['guidePH','guideSeason','saltCodes','phAlarm','springStart','winterActive'])assert($(id),'Missing pool guide '+id);
assert.equal(document.querySelectorAll('a[href^="http"]').length,0,'External manuals must not be linked');


function areaTestHome(){click($('homeToday'));assert(visible($('homeArea')));}
// Daily overview regression checks: shared task keys, missing data, partial readings, planner and hotspots.
areaTestHome();
assert($('todayTasks').querySelectorAll('input[type="checkbox"]').length>0,'Missing daily tasks');
const countBefore=$('todayCount').textContent;
const todayCheckbox=$('todayTasks').querySelector('input[type="checkbox"]');
todayCheckbox.checked=true;todayCheckbox.onchange();
assert.notEqual($('todayCount').textContent,countBefore,'Today task count must update');
assert(vm.runInContext('Object.values(db.checks).some(v=>v===true)',sandbox),'Today task must update existing shared checks');
vm.runInContext("db.readings=[];window.refreshHouseholdDashboard()",sandbox);
assert.equal($('todayWater').querySelectorAll('.water-tile.empty').length,3,'No invented measurements');
vm.runInContext("db.readings=[{date:'13.12.2026, 12:00:00',values:['pH 7,3','Chlor 0,7 mg/l']},{date:'12.12.2026, 10:30:00',values:['pH 7,1','Salz 4 g/l']}];window.refreshHouseholdDashboard()",sandbox);
assert.equal($('todayWater').querySelectorAll('.water-tile.ok').length,2);
assert.equal($('todayWater').querySelectorAll('.water-tile.out').length,1);
assert($('waterChart').querySelector('svg'),'A trend must appear with two dated pH readings');
click($('todayMaintenanceOpen'));
assert(visible($('poolArea')));
$('maintenanceType').value='filter';$('maintenanceDate').value='2026-12-13';$('maintenanceRepeat').value='7';$('maintenanceNote').value='Test';
click($('maintenanceSave'));
assert.equal(vm.runInContext('db.maintenance.entries.length',sandbox),1);
const plannerCard=$('maintenanceList').querySelector('.maintenance-entry');
click(button(plannerCard,'Erledigt'));
assert.equal(vm.runInContext('db.maintenance.history.length',sandbox),1);
assert.equal(vm.runInContext('db.maintenance.entries.length',sandbox),1,'Recurring appointment must remain');
assert.equal(vm.runInContext('db.maintenance.entries[0].date',sandbox),vm.runInContext("key(new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()+7))",sandbox));
const points=Array.from(document.querySelectorAll('.hotspot-point'));
assert.equal(points.length,27);
for(const point of points){point.closest('details').open=true;click(point);assert.equal(point.getAttribute('aria-pressed'),'true');assert(point.closest('details').querySelector('.hotspot-info p').textContent.length>10)}
assert.equal(calls.fetch.length,0,'New dashboard remains local');

// Apple Home is the main entry point; all cross-area guide links must resolve.
for(const id of ['guideAppleHome','homeControl','homeRooms','homeScenes','homeSiriControl','homeHub','homeAccess','lightAppleHome','homeCameraGuide','homeCameraLive','homeCameraNotifications'])assert($(id),'Missing Home guide '+id);
click($('homeSmart'));assert(visible($('guideAppleHome')));
assert.equal($('homeSmart').querySelector('strong').textContent,'Smart Home');
for(const jump of $('guideAppleHome').querySelectorAll('[data-guide-jump]')){click(jump);assert(visible($(jump.dataset.guideJump)),'Apple Home guide navigation');}

// The same eight tiles stay above every content panel; Smart Home subnavigation changes only its content.
for(const id of ['homeTab','poolTab','heatTab','homeLight','homeCamera','sectionNav','backHome','backSmart'])assert(!$(id),'Legacy navigation remains: '+id);
areaTestHome();assert.equal($('primaryNavigation').querySelectorAll('.home-tile').length,8);
assert.equal($('primaryNavigation').querySelectorAll('[aria-pressed="true"]').length,1);
assert.equal($('homeToday').getAttribute('aria-pressed'),'true');
for(const area of areas)assert(!$('primaryNavigation').closest('[id$="Area"]'),'Tile menu must be outside changing content');
click($('homeSmart'));assert(visible($('smartHub')));assert(visible($('guideAppleHome')));assert(!visible($('guideHomePod')));
for(const [part,id] of [['light','lightAppleHome'],['camera','homeCameraGuide'],['pod','guideHomePod'],['home','guideAppleHome']]){
 const control=$('smartHub').querySelector('[data-smart-part="'+part+'"]');click(control);
 assert(visible($(id)),part+' content');assert(visible($('primaryNavigation')));assert(visible($('smartHub')));assert.equal($('homeSmart').getAttribute('aria-pressed'),'true');assert.equal(control.getAttribute('aria-pressed'),'true');
}
click($('homeHeat'));assert(visible($('heatArea')));assert(!visible($('smartHub')));assert(visible($('primaryNavigation')));
click($('homeToday'));assert(visible($('todayPanel')));assert.equal($('homeToday').getAttribute('aria-pressed'),'true');
