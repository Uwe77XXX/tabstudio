"use strict";
const M=Music,$=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const load=(key,defaultValue)=>{try{return JSON.parse(localStorage.getItem("tabstudio."+key))??defaultValue}catch{return defaultValue}};
const store=(key,value)=>{try{localStorage.setItem("tabstudio."+key,JSON.stringify(value));return true}catch{toast("Lokaler Speicher ist nicht verfügbar.");return false}};
const C={ink:"#223343",muted:"#718195",green:"#176c63",soft:"#e4f2ee",gold:"#e5b563",red:"#c34b45"};
const screens=[
 ["home","⌂","Übersicht",""],["learn","♮","Noten & Griffbrett","Noten zuordnen und Griffpositionen trainieren."],
 ["scan","▣","Noten scannen","Foto vorbereiten und erkannte Noten übernehmen."],
 ["import","↥","Importieren","Notendateien in das Studio laden."],
 ["library","▤","Bibliothek","Eigene Melodien verwalten."],
 ["editor","♪","Noteneditor","Noten eingeben und Tabs berechnen."],
 ["practice","▶","Übungsstudio","Noten und Tabs abspielen und mitlesen."]
];
let settings={max:12,chromatic:false,names:false,flat:false,written:true,muted:false,...load("settings",{})};
if(![12,22,24].includes(settings.max))settings.max=12;
let song;
try{song=M.validate(load("draft",M.sample()))}catch{song=M.sample()}
let library=load("library",[]);if(!Array.isArray(library))library=[];
library=library.filter(v=>v&&typeof v.id==="string").flatMap(v=>{try{return [{id:v.id,song:M.validate(v.song)}]}catch{return []}});
let currentId=load("draftId",null), currentRoute="", note=64, chosen=null, learnMode="free", quiz=null, quizTimer=null, quizLeft=60, best=Number(load("best",0))||0, editIndex=0, tabMode="beginner", tabMax=22, custom=5, playing=false, playIndex=-1, playTimer=null, audioCtx=null, activeVoices=new Set(), practiceTempo=song.tempo, loop=false, installEvent=null, toastTimer, scanURL=null;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("visible"),3500)}
function saveSettings(){store("settings",settings);$("mute").textContent=settings.muted?"♪ Ton aus":"♪ Ton an";$("mute").setAttribute("aria-pressed",String(settings.muted))}
function sound(n,duration=.55){
 if(settings.muted||n===null)return;
 try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume().catch(()=>{});
  const t=audioCtx.currentTime,g=audioCtx.createGain(),o=audioCtx.createOscillator(),f=audioCtx.createBiquadFilter();
  o.type="triangle";o.frequency.value=M.freq(n);f.type="lowpass";f.frequency.value=2300;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.15,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+Math.max(.06,duration));
  o.connect(f);f.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+Math.max(.075,duration+.02));activeVoices.add(o);o.onended=()=>{activeVoices.delete(o);o.disconnect();f.disconnect();g.disconnect()};
 }catch{toast("Tonwiedergabe ist auf diesem Gerät nicht verfügbar.")}
}
function stopVoices(){for(const o of activeVoices){try{o.stop()}catch{}}activeVoices.clear()}
function route(){let r=location.hash.slice(1);return r==="sheet"||screens.some(s=>s[0]===r)?r:"home"}
function nav(){ $("nav").innerHTML=screens.map(([id,icon,label])=>`<a class="navlink ${currentRoute===id?"active":""}" href="#${id}" ${currentRoute===id?'aria-current="page"':""}><span class="symbol" aria-hidden="true">${icon}</span>${label}</a>`).join("")}
function page(title,desc,body,action=""){ $("main").dataset.route=currentRoute; $("main").innerHTML=`<div class="page-head"><div><div class="eyebrow">TabStudio</div><h1>${title}</h1><p class="sub">${desc}</p></div>${action}</div>${body}` }
function on(id,event,fn){$(id)?.addEventListener(event,fn)}
function renderRoute(){const r=route();if(r!==currentRoute){stopPlay();stopQuiz();if(sheetResize){sheetResize.disconnect();sheetResize=null}if(scanURL){URL.revokeObjectURL(scanURL);scanURL=null}currentRoute=r;window.scrollTo(0,0)}syncReaderAppearance();nav();({home,learn,scan,import:importPage,library:libraryPage,editor,practice,sheet:sheetReader}[r])()}
window.addEventListener("hashchange",renderRoute);
function go(r){if(location.hash==="#"+r)renderRoute();else location.hash=r}
function home(){
 page("Dein Gitarrenstudio","Von der ersten Note bis zur spielbaren Tabulatur.",`
 <section class="banner"><div><div class="eyebrow">Lernen & Entdecken</div><h2>Finde jede Note auf deiner Gitarre.</h2><p>Tippe auf eine Note und entdecke alle gleich klingenden Griffpositionen. Oder wähle einen Bund und sieh die passende Note.</p><a class="btn" href="#learn">Lernen starten →</a></div><div class="hero-art" aria-hidden="true"><svg viewBox="0 0 310 180"><g opacity=".55" stroke="#87c7ba" stroke-width="1">${[20,34,48,62,76].map(y=>`<line x1="20" y1="${y}" x2="290" y2="${y}"/>`).join("")}</g><g fill="#e5b563"><ellipse cx="70" cy="76" rx="8" ry="5" transform="rotate(-15 70 76)"/><path d="M77 76v-34" stroke="#e5b563" stroke-width="2"/><ellipse cx="125" cy="62" rx="8" ry="5" transform="rotate(-15 125 62)"/><path d="M132 62v-34" stroke="#e5b563" stroke-width="2"/><ellipse cx="180" cy="48" rx="8" ry="5" transform="rotate(-15 180 48)"/><path d="M187 48v-34" stroke="#e5b563" stroke-width="2"/><ellipse cx="235" cy="34" rx="8" ry="5" transform="rotate(-15 235 34)"/><path d="M242 34v-34" stroke="#e5b563" stroke-width="2"/></g><rect x="20" y="106" width="270" height="62" rx="8" fill="#293d38"/><g stroke="#c3d6c9" opacity=".8">${[115,124,133,142,151,160].map(y=>`<line x1="20" y1="${y}" x2="290" y2="${y}"/>`).join("")}${[20,50,80,110,140,170,200,230,260,290].map(x=>`<line x1="${x}" y1="106" x2="${x}" y2="168"/>`).join("")}</g><circle cx="65" cy="151" r="7" fill="#e5b563"/><circle cx="185" cy="133" r="7" fill="#e5b563"/><circle cx="245" cy="115" r="7" fill="#e5b563"/></svg></div></section>
 <div class="section-title"><h2>Module</h2><span class="chip green">Standardstimmung · E A D G H e</span></div>
 <div class="tile-grid">${screens.slice(1).map(([id,icon,label,desc])=>`<a class="tile" href="#${id}"><span class="tile-icon" aria-hidden="true">${icon}</span><h3>${label}</h3><p>${desc}</p><span class="arrow">→</span></a>`).join("")}</div>`);
}
const clef=(x,y,color=C.ink)=>`<g transform="translate(${x} ${y})" aria-hidden="true" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 42C30 45 30 25 15 26C1 27 2 42 13 43C26 44 31 37 27 28C23 17 10 10 12 0C14 -11 22 -13 21 -3C20 9 2 22 2 34C2 45 15 49 23 43M15 6L23 53C25 66 8 65 9 56"/><circle cx="12" cy="55" r="2" fill="${color}"/></g>`;
const noteStep=(m,flat=settings.flat,written=settings.written)=>M.pitch(m+(written?12:0),flat).step;
const e4step=4*7+2;
function staffGeom(pitches,written=true,flat=false){
 const steps=pitches.map(n=>noteStep(n,flat,written)), min=Math.min(e4step,...steps),max=Math.max(e4step+8,...steps);
 const top=30+(max-e4step-8)*6,bottom=top+48, height=bottom+Math.max(0,e4step-min)*6+40;
 return {top,bottom,height,y:n=>bottom-(noteStep(n,flat,written)-e4step)*6};
}
function staffLines(x1,x2,top,color="#8b9aa5"){return Array.from({length:5},(_,i)=>`<line x1="${x1}" x2="${x2}" y1="${top+i*12}" y2="${top+i*12}" stroke="${color}" stroke-width="1"/>`).join("")}
function ledgers(x,y,top,bottom,color=C.ink){let s="";for(let k=bottom+12;k<=y+.1;k+=12)s+=`<line x1="${x-12}" x2="${x+12}" y1="${k}" y2="${k}" stroke="${color}" stroke-width="1.3"/>`;for(let k=top-12;k>=y-.1;k-=12)s+=`<line x1="${x-12}" x2="${x+12}" y1="${k}" y2="${k}" stroke="${color}" stroke-width="1.3"/>`;return s}
function drawNote(x,y,top,bottom,{duration=1,color=C.ink,acc=0,paper="white"}={}){
 const b=duration===.75?.5:duration===1.5?1:duration===3?2:duration, hollow=b>=2, up=y>top+24, stemX=x+(up?6:-6),end=y+(up?-32:32);
 let s=ledgers(x,y,top,bottom,color);
 s+=`<ellipse cx="${x}" cy="${y}" rx="${b===4?8:7}" ry="4.6" transform="rotate(-16 ${x} ${y})" fill="${hollow?paper:color}" stroke="${color}" stroke-width="1.7"/>`;
 if(b!==4)s+=`<line x1="${stemX}" x2="${stemX}" y1="${y}" y2="${end}" stroke="${color}" stroke-width="1.6"/>`;
 if(b<1){const sign=up?1:-1;for(let i=0;i<(b===.25?2:1);i++){const yy=end+sign*i*7;s+=`<path d="M ${stemX} ${yy} q ${13*sign} ${8*sign} ${7*sign} ${18*sign}" fill="none" stroke="${color}" stroke-width="2.1"/>`}}
 if(duration!==b)s+=`<circle cx="${x+12}" cy="${y-2}" r="2" fill="${color}"/>`;
 if(acc)s+=`<text x="${x-15}" y="${y+5}" font-size="18" font-family="serif" text-anchor="middle" fill="${color}">${acc===2?"♮":acc===-1?"♭":"♯"}</text>`;
 return s;
}
function drawRest(x,y,d,color){
 if(d>=2)return `<rect x="${x-7}" y="${y+(d===4?-12:-5)}" width="14" height="5" fill="${color}"/>${d===3?`<circle cx="${x+12}" cy="${y-3}" r="2" fill="${color}"/>`:""}`;
 if(d>=1)return `<path d="M ${x+3} ${y-15} l -6 9 8 7 -8 6 6 4 -2 5" stroke="${color}" stroke-width="2.4" fill="none" stroke-linejoin="round"/>${d===1.5?`<circle cx="${x+11}" cy="${y}" r="2" fill="${color}"/>`:""}`;
 return `<path d="M ${x+7} ${y-12} q -3 13 -10 26 M ${x-3} ${y-10} q 8 8 10 -2 ${d===.25?`M ${x-6} ${y-1} q 8 8 10 -2`:""}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="${x-4}" cy="${y-11}" r="3" fill="${color}"/>${d===.75?`<circle cx="${x+12}" cy="${y}" r="2" fill="${color}"/>`:""}`;
}
function learnStaff(pitches,selected=null,showNames=false,interactive=true){
 const width=Math.max(360,64+pitches.length*33), g=staffGeom(pitches,settings.written,settings.flat);
 const bottomEdge=Math.max(g.bottom+31,Math.max(...pitches.map(g.y))+(showNames?27:13));
 g.height=bottomEdge;
 let s=`<svg class="staff-svg" role="group" aria-label="Interaktive Noten im Violinschlüssel" viewBox="0 0 ${width} ${g.height}" width="${width}" height="${g.height}">${staffLines(9,width-9,g.top)}${clef(12,g.top-6)}`;
 if(settings.written)s+=`<text x="27" y="${g.bottom+23}" text-anchor="middle" font-size="10" fill="${C.muted}">8</text>`;
 pitches.forEach((p,i)=>{
 const x=pitches.length===1?width/2:54+i*33,y=g.y(p),active=p===selected,c=active?C.green:C.ink,acc=M.pitch(p+(settings.written?12:0),settings.flat).alt;
 s+=`<g class="note-hit" ${interactive?`tabindex="0" role="button" data-note="${p}" aria-label="${esc(M.midiName(p,settings.flat))}"`:""}><rect class="hit-outline" x="${x-16}" y="3" width="32" height="${g.height-9}" rx="7" fill="${active?C.soft:"transparent"}"/>${drawNote(x,y,g.top,g.bottom,{color:c,acc})}${showNames?`<text x="${x}" y="${g.height-7}" font-size="11" font-family="system-ui" text-anchor="middle" fill="${c}">${esc(M.midiName(p,settings.flat))}</text>`:""}<rect x="${x-16}" y="3" width="32" height="${g.height-9}" fill="transparent"/></g>`
 });return s+"</svg>";
}
// Landscape phone layout: fit the full pitch range without horizontal scrolling.
const landscapeQuery="(orientation: landscape) and (max-height: 600px) and (max-width: 1200px)";
const phoneLayout=()=>!!window.matchMedia?.("(max-width: 720px), "+landscapeQuery)?.matches;
function isPhoneLandscape(){return !!window.matchMedia?.(landscapeQuery)?.matches}
function learnStaffLayout(pitches,selected,showNames,interactive){
 if(!isPhoneLandscape())return learnStaff(pitches,selected,showNames,interactive);
 const available=$("learn-staff")?.clientWidth||Math.max(300,(window.innerWidth||800)-36);
 // Keep each note target reasonably wide. Large chromatic ranges wrap into
 // additional complete systems instead of becoming tiny or going offscreen.
 const perLine=Math.max(8,Math.floor((available-52)/24));
 if(pitches.length<=perLine)return learnStaff(pitches,selected,showNames,interactive);
 const lines=Math.ceil(pitches.length/perLine),count=Math.ceil(pitches.length/lines);
 let output="";
 for(let i=0;i<pitches.length;i+=count)output+=learnStaff(pitches.slice(i,i+count),selected,showNames,interactive);
 return output;
}
function fretboard({max,highlight=null,picked=null,target=null,names=false,compact=false}){
 const step=42,left=42,width=left+max*step+12,top=39,bottom=179;
 let s=`<svg class="fret-svg" role="group" aria-label="Gitarrengriffbrett" viewBox="0 ${compact?10:0} ${width} ${compact?174:205}" width="${width}" height="${compact?174:205}"><rect x="${left}" y="${top}" width="${max*step}" height="${bottom-top}" rx="4" fill="#293b39"/><rect x="0" y="${top}" width="${left-2}" height="${bottom-top}" rx="4" fill="#e9eeed"/>`;
 for(let f=0;f<=max;f++){
  const x=f?left+(f-.5)*step:24;
  s+=`<text x="${x}" y="23" text-anchor="middle" font-size="12" font-weight="650" fill="${C.muted}">${f}</text><line x1="${left+f*step}" x2="${left+f*step}" y1="${top}" y2="${bottom}" stroke="${f? "#a1b5b1":"#d1e4dc"}" stroke-width="${f?1.2:5}"/>`;
  if([3,5,7,9,12,15,17,19,21,24].includes(f)){
   const yy=f%12===0?[78,142]:[109];yy.forEach(y=>s+=`<circle cx="${x}" cy="${y}" r="4" fill="#9fb4a6" opacity=".55"/>`)}
 }
 M.OPEN.forEach((o,i)=>{
  const y=49+i*24;
  s+=`<line x1="12" x2="${width-12}" y1="${y}" y2="${y}" stroke="#b9c9c4" stroke-width="${.8+i*.24}"/><text x="4" y="${y+4}" font-size="10" font-weight="700" fill="${C.ink}">${M.STRINGS[i]}</text>`;
  for(let f=0;f<=max;f++){
   const n=o+f,x=f?left+(f-.5)*step:25,active=n===highlight,clicked=picked?.s===i&&picked?.f===f,isTarget=target?.s===i&&target?.f===f,mark=active||clicked||isTarget;
   const fill=isTarget?"#e5b563":clicked?"#248d7c":"#77d8bb";
   s+=`<g class="fret-hit" tabindex="0" role="button" aria-label="${M.STRINGS[i]}-Saite, Bund ${f}" data-string="${i}" data-fret="${f}"><rect class="hit-outline" x="${x-17}" y="${y-11}" width="34" height="22" rx="5" fill="transparent"/>${mark?`<circle cx="${x}" cy="${y}" r="10.5" fill="${fill}" stroke="${clicked?"#fff":"#1d524a"}" stroke-width="${clicked?2:1}"/>`:""}${names||mark&&!isTarget?`<text x="${x}" y="${y+3.4}" text-anchor="middle" font-size="${mark?9:10}" font-weight="${mark?800:500}" fill="${mark?"#15342e":f?"#d8e6e1":"#45665e"}">${esc(M.midiName(n,settings.flat).replace(/-?\d+$/,""))}</text>`:""}<rect x="${x-17}" y="${y-11}" width="34" height="22" fill="transparent"/></g>`;
  }
 });return s+"</svg>";
}
function bindSvg(parent,selector,fn){$(parent).querySelectorAll(selector).forEach(el=>{el.addEventListener("click",()=>fn(el));el.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn(el)}})})}
function replaceScroll(id,html,focusSelector=null){const el=$(id),scroll=el.scrollLeft, oldFocus=document.activeElement, key=oldFocus?.dataset?.note!=null?`[data-note="${oldFocus.dataset.note}"]`:oldFocus?.dataset?.string!=null?`[data-string="${oldFocus.dataset.string}"][data-fret="${oldFocus.dataset.fret}"]`:null;el.innerHTML=html;el.scrollLeft=scroll;if(key&&focusSelector===null)el.querySelector(key)?.focus({preventScroll:true});if(focusSelector){const t=el.querySelector(focusSelector);if(t){const a=t.getBoundingClientRect(),b=el.getBoundingClientRect();if(a.left<b.left||a.right>b.right)el.scrollLeft+=a.left-b.left-b.width/2+a.width/2}}}
let learnSettingsOpen=null;
function learn(){
 const modes=[["free","Freies Entdecken"],["find","Note → Griffbrett"],["read","Griffbrett → Note"],["time","60-Sekunden-Challenge"]];
 page("Noten & Griffbrett","Entdecke die Verbindung zwischen Notenbild und Gitarrensaiten.",`
 <div class="mode-strip">${modes.map(([id,label])=>`<button class="mode ${learnMode===id?"active":""}" data-mode="${id}" aria-pressed="${learnMode===id}">${label}</button>`).join("")}</div>
 <div class="learn-workspace">
 <div id="quiz-panel"></div>
 <section class="card learn-pair" aria-label="Noten und Griffbrett">
 <div class="section-title learn-heading"><h2>Notensystem</h2><span class="chip">${settings.written?"Gitarrennotation · 8":"Klingende Tonhöhe"}</span></div>
 <div id="learn-staff" class="scroll"></div>
 <div class="section-title learn-heading fret-heading"><h2>Gitarrengriffbrett</h2><span class="chip">e H G D A E</span></div>
 <div id="learn-fret" class="scroll"></div>
 <div id="note-info" aria-live="polite"></div>
 <p class="small learn-help">Bund 0 = Leersaite.<span class="portrait-scroll-hint"> · Noten und Griffbrett seitlich verschieben.</span><span class="landscape-fit-hint"> · Alle Noten und Bünde werden an die Bildschirmbreite angepasst.</span></p>
 </section>
 <details class="card learn-settings" id="learn-settings" ${(learnSettingsOpen??!phoneLayout())?"open":""}>
 <summary>Einstellungen <span class="small">· Bundbereich, Tonvorrat & Notennamen</span></summary>
 <div class="controls">
 <label class="ctrl">Griffbrett<select id="max">${[12,22,24].map(n=>`<option value="${n}" ${settings.max===n?"selected":""}>0–${n}. Bund</option>`).join("")}</select></label>
 <label class="ctrl">Tonvorrat<select id="chrom"><option value="0" ${!settings.chromatic?"selected":""}>Stammtöne</option><option value="1" ${settings.chromatic?"selected":""}>Alle Halbtöne</option></select></label>
 <label class="ctrl">Notenschreibweise<select id="written"><option value="1" ${settings.written?"selected":""}>Gitarre (8va)</option><option value="0" ${!settings.written?"selected":""}>Klingend</option></select></label>
 <label class="ctrl">Vorzeichen<select id="flat"><option value="0" ${!settings.flat?"selected":""}>Kreuz (♯)</option><option value="1" ${settings.flat?"selected":""}>Be (♭)</option></select></label>
 <label class="checkbox"><input type="checkbox" id="names" ${settings.names?"checked":""} ${learnMode!=="free"?"disabled":""}> Notennamen</label>
 </div></details></div>`);
 on("learn-settings","toggle",e=>{learnSettingsOpen=e.target.open});
 document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{stopQuiz();learnMode=b.dataset.mode;quiz=null;learn()});
 [["max","max",v=>+v],["chrom","chromatic",v=>v==="1"],["written","written",v=>v==="1"],["flat","flat",v=>v==="1"]].forEach(([id,key,convert])=>on(id,"change",e=>{settings[key]=convert(e.target.value);if(!M.positions(note,settings.max).length)note=64;chosen=null;stopQuiz();quiz=null;saveSettings();learn()}));
 on("names","change",e=>{settings.names=e.target.checked;saveSettings();updateLearn()});
 if(learnMode!=="free"&&!quiz&&learnMode!=="time")newQuiz();
 updateLearn();
}
function newQuiz(){
 const pool=M.available(settings.max,settings.chromatic),n=pool[Math.floor(Math.random()*pool.length)],p=M.positions(n,settings.max),target=p[Math.floor(Math.random()*p.length)];
 const score=quiz?.score||0,total=quiz?.total||0;
 quiz={note:n,target,score,total,answered:false,correct:false,direction:learnMode==="read"?"read":learnMode==="time"&&Math.random()<.5?"read":"find"};
}
function stopQuiz(){clearInterval(quizTimer);quizTimer=null;quizLeft=60}
function startChallenge(){stopQuiz();quiz=null;newQuiz();const end=Date.now()+60000;quizLeft=60;quizTimer=setInterval(()=>{quizLeft=Math.max(0,Math.ceil((end-Date.now())/1000));if($("quiz-clock"))$("quiz-clock").textContent=quizLeft+" s";if(!quizLeft){clearInterval(quizTimer);quizTimer=null;best=Math.max(best,quiz.score);store("best",best);quiz.finished=true;updateLearn()}},160);updateLearn()}
function answer(n,p=null){
 if(learnMode==="free"){note=n;chosen=p;sound(n);updateLearn();return}
 if(!quiz||quiz.finished||quiz.answered)return;
 if((quiz.direction==="find"&&!p)||(quiz.direction==="read"&&p))return;
 quiz.answered=true;quiz.correct=n===quiz.note;quiz.total++;if(quiz.correct)quiz.score++;quiz.selected=p;quiz.guess=n;sound(n);updateLearn()
}
function updateLearn(){
 if(!$("learn-staff"))return;
 const q=quiz,free=learnMode==="free",revealed=free||q?.answered||q?.finished;
 const direction=q?.direction,sel=free?note:revealed||direction==="find"?q?.note:null;
 let pitches=M.available(settings.max,settings.chromatic);
 if(free&&!pitches.includes(note)){pitches.push(note);pitches.sort((a,b)=>a-b)}
 if(!free&&direction==="find")pitches=[q.note];
 if(!free&&!q)pitches=[64]; 
 replaceScroll("learn-staff",learnStaffLayout(pitches,sel,free&&settings.names||!free&&revealed,free||direction==="read"),sel!=null?`[data-note="${sel}"]`:null);
 const focusFret=free?(chosen||M.positions(note,settings.max).sort((a,b)=>a.f-b.f)[0]):direction==="read"?q?.target:revealed?(q?.selected||M.positions(q.note,settings.max).sort((a,b)=>a.f-b.f)[0]):null;
 replaceScroll("learn-fret",fretboard({max:settings.max,highlight:revealed?(free?note:q?.note):null,picked:free?chosen:q?.selected,target:!free&&direction==="read"?q?.target:null,names:free&&settings.names,compact:true}),focusFret?`[data-string="${focusFret.s}"][data-fret="${focusFret.f}"]`:null);
 bindSvg("learn-staff","[data-note]",el=>answer(+el.dataset.note));
 bindSvg("learn-fret","[data-string]",el=>{const s=+el.dataset.string,f=+el.dataset.fret;answer(M.OPEN[s]+f,{s,f})});
 const panel=$("quiz-panel");
 if(free)panel.innerHTML="";
 else if(!q)panel.innerHTML=`<div class="qbox"><div><div class="prompt">60 Sekunden, so viele richtige Zuordnungen wie möglich.</div><p class="small">Bestleistung: ${best} richtige Antworten</p></div><button id="qstart" class="btn">Challenge starten</button></div>`;
 else if(q.finished)panel.innerHTML=`<div class="qbox"><div><h3>Zeit abgelaufen!</h3><p>${q.score} von ${q.total} Antworten richtig · Rekord ${best}</p></div><button id="qstart" class="btn">Nochmal spielen</button></div>`;
 else panel.innerHTML=`<div class="qbox ${q.answered&&!q.correct?"bad":""}"><div><div class="prompt">${q.answered?(q.correct?"Richtig!":"Nicht ganz – die richtige Lösung ist markiert."):direction==="find"?"Finde auf dem Griffbrett einen passenden Ton.":"Welche Note passt zur goldenen Griffposition?"}</div><div class="small">${q.answered?"Klingender Ton: "+M.midiName(q.note,settings.flat):"Antworte durch Antippen."}</div></div><div class="stats"><div class="stat"><span>Richtig</span><b>${q.score}/${q.total}</b></div>${learnMode==="time"?`<div class="stat"><span>Restzeit</span><b id="quiz-clock">${quizLeft} s</b></div>`:""}${q.answered?'<button id="qnext" class="btn">Nächste →</button>':""}</div></div>`;
 on("qstart","click",startChallenge);on("qnext","click",()=>{newQuiz();updateLearn()});
 const info=$("note-info"),n=free?note:q?.note;
 if(revealed&&n!=null){
  const pp=M.positions(n,settings.max);
  info.innerHTML=`<div class="note-info"><div class="note-summary"><div class="big-note">${M.midiName(n,settings.flat)}</div><div class="small">${M.freq(n).toFixed(1)} Hz · klingend</div></div><div><div class="small position-caption">${pp.length} gleich klingende Positionen${settings.written?" · geschrieben: "+M.midiName(n+12,settings.flat):""}</div><div class="positions">${pp.map(p=>`<button data-pos="${p.s},${p.f}" class="pos ${chosen?.s===p.s&&chosen?.f===p.f?"chosen":""}" ${!free?"disabled":""}>${M.STRINGS[p.s]} · Bund ${p.f}</button>`).join("")}</div></div></div>`;
  info.querySelectorAll("[data-pos]").forEach(b=>b.onclick=()=>{const [s,f]=b.dataset.pos.split(",").map(Number);answer(M.OPEN[s]+f,{s,f})});
 }else info.innerHTML='<p class="small">Die Notennamen werden nach deiner Antwort angezeigt.</p>';
}
let learnResizeTimer=null,learnResizeWidth=window.innerWidth,learnResizeLandscape=isPhoneLandscape();
window.addEventListener("resize",()=>{
 const width=window.innerWidth,landscape=isPhoneLandscape();
 if(width===learnResizeWidth&&landscape===learnResizeLandscape)return;
 learnResizeWidth=width;learnResizeLandscape=landscape;clearTimeout(learnResizeTimer);
 learnResizeTimer=setTimeout(()=>{if(currentRoute==="learn"&&$("learn-staff"))updateLearn()},100);
});
function durName(d){return ({"0.25":"Sechzehntel","0.5":"Achtel","0.75":"Punktierte Achtel","1":"Viertel","1.5":"Punktierte Viertel","2":"Halbe","3":"Punktierte Halbe","4":"Ganze"})[d]}
function scoreData(){
 const pos=M.optimize(song.events,tabMode,tabMax,custom), measure=song.beats*4/song.beatType, marks=[], warnings=[];let offset=0;
 song.events.forEach((e,i)=>{const end=offset+e.duration, crosses=Math.floor((offset+.0001)/measure)!==Math.floor((end-.0001)/measure);if(crosses)warnings.push(i+1);marks.push(Math.abs(end%measure)<.00001);offset=end});
 return {pos,marks,warnings};
}
function sheetHTML(active=-1,clickable=true){
 const {pos,marks}=scoreData();let rows=[],start=0,all=song.events;
 while(start<all.length){let end=Math.min(start+10,all.length);if(end<all.length){for(let j=end-1;j>=start+5;j--)if(marks[j]){end=j+1;break}}rows.push([start,end]);start=end}
 return rows.map(([a,b],row)=>{
  const items=all.slice(a,b);
  // Respect enharmonic spelling independently for imported flats.
  const steps=items.filter(e=>e.midi!=null).map(e=>noteStep(e.midi,e.flat,true));
  const top=30+(Math.max(e4step+8,...steps)-e4step-8)*6,bottom=top+48, staffEnd=bottom+Math.max(0,e4step-Math.min(e4step,...steps))*6;
  const tabTop=staffEnd+45, height=tabTop+5*16+29;
  const w=Math.max(370,100+items.length*47),space=(w-96)/items.length;
  let s=`<svg class="staff-svg sheet-row" width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" role="group" aria-label="Noten und Tabulatur, Abschnitt ${row+1}">${staffLines(9,w-8,top)}${clef(11,top-6)}<text x="26" y="${bottom+23}" text-anchor="middle" font-size="10" fill="${C.muted}">8</text><text x="52" y="${top+20}" text-anchor="middle" font-size="18" font-weight="bold" fill="${C.ink}">${song.beats}</text><text x="52" y="${top+41}" text-anchor="middle" font-size="18" font-weight="bold" fill="${C.ink}">${song.beatType}</text>`;
  M.STRINGS.forEach((name,i)=>s+=`<text x="18" y="${tabTop+i*16+4}" text-anchor="middle" font-family="system-ui" font-size="11" fill="${C.muted}">${name}</text><line x1="30" x2="${w-8}" y1="${tabTop+i*16}" y2="${tabTop+i*16}" stroke="#a1aeb5"/>`);
  let prev={};
  if(a>0&&!marks[a-1]){for(let k=a-1;k>=0&&!marks[k];k--){const e=all[k];if(e.midi!==null){const p=M.pitch(e.midi+12,e.flat);if(prev[p.step]===undefined)prev[p.step]=p.alt;}}}
  items.forEach((e,j)=>{
   const i=a+j,x=81+(j+.5)*space,color=i===active?C.green:C.ink,p=pos[i],sel=i===active;
   s+=`<g ${clickable?`class="note-hit" tabindex="0" role="button" aria-label="${e.midi==null?"Pause":M.midiName(e.midi,e.flat)}, ${durName(e.duration)}, Ereignis ${i+1}" data-event="${i}"`:""}><rect class="hit-outline" x="${x-space/2+1}" y="2" width="${space-2}" height="${height-7}" rx="7" fill="${sel?C.soft:"transparent"}"/>`;
   if(e.midi===null)s+=drawRest(x,top+24,e.duration,color);
   else{const np=M.pitch(e.midi+12,e.flat),y=bottom-(np.step-e4step)*6,acc=np.alt||(prev[np.step]?2:0);s+=drawNote(x,y,top,bottom,{duration:e.duration,color,acc});prev[np.step]=np.alt}
   if(p){const y=tabTop+p.s*16;s+=`<rect x="${x-10}" y="${y-8}" width="20" height="16" rx="3" fill="${sel?C.green:"white"}"/><text x="${x}" y="${y+4}" font-size="13" text-anchor="middle" font-family="system-ui" font-weight="700" fill="${sel?"white":color}">${p.f}</text>`}
   else if(e.midi!==null)s+=`<text x="${x}" y="${tabTop+45}" font-size="16" text-anchor="middle" fill="${C.red}">×</text>`;
   if(marks[i]){const xx=x+space/2-2;s+=`<path d="M${xx} ${top}V${bottom} M${xx} ${tabTop}V${tabTop+80}" stroke="#7d8b94" stroke-width="1.2"/>`;prev={}}
   s+=`<rect x="${x-space/2}" y="2" width="${space}" height="${height-4}" fill="transparent"/></g>`;
  });
  return s+"</svg>";
 }).join("<hr>");
}
function persistDraft(){store("draft",song);store("draftId",currentId)}
function useSong(s,id=null){stopPlay();song=M.validate(s);currentId=id;editIndex=0;practiceTempo=song.tempo;persistDraft()}
function saveSong(){
 const i=library.findIndex(v=>v.id===currentId);
 if(i>=0)library[i]={id:currentId,song:structuredClone(song)};
 else{currentId=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random();library.push({id:currentId,song:structuredClone(song)})}
 if(store("library",library)){persistDraft();toast("Musikstück in Bibliothek gespeichert.")}
}
function downloadJson(){
 const a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify(song,null,2)],{type:"application/json"}));
 a.href=u;a.download=(song.title.replace(/[^\p{L}\p{N} _-]/gu,"").trim()||"melodie")+".tabstudio.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1200);
}
function options(arr,selected,fmt=x=>x){return arr.map(v=>`<option value="${v}" ${v===selected?"selected":""}>${esc(fmt(v))}</option>`).join("")}
function tabControls(){
 return `<div class="controls"><label class="ctrl">Griffwahl<select id="tab-mode"><option value="beginner" ${tabMode==="beginner"?"selected":""}>Anfänger</option><option value="rock" ${tabMode==="rock"?"selected":""}>Rock / Metal</option><option value="solo" ${tabMode==="solo"?"selected":""}>Solospiel</option><option value="custom" ${tabMode==="custom"?"selected":""}>Eigene Lage</option></select></label><label class="ctrl">Max. Bund<select id="tab-max">${options([12,22,24],tabMax)}</select></label>${tabMode==="custom"?`<label class="ctrl">Bevorzugter Bund<select id="tab-custom">${options(Array.from({length:tabMax+1},(_,i)=>i),custom)}</select></label>`:""}</div>`;
}
function bindTabControls(fn){
 on("tab-mode","change",e=>{tabMode=e.target.value;fn()});on("tab-max","change",e=>{tabMax=+e.target.value;custom=Math.min(custom,tabMax);fn()});on("tab-custom","change",e=>{custom=+e.target.value;fn()});
}
function warnings(){const d=scoreData(),missing=d.pos.filter((p,i)=>!p&&song.events[i].midi!==null).length;return (missing?`<div class="alert">${missing} Note(n) liegen außerhalb des gewählten Bundbereichs. Erweitere ihn.</div>`:"")+(d.warnings.length?`<div class="alert">Ereignisse ${d.warnings.join(", ")} überschreiten Taktgrenzen. V1.0 setzt dafür noch keine Haltebögen; bitte Notenlängen anpassen.</div>`:"")}
function editor(){
 stopPlay();
 editIndex=M.clamp(editIndex,0,song.events.length-1);
 const selected=song.events[editIndex];
 const pitchOptions=[null,...Array.from({length:49},(_,i)=>40+i)];
 page("Noteneditor","Erstelle eine einstimmige Melodie, bearbeite sie und erhalte die Tabulatur direkt darunter.",`
 <section class="card"><div class="section-title"><h2>Musikstück</h2><div class="actions"><button id="new" class="btn secondary">+ Neu</button><button id="save" class="btn">Speichern</button><button id="export" class="btn secondary">JSON exportieren</button></div></div>
 <div class="form-row"><label class="ctrl" style="flex:3">Titel<input id="title" type="text" maxlength="100" value="${esc(song.title)}"></label><label class="ctrl">Tempo (BPM)<input id="tempo" type="number" min="30" max="240" value="${song.tempo}"></label><label class="ctrl">Taktart<select id="time-sig">${[...new Set(["2/4","3/4","4/4","6/8",song.beats+"/"+song.beatType])].map(t=>`<option ${t===song.beats+"/"+song.beatType?"selected":""}>${t}</option>`).join("")}</select></label></div>
 ${tabControls()}</section>
 <section class="card"><div class="section-title"><h2>Noten und TAB</h2><div class="actions"><a class="btn secondary" href="#sheet">Notenblatt</a><a class="btn secondary" href="#practice">▶ Üben</a></div></div>${warnings()}<div id="score" class="scroll">${sheetHTML(editIndex)}</div><p class="small">Tippe eine Note oder Pause an, um das Ereignis zu bearbeiten. Gitarrennotation ist eine Oktave höher als der klingende Ton.</p></section>
 <section class="card"><div class="section-title"><h2>Ereignis ${editIndex+1} von ${song.events.length}</h2><div class="actions"><button id="prev" class="quiet" ${editIndex===0?"disabled":""}>←</button><button id="next" class="quiet" ${editIndex===song.events.length-1?"disabled":""}>→</button></div></div>
 <div class="form-row"><label class="ctrl">Ton (klingend)<select id="edit-note">${pitchOptions.map(n=>`<option value="${n===null?"rest":n}" ${selected.midi===n?"selected":""}>${n==null?"Pause":M.midiName(n,selected.flat)}</option>`).join("")}</select></label><label class="ctrl">Notenlänge<select id="edit-dur">${options(M.DUR,selected.duration,durName)}</select></label><label class="checkbox"><input type="checkbox" id="edit-flat" ${selected.flat?"checked":""}> Be statt Kreuz</label></div>
 <div class="actions"><button id="update" class="btn">Übernehmen</button><button id="add" class="btn secondary">+ Dahinter einfügen</button><button id="append" class="btn secondary">+ Am Ende</button><button id="delete" class="btn danger" ${song.events.length<=1?"disabled":""}>Löschen</button><button id="hear" class="btn secondary">♪ Anhören</button></div>
 <div class="event-list" style="margin-top:14px">${song.events.map((e,i)=>`<button class="event ${i===editIndex?"active":""}" data-edit="${i}">${e.midi===null?"Pause":M.midiName(e.midi,e.flat)}<small>${i+1} · ${e.duration} ♩</small></button>`).join("")}</div></section>`);
 function selectIndex(i){editIndex=i;editor()}
 function formEvent(){return {midi:$("edit-note").value==="rest"?null:+$("edit-note").value,duration:+$("edit-dur").value,flat:$("edit-flat").checked}}
 function edit(action){if(action==="update")song.events[editIndex]=formEvent();if(action==="insert"||action==="append"){if(song.events.length>=1000){toast("Maximal 1000 Ereignisse.");return}let i=action==="insert"?editIndex+1:song.events.length;song.events.splice(i,0,formEvent());editIndex=i}if(action==="delete"&&song.events.length>1){song.events.splice(editIndex,1);editIndex=Math.min(editIndex,song.events.length-1)}persistDraft();editor()}
 on("new","click",()=>{if(confirm("Aktuellen Entwurf durch eine neue Melodie ersetzen? Gespeicherte Stücke bleiben erhalten.")){useSong({title:"Neue Melodie",tempo:80,events:[{midi:52,duration:1}]});editor()}});
 on("title","change",e=>{song.title=e.target.value.trim()||"Unbenannte Melodie";e.target.value=song.title;persistDraft()});
 on("tempo","change",e=>{song.tempo=M.clamp(+e.target.value||80,30,240);e.target.value=song.tempo;practiceTempo=song.tempo;persistDraft()});
 on("time-sig","change",e=>{[song.beats,song.beatType]=e.target.value.split("/").map(Number);persistDraft();editor()});
 bindTabControls(editor);on("save","click",saveSong);on("export","click",downloadJson);
 on("prev","click",()=>selectIndex(editIndex-1));on("next","click",()=>selectIndex(editIndex+1));
 on("update","click",()=>edit("update"));on("add","click",()=>edit("insert"));on("append","click",()=>edit("append"));on("delete","click",()=>edit("delete"));on("hear","click",()=>sound(formEvent().midi));
 bindSvg("score","[data-event]",e=>{const i=+e.dataset.event;sound(song.events[i].midi);selectIndex(i)});
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>selectIndex(+b.dataset.edit));
}
function stopPlay(){playing=false;clearTimeout(playTimer);playTimer=null;playIndex=-1;stopVoices()}
let playbackFollow=load("playbackFollow",true)!==false;
function tempoControls(){
 return `<div class="range-line play-tempo"><label class="ctrl" style="min-width:0">Tempo <span id="bpm">${practiceTempo} BPM</span><input id="practice-tempo" type="range" min="30" max="240" value="${practiceTempo}"></label><label class="checkbox"><input type="checkbox" id="loop" ${loop?"checked":""}> Wiederholen</label></div>`;
}
function transportHTML(){
 return `<div class="transport-strip"><div class="actions"><button class="btn" id="play">▶ Abspielen</button><button class="btn secondary" id="stop" disabled>■ Stopp</button></div><label class="checkbox"><input type="checkbox" id="auto-follow" ${playbackFollow?"checked":""}> Automatisch scrollen</label><span class="chip green" id="progress" aria-live="off">Bereit</span></div>`;
}
function safeScrollTop(){
 const bar=$("player-bar"), r=bar?.getBoundingClientRect?.();
 // Use the reserved sticky inset (not the toolbar's current screen
 // position), so the first playback line also moves into view.
 const inset=bar&&typeof getComputedStyle==="function"?(parseFloat(getComputedStyle(bar).top)||0):0;
 return Math.max(12,inset+(r?.height||0)+10);
}
function followActiveLine(containerId,i,lastLine){
 const host=$(containerId);
 const target=host?.querySelector(`[data-event="${i}"]`), row=target?.closest?.("svg");
 if(!row)return lastLine;
 const key=row.querySelector("[data-event]")?.dataset.event??String(i);
 if(key===lastLine)return lastLine;
 const r=row.getBoundingClientRect(),top=safeScrollTop(),bottom=(window.innerHeight||800)-12;
 // For tall systems align their start; for smaller systems keep the entire
 // line visible. Only move at a line change to avoid per-note jitter.
 if(r.top<top||r.bottom>bottom){
  const delta=r.top-top;
  if(Math.abs(delta)>3)window.scrollBy?.({top:delta,left:0,behavior:"auto"});
 }
 return key;
}
function bindPlayer(show,containerId){
 let lastLine=null;
 function buttons(){
  const compact=currentRoute==="sheet"&&readerFocus;
  $("play").textContent=compact?(playing?"❚❚":"▶"):(playing?"❚❚ Anhalten":"▶ Abspielen");
  $("play").setAttribute("aria-label",playing?"Anhalten":"Abspielen");
  $("play").title=playing?"Anhalten":"Abspielen";
  $("stop").textContent=compact?"■":"■ Stopp";
  $("stop").setAttribute("aria-label","Stopp");
  $("stop").title="Stopp";
  $("stop").disabled=!playing&&playIndex<0;
 }
 function display(i){
  playIndex=i;show(i);
  $("progress").textContent=i<0?"Bereit":(i+1)+" / "+song.events.length;
  if(playing&&playbackFollow&&i>=0)lastLine=followActiveLine(containerId,i,lastLine);
 }
 function halt(){stopPlay();lastLine=null;display(-1);buttons()}
 function select(i){halt();display(i);sound(song.events[i].midi);buttons()}
 function play(){
  if(playing){halt();return}
  lastLine=null;playing=true;buttons();let idx=Math.max(0,playIndex),nextAt=performance.now();
  function tick(){
   if(!playing)return;
   const e=song.events[idx];display(idx);const period=e.duration*60000/practiceTempo;
   sound(e.midi,period/1000*.85);nextAt+=period;idx++;
   playTimer=setTimeout(()=>{
    if(!playing)return;
    if(idx>=song.events.length){if(loop){idx=0;lastLine=null;nextAt=performance.now()}else{halt();return}}
    tick()
   },Math.max(0,nextAt-performance.now()));
  }
  tick();
 }
 on("play","click",play);on("stop","click",halt);
 on("practice-tempo","input",e=>{practiceTempo=+e.target.value;$("bpm").textContent=practiceTempo+" BPM"});
 on("loop","change",e=>loop=e.target.checked);
 on("auto-follow","change",e=>{playbackFollow=e.target.checked;store("playbackFollow",playbackFollow);lastLine=null;if(playing&&playbackFollow&&playIndex>=0)lastLine=followActiveLine(containerId,playIndex,lastLine)});
 // Callers can display the selected/current note independently of playback.
 return {display,select,buttons};
}
function practice(){
 stopPlay();
 page("Übungsstudio","Höre die Melodie, lies Noten und Tabs mit und spiele auf deiner Gitarre nach.",`
 <section class="card"><div class="section-title"><div><h2>${esc(song.title)}</h2><p class="small">${song.events.length} Ereignisse · ${song.beats}/${song.beatType}-Takt</p></div><div class="actions"><a class="btn secondary" href="#sheet">Notenblatt</a><a class="btn secondary" href="#editor">Bearbeiten</a></div></div>
 ${tempoControls()}<hr>${tabControls()}</section>
 <div id="player-bar" class="player-bar card">${transportHTML()}</div>
 <section class="card"><div class="section-title"><h2>Noten und TAB</h2></div>${warnings()}<div id="practice-score" class="scroll">${sheetHTML(-1)}</div><p class="small">Tippe auf ein Ereignis, um es einzeln anzuhören. Wiedergabe mit einem synthetischen Übungsklang.</p></section>
 <section class="card"><div class="section-title"><h2>Griffbrett</h2><span class="chip" id="play-note">–</span></div><div class="scroll" id="practice-fret">${fretboard({max:tabMax})}</div></section>`);
 function show(i){
  const p=scoreData().pos[i],e=song.events[i];
  $("play-note").textContent=e?.midi!=null?M.midiName(e.midi,e.flat)+(p?" · "+M.STRINGS[p.s]+" / "+p.f:""):i>=0?"Pause":"–";
  replaceScroll("practice-score",sheetHTML(i),i>=0?`[data-event="${i}"]`:null);
  replaceScroll("practice-fret",fretboard({max:tabMax,highlight:e?.midi??null,picked:p}),p?`[data-string="${p.s}"][data-fret="${p.f}"]`:null);
  bindSvg("practice-score","[data-event]",el=>player.select(+el.dataset.event));
  bindSvg("practice-fret","[data-string]",el=>sound(M.OPEN[+el.dataset.string]+ +el.dataset.fret));
 }
 const player=bindPlayer(show,"practice-score");
 bindTabControls(practice);player.display(-1);player.buttons();
}

