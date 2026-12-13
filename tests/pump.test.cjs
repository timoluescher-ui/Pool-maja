const fs=require('fs');
const vm=require('vm');
const assert=require('assert/strict');
const {parseHTML}=require('linkedom');
const root=require('path').resolve(__dirname,'..');
const html=fs.readFileSync(root+'/index.html','utf8');
const code=fs.readFileSync(root+'/public/household-app.js','utf8').split('const heatGuide=')[0];
function start(settings={}){
 const {document}=parseHTML(html);
 for(const el of document.querySelectorAll('select'))Object.defineProperty(el,'value',{value:el.querySelector('option[selected]')?.getAttribute('value')||el.querySelector('option')?.getAttribute('value')||'',writable:true});
 for(const el of document.querySelectorAll('input'))Object.defineProperty(el,'validity',{get(){let v=el.value,n=Number(v),min=el.getAttribute('min'),max=el.getAttribute('max'),step=el.getAttribute('step');return{valid:v===''||Number.isFinite(n)&&(min===null||n>=Number(min))&&(max===null||n<=Number(max))&&(step==='any'||step===null||Math.abs((n-Number(min||0))/Number(step)-Math.round((n-Number(min||0))/Number(step)))<1e-8)}}});
 const storage=new Map([['majaPoolV1',JSON.stringify({checks:{},settings,readings:[]})]]);
 const context=vm.createContext({document,window:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setInterval:()=>{},Intl,Date,console});
 vm.runInContext(code,context);
 return{document,context,storage,run:s=>vm.runInContext(s,context),el:id=>document.getElementById(id)};
}
const outcomes=[];
function test(name,fn){try{fn();outcomes.push({name,pass:true})}catch(e){outcomes.push({name,pass:false,error:e.message})}}
test('Automatische Laufzeit folgt Temperatur, Saison und Frostgefahr; alte Stunden bleiben als manuelles Szenario erhalten',()=>{
 let a=start({hours:'6.5',mode:'summer',temp:'24',poolState:'active',frostRisk:'no'});
 assert.equal(a.el('hours').value,'12');assert.equal(a.el('recommendedHours').textContent,'12');assert.equal(a.el('hours').readOnly,true);
 a.el('temp').value='5';a.el('temp').oninput();assert.equal(a.el('hours').value,'2.5');assert.equal(a.el('recommendedHours').textContent,'2,5');
 a.el('winter').onclick();assert.equal(a.el('hours').value,'2.5');
 a.el('manualHoursButton').onclick();assert.equal(a.el('hours').value,'6.5');assert.equal(a.el('hours').readOnly,false);
 a.el('hours').value='8';a.el('hours').oninput();a.el('temp').value='30';a.el('temp').oninput();assert.equal(a.el('hours').value,'8');
 a.el('apply').onclick();assert.equal(a.el('hours').value,'15');
 a.el('manualHoursButton').onclick();assert.equal(a.el('hours').value,'8');
});
test('5 °C frostfrei: 2,5 h und automatisch berechnete Kosten',()=>{
 const a=start({mode:'winter',temp:'5',poolState:'active',frostRisk:'no',watts:'400',price:'38.75',days:'30'});
 const money=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
 assert.equal(a.el('hours').value,'2.5');assert.equal(a.el('energy').textContent,'1 kWh/Tag');assert.equal(a.el('daily').textContent,money.format(.3875));assert.equal(a.el('total').textContent,money.format(11.625));
});
test('Frostgefahr 24 h; unklarer Zustand leert die automatische Kostenberechnung',()=>{
 let a=start({hours:'6.5',mode:'winter',temp:'20',poolState:'active',frostRisk:'yes'});assert.equal(a.el('recommendedHours').textContent,'24');assert.equal(a.el('hours').value,'24');
 a.el('frostRisk').value='unknown';a.el('frostRisk').onchange();assert.equal(a.el('hours').value,'');assert.equal(a.el('daily').textContent,'–');
 a.el('manualHoursButton').onclick();assert.equal(a.el('hours').value,'6.5');a.el('apply').onclick();assert.equal(a.el('hours').value,'');
});
test('Explizit gespeicherter manueller Modus bleibt nach Neuladen erhalten',()=>{
 let a=start({hoursMode:'manual',manualHours:'6.5',hours:'6.5',mode:'summer',temp:'24',poolState:'active',frostRisk:'no'});assert.equal(a.el('hours').value,'6.5');assert.equal(a.el('hours').readOnly,false);
 a.el('temp').value='30';a.el('temp').oninput();assert.equal(a.el('hours').value,'6.5');
});
test('Defekte, stillgelegte oder unbekannte Anlage erhält auch bei Frost keine Laufempfehlung',()=>{
 for(const s of ['fault','winterized','unknown']){let a=start({mode:'summer',temp:'24',poolState:s,frostRisk:'yes'});assert.equal(a.el('recommendedHours').textContent,'Bitte prüfen',s);assert.equal(a.el('hours').value,'',s);assert.equal(a.el('daily').textContent,'–',s)}
});
test('Ungeprüfte Frostlage verhindert Sommerempfehlung',()=>{let a=start({mode:'summer',temp:'24',poolState:'active',frostRisk:'unknown'});assert.equal(a.el('recommendedHours').textContent,'Bitte prüfen');assert.equal(a.el('hours').value,'');assert.equal(a.el('daily').textContent,'–')});
test('Faustregel bei frostfreier laufender Anlage in Sommer und Winter',()=>{
 for(const mode of ['summer','winter'])for(const [t,h] of [[5,2.5],[11,5.5],[12,6],[24,12],[35,17.5]]){let a=start({mode,temp:String(t),poolState:'active',frostRisk:'no'});assert.equal(a.el('recommendedHours').textContent,h===null?'Bitte prüfen':h.toLocaleString('de-DE'))}
});
test('400 W und 450 W bei 8 h, 30 Cent, 30 Tagen korrekt',()=>{
 for(const [w,energy,day,total] of [[400,'3,2 kWh/Tag',0.96,28.8],[450,'3,6 kWh/Tag',1.08,32.4]]){let a=start({hoursMode:'manual',hours:'8',price:'30',days:'30',watts:String(w)});assert.equal(a.el('energy').textContent,energy);const fmt=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});assert.equal(a.el('daily').textContent,fmt.format(day));assert.equal(a.el('total').textContent,fmt.format(total))}
});
test('Leere, negative und über 24 h lange Laufzeiteingaben zeigen keine scheinbar gültigen Kosten',()=>{
 for(const h of ['', '-1','25']){let a=start({hoursMode:'manual',hours:h,price:'30',watts:'400'});assert.equal(a.el('daily').textContent,'–');assert.equal(a.el('energy').textContent,'Eingaben prüfen')}
});
test('0 °C Wassertemperatur darf keine Aufgabe zum Durchlaufen erzeugen',()=>{
 for(const f of ['yes','no','unknown']){let a=start({mode:'winter',temp:'0',poolState:'active',frostRisk:f});assert.equal(a.el('recommendedHours').textContent,'Bitte prüfen');assert.ok(!a.el('tasks').textContent.includes('durchgehend läuft'),'Widersprüchliche Aufgabe bei frostRisk='+f+': '+a.el('tasks').textContent)}
});
console.log(JSON.stringify(outcomes,null,2));
if(outcomes.some(x=>!x.pass))process.exitCode=1;
