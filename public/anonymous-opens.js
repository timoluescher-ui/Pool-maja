/* One aggregate online opening per newly loaded, visible document. No account data, ID or retry queue. */
(function(){
  'use strict';
  const endpoint='https://iugdjbczrxwdahpcynnb.supabase.co/functions/v1/household-anonymous-open';
  const preference='household-anonymous-count-disabled';
  const summary=document.getElementById('anonymousCountSummary');
  const toggle=document.getElementById('anonymousCountToggle');
  const status=document.getElementById('anonymousCountStatus');
  if(!summary||!toggle||!status)return;
  let enabled=false,storageOK=true,loaded=false,attempted=false;
  try{enabled=localStorage.getItem(preference)!=='1'}catch{storageOK=false}
  function render(){
    summary.textContent='Anonyme Aufrufzählung '+(enabled?'aktiv':'aus')+' · Datenschutz';
    toggle.textContent=enabled?'Aufrufzählung ausschalten':'Aufrufzählung einschalten';
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.disabled=!storageOK;
    status.textContent=storageOK?(enabled?'Aktiv auf diesem Gerät. Änderungen gelten für künftige Öffnungen.':'Auf diesem Gerät ausgeschaltet. Bereits gezählte Aufrufe bleiben Teil der Gesamtsumme.'):'Lokale Einstellung nicht verfügbar. Dieses Öffnen wird nicht gezählt.';
  }
  function count(){
    if(!loaded||attempted||document.visibilityState==='hidden'||document.prerendering)return;
    attempted=true;
    if(!enabled||!storageOK||navigator.onLine===false)return;
    // Do not count local previews, other origins or any hidden/background visits.
    if(window.location.origin!=='https://pool-maja.onrender.com')return;
    try{
      // Empty request; no cookies, authorization headers, URL parameters or referrer.
      // No response body or individual visit data is consumed.
      fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true,redirect:'error'}).catch(()=>{});
    }catch{}
  }
  toggle.onclick=()=>{
    if(!storageOK)return;
    try{
      const next=!enabled;
      if(next)localStorage.removeItem(preference);else localStorage.setItem(preference,'1');
      enabled=next;
    }catch{enabled=false;storageOK=false}
    render();
  };
  document.addEventListener('visibilitychange',count);
  document.addEventListener('prerenderingchange',count);
  window.addEventListener('load',()=>{loaded=true;count()},{once:true});
  if(document.readyState==='complete'){loaded=true;count()}
  render();
})();