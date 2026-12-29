// Creator releases supply code. The only part carried back from a Visit is JSON.
import {createHash} from 'node:crypto'
import {receiptStart,receiptHTML} from '../../control/lib/world/game-tag.mjs'

const hash=text=>createHash('sha256').update(text).digest('hex')
const slot='<script type="application/json" id="mojulo-visit-data">'
const registration='MojuloVisit.register('
const ensure=(ok,reason)=>{if(!ok)throw Error(reason)}
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const games=['mojulo-survey','kurotani-last-bell','kurotani-village']

function field(html,start){
  const index=html.indexOf(start)
  ensure(index>=0&&index===html.lastIndexOf(start),'Missing or duplicate '+start.split('id="')[1].split('"')[0])
  const offset=index+start.length,end=html.indexOf('</script>',offset)
  ensure(end>=offset,'Truncated game data')
  const raw=html.slice(offset,end)
  ensure(!raw.includes('<'),'Expected escaped game data')
  return raw.trim()?JSON.parse(raw):null
}

// Also runs immediately before the browser adapter gets a returned moment.
// Rules for winning and the simulation remain in the original game.
function checkMoment(receipt,moment){
  const {clock,state,rules,revision}=moment||{}
  if(revision!==receipt.revision)throw Error('Different gameplay revision')
  if(!Number.isFinite(clock)||clock<0||!state||!rules)throw Error('Invalid moment')
  function check(value){
    if(typeof value==='number'&&!Number.isFinite(value))throw Error('Nonfinite state')
    if(typeof value==='string'&&value.includes('<'))throw Error('Markup in player state')
    if(value&&typeof value==='object')for(const [k,v] of Object.entries(value)){
      if(['constructor','prototype','__proto__'].includes(k))throw Error('Invalid state key')
      check(v)
    }
  }
  check(state)
  if(receipt.game==='mojulo-survey'){
    if(clock!==state.run?.time||Object.keys(rules).length!==Object.keys(receipt.recipe).length||
      !Object.entries(receipt.recipe).every(([k,v])=>rules[k]===v))throw Error('Different Survey recipe or clock')
  }else{
    const g=state.game,p=g?.s?.p,f=g?.flags
    if(rules.hz!==60||Object.keys(rules).length!==1||clock!==g?.clock||!Number.isSafeInteger(clock)||
       ![p?.x,p?.z,state.time].every(Number.isFinite)||!Array.isArray(g.streak)||!f)
      throw Error('Invalid Kurotani state or clock')
    if(f.span&&f.forged||f.coil&&(f.span||f.forged)||
       f.span&&(!Number.isSafeInteger(g.sent)||g.sent<0||g.sent>clock))
      throw Error('Inconsistent Lantern Ward crossing')
  }
}

// Adapt only the published registration. Keep the original kit, game and
// archived pages unchanged. The kit remains responsible for generation.
function registerGame(kit,receipt,validate,adapter){
  if(adapter.id!==receipt.game||adapter.version!==receipt.version)throw Error('Wrong game adapter')
  const returned=kit.register({...adapter,
    capture(){return {...adapter.capture(),revision:receipt.revision}},
    restore(moment){
      validate(receipt,moment)
      const {revision,...visit}=moment
      adapter.restore(visit)
    }
  })
  document.getElementById('handoff').title='Revision '+receipt.revision.slice(0,12)+' · Visit '+kit.generation
  return returned
}

const hook=game=>`${game===games[0]?'':';'}(${registerGame})(MojuloVisit,JSON.parse(document.getElementById('mojulo-game-revision').textContent),${checkMoment},`

export function publishGame(html,game,project){
  ensure(games.includes(game)&&!html.includes(receiptStart)&&field(html,slot)===null,'Expected a fresh game release')
  ensure(html.split(registration).length===2&&html.includes("id:'"+game+"'"),'Expected one matching Visit adapter')
  const revision=hash(html)
  const receipt={kind:'mojulo.game/1',game,revision,entrance:'visit',version:1}
  if(game===games[0]){
    const {receipt:r,recipe}=project||{}
    ensure(r?.format==='mojulo.survey/1'&&revision===r.pageHash&&r.recipeHash===hash(JSON.stringify(recipe,null,2)+'\n'),
      'Expected verified Survey archive')
    Object.assign(receipt,{edition:r.revision,recipe})
  }
  return html.replace(slot,()=>receiptHTML(receipt)+slot).replace(registration,()=>hook(game))
}

function readPage(html){
  const receipt=field(html,receiptStart)
  ensure(receipt?.kind==='mojulo.game/1'&&digest(receipt.revision)&&typeof receipt.game==='string'&&receipt.game,
    'Invalid game receipt')
  if(['play','arena'].includes(receipt.entrance))return {receipt}
  ensure(receipt.entrance==='visit'&&games.includes(receipt.game)&&receipt.version===1,'Unknown Visit adapter')
  const data=field(html,slot)
  if(data!==null){
    ensure(data.kind==='mojulo.visit/1'&&data.game===receipt.game&&data.version===receipt.version,'Different game or version')
    ensure(Number.isSafeInteger(data.generation)&&data.generation>0,'Invalid generation')
    checkMoment(receipt,data.visit)
  }
  return {receipt,data}
}

export function inspectGame(html){
  const {receipt,data}=readPage(html)
  return {...receipt,visit:data?{generation:data.generation,clock:data.visit.clock}:null}
}

export function resumeGame(original,returned){
  const {receipt,data:prior}=readPage(original)
  ensure(receipt.entrance==='visit'&&!prior,'Start from a fresh Visit release')
  const source=original.replace(receiptHTML(receipt),'').replace(hook(receipt.game),registration)
  ensure(hash(source)===receipt.revision,'Changed release source')
  const {receipt:other,data}=readPage(returned)
  ensure(data&&receipt.game===other.game&&receipt.version===other.version,'Expected a Visit from this game')
  checkMoment(receipt,data.visit)
  const {kind,game,version,generation,visit:{clock,rules,state,revision}}=data
  const clean=JSON.stringify({kind,game,version,generation,visit:{clock,rules,state,revision}}).replaceAll('<','\\u003c')
  return original.replace(slot,()=>slot+clean)
}
