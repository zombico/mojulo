import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createWorld} from './contracts.js'
import {dispatch} from './workgroups.js'

const edit = value => ({resource:'pier',field:'span',value})
function setup(overrides = {}, validate = () => ({ok:true})) {
  const owner = createWorld({world:'port', epoch:'a', resources:{pier:{span:0,tint:'red'}}, validate})
  const command = {
    version:1, op:'fit', reduce:'min', binding:{revision:'r1',units:'m'},
    writes:[['pier','span']], base:{world:'port',epoch:'a',revision:0},
    params:{scores:[2,0,0,null,3,1,0]}, budget:{lanes:7,width:3,finalists:2}
  }
  const kernel = {op:'fit',binding:{units:'m',revision:'r1'},prepare(params,resources) {
    assert(Object.isFrozen(params.scores))
    assert.equal(resources.pier.span,0)
    return {
      count:params.scores.length, expand:i => [edit(i+1)],
      evaluate:({pier},lane) => {
        assert(Object.isFrozen(pier))
        assert.equal(pier.tint,'red')
        assert.equal(pier.span,lane+1)
        return params.scores[lane]
      },
      verify:(_,lane) => lane !== 1,
      ...overrides
    }
  }}
  const run = changes => dispatch(owner,{...command,...changes},kernel)
  return {owner,command,run}
}

test('ties, rejection, failed first choice and a partial last group preserve lane identity', () => {
  const {run,owner,command} = setup()
  for (const width of [1,2,3,7,32]) {
    const {view,receipt} = run({budget:{...command.budget,width}})
    assert.equal(receipt.groups,Math.ceil(7/width))
    assert.deepEqual([receipt.evaluated,receipt.eligible,receipt.rejected],[7,6,1])
    assert.deepEqual(receipt.attempts,[{lane:1,score:0,ok:false},{lane:2,score:0,ok:true}])
    assert.equal(receipt.winner,2)
    assert.equal(owner.preview(view).pier.span,3)
    assert.equal(owner.snapshot().resources.pier.span,0)
    assert(Object.isFrozen(receipt.command.params.scores))
  }
})

test('only explicit owner approval advances the revision', () => {
  const {owner,run} = setup()
  const {view} = run()
  assert.equal(owner.publish(view).nextRevision,1)
  assert.throws(() => run(), /STALE/)
  const blocked = setup({}, () => ({ok:false}))
  assert.equal(blocked.owner.publish(blocked.run().view).ok,false)
  assert.equal(blocked.owner.snapshot().revision,0)
})

test('wrong instructions, epochs, measurements and scopes fail closed', () => {
  const {command,run} = setup()
  for (const changes of [{version:2},{op:'other'},{reduce:'max'}])
    assert.throws(() => run(changes), /INSTRUCTION/)
  assert.throws(() => run({base:{...command.base,epoch:'b'}}), /STALE/)
  for (const changes of [{units:'cm'},{revision:'r2'}])
    assert.throws(() => run({binding:{...command.binding,...changes}}), /BINDING/)
  for (const writes of [[],[['pier','lost']], [...command.writes,...command.writes]])
    assert.throws(() => run({writes}), /SCOPE/)
  assert.throws(() => run({writes:[['pier','tint']]}), /WRITE/)
  assert.throws(() => run({params:{score:Infinity}}), /INVALID_DATA/)
})

test('budgets fail before expansion and never silently truncate', () => {
  const {run,command} = setup({expand:() => assert.fail()})
  for (const changes of [{width:0},{width:.5},{lanes:-1},{finalists:8}])
    assert.throws(() => run({budget:{...command.budget,...changes}}), /BUDGET/)
  assert.throws(() => run({budget:{...command.budget,lanes:6}}), /CAPACITY/)
})

test('empty search, all rejected and verification exhaustion abstain', () => {
  for (const [overrides,attempts] of [[{count:0},0],[{evaluate:()=>null},0],[{verify:()=>false},2]]) {
    const {run,owner} = setup(overrides)
    const {view,receipt} = run()
    assert.equal(receipt.attempts.length,attempts)
    assert.equal(receipt.winner,null)
    assert.equal(view,undefined)
    assert.equal(owner.snapshot().revision,0)
  }
})

test('invalid scores and non-boolean verification cannot select a winner', () => {
  for (const score of [NaN,Infinity,undefined,'1',Promise.resolve(0)])
    assert.throws(() => setup({evaluate:()=>score}).run(), /SCORE/)
  for (const verdict of [1,{ok:true},Promise.resolve(true)])
    assert.throws(() => setup({verify:()=>verdict}).run(), /VERDICT/)
})

test('a revision change during verification invalidates the result', () => {
  const {owner,run} = setup({verify() {
    owner.publish(owner.fork([edit(10)]))
    return true
  }})
  assert.throws(() => run(), /STALE/)
})