/* Notenblatt: actual typesetting reflow rather than bitmap/page zoom.
   The logical viewBox shrinks or expands as zoom changes, while each
   rendered system is exactly the current container width. */
let readerMode=load("readerMode","notes");
if(!["notes","tab","both","rhythm"].includes(readerMode))readerMode="notes";
let readerZoom=M.clamp(Number(load("readerZoom",100))||100,60,200);
let readerFocus=load("readerFocus",false)===true, readerDark=load("readerDark",false)===true;
function syncReaderAppearance(){
 const sheet=currentRoute==="sheet";
 document.documentElement?.classList.toggle("sheet-focus",sheet&&readerFocus);
 document.documentElement?.classList.toggle("sheet-dark",sheet&&readerDark);
 const meta=document.querySelector?.('meta[name="theme-color"]');
 meta?.setAttribute("content",sheet&&readerDark?"#000000":"#141c28");
}
function syncReaderButtons(){
 const focus=$("reader-focus"), theme=$("reader-theme");
 focus.textContent=readerFocus?"⚙ Leiste":"⛶ Leiste ausblenden";
 focus.setAttribute("aria-expanded",String(!readerFocus));
 focus.setAttribute("aria-label",readerFocus?"Einstellungen einblenden":"Einstellungen ausblenden");
 focus.title=readerFocus?"Einstellungen einblenden":"Einstellungen ausblenden";
 theme.textContent=readerDark?"☀ Hell":"☾ Dunkel";
 theme.setAttribute("aria-pressed",String(readerDark));
 theme.setAttribute("aria-label",readerDark?"Hellen Hintergrund aktivieren":"Dunklen Hintergrund aktivieren");
 theme.title=readerDark?"Heller Hintergrund":"Schwarzer Hintergrund, weiße Noten";
}

