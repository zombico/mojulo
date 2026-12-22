const $=id=>document.getElementById(id),cv=$('cv'),ctx=cv.getContext('2d')
let mask,mode,view,moving,drag,start,buffer,pieces,last='',raf=0
const layers=['Skeleton','Viscera','Vessels','Nerves','Muscle']
const modes=['Split study','01 · Frame','02 · Contents','03 · Routes','04 · Muscle','Elbow test']
const views=['Whole','Head','Trunk','Arm','Hand']
const sheets={
 'Frame':['Extent · support · space','The arm shares one shoulder, elbow and wrist. Move the elbow and all distal landmarks follow. A shorter reach changes where the hand can go, without deciding what Iva wants.'],
 'Organs':['Inside · boundary · motion','The chest and abdomen have different occupants. The heart sits between the lung proxies. Expansion would require neighbouring space. These masses have no breathing or contact solver.'],
 'Vessels':['Source · fork · passage','Preserve the branch connection while choosing a corridor. A collision can invalidate a path even when both ends are right. Red and blue indicate schematic routes only.'],
 'Nerves':['Access · reception · uncertainty','A yellow path marks a proposed connection. Sensory evidence, attention and recognition remain separate. No nerve conduction or sensory deficit is inferred.'],
 'Muscle':['Anchor · span · change','One flexor envelope runs from a shoulder proxy to the radius. The distal end follows the forearm. Its bulge is art directed. The pose supplies the motion.'],
 'Agency':['Trace · tendency · choice','The same right hand can guide a pencil or offer a cue. Familiarity can favour a movement among available ones. Jean may still miss it. This study stops before choosing a performance.']
}
function buttons(id,names,fn){names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>fn(i);$(id).append(b)})}
function select(id,i){Array.from($(id).children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))}
function card(i){select('cards',i);let [title,body]=Object.values(sheets)[i];$('info').innerHTML='<small>'+title+'</small><p>'+body+'</p>'}
function setView(i){view=i;select('views',i);$('angle').value=[-10,-24,-20,-53,-18][i];paint()}
function setMode(i){mode=i;select('modes',i);mask=['11111','10000','11000','00110','11111','10100'][i].split('').map(Number)
 mask.forEach((m,k)=>$('l'+k).checked=!!m);if(i===5){$('bend').value=100;moving=false;setView(3);$('angle').value=39}card([5,0,1,2,4,2][i]);paint()}
function paint(){if(!raf)raf=requestAnimationFrame(draw)}
function draw(){
 raf=0
 let b=+$('bend').value,a=+$('angle').value,key=b+' '+moving
 if(key!==last){pieces=build(b,28,moving?16:0);last=key}
 const A=arm(-1,b,28,moving?16:0)
 let f=[[0,826,0,1830],[0,170,0,406],[0,522,0,787],[-256,555,65,660],[...A.F(0,318,0),254]][view]
 let w=cv.clientWidth,h=cv.clientHeight,k=drag?0.78:Math.min(1.6,devicePixelRatio||1)
 cv.width=Math.round(w*k);cv.height=Math.round(h*k)
 f[3]=Math.max(f[3],[925,332,499,464,206][view]*h/w)
 buffer=render(pieces,cv.width,cv.height,a,f,mask,mode===0)
 ctx.putImageData(new ImageData(buffer.data,cv.width,cv.height),0,0)
 $('angleText').textContent=a+'°';$('bendText').textContent=b+'°'
 $('label').textContent=views[view]+'   /   '+(mode===0?'Split muscle layer':'Right arm '+b+'°')
 $('chosen').setAttribute('aria-pressed',moving);$('fixed').setAttribute('aria-pressed',!moving)
 let test=exact(A),v=test.gap
 $('value').textContent=(v>0?'+':'')+v.toFixed(2)+' mm'
 $('status').textContent='Right arm · '+(v<0?'Artery overlaps a bone proxy.':'Artery clears three bone proxies.')+' Current pose only.'
 $('test').className=v<0?'fail':''
 if(view===3&&v<0){let [x,y,z]=sub(test.where,f),q=a*Math.PI/180,g=cv.height/f[3]
 ctx.beginPath();ctx.arc(cv.width/2+(x*Math.cos(q)+z*Math.sin(q))*g,cv.height/2+y*g,21*g,0,Math.PI*2);ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.stroke()}
}
buttons('modes',modes,setMode);buttons('views',views,setView);buttons('cards',Object.keys(sheets),card)
layers.forEach((n,i)=>{let l=document.createElement('label');l.innerHTML='<input type=checkbox id=l'+i+'>'+n;$('layers').append(l);$('l'+i).onchange=e=>{mask[i]=+e.target.checked;if(mode!==0){mode=-1;select('modes',-1)}card(i);paint()}})
$('angle').oninput=$('bend').oninput=paint
$('chosen').onclick=()=>{moving=true;paint()};$('fixed').onclick=()=>{moving=false;paint()}
cv.onpointerdown=e=>{drag=true;start=[e.clientX,+$('angle').value];cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{if(drag){$('angle').value=((Math.round(start[1]+(e.clientX-start[0])*.7)+1980)%360)-180;paint()}}
cv.onpointerup=e=>{if(drag&&Math.abs(e.clientX-start[0])<5&&buffer){let r=cv.getBoundingClientRect(),j=Math.floor((e.clientY-r.top)*cv.height/r.height)*cv.width+Math.floor((e.clientX-r.left)*cv.width/r.width),p=pieces[buffer.ids[j]]
 if(p){$('pick').textContent=layers[p.layer]+'  /  '+p.name;card(p.layer)}}drag=false;paint()}
cv.onpointercancel=()=>{drag=false;paint()}
window.onresize=paint
$('reset').onclick=()=>{moving=true;$('bend').value=12;$('pick').textContent='Drag to rotate · Select a structure';setView(0);setMode(0)}
$('reset').onclick()
