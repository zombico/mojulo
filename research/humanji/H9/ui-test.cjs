const fs=require('fs'),assert=require('node:assert/strict'),els={},noop=()=>{},requestAnimationFrame=noop
const ctx=new Proxy({},{get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop:noop}):noop})
const document={getElementById:id=>els[id]??={getContext:()=>ctx,setAttribute:noop,value:id==='mass'?2:1},querySelectorAll:()=>[]}
eval(fs.readFileSync('Humanji-09.html','utf8').split('<script>')[1].split('</script>')[0]+`
assert.equal($('drift').textContent,'0.00%')
$('free').onclick();assert.equal($('drift').textContent,'-11.45%')
$('lock').onclick();seek(0);$('play').onclick()
for(let i=0;i<361;i++)tick(i*1000/60)
$('mass').value=5;$('speed').value=2;rebuild()
console.log(Math.max(...cache.map(v=>len(v.moments[2]))))
`)
