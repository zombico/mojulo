import {existsSync, readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createWorld} from './control/lib/world/contracts.js'
import {openSessionMemory} from './control/lib/world/session-memory.js'
import {machine} from './docs/pcb-04/engine.mjs'

const file = 'river.sqlite'
const version = 'river-2'
const names = ['Bea','Ren']
const side = x => x === 'E' || x === 'W'
const key = (concept, revision) => ({
  project:'river', concept, scope:'desk', revision:String(revision), code:version
})
const journal = key('publication', 0)
function requireValid(ok) {
  if (!ok) throw Error('Invalid command')
}
const fields = {
  init:['request','linked'], read:[], offer:['rev','to'], accept:['rev','by'],
  turn:['rev','to'], report:['rev','who','value']
}

function change(desk, cmd) {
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
const rules = {
  met:read => read('water') === read('request'),
  duty:read => 'Keep ' + read('keeper'),
  gates:read => 'open ' + read('water') + ' want ' + read('request'),
  reports:read => 'Bea ' + mark(read('Bea')) + ' Ren ' + mark(read('Ren')),
  note:read => [read('duty'),read('gates'),read('reports'), 'Offer', read('pending') ?? '-', 'Gas', 6-read('rev')].join(' ')
}

function run(cmd) {
  requireValid(typeof cmd.op === 'string' && Object.hasOwn(fields,cmd.op))
  const keys = fields[cmd.op]
  requireValid(Object.keys(cmd).length === keys.length+1 && keys.every(k => Object.hasOwn(cmd,k)))
  const init = cmd.op === 'init'
  const readOnly = cmd.op === 'read'
  requireValid(init !== existsSync(file))
  if (init) requireValid(side(cmd.request) && typeof cmd.linked === 'boolean')

  const db = new DatabaseSync(file,{readOnly})
  try {
    const memory = openSessionMemory(db,{readOnly})
    const previous = init ? null : JSON.parse(memory.evidence(journal,1)[0].answer)
    let desk = previous?.desk ?? {rev:0, keeper:'E', pending:null, water:'E',
      request:cmd.request, linked:cmd.linked, flowSince:0}
    if (!init && !readOnly) desk = change(desk,cmd)
    const {rev,keeper,water,request,flowSince} = desk

    // A turn starts a new evidence window even when returning to an earlier side.
    const events = []
    const accounts = {}
    for (const who of names) {
      const address = key(who,flowSince)
      if (cmd.op === 'report' && cmd.who === who) {
        events.push({key:address, source:who+'@'+rev, answer:cmd.value,
          kind:'match', detail:JSON.stringify(cmd)})
        accounts[who] = cmd.value
      } else {
        accounts[who] = memory.evidence(address,1)[0]?.answer ?? null
      }
    }
    const {answers,trace} = machine(rules,previous?.trace)({...desk,...accounts})
    requireValid(/^[ -~]{1,48}$/.test(answers.note))
    if (!readOnly) {
      // One transaction for the publication, trace and any personal report.
      events.push({key:journal, source:'bell-'+rev, answer:JSON.stringify({desk,trace}),
        kind:'match', detail:JSON.stringify(cmd)})
      requireValid(memory.record(events) === events.length)
    }
    return {ok:true,rev,keeper,water,request,pending:desk.pending,met:answers.met,gas:rev,note:answers.note,accounts}
  } finally {
    db.close()
  }
}

try {
  console.log(JSON.stringify(run(JSON.parse(readFileSync(0,'utf8')))))
} catch {
  console.log('{"ok":false}')
}
