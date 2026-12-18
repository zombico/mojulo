// R3, vented concept only. SI except for geometry in mm and temperatures in °C.
import {MATTER, TRANSPORT} from '../../../lib/graph/rupa/matter.js'
import {r3, seating} from './r3-fit.mjs'

// The renderer consumes this same rounded-slot profile.
export const slots=[-1,0,1].map(j=>({half:j===0?6:4.6,radius:1.18,y:4.3*j}))
export const areaMm2=slots.reduce((a,{half,radius:r})=>a+4*half*r+Math.PI*r*r,0)
export const model=Object.freeze({
  // Saturated vapour at 100 °C, NISTIR 5078 Table 1. Remaining parameters are assumptions.
  latent:2256400,rho:0.59817,waterCp:4180,ambient:22,boil:100,cd:.65,
  riceKg:.25,riceCp:1500,waterKg:.47,potKg:.38,plateKg:.26,
  uptakeKgPerKg:1.42,uptakeSeconds:260,returnFraction:.18,
  fullW:480,simmerW:265,contactWK:23,lossWK:1.15,plateLossWK:.32,
  warmTarget:70,guardC:155,minutes:75,
})
// Inverted low-head discharge law. This estimates required slot pressure
// drop given through-flow, never an absolute or blocked-vessel pressure.
export function ventDrop(kgS,open=1){
  if(!Number.isFinite(kgS)||kgS<0||!Number.isFinite(open)||open<0||open>1)throw Error('Invalid vent inputs')
  const area=areaMm2*open
  if(open<.5)return {area,pa:null,velocity:null,reason:'Outside vented model'}
  const velocity=kgS/(model.rho*area*1e-6)
  const pa=.5*model.rho*(velocity/model.cd)**2
  if(pa>100)return {area,pa:null,velocity:null,reason:'Outside small pressure-drop model'}
  return {area,pa,velocity}
}
export function cycle({offset=0,keepWarm=true,open=1,dt=.25}={}){
  if(![.5,.25,.125].includes(dt))throw Error('Unsupported integration step')
  if(ventDrop(0,open).pa===null)throw Error('Outside vented model')
  if(typeof keepWarm!=='boolean')throw Error('Expected a boolean')
  const fit=seating(offset)
  if(fit.head<0||offset < -5)throw Error('Outside fit study')
  const m=model, cp=MATTER.aluminium.heat
  const plateC=m.plateKg*cp,dryC=m.riceCp*m.riceKg+m.potKg*cp
  const face=Math.PI*(r3.heaterRadius**2-12**2)*1e-6
  const coupling=1/(1/m.contactWK+fit.lift*.001/(TRANSPORT.air.k*face))
  let plate=m.ambient,bulk=m.ambient,free=m.waterKg,absorbed=0,escaped=0,returned=0
  let input=0,loss=0,phase='Heat',boiledAt=null,warmAt=null,stopAt=null
  let steam=0,wattSeconds=0
  const samples=[]
  for(let i=0;i<=m.minutes*60/dt;i++){
    const t=i*dt
    if(Number.isInteger(t)){
      const sensible=plateC*(plate-m.ambient)+(dryC+(free+absorbed)*m.waterCp)*(bulk-m.ambient)
      const ventJ=escaped*(m.latent+m.waterCp*(m.boil-m.ambient))
      const balance=input-loss-ventJ-sensible
      samples.push({t,phase,plate,bulk,free,absorbed,escaped,returned,steam,wattSeconds,
        wh:input/3600,loss,ventJ,sensible,balance,...ventDrop(steam,open)})
      steam=0;wattSeconds=0
      if(t===m.minutes*60)break
    }
    const watts=phase==='Stop'||phase==='Coast'?0:phase==='Heat'?m.fullW:phase==='Boil'?m.simmerW:
      Math.min(130,Math.max(0, (m.warmTarget-m.ambient)*(m.lossWK+m.plateLossWK)+12*(m.warmTarget-bulk)))
    const transfer=coupling*(plate-bulk)*dt
    const pLoss=m.plateLossWK*(plate-m.ambient)*dt,bLoss=m.lossWK*(bulk-m.ambient)*dt
    input+=watts*dt;wattSeconds+=watts*dt;loss+=pLoss+bLoss
    plate+=(watts*dt-transfer-pLoss)/plateC
    // Uptake reallocates water within one wet node. No change in its heat capacity.
    const rate=Math.min(1,Math.max(0,(bulk-60)/40))/m.uptakeSeconds
    const uptake=Math.min(free,(m.uptakeKgPerKg*m.riceKg-absorbed)*(-Math.expm1(-rate*dt)))
    absorbed+=uptake;free-=uptake
    const wetC=dryC+(free+absorbed)*m.waterCp
    bulk+=(transfer-bLoss)/wetC
    if(bulk>=m.boil&&free>0){
      if(phase==='Heat'){phase='Boil';boiledAt=t+dt}
      const excess=(bulk-m.boil)*wetC
      const net=Math.min(free,excess*(1-m.returnFraction)/m.latent)
      const condensate=net*m.returnFraction/(1-m.returnFraction)
      free-=net;escaped+=net;steam+=net;returned+=condensate
      // Condensate rejoins the pot at boiling temperature, rejecting its latent heat.
      loss+=condensate*m.latent
      bulk=m.boil+Math.max(0,excess-(net+condensate)*m.latent)/(wetC-net*m.waterCp)
    }
    if(free===0&&phase==='Boil'){phase=keepWarm?'Warm':'Coast';warmAt=t+dt}
    if(plate>=m.guardC&&phase!=='Stop'){phase='Stop';stopAt=t+dt}
  }
  return {fit,coupling,keepWarm,open,dt,boiledAt,warmAt,stopAt,samples}
}
