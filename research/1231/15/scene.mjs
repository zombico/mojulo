// New layout, seed and lighting. The two inhabitants bring their existing 05 take.
import source from '../10/workshop.json' with {type:'json'}
export const room=structuredClone(source)
room.geocube.palette.seed=5037811
room.rooms=[{id:'archive',x:0,y:0,w:8,d:7,h:4.5}]
const prop=(id,kind,at,facing,scale,finish)=>({id,kind,room:'archive',at,facing,scale,finish})
room.props=[
  prop('ledger','workbench',[4,5.42],'-y',1.13,'oak'),
  prop('tides','press',[1.42,4.97],'+x',.59,'steel'),
  prop('vault','tool-chest',[6.49,5.63],'-y',1.42,'oak'),
  prop('lock','tool-chest',[6.97,3.62],'-x',1,'steel'),
  prop('seal','tool-chest',[1.08,3.03],'+x',.88,'oak')]
room.lights=[
  {at:[3.68,5.05,1.67],color:'#ff9a42',intensity:6.4,radius:5.8,cast:'authored'},
  {at:[5.85,2.32,2.68],color:'#52b7ff',intensity:3.1,radius:5.9,cast:'authored'}]
export const moves=[{region:'Quay',index:0,color:'#47dcfc'},{region:'Quay',index:1,color:'#ff5a45'}]
export const camera={pos:[4,.48,1.67],target:[4,5.57,1.38],vfov:60}
export function position(take){
  take.camera=camera
  for(const [i,a] of take.actors.entries()){
    const start=[...a.frames[0].at]
    for(const f of a.frames){
      for(const p of [f.at,f.feet.L.at,f.feet.R.at]){
        p[0]=(i?5.22:2.76)+(i?-1:1)*(p[0]-start[0])
        p[1]=(i?4.1:3.12)+(i?-1:1)*(p[1]-start[1])
      }
      if(i)f.yaw-=Math.PI
    }
  }
  return take
}
