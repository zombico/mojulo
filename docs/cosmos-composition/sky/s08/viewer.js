const worlds=builders.map(f=>f())
let layer=4,layout=0,view=0,station=0,playing=false,mode=0,dirty=true,time=0,focus,az,el,radius,drag
const meshes=worlds.map((w,idx)=>{
 let data=[],ranges=[]
 for(let f of [...w.forms].sort((a,b)=>String(a.group).localeCompare(b.group))){
 let origin=f.id.startsWith('port/')?1:0
 let start=data.length/7;let rgb=f.color.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
 for(let i=0;i<f.xyz.length;i+=3)data.push(...f.xyz.slice(i,i+3),...rgb,origin+(f.group==="sea"?4:0))
 let k=origin?['fronts','balconies','stalls','edge'].indexOf(f.group)+1:["arch","beacon"].includes(f.group)?1:f.group==="bridge"?2:["harbour","town","trail","ruin"].includes(f.group)?4:3
 let last=ranges.at(-1);if(last&&last[0]===k&&last[3]===origin)last[2]+=data.length/7-start;else ranges.push([k,start,data.length/7-start,origin])
 }
 let v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?4:3,gl.FLOAT,false,28,i*12)}
 return [v,data.length/7,ranges]
})
function active(id,i){Array.from($(id).children).forEach((b,j)=>b.classList.toggle('on',i===j))}
const common={sun:[-.68,.9,.88],key:[.83,.69,.52],fill:[.54,.58,.68],bounce:[.09,.1,.13],mist:[.72,.81,.9],density:.0023}
$('ref').src=$('sheet').src=painting
$('request').textContent=promptText
$('open').onclick=()=>$('board').showModal()
if(!painting){$('open').hidden=true;$('layout').children[3].hidden=true}
function choose(i){
 layout=i;active('layout',i)
 let paired=i===3
 $('ref').style.width=paired?'50%':'0%'
 c.style.width=paired?'50%':'100%'
 $('stage').style.aspectRatio=((paired||i===2?2:1)*16)+'/9';dirty=true
 $('labels').textContent=['S08 · Market quay','S07 · Inherited port','S07　 /　 S08','Painting　 /　 S08'][i]
}
function preset(i){
 view=i;playing=false;active('views',i)
 if(i===0){focus=[99,6,85.4];az=-1.365;el=-.075;radius=12}
 if(i===1){focus=[101,5.65,84];az=-.45;el=-.1;radius=8}
 if(i===2){focus=[89,6,92];az=.34;el=.36;radius=112}
 if(i===3){az=-1.44;el=-.075}
 if(i===4){focus=[15,14,-5];radius=340;az=.12;el=.24}
 dirty=true
}
function draw(){
 dirty=false;$('play').textContent=playing?'Pause':'Walk 40 m';$('route').value=station*1000
 $('status').textContent=view===3?Math.round(40*station)+' m / 40 m':$('pass').value
 let ids=layout===2?[0,1]:[layout===1?0:1],h=Math.max(1,Math.round(c.clientHeight*min(2,devicePixelRatio))),w=Math.round(h*16/9)
 if(c.width!==w*ids.length||c.height!==h){c.width=w*ids.length;c.height=h}
 let f=[sin(az)*cos(el),-sin(el),-cos(az)*cos(el)],cam=[cos(az),0,sin(az),sin(az)*sin(el),cos(el),-cos(az)*sin(el),...f],factor=view===3?1.43:view===0?1.66:view===1?1.67:1/Math.tan(PI/10)
 let eye=view===3?[120-40*station,5.05,86.56]:focus.map((v,k)=>v-radius*f[k])
 function uniform(p){gl.useProgram(p);gl.uniformMatrix3fv(U(p,'cam'),false,cam);gl.uniform2f(U(p,'sc'),factor*h/w,factor)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 ids.forEach((id,j)=>{
 let rc=+(view===4),cfg=common,[v,n,ranges]=meshes[id]
 let {frame,depth}=maps[id],signature=layer+'-'+rc
 gl.useProgram(geom);gl.uniform1f(U(geom,"regional"),rc)
 gl.uniform3fv(U(geom,'lightDir'),cfg.sun.map(x=>x/hypot(...cfg.sun)))
 for(let k of ['key','fill','bounce','mist'])gl.uniform3fv(U(geom,k),cfg[k])
 gl.uniform1f(U(geom,'density'),cfg.density)
 function render(stage){
 uniform(geom);gl.uniform3fv(U(geom,'eye'),eye);gl.uniform1i(U(geom,'delta'),mode);gl.uniform1i(U(geom,'stage'),stage)
 gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(v);for(let [k,a,b,o] of ranges)if(!o||k<=layer)gl.drawArrays(gl.TRIANGLES,a,b)}
 if(maps[id].sig!==signature){maps[id].sig=signature;gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.bindTexture(gl.TEXTURE_2D,null);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);render(1)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,depth);gl.viewport(j*w,0,w,h);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);uniform(sky);gl.drawArrays(gl.TRIANGLES,0,3);render(0)
 })
}
for(let [id,fn] of [['layout',choose],['views',preset]])Array.from($(id).children).forEach((b,i)=>b.onclick=()=>fn(i))
$('play').onclick=()=>{if(playing)playing=false;else{if(station>=1)station=0;preset(3);playing=true}dirty=true}
$('route').oninput=e=>{station=+e.target.value/1000;if(view!==3)preset(3);playing=false;dirty=true}
$('pass').onchange=e=>{mode=e.target.selectedIndex;dirty=true}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};c.onlostpointercapture=()=>drag=null
c.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.006;el=cl(el-(e.clientY-drag[1])*.005,-1.55,1.55);drag=[e.clientX,e.clientY];dirty=true}
c.onwheel=e=>{e.preventDefault();if(view===3)station=cl(station-e.deltaY*.0005,0,1);else radius=cl(radius*exp(.001*e.deltaY),4,490);dirty=true}
$('layer').onchange=e=>{layer=e.target.selectedIndex;dirty=true};onresize=()=>dirty=true
function loop(t){let dt=min(.15,(t-time)/1000);time=t
 if(playing){station=min(1,station+dt/22);if(station===1)playing=false;dirty=true}
 if(dirty)draw();requestAnimationFrame(loop)}
onkeydown=e=>{if(e.code==='KeyF'&&!e.repeat)choose(layout===1?0:1)}
choose(0);preset(0);loop(0)
