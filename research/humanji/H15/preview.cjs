const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('node:assert/strict')
const els={},get=id=>els[id]??={getContext:()=>id==='force'?createCanvas(1800,270).getContext('2d'):createCanvas(900,900).getContext('2d'),children:[],value:id==='speed'?'1':'',dataset:{}}
const document={getElementById:get},requestAnimationFrame=()=>{}
eval(fs.readFileSync('Humanji-15.html','utf8').split('<script>')[1].split('</script>')[0]+`
const c=createCanvas(1000,1135),d=c.getContext('2d');d.fillStyle='#fffdf6';d.fillRect(0,0,1000,1135)
assert.equal(tests.length,6)
for(let [i,u] of [3.23,5].entries()){
 seek(u);ctx.forEach((a,k)=>d.drawImage(a.canvas,k*500,i*500,500,500))
}
d.drawImage(chart.canvas,50,1000,900,135)
fs.writeFileSync('/tmp/h15.png',c.toBuffer('image/png'))
$('learn').onclick();assert.equal(tests.length,1)
$('limit').onclick();assert($('learn').disabled)
$('match').onclick();$('play').onclick();tick(prev+10000);assert(t===seconds&&!playing)
$('one').checked=true;$('mass').value=6;solve();assert.equal(takes[1].state,'Limit reached')
`)
