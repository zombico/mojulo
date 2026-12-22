const {createCanvas,Image,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('node:assert/strict')
let html=fs.readFileSync('Midgard-01.html','utf8')
let ids={},document={getElementById:id=>ids[id],createElement:()=>({setAttribute(){}})}
for(let s of html.matchAll(/<[^>]*\bid=(\w+)[^>]*>/g))ids[s[1]]={checked:s[0].includes('checked'),value:(s[0].match(/value=(\d+)/)||[])[1],setAttribute(){},append(){},replaceChildren(){}}
let canvas=createCanvas(1984,793);ids.stage=canvas;ids.speed.value=1
let addEventListener=()=>{},requestAnimationFrame=()=>{}
eval(html.split('<script>')[1].split('</script>')[0]+`
bg.onload=null;ready=true
assert.equal(log.length,23)
for(let delay=0;delay<7;delay++){
 $('delay').value=delay;refresh()
 for(let id of ['both','aloneR','aloneH']){
 $(id).onclick()
 for(let d of [0,1]){
 select(d,false)
 for(let j=0;j<log.length;j++)seek(j)
 assert.equal($('play').textContent,'Replay')
 $('play').onclick();assert.equal(playing,true);tick(last+40)
 }
 }
}
$('reset').onclick();assert.equal(ending(log),'kitchen');$('rememberH').checked=false;refresh();select(1,false);assert.equal(ending(log),'raccoon')
console.log('UI checks pass')
`)
