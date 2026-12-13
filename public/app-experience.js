/* Local viewing aids. No messaging, analytics or device control. */
(function () {
  'use strict';
  const viewer=document.getElementById('photoViewer'),large=document.getElementById('photoLarge'),caption=document.getElementById('photoCaption');
  for(const figure of document.querySelectorAll('.manual-picture')){
    const img=figure.querySelector('img');if(!img)continue;
    const button=document.createElement('button');button.type='button';button.className='photo-button';button.setAttribute('aria-label',img.alt+' vergrößern');
    img.before(button);button.append(img);
    const hint=document.createElement('span');hint.className='photo-hint';hint.textContent='Antippen zum Vergrößern';hint.setAttribute('aria-hidden','true');button.append(hint);
    button.onclick=()=>{large.src=img.src;large.alt=img.alt;caption.textContent=figure.querySelector('figcaption')?.textContent||img.alt;viewer.showModal()};
  }
  document.getElementById('photoClose').onclick=()=>viewer.close();
  viewer.addEventListener('click',event=>{if(event.target===viewer)viewer.close()});

  // Keep the full instructions readable and offer one step at a time on request.
  for(const details of document.querySelectorAll('.device-guide details.equipment')){
    const list=Array.from(details.children).find(el=>el.tagName==='OL');if(!list||list.children.length<3)continue;
    const steps=Array.from(list.children).map(el=>el.textContent.trim());
    const launch=document.createElement('button');launch.className='steps-launch';launch.type='button';launch.textContent='Schrittweise ansehen · '+steps.length+' Schritte';launch.setAttribute('aria-expanded','false');
    const reader=document.createElement('div');reader.className='step-reader';reader.hidden=true;reader.setAttribute('role','region');reader.setAttribute('aria-label','Schrittweise Anleitung');
    let index=0;
    const draw=()=>{
      reader.replaceChildren();const count=document.createElement('div');count.className='muted';count.textContent='Schritt '+(index+1)+' von '+steps.length;
      const step=document.createElement('p');step.textContent=steps[index];step.tabIndex=-1;step.setAttribute('aria-live','polite');
      const nav=document.createElement('div');nav.className='grid';const back=document.createElement('button'),next=document.createElement('button');
      back.type=next.type='button';back.textContent='Zurück';back.disabled=index===0;next.textContent=index===steps.length-1?'Fertig':'Weiter';next.className='active';
      back.onclick=()=>{index--;draw();reader.querySelector('p').focus({preventScroll:true})};
      next.onclick=()=>{
        if(index<steps.length-1){index++;draw();reader.querySelector('p').focus({preventScroll:true});return}
        reader.replaceChildren();const done=document.createElement('p');done.className='step-done';done.textContent='Alle Schritte angesehen. Prüfe jetzt am Gerät, ob es wieder wie erwartet funktioniert.';
        const help=document.createElement('button');help.type='button';help.className='full-width';help.textContent='Weitere Hilfe im Haushaltsassistenten';help.onclick=()=>document.getElementById('startAssistant').click();reader.append(done,help);
      };
      nav.append(back,next);reader.append(count,step,nav);
    };
    launch.onclick=()=>{const show=reader.hidden;reader.hidden=!show;list.hidden=show;launch.setAttribute('aria-expanded',String(show));launch.textContent=show?'Alle Schritte gleichzeitig anzeigen':'Schrittweise ansehen · '+steps.length+' Schritte';if(show){index=0;draw()}};
    list.before(launch,reader);
  }

  const connection=document.getElementById('connectionStatus');
  function showConnection(){connection.hidden=navigator.onLine;connection.textContent='Offline: Anleitungen und lokale Eingaben bleiben verfügbar. Der Datenabgleich wartet auf die Verbindung.'}
  window.addEventListener('online',showConnection);window.addEventListener('offline',showConnection);showConnection();
  if('serviceWorker' in navigator){
    window.addEventListener('load',async()=>{
      try{
        const registration=await navigator.serviceWorker.register('./service-worker.js');
        navigator.serviceWorker.ready.then(()=>{const status=document.getElementById('offlineReady');if(status)status.textContent='Anleitungen und Produktfotos sind auf diesem Gerät offline verfügbar.'});
        function offerUpdate(){
          if(!registration.waiting)return;
          const button=document.createElement('button');button.type='button';button.className='full-width';button.textContent='Neue App-Version laden';
          button.onclick=()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});registration.waiting?.postMessage({type:'ACTIVATE_UPDATE'});button.disabled=true;button.textContent='Aktualisiere …'};
          button.className='app-update-button full-width';
          const existing=document.getElementById('appUpdateButton');if(existing)return;
          button.id='appUpdateButton';document.getElementById('primaryNavigation').before(button);
        }
        if(registration.waiting)offerUpdate();
        registration.addEventListener('updatefound',()=>registration.installing?.addEventListener('statechange',()=>{if(registration.waiting&&navigator.serviceWorker.controller)offerUpdate()}));
      }catch{const status=document.getElementById('offlineReady');if(status)status.textContent='Offline-Speicherung ist in diesem Browser nicht verfügbar. Zum erneuten Öffnen brauchst du Internet.'}
    });
  }
})();
