// node compare.mjs dam | node compare.mjs replay
import {readFileSync} from 'node:fs'
import {investigate,replay} from './investigate.mjs'
import {fromWidget,hydro} from './hydro.mjs'
import {street,step} from './worlds.mjs'
import {fragments,support,carryPair,bridgePair} from './landing.mjs'
import {vault,vaultPair} from './illumination.mjs'

const [command,...args] = process.argv.slice(2)
function numbers(...defaults) {
  if(args.length>defaults.length||args.some(v=>!v.trim()||!Number.isFinite(Number(v))))
    throw Error('Expected up to '+defaults.length+' finite numbers')
  return defaults.map((v,i)=>i<args.length?Number(args[i]):v)
}
async function example() {
  switch (command) {
    case 'dam': return fromWidget({version:hydro.revision,base:[60,100,20,80],trial:[60,100,40,80]},
      'Equal spill can conceal a change in power and stored water.')
    case 'light': return investigate(street,{lamps:false,protectPost:false},{lamps:true},
      'Lighting can change the preferred construction at a fixed budget.')
    case 'step': return investigate(step,{time:1.86,actor:'Ren',transfer:false},{transfer:true},
      'The pelvis moves sideways while both foot paths stay fixed.')
    case 'carry': return carryPair()
    case 'bridge': return bridgePair(...numbers(200,0))
    case 'vault': return vaultPair(...numbers(4.5,1))
    case 'door': {
      const {tool}=await import('../door/instrument.mjs')
      const [space]=numbers(0)
      return investigate(tool,{space,method:3},{method:2},
        'The selected policy stays within 96 tiles after startup and agrees with full refresh.')
    }
    case 'relay': {
      const {instrument}=await import('../relay/instrument.mjs')
      const [relay,phase]=numbers(0,0)
      return investigate(instrument,{relay,phase,surface:'cap',condition:'ready'},{condition:'linked'},
        'Activation alone leaves the metal unchanged. Coupling the lamp should change it.')
    }
    case 'replay': {
      if(args.length>1)throw Error('Expected one file or stdin')
      const pair = JSON.parse(readFileSync(args[0] ?? 0,'utf8'))
      if (pair.version===hydro.revision) return fromWidget(pair)
      let instrument = [hydro,street,step,fragments,support,vault].find(i=>i.revision===pair.revision)
      if(pair.revision==='door-1')instrument=(await import('../door/instrument.mjs')).tool
      if(pair.revision==='aphelion-receiver/1')instrument=(await import('../relay/instrument.mjs')).instrument
      if (!instrument) throw Error('No instrument registered for this version')
      return replay(instrument,pair)
    }
    default: throw Error('Choose dam, light, step, carry, bridge [kg [x_metres]], vault [seconds [mode]], door [room], relay [index [phase]], or replay [file]')
  }
}
console.log(JSON.stringify(await example(),null,2))
