const fs=require('fs'),{createCanvas}=require('@napi-rs/canvas'),els={},requestAnimationFrame=()=>{}
const document={getElementById:id=>els[id]??={getContext:()=>createCanvas(900,900).getContext('2d'),value:({hands:'2',space:'0',budget:'1',mass:'10',tray:'0'})[id],checked:true}}
eval(fs.readFileSync('Humanji-11.html','utf8').split('<script>')[1].split('</script>')[0]+`
let c=createCanvas(1500,500),ctx=c.getContext('2d')
function snap(i,t){seconds=t;draw();ctx.drawImage(contexts[i%2].canvas,i*500,0,500,500)}
snap(0,1.93);snap(1,1.93);$('full').onclick();seconds=.33;draw();ctx.drawImage(contexts[1].canvas,1000,0,500,500)
fs.writeFileSync('/tmp/h11.png',c.toBuffer('image/png'))`)
