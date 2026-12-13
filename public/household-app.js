const $ = id => document.getElementById(id);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
let db = { checks: {}, settings: {}, readings: [] };
let storageNotice = '';
try {
  const raw = localStorage.getItem('majaPoolV1');
  if (raw) {
    const saved = JSON.parse(raw);
    if (!isRecord(saved)) throw new Error('Ungültiger Speicherinhalt');
    db = saved;
    db.checks = isRecord(db.checks) ? db.checks : {};
    db.settings = isRecord(db.settings) ? db.settings : {};
    db.readings = Array.isArray(db.readings) ? db.readings.filter(x => isRecord(x) && typeof x.date === 'string' && Array.isArray(x.values) && x.values.every(v => typeof v === 'string')) : [];
    db.utilities = isRecord(db.utilities) ? db.utilities : {};
  }
} catch (error) {
  storageNotice = 'Gespeicherte Daten konnten nicht gelesen werden. Bitte vor weiteren Eingaben eine vorhandene Sicherung prüfen.';
  try { const raw = localStorage.getItem('majaPoolV1'); if (raw) localStorage.setItem('majaPoolV1-recovery',raw); } catch {}
}
function save() {
  try {
    localStorage.setItem('majaPoolV1', JSON.stringify(db));
    $('storageStatus').textContent = storageNotice || 'Auf diesem Gerät gespeichert.';
    if (typeof window.householdChanged === 'function') window.householdChanged();
    return true;
  } catch (error) {
    $('storageStatus').textContent = 'Speichern ist gerade nicht möglich. Die Seite geöffnet lassen und die Daten sichern.';
    return false;
  }
}
const fmt = new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const key = x => [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
function period(k) {
  const d=new Date(),m=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  m.setDate(m.getDate()-(m.getDay()+6)%7);
  if(k==='day')return key(d);
  if(k==='week')return key(m);
  if(k==='half'){if((d.getDay()+6)%7>=3)m.setDate(m.getDate()+3);return key(m)}
  if(k==='fortnight')return String(Math.floor((Date.UTC(m.getFullYear(),m.getMonth(),m.getDate())/86400000-4)/14));
  return key(d).slice(0,7);
}
let mode=['summer','winter'].includes(db.settings.mode)?db.settings.mode:([4,5,6,7,8].includes(new Date().getMonth())?'summer':'winter');
const summer=[['day','Täglich',[['water','Wasser prüfen, Blätter und Insekten entfernen'],['pump','Pumpe und Wasserdurchfluss prüfen'],['display','Displays auf Fehler prüfen']]],['half','Zweimal pro Woche (Mo–Mi / Do–So)',[['filter','Filtersack kontrollieren, bei Bedarf reinigen oder wechseln (Pumpe aus)'],['values','Wasserstand, pH und freies Chlor prüfen'],['clean','Boden und Wasserlinie bei Bedarf reinigen']]],['month','Monatlich',[['salt','Salzgehalt prüfen'],['ph','pH-Minus-Kanister von außen kontrollieren']]]];
const winter=[['week','Wöchentlich bei laufender Winteranlage',[['level','Wasserstand prüfen'],['filter','Filtersack kontrollieren, bei Bedarf reinigen (Pumpe aus)'],['clean','Blätter und Schmutz entfernen']]],['fortnight','Alle zwei Wochen',[['values','pH und Chlor messen'],['tablet','Chlorversorgung gemäß vereinbartem Winterplan prüfen; nicht auf Verdacht nachlegen']]]];
const fields=['temp','price','hours','days','watts','poolState','frostRisk'];
for(const id of fields)if(db.settings[id]!=null)$(id).value=db.settings[id];
// Older saved hours remain available as a manual scenario; automatic calculation is the default.
let hoursMode=db.settings.hoursMode==='manual'?'manual':'auto';
let manualHours=String(db.settings.manualHours??db.settings.hours??'');
if(hoursMode==='manual')$('hours').value=manualHours;
if(!['active','fault','winterized','unknown'].includes($('poolState').value))$('poolState').value='unknown';
if(!['yes','no','unknown'].includes($('frostRisk').value))$('frostRisk').value='unknown';
function frost(){return $('frostRisk').value==='yes'}
function rec(){
  if($('poolState').value!=='active'||Number($('temp').value)<=0)return null;
  if($('frostRisk').value==='yes')return 24;
  if($('frostRisk').value!=='no')return null;
  return Number($('temp').value)/2;
}
function taskGroups(){
  let groups=mode==='summer'?summer:winter;
  const state=$('poolState').value;
  if(state==='winterized')groups=[['week','Stillgelegte Winteranlage',[['level','Wasserstand und Abdeckung von außen kontrollieren'],['clean','Blätter und Schmutz entfernen, soweit sicher erreichbar']]]];
  else if(Number($('temp').value)<=0)groups=[['day','Mögliche Eisbildung zuerst klären',[['frost','Bei 0 °C Wassertemperatur Eisbildung und den Anlagenzustand durch den Poolservice prüfen lassen. Eine eingefrorene Anlage nicht starten.']]]];
  else if(state==='fault'||state==='unknown')groups=[['day','Zuerst klären',[['frost','Pumpenbetrieb und Frostschutz mit dem Poolservice klären']]],...groups];
  else if(frost())groups=[['day','Täglich bei Frost',[['frost','Kontrollieren, dass die aktive Filteranlage durchgehend läuft und Wasser aus der Düse kommt']]],...groups];
  return groups;
}
function tasks(){
  const groups=taskGroups();
  const root=$('tasks');root.replaceChildren();let all=0,done=0;
  for(const [freq,title,items] of groups){
    const h=document.createElement('h3');h.textContent=title;root.append(h);
    for(const [id,name] of items){
      const k=mode+'|'+freq+'|'+period(freq)+'|'+id,l=document.createElement('label'),c=document.createElement('input'),s=document.createElement('span');
      l.className='task';c.type='checkbox';c.checked=!!db.checks[k];s.textContent=name;l.append(c,s);root.append(l);all++;if(c.checked)done++;
      c.onchange=()=>{db.checks[k]=c.checked;save();tasks()};
    }
  }
  $('progress').textContent=done+' von '+all+' Aufgaben erledigt';$('bar').value=all?done/all:0;
  $('date').textContent=new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  if(typeof window.refreshHouseholdDashboard==='function')window.refreshHouseholdDashboard();
}
function calculate(){
  const r=rec(),state=$('poolState').value,risk=$('frostRisk').value;
  $('tempValue').textContent=$('temp').value+' °C';$('pumpSeason').textContent=mode==='summer'?'Sommer':'Winter';
  $('recommendedHours').textContent=r===null?'Bitte prüfen':r.toLocaleString('de-DE');
  $('recommendedHours').classList.toggle('text-value',r===null);$('recommendedUnit').hidden=r===null;
  document.querySelector('.pump-hero').classList.toggle('caution',r===null||r===24);
  let explanation;
  if(state==='winterized')explanation='Die Anlage ist stillgelegt. Nicht starten. Der vereinbarte Einwinterungsplan gilt; die Sommer-Faustregel ist hier nicht anwendbar.';
  else if(state==='fault')explanation='Bei einer defekten Pumpe oder fehlendem Durchfluss gibt es keine sichere Laufzeitempfehlung. Poolservice verständigen, bei Frostgefahr sofort. Nicht wiederholt starten.';
  else if(state==='unknown')explanation='Zuerst klären, ob die Filteranlage normal läuft, stillgelegt oder defekt ist. Erst danach lässt sich die Laufzeit einordnen.';
  else if(Number($('temp').value)<=0)explanation='Bei 0 °C Wassertemperatur zuerst auf Eis und eine mögliche Störung prüfen lassen. Eine eingefrorene Anlage nicht starten.';
  else if(r===24)explanation='Für eine funktionierende, aktiv überwinternde Anlage: bei Frostgefahr durchgehend filtern. Der Pumpenbetrieb allein ersetzt nicht den Frostschutz der übrigen Technik.';
  else if(risk==='unknown')explanation='Prüfe die niedrigste Außentemperatur einschließlich der Nacht. Warmes Poolwasser schließt Frostgefahr an der Technik nicht aus.';
  else if(mode==='winter'||Number($('temp').value)<12)explanation='Rechnerischer Richtwert: Wassertemperatur geteilt durch zwei. Bei kaltem Wasser und im Winter gilt der mit dem Poolservice abgestimmte Betriebsplan; der Richtwert allein ist keine sichere Betriebsempfehlung.';
  else explanation='Faustregel: Wassertemperatur geteilt durch zwei. Wasserqualität, Nutzung und die Freigabe der Pooltechnik können mehr Laufzeit erfordern.';
  $('recommend').textContent=explanation;
  const auto=hoursMode==='auto';
  const hoursInput=$('hours');
  hoursInput.readOnly=auto;hoursInput.placeholder=auto?'Keine Empfehlung':'z. B. 2,5';
  if(auto)hoursInput.value=r===null?'':String(r);
  for(const [id,selected] of [['apply',auto],['manualHoursButton',!auto]]){const b=$(id);b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));}
  $('hoursContext').textContent=auto?(r===null?'Keine automatische Laufzeit verfügbar. Betriebszustand und Frostgefahr oben prüfen. Für ein reines Rechenbeispiel kannst du „Manuell“ wählen.':'Automatisch aus der Laufzeit oben übernommen. Temperatur oder Frostgefahr ändern sofort die Kosten.'):'Manuelle Laufzeit: Die Kosten basieren auf deiner Eingabe, nicht auf der Empfehlung.'+(r===null?' Nur ein Rechenbeispiel, keine Betriebsfreigabe.':r===24&&Number(hoursInput.value)!==24?' Achtung: Bei Frostgefahr gilt für die intakte aktive Anlage Dauerbetrieb; eine kürzere Eingabe ist nur ein Rechenbeispiel.':'');
  const validNumber=(id,min,max)=>$(id).value!==''&&$(id).validity.valid&&Number.isFinite(Number($(id).value))&&Number($(id).value)>=min&&Number($(id).value)<=max;
  const watts=Number($('watts').value),hours=Number(hoursInput.value),days=Number($('days').value),price=Number($('price').value);
  const valid=validNumber('price',0,Infinity)&&validNumber('hours',0,24)&&validNumber('watts',1,5000);
  const validDays=validNumber('days',1,366)&&Number.isInteger(days);
  const kwh=watts/1000*hours,cost=kwh*price/100;
  $('daily').textContent=valid?fmt.format(cost):'–';$('energy').textContent=valid?kwh.toLocaleString('de-DE',{maximumFractionDigits:3})+' kWh/Tag':auto&&r===null?'Keine Laufzeit verfügbar':'Eingaben prüfen';
  $('total').textContent=valid&&validDays?fmt.format(cost*days):'–';$('period').textContent=validDays?'Für '+days+' Tage':'Anzahl Tage prüfen';
  $('costFormula').textContent=valid?watts.toLocaleString('de-DE')+' W ÷ 1.000 × '+hours.toLocaleString('de-DE')+' h = '+kwh.toLocaleString('de-DE',{maximumFractionDigits:3})+' kWh pro Tag. × '+(price/100).toLocaleString('de-DE',{maximumFractionDigits:5})+' €/kWh = '+fmt.format(cost)+' pro Tag.':'Watt ÷ 1.000 × Stunden = kWh. kWh × Strompreis in Euro = Kosten.';
  if(!auto)manualHours=hoursInput.value;
  for(const id of fields)db.settings[id]=$(id).value;db.settings.mode=mode;db.settings.hoursMode=hoursMode;db.settings.manualHours=manualHours;save();
  if(typeof window.refreshHouseholdDashboard==='function')window.refreshHouseholdDashboard();
}
function render(){
  for(const name of ['summer','winter']){$(name).classList.toggle('active',mode===name);$(name).setAttribute('aria-pressed',String(mode===name))}
  $('cover').textContent=mode==='summer'?'Glatte Seite nach oben, Luftpolster ins Wasser. Vor dem Baden vollständig aufrollen, danach wieder auflegen, besonders nachts. Aufgerollt vor Sonne schützen. Bei Stoßchlorung abnehmen und erst bei normalen Chlorwerten wieder auflegen.':'Vor Frost abnehmen, abspülen, trocknen und frostfrei lagern. Keine Winterabdeckung.';
  tasks();calculate();
}
$('summer').onclick=()=>{mode='summer';render()};$('winter').onclick=()=>{mode='winter';render()};
$('temp').oninput=()=>render();$('poolState').onchange=()=>render();$('frostRisk').onchange=()=>render();
$('apply').onclick=()=>{hoursMode='auto';calculate()};
$('manualHoursButton').onclick=()=>{if(hoursMode==='manual')return;hoursMode='manual';$('hours').value=manualHours!==''?manualHours:rec()===null?'':String(rec());calculate()};
for(const id of ['price','hours','days','watts'])$(id).oninput=calculate;
function readings(){const root=$('readings');root.replaceChildren();for(const x of db.readings.slice(0,5)){const p=document.createElement('p');p.textContent=x.date+' · '+x.values.join(' · ');root.append(p)}if(typeof window.refreshHouseholdDashboard==='function')window.refreshHouseholdDashboard();}
$('saveReading').onclick=()=>{
  const values=[];
  for(const [id,label,unit] of [['ph','pH',''],['chlor','Chlor',' mg/l'],['salt','Salz',' g/l']]){const el=$(id);if(!el.validity.valid){el.reportValidity();return}if(el.value!=='')values.push(label+' '+Number(el.value).toLocaleString('de-DE')+unit)}
  if(!values.length)return;
  db.readings.unshift({date:new Date().toLocaleString('de-DE'),values});db.readings=db.readings.slice(0,100);save();readings();for(const id of ['ph','chlor','salt'])$(id).value='';
};
render();readings();document.addEventListener('visibilitychange',()=>{if(!document.hidden)tasks()});setInterval(tasks,60000);

