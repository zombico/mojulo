import {readFileSync,writeFileSync} from 'node:fs'
import {createBatch} from '../../control/lib/world/compute.js'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe} from '../world-alpha2/live.mjs'
import {prepare} from '../world-alpha3f/provider.mjs'
import {pack,cpu,reduce,gpu} from './packed.mjs'
import {design,bays,reaches,widths,slopes,trims} from '../world-alpha1/design.mjs'

const live=observe(await buildSky())
const scene={rain:live.rain.inputs,sky:live.sky.inputs,physicalRevision:'bellwater/19'}
const inspect=prepare({resources:{scene},epoch:'alpha3f'})
const levels=[1.2,1.8,2.4,3,3.6]
const jobs=[]
for(const a of levels) for(const b of levels) for(const c of levels)
  if(new Set([a,b,c]).size===3) jobs.push({id:'rain-'+jobs.length,policy:'rain',goals:[a,b,c]})
const reference=jobs.map(job=>({id:job.id,...inspect(job)}))
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const constants='const {bays,reaches,widths,slopes,trims}='+JSON.stringify({bays,reaches,widths,slopes,trims})
const common=[constants,design,pack,cpu,reduce].join('\n')
const source=[common,gpu,createBatch,
  'const fixture='+JSON.stringify({jobs,reference,common,rain:scene.rain,code:read('fit.wgsl')})].join('\n')
writeFileSync('Bellwater-3G.html',read('viewer.html').replace('/* INSERT */',()=>source))
