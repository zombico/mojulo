// Keep the image comparisons accessible without a hardware WebGL context.
import fs from 'node:fs'
const [page,folder,out]=process.argv.slice(2)
const html=fs.readFileSync(page,'utf8')
const images=Array.from({length:6},(_,i)=>fs.readFileSync(folder+'/fit'+i+'.jpg').toString('base64'))
const header=html.slice(0,html.indexOf('<main>'))
const preview=header+`
<main id="stills">
<header><h1>Six faces</h1><small>MOJULO   /   SAND   01</small></header>
<nav id="cast"></nav>
<header style="margin:0 0 10px"><small>01　 BASE MATERIAL</small><small>02　 FITTED SAND</small></header>
<img style="width:100%;border-radius:8px" id="still" alt="Matched portrait comparison">
<nav><button id="live">Launch live 3D</button> <span>“Look up. The lights are back.”　 /　1.033 s</span></nav>
<footer>Silent playback requires hardware-accelerated WebGL 2. Use the timeline to scrub both faces together.</footer>
</main>
<style>#cast button[aria-pressed=true]{background:#e1b78d;color:#151618}#live{border-color:#e1b78d}</style>
<script>
const plates=${JSON.stringify(images)};
let chosen=0;
const menu=document.getElementById('cast');
['Ama · 32','Erik · 54','Ren · 27','Leela · 44','Nora · 65','Rafi · 37'].forEach((label,i)=>{
 const b=document.createElement('button');b.textContent=label;menu.append(b);
 b.onclick=()=>{chosen=i;document.getElementById('still').src='data:image/jpeg;base64,'+plates[i];
 for(const c of menu.children)c.setAttribute('aria-pressed',String(c===b))};
});
menu.firstChild.click();
document.getElementById('live').onclick=()=>{
 document.getElementById('live').textContent='Loading…';
 window.initial=chosen;
 const entry=document.createElement('script');entry.type='module';entry.textContent=document.getElementById('code').textContent;
 document.body.append(entry);
};
</script>`
const body=html.slice(html.indexOf('<main>')).replace('<main>','<main style="display:none" id="player">').replace('<script type=module>','<script type="text/plain" id="code">').replace('await choose(0);','await choose(window.initial);').replace('window.study={choose,seek,gl,track};',`
window.study={choose,seek,gl,track};
$('stills').style.display='none';$('player').style.display='block';
`).replace('<h1 id="title">Six faces</h1>','<button onclick="location.reload()">← Gallery</button>').replace('e=>document.getElementById(\'status\').textContent=e.message','e=>document.getElementById("live").textContent=e.message')
fs.writeFileSync(out,preview+body)
