// Bake four camera stops into a lightweight viewer. The WebGL player uses
// the same camera and performance, and can sweep continuously between views.
import fs from 'node:fs'
const [source,dir,out]=process.argv.slice(2)
const html=fs.readFileSync(source,'utf8')
const params=JSON.parse(html.match(/const orbit=(.*?);let subject/)[1])
const actors=JSON.parse(html.split('const {actors,track,cues}=')[1].split(';\n')[0]).actors
const skin=process.argv.includes('--skin')
const wrap=process.argv.includes('--mouth')
const chin=wrap||process.argv.includes('--chin')
const cheek=process.argv.includes('--cheek')
const lid=process.argv.includes('--lid')
const angles=[0,-48,-66,-87]
const images=params.map(({setback},i)=>angles.map(a=>fs.readFileSync(dir+'/'+[i,a,setback].join(',')+'.jpg').toString('base64')))
const pre=html.slice(0,html.indexOf('<main>'))+`
<style>button[aria-pressed=true]{background:#e5ba91;color:#151618}#live{border-color:#e5ba91}#turn{margin-bottom:14px}#turn span{margin-left:auto}#still{display:block;width:100%;border-radius:8px}</style>
<main id="stills">
<header><h1>${skin?'Portrait to neck':wrap?'Mouth in motion':chin?'Chin contour':cheek?'Lower cheek and temple':'Under the eye'}</h1><small>SAND　 /　 ${skin?'SKIN STUDY':lid?'LID STUDY':'PROFILE STUDY'}</small></header>
<nav id="people"></nav>
<nav id="turn"></nav>
<header style="margin-bottom:10px"><small>01　 ${skin?'PORTRAIT FIT':wrap?'CHIN FIT':chin?'CHEEK FIT':cheek?'LID FIT':lid?'PRIOR FIT':'ORIGINAL'}</small><small id="change"></small></header>
<img id="still" alt="Same Sand portrait before and after the surface adjustment">
<nav><button id="live">Launch live 3D</button> “Look up. The lights are back.”　/　1.033 s</nav>
<footer>Camera and lighting are locked within each pair. ${skin?'Both views use the same face and mouth fit. Launch live 3D to adjust skin transfer.':wrap?'Launch live 3D to step through four speech frames.':chin?'Both sides retain the cheek and temple corrections.':'The number is the maximum setback in model space.'} Live playback requires WebGL 2.</footer>
</main>
<script>
const plates=${JSON.stringify(images)}, mm=${JSON.stringify(params.map(p=>p.setback))};
const el=id=>document.getElementById(id);
window.initial=${skin?1:chin?0:cheek?2:lid?5:3}; window.degrees=-66;
let angle=2;
function update(){
 el('still').src='data:image/jpeg;base64,'+plates[window.initial][angle];
 el('change').textContent=${skin}?'02　 EXTENDED SKIN':${wrap}?'02　 FITTED MOUTH':${chin}?'02　 ROUNDED CHIN':${cheek}?'02　 CHEEK + TEMPLE　 /　 4.5 mm':'02　 ${lid?"LID BLEND　 /　 BOTH":"SETBACK"}　 /　 '+mm[window.initial]+' mm';
}
function buttons(id,names,active,fn){
 const parent=el(id);
 names.forEach((name,i)=>{
 const btn=document.createElement('button');btn.textContent=name;parent.append(btn);
 btn.setAttribute('aria-pressed',String(active===i));
 btn.onclick=()=>{fn(i);for(const b of parent.children)b.setAttribute('aria-pressed',String(b===btn));update()};
 });
}
buttons('people',${JSON.stringify(actors.map(a=>a.name))},window.initial,i=>window.initial=i);
buttons('turn',['Front','48°','66°','87°'],2,i=>{angle=i;window.degrees=${JSON.stringify(angles)}[i]});
update();
el('live').onclick=()=>{
 el('live').disabled=true;el('live').textContent='Loading…';
 const script=document.createElement('script');script.type='module';script.textContent=el('code').textContent;document.body.append(script);
};
</script>`
const body=html.slice(html.indexOf('<main>')).replace('<main>','<main id="player" style="display:none">')
.replace('<script type=module>','<script type="text/plain" id="code">')
.replace('await choose(3);', "$('yaw').value=window.degrees;await choose(window.initial);")
.replace('window.study={choose,seek,gl,track};', "window.study={choose,seek,gl,track}; $('stills').style.display='none'; $('player').style.display='block';")
.replace('<h1 id="title">Six faces</h1>', '<button onclick="location.reload()">← Gallery</button>')
.replace("e=>document.getElementById('status').textContent=e.message","e=>document.getElementById('live').textContent=e.message")
fs.writeFileSync(out,pre+body)