function readerRows(events,marks,logicalWidth){
 const left=79,right=11, max=Math.max(1,Math.min(32,Math.floor((logicalWidth-left-right)/36)));
 const rows=[];let start=0;
 while(start<events.length){
  let end=Math.min(start+max,events.length);
  if(end<events.length){
   // Prefer full measures if the row is at least half filled.
   for(let j=end-1;j>=start+Math.floor(max/2);j--){if(marks[j]){end=j+1;break}}
  }
  rows.push({start,end,max});start=end;
 }
 return rows;
}
const rhythmLabel=d=>({"0.25":"¼","0.5":"½","0.75":"¾","1":"1","1.5":"1½","2":"2","3":"3","4":"4"})[d]||String(d);
/* Time-proportional TAB. All durations use exact integer sixteenth ticks.
   Each vertical guide is a beat; barlines occur only at real measure boundaries.
   At large zoom a long or dense measure can wrap at a beat without a fake barline. */
function rhythmLayout(available,zoomPercent,events=song.events,beats=song.beats,beatType=song.beatType){
 const beat=16/beatType, measure=beats*beat, gcd=(a,b)=>b?gcd(b,a%b):a;
 let t=0,sub=beat;
 const spans=events.map((event,i)=>{
  const d=Math.round(event.duration*4), start=t;t+=d;sub=gcd(sub,d);
  return {i,start,end:t,event};
 });
 const left=48,right=9,beatMin=Math.max(58,beat/sub*25);
 const physicalWidth=Math.max(1,Math.round(available));
 const w=Math.max(left+right+beatMin,Math.floor(physicalWidth/(zoomPercent/100)));
 const maxBeats=Math.max(1,Math.floor((w-left-right)/beatMin));
 const perRow=maxBeats>=beats?Math.max(beats,Math.floor(maxBeats/beats)*beats):maxBeats;
 const scale=(w-left-right)/(perRow*beat);
 const total=Math.ceil(t/measure)*measure;
 const rows=[];let cursor=0;
 while(cursor<total){
  const remainingInMeasure=measure-(cursor%measure);
  const length=perRow<beats?Math.min(perRow*beat,remainingInMeasure):perRow*beat;
  const end=Math.min(cursor+length,total);
  // A continuation is visual only, never a new sound or an extra event.
  const items=spans.filter(s=>s.start>=cursor&&s.start<end);
  const carry=spans.find(s=>s.start<cursor&&s.end>cursor)||null;
  rows.push({start:cursor,end,items,carry});
  cursor=end;
 }
 return {rows,beat,measure,sub,scale,w,left,right,physicalWidth,perRow};
}
function rhythmValue(value){
 const whole=Math.floor(value), frac=value-whole;
 const symbol=({"0.125":"⅛","0.25":"¼","0.375":"⅜","0.5":"½","0.625":"⅝","0.75":"¾","0.875":"⅞"})[String(frac)];
 return frac===0?String(whole):symbol?(whole?String(whole):"")+symbol:String(value);
}
function rhythmCount(offset,beat){
 if(offset===0)return "";
 if(offset===beat/2)return "+";
 if(offset===beat/4)return "e";
 if(offset===beat*3/4)return "a";
 return "·";
}
function rhythmHTML(available,zoomPercent,active=-1){
 const layout=rhythmLayout(available,zoomPercent),{rows,beat,measure,sub,scale,w,left,physicalWidth}=layout;
 const {pos}=scoreData();
 const ink="var(--reader-ink)",muted="var(--reader-muted)",paper="var(--reader-paper)",line="var(--reader-line)",grid="var(--rhythm-grid)",hold="var(--rhythm-hold)";
 const top=46,bottom=top+80,durationY=149,barY=161,height=175;
 const slot=scale*sub,offset=slot/2;
 return rows.map(({start,end,items,carry},row)=>{
  const x=t=>left+(t-start)*scale, right=x(end);
  const startIndex=items[0]?.i??carry?.i??song.events.length-1, endIndex=(items.at(-1)?.i??carry?.i??startIndex)+1;
  let s=`<svg class="staff-svg reader-system rhythm-system" data-start="${startIndex}" data-end="${endIndex}" data-tick-start="${start}" data-tick-end="${end}" width="${physicalWidth}" height="${(height*physicalWidth/w).toFixed(2)}" viewBox="0 0 ${w} ${height}" role="group" aria-label="Rhythmus-TAB, Takt ${Math.floor(start/measure)+1}, Zeile ${row+1}">`;
  s+=`<text x="5" y="12" font-size="12" font-weight="750" fill="${muted}">${song.beats}/${song.beatType}</text><text x="5" y="31" font-size="10" fill="${muted}">Zählzeit</text><text x="5" y="${durationY}" font-size="11" font-weight="700" fill="${muted}">Dauer</text>`;
  M.STRINGS.forEach((name,i)=>s+=`<text x="18" y="${top+i*16+4}" text-anchor="middle" font-family="system-ui" font-size="13" font-weight="650" fill="${muted}">${name}</text><line x1="30" x2="${right}" y1="${top+i*16}" y2="${top+i*16}" stroke="${line}"/>`);
  // The beat numbers and gridded subdivision labels stay aligned to every attack.
  for(let t=start;t<end;t+=sub){
   const b=t%beat, count=b===0?String(Math.floor((t%measure)/beat)+1):rhythmCount(b,beat);
   const main=b===0;
   if(main){
    s+=`<line class="rhythm-beat-guide" x1="${x(t)}" x2="${x(t)}" y1="37" y2="${barY+4}" stroke="${grid}" stroke-width="1" stroke-dasharray="2 4"/>`;
    if(t===start||t%measure===0)s+=`<text class="rhythm-measure-number" x="${x(t)+3}" y="12" font-size="11" font-weight="700" fill="${muted}">Takt ${Math.floor(t/measure)+1}${t%measure?" · Forts.":""}</text>`;
   }
   s+=`<text class="${main?"rhythm-beat-count":"rhythm-sub-count"}" data-count-tick="${t}" x="${x(t)+offset}" y="31" text-anchor="middle" font-size="${main?17:12}" font-weight="${main?800:600}" fill="${main?ink:muted}">${count}</text>`;
  }
  for(let t=Math.ceil(start/measure)*measure;t<=end;t+=measure){
   s+=`<line class="rhythm-barline" data-bar-tick="${t}" x1="${x(t)}" x2="${x(t)}" y1="37" y2="${barY+4}" stroke="${ink}" stroke-width="1.8"/>`;
  }
  function lengthBar(span,from,to){
   // Hollow/dashed rest bars distinguish silence from held sound.
   const aa=x(from)+2,bb=x(to)-2;
   return `<line class="rhythm-length" x1="${aa}" x2="${Math.max(aa,bb)}" y1="${barY}" y2="${barY}" stroke="${hold}" stroke-width="3" stroke-linecap="round"${span.event.midi===null?' stroke-dasharray="4 4"':""}/>`;
  }
  if(carry){
   const until=Math.min(carry.end,end);
   s+=`<g class="reader-hold ${carry.i===active?"active":""}" data-hold="${carry.i}" aria-hidden="true"><rect class="reader-highlight" x="${x(start)+1}" y="36" width="${Math.max(1,x(until)-x(start)-2)}" height="${height-40}" rx="5" fill="transparent"/>${lengthBar(carry,start,until)}</g>`;
  }
  items.forEach(span=>{
   const {i,event:e}=span, p=pos[i], cx=x(span.start)+offset, to=Math.min(span.end,end), hitWidth=Math.max(1,x(to)-x(span.start));
   s+=`<g class="reader-event note-hit ${i===active?"active":""}" tabindex="0" role="button" aria-label="${e.midi===null?"Pause":M.midiName(e.midi,e.flat)}, ${durName(e.duration)}, Ereignis ${i+1}" data-event="${i}" data-onset-tick="${span.start}"><rect class="reader-highlight hit-outline" x="${x(span.start)+1}" y="36" width="${Math.max(1,hitWidth-2)}" height="${height-40}" rx="5" fill="transparent"/>`;
   if(p){
    const y=top+p.s*16;
    s+=`<rect x="${cx-10}" y="${y-9}" width="20" height="18" rx="3" fill="${paper}"/><text class="rhythm-fret" x="${cx}" y="${y+5.5}" text-anchor="middle" font-family="system-ui" font-size="16" font-weight="800" fill="${ink}">${p.f}</text>`;
   }else if(e.midi===null){
    s+=`<rect x="${cx-10}" y="${top+33}" width="20" height="18" rx="3" fill="${paper}"/><text x="${cx}" y="${top+47}" text-anchor="middle" font-family="system-ui" font-size="15" font-weight="750" fill="${muted}">P</text>`;
   }else s+=`<text x="${cx}" y="${top+47}" text-anchor="middle" font-size="16" fill="var(--reader-red)">×</text>`;
   s+=`<text class="rhythm-duration-value" x="${cx}" y="${durationY}" text-anchor="middle" font-family="system-ui" font-size="15" font-weight="750" fill="${ink}">${rhythmValue((span.end-span.start)/beat)}</text>${lengthBar(span,span.start,to)}<rect x="${x(span.start)}" y="36" width="${hitWidth}" height="${height-40}" fill="transparent"/></g>`;
  });
  return s+"</svg>";
 }).join("");
}

