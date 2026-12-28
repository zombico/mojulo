const by=id=>document.getElementById(id),names=['01　Duel','02　Overhead','03　Reflection','04　Late arrival']
const cvs=names.map((name,id)=>{
 const fig=document.createElement('figure')
 fig.innerHTML='<canvas width="512" height="288" aria-label="'+name+'"></canvas><figcaption>'+name+'<small id="use'+id+'"></small></figcaption>'
 by('views').append(fig);const c=fig.querySelector('canvas');c.style.cursor='crosshair'
 c.onpointerdown=e=>{
  if(!frames[id])return
  const rect=c.getBoundingClientRect(),x=floor((e.clientX-rect.left)*W/rect.width),y=floor((e.clientY-rect.top)*H/rect.height)
  const tag=frames[id].owners[x+y*W]
  selected=tag?abs(tag)-1:null
  by('pick').textContent=tag?'House '+(selected+1)+' · '+(tag<0?'reflected':'direct')+' · outlined in white on the map.':'No house here. Try a roof or window.'
  if(tag){by('focus').selectedIndex=id+1;wide=true}
  drawMap()
 }
 return c.getContext('2d')
})
let frames=[],wide=false,selected=null,moment=21,seq=0
function drawMap(){
 const ctx=by('city').getContext('2d'),factor=wide?2:6,focus=by('focus').selectedIndex-1
 const ax=a=>320+(a-159.5)*factor,az=b=>313-(b-155.5)*factor
 const map=new Map(),seen=new Map()
 ctx.fillStyle='#0c171e';ctx.fillRect(0,0,640,626)
 ctx.fillStyle='#263b44'
 for(let a=wide?0:106;a<(wide?320:214);a++)for(let b=wide?0:103;b<(wide?313:209);b++)if(valid(a,b))ctx.fillRect(ax(a)-factor/2,az(b)-factor/2,factor-1,factor-1)
 frames.forEach((r,j)=>{
  if(focus>=0&&focus!==j)return
  for(const [key,value] of r.requests)map.set(key,value)
  for(const [key,value] of r.seen)seen.set(key,(seen.get(key)||0)|value)
 })
 let mirror=0
 for(const key of map.keys()){
  const a=floor(key/313),b=key%313,flag=seen.get(key)
  if(flag===2)mirror++
  ctx.fillStyle=!flag?'#da9958':flag===2?'#b399ff':'#62e6c1'
  ctx.fillRect(ax(a)-factor/2,az(b)-factor/2,wide?2:5,wide?2:5)
 }
 if(selected!==null){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(ax(floor(selected/313))-7,az(selected%313)-7,14,14)}
 frames.forEach((r,j)=>{
  if(focus>=0&&focus!==j)return
  const [x,y,z]=travel(moment,j)[0]
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(320+x/4*factor,313-z/4*factor,wide?3:5,0,2*pi);ctx.fill()
 })
 by('metric').textContent=map.size+' opened'
 by('legend').innerHTML='<strong>■ '+(seen.size-mirror)+' directly visible</strong><br><span style="color:#c5b0ff">■ '+mirror+' reflection only</span><br><b>■ '+(map.size-seen.size)+' opened but hidden</b><br>'+ (100000-map.size).toLocaleString()+' left dormant'
 by('wide').setAttribute('aria-pressed',wide);by('near').setAttribute('aria-pressed',!wide)
}
function jump(i){
 const serial=++seq;by('time').value=i;by('moment').textContent='Moment '+(i+1)+' / 36'
 by('status').textContent='Checking sightlines…'
 for(const b of by('jump').children)b.setAttribute('aria-pressed',+b.value===i)
 requestAnimationFrame(()=>{
  if(serial!==seq)return
  const s=conditions(i),w=make(s),pool=new Map()
  moment=i;frames=[];selected=null
  by('pick').textContent='Tap a building in any camera picture to locate it.'
  if(i<18&&by('focus').selectedIndex===4)by('focus').selectedIndex=0
  by('focus').options[4].disabled=i<18
  for(let j=0;j<4;j++){
   const ctx=cvs[j],out=by('use'+j)
   if(i<18&&j===3){
    ctx.fillStyle='#15222b';ctx.fillRect(0,0,W,H);ctx.fillStyle='#ffce8f';ctx.textAlign='center';ctx.font='24px Georgia';ctx.fillText('Arrives at moment 19',256,140)
    out.textContent='Waiting';continue
   }
   const r=render(w,s,j,pool);frames.push(r)
   ctx.putImageData(new ImageData(bytes(r.pix),W,H),0,0)
   out.textContent=r.requests.size+' opened · '+r.seen.size+' visible · '+(r.gas/1e6).toFixed(2)+' M'
  }
  drawMap()
  by('status').textContent='Ready · '+pool.size+' unique houses opened across '+frames.length+' cameras · '+(100-pool.size/1000).toFixed(3)+'% dormant'
 })
}
for(const [i,name] of [[0,'Courtyard'],[3,'First streets'],[18,'Fourth arrives'],[21,'All outside'],[28,'Rain'],[35,'Last crossing']]){
 const b=document.createElement('button');b.value=i;b.textContent=name;b.onclick=()=>jump(i);by('jump').append(b)
}
by('focus').onchange=()=>{selected=null;drawMap()}
by('wide').onclick=()=>{wide=true;drawMap()};by('near').onclick=()=>{wide=false;drawMap()}
by('time').oninput=()=>jump(+by('time').value)
by('next').onclick=()=>jump(min(35,+by('time').value+1))
by('back').onclick=()=>jump(max(0,+by('time').value-1))
for(const p of summary.table)by('rows').insertRow().innerHTML=[names[p.id],p.opened.join('–'),p.seen.join('–'),(p.peak/1e6).toFixed(2)+' M'].map(s=>'<td>'+s+'</td>').join('')
jump(21)
