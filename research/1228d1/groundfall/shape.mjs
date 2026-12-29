export function fitFrame07(mesh,who){
 if(!who)return mesh
 const {p}=mesh,b=x=>Math.exp(-x*x),s=(a,z,x)=>{let t=Math.min(1,Math.max(0,(x-a)/(z-a)));return t*t*(3-2*t)}
 const size=who===1?1:.64
 for(let i=0;i<mesh.fork.stop*6;i+=6){
  const x=p[i],y=p[i+1],d=p[i+2],w=Math.abs(x)
  const neck=1-s(100,164,d),trap=b((d-148)/34)*b((w-84)/58)
  const waist=s(295,490,d)*(1-s(545,680,d)),ribs=s(140,300,d),front=s(6,70,y)
  p[i]*=1+.042+size*(.087+neck*.076+waist*.076)
  p[i+1]=y*(1+(.075+.038*size)*neck+.054*ribs)
      +front*(7*b((d-228)/42)-(15+15*b((w-64)/50))*b((d-330)/60)+7*waist)
      +front*2.65*b(x/12)*b((d-115)/10)-3.4*b((d-130)/47)*(1-front)
  p[i+2]+=4*s(55,112,d)-6.6*trap*size+.027*Math.max(0,d-186)
 }
 return mesh
}
