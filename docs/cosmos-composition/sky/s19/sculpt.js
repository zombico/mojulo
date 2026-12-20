// A tapered spine carries each branch. The cross-section follows the tangent.
function spine(points,radii,segments=10,tone=.91,rough=.04){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 let prev,axis=Z,steps=(points.length-1)*3
 for(let i=0;i<=steps;i++){
  let u=i/steps,p=curve.getPoint(u).toArray(),d=curve.getTangent(u).toArray()
  let normal=unit(cross(axis,d));axis=unit(cross(d,normal))
  let j=min(radii.length-2,floor(i/3)),r=radii[j]+(radii[j+1]-radii[j])*(i/3-j)
  let loop=Array.from({length:segments},(_,k)=>{
   let a=tau*k/segments,b=r*(1+rough*(sin(5*a+u*4)+.5*sin(3*a-u*5)))
   return at(p,normal,cos(a)*b,axis,sin(a)*b)
  })
  if(prev)band(prev,loop,tone);else cap(loop,tone)
  prev=loop
 }
 cap(prev,tone)
}
function crown(){
 let base=[12.65,.4,1.05],hub=[12.57,2.48,.86]
 spine([base,[12.85,.86,1.01],[12.88,1.4,.85],[12.53,2.05,.77],hub,[12.18,3.19,1.15],[12.37,4.13,1.28],[11.65,5.75,1]],[.59,.42,.35,.33,.31,.21,.142,.05],14,.88,.08)
 for(let j=0;j<10;j++){
  let d=dir(j*2.4),a=plus(base,mul(d,rand(1,1.61)))
  spine([up(base,.64),up(plus(base,mul(d,.43)),.24),up(mix(base,a,.68),.086),a],[.19,.23,.095,.015],7,.91,.13)
 }
 function leaves(p,r){
  // Sheltering mass, with fine leaf fans confined to the visual layer.
  let row=ring(p,r,r*.82,9,rand(0,.45)).map(q=>up(mix(p,q,rand(.84,1.06)),rand(-.13,.12)))
  let crown=row.map(q=>up(mix(p,q,.56),.44*r))
  band(row,crown,.99)
  for(let j=0;j<9;j++){
   let k=(j+1)%9
   tr(row[j],row[k],up(p,-.28*r),.9);tr(crown[j],crown[k],up(p,.57*r))
  }
  detail(()=>{
   for(let i=0;i<56;i++){
    let a=i*2.4,d=dir(a),l=r*sqrt(R()),p0=up(plus(p,mul(d,l)),.54*r-.58*l*l/r+rand(-.12,.11))
    for(let n=-1;n<=1;n++){
     let v=dir(a+n*.94),q=side(v),len=rand(.15,.44),m=up(plus(p0,mul(v,len*.55)),rand(.025,.117)),tip=up(plus(p0,mul(v,len)),rand(-.115,.092))
     for(let sign of [-1,1]){
      let e=up(plus(m,mul(q,len*sign*.32)),-.047)
      tr(p0,m,e,1);tr(m,e,tip,1)
     }
    }
   }
  })
 }
 for(let j=0;j<15;j++){
  let theta=2.4*j,d=dir(theta),r=j<9?rand(2.37,3.09):rand(.53,1.98),h=j<9?rand(3.46,4.38):rand(4.73,5.9)
  let a=plus(up(hub,j<9?-.23:.45),mul(d,.08)),b=plus(plus(a,mul(d,r*.43)),[0,.69,0]),c=plus([12.49,h-.29,1],mul(d,r*.74)),end=plus([12.45,h,1],mul(d,r))
  spine([a,up(mix(a,b,.68),-.12),b,c,end],[j<9?.165:.125,.136,.107,.082,.04],8,.88)
  for(let k of [-1,0,1]){
   let v=dir(theta+k*1.12),q=up(plus(end,mul(v,rand(.52,1.04))),rand(-.09,.52))
   spine([c,up(mix(c,q,.63),.12),q],[.063,.05,.015],6,.86)
   leaves(q,rand(.72,1.19))
  }
 }
}
function beds(x,z,y,w,l,h,n,lean){
 // Keep long ledges continuous across neighbouring outcrops. Reuse one fissure field along the wall.
 const sides=16,ph=rand(0,6),power=t=>Math.sign(t)*abs(t)**.72
 const profile=Array.from({length:sides},(_,j)=>{
  let a=j*tau/sides+.07,cut=rand(.87,1.09)*(j%5===0?.78:1)
  return [w*power(cos(a))*cut,l*power(sin(a))*cut]
 })
 for(let i=0;i<n;i++){
  const level=j=>h*(j+.26*sin(2.11*j+ph))/n,h0=level(i),y0=y+h0,step=level(i+1)-h0,offset=rand(-.04,.035),spread=rand(.87,1.08)
  const ringAt=(u,f)=>profile.map(([a,b],j)=>{
   let fold=sin(j*7.84+ph+i*.57),t=f*(1+offset+.078*fold+.041*sin(4*j+u*2.7))
   let X=x+a*t+lean*(i+u)/n,Z=z+b*t
   return [X,y0+step*(u+.067*fold+.052*cos(j*1.3+i))+.091*a-.068*b+.14*sin(X*.72+Z*.59),Z]
  })
  const rows=[ringAt(-.12,.91),ringAt(.026,1.01),ringAt(.14,.977),ringAt(.31,1.015),ringAt(.82,.99),ringAt(1.12,.89)]
  cap(rows[0],.93);cap(rows[5],1)
  for(let j=1;j<rows.length;j++)band(rows[j-1],rows[j],.973+offset)

 }
}
function falls(){
 // Staggered splays run off the sides of the ledge.
 for(let j=0;j<6;j++){
  let s=j<3?-1:1,q=s*(.79+.24*(j%3)),a=[-5.63-q*.5,3.04,-12.6+q]
  let b=[-3.96-q*.5,2.68-.09*j,-12+q],c=[-2.88-q*.49,.47,-11+q],d=[-2.54-q*.46,-3.62,-10.88+q]
  spine([a,up(mix(a,b,.5),.39),b,c,d,[-2.35-q*.51,-5.08,-10+q]],[.13,.17,.14,.108,.155,.26],8,1.045)
 }
 // A sheet follows two lips. Folds spread into a fan at each foot.
 function sheet(path,width,phase){
  const c=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  let prev
  for(let i=0;i<=36;i++){
   let t=i/36,p=c.getPoint(t).toArray(),loop=[]
   for(let k=0;k<=28;k++){
    let f=k/28-.5,flute=.033*sin(k*1.66+t*1.21+phase)+.027*cos(k*3.28-t*1.33)+.053*sin(k*.78+2*t)
    let z=width*f*(.8+.53*t*t+.033*sin(12*t+k*.7))
    loop.push([p[0]+flute-.48*z+.14*sin(5*t+phase)+.44*sin(PI*t),p[1]+flute*(1-t),p[2]+z+flute+.57*sin(PI*t)])
   }
   if(prev)band(prev,loop,1.045,false)
   prev=loop
  }
 }
 sheet([[-8.1,7,-14],[-6.61,7.08,-13.36],[-5.65,6.68,-13],[-5.21,5.58,-12.89],[-4.82,3.09,-12.7],[-4.65,2.72,-12.51]],2.6,0)
 sheet([[-5.5,2.84,-13],[-4.72,2.95,-12.48],[-4.01,2.63,-12.04],[-3.53,1.95,-11.73],[-3.26,-1.9,-11.17],[-2.97,-3.79,-10.96],[-2.54,-5.12,-10.5]],3.1,3.78)
 for(let i=0;i<11;i++){
  let q=rand(-1.65,1.65)
  rock([-6.08-q*.51,-5.56,-13.45+q],1.01,rand(7.52,8.27),1.02,.94,8)
 }
 detail(()=>{
 for(let j=0;j<2;j++)for(let i=0;i<80;i++){
  let q=rand(-1.7,1.7),r=rand(.09,.43)
  const p=j?[-2.39-rand(-.83,.56)-q*.4,-5.09,-10.34+q]:[-4.95-rand(-.53,.27)-q*.44,2.42,-12.64+q*.8]
  rock(p,r*1.43,r*1.67,r,1.07,6)
 }
 })
}