const heatGuide={schedule:['Heizzeiten ansehen','Du brauchst nur drei Bedienelemente: Menu/OK, den großen runden Drehknopf und die Zurück-Taste.',['Öffne die Klappe unten an der Heizung.','Drücke unten links auf die Taste Menu/OK.','Drehe den großen runden Knopf langsam, bis auf dem Display Schaltprogramm markiert ist.','Drücke Menu/OK, um diesen Punkt auszuwählen.','Jetzt stehen auf dem Display Heizkreis 1 und Warmwasser. Drehe den großen Knopf, bis der kleine Pfeil vor Heizkreis 1 steht. Drücke Menu/OK.','Drehe den Knopf weiter, bis akt. Prog. anzeigen markiert ist.','Drücke Menu/OK. Jetzt siehst du die eingestellten Heizzeiten.','Drehe den Knopf, um die einzelnen Uhrzeiten und Wochentage anzusehen. Die Grafik und die angezeigte Temperatur zeigen dir, wann es wärmer oder kühler sein soll.','Drücke unten rechts die Taste mit dem gebogenen Pfeil, um zurückzugehen.'],'Schaltprogramm ansehen'],holiday:['Urlaubsmodus einstellen','Wenn niemand zu Hause ist, kann die Heizung während des Urlaubs mit niedrigerer Temperatur laufen.',['Klappe öffnen und Menu/OK drücken.','Mit dem Drehknopf Urlaub auswählen und Menu/OK drücken.','Falls gefragt, den passenden Heizkreis auswählen. Gesamtanlage betrifft auch Warmwasser.','Abwesend wählen, wenn niemand zu Hause bleibt; anwesend, wenn ihr zu Hause seid.','Startdatum einstellen: Jahr, Monat und Tag. Menu/OK gedrückt halten und den Drehknopf drehen; zum Speichern loslassen.','Zum Enddatum drehen und genauso einstellen. Bei Abwesenheit den Rückkehrtag wählen.','Bei Abwesenheit die gewünschte Urlaubstemperatur einstellen (Werkseinstellung 17 °C).','Klappe schließen. Nach Ablauf gilt wieder das normale Heizprogramm.'],'Urlaub einstellen'],dst:['Sommer- und Winterzeit','Die Uhr stellt sich normalerweise automatisch um.',['Klappe öffnen und Menu/OK drücken.','Mit dem Drehknopf Sommer-/Winterzeit auswählen und Menu/OK drücken.','Ja einstellen und bestätigen.','Mit Zurück das Menü verlassen.'],'Sommer-/Winterzeit: Ja'],season:['Sommer- und Winterbetrieb','Die Heizung schaltet bei außentemperaturgeführter Regelung automatisch zwischen Heizen und Sommerbetrieb um. Warmwasser bleibt verfügbar, sofern es eingeschaltet ist.',['AUT drücken.','Im Bedienermenü unter So-/Wi-Schwelle lässt sich die Umschalttemperatur ansehen.','Die Werkseinstellung beträgt 17 °C. Bei Unsicherheit die Einstellung unverändert lassen.'],'So-/Wi-Schwelle'],auto:['Automatik (AUT)','Normaler Betrieb mit den gespeicherten Heizzeiten.',['Am Gerät AUT drücken.','Die Heizung wechselt selbst zwischen Tag und Nacht.'],'Automatik Tag'],day:['Tagbetrieb (Sonne)','Die Heizung hält die eingestellte Tagestemperatur, auch außerhalb der Heizzeiten.',['Die Sonnentaste drücken.','Für den normalen Zeitplan später wieder AUT drücken.'],'Manuell Tag'],night:['Nachtbetrieb (Mond)','Die Heizung arbeitet mit abgesenkter Temperatur.',['Die Mondtaste drücken.','Zum normalen Zeitplan wieder AUT drücken.'],'Manuell Nacht'],water:['Warmwasser','Wenn der Warmwasserspeicher zu kühl ist, kann die Taste eine einmalige Aufheizung starten.',['Wasserhahntaste am Gerät drücken, wenn die Nachheizung benötigt wird.','Die Aufheizung braucht etwas Zeit. Wenn das Wasser kalt bleibt, den Heizungsservice verständigen.'],'Warmwasser'],dial:['Vorübergehend wärmer oder kälter','Mit dem großen Drehknopf lässt sich die gewünschte Raumtemperatur ändern.',['Klappe schließen.','Nach rechts drehen für wärmer, nach links für kälter.','Bei der gewünschten Temperatur aufhören zu drehen.','Im Automatikbetrieb gilt die Änderung bis zum nächsten Wechsel zwischen Tag und Nacht.'],'Temperatur einstellen'],permanent:['Tag- oder Nachttemperatur dauerhaft ändern','Das ändert die gespeicherten Temperaturen.',['Sonnentaste für Tag oder Mondtaste für Nacht gedrückt halten.','Gleichzeitig den Drehknopf drehen.','Danach AUT drücken, damit der Zeitplan wieder gilt.'],'Temperatur einstellen'],menu:['Menu / OK','Öffnet das normale Bedienermenü und bestätigt die Auswahl.',['Menu/OK drücken.','Mit dem Drehknopf durch die Menüpunkte gehen.','Keine unbekannten Einstellungen verändern.'],'Bedienermenü'],clock:['Uhrzeit einstellen','Die Uhr muss richtig eingestellt sein, damit die Heizzeiten stimmen.',['Klappe öffnen.','Uhrtaste drücken: Die Stunden blinken.','Uhrtaste gedrückt halten und Drehknopf drehen.','Taste loslassen.','Uhrtaste erneut drücken und die Minuten genauso einstellen.'],'Uhrzeit einstellen'],date:['Datum einstellen','Das richtige Datum ist für Zeitumstellung und Urlaub wichtig.',['Klappe öffnen.','Datumstaste drücken: Das Jahr blinkt.','Datumstaste gedrückt halten und mit dem Drehknopf das Jahr einstellen.','Taste loslassen.','Für Monat und Tag jeweils wiederholen.'],'Datum einstellen'],temp:['Raumtemperatur','Taste unter der Klappe zum Einstellen der Raumtemperatur.',['Für eine kurzfristige Änderung einfach den großen Drehknopf verwenden.','Für Tag- und Nachtwerte die Anleitung zur dauerhaften Einstellung nutzen.'],'Raumtemperatur'],info:['Info','Hier kannst du aktuelle Werte ansehen, ohne sie zu verändern.',['Info drücken.','Mit dem Drehknopf durch die angezeigten Werte blättern.','Mit dem Zurück-Pfeil wieder verlassen.'],'Information'],back:['Zurück','Geht im Menü einen Schritt zurück.',['Zurück-Taste drücken.'],'Standardanzeige']};let activeGuide='auto',guideIndex=0;
const guideTargets={schedule:['flap','menu','dial','menu','dial','dial','menu','dial','back'],holiday:['menu','dial','dial','dial','menu','dial','dial','flap'],dst:['menu','dial','menu','dial','back'],season:['auto','menu','dial'],auto:['auto','auto'],day:['day','auto'],night:['night','auto'],water:['water','water'],dial:['flap','dial','dial','auto'],permanent:['day','dial','auto'],menu:['menu','dial','back'],clock:['flap','clock','dial','clock','clock'],date:['flap','date','dial','date','date'],temp:['dial','temp'],info:['info','dial','back'],back:['back']};
function renderGuideStep(){let d=heatGuide[activeGuide],n=d[2].length;guideIndex=Math.max(0,Math.min(n-1,guideIndex));let root=$('guideProgress');root.replaceChildren();for(let i=0;i<n;i++){let x=document.createElement('span');if(i<=guideIndex)x.className='done';root.append(x)}let step=$('guideStep');step.replaceChildren();let counter=document.createElement('small');counter.textContent='Schritt '+(guideIndex+1)+' von '+n;let p=document.createElement('div');p.textContent=d[2][guideIndex];step.append(counter,p);$('guideBack').disabled=guideIndex===0;$('guideNext').textContent=guideIndex===n-1?'Von vorne':'Weiter';let target=guideTargets[activeGuide]?.[guideIndex];document.querySelectorAll('.heat-hotspot').forEach(b=>b.classList.toggle('guide-focus',b.dataset.heat===target));$('heatDisplayTop').textContent=activeGuide==='schedule'&&guideIndex>=2?'BEDIENERMENÜ':activeGuide==='dial'||activeGuide==='permanent'?'Gewünschte Temperatur':'Außentemperatur 12 °C';$('heatDisplayBottom').textContent=activeGuide==='schedule'&&guideIndex===4?'Heizkreis 1':activeGuide==='schedule'&&guideIndex===5?'akt. Prog. anzeigen':d[3];}
function heatSelect(id,scroll=false){let d=heatGuide[id];if(!d)return;activeGuide=id;guideIndex=0;$('heatTitle').textContent=d[0];$('heatText').textContent=d[1];$('heatSteps').replaceChildren();for(const t of d[2]){let li=document.createElement('li');li.textContent=t;$('heatSteps').append(li)}$('heatPractice').hidden=!['dial','permanent'].includes(id);$('heatDisplayValue').textContent=['dial','permanent'].includes(id)?Number($('heatRange').value).toLocaleString('de-DE',{minimumFractionDigits:1})+' °C':'21,2 °C';document.querySelectorAll('[data-heat]').forEach(b=>b.classList.toggle('selected',b.dataset.heat===id&&!b.classList.contains('heat-hotspot')));renderGuideStep();if(scroll)$('heatTitle').scrollIntoView({block:'center',behavior:'smooth'})}
$('guideBack').onclick=()=>{guideIndex--;renderGuideStep()};$('guideNext').onclick=()=>{guideIndex=guideIndex===heatGuide[activeGuide][2].length-1?0:guideIndex+1;renderGuideStep()};
document.querySelectorAll('[data-heat]').forEach(b=>b.onclick=()=>heatSelect(b.dataset.heat,b.closest('.heat-actions')!==null));$('heatRange').oninput=()=>{let t=Number($('heatRange').value).toLocaleString('de-DE',{minimumFractionDigits:1})+' °C';$('heatTarget').textContent=t;$('heatDisplayValue').textContent=t};const areaNames={home:['Mein Zuhause','Dein Haushaltshelfer'],pool:['Mein Pool','Desjoyaux · 7 × 3,5 m'],heat:['Meine Heizung','Buderus · Bedienhilfe'],internet:['Internet & WLAN','FRITZ!Box 6660 Cable · Repeater 1200'],light:['Beleuchtung','Smart Home · Apple Home und Hue'],smart:['Smart Home','Apple Home · zentrale Steuerung'],camera:['Kameras','Smart Home · Apple Home und eufy'],utilities:['Verbrauch','Strom, Gas und Wasser'],safety:['Strom & Wasser','Hilfe bei Störungen'],help:['Hilfe','Was funktioniert nicht?']};
const mainTiles={home:'homeToday',pool:'homePool',heat:'homeHeat',internet:'homeInternet',smart:'homeSmart',utilities:'homeUtilities',safety:'homeSafety',help:'homeHelp'};
const smartAreas=['smart','light','camera'];
function area(which,target){
 if(!Object.prototype.hasOwnProperty.call(areaNames,which))return;
 const smart=smartAreas.includes(which);
 const targetElement=typeof target==='string'?$(target):null;
 const pod=which==='smart'&&(target==='guideHomePod'||!!targetElement?.closest?.('#guideHomePod'));
 const smartPart=which==='light'?'light':which==='camera'?'camera':pod?'pod':'home';
 for(const name of Object.keys(areaNames))$(name+'Area').hidden=name!==which;
 $('smartHub').hidden=!smart;
 $('guideAppleHome').hidden=which==='smart'&&pod;
 $('guideHomePod').hidden=which!=='smart'||!pod;
 $('currentSection').hidden=which==='home'||smart;
 $('currentSection').textContent=areaNames[which][0];
 const selected=smart?'smart':which;
 for(const [name,id] of Object.entries(mainTiles)){
  const tile=$(id),active=name===selected;
  tile.setAttribute('aria-pressed',String(active));tile.classList.toggle('selected',active);
  if(active)tile.setAttribute('data-selected','true');else tile.removeAttribute('data-selected');
 }
 for(const button of document.querySelectorAll('[data-smart-part]')){
  button.setAttribute('aria-pressed',String(smart&&button.dataset.smartPart===smartPart));
 }
 window.scrollTo(0,0);
 if(which==='home'&&typeof window.refreshHouseholdDashboard==='function')window.refreshHouseholdDashboard();
}
for(const [name,id] of Object.entries(mainTiles))$(id).onclick=()=>area(name);
for(const button of document.querySelectorAll('[data-smart-part]'))button.onclick=()=>{
 const part=button.dataset.smartPart;area(part==='light'||part==='camera'?part:'smart',part==='pod'?'guideHomePod':undefined);
};
document.querySelectorAll('[data-open-area]').forEach(x=>x.onclick=()=>area(x.dataset.openArea));
// Keep anchor destinations below the persistent tile menu on small screens.
if(typeof ResizeObserver==='function'){
 const nav=$('primaryNavigation');
 const adjust=()=>document.documentElement.style.setProperty('--tile-nav-height',Math.ceil(nav.getBoundingClientRect().height+12)+'px');
 new ResizeObserver(adjust).observe(nav);adjust();
}
$('quickPump').onclick=()=>{area('pool');$('pumpPanel').scrollIntoView({block:'start'})};$('quickWater').onclick=()=>{area('pool');$('waterPanel').scrollIntoView({block:'start'})};$('quickSchedule').onclick=()=>{area('heat');heatSelect('schedule',true)};heatSelect('auto');

