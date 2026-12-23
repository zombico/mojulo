const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs')
const els={},init={mass:'6',speed:'.5'},get=id=>els[id]??={append(){},value:init[id]||'',checked:false}
const document={getElementById:get,createElement:()=>{let c=createCanvas(1000,692),pick={},note={};return {querySelector:key=>key==='canvas'?c:key==='select'?pick:note}}}
const requestAnimationFrame=()=>{}
eval(fs.readFileSync('Humanji-12.html','utf8').split('<script>')[1].split('</script>')[0]+`
const identical=()=>panels.every(p=>p.c.canvas.toBuffer("image/png").equals(panels[0].c.canvas.toBuffer("image/png")))
if(!identical())throw Error("starting frames")
for(let id of ["held","equal"]){$(id).checked=true;update();for(let t of [.61,.8,1,1.25,2.33]){seek(t);if(!identical())throw Error(id)}$(id).checked=false}
seek(0)
let out=createCanvas(1000,692),ctx=out.getContext('2d')
order=names;update()
for(let t of [0,.8]){seek(t);panels.forEach(({c},i)=>ctx.drawImage(c.canvas,i%2*500,Math.floor(i/2)*346,500,346));fs.writeFileSync('/tmp/t'+t+'.png',out.toBuffer('image/png'))}
$('reveal').onclick();$('trail').checked=true
for(let id of ['equal','held','mass']){$(id).checked=true;$(id).onchange();seek(.9);$(id).checked=false}
$('again').onclick();$('play').onclick();for(let i=0;i<410;i++)animate(i*16.667)
if(time!==3.2||playing)throw Error('playback')
`)
