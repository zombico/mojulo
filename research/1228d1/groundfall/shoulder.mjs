// Local coordinates in the rib frame, x lateral, y forward, z up.
// The medial anchor stays on the sternum. The lateral end of the clavicle
// follows a constant-length arc. The scapula tracks the curved rib wall.
export function girdle09(cfg,m,side){
 const rad=Math.PI/180,{sin,cos}=Math
 const scale=cfg.actor==='Anika'? .91:cfg.actor==='Erik'?1.035:1
 const t=cfg.t,pulse=(a,b,c,d)=>{
   const ramp=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
   return ramp(a,b)-ramp(c,d)
 }
 const right=side<0,sweep=cfg.clip==='sweep'
 const wind=pulse(.23,1.74,2.53,4.04),follow=pulse(.38,1.93,2.71,4.31)
 const pull=pulse(.14,.63,.8,1.35),returning=pulse(2.64,3.2,3.52,4.26)
 const f=cfg.clip==='reach'?(right? .6*wind+.4*m.push-.125*pull:-.36*follow):
   cfg.clip==='brace'?(right?.42:.67)*(.74*m.brace+.26*wind):
   cfg.clip==='turn'? -side*.245*follow:
   cfg.clip==='settle'?(.27-side*.08)*m.load:
   sweep?(right?wind-.60*returning:0):.032*m.inhale
 const drive=(cfg.travel??1)*(m.walk?.19*side*m.walk.arm:f)
 const up=(cfg.lift??1)*(sweep?(right?11*follow:0):cfg.clip==='reach'?(right?5.9*follow:-1.2*wind):
   cfg.clip==='brace'?(right?4.1:6.7)*m.brace:cfg.clip==='settle'?-2.5*m.load:cfg.clip==='turn'?side*1.3*follow:.74*m.inhale)
 const length=166*scale,anchor=[side*17*scale,62,-174],base=-23
 function tip(a,e){return [anchor[0]+side*length*cos(a*rad)*cos(e*rad),anchor[1]+length*sin(a*rad)*cos(e*rad),anchor[2]+length*sin(e*rad)]}
 const rest=tip(base,6),end=tip(base+19*drive,6+up)
 const delta=end.map((q,i)=>q-rest[i])
 const arc=(31+15*drive)*rad
 const blade=[side*157*scale*sin(arc),-11-130*cos(arc),-221+delta[2]*.62]
 const spin=rad*(4+10.2*drive+.69*up)
 return {right,scale,drive,up,length,anchor,rest,end,delta,blade,spin}
}
