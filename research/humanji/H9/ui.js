const $=k=>document.getElementById(k),ctx=$('scene').getContext('2d'),plot=$('plot').getContext('2d')
ctx.scale(1.5,1.5)
let index=180,m=2,speed=1,lock=true,play=false,prev=0,cache=[]
function rebuild(){
 m=+$('mass').value;speed=+$('speed').value
 cache=data.poses.map((_,i)=>calc(i,m,speed,lock))
 draw()
}
function draw(){
 let i=Math.round(index),a=cache[i]
 paint(ctx,a,m,$('lines').checked)
 $('time').value=i;$('kg').textContent=m.toFixed(1)+' kg';$('clock').textContent=(index/60/speed).toFixed(2)+' s'
 $('loads').innerHTML=[['Wrist reaction',len(a.F),'N'],['Elbow',len(a.moments[1]),'N·m'],['Shoulder',len(a.moments[2]),'N·m'],['Pelvis reference',len(a.moments[5]),'N·m']].map(([n,v,u])=>'<div class=pair>'+n+'<strong>'+v.toFixed(2)+' '+u+'</strong></div>').join('')
 $('energy').textContent=a.energy.toFixed(2)+' J';$('power').textContent=(Math.abs(a.power)<.005?0:a.power).toFixed(2)+' W'
 $('length').textContent=(1000*a.shape.L).toFixed(1)+' mm';$('radius').textContent=(1000*a.radius).toFixed(2)+' mm'
 $('volume').textContent=(1e6*total(a.volumes)).toFixed(1)+' cm³';$('drift').textContent=(Math.abs(a.change)<1e-9?0:a.change*100).toFixed(2)+'%'
 $('stock').className=lock?'':'bad';$('explain').textContent=lock?'Each section retains its volume.':'Fixed profile widths allow volume to drift.'
 $('lock').setAttribute('aria-pressed',lock);$('free').setAttribute('aria-pressed',!lock)
 plot.fillStyle='#ebe5d7';plot.fillRect(0,0,720,160)
 for(let k of [2,1]){
 plot.strokeStyle=k===1?'#136e70':'#af482b';plot.lineWidth=4;plot.beginPath()
 cache.forEach((v,n)=>plot.lineTo(n*2,150-len(v.moments[k])*5));plot.stroke()}
 plot.fillStyle='#132c36';plot.fillRect(i*2-2,0,4,160)
}
function toggle(v){play=v;$('play').textContent=v?'Pause':'Play'}
function seek(n){toggle(false);index=+n;draw()}
$('play').onclick=()=>{if(index>=360)index=0;toggle(!play)}
$('time').oninput=e=>seek(e.target.value)
for(let b of document.querySelectorAll('[data-step]'))b.onclick=()=>seek(b.dataset.step)
$('mass').oninput=$('speed').onchange=rebuild
$('lines').onchange=draw
$('lock').onclick=()=>{lock=true;rebuild()};$('free').onclick=()=>{lock=false;rebuild()}
function tick(t){let dt=Math.min(80,t-prev);prev=t;if(play){index=Math.min(360,index+dt*.06*speed);draw();if(index>=360)toggle(false)}requestAnimationFrame(tick)}
rebuild();requestAnimationFrame(tick)
