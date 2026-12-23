import {hand,conditions,solve,touch} from './hand.mjs'
const wetHand=touch({},conditions.water,solve(hand,conditions.water).preferred[0])
export const face={bearer:'Iva',shape:'broad face',temples:'white streaks',repertoire:'A small bright laugh sometimes escapes after a serious word.'}
// Alternative takes at one beat. A damp touch here elicits a one-beat squeeze
// in this particular performance. The laugh and squeeze timings are staging choices.
export function take({wet,laugh,signal,late=false}){
 const source=wet?wetHand:{wet:[]}
 const damp=source.wet.includes('I')
 const beats=[0,1,2,3,4].map(i=>{
  const squeeze=damp&&i===1,breaks=laugh&&i===1,cue=signal&&i===(late?3:1)
  return {right:squeeze||breaks||cue?'shut':'open',left:breaks?'shut':'open',
    cheek:damp?'bead':'dry',mouth:breaks?'corners lift':'still',sound:breaks?'small laugh':'quiet'}
 })
 return {wet,laugh,signal,late,beats}
}
export const views={
 near:['right'],both:['right','left'],heard:['right','left','mouth','sound'],
 close:['right','left','cheek','mouth','sound']
}
export function witness(take,view,times=[1]){
 return times.map(i=>Object.fromEntries(views[view].map(k=>[k,take.beats[i][k]])))
}
export const takes=Array.from({length:8},(_,i)=>take({wet:!!(i&4),laugh:!!(i&2),signal:!!(i&1)}))
export function possible(t,view){return takes.filter(other=>JSON.stringify(witness(t,view))===JSON.stringify(witness(other,view)))}
export function distinct(view){return new Set(takes.map(t=>JSON.stringify(witness(t,view)))).size}
export function available(t){return t.beats.flatMap((b,i)=>b.right==='open'&&b.left==='open'&&i>0&&t.beats[i-1].right==='open'?[i]:[])}
