(function(){
  'use strict';
  const motion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  function go(id,heat){
    if(heat){area('heat');heatSelect(heat,true);return}
    const target=document.getElementById(id);if(!target)return;
    const container=target.closest('[id$="Area"]');if(container)area(container.id.slice(0,-4));
    if(target.tagName==='DETAILS')target.open=true;
    target.scrollIntoView({block:'start',behavior:motion()});
    const title=target.querySelector('summary,h2,h3');if(title){if(title.tagName!=='SUMMARY')title.tabIndex=-1;title.focus({preventScroll:true})}
  }
  window.openHouseholdGuide=go;
  document.querySelectorAll('[data-guide-jump]').forEach(button=>button.onclick=()=>go(button.dataset.guideJump));
  const z=$('zCode');
  const zodiacActions={"E04":"Niederdruck im Kältekreislauf. Prüfe nur von außen, ob der Lufteinlass frei ist. Bei anhaltender Meldung den Poolservice verständigen.","E05":"Zu hoher Druck im Kältekreislauf. Prüfe Wasserstand, Rücklauf und Filtersack. Bei fehlendem Durchfluss oder anhaltender Störung den Poolservice verständigen. Bypass und Druckschalter nicht auf Verdacht verstellen.","E06":"Verdichteraustritt zu heiß. Anlage nicht wiederholt starten. Poolservice kontaktieren.","E07":"Fühler für das einströmende Wasser meldet eine Störung. Wassertemperatur unabhängig messen, Anzeige notieren und Poolservice informieren.","E08":"Fühler an der Flüssigkeitsleitung meldet eine Störung. Poolservice informieren.","E09":"Störung des Abtaufühlers. Bei Vereisung nicht selbst abtauen oder Eis abschlagen. Poolservice kontaktieren.","E10":"Fühler für die einströmende Luft gestört. Poolservice informieren.","E11":"Fühler an der Druckseite des Verdichters gestört. Poolservice informieren.","E12":"Steuerplatine und Bedienanzeige kommunizieren nicht richtig. Anzeige notieren, Poolservice kontaktieren.","E14":"Verdichterelektronik zu heiß. Von außen prüfen, ob die Luft frei strömen kann. Bei bleibendem Fehler Poolservice kontaktieren.","E15":"Schutz wegen instabiler Netzversorgung. Prüfen, ob andere Geräte ebenfalls betroffen sind. Bei ausgelöstem Schutzschalter oder erneutem Fehler Elektrofachkraft oder Poolservice informieren.","E16 / E17":"Lüftereinheit gestört. Von außen kontrollieren, ob über dem Gerät Gegenstände liegen. Nicht in das Lüftergitter greifen. Poolservice informieren.","E18":"Ansteuerung des Verdichters gestört. Vollständigen Code einschließlich Zusatznummern notieren. Poolservice kontaktieren.","E19":"Kommunikation zwischen Ansteuerung und Verdichter gestört. Poolservice informieren.","E20":"Gerätekonfiguration der Hauptplatine fehlerhaft. Keine Einstellungen im Servicemenü ändern. Poolservice informieren."};
  z.onchange=()=>{const code=z.value;$('zCodeResult').textContent=code?(zodiacActions[code]||'Code nicht eindeutig zugeordnet. Vollständige Anzeige notieren und Poolservice kontaktieren.')+' Keine elektrischen Abdeckungen öffnen oder Schutzfunktionen überbrücken.':'Bitte den Code vom Display auswählen.'};
  const messages={blink:'Regelung aktiv: Die Elektrolyse wird zur Chlorproduktion freigegeben.',alarm:'Alarm: Meldung und Wasserwerte notieren. Nicht einfach zurücksetzen, Fachbetrieb kontaktieren.',off:'Der eingestellte Schwellenwert ist erreicht oder überschritten; Chlorproduktion wird nicht angefordert. Während Einstellungen kann die LED ebenfalls aus sein.',dE:'Einschaltverzögerung: Die Regulierung wartet nach dem Einschalten. Die Verzögerung normal abwarten.',nE:'Kalibrierung nicht erfolgreich. Pufferlösung und Sonde durch eingewiesene Person prüfen lassen.',Sr:'Anzeige des gespeicherten Schwellenwerts. Nicht mit dem aktuellen Messwert verwechseln.'};
  document.querySelectorAll('[data-redox]').forEach(button=>button.onclick=()=>{
    $('redoxDisplay').textContent=['dE','nE','Sr'].includes(button.dataset.redox)?button.dataset.redox:'630';
    $('redoxExplain').textContent=messages[button.dataset.redox];
    document.querySelectorAll('[data-redox]').forEach(other=>{other.classList.toggle('active',other===button);other.setAttribute('aria-pressed',String(other===button))});
  });
  const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/\b(warmes|warmen)\b/g,'warm').replace(/\bpoolpumpe\b/g,'pumpe').replace(/waermepumpe/g,'warmepumpe').replace(/\b(rote|rotes|roten)\b/g,'rot').replace(/\b(blaue|blaues|blauen)\b/g,'blau').replace(/wi[\s-]?fi/g,'wlan').replace(/\bfritz!?box\b/g,'fritz router').replace(/[^a-z0-9]+/g,' ').trim();
  const items=[];
  for(const name of ['pool','heat','internet','light','smart','camera','safety']){
    const container=$(name+'Area');
    for(const details of container.querySelectorAll('details.equipment')){
      const summary=details.querySelector('summary');if(!summary)continue;
      if(!details.id)details.id='manualTopic'+items.length;
      const heading=details.closest('section')?.querySelector('h2')?.textContent||'';
      items.push({id:details.id,name,title:summary.textContent,search:normalize(summary.textContent+' '+details.textContent+' '+heading+' '+areaNames[name].join(' '))});
    }
  }
  for(const [id,guide] of Object.entries(heatGuide)){
    if(['menu','temp','back'].includes(id))continue;
    items.push({id:'heat-'+id,name:'heat',heat:id,title:guide[0],search:normalize('Heizung Buderus RC35 '+guide[0]+' '+guide[1]+' '+guide[2].join(' '))});
  }
  const preferred=['internetNoInternet','filterClean','zodiacCodes','heat-schedule','cameraNotifications','saltAlarm'];
  const stop=new Set(['ich','mein','meine','meinen','der','die','das','den','dem','ein','eine','einen','es','ist','sind','kein','keine','keinen','nicht','mehr','geht','funktioniert','und','was','wie','bei','mit']);
  function draw(){
    const raw=normalize($('manualSearch').value);let words=raw.split(' ').filter(x=>x&&!stop.has(x));if(raw&&!words.length)words=[raw];
    let hits=words.length?items.filter(item=>words.every(word=>item.search.includes(word))):preferred.map(id=>items.find(item=>item.id===id)).filter(Boolean);
    if(words.length)hits.sort((a,b)=>words.filter(w=>normalize(b.title).includes(w)).length-words.filter(w=>normalize(a.title).includes(w)).length);
    const root=$('manualResults');root.replaceChildren();
    for(const item of hits.slice(0,30)){
      const button=document.createElement('button'),title=document.createElement('span'),sub=document.createElement('small');button.type='button';title.textContent=item.title;sub.textContent=areaNames[item.name][0]+' ›';button.append(title,sub);button.onclick=()=>go(item.id,item.heat);root.append(button);
    }
    $('manualSearchHint').textContent=words.length?(hits.length?(hits.length>30?'30 von '+hits.length:hits.length)+' passende Themen':'Keine Treffer. Versuche den Gerätenamen oder ein einzelnes Stichwort wie WLAN, warm oder Filter.'):'Häufige Themen. Suche auch nach Gerätenamen, Fehlercodes und Heizungsfunktionen.';
  }
  $('manualSearch').addEventListener('input',draw);draw();
})();
