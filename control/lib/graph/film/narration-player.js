// Portable review page. The outcome already contains the picture and one WAV per language.
// Keep translated text out of executable markup, including inline subtitle strings.
export function narrationPlayer({title, languages, audio}) {
  const data = JSON.stringify({title,languages,audio}).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Animation Studio</title><style>
*{box-sizing:border-box}body{background:#10131c;color:#fff4dc;font:16px/1.5 system-ui;margin:auto;max-width:1250px;padding:4vw}
h1{font:italic 40px Georgia;margin:0 0 1rem}h2{font:26px Georgia;margin:0 0 1rem}
main{display:grid;grid-template-columns:minmax(0,2fr) minmax(280px,1fr);gap:24px}video{width:100%;display:block;border-radius:12px;background:#05070b}
nav{display:flex;gap:16px;flex-wrap:wrap;margin-top:18px;align-items:center}label{display:grid;gap:6px}
button,select{font:inherit;text-align:left;color:inherit;background:#1b2230;border:1px solid #526276;border-radius:8px;padding:10px;cursor:pointer}
button{width:100%;margin:3px 0}button[aria-current=true]{background:#244948;border-color:#99e4cf}
time,a{color:#a5f1d5;margin-right:10px}input{accent-color:#9fedd0}*:focus-visible{outline:3px solid #ffb565;outline-offset:2px}
#lines{max-height:64vh;overflow:auto;padding:4px}#sub{min-height:4em;font-size:19px;text-align:center;padding:.7rem;background:#090e17}
@media(max-width:850px){main{grid-template-columns:1fr}#lines{max-height:none}}</style>
<h1></h1><main><section><video src="motion.mp4" playsinline muted preload="metadata" controls></video>
<audio hidden></audio><div id="sub" aria-hidden="true"></div>
<nav><label><span id="voice"></span><select id="lang"></select></label><label><span id="cc"></span><select id="cap"></select></label>
<label><span id="vol"></span><input id="gain" type="range" min="0" max="100" value="90"></label></nav></section>
<aside><h2></h2><div id="lines"></div><p><a href="transcript.json" download>JSON</a><a id="download" download>WebVTT</a></p></aside></main>
<script>
const {title,languages,audio}=${data};
const $=id=>document.getElementById(id),v=document.querySelector('video'),a=document.querySelector('audio');
const lang=$('lang'),cap=$('cap'),lines=$('lines'),labels={en:['Voice','Captions','Volume','Transcript','Off'],fr:['Voix','Sous-titres','Volume','Transcription','Sans'],es:['Voz','Subtítulos','Volumen','Transcripción','Sin subtítulos']};
document.title=document.querySelector('h1').textContent=title;v.setAttribute('aria-label',title);
for(const k in audio){
 let name=k;try{name=new Intl.DisplayNames([k],{type:'language'}).of(k)}catch{}
 lang.add(new Option(name,k));cap.add(new Option(name,k));
}
cap.add(new Option('Off',''));
function sync(){
 if(Math.abs(v.currentTime-a.currentTime)>.1)a.currentTime=v.currentTime;
 a.playbackRate=v.playbackRate;
}
function resume(){
 sync();
 if(!v.paused&&!v.seeking)a.play().catch(()=>{});
}
function highlight(){
 const i=languages[lang.value].findIndex(q=>q.start<=v.currentTime&&q.end>v.currentTime);
 Array.from(lines.children).forEach((el,k)=>el.setAttribute('aria-current',String(k===i)));
 $('sub').textContent=languages[cap.value]?.find(q=>q.start<=v.currentTime&&q.end>v.currentTime)?.text??'';
}
function change(){
 const k=lang.value,ui=labels[k.split('-')[0]]??labels.en;
 document.documentElement.lang=labels[k.split('-')[0]]?k:'en';
 ['voice','cc','vol'].forEach((id,i)=>$(id).textContent=ui[i]);
 document.querySelector('h2').textContent=ui[3];cap.options[cap.length-1].textContent=ui[4];
 lines.replaceChildren();lines.lang=k;
 for(const q of languages[k]){
  const b=document.createElement('button'),time=document.createElement('time');
  time.dateTime='PT'+q.start+'S';time.textContent=Math.floor(q.start/60)+':'+String(Math.floor(q.start%60)).padStart(2,'0');
  b.append(time,q.text);b.onclick=()=>{v.currentTime=q.start;v.play()};lines.append(b);
 }
 $('download').href=audio[k].captions.slice(0,-3)+'vtt';
 a.src=audio[k].audio;sync();resume();highlight();
}
let independent=false;
cap.onchange=()=>{independent=true;$('sub').lang=cap.value;highlight()};
lang.onchange=()=>{if(!independent)cap.value=lang.value;$('sub').lang=cap.value;change()};
$('gain').oninput=()=>a.volume=$('gain').value/100;
v.onvolumechange=()=>{if(!v.muted){v.muted=true;$('gain').focus()}};
v.onplay=v.onplaying=resume;v.onpause=v.onwaiting=v.onseeking=()=>a.pause();
v.onratechange=sync;v.onseeked=resume;v.ontimeupdate=()=>{sync();highlight()};
$('gain').oninput();lang.onchange();
</script></html>`;
}
