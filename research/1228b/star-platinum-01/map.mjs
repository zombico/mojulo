import {ticks} from './world.mjs'

// One coordinate system, two layers. A null target cannot award or cost a point.
// Reference values on qualitative stars are directions, never acceptance margins.
const stars=[
  ['Rhino', a=>1-a.armour/65, 1, 'clear', 'clear', a=>a.clear],
  ['Hull', a=>a.hull/100, 1, 'undamaged', '100 HP', a=>a.hull===100],
  ['Scan site', a=>1-a.distance/40, 1-6/40, 'nearby', '≤ 6 m', a=>a.distance<=6],
  ['Thrust', a=>a.boost, .9, 'reserve', '≥ 0.90', a=>a.boost>=.9],
  ['Cutter', a=>a.locked?0:1-a.heat, .7, 'cool & free', '≤ 0.30, free', a=>a.heat<=.30&&!a.locked],
  ['Time', a=>1-a.ticks/ticks, 1-756/ticks, 'prompt', '≤ 756 ticks', a=>a.ticks<=756]
]
export const levels=['Clear the Rhino encounter.',
  'Clear the Rhino encounter. Finish promptly with the hull undamaged, near the scan site, with thrust in reserve and the cutter cool and unlocked.',
  'Clear the Rhino encounter. At clearance require 100 HP, distance to the scan site ≤ 6 m, boost ≥ 0.90, heat ≤ 0.30, no active lockout and elapsed time ≤ 756 ticks.']
export function laminate(actual,level){
  if(![0,1,2].includes(level))throw Error('Unknown precision')
  return stars.map(([name,read,threshold,soft,hard,test],i)=>{
    const value=Math.max(0,Math.min(1,read(actual)))
    const target=!i?1:level===0?null:level===1?1:threshold
    return {name,value,target,label:i&&level===0?'open':level===1?soft:hard,
      gap:target===null?null:Math.max(0,target-value),
      pass:!i||level===2?test(actual):null}
  })
}
export function verdict(a){
  const missed=laminate(a,2).filter(s=>!s.pass).map(s=>s.name)
  return {clear:a.clear,meets:a.clear&&!missed.length,missed}
}
export function chart(actual,level,caption){
  const sky=laminate(actual,level)
  const xy=(i,r)=>[310+r*Math.sin(i*Math.PI/3),255-r*Math.cos(i*Math.PI/3)]
  const point=(i,r)=>xy(i,r).join(',')
  const gold='#ffd27d', ice='#63e6ec', grey='#a4b9ca'
  const label=(x,y,t,c,size=16,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+size+'" fill="'+c+'">'+t.replaceAll('&','&amp;')+'</text>'
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="860" height="512" font-family="DejaVu Sans,sans-serif"><rect width="100%" height="100%" fill="#0a1828"/>'
  for(let r=36;r<=144;r+=36)svg+='<circle cx="310" cy="255" r="'+r+'" fill="none" stroke="#23384d"/>'
  for(const [i,s] of sky.entries()){
    svg+='<polyline points="310,255 '+point(i,144)+'" stroke="#48647c"/>'
    const [x,y]=xy(i,198)
    svg+=label(x,y-2,s.name,'#eaf4ff',18)+label(x,y+21,s.label,s.target===null?grey:gold)
  }
  svg+='<polygon points="'+sky.map((s,i)=>point(i,144*s.value)).join(' ')+'" fill="#52cedf" fill-opacity=".12" stroke="'+ice+'" stroke-width="2"/>'
  for(const [i,s] of sky.entries()){
    const [x,y]=xy(i,144*s.value)
    if(s.target!==null){
      const [u,v]=xy(i,144*s.target)
      svg+='<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+gold+'" stroke-width="2" stroke-dasharray="4 4"/><path d="M'+u+' '+(v-10)+'l10 10 -10 10 -10 -10z" fill="none" stroke="'+gold+'" stroke-width="2"/>'
    }
    svg+='<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="'+ice+'"/>'
  }
  const right=(y,t,c=grey,size=15)=>label(585,y,t,c,size,'start')
  svg+=right(60,'THE SURVEY',grey,13)+right(96,caption,'#fff',24)+right(148,'◆  Aspiration',gold,18)+right(180,'●  Observed',ice,18)
  svg+=right(235,'Outward is better.')+right(260,'Open axes have no target.')+right(285,'Time shows horizon left.')
  svg+=right(354,'Position and reserves')+right(378,'are assessed at clearance.')+right(449,actual.clear?'RHINO CLEARED':'RHINO ACTIVE',ice)
  return svg+'</svg>'
}
