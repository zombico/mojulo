const worlds=builders.map(f=>f())
let layer=0,layout=0,view=0,station=0,playing=false,mode=0,dirty=true,time=0,focus,az,el,radius,drag
const meshes=worlds.map((w,idx)=>{
 let data=[],ranges=[]
 for(let f of [...w.forms].sort((a,b)=>String(a.group).localeCompare(b.group))){
 let origin=idx===1?1:f.id.startsWith("fit/")?2:f.id.startsWith("added/")?1:0
 let start=data.length/7;let rgb=f.color.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
 for(let i=0;i<f.xyz.length;i+=3)data.push(...f.xyz.slice(i,i+3),...rgb,origin+(f.group==="sea"?4:0))
 let k=["arch","beacon"].includes(f.group)?1:f.group==="bridge"?2:["harbour","town","trail","ruin"].includes(f.group)?4:3
 let last=ranges.at(-1);if(last&&last[0]===k&&last[3]===origin)last[2]+=data.length/7-start;else ranges.push([k,start,data.length/7-start,origin])
 }
 let v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?4:3,gl.FLOAT,false,28,i*12)}
 return [v,data.length/7,ranges]
})
function active(id,i){Array.from($(id).children).forEach((b,j)=>b.classList.toggle('on',i===j))}
const common={sun:[-1.05,1,.36],key:[.65,.55,.46],fill:[.6,.62,.68],bounce:[.09,.1,.13],mist:[.72,.81,.9],density:.0023}
$('ref').src=$('sheet').src=painting
$('request').textContent=promptText
$('sources').querySelector('button').onclick=()=>$('board').showModal()
function choose(i){
 layout=i;active('layout',i)
 let paired=i===1||i===2
 let labels=i===0?titles:paired?['Painting',titles[i]]:[titles[i-3]]
 $('labels').innerHTML=labels.map(x=>'<span>'+x+'</span>').join('')
 $('ref').style.width=paired?'50%':'0%'
 c.style.width=paired?'50%':'100%'
 $('stage').style.aspectRatio=(labels.length*16)+'/9';dirty=true
}
function preset(i){
 
 view=i;playing=false;active('views',i)
 focus=[0,23,-18];az=Math.atan2(26,163);el=Math.atan2(8,hypot(26,163));radius=hypot(26,8,163)
 if(i===0){focus=[6,15,-20];az=Math.atan2(38,273);el=Math.atan2(48,hypot(38,273));radius=hypot(38,48,273)}
 if(i===1){az=0;el=1.55;radius=335;focus=[0,0,-57]}
 if(i===2){az=PI+.28;el=.24;radius=197;focus=[0,14,-42]}
 if(i===3){az=1.05;el=-.045}
 if(i===4){station=.5;view=3;az=-.15;el=-.23}
 if(i===6){focus=[92,12,83];radius=184;az=.58;el=.40}
 if(i===8){focus=[15,14,-5];radius=340;az=.12;el=.24}
 if(i===7){focus=[-79,22,-7];radius=198;az=-.25;el=.45}
 dirty=true
}
function draw(){
 dirty=false;$('play').textContent=playing?'Pause':'Cross';$('route').value=station*1000
 $('status').textContent=view===3?Math.round(144*station)+' m / 144 m':$('pass').value
 let ids=layout===0?[0,1,2]:[layout<=2?layout:layout-3],h=Math.max(1,Math.round(c.clientHeight*min(2,devicePixelRatio))),w=Math.round(h*16/9)
 if(c.width!==w*ids.length||c.height!==h){c.width=w*ids.length;c.height=h}
 let f=[sin(az)*cos(el),-sin(el),-cos(az)*cos(el)],cam=[cos(az),0,sin(az),sin(az)*sin(el),cos(el),-cos(az)*sin(el),...f],factor=view===3?1.35:1/Math.tan(PI/10)
 let eye=view===3?[-72+144*station,13.65,0]:focus.map((v,k)=>v-radius*f[k])
 function uniform(p){gl.useProgram(p);gl.uniformMatrix3fv(U(p,'cam'),false,cam);gl.uniform2f(U(p,'sc'),factor*h/w,factor)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 ids.forEach((id,j)=>{
 let rc=0,cfg=common,[v,n,ranges]=meshes[id]
 let {frame,depth}=maps[id],signature=layer+'-'+rc
 gl.useProgram(geom)
 gl.uniform3fv(U(geom,'lightDir'),cfg.sun.map(x=>x/hypot(...cfg.sun)))
 for(let k of ['key','fill','bounce','mist'])gl.uniform3fv(U(geom,k),cfg[k])
 gl.uniform1f(U(geom,'density'),cfg.density)
 function render(stage){
 uniform(geom);gl.uniform3fv(U(geom,'eye'),eye);gl.uniform1i(U(geom,'delta'),mode);gl.uniform1i(U(geom,'stage'),stage)
 gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(v);if(!layer)gl.drawArrays(gl.TRIANGLES,0,n);else for(let [k,a,b,o] of ranges)if(layer===1?o===0:layer===2?o>0:layer-2===k)gl.drawArrays(gl.TRIANGLES,a,b)}
 if(maps[id].sig!==signature){maps[id].sig=signature;gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.bindTexture(gl.TEXTURE_2D,null);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);render(1)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,depth);gl.viewport(j*w,0,w,h);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);uniform(sky);gl.drawArrays(gl.TRIANGLES,0,3);render(0)
 })
}
for(let [id,fn] of [['layout',choose],['views',preset]])Array.from($(id).children).forEach((b,i)=>b.onclick=()=>fn(i))
$('play').onclick=()=>{if(playing)playing=false;else{if(station>=1||$("views").children[4].classList.contains("on"))station=0;preset(3);playing=true}dirty=true}
$('route').oninput=e=>{station=+e.target.value/1000;if(view!==3||$("views").children[4].classList.contains("on"))preset(3);playing=false;dirty=true}
$('pass').onchange=e=>{mode=e.target.selectedIndex;dirty=true}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};c.onlostpointercapture=()=>drag=null
c.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.006;el=cl(el-(e.clientY-drag[1])*.005,-1.55,1.55);drag=[e.clientX,e.clientY];dirty=true}
c.onwheel=e=>{e.preventDefault();if(view===3)station=cl(station-e.deltaY*.0005,0,1);else radius=cl(radius*exp(.001*e.deltaY),4,490);dirty=true}
$('layer').onchange=e=>{layer=e.target.selectedIndex;dirty=true};onresize=()=>dirty=true
function loop(t){let dt=min(.15,(t-time)/1000);time=t
 if(playing){station=min(1,station+dt/25);if(station===1)playing=false;dirty=true}
 if(dirty)draw();requestAnimationFrame(loop)}
$('total').textContent=audit.originalForms+' original forms kept · '+audit.addedForms+' added'
$('record').textContent=audit.newDecisions.map(d=>d.id+' — '+d.intent).concat(audit.review).join('\n\n')
for(let [title,copy] of [['Nine bays remain','The donor had eight. The original crossing, arch and lighthouse stay in place. All '+audit.passage.points.toLocaleString('en')+' support checks passed.'],['A displaced harbour','The breakwater light moves 49 m seaward. The hill town rises with the bank. The west ruin moves 3 m west.'],['A new ascent','The switchbacks follow samples from the frozen rock face. The new paths are scenic. Only the bridge has verified geometric clearance.']]){
 let s=document.createElement('section');s.innerHTML='<h2>'+title+'</h2><p>'+copy+'</p>';$('notes').append(s)
}
choose(5);preset(8);loop(0)
window.addEventListener('keydown',e=>{
 if(e.code!=='KeyF'||e.repeat||$('board').open)return
 choose(5);layer=layer===1?0:1;$('layer').selectedIndex=layer;dirty=true
})

if(!painting){$('sources').hidden=true;for(let i of [1,2])$('layout').children[i].hidden=true}
