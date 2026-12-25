import {existsSync, readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {names, change, rules, requireValid, validateRiver} from './world/river-rules.mjs'
import {openSessionMemory} from './control/lib/world/session-memory.js'
import {machine} from './docs/pcb-04/engine.mjs'

const file = 'river.sqlite'
const version = 'river-2'
const side = x => x === 'E' || x === 'W'
const key = (concept, revision) => ({
  project:'river', concept, scope:'desk', revision:String(revision), code:version
})
const journal = key('publication', 0)
function run(cmd) {
  validateRiver(cmd)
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
