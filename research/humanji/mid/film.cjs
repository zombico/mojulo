const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs')
eval(fs.readFileSync('scene.js','utf8')+';global.draw=scene')
;(async()=>{
let {run}=await import('./encounter.mjs'),bg=await loadImage('lane.png'),c=createCanvas(1440,810),g=c.getContext('2d'),time=0
const chapters=[
[run().nights[0],'01    /    FIRST EVENING',[[0,'The lid is locked. A stained fold sticks out.'],[4,'The lid holds. The latch rattles.'],[6,'One hears the knock. One sees the light.'],[9,'Once the raccoon retreats, the resident approaches.'],[13,'The resident removes the strip.'],[16,'Both leave with something learned.'],[20,'The lane is quiet. The lid stayed locked.']]],
[run().nights[1],'02    /    NEXT EVENING    +    BOTH REMEMBER',[[0,'The resident tucked in the new liner.'],[1,'No scent. The raccoon passes by.']]],
[run({rememberH:false}).nights[1],'02    /    REPLAY    +    ONLY THE RACCOON REMEMBERS',[[0,'Same evening. This time the fold is exposed.'],[3,'The raccoon skips the latch and probes the fold.'],[6,'Two pulls. No knock.'],[8,'The resident hears nothing.'],[11,'The raccoon takes the scrap. The bin stays locked.']]]]
for(let [log,label,notes] of chapters)for(let i=0;i<log.length;i++){
let a=log[i],b=log[i+1]||a,n=i===log.length-1?36:log.length<5?32:['clean','check','test','probe','pull'].includes(a.r.id)||a.h.id==='clean'?28:16
for(let f=0;f<n;f++){
g.fillStyle='#101a24';g.fillRect(0,0,1440,810)
g.save();g.translate(0,88);g.scale(1440/1984,1440/1984);draw(g,bg,a,b,f/n,time*1000/24);g.restore()
function text(s,x,y,font,color){g.font=font;g.fillStyle=color;g.fillText(s,x,y)}
text('MIDGARD     /     01',40,55,'bold 22px DejaVu Sans','#ffc781')
text(label,412,55,'20px DejaVu Sans','#c8dfeb')
text(notes.filter(t=>t[0]<=i).at(-1)[1],40,747,'36px DejaVu Serif','#fff0d7')
text('TURN  '+String(i).padStart(2,'0'),1270,747,'20px DejaVu Sans','#8ce0c6')
if(time===96)fs.writeFileSync('/tmp/film.jpg',c.toBuffer('image/jpeg',90))
if(!process.stdout.write(c.data()))await new Promise(r=>process.stdout.once('drain',r))
time++
}
}
})()
