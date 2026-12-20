/* TabStudio – unabhängige Musiklogik, alle MIDI-Werte sind klingende Tonhöhen. */
(function(G){
"use strict";
const OPEN=[64,59,55,50,45,40], STRINGS=["e","H","G","D","A","E"];
const NAMES=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","B","H"];
const FLATS=["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B","H"];
const LETTERS=["C","D","E","F","G","A","H"], BASE=[0,2,4,5,7,9,11];
const DUR=[.25,.5,.75,1,1.5,2,3,4], DUR_NAMES={"0.25":"Sechzehntel","0.5":"Achtel","0.75":"Punktierte Achtel","1":"Viertel","1.5":"Punktierte Viertel","2":"Halbe","3":"Punktierte Halbe","4":"Ganze"};
const pmod=(n,m)=>((n%m)+m)%m;
const midiName=(n,flat=false)=> (flat?FLATS:NAMES)[pmod(n,12)]+(Math.floor(n/12)-1);
const pitch=(n,flat=false)=>{
  const pc=pmod(n,12), oct=Math.floor(n/12)-1;
  let idx=BASE.indexOf(pc), alt=0;
  if(idx<0){if(flat||pc===10){idx=BASE.indexOf(pc+1);alt=-1}else{idx=BASE.indexOf(pc-1);alt=1}}
  return {letter:LETTERS[idx],index:idx,oct,alt,step:oct*7+idx,name:midiName(n,flat)};
};
const freq=n=>440*Math.pow(2,(n-69)/12);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const isNatural=n=>BASE.includes(pmod(n,12));
const positions=(n,max=24)=>OPEN.flatMap((o,s)=>n>=o&&n-o<=max?[{s,f:n-o}]:[]);
const available=(max=12,chromatic=false)=>Array.from({length:OPEN[0]+max-39},(_,i)=>40+i).filter(n=>chromatic||isNatural(n));
function optimize(events,mode="beginner",max=22,custom=5){
  const target=mode==="solo"?9:mode==="rock"?4:mode==="custom"?custom:2;
  const rows=events.map(e=>e.midi==null?[]:positions(e.midi,max)), out=events.map(()=>null);
  let group=[];
  function solve(){
    if(!group.length)return;
    const dp=[],prev=[];
    group.forEach((i,g)=>{
      const r=rows[i];dp[g]=[];prev[g]=[];
      r.forEach((p,j)=>{
        const staticCost=Math.abs(p.f-target)*.4+(mode==="beginner"?p.f*.23:0)+(mode==="rock"&&p.s<3?1.6:0);
        if(!g){dp[g][j]=staticCost;return}
        let best=Infinity,bi=0;rows[group[g-1]].forEach((q,k)=>{
          const cost=dp[g-1][k]+Math.abs(p.f-q.f)*1.3+Math.abs(p.s-q.s)*.35+staticCost;
          if(cost<best){best=cost;bi=k}
        });dp[g][j]=best;prev[g][j]=bi;
      });
    });
    let j=dp.at(-1).indexOf(Math.min(...dp.at(-1)));
    for(let g=group.length-1;g>=0;g--){out[group[g]]=rows[group[g]][j];j=prev[g][j]}
    group=[];
  }
  rows.forEach((r,i)=>{if(r.length)group.push(i);else solve()});solve();return out;
}
function validate(raw){
  if(!raw||typeof raw!=="object"||!Array.isArray(raw.events))throw Error("Die Datei benötigt eine events-Liste.");
  if(raw.events.length<1||raw.events.length>1000)throw Error("Erlaubt sind 1 bis 1.000 Noten oder Pausen.");
  const beats=Number(raw.beats??4), beatType=Number(raw.beatType??4);
  if(!Number.isInteger(beats)||beats<1||beats>12||![2,4,8].includes(beatType))throw Error("Nicht unterstützte Taktart.");
  const tempo=Number(raw.tempo??80);if(!Number.isFinite(tempo)||tempo<30||tempo>240)throw Error("Tempo muss zwischen 30 und 240 BPM liegen.");
  const events=raw.events.map((e,i)=>{
    if(!e||!Object.hasOwn(e,"midi")||!Object.hasOwn(e,"duration"))throw Error("Fehlende Tonhöhe oder Dauer bei Ereignis "+(i+1));
    const midi=e.midi===null?null:Number(e.midi), duration=Number(e.duration);
    if(midi!==null&&(!Number.isInteger(midi)||midi<40||midi>88))throw Error("Note "+(i+1)+" ist außerhalb des Gitarrenumfangs E2–E6 (24 Bünde).");
    if(!DUR.includes(duration))throw Error("Nicht unterstützte Notenlänge bei Ereignis "+(i+1)+".");
    return {midi,duration,flat:!!e.flat};
  });
  return {format:"tabstudio",version:1,title:String(raw.title||"Unbenannte Melodie").trim().slice(0,100)||"Unbenannte Melodie",tempo,beats,beatType,events};
}
function parseMusicXML(xml,written=true){
  if(/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(xml))throw Error("MusicXML mit internen DTD-Definitionen wird nicht unterstützt.");
  xml=xml.replace(/<!DOCTYPE[^>]*>/gi,"");
  const d=new DOMParser().parseFromString(xml,"application/xml");
  if(d.querySelector("parsererror")||d.documentElement.localName!=="score-partwise")throw Error("Nur gültiges score-partwise MusicXML wird unterstützt.");
  const parts=d.querySelectorAll("score-partwise > part");if(parts.length!==1)throw Error("Bitte nur eine einzelne Melodiestimme exportieren.");
  const part=parts[0];if(part.querySelector("chord, backup, forward, grace, time-modification, tie, repeat, ending"))throw Error("Akkorde, mehrere Stimmen, Vorschläge, Triolen, Haltebögen und Wiederholungen werden in V1.0 noch nicht unterstützt.");
  let divisions=1, beats=4, beatType=4, timeSeen=false, events=[];
  for(const measure of part.querySelectorAll("measure")){
    const a=measure.querySelector("attributes");
    if(a){
      if(a.querySelector("divisions"))divisions=Number(a.querySelector("divisions").textContent);
      const time=a.querySelector("time");
      if(time){const b=Number(time.querySelector("beats")?.textContent),t=Number(time.querySelector("beat-type")?.textContent);if(timeSeen&&(b!==beats||t!==beatType))throw Error("Taktartwechsel werden noch nicht unterstützt.");beats=b;beatType=t;timeSeen=true}
      if(a.querySelector("clef sign")&&a.querySelector("clef sign").textContent!=="G")throw Error("Bitte eine Melodie im Violinschlüssel exportieren.");
    }
    for(const node of Array.from(measure.children).filter(n=>n.localName==="note")){
      let duration=Number(node.querySelector("duration")?.textContent)/divisions;
      if(node.querySelector("rest")){events.push({midi:null,duration});continue}
      const p=node.querySelector("pitch");if(!p)throw Error("Unbekannte Note in MusicXML.");
      const step=p.querySelector("step")?.textContent, alter=Number(p.querySelector("alter")?.textContent||0), oct=Number(p.querySelector("octave")?.textContent);
      const base={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[step];
      if(base===undefined||![-1,0,1].includes(alter)||!Number.isInteger(oct))throw Error("Nicht unterstützte Tonhöhe.");
      events.push({midi:(oct+1)*12+base+alter-(written?12:0),duration,flat:alter<0});
    }
  }
  const tempo=Number(d.querySelector("sound[tempo]")?.getAttribute("tempo")||80);
  return validate({title:d.querySelector("work-title, movement-title")?.textContent||"MusicXML-Import",tempo,beats,beatType,events});
}
const sample=()=>validate({title:"Erste Schritte – eigene Übung",tempo:80,events:[40,43,45,47,45,43,40,null,52,55,57,59,57,55,52,null].map(midi=>({midi,duration:1}))});
G.Music={OPEN,STRINGS,NAMES,FLATS,LETTERS,BASE,DUR,DUR_NAMES,midiName,pitch,freq,clamp,isNatural,positions,available,optimize,validate,parseMusicXML,sample};
})(typeof window!=="undefined"?window:globalThis);