$('showHeatingGuide').onclick=()=>heatSelect('schedule',true);
const waterRanges=[['ph','pH',7.2,7.4,''],['chlor','Freies Chlor',1,1.5,' mg/l'],['salt','Salz',4,4,' g/l']];function assessWater(){let root=$('waterAssessment');root.replaceChildren();for(let [id,label,lo,hi,unit] of waterRanges){let el=$(id);if(el.value==='')continue;let v=Number(el.value),state=!el.validity.valid?'invalid':v<lo?'low':v>hi?'high':'ok';let div=document.createElement('div');div.className='water-result '+state;let strong=document.createElement('strong');strong.textContent=label+': '+({ok:'Im Richtbereich',low:'Unter dem Richtwert',high:'Über dem Richtwert',invalid:'Eingabe prüfen'})[state];let msg=document.createElement('span');msg.textContent=state==='invalid'?'Bitte einen gültigen Messwert eingeben.':state==='ok'?'Der Messwert entspricht dem hinterlegten Richtwert.':id==='salt'?'Messung wiederholen. 4 g/l ist der Richtwert laut Poolrechnung. Nicht auf Verdacht Salz nachfüllen.':id==='chlor'?'Messung wiederholen. Erst bei geeigneten Wasserwerten baden. Dosierung nach Produktanleitung prüfen.':'Messung wiederholen und die pH-Regulierung kontrollieren lassen. Keine Mittel auf Verdacht zugeben.';div.append(strong,msg);root.append(div)}}for(let [id] of waterRanges)$(id).addEventListener('input',assessWater);$('saveReading').addEventListener('click',assessWater);assessWater();area('home');
const uTypes={electric:{title:'Strom',unit:'kWh',price:[['price','Strompreis (Cent/kWh)',38.75],['base','Grundpreis pro Monat (€)','']]},gas:{title:'Gas',unit:'m³',price:[['price','Gaspreis (Cent/kWh)',''],['factor','Brennwert (kWh/m³) laut Rechnung',''],['z','Zustandszahl laut Rechnung',''],['base','Grundpreis pro Monat (€)','']]},water:{title:'Wasser',unit:'m³',price:[['price','Wasserpreis (€/m³)',''],['sewer','Abwasserpreis (€/m³)',''],['base','Grundpreis pro Monat (€)','']]}};
db.utilities=db.utilities||{};for(const k of Object.keys(uTypes)){if(!isRecord(db.utilities[k]))db.utilities[k]={readings:[],tariff:{}};if(!Array.isArray(db.utilities[k].readings))db.utilities[k].readings=[];db.utilities[k].tariff=isRecord(db.utilities[k].tariff)?db.utilities[k].tariff:{}}
let uKind='electric';const uNum=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:3});const uDateFmt=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE');function uDayCount(a,b){return (Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000}
function uCalculate(a,b){let days=uDayCount(a.date,b.date),volume=b.value-a.value,tariff=db.utilities[uKind].tariff;let usage=volume,unit=uTypes[uKind].unit,energyKnown=true;if(uKind==='gas'){let f=Number(tariff.factor),z=Number(tariff.z);energyKnown=tariff.factor!==''&&tariff.z!==''&&Number.isFinite(f)&&Number.isFinite(z)&&f>0&&z>0;if(energyKnown){usage=volume*f*z;unit='kWh'}}let price=tariff.price??(uKind==='electric'?38.75:'');let sewer=tariff.sewer??'';let rateKnown=price!==''&&Number.isFinite(Number(price))&&(uKind!=='water'||sewer!==''&&Number.isFinite(Number(sewer)))&&energyKnown;let variable=rateKnown?usage*(uKind==='water'?Number(price)+Number(sewer):Number(price)/100):null;let base=Number(tariff.base||0);let cost=variable===null?null:variable+base*days*12/365.25;return {days,volume,usage,unit,cost}}
function uRender(){let data=db.utilities[uKind],t=uTypes[uKind];for(let [id,k] of [['uElectric','electric'],['uGas','gas'],['uWater','water']]){$(id).classList.toggle('active',k===uKind);$(id).setAttribute('aria-pressed',String(k===uKind))}$('uReadingLabel').textContent='Zählerstand ('+t.unit+')';let readings=[...data.readings].sort((a,b)=>a.date.localeCompare(b.date));let periods=[];for(let i=1;i<readings.length;i++)periods.push({...uCalculate(readings[i-1],readings[i]),from:readings[i-1].date,to:readings[i].date});let last=periods.at(-1);$('utilityPeriod').textContent=last?uDateFmt(last.from)+' bis '+uDateFmt(last.to)+' · '+last.days+' Tage':'Letzter Zeitraum';$('utilityUsage').textContent=last?uNum(last.usage)+' '+last.unit:'–';$('utilityCost').textContent=last?(last.cost===null?'Für die Kostenschätzung fehlen Tarifangaben.':'Geschätzte Kosten: '+fmt.format(last.cost)):'Mindestens zwei Zählerstände eintragen.';let chart=$('uChart');chart.replaceChildren();let visible=periods.slice(-6),max=Math.max(0,...visible.map(x=>x.usage/x.days));if(!visible.length)chart.textContent='Noch keine Verbrauchsdaten.';for(let p of visible){let row=document.createElement('div');row.className='utility-chart-row';let label=document.createElement('div');label.className='chart-label';let l=document.createElement('span');l.textContent=uDateFmt(p.from)+' – '+uDateFmt(p.to);let v=document.createElement('strong');v.textContent=uNum(p.usage/p.days)+' '+p.unit+'/Tag';label.append(l,v);let bar=document.createElement('div');bar.className='bar';let fill=document.createElement('span');fill.style.width=(max?100*(p.usage/p.days)/max:0)+'%';bar.append(fill);row.append(label,bar);chart.append(row)}let h=$('uHistory');h.replaceChildren();if(!readings.length)h.textContent='Noch keine Zählerstände gespeichert.';for(let item of readings.slice().reverse()){let row=document.createElement('div');row.className='utility-history-row';let txt=document.createElement('span');txt.textContent=uDateFmt(item.date)+' · '+uNum(item.value)+' '+t.unit;let button=document.createElement('button');button.textContent='Löschen';button.onclick=()=>{if(confirm('Diesen Zählerstand löschen?')){data.readings=data.readings.filter(x=>x.date!==item.date);save();uRender()}};row.append(txt,button);h.append(row)}}
function uFields(){let root=$('uPriceFields');root.replaceChildren();for(let [k,label,initial] of uTypes[uKind].price){let l=document.createElement('label');l.className='field utility-price';l.textContent=label;let i=document.createElement('input');i.type='number';i.min='0';i.step='any';i.inputMode='decimal';i.id='ut_'+k;i.value=db.utilities[uKind].tariff[k]??initial;l.append(i);root.append(l)}}
function uSelect(k){uKind=k;$('uReading').value='';$('uMessage').textContent='';$('uDate').value=key(new Date());uFields();uRender()}
for(let [id,k] of [['uElectric','electric'],['uGas','gas'],['uWater','water']])$(id).onclick=()=>uSelect(k);
$('uSaveTariff').onclick=()=>{let tariff={};for(let [k] of uTypes[uKind].price){let el=$('ut_'+k);if(!el.validity.valid||(el.value!==''&&['factor','z'].includes(k)&&Number(el.value)<=0)){el.reportValidity();$('uMessage').textContent='Bitte gültige Tarifwerte eingeben.';return}tariff[k]=el.value}db.utilities[uKind].tariff=tariff;save();uRender();$('uMessage').textContent='Preise gespeichert.';$('uTariff').open=false};
$('uSave').onclick=()=>{let el=$('uReading'),date=$('uDate').value,v=Number(el.value),data=db.utilities[uKind];if(!date||date>key(new Date())||el.value===''||!el.validity.valid||!Number.isFinite(v)){$('uMessage').textContent='Bitte Datum und gültigen Zählerstand eingeben.';return}let existing=data.readings.find(x=>x.date===date);if(existing&&!confirm('Zählerstand für dieses Datum ersetzen?'))return;let candidate=[...data.readings.filter(x=>x.date!==date),{date,value:v}].sort((a,b)=>a.date.localeCompare(b.date));if(candidate.some((x,i)=>i>0&&x.value<candidate[i-1].value)){$('uMessage').textContent='Der Zählerstand ist kleiner als eine frühere Ablesung. Bitte prüfen. Bei Zählerwechsel eine neue Messreihe beginnen; alte Werte vorher separat sichern.';return}data.readings=candidate;save();uRender();el.value='';$('uMessage').textContent='Zählerstand gespeichert.'};
uSelect('electric');
