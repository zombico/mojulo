// Compare three render policies on the very same D10 planting. No replay images.
import {garden} from '../coalescence-02/pond.mjs'
import {options} from '../moonseed/garden.mjs'
import {show} from '../moonseed/live.mjs'
import {sampler,waterPass,cap} from './water.mjs'
import {lightAtlas} from './light.mjs'

export function renderer(){
  const field=sampler(), atlas=lightAtlas(), choice=garden(options.sites.length)(options)
  function draw(t,policy){
    if(!['before','reuse','after'].includes(policy))throw Error('Unknown pass')
    if(!Number.isFinite(t)||t<0||t>4)throw Error('Outside the four-second take')
    const sol=choice.expose(t)
    const active=t>=options.stones[0].at // overlapping waves through the end of this take
    // The unperturbed water has translucent edges. A seek must start on a clean canvas.
    if(!active)document.getElementById("scene").getContext("2d").clearRect(0,0,1440,890)
    const pass=policy==='before'||!active?null:waterPass(sol,policy==='after',field)
    const state=show('find',t,{},false,false,{sol,pass,stamp:policy==='after'&&active?atlas:null})
    const meter=pass?.meter??{base:active?cap:0,mirror:0,crest:0,limit:cap}
    return {state,meter}
  }
  return {draw,stats:()=>({field:field.stats(),atlas:atlas.stats()})}
}
