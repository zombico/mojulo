import {readFileSync} from 'node:fs'
import {bridgePair,support} from '../../1228d1/science/bridge.mjs'
import {replay} from '../../1228d1/science/investigate.mjs'

function inspect([command,...args]) {
  if(command==='replay' && args.length===1) {
    const pair=replay(support,JSON.parse(readFileSync(args[0],'utf8')))
    const a=pair.reference.input,b=pair.trial.input
    if(a.plan!=='lock'||b.plan!=='shore'||a.mass!==b.mass||a.x!==b.x)
      throw Error('Compare Lock and Shore at the same mass and position')
    return pair
  }
  if(command==='bridge' && args.length===2 && args.every(s=>s.trim() && Number.isFinite(Number(s))))
    return bridgePair(...args.map(Number))
  throw Error('Use replay file.json or bridge mass_kg x_metres')
}

console.log(JSON.stringify(inspect(process.argv.slice(2)),null,2))
