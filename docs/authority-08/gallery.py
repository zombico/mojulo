from study import *
groups=[]
rng=random.Random(801)
for j in jobs:
    batch=[(d,j) for d in arms]
    rng.shuffle(batch)
    groups.extend([batch[k:k+2] for k in (0,2,4)])
rng.shuffle(groups)
order=[x for group in groups for x in group]
images=[art(*x) for x in order]
labels=[arms[d] for d,j in order]
refs=''.join('<div><h3>Studio '+letter+'</h3><div class="pair">'+''.join(art(d,j) for j in ('jetty','bell'))+'</div></div>' for d,letter in [('north','A'),('south','B')])
page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Light & distance · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:22px 4%;max-width:1240px;background:#f2efe6;color:#101d2b;font:16px system-ui}
header,nav{display:flex;align-items:center;justify-content:space-between;gap:7px}header,small,h3{font:bold 12px monospace;letter-spacing:1.3px;text-transform:uppercase}header{border-bottom:1px solid;padding-bottom:10px}
h1{font:normal clamp(30px,4vw,56px) Georgia;letter-spacing:-.035em;margin:16px 0 8px}p{line-height:1.5;margin:8px 0}h3{margin:9px 0}
.row,.pair,.results{display:grid;grid-template-columns:1fr 1fr;gap:18px}.pair{gap:5px}main,section{margin:25px 0}#works{margin:14px 0 20px}
button{cursor:pointer;border:1px solid #132330;color:inherit;background:transparent;font:600 15px system-ui;padding:10px 12px}button:hover,button:focus-visible,.active{background:#132330;color:white}button:disabled{opacity:.4}.opts{margin-top:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px}#next{background:#a53724;color:white;border-color:#a53724}.results{grid-template-columns:repeat(3,1fr);font-size:14px}#summary{font:26px Georgia}aside{border-top:1px solid;padding:14px 0}
@media(max-width:700px){body{padding:10px 3%}.row{gap:7px}.pair{grid-template-columns:1fr}.opts{grid-template-columns:1fr 1fr}button{padding:9px 4px;font-size:13px}.results{grid-template-columns:1fr 1fr;gap:10px}p{font-size:14px}}
</style>
<header><span>Mojulo / Authority 08</span><span>Blind review</span></header>
<h1>Light &amp; distance</h1>
<p>Compare each new print with the four originals. Which studio does it resemble? A pair can get the same answer. Some directors inherited no studio notes.</p>
<div class="row">REFERENCES</div>
<main><header><span id="counter"></span><span id="done"></span></header><div id="works" class="row"></div>
<nav><button id="back">← Previous</button><button id="next">Next pair →</button></nav>
<p>Choose <b>Both</b> for a clear resemblance to both studios, or <b>Neither</b> if you see no distinctive match. Your choices stay on this page.</p></main>
<section hidden><h2>Your eye vs. the handoffs</h2><div id="summary"></div><p id="details"></p><p>Neutral means the director received no handoff. It does not mean the print should look neutral. Both and Neither are recorded as open judgments.</p><div class="results"></div>
<aside><button onclick="location.reload()">Start again</button></aside></section>
<script>
const pics=IMAGES, source=LABELS, votes=Array(12).fill(''), el=id=>document.getElementById(id);
let i=0;
function draw(){
el('counter').textContent='Pair '+(i+1)+' / 6';
el('done').textContent=votes.filter(Boolean).length+' of 12 judged';
el('works').innerHTML=[2*i,2*i+1].map(j=>'<div>'+pics[j]+'<div class="opts">'+['A','B','Both','Neither'].map(v=>'<button class="'+(votes[j]===v?'active':'')+'" aria-pressed="'+(votes[j]===v)+'" onclick="pick('+j+',this.textContent)">'+v+'</button>').join('')+'</div></div>').join('');
el('back').disabled=i===0;el('next').disabled=!(votes[2*i]&&votes[2*i+1]);el('next').textContent=i===5?'Reveal handoffs':'Next pair →'}
function pick(j,v){votes[j]=v;draw()}
el('back').onclick=()=>{i--;draw()};
el('next').onclick=()=>{if(i<5){i++;draw();return}
document.querySelector('main').hidden=true;const s=document.querySelector('section');s.hidden=false;
const count=(a,v)=>source.filter((x,j)=>x===a&&votes[j]===v).length;
el('summary').textContent='A matched '+count('A','A')+'/4   ·   B matched '+count('B','B')+'/4';
el('details').textContent='Of four neutral works, you chose A for '+count('neutral','A')+' and B for '+count('neutral','B')+'. You chose B for '+votes.filter(v=>v==='B').length+' of all 12 prints.';
document.querySelector('.results').innerHTML=pics.map((pic,j)=>'<div>'+pic+'<p>'+ (j+1)+' · '+(source[j]==='neutral'?'Neutral':'Studio '+source[j])+' / You chose '+votes[j]+'</p></div>').join('');s.scrollIntoView()};draw()
</script></html>"""
Path(sys.argv[1]).write_text(page.replace('REFERENCES',refs).replace('IMAGES',json.dumps(images)).replace('LABELS',json.dumps(labels)))
