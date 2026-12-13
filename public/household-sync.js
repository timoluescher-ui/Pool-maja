(function () {
'use strict';
const url='https://iugdjbczrxwdahpcynnb.supabase.co',api='sb_publishable_Cr9t17QrBQFsi-G9vUfPcw_XvejEyN2',sessionKey='householdSessionV1',stateKey='householdSyncV1';
let session=null,state=null,busy=false,timer=null,conflict=false;
let generation=0,controller=null,pending=false,applying=false,storageFailed=false;
const msg=text=>{$('syncMessage').textContent=text;};
const get=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{storageFailed=true;return false;}}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const waterKey=x=>'water:'+JSON.stringify([x.date,x.values]);
let invite=new URLSearchParams(location.hash.slice(1)).get('invite');
if(invite){history.replaceState(null,'',location.pathname+location.search);$('inviteBox').hidden=false;$('loginBox').hidden=true;$('syncPanel').scrollIntoView();}
function show(){const signed=!!session;$('syncAccount').hidden=!signed;$('loginBox').hidden=signed||!!invite;$('syncIdentity').textContent=signed?'Angemeldet: '+session.user.email:'';$('syncConsent').checked=!!state?.enabled;$('syncConflict').hidden=!conflict;}
async function request(path,method='GET',body,token,extra={},signal){
 const abort=new AbortController(),cancel=()=>abort.abort();
 if(signal?.aborted)abort.abort();signal?.addEventListener('abort',cancel,{once:true});
 const timeout=setTimeout(cancel,15000);
 try{
  const res=await fetch(url+path,{method,signal:abort.signal,headers:{apikey:api,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...extra},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store'});
  const raw=await res.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{throw Error('Ungültige Serverantwort.');}
  if(!res.ok){const e=Error(data?.msg||data?.message||data?.error_description||data?.error||'Verbindung fehlgeschlagen.');e.status=res.status;throw e;}return data;
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel);}
}
function setSession(next){
 if(!next?.user?.id||!next.access_token||!next.refresh_token)throw Error('Anmeldung ungültig.');
 session={...next,expires_at:next.expires_at||Math.floor(Date.now()/1000)+next.expires_in};
 const old=state?.uid===next.user.id?state:get(stateKey);state=old?.uid===next.user.id?old:{uid:next.user.id,enabled:false,base:{}};
 if(!state.base||typeof state.base!=='object'||Array.isArray(state.base))state.base={};
 put(sessionKey,session);put(stateKey,state);show();
}
async function token(signal,run){
 if(!session)throw Error('Bitte anmelden.');
 if(!Number.isFinite(session.expires_at)||session.expires_at<Date.now()/1000+90){
  const next=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token},undefined,{},signal);
  if(run!==generation||!session)throw Error('Abgleich beendet.');setSession(next);
 }return session.access_token;
}
async function login(email,password){
 const next=await request('/auth/v1/token?grant_type=password','POST',{email,password});
 if(await request('/rest/v1/rpc/household_access','POST',{},next.access_token)!==true)throw Error('Dieser Zugang ist nicht freigeschaltet.');
 generation++;setSession(next);invite=null;$('inviteBox').hidden=true;$('syncPass').value='';$('invitePass').value='';show();
 msg(storageFailed?'Angemeldet. Die Anmeldung kann auf diesem Gerät nicht dauerhaft gespeichert werden.':state.enabled?'Angemeldet. Der Abgleich startet.':'Angemeldet. Bitte Freigabe für gemeinsame Daten bestätigen.');
}
$('syncLogin').onclick=async()=>{if(busy)return;busy=true;$('syncLogin').disabled=true;try{await login($('syncEmail').value.trim(),$('syncPass').value);}catch{msg('Anmeldung fehlgeschlagen. Bitte Zugangsdaten und Internetverbindung prüfen.');}finally{busy=false;$('syncLogin').disabled=false;if(state?.enabled)schedule();}};
$('inviteCreate').onclick=async()=>{
 if(busy)return;const password=$('invitePass').value;
 if(password.length<12||new TextEncoder().encode(password).length>72){msg('Bitte mindestens 12 Zeichen verwenden. Bei vielen Umlauten oder Sonderzeichen ein kürzeres Passwort wählen (höchstens 72 UTF-8-Bytes).');return;}
 busy=true;$('inviteCreate').disabled=true;
 try{const result=await request('/functions/v1/household-invite','POST',{token:invite,password});$('syncEmail').value=result.email;invite=null;$('inviteBox').hidden=true;$('loginBox').hidden=false;await login(result.email,password);}
 catch(e){msg('Einrichtung nicht abgeschlossen. '+e.message);}
 finally{busy=false;$('inviteCreate').disabled=false;if(state?.enabled)schedule();}
};
function snapshot(){
 const o=Object.create(null);
 for(const [k,v]of Object.entries(db.checks||{}))o['check:'+k]={data:!!v};
 for(const x of db.readings||[]){const k=waterKey(x);if(k.length<=200)o[k]={data:copy(x)};}
 for(const kind of ['electric','gas','water']){const u=db.utilities?.[kind]||{};for(const x of u.readings||[])o['meter:'+kind+':'+x.date]={data:x.value};for(const [k,v]of Object.entries(u.tariff||{}))o['tariff:'+kind+':'+k]={data:v};}
 if(db.settings.price!=null)o['pool:price']={data:db.settings.price};return o;
}
function valid(k,v){
 if(typeof k!=='string'||k.length>200||!v||typeof v!=='object')return false;
 const d=v.data,del=v.deleted===true;
 if(k.startsWith('check:'))return !del&&typeof d==='boolean'&&k.length>6;
 if(k.startsWith('water:'))return !del&&d&&typeof d.date==='string'&&Array.isArray(d.values)&&d.values.length<=3&&d.values.every(x=>typeof x==='string')&&waterKey(d)===k;
 if(k==='pool:price')return !del&&(typeof d==='string'||typeof d==='number')&&d!==''&&Number.isFinite(Number(d))&&Number(d)>=0;
 const [type,kind,field,extra]=k.split(':');if(!['electric','gas','water'].includes(kind)||extra)return false;
 if(type==='meter')return /^\d{4}-\d{2}-\d{2}$/.test(field)&&(del||typeof d==='number'&&Number.isFinite(d)&&d>=0);
 if(type==='tariff')return uTypes[kind].price.some(x=>x[0]===field)&&(del||(typeof d==='number'||typeof d==='string')&&(d===''||Number.isFinite(Number(d))&&Number(d)>=0));
 return false;
}
function apply(k,v){
 const d=v.data,del=v.deleted===true;
 if(k.startsWith('check:')){db.checks[k.slice(6)]=d;return;}
 if(k.startsWith('water:')){
  if(!db.readings.some(x=>waterKey(x)===k)){
   db.readings.push(copy(d));const parse=s=>{const m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}),?\s*(.*)$/);return m?Date.parse(m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')+'T'+m[4])||0:0;};
   db.readings.sort((a,b)=>parse(b.date)-parse(a.date));db.readings=db.readings.slice(0,100);
  }return;
 }
 if(k==='pool:price'){db.settings.price=String(d);$('price').value=d;return;}
 const [type,kind,field]=k.split(':'),u=db.utilities[kind];
 if(type==='meter'){u.readings=u.readings.filter(x=>x.date!==field);if(!del)u.readings.push({date:field,value:d});u.readings.sort((a,b)=>a.date.localeCompare(b.date));}
 else if(del)delete u.tariff[field];else u.tariff[field]=d;
}
async function readAll(t,signal){const rows=[];for(let start=0;;start+=500){const part=await request('/rest/v1/household_records?select=record_key,value,revision&order=record_key.asc&offset='+start+'&limit=500','GET',undefined,t,{},signal);if(!Array.isArray(part))throw Error('Ungültige Serverantwort.');rows.push(...part);if(part.length<500)return rows;}}
async function writeOne(t,k,v,r,signal){
 if(r){const result=await request('/rest/v1/household_records?record_key=eq.'+encodeURIComponent(k)+'&revision=eq.'+r.revision,'PATCH',{value:v,revision:r.revision+1},t,{Prefer:'return=representation'},signal);if(!Array.isArray(result)||result.length!==1){const e=Error('Zeitgleiche Änderung.');e.race=true;throw e;}}
 else{try{await request('/rest/v1/household_records','POST',{record_key:k,value:v,revision:1},t,{Prefer:'return=minimal'},signal);}catch(e){if(e.status===409)e.race=true;throw e;}}
}
function schedule(){clearTimeout(timer);if(!session||!state?.enabled||conflict)return;if(busy){pending=true;return;}timer=setTimeout(()=>sync(),1000);}
window.householdChanged=()=>{if(!applying)schedule();};
function stop(){generation++;clearTimeout(timer);pending=false;controller?.abort();}
function refreshView(){applying=true;try{save();tasks();readings();uRender();if(!$('uTariff').open)uFields();calculate();}finally{applying=false;}}
async function sync(choice){
 if(busy){pending=true;return;}if(!session||!state?.enabled||conflict&&!choice)return;
 busy=true;pending=false;clearTimeout(timer);const run=generation,uid=session.user.id,abort=new AbortController();controller=abort;
 const active=()=>run===generation&&session?.user.id===uid&&state?.enabled;let changed=false;
 msg('Daten werden abgeglichen …');
 try{
  const t=await token(abort.signal,run);if(!active())return;
  if(await request('/rest/v1/rpc/household_access','POST',{},t,{},abort.signal)!==true)throw Error('Zugang nicht freigeschaltet.');if(!active())return;
  const rows=await readAll(t,abort.signal);if(!active())return;
  const remote=new Map(),invalid=new Set();for(const r of rows){if(valid(r.record_key,r.value)&&Number.isSafeInteger(r.revision)&&r.revision>=1)remote.set(r.record_key,r);else invalid.add(r.record_key);}
  const base=state.base||{},local=snapshot(),keys=new Set([...Object.keys(local),...Object.keys(base),...remote.keys()]);let clashes=0;
  for(const k of keys){
   if(!active())return;if(invalid.has(k))continue;
   const l=local[k],b=base[k],r=remote.get(k),rv=r?.value;let lv=l;
   if(lv===undefined&&b!==undefined&&/^(meter|tariff):/.test(k))lv={deleted:true};
   if(lv===undefined&&k.startsWith('water:')){if(rv){apply(k,rv);base[k]=copy(rv);changed=true;}continue;}
   if(lv!==undefined&&!valid(k,lv))continue;
   const lc=lv!==undefined&&!equal(lv,b),rc=rv!==undefined&&!equal(rv,b);
   if(lc&&rc&&!equal(lv,rv)){
    if(!choice){clashes++;continue;}
    if(choice==='remote'){if(equal(snapshot()[k],l)){apply(k,rv);base[k]=copy(rv);changed=true;}else pending=true;continue;}
   }
   if(lc&&(!rc||choice==='local')&&!equal(lv,rv)){
    await writeOne(t,k,lv,r,abort.signal);if(!active())return;base[k]=copy(lv);if(!equal(snapshot()[k],l))pending=true;
   }else if(rv!==undefined){
    if(equal(snapshot()[k],l)){if(!equal(l,rv)){apply(k,rv);changed=true;}base[k]=copy(rv);}else pending=true;
   }else if(lv!==undefined)base[k]=copy(lv);
   // Save each acknowledged baseline, including when a later request fails.
   state.base=base;put(stateKey,state);
  }
  state.base=base;put(stateKey,state);conflict=clashes>0;show();
  msg(conflict?clashes+' unterschiedliche Werte. Bitte Auswahl treffen.':storageFailed?'Abgeglichen. Die lokale Speicherung ist eingeschränkt. Bitte eine Sicherung herunterladen.':invalid.size?'Abgeglichen. Nicht lesbare gemeinsame Einträge wurden übersprungen.':'Gemeinsame Daten abgeglichen.');
 }catch(e){if(active()){if(e.race){pending=true;msg('Zeitgleiche Änderung erkannt. Die Werte werden erneut geprüft.');}else msg('Abgleich nicht abgeschlossen. Lokale Daten bleiben erhalten. '+(navigator.onLine?'Bitte erneut versuchen.':'Keine Internetverbindung.'));}}
 finally{if(changed)refreshView();if(controller===abort)controller=null;busy=false;if(pending&&session&&state?.enabled&&!conflict)schedule();}
}
$('syncConsent').onchange=()=>{if(!state)return;stop();state.enabled=$('syncConsent').checked;put(stateKey,state);conflict=false;show();if(state.enabled){msg('Freigabe erteilt.');schedule();}else msg('Synchronisierung ausgeschaltet. Bereits übertragene Daten bleiben im Haushalt gespeichert.');};
$('syncNow').onclick=()=>{if(!state?.enabled){msg('Bitte zuerst die Freigabe bestätigen.');return;}sync();};
$('syncKeepLocal').onclick=()=>{if(confirm('Bei unterschiedlichen Werten deine lokalen Werte verwenden?'))sync('local');};
$('syncKeepRemote').onclick=()=>{if(confirm('Bei unterschiedlichen Werten die gemeinsamen Werte verwenden?'))sync('remote');};
$('syncLogout').onclick=async()=>{
 const t=session?.access_token;stop();session=null;state=null;conflict=false;try{localStorage.removeItem(sessionKey);}catch{storageFailed=true;}show();msg('Auf diesem Gerät abgemeldet. Lokale Daten bleiben erhalten.');
 if(t){try{await request('/auth/v1/logout','POST',{},t);}catch{}}
};
$('syncBackup').onclick=()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='zu-hause-sicherung-'+key(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
if(!invite){session=get(sessionKey);state=get(stateKey);if(!session?.user?.id||!session.access_token||!session.refresh_token||state?.uid!==session.user.id){session=null;state=null;}if(state&&(!state.base||typeof state.base!=='object'||Array.isArray(state.base)))state.base={};show();if(session&&state?.enabled)schedule();}
window.addEventListener('online',schedule);document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
window.addEventListener('storage',e=>{if(e.key===sessionKey&&!e.newValue){stop();session=null;state=null;conflict=false;show();msg('In einem anderen Fenster abgemeldet. Lokale Daten bleiben erhalten.');}});
setInterval(()=>{if(!document.hidden&&state?.enabled&&!conflict)sync();},30000);
})();
