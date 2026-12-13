/* Offline daily overview. No additional network calls or physical device controls. */
(function(){
'use strict';
const byId=id=>document.getElementById(id);
const node=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e};
const btn=(label,action,cls='')=>{const b=node('button',cls,label);b.type='button';b.onclick=action;return b};
const localDay=()=>key(new Date());
const fmtDate=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:'Datum unbekannt'};
const num=v=>Number(v).toLocaleString('de-DE',{maximumFractionDigits:2});
const info={ph:{label:'pH',unit:'',lo:7.2,hi:7.4,min:6.8,max:7.4},chlor:{label:'Freies Chlor',unit:'mg/l',lo:1,hi:1.5,min:.8,max:1.5},salt:{label:'Salz',unit:'g/l',lo:4,hi:4}};
function parseReading(r){
 if(!r||typeof r.date!=='string'||!Array.isArray(r.values))return null;
 const match=r.date.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
 let stamp=0;
 if(match){const [,day,month,year,hour='0',minute='0',second='0']=match;const date=new Date(+year,+month-1,+day,+hour,+minute,+second);if(date.getFullYear()===+year&&date.getMonth()===+month-1&&date.getDate()===+day)stamp=date.getTime()}
 const values={};
 for(const item of r.values){if(typeof item!=='string')continue;const p=item.match(/^(pH|(?:freies )?Chlor|Salz)\s*:?\s*(-?\d+(?:[,.]\d+)?)\s*(?:mg\/l|g\/l)?$/i);if(!p)continue;
 const kind=/^ph$/i.test(p[1])?'ph':/chlor/i.test(p[1])?'chlor':'salt',v=Number(p[2].replace(',','.'));
 if(Number.isFinite(v)&&v>=0&&(kind!=='ph'||v<=14))values[kind]=v;
 }
 return {stamp,date:r.date,values};
}
function readingsData(){return (Array.isArray(db.readings)?db.readings:[]).map(parseReading).filter(r=>r&&Object.keys(r.values).length).sort((a,b)=>b.stamp-a.stamp)}
function status(kind,value){
 if(value===undefined||!Number.isFinite(value))return {cls:'empty',text:'Nicht erfasst'};
 const r=info[kind];
 if(value>=r.lo-1e-8&&value<=r.hi+1e-8)return {cls:'ok',text:'Im Zielbereich'};
 if(r.min!==undefined&&(value<r.min-1e-8||value>r.max+1e-8))return {cls:'out',text:'Außerhalb Betriebsbereich'};
 return {cls:'warn',text:'Vom Zielwert abweichend'};
}
function shortReadingDate(record){return record?.stamp?new Date(record.stamp).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'}):'Datum prüfen'}
function drawMetrics(root,records){
 root.replaceChildren();
 for(const kind of Object.keys(info)){
  const r=records.find(x=>x.values[kind]!==undefined),v=r?.values[kind],meta=info[kind],s=status(kind,v);
  const tile=node('div','water-tile '+s.cls);
  tile.append(node('small','',meta.label),node('strong','',v===undefined?'–':num(v)),node('small','',meta.unit||'pH-Wert'),node('small','',s.text));
  if(r)tile.append(node('small','water-date',shortReadingDate(r)));
  root.append(tile);
 }
}
let series='ph',editing=null;
function chart(records){
 const root=byId('waterChart'),cap=byId('waterChartCaption'),meta=info[series];
 root.replaceChildren();
 const points=records.filter(r=>r.stamp&&r.values[series]!==undefined).slice(0,20).reverse();
 if(points.length<2){root.append(node('div','water-chart-empty',points.length?'Ein Messwert gespeichert. Ab der zweiten datierten Messung erscheint ein Verlauf.':'Noch keine datierten Messwerte für '+meta.label+'.'));cap.textContent='';return}
 const vals=points.map(r=>r.values[series]);let min=Math.min(meta.lo,...vals),max=Math.max(meta.hi,...vals);
 const margin=Math.max(series==='ph'?.15:.1,(max-min)*.12);min=Math.max(0,min-margin);max=max+margin;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),W=350,H=195,left=44,right=334,top=17,bottom=151;
 const S=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;svg.append(e);return e};
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('class','water-chart-svg');svg.setAttribute('role','img');svg.setAttribute('aria-label',meta.label+' Verlauf, '+points.length+' Messwerte. Letzter Wert '+num(vals.at(-1))+' '+meta.unit);
 const x=i=>left+(right-left)*i/(points.length-1),y=v=>bottom-(v-min)/(max-min)*(bottom-top);
 if(meta.lo===meta.hi)S('line',{x1:left,y1:y(meta.lo),x2:right,y2:y(meta.hi),stroke:'#528c72','stroke-dasharray':'4 4'});
 else S('rect',{x:left,y:y(meta.hi),width:right-left,height:y(meta.lo)-y(meta.hi),fill:'#e5f2e9',rx:3});
 for(let i=0;i<5;i++){const value=min+(max-min)*i/4,yy=y(value);S('line',{x1:left,y1:yy,x2:right,y2:yy,stroke:'#e0e9ed'});S('text',{x:left-6,y:yy+4,'text-anchor':'end',fill:'#52717e','font-size':10},num(value))}
 S('polyline',{points:points.map((r,i)=>x(i)+','+y(r.values[series])).join(' '),fill:'none',stroke:'#176d86','stroke-width':2.5,'stroke-linejoin':'round'});
 points.forEach((r,i)=>{const c=S('circle',{cx:x(i),cy:y(r.values[series]),r:4,fill:'#176d86',stroke:'white','stroke-width':1.5});const title=document.createElementNS(ns,'title');title.textContent=r.date+': '+num(r.values[series])+' '+meta.unit;c.append(title)});
 S('text',{x:left,y:174,fill:'#52717e','font-size':10},shortReadingDate(points[0]));
 S('text',{x:right,y:174,'text-anchor':'end',fill:'#52717e','font-size':10},shortReadingDate(points.at(-1)));
 root.append(svg);cap.textContent=points.length+' Messungen in zeitlicher Reihenfolge (Abstände je Messung, nicht nach Tagen). Zielbereich '+num(meta.lo)+(meta.lo===meta.hi?'':' bis '+num(meta.hi))+' '+meta.unit+'. Letzter Wert: '+num(vals.at(-1))+' '+meta.unit+'.';
}
function openPool(id){area('pool');byId(id)?.scrollIntoView({block:'start',behavior:'smooth'})}
function drawTasks(){
 const entries=[];
 for(const [freq,title,items] of taskGroups())for(const [id,label] of items){const k=mode+'|'+freq+'|'+period(freq)+'|'+id;entries.push({k,label,freq,title,done:!!db.checks[k]})}
 const n=entries.length,done=entries.filter(x=>x.done).length;
 byId('todayCount').textContent=done+' von '+n;
 byId('todayProgress').value=n?done/n:0;
 byId('todayTaskContext').textContent=(mode==='summer'?'Sommerbetrieb':'Winterbetrieb')+' · Tagesaufgaben und Kontrollen im laufenden Zeitraum';
 const root=byId('todayTasks');root.replaceChildren();
 const visible=entries.slice().sort((x,y)=>Number(x.done)-Number(y.done)||Number(y.freq==='day')-Number(x.freq==='day')).slice(0,4);
 if(!visible.length)root.append(node('p','muted','Keine Aufgaben für diesen Zeitraum.'));
 for(const entry of visible){const label=node('label','task today-task-label'),c=node('input');c.type='checkbox';c.checked=entry.done;
  const desc=node('span','',entry.label);desc.append(node('small','',entry.title));label.append(c,desc);
  c.onchange=()=>{db.checks[entry.k]=!!c.checked;save();tasks()};root.append(label)}
 if(n>visible.length)root.append(node('p','muted',(n-visible.length)+' weitere Aufgaben im Poolbereich.'));
}
const kinds={filter:'Filterreinigung',sensors:'Kontrolle / Kalibrierung der Messsonden',salt:'Salzanlage warten lassen',heatpump:'Wärmepumpe warten lassen',winter:'Pool einwintern',summer:'Pool auswintern',heat:'Heizungswartung',meter:'Zählerstände ablesen',other:'Sonstiger Termin'};
const repeats=new Set([0,7,14,30,90,365]);
function validDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T12:00:00');return Number.isFinite(d.getTime())&&key(d)===v}
function cleanMaintenance(){
 const src=db.maintenance;
 if(!src||typeof src!=='object'||Array.isArray(src))db.maintenance={entries:[],history:[]};
 const m=db.maintenance;
 m.entries=(Array.isArray(m.entries)?m.entries:[]).filter(x=>x&&typeof x.id==='string'&&Object.hasOwn(kinds,x.type)&&validDate(x.date)&&repeats.has(x.repeat)).slice(0,300).map(x=>({...x,note:typeof x.note==='string'?x.note.slice(0,160):''}));
 m.history=(Array.isArray(m.history)?m.history:[]).filter(x=>x&&Object.hasOwn(kinds,x.type)&&validDate(x.done)&&validDate(x.date)).slice(0,100);
 return m;
}
function datePlus(date,days){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return key(d)}
function resetForm(){editing=null;byId('maintenanceDate').value='';byId('maintenanceNote').value='';byId('maintenanceRepeat').value='0';byId('maintenanceSave').textContent='Termin speichern';byId('maintenanceCancel').hidden=true}
function notice(s){byId('maintenanceMessage').textContent=s}
function dueText(date){const today=localDay();return date<today?'Überfällig · '+fmtDate(date):date===today?'Heute · '+fmtDate(date):fmtDate(date)}
function dateClass(date){return date<localDay()?'overdue':date===localDay()?'due':''}
function finish(item){
 const m=cleanMaintenance();const current=m.entries.find(x=>x.id===item.id);if(!current)return;
 const done=localDay();m.history.unshift({type:current.type,date:current.date,done,note:current.note});m.history=m.history.slice(0,100);
 if(current.repeat){current.date=datePlus(done,current.repeat)}else m.entries=m.entries.filter(x=>x.id!==current.id);
 if(editing===item.id)resetForm();
 const ok=save();notice(ok?'Als erledigt gespeichert.'+(current.repeat?' Nächster Termin: '+fmtDate(current.date)+'.':''):'Speichern nicht möglich. Bitte Daten sichern.');refresh();
}
function edit(item){editing=item.id;byId('maintenanceType').value=item.type;byId('maintenanceDate').value=item.date;byId('maintenanceRepeat').value=String(item.repeat);byId('maintenanceNote').value=item.note;byId('maintenanceSave').textContent='Änderung speichern';byId('maintenanceCancel').hidden=false;byId('maintenanceDate').focus();notice('Termin bearbeiten.')}
function remove(item){if(!confirm('Diesen geplanten Termin löschen?'))return;const m=cleanMaintenance();m.entries=m.entries.filter(x=>x.id!==item.id);if(editing===item.id)resetForm();notice(save()?'Termin gelöscht.':'Speichern nicht möglich.');refresh()}
function drawMaintenance(){
 const m=cleanMaintenance(),sorted=m.entries.slice().sort((a,b)=>a.date.localeCompare(b.date)),root=byId('maintenanceList'),hist=byId('maintenanceHistory'),today=byId('todayMaintenance');root.replaceChildren();hist.replaceChildren();today.replaceChildren();
 for(const item of sorted){const card=node('div','maintenance-entry'),actions=node('div','row-actions');card.append(node('h4','',kinds[item.type]),node('div','maintenance-date '+dateClass(item.date),dueText(item.date)));
 if(item.repeat)card.append(node('p','muted','Alle '+item.repeat+' Tage ab Erledigung'));if(item.note)card.append(node('p','',item.note));
 actions.append(btn('Erledigt',()=>finish(item),'active'),btn('Bearbeiten',()=>edit(item)),btn('Löschen',()=>remove(item)));card.append(actions);root.append(card)}
 if(!sorted.length)root.append(node('p','muted','Noch keine Termine geplant. Trage einen vereinbarten Termin oben ein.'));
 for(const item of m.history){const card=node('div','maintenance-entry');card.append(node('h4','',kinds[item.type]),node('p','muted','Erledigt am '+fmtDate(item.done)+' · geplant für '+fmtDate(item.date)));if(typeof item.note==='string'&&item.note)card.append(node('p','',item.note));hist.append(card)}
 if(!m.history.length)hist.append(node('p','muted','Noch keine erledigten Termine.'));
 const cutoff=datePlus(localDay(),7),soon=sorted.filter(x=>x.date<=cutoff);byId('todayMaintenanceCount').textContent=soon.length?soon.length+' fällig / bald':'';
 for(const item of soon.slice(0,3)){const row=node('div','today-maint-item');row.append(node('strong','',kinds[item.type]),node('span','maintenance-date '+dateClass(item.date),dueText(item.date)));today.append(row)}
 if(!soon.length)today.append(node('p','muted',sorted.length?'Nächster Termin: '+kinds[sorted[0].type]+' · '+fmtDate(sorted[0].date):'Noch keine Wartungstermine eingetragen.'));
 else if(soon.length>3)today.append(node('p','muted',(soon.length-3)+' weitere Termine im Kalender.'));
}
byId('maintenanceSave').onclick=()=>{
 const type=byId('maintenanceType').value,date=byId('maintenanceDate').value,repeat=Number(byId('maintenanceRepeat').value),note=byId('maintenanceNote').value.trim().slice(0,160);
 if(!Object.hasOwn(kinds,type)||!validDate(date)||!repeats.has(repeat)){notice('Bitte Aufgabe und gültiges Datum auswählen.');return}
 const m=cleanMaintenance();
 if(editing){const item=m.entries.find(x=>x.id===editing);if(!item){notice('Termin nicht mehr vorhanden.');resetForm();return}Object.assign(item,{type,date,repeat,note})}
 else{if(m.entries.length>=300){notice('Maximal 300 offene Termine.');return}m.entries.push({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),type,date,repeat,note})}
 const ok=save();resetForm();notice(ok?'Termin gespeichert.':'Speichern nicht möglich. Bitte Daten sichern.');refresh();
};
byId('maintenanceCancel').onclick=()=>{resetForm();notice('Bearbeitung abgebrochen.')};
function refresh(){
 byId('todayDate').textContent=new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 drawTasks();const records=readingsData();
 drawMetrics(byId('todayWater'),records);drawMetrics(byId('waterLatest'),records);
 byId('todayWaterDate').textContent=records.length?'Letzte Messung: '+shortReadingDate(records[0]):'Noch keine Messung';
 byId('todayWaterNote').textContent=records.length?'Letzter gespeicherter Wert je Messgröße. Datum und Abweichungen beachten; keine Live-Messung.':'Sobald du Wasserwerte erfasst, erscheinen sie hier.';
 const raw=byId('hours').value,hours=Number(raw);byId('todayHours').textContent=raw!==''&&Number.isFinite(hours)&&hours>=0&&hours<=24?num(hours)+' h/Tag':'–';
 byId('todayCost').textContent=byId('daily').textContent||'–';
 byId('todayHoursLabel').textContent=db.settings.hoursMode==='manual'?'Manuelle Laufzeit':'Automatische Laufzeit';
 byId('todayPumpNote').textContent=(db.settings.hoursMode==='manual'?'Manuelles Rechenbeispiel. ':'Automatisch aus der Empfehlung berechnet. ')+(byId('recommendedHours').textContent==='Bitte prüfen'?'Betriebszustand und Frostgefahr prüfen.':'Kein gemessener Betrieb.');
 chart(records);drawMaintenance();
}
for(const button of document.querySelectorAll('[data-water-series]'))button.onclick=()=>{series=button.getAttribute('data-water-series');for(const b of document.querySelectorAll('[data-water-series]')){b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))}chart(readingsData())};
byId('todayAllTasks').onclick=()=>openPool('tasks');byId('todayWaterOpen').onclick=()=>openPool('waterPanel');byId('todayPumpOpen').onclick=()=>openPool('pumpPanel');byId('todayMaintenanceOpen').onclick=()=>openPool('maintenancePanel');
window.refreshHouseholdDashboard=refresh;
refresh();
// Positions are relative to the actual local product image, not to the device installation.
const diagrams={
 'desjoyaux-p18.jpg':[[40,18,'Typenschild / Anschlussbereich','Auf dem Typenschild findest du die Gerätedaten. Die Leistung der tatsächlich eingebauten Pumpe für den Kostenrechner verwenden. Elektrischen Anschlussbereich nicht öffnen.','guideFilter'],[32,45,'Pumpenmotor','Bei fehlendem Durchfluss, ungewöhnlichen Geräuschen oder Schutzschalter-Auslösung Poolservice verständigen. Nicht wiederholt starten.','filterNoFlow'],[77,62,'Wasseranschluss','Dieser Anschluss gehört zum Wasserkreislauf. Keine Verschraubungen an der laufenden Pumpe lösen.','filterClean']],
 'homepod-mini.jpg':[[50,15,'Touch-Oberfläche und Licht','Hier werden Wiedergabe, Lautstärke und Siri bedient. Die Farbe und Bewegung des Lichts zeigen den Betriebszustand.','homepodAllLights']],
 'desjoyaux-pfi181.jpg':[[44,37,'Deckel','Der Deckel schützt den Filterraum. Vor Arbeiten Pumpe stoppen und gegen Wiederanlauf sichern.','filterClean'],[62,63,'Vorfilterkorb','Hier bleiben Blätter und grober Schmutz hängen. Korb nur bei gesichert ausgeschalteter Pumpe herausnehmen.','filterClean'],[64,73,'Filterbereich','Unter dem Vorfilter sitzt der nicht vollständig sichtbare Filtersack. Geliefert wurden 6 und 15 µm.','filterBag']],
 'zodiac-z550iq.webp':[[54,16,'Luftauslass oben','Der Luftauslass muss frei bleiben. Nicht abdecken und nicht in den Lüfter greifen.','zodiacFlow'],[39,49,'Luftführung','Die seitlichen Luftflächen von Gegenständen freihalten. Nicht mit Hochdruck reinigen.','zodiacFlow'],[69.5,40.5,'Statusleuchte','Die Leuchte zeigt den Betriebszustand der Modellfamilie. Die genaue Farbe und das Display mit der Anleitung für die Ausführung abgleichen.','guideZodiac']],
 'jd-sel-premium.jpg':[[27,22,'Produktion / Tasten','Hier wird die eingestellte Produktion bedient. Der Prozentwert ist kein Chlor-Messwert. Nur abgestimmt einstellen.','saltControls'],[27,31,'Display','070 bedeutet beispielhaft 70 Prozent. A01, A15, A16 und A17 sind Diagnoseanzeigen.','saltCodes'],[27,45,'Automatik / manuell','Normalbetrieb und manueller Betrieb sind unterschiedlich. Keine erhöhte Produktion auf Verdacht erzwingen.','saltControls'],[26,53,'Polaritätsanzeige','Die Polaritätsumkehr ist ein normaler Betriebszustand und begrenzt Kalkbildung.','saltPolarity'],[68,62,'Elektrolysezelle','Die Abbildung zeigt eine Zelle der Modellfamilie. Bei Störungen nicht öffnen oder Anschlüsse lösen.','saltService']],
 'fritzbox-6660-cable.png':[[19,56,'Telefonanschluss','FON 1 ist für ein geeignetes Telefon, nicht für das Internet-Kabel.','guideFritz'],[26.5,56,'LAN 1','Netzwerkanschluss mit bis zu 2,5 Gbit/s für passende Geräte.','fritzAdmin'],[42,56,'LAN 2–5','Netzwerkanschlüsse, z. B. für die Hue Bridge oder HomeBase.','fritzAdmin'],[60,56,'Kabelanschluss','Hier wird das Koaxialkabel zur DATA-Buchse angeschlossen. Nur sichtbaren Sitz kontrollieren.','guideFritz'],[81,56,'Stromanschluss','Netzteilanschluss. Während einer Aktualisierung nicht vom Strom trennen.','guideFritz']],
 'fritz-repeater-1200.png':[[50.5,22,'Connect-Taste','Dient zur Verbindung und Einrichtung. Nicht auf Verdacht lange drücken; Einstellungen könnten gelöscht werden.','repeaterBlink'],[44.7,70,'Statusleuchte','Grün zeigt eine ausreichende Verbindung, orange bei WLAN-Anbindung eine schwache Verbindung.','repeaterMesh']],
 'hue-bridge-v2.jpg':[[40,25,'Stromanzeige','Links: Stromversorgung. Ist sie aus, Netzteil und Steckdose kontrollieren.','guideHue'],[50,34,'Netzwerkanzeige','Mitte: Verbindung zum Heimnetz. Bei Ausfall das LAN-Kabel kontrollieren.','guideHue'],[60,25,'Internet-Anzeige','Rechts: Verbindung zu den Hue-Internetdiensten. Die lokale Steuerung kann trotzdem funktionieren.','guideHue'],[50,52,'Verbindungstaste','Zur Freigabe einer Einrichtung oder Kopplung. Nur drücken, wenn die App ausdrücklich dazu auffordert.','guideHue']],
 'eufy-homebase-2.png':[[48.2,76,'Statusleuchte','Blau dauerhaft: Einrichtung abgeschlossen. Rot dauerhaft: Netzwerkverbindung fehlgeschlagen. Rot und blau im Wechsel: Aktualisierung; am Strom lassen.','eufyAllLights']]
};
for(const figure of document.querySelectorAll('.manual-picture')){
 const photo=figure.querySelector('img');if(!photo)continue;const filename=photo.getAttribute('src')?.split('/').pop(),points=diagrams[filename];if(!points)continue;
 const details=node('details','photo-hotspots'),summary=node('summary','','Tasten, Anschlüsse und Leuchten erkunden'),frame=node('div','hotspot-frame'),copy=node('img');copy.src=photo.getAttribute('src');copy.alt=photo.alt+' mit markierten Bauteilen';copy.loading='lazy';copy.width=photo.width;copy.height=photo.height;frame.append(copy);
 const list=node('div','hotspot-list'),explanation=node('div','hotspot-info'),pointButtons=[],listButtons=[];
 const title=node('strong','','Wähle eine Markierung'),body=node('p','','Die Markierungen beziehen sich auf das gezeigte Produktfoto. Es werden keine Geräte gesteuert.'),more=btn('Passende Anleitung öffnen ›',()=>{});
 more.hidden=true;explanation.append(title,body,more);explanation.setAttribute('aria-live','polite');
 const select=i=>{const [, ,label,text,target]=points[i];title.textContent=(i+1)+'. '+label;body.textContent=text;
 for(let j=0;j<points.length;j++){pointButtons[j].classList.toggle('selected',j===i);pointButtons[j].setAttribute('aria-pressed',String(j===i));listButtons[j].setAttribute('aria-pressed',String(j===i));listButtons[j].classList.toggle('selected',j===i)}
 more.hidden=!target||!byId(target);more.onclick=()=>{if(window.openHouseholdGuide)window.openHouseholdGuide(target)}};
 points.forEach(([x,y,label],i)=>{const b=btn(String(i+1),()=>select(i),'hotspot-point');b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label',(i+1)+'. '+label);b.setAttribute('aria-pressed','false');frame.append(b);pointButtons.push(b);const l=btn((i+1)+'. '+label,()=>select(i));l.setAttribute('aria-pressed','false');list.append(l);listButtons.push(l)});
 details.append(summary,frame,list,explanation);figure.after(details);
}
})();