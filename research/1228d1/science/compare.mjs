// node compare.mjs dam | node compare.mjs replay
import {readFileSync} from 'node:fs'
import {investigate,replay} from './investigate.mjs'
import {fromWidget,hydro} from './hydro.mjs'
import {street,step} from './worlds.mjs'

const [command,path] = process.argv.slice(2)
function example() {
  switch (command) {
    case 'dam': return fromWidget({version:hydro.revision,base:[60,100,20,80],trial:[60,100,40,80]},
      'Equal spill can conceal a change in power and stored water.')
    case 'light': return investigate(street,{lamps:false,protectPost:false},{lamps:true},
      'Lighting can change the preferred construction at a fixed budget.')
    case 'step': return investigate(step,{time:1.86,actor:'Ren',transfer:false},{transfer:true},
      'The pelvis moves sideways while both foot paths stay fixed.')
    case 'replay': {
      const pair = JSON.parse(readFileSync(path ?? 0,'utf8'))
      if (pair.version===hydro.revision) return fromWidget(pair)
      const instrument = [hydro,street,step].find(i=>i.revision===pair.revision)
      if (!instrument) throw Error('No instrument registered for this version')
      return replay(instrument,pair)
    }
    default: throw Error('Choose dam, light, step, or replay [file]')
  }
}
console.log(JSON.stringify(example(),null,2))
