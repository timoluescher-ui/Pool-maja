(function(){
'use strict';
const url='https://iugdjbczrxwdahpcynnb.supabase.co', api='sb_publishable_Cr9t17QrBQFsi-G9vUfPcw_XvejEyN2', sessionKey='householdSessionV1', stateKey='householdSyncV1';
let session=null,state=null,busy=false,timer=null,conflict=false;
const msg=t=>$('syncMessage').textContent=t;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let invite=new URLSearchParams(location.hash.slice(1)).get('invite');
if(invite){history.replaceState(null,'',location.pathname+location.search);$('inviteBox').hidden=false;$('loginBox').hidden=true;$('syncPanel').scrollIntoView()}
function show(){const signed=!!session;$('syncAccount').hidden=!signed;$('loginBox').hidden=signed||!!invite;$('syncIdentity').textContent=signed?'Angemeldet: '+session.user.email:'';$('syncConsent').checked=!!state?.enabled;$('syncConflict').hidden=!conflict}
async function request(path,method='GET',body,token,extra={}){
 const res=await fetch(url+path,{method,headers:{apikey:api,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...extra},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store'});
 const raw=await res.text();let data=null;try{data=raw?JSON.parse(raw):null}catch{}
 if(!res.ok){const e=new Error(data?.msg||data?.message||data?.error_description||data?.error||'Verbindung fehlgeschlagen');e.status=res.status;throw e}return data;
}
function setSession(s){session={...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in};put(sessionKey,session);const old=get(stateKey);state=old?.uid===s.user.id?old:{uid:s.user.id,enabled:false,base:{}};put(stateKey,state);show()}
async function token(){if(!session)throw Error('Bitte anmelden.');if(session.expires_at<Date.now()/1000+90){let s=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token});setSession(s)}return session.access_token}
async function login(email,password){const s=await request('/auth/v1/token?grant_type=password','POST',{email,password});const ok=await request('/rest/v1/rpc/household_access','POST',{},s.access_token);if(ok!==true)throw Error('Dieser Zugang ist nicht freigeschaltet.');setSession(s);invite=null;$('inviteBox').hidden=true;$('syncPass').value='';$('invitePass').value='';show();msg('Angemeldet. Bitte Freigabe für gemeinsame Daten bestätigen.')}
$('syncLogin').onclick=async()=>{if(busy)return;busy=true;$('syncLogin').disabled=true;try{await login($('syncEmail').value.trim(),$('syncPass').value)}catch{msg('Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.')}finally{busy=false;$('syncLogin').disabled=false;if(state?.enabled)schedule()}};
$('inviteCreate').onclick=async()=>{if(busy)return;const p=$('invitePass').value;if(p.length<12){msg('Bitte mindestens 12 Zeichen verwenden.');return}busy=true;$('inviteCreate').disabled=true;try{const result=await request('/functions/v1/household-invite','POST',{token:invite,password:p});$('syncEmail').value=result.email;invite=null;$('inviteBox').hidden=true;$('loginBox').hidden=false;await login(result.email,p)}catch(e){msg('Einrichtung nicht abgeschlossen. '+e.message)}finally{busy=false;$('inviteCreate').disabled=false;if(state?.enabled)schedule()}};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const waterKey=x=>'water:'+JSON.stringify([x.date,x.values]);
function snapshot(){const o={};for(const [k,v] of Object.entries(db.checks||{}))o['check:'+k]={data:!!v};for(const x of db.readings||[]){const k=waterKey(x);if(k.length<=200)o[k]={data:x}}for(const kind of ['electric','gas','water']){const u=db.utilities[kind];for(const x of u.readings)o['meter:'+kind+':'+x.date]={data:x.value};for(const [k,v] of Object.entries(u.tariff))o['tariff:'+kind+':'+k]={data:v}}if(db.settings.price!=null)o['pool:price']={data:db.settings.price};return o}
function apply(k,v){const d=v?.data,del=v?.deleted===true;if(k.startsWith('check:')){if(!del&&typeof d==='boolean')db.checks[k.slice(6)]=d;return}
if(k.startsWith('water:')){if(!del&&d&&typeof d.date==='string'&&Array.isArray(d.values)&&d.values.every(x=>typeof x==='string')&&waterKey(d)===k&&!db.readings.some(x=>waterKey(x)===k)){db.readings.push(d);const parse=s=>{const m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}),?\s*(.*)$/);return m?Date.parse(m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')+'T'+m[4]):0};db.readings.sort((a,b)=>(parse(b.date)||0)-(parse(a.date)||0));db.readings=db.readings.slice(0,100)}return}
if(k==='pool:price'){if(!del&&(typeof d==='string'||typeof d==='number')&&Number.isFinite(Number(d))&&Number(d)>=0){db.settings.price=String(d);$('price').value=d}return}
const [type,kind,field]=k.split(':');if(!['electric','gas','water'].includes(kind))return;const u=db.utilities[kind];if(type==='meter'&&/^\d{4}-\d{2}-\d{2}$/.test(field)){if(del||typeof d==='number'&&Number.isFinite(d)&&d>=0){u.readings=u.readings.filter(x=>x.date!==field);if(!del)u.readings.push({date:field,value:d});u.readings.sort((a,b)=>a.date.localeCompare(b.date))}}else if(type==='tariff'&&uTypes[kind].price.some(x=>x[0]===field)){if(del)delete u.tariff[field];else if((typeof d==='number'||typeof d==='string')&&(d===''||Number.isFinite(Number(d))&&Number(d)>=0))u.tariff[field]=d}}
async function readAll(t){const rows=[];for(let start=0;;start+=500){const part=await request('/rest/v1/household_records?select=record_key,value,revision&order=record_key.asc&offset='+start+'&limit=500','GET',undefined,t);rows.push(...part);if(part.length<500)return rows}}
async function writeOne(t,k,v,r){const body={record_key:k,value:v,revision:r?r.revision+1:1};if(r){const result=await request('/rest/v1/household_records?record_key=eq.'+encodeURIComponent(k)+'&revision=eq.'+r.revision,'PATCH',{value:v,revision:body.revision},t,{Prefer:'return=representation'});if(result.length!==1)throw Error('Zeitgleiche Änderung. Bitte erneut abgleichen.')}else await request('/rest/v1/household_records','POST',body,t,{Prefer:'return=minimal'});}
function schedule(){clearTimeout(timer);if(session&&state?.enabled&&!conflict)timer=setTimeout(()=>sync(),1000)}
window.householdChanged=()=>{if(!busy)schedule()};
async function sync(choice){if(busy||!session||!state?.enabled||conflict&&!choice)return;busy=true;msg('Daten werden abgeglichen …');try{
 const t=await token();if(await request('/rest/v1/rpc/household_access','POST',{},t)!==true)throw Error('Zugang nicht freigeschaltet.');
 const rows=await readAll(t),remote=new Map(rows.map(r=>[r.record_key,r])),base=state.base||{},local=snapshot(),keys=new Set([...Object.keys(local),...Object.keys(base),...remote.keys()]);let clashes=0,changed=false;
 for(const k of keys){if(!state.enabled||!session)break;const l=local[k],b=base[k],r=remote.get(k),rv=r?.value;let lv=l;
 if(lv===undefined&&b!==undefined&&k.startsWith('meter:'))lv={deleted:true};
 if(lv===undefined&&k.startsWith('water:')){if(rv){apply(k,rv);base[k]=rv;changed=true}continue}
 const lc=lv!==undefined&&!equal(lv,b),rc=rv!==undefined&&!equal(rv,b);
 if(lc&&rc&&!equal(lv,rv)){if(!choice){clashes++;continue}if(choice==='remote'){if(equal(snapshot()[k],l)){apply(k,rv);base[k]=rv;changed=true}continue}}
 if(lc&&(!rc||choice==='local')&&!equal(lv,rv)){await writeOne(t,k,lv,r);base[k]=lv;changed=true}
 else if(rv!==undefined){if(equal(snapshot()[k],l)){apply(k,rv);base[k]=rv;changed=true}}
 else if(lv!==undefined)base[k]=lv;
 }
 state.base=base;put(stateKey,state);if(changed){save();tasks();readings();uRender();if(!$('uTariff').open)uFields();calculate()}
 conflict=clashes>0;show();msg(conflict?clashes+' unterschiedliche Werte. Bitte Auswahl treffen.':'Gemeinsame Daten abgeglichen.');
 }catch(e){msg('Abgleich nicht abgeschlossen. Lokale Daten bleiben erhalten. '+(navigator.onLine?'Bitte erneut versuchen.':'Keine Internetverbindung.'))}finally{busy=false}}
$('syncConsent').onchange=()=>{if(!state)return;state.enabled=$('syncConsent').checked;put(stateKey,state);conflict=false;show();if(state.enabled){msg('Freigabe erteilt.');schedule()}else msg('Synchronisierung ausgeschaltet. Bereits geteilte Daten bleiben im Haushalt gespeichert.')};
$('syncNow').onclick=()=>{if(!state?.enabled){msg('Bitte zuerst die Freigabe bestätigen.');return}sync()};$('syncKeepLocal').onclick=()=>{if(confirm('Bei unterschiedlichen Werten deine lokalen Werte verwenden?'))sync('local')};$('syncKeepRemote').onclick=()=>{if(confirm('Bei unterschiedlichen Werten die gemeinsamen Werte verwenden?'))sync('remote')};
$('syncLogout').onclick=async()=>{if(busy){msg('Abgleich läuft. Bitte danach abmelden.');return}clearTimeout(timer);try{await request('/auth/v1/logout','POST',{},await token())}catch{}session=null;state=null;conflict=false;localStorage.removeItem(sessionKey);show();msg('Abgemeldet. Lokale Daten bleiben erhalten.')};
$('syncBackup').onclick=()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='zu-hause-sicherung-'+key(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
if(!invite){session=get(sessionKey);state=get(stateKey);if(!session||state?.uid!==session.user?.id){session=null;state=null}show();if(session&&state?.enabled)schedule()}else{session=null;state=null}
window.addEventListener('online',schedule);document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});setInterval(()=>{if(!document.hidden&&state?.enabled&&!conflict)sync()},30000);
})();