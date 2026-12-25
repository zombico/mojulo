import {createWorld} from '../control/lib/world/contracts.js'
export const names = ['Bea','Ren']
const side = x => x === 'E' || x === 'W'
export function requireValid(ok) {
  if (!ok) throw Error('Invalid command')
}
const fields = {
  init:['request','linked'], read:[], offer:['rev','to'], accept:['rev','by'],
  turn:['rev','to'], report:['rev','who','value']
}

export function change(desk, cmd) {
  requireValid(cmd.rev === desk.rev && desk.rev < 6)
  const rev = desk.rev + 1
  const patch = {rev}
  switch (cmd.op) {
    case 'offer':
      requireValid(!desk.pending && side(cmd.to) && cmd.to !== desk.keeper)
      patch.pending = cmd.to
      break
    case 'accept':
      requireValid(side(cmd.by) && cmd.by === desk.pending)
      patch.keeper = cmd.by
      patch.pending = null
      break
    case 'turn':
      requireValid(side(cmd.to) && cmd.to !== desk.water)
      patch.water = cmd.to
      patch.flowSince = rev
      break
    case 'report':
      requireValid(names.includes(cmd.who) && typeof cmd.value === 'boolean')
      break
    default: throw Error('Unknown mutation')
  }
  const owner = createWorld({
    world:'river', epoch:String(desk.rev), resources:{desk},
    validate:({desk:next}) => ({ok:side(next.keeper) && side(next.water) &&
      (next.water === desk.water || desk.linked) && next.pending !== next.keeper})
  })
  const view = owner.fork(Object.entries(patch).map(([field,value]) =>
    ({resource:'desk',field,value})))
  requireValid(owner.publish(view).ok)
  return owner.snapshot().resources.desk
}

const mark = x => x === null ? '?' : x ? 'Y' : 'N'
export const rules = {
  met:read => read('water') === read('request'),
  duty:read => 'Keep ' + read('keeper'),
  gates:read => 'open ' + read('water') + ' want ' + read('request'),
  reports:read => 'Bea ' + mark(read('Bea')) + ' Ren ' + mark(read('Ren')),
  note:read => [read('duty'),read('gates'),read('reports'), 'Offer', read('pending') ?? '-', 'Gas', 6-read('rev')].join(' ')
}

export function validateRiver(cmd) {
  requireValid(typeof cmd.op === 'string' && Object.hasOwn(fields,cmd.op))
  const keys = fields[cmd.op]
  requireValid(Object.keys(cmd).length === keys.length+1 && keys.every(k => Object.hasOwn(cmd,k)))
}

export const riverKey = (concept, revision) => ({
  project:'river', concept, scope:'desk', revision:String(revision), code:'river-2'
})
