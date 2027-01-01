import original from '../10/workshop.json' with {type:'json'}
import cli4 from './inputs/7-4.json' with {type:'json'}
import mcp4 from './inputs/10-4.json' with {type:'json'}
import mcp6 from './inputs/10-6.json' with {type:'json'}
export const archive={cli4,cli6:original,mcp4,mcp6}
export const camera={pos:[3,.38,1.62],target:[3,4.6,1.14],vfov:63,width:840,height:585}
const copy=structuredClone
const bad=copy(original)
Object.assign(bad.props[1],{at:[4.95,4.7],scale:1})
export {bad}
// Each contrast starts with exactly the same control.
const control=copy(original)
control.props[1].at[0]=5.08
for(const p of control.props)p.finish=p.kind==='press'?'steel':'oak'
control.lights[1].cast='authored'
const wall=copy(control),blocked=copy(control),palette=copy(control),reach=copy(control),
  excess=copy(control),kit=copy(control)
wall.props[1].at[0]=5.48
Object.assign(blocked.props[1],{at:[3,2.1],scale:.56})
delete palette.lights[0].cast
for(const l of reach.lights)l.radius=.32
for(const p of kit.props)delete p.finish
for(const [x,y] of [[1,1],[2,1],[3,1],[4,1]])
  excess.lights.push({at:[x,y,2.48],radius:2.5,color:'#f9c784',intensity:.6,cast:'authored'})
export const cases={control,wall,blocked,kit,palette,reach,excess}
