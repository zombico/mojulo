const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('node:assert/strict')
const els={},get=id=>els[id]??={getContext:()=>createCanvas(900,900).getContext('2d')}
const document={getElementById:get},requestAnimationFrame=()=>{}
eval(fs.readFileSync('Humanji-14.html','utf8').split('<script>')[1].split('</script>')[0]+`
const c=createCanvas(1000,500)
ctx.forEach((d,i)=>c.getContext('2d').drawImage(d.canvas,i*500,0,500,500))
fs.writeFileSync('/tmp/h14.png',c.toBuffer('image/png'))
assert.equal(runs[0][3].winner.arm,'B')
assert.equal(runs[1][3].winner.arm,'R')
$('stop').onclick();assert(!runs[0][5].winner);assert(runs[1][5].winner)
$('stance').onclick();$('series').onclick();for(let i=0;i<570;i++)tick(prev+100)
assert(index===13&&!playing)
$('swap').onclick();$('tracks').onclick({target:{dataset:{index:'1'}}})
assert.equal(runs[0][index].winner.arm,'L')
fs.writeFileSync('/tmp/left.png',ctx[0].canvas.toBuffer('image/png'))
`)
