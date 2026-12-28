// The only DOM dependency of the simulated actor and village is a glow texture.
import * as T from '../../control/public/vendor/three/three.module.min.js'
import {build as slate} from '../pixel-to-play-03b/b/scene.mjs'
import {build as cedar} from '../pixel-to-play-03b/a/scene.mjs'
import {machine} from '../rendering-24a/kit/engine.mjs'
import {keeper} from '../pixel-to-play-03g/keeper.mjs'
import {patrol,ward} from '../pixel-to-play-03g/watch.mjs'
import {simulation} from './simulation.mjs'
globalThis.document??={createElement:()=>({getContext:()=>({
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})}
export function fixture(village='Slate',controller=patrol){
 const scene=new T.Scene()
 const world=(village==='Slate'?slate:cedar)(T,scene,machine)
 const actor=keeper(T,scene,world),street=ward(world)
 const game=simulation(village,actor,street,controller)
 return {game,world,scene,actor,street,T}
}
