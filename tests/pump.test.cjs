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
test('Gespeicherte 6,5 Stunden bleiben beim Laden sowie Temperatur- und Moduswechsel erhalten',()=>{
 let a=start({hours:'6.5',mode:'summer',temp:'24',poolState:'active',frostRisk:'no'});
 assert.equal(a.el('hours').value,'6.5');assert.equal(a.el('recommendedHours').textContent,'12');
 a.el('temp').value='30';a.el('temp').oninput();assert.equal(a.el('hours').value,'6.5');assert.equal(a.el('recommendedHours').textContent,'15');
 a.el('winter').onclick();assert.equal(a.el('hours').value,'6.5');assert.equal(a.el('recommendedHours').textContent,'15');
});
test('Sommerempfehlung verändert die Kostenstunden erst durch ausdrückliche Übernahme',()=>{
 let a=start({hours:'6.5',mode:'summer',temp:'24',poolState:'active',frostRisk:'no'});a.el('apply').onclick();assert.equal(Number(a.el('hours').value),12);assert.equal(Number(JSON.parse(a.storage.get('majaPoolV1')).settings.hours),12);
});
test('Außenfrost bei warmem Wasser liefert 24 h, ohne gespeicherte Kostenstunden zu ersetzen',()=>{
 let a=start({hours:'6.5',mode:'winter',temp:'20',poolState:'active',frostRisk:'yes'});assert.equal(a.el('recommendedHours').textContent,'24');assert.equal(a.el('hours').value,'6.5');assert.equal(a.el('apply').disabled,false);
});
test('Defekte, stillgelegte oder unbekannte Anlage erhält auch bei Frost keine Laufempfehlung',()=>{
 for(const s of ['fault','winterized','unknown']){let a=start({mode:'summer',temp:'24',poolState:s,frostRisk:'yes'});assert.equal(a.el('recommendedHours').textContent,'Bitte prüfen',s);assert.equal(a.el('apply').disabled,true,s)}
});
test('Ungeprüfte Frostlage verhindert Sommerempfehlung',()=>{let a=start({mode:'summer',temp:'24',poolState:'active',frostRisk:'unknown'});assert.equal(a.el('recommendedHours').textContent,'Bitte prüfen');assert.equal(a.el('apply').disabled,true)});
test('Faustregel bei frostfreier laufender Anlage in Sommer und Winter',()=>{
 for(const mode of ['summer','winter'])for(const [t,h] of [[5,2.5],[11,5.5],[12,6],[24,12],[35,17.5]]){let a=start({mode,temp:String(t),poolState:'active',frostRisk:'no'});assert.equal(a.el('recommendedHours').textContent,h===null?'Bitte prüfen':h.toLocaleString('de-DE'))}
});
test('400 W und 450 W bei 8 h, 30 Cent, 30 Tagen korrekt',()=>{
 for(const [w,energy,day,total] of [[400,'3,2 kWh/Tag',0.96,28.8],[450,'3,6 kWh/Tag',1.08,32.4]]){let a=start({hours:'8',price:'30',days:'30',watts:String(w)});assert.equal(a.el('energy').textContent,energy);const fmt=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});assert.equal(a.el('daily').textContent,fmt.format(day));assert.equal(a.el('total').textContent,fmt.format(total))}
});
test('Leere, negative und über 24 h lange Laufzeiteingaben zeigen keine scheinbar gültigen Kosten',()=>{
 for(const h of ['', '-1','25']){let a=start({hours:h,price:'30',watts:'400'});assert.equal(a.el('daily').textContent,'–');assert.equal(a.el('energy').textContent,'Eingaben prüfen')}
});
test('0 °C Wassertemperatur darf keine Aufgabe zum Durchlaufen erzeugen',()=>{
 for(const f of ['yes','no','unknown']){let a=start({mode:'winter',temp:'0',poolState:'active',frostRisk:f});assert.equal(a.el('recommendedHours').textContent,'Bitte prüfen');assert.ok(!a.el('tasks').textContent.includes('durchgehend läuft'),'Widersprüchliche Aufgabe bei frostRisk='+f+': '+a.el('tasks').textContent)}
});
console.log(JSON.stringify(outcomes,null,2));
if(outcomes.some(x=>!x.pass))process.exitCode=1;