function readerHTML(available,zoomPercent,mode,active=-1){
 if(mode==="rhythm")return rhythmHTML(available,zoomPercent,active);
 const zoom=zoomPercent/100, ink="var(--reader-ink)", muted="var(--reader-muted)", paper="var(--reader-paper)", line="var(--reader-line)", red="var(--reader-red)";
 const logicalWidth=Math.max(116,Math.floor(available/zoom));
 const {pos,marks}=scoreData(), notes=mode!=="tab",tabs=mode!=="notes",events=song.events;
 const rows=readerRows(events,marks,logicalWidth);
 const physicalWidth=Math.max(1,Math.round(available));
 const renderWidth=logicalWidth;
 return rows.map(({start,end,max},row)=>{
  const items=events.slice(start,end);
  const steps=items.filter(e=>e.midi!=null).map(e=>noteStep(e.midi,e.flat,true));
  const top=30+(Math.max(e4step+8,...steps)-e4step-8)*6,bottom=top+48,staffEnd=bottom+Math.max(0,e4step-Math.min(e4step,...steps))*6;
  const tabTop=notes?Math.max(staffEnd+31,bottom+36):23;
  const height=tabs?tabTop+80+38:Math.max(staffEnd+19,bottom+31);
  const w=renderWidth,left=79,right=11;
  // Full-width lines; leave some trailing space in short final systems.
  const finalShort=end===events.length&&items.length<max;
  const slots=finalShort?max:items.length,space=(w-left-right)/Math.max(1,slots);
  const label=mode==="notes"?"Notensystem":mode==="tab"?"Tabulatur":"Noten und Tabulatur";
  let s=`<svg class="staff-svg reader-system" data-start="${start}" data-end="${end}" width="${physicalWidth}" height="${(height*physicalWidth/w).toFixed(2)}" viewBox="0 0 ${w} ${height}" role="group" aria-label="${label}, Zeile ${row+1}">`;
  if(notes)s+=`${staffLines(7,w-7,top,line)}${clef(9,top-6,ink)}<text x="24" y="${bottom+23}" text-anchor="middle" font-size="10" fill="${muted}">8</text><text x="52" y="${top+20}" text-anchor="middle" font-size="18" font-weight="bold" fill="${ink}">${song.beats}</text><text x="52" y="${top+41}" text-anchor="middle" font-size="18" font-weight="bold" fill="${ink}">${song.beatType}</text>`;
  if(tabs){
   if(!notes)s+=`<text x="8" y="12" font-family="system-ui" font-size="10" font-weight="700" fill="${muted}">${song.beats}/${song.beatType}</text>`;
   M.STRINGS.forEach((name,i)=>s+=`<text x="18" y="${tabTop+i*16+4}" text-anchor="middle" font-family="system-ui" font-size="11" fill="${muted}">${name}</text><line x1="30" x2="${w-7}" y1="${tabTop+i*16}" y2="${tabTop+i*16}" stroke="${line}"/>`);
  }
  let prev={};
  if(start>0&&!marks[start-1]){for(let k=start-1;k>=0&&!marks[k];k--){const e=events[k];if(e.midi!==null){const p=M.pitch(e.midi+12,e.flat);if(prev[p.step]===undefined)prev[p.step]=p.alt;}}}
  items.forEach((e,j)=>{
   const i=start+j,x=left+(j+.5)*space,p=pos[i],color=ink;
   s+=`<g class="reader-event note-hit ${i===active?"active":""}" tabindex="0" role="button" aria-label="${e.midi===null?"Pause":M.midiName(e.midi,e.flat)}, ${durName(e.duration)}, Ereignis ${i+1}" data-event="${i}"><rect class="reader-highlight hit-outline" x="${x-space/2+1}" y="2" width="${Math.max(1,space-2)}" height="${height-4}" rx="5" fill="transparent"/>`;
   if(notes){
    if(e.midi===null)s+=drawRest(x,top+24,e.duration,color);
    else{const np=M.pitch(e.midi+12,e.flat),y=bottom-(np.step-e4step)*6,acc=np.alt||(prev[np.step]?2:0);s+=drawNote(x,y,top,bottom,{duration:e.duration,color,acc,paper});prev[np.step]=np.alt}
   }
   if(tabs){
    if(p){const y=tabTop+p.s*16;s+=`<rect x="${x-10}" y="${y-8}" width="20" height="16" rx="3" fill="${paper}"/><text x="${x}" y="${y+4}" font-size="14" text-anchor="middle" font-family="system-ui" font-weight="750" fill="${color}">${p.f}</text>`}
    else if(e.midi!==null)s+=`<text x="${x}" y="${tabTop+45}" font-size="16" text-anchor="middle" fill="${red}">×</text>`;
    else if(!notes)s+=`<rect x="${x-9}" y="${tabTop+32}" width="18" height="16" rx="3" fill="${paper}"/><text x="${x}" y="${tabTop+44}" text-anchor="middle" font-family="system-ui" font-size="11" fill="${muted}">P</text>`;
    s+=`<text x="${x}" y="${tabTop+103}" font-family="system-ui" font-size="15" font-weight="750" text-anchor="middle" fill="${ink}">${rhythmLabel(e.duration)}</text>`;
   }
   if(marks[i]){const xx=x+space/2-2;s+=`<path d="${notes?`M${xx} ${top}V${bottom}`:""} ${tabs?`M${xx} ${tabTop}V${tabTop+80}`:""}" stroke="${line}" stroke-width="1.2"/>`;prev={}}
   s+=`<rect x="${x-space/2}" y="2" width="${space}" height="${height-4}" fill="transparent"/></g>`;
  });
  return s+"</svg>";
 }).join("");
}
let sheetResize=null;
function sheetReader(){
 stopPlay();
 page(esc(song.title),"Notenblatt · "+song.beats+"/"+song.beatType+"-Takt · "+song.tempo+" BPM",`
 <section class="card reader-meta" id="reader-meta"><div class="section-title"><div class="actions"><a class="btn secondary" href="#library">← Bibliothek</a><a class="btn secondary" href="#editor">Bearbeiten</a><a class="btn secondary" href="#practice">Übungsstudio</a></div></div>${tempoControls()}</section>
 <div id="player-bar" class="player-bar reader-bar card">
 <div class="reader-tools"><div class="reader-modes" id="reader-modes" role="group" aria-label="Notenblatt-Ansicht">
 ${[["notes","Noten"],["tab","TAB"],["both","Beides"],["rhythm","Rhythmus"]].map(([value,label])=>`<button class="mode ${readerMode===value?"active":""}" data-reader-mode="${value}" aria-pressed="${readerMode===value}">${label}</button>`).join("")}</div>
 <div class="reader-zoom" id="reader-zoom"><button class="quiet" id="zoom-out" aria-label="Verkleinern">−</button><label class="reader-zoom-label"><span id="zoom-value">${readerZoom}%</span><input id="zoom-range" type="range" aria-label="Notengröße" min="60" max="200" step="10" value="${readerZoom}"></label><button class="quiet" id="zoom-in" aria-label="Vergrößern">+</button><button class="quiet" id="zoom-reset" aria-label="Zoom zurücksetzen">100%</button></div><div class="reader-actions"><button class="quiet" id="reader-theme" aria-pressed="false">☾ Dunkel</button><button class="quiet" id="reader-focus" aria-controls="reader-meta reader-modes reader-zoom" aria-expanded="true">⛶ Leiste ausblenden</button></div></div>
 ${transportHTML()}</div>
 <section class="card reader-paper"><div id="reader-warning"></div><div id="reader-score" aria-label="Vollständiges Notenblatt"></div><p class="small reader-legend" id="reader-legend"></p></section>`);
 const host=$("reader-score");
 let actualWidth=0;
 function show(i){
  host.querySelectorAll(".reader-event.active, .reader-hold.active").forEach(el=>el.classList.remove("active"));
  if(i>=0){host.querySelector(`[data-event="${i}"]`)?.classList.add("active");host.querySelectorAll(`[data-hold="${i}"]`).forEach(el=>el.classList.add("active"))}
 }
 const player=bindPlayer(show,"reader-score");
 function anchor(){
  const top=safeScrollTop(),rect=host.getBoundingClientRect();
  if(rect.top>=top)return null;
  const row=Array.from(host.querySelectorAll(".reader-system")).find(el=>el.getBoundingClientRect().bottom>top);
  return row?+row.dataset.start:null;
 }
 function render(keepPosition=false,anchorIndex=undefined){
  if(currentRoute!=="sheet")return;
  const index=anchorIndex!==undefined?anchorIndex:keepPosition?anchor():null;
  actualWidth=Math.max(160,host.clientWidth||Math.floor((window.innerWidth||700)-44));
  host.innerHTML=readerHTML(actualWidth,readerZoom,readerMode,playIndex);
  $("reader-legend").textContent=readerMode==="rhythm"?"Zählzeiten oben (+: und). Dauer unten in Zählzeiten · Linie = halten, P / gestrichelte Linie = Pause.":readerMode==="tab"?"P = Pause · Zahlen unter den Saiten = Dauer in Viertelschlägen.":readerMode==="both"?"Gitarrennotation und zugehörige TAB-Zeile · Dauer in Viertelschlägen.":"Gitarrennotation (eine Oktave höher geschrieben als klingend).";
  $("reader-warning").innerHTML=readerMode==="notes"?"":warnings();
  bindSvg("reader-score","[data-event]",el=>player.select(+el.dataset.event));
  if(index!==null){
   const el=host.querySelector(`[data-event="${playing&&playIndex>=0?playIndex:index}"]`);
   const r=el?.closest?.("svg")?.getBoundingClientRect();
   if(r)window.scrollBy?.({top:r.top-safeScrollTop(),left:0,behavior:"auto"});
  }
 }
 function updateZoom(value){
  readerZoom=M.clamp(Math.round(value/10)*10,60,200);
  $("zoom-range").value=String(readerZoom);$("zoom-value").textContent=readerZoom+"%";
  $("zoom-out").disabled=readerZoom<=60;$("zoom-in").disabled=readerZoom>=200;
  store("readerZoom",readerZoom);render(true);
 }
 document.querySelectorAll("[data-reader-mode]").forEach(b=>b.onclick=()=>{
  readerMode=b.dataset.readerMode;store("readerMode",readerMode);
  document.querySelectorAll("[data-reader-mode]").forEach(el=>{el.classList.toggle("active",el.dataset.readerMode===readerMode);el.setAttribute("aria-pressed",String(el.dataset.readerMode===readerMode))});
  render(true);
 });
 function toggleFocus(){
  const index=playing&&playIndex>=0?playIndex:anchor();
  readerFocus=!readerFocus;store("readerFocus",readerFocus);
  syncReaderAppearance();syncReaderButtons();player.buttons();
  render(false,index);
  if(index===null)window.scrollTo(0,0);
 }
 on("reader-focus","click",toggleFocus);
 on("reader-theme","click",()=>{readerDark=!readerDark;store("readerDark",readerDark);syncReaderAppearance();syncReaderButtons()});
 syncReaderAppearance();syncReaderButtons();
 on("zoom-out","click",()=>updateZoom(readerZoom-10));on("zoom-in","click",()=>updateZoom(readerZoom+10));on("zoom-reset","click",()=>updateZoom(100));
 on("zoom-range","input",e=>{$("zoom-value").textContent=e.target.value+"%"});
 on("zoom-range","change",e=>updateZoom(+e.target.value));
 // Two-finger gesture adjusts notation zoom, never the outer page width.
 let pinch=null;
 const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
 host.addEventListener("touchstart",e=>{if(e.touches.length===2){pinch={d:distance(e.touches),zoom:readerZoom,next:readerZoom};if(e.cancelable)e.preventDefault()}},{passive:false});
 host.addEventListener("touchmove",e=>{if(pinch&&e.touches.length===2){if(e.cancelable)e.preventDefault();pinch.next=M.clamp(Math.round(pinch.zoom*distance(e.touches)/Math.max(1,pinch.d)/10)*10,60,200);$("zoom-value").textContent=pinch.next+"%"}},{passive:false});
 host.addEventListener("touchend",e=>{if(pinch&&e.touches.length<2){if(e.cancelable)e.preventDefault();const next=pinch.next;pinch=null;updateZoom(next)}},{passive:false});
 host.addEventListener("touchcancel",()=>{pinch=null;$("zoom-value").textContent=readerZoom+"%"});
 // Re-typeset when rotating or resizing; keep the current event in view.
 if(sheetResize)sheetResize.disconnect();
 if(typeof ResizeObserver!=="undefined"){
  sheetResize=new ResizeObserver(()=>{if(currentRoute==="sheet"&&$("reader-score")===host&&host.clientWidth&&Math.abs(host.clientWidth-actualWidth)>1)render(true)});
  sheetResize.observe(host);
 }
 render();$("zoom-out").disabled=readerZoom<=60;$("zoom-in").disabled=readerZoom>=200;player.display(-1);player.buttons();
}
function libraryPage(){
 page("Bibliothek","Gespeicherte Stücke bleiben auf diesem Gerät. Exportiere sie als Sicherung oder zum Austausch.",`
 <section class="card"><div class="section-title"><h2>Meine Musikstücke</h2><a class="btn secondary" href="#import">↥ Importieren</a></div><div class="song-list">${library.length?library.map((v,i)=>`<div class="song"><div><h3>${esc(v.song.title)}</h3><span class="small">${v.song.events.length} Ereignisse · ${v.song.tempo} BPM</span></div><div class="actions"><button class="btn secondary" data-open="${i}">Bearbeiten</button><button class="btn secondary" data-sheet="${i}">Notenblatt</button><button class="btn" data-practice="${i}">Üben</button><button class="btn danger" data-remove="${i}">Löschen</button></div></div>`).join(""):'<div class="empty">Noch keine eigenen Stücke gespeichert. Erstelle eine Melodie im Noteneditor.</div>'}</div></section>
 <section class="card"><div class="section-title"><h2>Beispielübung</h2><span class="chip">Originales Übungsmaterial</span></div><div class="song"><div><h3>Erste Schritte</h3><p class="small">Einfache Melodie auf tiefen und mittleren Saiten.</p></div><div class="actions"><button id="sample-sheet" class="btn secondary">Notenblatt</button><button id="sample" class="btn">Üben</button></div></div></section>`);
 document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{let v=library[+b.dataset.open];useSong(v.song,v.id);go("editor")});
 document.querySelectorAll("[data-practice]").forEach(b=>b.onclick=()=>{let v=library[+b.dataset.practice];useSong(v.song,v.id);go("practice")});
 document.querySelectorAll("[data-sheet]").forEach(b=>b.onclick=()=>{let v=library[+b.dataset.sheet];useSong(v.song,v.id);go("sheet")});
 document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{let i=+b.dataset.remove;if(confirm("Dieses gespeicherte Stück wirklich löschen?")){if(currentId===library[i].id){currentId=null;persistDraft()}library.splice(i,1);store("library",library);libraryPage()}});
 on("sample","click",()=>{useSong(M.sample());go("practice")});
 on("sample-sheet","click",()=>{useSong(M.sample());go("sheet")});
}
const photoPrompt=`Lies das beigefügte Notenblatt als einstimmige Gitarrenmelodie. Gib mir eine Datei [Titel].tabstudio.json als gültiges JSON im folgenden Format. MIDI-Zahlen müssen klingende Tonhöhen sein (bei traditioneller Gitarrennotation eine Oktave tiefer als geschrieben; bei anderer Notation keine automatische Oktavverschiebung). Verwende null für Pausen. Dauer in Viertelschlägen: 0.25, 0.5, 0.75, 1, 1.5, 2, 3 oder 4. Zulässige MIDI-Werte 40–88. Setze flat bei Be-Vorzeichen auf true. Berücksichtige Taktart und Tempo. Frage bei unklarem Notensystem/Oktave nach und kennzeichne unsichere Stellen separat, statt Noten zu erfinden. Keine Akkorde, Mehrstimmigkeit, Triolen oder Haltebögen in dieser Version.
{"format":"tabstudio","version":1,"title":"Meine Melodie","tempo":80,"beats":4,"beatType":4,"events":[{"midi":64,"duration":1,"flat":false},{"midi":null,"duration":1}]}`;
async function clipboard(text){try{await navigator.clipboard.writeText(text);toast("Vorlage kopiert.")}catch{const box=$("modal-content");box.innerHTML="<h2>Import-Vorlage</h2><p>Text markieren und kopieren.</p><textarea id='copytext' rows='12' readonly></textarea>";$("copytext").value=text;$("modal").showModal();$("copytext").select()}}
function scan(){
 page("Noten scannen","Fotografiere ein Notenblatt oder wähle eine vorhandene Datei.",`
 <div class="alert"><strong>Fotoerkennung noch nicht integriert.</strong> In Version 1.0 dient dieser Bereich der Vorbereitung. Die Noten kannst du mit ChatGPT aus dem Foto übertragen lassen und anschließend als .tabstudio.json importieren. Ein Foto oder PDF wird nicht automatisch in Tabs umgewandelt.</div>
 <div class="split"><section class="card"><div class="section-title"><h2>Notenblatt auswählen</h2></div><div class="drop"><strong>Foto aufnehmen</strong><input id="camera" type="file" accept="image/*" capture="environment"><hr style="width:100%;margin:0"><strong>Bild oder PDF auswählen</strong><input id="scan-file" type="file" accept="image/*,application/pdf,.pdf"><p class="small">Deine Auswahl bleibt im Browser.</p></div><div id="preview"></div></section>
 <section class="card"><h2>Vom Foto zur Tabulatur</h2><ol><li>Notenblatt in ChatGPT hochladen.</li><li>Import-Vorlage kopieren und als Nachricht hinzufügen.</li><li>Die erzeugte JSON-Datei herunterladen.</li><li>In TabStudio importieren und Noten mit dem Original vergleichen.</li></ol><div class="actions"><button id="copy-prompt" class="btn secondary">Vorlage kopieren</button><a class="btn" href="#import">Datei importieren →</a></div><p class="hint">Alternativ kannst du Noten auch manuell im Editor eingeben.</p></section></div>`);
 function preview(file){if(!file)return;if(scanURL)URL.revokeObjectURL(scanURL);scanURL=URL.createObjectURL(file);$("preview").innerHTML=`<p class="small" style="margin-top:12px">${esc(file.name)}</p>`+(file.type.startsWith("image/")?`<img class="preview-img" src="${scanURL}" alt="Ausgewähltes Notenblatt">`:`<a class="btn secondary" target="_blank" rel="noopener" href="${scanURL}">PDF öffnen</a>`)}
 on("camera","change",e=>preview(e.target.files[0]));on("scan-file","change",e=>preview(e.target.files[0]));on("copy-prompt","click",()=>clipboard(photoPrompt));
}
function importPage(){
 page("Importieren","Lade eine Notendatei und übersetze die Melodie automatisch in Gitarrentabs.",`
 <section class="card"><div class="section-title"><h2>Notendatei</h2><span class="chip green">JSON · MusicXML</span></div><div class="drop"><strong>Datei auswählen</strong><input id="import-file" type="file" accept=".json,.xml,.musicxml,application/json,text/xml,application/xml"><p class="small">.tabstudio.json oder einfaches, unkomprimiertes MusicXML einer Melodiestimme.</p></div>
 <div class="form-row" style="margin-top:12px"><label class="ctrl">MusicXML-Tonhöhe<select id="xml-written"><option value="1">Gitarrennotation (Oktave tiefer klingend)</option><option value="0">Klingende Noten (z. B. Klavier)</option></select></label><button id="do-import" class="btn">Importieren</button></div><div id="import-status" role="status"></div><p class="small">Bei JSON sind MIDI-Tonhöhen immer klingend. Keine Akkorde, Mehrstimmigkeit, Triolen, Haltebögen oder Wiederholungszeichen in dieser Version.</p></section>
 <section class="card"><h2>JSON direkt einfügen</h2><p class="small" style="margin:8px 0">Du kannst auch den JSON-Text aus ChatGPT hier einfügen.</p><textarea id="paste" rows="8" placeholder='{"title":"Meine Melodie","tempo":80,"events":[{"midi":64,"duration":1}]}'></textarea><div class="actions" style="margin-top:10px"><button id="paste-import" class="btn">Text importieren</button><button id="import-example" class="btn secondary">Beispiel einsetzen</button></div></section>
 <section class="card"><h2>Foto oder PDF?</h2><p class="small" style="margin:8px 0 12px">Mit dem Scan-Modul kannst du dein Foto vorbereiten. Eine automatische Erkennung durch die App ist noch nicht verfügbar.</p><a class="btn secondary" href="#scan">Zum Scan-Modul →</a></section>`);
 function accept(s){useSong(s);toast("Import erfolgreich. Bitte erkannte Noten prüfen.");go("editor")}
 function error(e){$("import-status").innerHTML=`<p class="alert" role="alert">${esc(e.message||"Import fehlgeschlagen.")}</p>`;toast("Import fehlgeschlagen.")}
 on("do-import","click",async()=>{try{const f=$("import-file").files[0];if(!f)throw Error("Bitte zuerst eine Datei wählen.");if(f.size>2e6)throw Error("Datei ist zu groß (maximal 2 MB).");let text=await f.text();accept(f.name.toLowerCase().endsWith(".json")?M.validate(JSON.parse(text)):M.parseMusicXML(text,$("xml-written").value==="1"))}catch(e){error(e)}});
 on("paste-import","click",()=>{try{accept(M.validate(JSON.parse($("paste").value)))}catch(e){error(e)}});
 on("import-example","click",()=>$("paste").value=JSON.stringify(M.sample(),null,2));
}
/* Keep the display on only while TabStudio is in the foreground.
   The browser/device remains free to deny or revoke the wake lock. */
