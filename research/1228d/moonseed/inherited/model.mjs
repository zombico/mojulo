import {pond as still} from './root/world.mjs'
import {pond as first} from './orig/answer.mjs'
import {pond as next} from './after/answer.mjs'
import {pond as alt} from './cold/answer.mjs'
export const worlds=[still,first,next,alt]
export const pads=[[4.8,5.72],[6.25,3.46],[7.42,6.98],[3.32,8.15],[2.02,5.58],[9.16,4.45],[10.12,8.46],[11.95,3.45],[12.98,7.12],[14.12,5.19],[5.38,10.25],[8.34,10.81]].map(([x,y])=>({x,y}))
export const stone={x:5.75,y:4.55,at:.36}
export const input={stones:[stone],pads,speed:3.42,reach:3.25}
