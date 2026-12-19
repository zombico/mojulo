import {screen,reserve,handoff} from './core/appliance.mjs'
export const period=13.2
export const transferLimits={delta:[0,15],drift:[0,10],collar:[95,100],inZone:[1,1]}
export function evaluate(r){
 const gate=handoff({sourceClear:true,destinationReady:true,measurements:r},{preMin:[693,1047],preMax:[693,1047],preWidth:[0,354],preHeight:[0,90]})
 const post=screen({...r,inZone:Number(r.inZone)},transferLimits)
 return {gate:gate.action,accepted:gate.ok&&post.ok,compact:screen(r,{afterX:[0,260],afterY:[0,260]}).ok}
}
export function schedule(n){
 let calendar={}
 return Array.from({length:n},(_,i)=>{
  const pair=reserve(calendar,{resources:['pair'],earliest:i*period,duration:13.2})
  const collector=reserve(pair.calendar,{resources:['collector'],earliest:pair.start+7.8,duration:12.6})
  calendar=collector.calendar
  return {start:pair.start,delivery:collector.start+8.7,ready:collector.end}
 })
}
