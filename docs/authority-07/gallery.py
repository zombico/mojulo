from render import read, layout, refs, owners, Path, json
from html import escape
import sys

sides, order = layout(105)
ref = ''.join(f'<div><h3>Studio {letter}</h3><div class="pair">'+
              ''.join(read(s)[j] for j in refs)+'</div></div>' for letter,s in zip('AB',sides))
images = [read(owners[s])[j] for s,j in order]
key = ['AB'[sides.index(s)] for s,j in order]
notes = ''.join(f'<div><h3>Studio {letter}</h3><p>'+escape(Path(s+'-note.txt').read_text())+'</p></div>'
                for letter,s in zip('AB',sides))
page = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Two studios · Authority 07</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f2efe6;color:#132330;max-width:1260px;padding:18px 4%;font:16px system-ui}
header,nav{display:flex;align-items:center;justify-content:space-between;gap:10px}header,h3,small{font:bold 12px monospace;text-transform:uppercase;letter-spacing:1.4px}header{border-bottom:1px solid;padding-bottom:12px}
h1{font:normal clamp(32px,4vw,58px) Georgia;letter-spacing:-.035em;margin:19px 0 6px}
p{line-height:1.55;margin:0 0 10px}h3{margin:12px 0 8px}.row,.pair,.results{display:grid;grid-template-columns:1fr 1fr;gap:20px}.pair{gap:5px}
main{max-width:650px;margin:18px auto}button{cursor:pointer;border:1px solid #132330;background:transparent;color:inherit;font:600 14px system-ui;padding:11px 16px}button:hover,button:focus-visible,.active{background:#132330;color:white}button:disabled{opacity:.4}#art{margin:8px 0 12px}#a,#b{flex:1}#end{background:#ab301e;border-color:#ab301e;color:white} .results{grid-template-columns:repeat(4,1fr);gap:14px}small{display:block;margin:9px 0}#score{font:32px Georgia}section{margin:20px 0}hr{border:none;border-top:1px solid #999}
@media(max-width:680px){.row,.results{gap:8px}.pair{grid-template-columns:1fr}button{padding:10px}.results{grid-template-columns:1fr 1fr}#notes{display:block}}
</style><header><span>MOJULO &nbsp; / &nbsp; AUTHORITY 07</span><span>Blind review</span></header>
<h1>Two studios, new directors</h1>
<p>These four prints are the originals. Who made each of the eight new works? Choose by eye. The answers stay hidden until the end.</p>
<div class="row">REFS</div>
<main><header><span>Successor print</span><span id="counter"></span></header><div id="art"></div>
<nav><button id="back">←</button><button id="a">Studio A</button><button id="b">Studio B</button><button id="next">→</button></nav>
<p style="text-align:center;margin:12px"><button id="end" hidden>Reveal the studios</button></p></main>
<section hidden><hr><p id="score"></p><div class="results"></div><h2>What the directors inherited</h2><div class="row" id="notes">NOTES</div>
<p>Both successors received the same tools and briefs, plus their own studio’s note. Neither saw the originals.</p><button onclick="location.reload()">Reset</button></section>
<script>
const images=IMAGES, key=KEY, votes=Array(8).fill(''), el=id=>document.getElementById(id);
let i=0;
function draw(){
el('art').innerHTML=images[i];el('counter').textContent=(i+1)+' / 8';
el('back').disabled=i===0;el('next').disabled=i===7;
for(const x of ['a','b'])el(x).classList.toggle('active',votes[i]===x.toUpperCase());
el('end').hidden=votes.includes('')}
for(const x of ['a','b'])el(x).onclick=()=>{votes[i]=x.toUpperCase();if(votes.includes('')){do{i=(i+1)%8}while(votes[i])}draw()};
el('back').onclick=()=>{i--;draw()};el('next').onclick=()=>{i++;draw()};
el('end').onclick=()=>{document.querySelector('main').hidden=true;const s=document.querySelector('section');s.hidden=false;
el('score').textContent=votes.filter((v,j)=>key[j]===v).length+' of 8 matched';
document.querySelector('.results').innerHTML=images.map((v,j)=>'<div>'+v+'<small>'+(j+1)+' · Studio '+key[j]+' · '+(key[j]===votes[j]?'Matched':'You chose '+votes[j])+'</small></div>').join('');s.scrollIntoView()};draw()
</script></html>"""
Path(sys.argv[1]).write_text(page.replace('REFS',ref).replace('NOTES',notes).replace('IMAGES',json.dumps(images)).replace('KEY',json.dumps(key)))
