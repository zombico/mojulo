const fs=require('fs'),assert=require('node:assert/strict'),els={},noop=()=>{},requestAnimationFrame=noop
const ctx=new Proxy({},{get:()=>noop})
const document={getElementById:id=>els[id]??={getContext:()=>ctx,setAttribute:noop,value:({hands:'2',space:'2',budget:'1',mass:'10',tray:'0'})[id]},querySelectorAll:()=>[]}
eval(fs.readFileSync('Humanji-11.html','utf8').split('<script>')[1].split('</script>')[0]+`
for(let row of require('./audit.json').rows){
 $('hands').value=row.both?'2':'1';$('space').value=row.room;$('mass').value=row.m;$('budget').value=row.scale;$('tray').value=row.travel;solve()
 let x=current[1];assert.equal(x.winner?.p.id??null,row.id);assert.equal(x.count,row.count)
}
$('mass').value=10;solve();$('play').onclick();for(let i=0;i<230;i++)tick(i*16.667)
assert(!playing);console.log('1,044 interface matches and animation cycle passed')
`)
