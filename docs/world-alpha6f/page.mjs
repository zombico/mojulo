import {page as station} from '../world-masonry/page.mjs'
import {make} from '../world-masonry/layout.mjs'
import {readFileSync} from 'node:fs'
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
export const poses=[
 ['Station',[0,0,1.72]],
 ['Platform',[-5.7,20,1.72],[-9.1,28,2.2]],
 ['Bend',[-6.86,25.5,1.72],[-9.28,30.2,1.72]],
 ['Raking view',[-7.91,28,1.72],[-9.44,30.6,1.6]],
 ['At the seam',[-8.13,28.7,1.72],[-9.1,28.56,1.62]]
].map(([name,pos,look])=>({name,pos,look}))
export function page(){
 let html=station(make())
 function patch(a,b){
  if(html.split(a).length!==2)throw Error(a)
  html=html.replace(a,()=>b)
 }
 patch('d>=0&&d<=27','d>=0&&d<=35')
 patch('min(28,hi)','min(36,hi)')
 for(const call of ['spruce(x,d,4,h-4)','spruce(x-1,d+2,3,h-4)','spruce(wall(d)-1.7,d,1,rand(5,10))']){
  patch(call,'{const begin=pos.length;'+call+';if(d<39)cutTrees.push([begin,pos.length])}')
 }
 patch('for(const [x,d,h] of [[-12','const cutTrees=[];for(const [x,d,h] of [[-12')
 const start='window.__mojCapture={ready:true,hover,ground}'
 patch(start,start+'\n'+read('cliff.js'))
 patch('renderer.render(scene,camera)','window.cut.select(eye);renderer.render(scene,camera)')
 return html
}
