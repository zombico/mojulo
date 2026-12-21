// Coordinates in millimetres, top left of the elevation. Each joint is
// shared by the two adjacent stones. Earth owns the fixed window envelope.
export const W=6000,H=4350,X=3570,S=1730,B=2970,R=1255,A=714,T=245,N=18
const top=S-A-T,foot=B+125
const labels={running:'Running bond',ashlar:'Coursed ashlar',field:'Irregular courses'}
const arc=(i,t)=>[X-(R+t)*Math.cos(Math.PI*i/N),S-(A+t)*Math.sin(Math.PI*i/N)]
const round=n=>Math.round(n*100)/100
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function make(pattern='field',seed=17,mortar=15){
 let n=seed>>>0
 const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const rows=[]
 for(const [y,end,count] of [[0,top,3],[top,S,4],[S,B,5],[B,foot,1],[foot,H,5]]){
  let a=y
  for(let i=0;i<count;i++){
   const r=rows.length
   const b=i===count-1?end:Math.round(y+(i+1+(pattern==='field'?(rand()-.5)*.58:0))*(end-y)/count)
   const pitch=pattern==='running'?500:pattern==='ashlar'?750:540
   const joints=[0]
   let x=0
   while(x<W){
    x+=Math.round(pitch*((x===0&&r%2)? .5 : 1)*(pattern==='field'?.57+.88*rand():1))
    if(W-x<190)break
    joints.push(x)
   }
   joints.push(W)
   const stones=joints.slice(1).map((_,j)=>({
    id:'r'+(r+1)+'s'+(j+1),depth:Math.round(166+rand()*(pattern==='running'?28:76)),
    tone:Math.round(81+rand()*42)
   }))
   rows.push({top:a,bottom:b,joints,stones})
   a=b
  }
 }
 const arch=Array.from({length:N},(_,i)=>({id:'arch'+(i+1),depth:Math.round(280+rand()*26+(i===8||i===9?32:0)),tone:Math.round(90+rand()*24)}))
 return {schema:'mojulo.masonry/1',face:'station.window.01',units:'mm',pattern,seed,mortar,rows,arch}
}
export function validate(w){
 const require=(ok)=>{if(!ok)throw Error('Invalid wall dimensions, joint order or stone metadata')}
 require(w?.schema==='mojulo.masonry/1'&&w.face==='station.window.01'&&w.units==='mm'&&Object.hasOwn(labels,w.pattern))
 require(Number.isInteger(w.seed)&&Number.isInteger(w.mortar)&&w.mortar>=8&&w.mortar<=26)
 const ids=new Set()
 function unit(s,kind){
  require(typeof s.id==='string'&&/^[a-z0-9]{1,20}$/.test(s.id)&&!ids.has(s.id))
  ids.add(s.id)
  require(Number.isInteger(s.depth)&&s.depth>=(kind?260:110)&&s.depth<=(kind?360:250)&&Number.isInteger(s.tone)&&s.tone>=55&&s.tone<=145)
 }
 require(Array.isArray(w.arch)&&w.arch.length===N&&Array.isArray(w.rows)&&w.rows.length<=40)
 let at=0
 for(const r of w.rows){
  require(r.top===at&&Number.isInteger(r.bottom)&&r.bottom-r.top>=95&&r.bottom<=H)
  require(![top,S,B,foot].some(y=>r.top<y&&r.bottom>y))
  require(Array.isArray(r.joints)&&r.joints[0]===0&&r.joints.at(-1)===W&&r.stones.length===r.joints.length-1)
  r.stones.forEach((s,j)=>{require(Number.isInteger(r.joints[j+1])&&r.joints[j+1]-r.joints[j]>=110);unit(s,false)})
  at=r.bottom
 }
 require(at===H)
 w.arch.forEach(s=>unit(s,true))
 return w
}
// Outer arch boundary, linear between the very same wedge vertices.
function edge(y){
 for(let i=0;i<N/2;i++){
  const [l,a]=arc(i,T),[r,b]=arc(i+1,T)
  if(y>=b)return l+(r-l)*(a-y)/(a-b)
 }
 return X
}
export function compile(w){
 validate(w)
 const stones=[],g=w.mortar/2
 function add(s,kind,points,row=-1,col=-1){
  stones.push({id:s.id,depth:s.depth,tone:s.tone,kind,row,col,points:points.map(p=>p.map(round))})
 }
 const rect=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]]
 for(const [i,row] of w.rows.entries()){
  const t=row.top+g,b=row.bottom-g
  for(const [j,s] of row.stones.entries()){
   const l=row.joints[j]+g,r=row.joints[j+1]-g
   if(b<top||t>foot){add(s,'block',rect(l,t,r,b),i,j);continue}
   for(const side of [-1,1]){
    const flip=x=>side===-1?x:2*X-x
    const a=side===-1?l:flip(r),u=side===-1?r:flip(l)
    const limit=y=>(y>=S?X-R-T:edge(y))-g
    if(limit(t)-a<20)continue
    const ys=[t,...Array.from({length:N/2},(_,k)=>arc(k,T)[1]).filter(v=>v>t&&v<b).reverse(),b]
    const points=[[a,t],[Math.min(u,limit(t)),t]]
    for(let k=1;k<ys.length;k++){
     const y0=ys[k-1],y1=ys[k],x0=limit(y0),x1=limit(y1)
     for(const v of [u,a])if(x0>v&&x1<v)points.push([v,y0+(y1-y0)*(x0-v)/(x0-x1)])
     if(x1<=a){if(x1===a)points.push([a,y1]);break}
     if(x1<u||k===ys.length-1)points.push([Math.min(x1,u),y1])
     if(k===ys.length-1)points.push([a,y1])
    }
    const key=u> X&&a<X?{...s,id:s.id+(side<0?'l':'r')}:s
    add(key,'block',points.map(([x,y])=>[flip(x),y]),i,j)
   }
  }
 }
 for(const [i,s] of w.arch.entries()){
  const p=(q,t)=>arc(q,t)
  add(s,'arch',[p(i+.024,0),p(i+.024,T),p(i+.976,T),p(i+.976,0)])
 }
 for(const sign of [-1,1])for(let i=0;i<5;i++){
  const l=sign<0?X-R-T:X+R
  add({id:'jamb'+(sign<0?'L':'R')+i,depth:268,tone:94+i%2*10},'jamb',rect(l,S+248*i+6,l+T,S+248*(i+1)-6))
 }
 add({id:'sill',depth:345,tone:100},'sill',rect(X-R-T,B+4,X+R+T,foot-4))
 return stones
}
export function jointRange(w,i,j){
 const joints=w.rows[i].joints
 if(j<=0||j>=joints.length-1)throw Error('Fixed boundary')
 return [joints[j-1]+110,joints[j+1]-110]
}
export function moveJoint(w,i,j,x){
 const [l,r]=jointRange(w,i,j)
 w.rows[i].joints[j]=clamp(Math.round(x),l,r)
 return validate(w)
}
export function svg(w){
 const stones=compile(w)
 const body=stones.map(s=>{
  const c=s.kind==='block'?[168,116,87]:[218,166,115]
  const fill='rgb('+c.map(v=>Math.min(255,Math.round(v*s.tone/100))).join(',')+')'
  return '<polygon id="'+s.id+'" data-depth-mm="'+s.depth+'" data-kind="'+s.kind+'" points="'+s.points.join(' ')+'" fill="'+fill+'"/>'
 }).join('\n')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 6000 4350" width="1200" height="870" data-schema="mojulo.masonry/1"><title>Station window · '+labels[w.pattern]+'</title><metadata id="earth">'+JSON.stringify(w).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</metadata><path fill="#392a2b" fill-rule="evenodd" d="M0 0H6000V4350H0Z M2315 2970V1730A1255 714 0 0 1 4825 1730V2970Z"/><g stroke="#34252a" stroke-width="4" stroke-linejoin="round">'+body+'</g></svg>'
}
