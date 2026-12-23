const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('node:assert/strict')
const els={},get=id=>els[id]??={getContext:()=>createCanvas(900,900).getContext('2d'),value:({speed:'1',mode:'shell',control:'fresh'})[id],checked:true}
const document={getElementById:get},requestAnimationFrame=()=>{}
eval(fs.readFileSync('Humanji-16.html','utf8').split('<script>')[1].split('</script>')[0]+`
const c=createCanvas(1000,1000),d=c.getContext('2d')
assert.equal(rows[1].pulls,1)
for(let [i,time] of [1.78,.713].entries()){
 if(i)select(11)
 t=time;draw();ctx.forEach((a,k)=>d.drawImage(a.canvas,k*500,i*500,500,500))
}
fs.writeFileSync('/tmp/h16.png',c.toBuffer('image/png'))
select(12);assert.equal(rows[1].pulls,3);$('exception').checked=false;loadRuns();assert.equal(rows[1].pulls,1)
$('watch').onclick();for(let i=0;i<18;i++)tick(prev+9000)
assert(!playing&&index===17)
`)
