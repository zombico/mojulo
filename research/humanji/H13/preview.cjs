const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('node:assert/strict')
const els={},defaults={mass:'6',speed:'.5',release:'2',mode:'both'},get=id=>els[id]??={value:defaults[id]||'',checked:false,getContext:()=>createCanvas(id==='chart'?1800:1000,id==='chart'?380:692).getContext('2d')}
const document={getElementById:get},requestAnimationFrame=()=>{}
eval(fs.readFileSync('Humanji-13.html','utf8').split('<script>')[1].split('</script>')[0]+`
const same=()=>views[0].canvas.toBuffer('image/png').equals(views[1].canvas.toBuffer('image/png'))
$('drop').onclick();assert(same())
$('reveal').onclick();$('peak').onclick();assert(!same())
let out=createCanvas(1000,903),ctx=out.getContext('2d')
for(let row of [0,1]){
 seek(2+.2*row)
 views.forEach((c,i)=>ctx.drawImage(c.canvas,i*500,row*346,500,346))
}
ctx.drawImage(graph.canvas,0,692,1000,211)
fs.writeFileSync('/tmp/h13.png',out.toBuffer('image/png'))
for(let m of Object.keys(mappings)){
 $('mode').value=m;$('mode').onchange()
 if(m==='none')assert(same())
 $('release').value=1.25;$('release').oninput()
}
$('reset').onclick();$('play').onclick();animate(previous+11000);assert(!playing&&time===5)
`)