let keepDisplayOn=load("keepDisplayOn",true)!==false;
let wakeSentinel=null,wakePending=false,wakeGeneration=0,wakePageHidden=false,wakeFailed=false,wakeLastAttempt=0;
function wakeSupported(){return typeof navigator.wakeLock?.request==="function"}
function wakeVisible(){return !wakePageHidden&&document.visibilityState!=="hidden"}
function refreshWakeButton(){
 const b=$("wake-display");if(!b)return;
 const supported=wakeSupported(),active=!!wakeSentinel&&!wakeSentinel.released;
 b.setAttribute("aria-pressed",String(supported&&keepDisplayOn));
 b.dataset.active=String(active);
 if(!supported){b.textContent="☀ Display";b.title="Dieser Browser unterstützt das Wachhalten des Bildschirms nicht."}
 else if(!keepDisplayOn){b.textContent="☾ Auto";b.title="Normale Bildschirmabschaltung – antippen, um den Bildschirm wach zu halten."}
 else if(active){b.textContent="☀ Wach";b.title="Bildschirm wird wach gehalten – antippen für normale Abschaltung."}
 else if(wakeFailed){b.textContent="☀ Inaktiv";b.title="Bildschirm konnte nicht wach gehalten werden. Browser bzw. Energiesparmodus prüfen."}
 else {b.textContent="☀ Wartet";b.title="Bildschirm wach halten – wartet auf Freigabe."}
 b.setAttribute("aria-label",b.title);
}
async function requestWake(force=false,notifyUser=false){
 if(!wakeSupported()||!keepDisplayOn||!wakeVisible()||wakePending||(wakeSentinel&&!wakeSentinel.released)){refreshWakeButton();return}
 if(!force&&Date.now()-wakeLastAttempt<3000)return;
 wakeLastAttempt=Date.now();wakePending=true;wakeFailed=false;refreshWakeButton();
 const generation=wakeGeneration;
 try{
  const lock=await navigator.wakeLock.request("screen");
  if(generation!==wakeGeneration||!keepDisplayOn||!wakeVisible()){
   if(!lock.released)await lock.release();return;
  }
  if(lock.released){wakeFailed=true;return}
  wakeSentinel=lock;
  lock.addEventListener("release",()=>{
   if(wakeSentinel===lock){wakeSentinel=null;wakeFailed=wakeVisible()&&keepDisplayOn;refreshWakeButton()}
  });
  if(notifyUser)toast("Bildschirm bleibt beim Verwenden von TabStudio an.");
 }catch{
  if(generation===wakeGeneration&&keepDisplayOn&&wakeVisible()){
   wakeFailed=true;
   if(notifyUser)toast("Wachhalten nicht möglich. Prüfe Browser und Energiesparmodus.");
  }
 }finally{
  wakePending=false;refreshWakeButton();
  // A visibility change or toggle may have happened during the async request.
  if(generation!==wakeGeneration&&keepDisplayOn&&wakeVisible())void requestWake(true);
 }
}
async function releaseWake(){
 wakeGeneration++;const lock=wakeSentinel;wakeSentinel=null;wakeFailed=false;refreshWakeButton();
 if(lock&&!lock.released){try{await lock.release()}catch{/* Already revoked by the OS. */}}
}
function initializeWake(){
 refreshWakeButton();
 const b=$("wake-display");if(b)b.onclick=()=>{
  if(!wakeSupported()){toast("Dein Browser unterstützt diese Funktion nicht. Nutze ggf. die Display-Einstellungen deines Handys.");return}
  keepDisplayOn=!keepDisplayOn;store("keepDisplayOn",keepDisplayOn);
  if(keepDisplayOn){void requestWake(true,true)}
  else{void releaseWake();toast("Normale Bildschirmabschaltung wieder aktiv.")}
 };
 document.addEventListener?.("visibilitychange",()=>{
  if(wakeVisible())void requestWake(true);else void releaseWake();
 });
 window.addEventListener("pagehide",()=>{wakePageHidden=true;void releaseWake()});
 window.addEventListener("pageshow",()=>{wakePageHidden=false;void requestWake(true)});
 // Some browsers only grant the lock after interaction or revoke it if battery is low.
 // Retry, with a throttle, when the user returns or interacts.
 window.addEventListener("focus",()=>{void requestWake(true)});
 document.addEventListener?.("click",()=>{void requestWake(false)});
 document.addEventListener?.("keydown",()=>{void requestWake(false)});
 void requestWake(true);
}
$("mute").onclick=()=>{settings.muted=!settings.muted;saveSettings();if(settings.muted)stopVoices()};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvent=e;$("install").hidden=false});
$("install").onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$("install").hidden=true}};
window.addEventListener("appinstalled",()=>{$("install").hidden=true});
if("serviceWorker"in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
saveSettings();renderRoute();initializeWake();
