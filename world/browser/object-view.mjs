import {greyboxBlockFaces} from '../../control/lib/graph/level/greybox-scene.js'
import {readDesign,mounted} from '../object.mjs'

// Orthographic projection of the actual cuboids. Scan each visible quad in
// its local UV frame, so the grain stays on its surface as the view turns.
export function drawObject(canvas,source,angle,spread,focus,quick){
  const {blocks,min,max}=readDesign(source)
  const W=canvas.width=quick?740:1480,H=canvas.height=quick?440:880
  const ctx=canvas.getContext('2d')
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),pitch=.47
  const co=Math.cos(pitch),si=Math.sin(pitch)
  const project=([x,y,z])=>[x*c-y*s,-(s*x+c*y)*si-z*co,z*si-(x*s+y*c)*co]
  const view=[]
  const faces=blocks.flatMap((b,i)=>{
    const at=b.at.map((n,k)=>n-(min[k]+max[k])/2)
    const offset=at[2]*spread
    at[2]+=offset
    const all=greyboxBlockFaces({...b,at},i)
    for(const f of all)view.push(...f.corners.map(project))
    return all.filter(f=>project(f.normal)[2]>1e-6).map(f=>({...f,b}))
  })
  const bounds=[0,1].map(i=>[Math.min(...view.map(p=>p[i])),Math.max(...view.map(p=>p[i]))])
  const k=Math.min(W*.86/(bounds[0][1]-bounds[0][0]),H*.73/(bounds[1][1]-bounds[1][0]))
  const screen=p=>project(p).map((v,i)=>i===2?v:k*(v-(bounds[i][0]+bounds[i][1])/2)+(i?H*.47:W/2))
  const mid=(min[2]-max[2])*(1+spread)/2
  ctx.fillStyle='#192d2d30'
  ctx.filter='blur('+(W*.021)+'px)'
  for(const b of blocks){
    const [x,y]=b.at.map((v,j)=>v-(min[j]+max[j])/2)
    const [w,d]=b.turn%180?[b.size[1],b.size[0]]:b.size
    ctx.beginPath()
    for(const [i,j] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const [u,v]=screen([x+i*w/2+.12*b.at[2],y+j*d/2+.1*b.at[2],mid])
      ctx.lineTo(u,v)
    }
    ctx.globalAlpha=(b.at[2]===0?.95:.18)/(1+spread)
    ctx.fill()
  }
  ctx.filter='none'
  ctx.globalAlpha=1
  const image=ctx.getImageData(0,0,W,H),data=image.data
  const depth=new Float64Array(W*H).fill(-Infinity)
  for(const {b,normal,corners} of faces){
    const p=corners.map(screen),[A,B,,D]=p
    const [x,y,z]=A,u=B.map((n,i)=>n-A[i]),v=D.map((n,i)=>n-A[i])
    const det=u[0]*v[1]-u[1]*v[0]
    if(Math.abs(det)<.00001)continue
    const [x0,y0]=[0,1].map(i=>Math.max(0,Math.floor(Math.min(...p.map(q=>q[i])))))
    const [x1,y1]=[W,H].map((m,i)=>Math.min(m,Math.ceil(Math.max(...p.map(q=>q[i])))))
    const [r,g,blue]=b.paint.slice(1).match(/../g).map(n=>parseInt(n,16))
    const surface=.69+.43*normal[2]-.145*normal[1]-.09*normal[0]
    const lu=Math.hypot(...u),lv=Math.hypot(...v)
    const seed=b.at[0]*.7+b.at[1]*.9+b.at[2]
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
      const t=((i+.5-x)*v[1]-(j+.5-y)*v[0])/det
      const f=((j+.5-y)*u[0]-(i+.5-x)*u[1])/det
      if(t<0||t>1||f<0||f>1)continue
      const at=j*W+i,Z=z+t*u[2]+f*v[2]
      if(Z<depth[at])continue
      depth[at]=Z
      const edge=Math.min(lu*t,lv*f,lu*(1-t),lv*(1-f))*k
      const l=lu>lv?lu*t:lv*f,h=lu>lv?lv*f:lu*t
      const knot=h+seed+1.3*Math.sin(l*.018+seed)+Math.sin(h*.21+l*.007)
      const grain=quick?0:Math.sin(knot*.76)*.065+Math.sin(knot*2.1)*.038+Math.sin(knot*.14)*.039
      const factor=surface*(1+grain*(r>g?1:.23)-.08*f)
      const rim=edge<(quick?.6:1.5)?(t<.5||f>.5?24:-24):0
      const m=at*4,hi=focus===b.part?10:0
      data[m]=r*factor+rim+hi;data[m+1]=g*factor+rim+hi;data[m+2]=blue*factor+rim+hi;data[m+3]=255
    }
  }
  ctx.putImageData(image,0,0)
}

// Show the deck in its own coordinate frame. Both the pointer and the plan
// use floor-local metres, even when the deck itself turns in the set.
export function deckPlan(node,base,source){
  const deck=base[source.anchor.floor-1]
  const [w,d]=deck.size
  const k=Math.min(870/w,428/d)
  const theta=(deck.turn??0)*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta)
  const placed=mounted(base,source)
  const rect=(b,part)=>{
    const x=b.at[0]-deck.at[0],y=b.at[1]-deck.at[1]
    const X=500+k*(c*x+s*y),Y=290-k*(c*y-s*x)
    const [u,v]=b.size.map(n=>n*k)
    const paint=part?b.paint:b===deck?'#ebe7d8':b.tone==='floor'?'#d9d8ca':'#a5b3a8'
    return '<rect x="'+(X-u/2)+'" y="'+(Y-v/2)+'" width="'+u+'" height="'+v+'" transform="rotate('+((deck.turn??0)-(b.turn??0))+' '+X+' '+Y+')" fill="'+paint+'" stroke="#395751" stroke-width="1.3"/>'
  }
  const [x,y]=source.anchor.xy
  const X=500+k*x,Y=290-k*y
  let lines=''
  for(let i=-10;i<=10;i++){
    if(i&&k<30)continue
    lines+='<path d="M'+(500+i*k/2)+' 0v580 M0 '+(290+i*k/2)+'h1000"/>'
  }
  node.innerHTML='<svg viewBox="0 0 1000 580">'+base.map(b=>rect(b,false)).join('')+
    '<g stroke="#395751" stroke-opacity=".2" stroke-dasharray="5 4">'+lines+'</g>'+
    placed.toSorted((a,b)=>a.at[2]-b.at[2]).map(b=>rect(b,true)).join('')+
    '<path d="M500 290 H'+X+' V'+Y+'" fill="none" stroke="#bb461a" stroke-width="2" stroke-dasharray="6 4"/>'+
    '<circle cx="500" cy="290" r="6" fill="#173e38"/><circle cx="'+X+'" cy="'+Y+'" r="9" fill="#c44519" stroke="#fff" stroke-width="3"/></svg>'
  return (e)=>{
    const box=node.getBoundingClientRect()
    return [((e.clientX-box.left)*1000/box.width-500)/k,(290-(e.clientY-box.top)*580/box.height)/k]
      .map(v=>Math.round(v*100)/100)
  }
}
