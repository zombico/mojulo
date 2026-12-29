// Humanji 18. The phrase has one sampled body and several interpretations.
// Build once so a paused or reverse scrub inherits the same history as playback.
function read18(){
 const frames=[],N=144
 for(let i=0;i<=N;i++){
  const f=71+i/4,r=solve17(f)
  frames.push({f,reach:pin(15).y,seat:pin(0).z,yaw:r.angles[2],lift:girdle17.right.delta.z})
 }
 const peak=(field,sign=1)=>frames.reduce((a,b)=>a[field]*sign>b[field]*sign?a:b)
 const hit=peak('reach'),load=peak('yaw',-1)
 let pressure=0,air=0,release=0
 for(let i=0;i<=N;i++){
  const x=frames[i],f=x.f
  const go=frames[Math.min(N,i+3)].reach-frames[Math.max(0,i-3)].reach
  const drive=ease(.006,.108,go),draw=ease(.006,.115,-go)
  const low=ease(.821,.778,x.seat),turn=ease(-16,36,x.yaw)
  const carry=ease(-.004,.026,x.lift),out=ease(.42,.93,x.reach)
  const request=clamp(.51*low+.38*drive+.24*turn+.23*carry+.24*out)
  pressure+=(request-pressure)*(request>pressure?.49:.102)
  const impulse=clamp(.53*drive+.64*turn+.36*carry)*(1-.9*draw)
  air+=(impulse-air)*(impulse>air?.26:.14)
  release=Math.max(draw,release*.916)
  Object.assign(x,{drive,draw,low,turn,carry,out,pressure,air,release})
 }
 return {frames,hit:hit.f,load:load.f,maxReach:hit.reach,span:Math.max(.001,hit.reach-frames[N].reach)}
}
function cue18(bank,f){
 const t=clamp((f-71)/36)*144,i=Math.min(143,Math.floor(t)),a=bank.frames[i],b=bank.frames[i+1]
 return Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*(t-i)]))
}
function act18(bank,f,take,anticipate=3,residue=1,hint=1){
 const x=cue18(bank,f),fix=ease(bank.load-anticipate-2.8,bank.load-anticipate+.25,f)
 const returning=ease(bank.hit+1,bank.hit+8,f)
 const rest=returning*(1-.57*x.release)
 const lock=fix*(1-.21*rest),brace=x.pressure
 const high=take==='effort',proud=take==='proud'
 // Act the out-breath. This is an authored response to the motion, not a lung model.
 const breath=clamp(.77*x.air+.23*x.carry)
 const after=x.release*residue
 const brow=.02+.32*lock+.49*brace+.12*x.drive+.09*after-.25*rest
 const narrow=-.27+.43*lock+.58*brace+.15*x.turn+.12*after-.18*rest
 const smirk=proud?(.57+.34*rest+.28*returning):0
 const p={x:-.47*(1-fix)+.025*fix,y:-.18*(1-fix)+.04*fix,close:0,
  brow:brow+(high?.19*breath:0)-(proud?.43:0),
  narrow:narrow+(high?.14*breath:0)-(proud?.11:0),
  arch:proud?.72+.22*rest:.08+.12*x.low,
  smile:.08-.34*lock-.31*brace+.12*rest+smirk,
  open:clamp(.014+.085*(1-fix)+.035*x.low+breath*(high?.86:proud?.078:.245)+after*(high?.22:.13))}
 if(take==='still')Object.assign(p,{x:0,y:0,brow:.68,narrow:.72,arch:.1,smile:-.48,open:.04})
 // 18B. Require both the reversal and a real withdrawal. Keep one small trace at guard.
 const retreat=f<=bank.hit?0:clamp((bank.maxReach-x.reach)/bank.span)
 const unbrace=ease(.76,.18,brace)
 const tell=take==='iris'?hint*ease(.075,.83,retreat)*unbrace:0
 const trace=.24+.76*ease(.065,.76,x.release)
 p.corner=tell*trace
 p.open*=1-.79*tell
 p.smile+=.135*p.corner
 return {p,x,fix,breath,retreat}
}
