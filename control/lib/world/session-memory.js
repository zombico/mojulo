// Opt-in SQLite store. Supply a dedicated synchronous SQLite connection.
// This module opens no files and does not change the control-plane database.
function check(condition, code) {
  if (!condition) throw Object.assign(new Error(code), {code})
}

function label(text) {
  check(typeof text==='string' && text.trim().length>0, 'INVALID_LABEL')
  return text
}

function address({project,concept,scope,revision,code}) {
  return JSON.stringify([project,concept,scope,revision,code].map(label))
}

function scalar(value) {
  check(typeof value==='string' || typeof value==='boolean' ||
    (Number.isFinite(value) && !Object.is(value,-0)), 'INVALID_ANSWER')
  return JSON.stringify(value)
}

export function openSessionMemory(db,{readOnly=false,capacity=32}={}) {
  check(Number.isSafeInteger(capacity) && capacity>=0, 'INVALID_CAPACITY')
  if (!readOnly) db.exec(`
    CREATE TABLE IF NOT EXISTS seed_events_v1(
      address TEXT NOT NULL, source TEXT NOT NULL, answer TEXT NOT NULL,
      kind TEXT NOT NULL, detail TEXT NOT NULL,
      PRIMARY KEY(address,source)
    );
    CREATE TABLE IF NOT EXISTS seed_votes_v1(
      address TEXT NOT NULL, answer TEXT NOT NULL,
      matches INTEGER NOT NULL, verified INTEGER NOT NULL,
      PRIMARY KEY(address,answer)
    );
  `)
  const version=db.prepare('PRAGMA data_version')
  const summary=db.prepare('SELECT answer,matches,verified FROM seed_votes_v1 WHERE address=? ORDER BY answer')
  const audit=db.prepare('SELECT source,answer,kind,detail FROM seed_events_v1 WHERE address=? ORDER BY rowid DESC LIMIT ?')
  const byId=db.prepare('SELECT source,answer,kind,detail FROM seed_events_v1 WHERE address=? AND source=?')
  const insert=!readOnly && db.prepare('INSERT INTO seed_events_v1(address,source,answer,kind,detail) VALUES(?,?,?,?,?)')
  const vote=!readOnly && db.prepare(`
    INSERT INTO seed_votes_v1(address,answer,matches,verified) VALUES(?,?,1,?)
    ON CONFLICT(address,answer) DO UPDATE SET
      matches=matches+1, verified=verified+excluded.verified
  `)
  let generation=version.get().data_version
  const ram=new Map()

  // One source ID per independent trial at this address. Replaying the same
  // trial cannot amplify it. Reject divergent duplicates as a whole batch.
  function record(events) {
    check(!readOnly,'READ_ONLY')
    check(Array.isArray(events) && events.length,'EMPTY_BATCH')
    const batch=events.map(({key,source,answer,kind,detail})=>{
      check(['match','miss','verified'].includes(kind),'INVALID_KIND')
      return [address(key),label(source),scalar(answer),kind,label(detail)]
    })
    let added=0
    db.exec('BEGIN IMMEDIATE')
    try {
      for (const [id,source,answer,kind,detail] of batch) {
        const old=byId.get(id,source)
        if (old) {
          check(old.answer===answer && old.kind===kind && old.detail===detail,'SOURCE_CONFLICT')
          continue
        }
        insert.run(id,source,answer,kind,detail)
        if (kind!=='miss') vote.run(id,answer,Number(kind==='verified'))
        added++
      }
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    for(const [id] of batch) ram.delete(id)
    return added
  }

  function votes(key) {
    const id=address(key)
    const current=version.get().data_version
    if(current!==generation) {
      ram.clear()
      generation=current
    }
    const result=ram.get(id) ?? Object.freeze(summary.all(id).map(row=>
      Object.freeze({...row,answer:JSON.parse(row.answer)})))
    if(capacity) {
      ram.delete(id)
      ram.set(id,result)
      if(ram.size>capacity) ram.delete(ram.keys().next().value)
    }
    return result
  }

  function evidence(key,limit=8) {
    check(Number.isSafeInteger(limit) && limit>0 && limit<=64,'INVALID_LIMIT')
    return audit.all(address(key),limit).map(row=>({...row,answer:JSON.parse(row.answer)}))
  }

  // A numerical match is a hint. Only explicit binding checks establish
  // verified answers. A conflict between verified sources requires review.
  function recall(key) {
    const rows=votes(key)
    const verified=rows.filter(row=>row.verified>0)
    if(verified.length===1) return {status:'verified',answer:verified[0].answer}
    const status=!rows.length?'missing':rows.length===1?'unconfirmed':'conflict'
    return {status}
  }

  return Object.freeze({record,votes,evidence,recall,size:()=>ram.size})
}

// Plug into a contact route's local callback. A resolver can inspect the
// bounded evidence window, but cannot write new votes through this adapter.
export function memoryRule(memory,keyFor,resolve) {
  return input=>{
    const key=keyFor(input)
    const result=memory.recall(key)
    if(result.status==='verified') return result.answer
    if(!resolve || result.status==='missing') return undefined
    const decision=resolve(input,memory.evidence(key),result.status)
    if(decision!==undefined) scalar(decision)
    return decision
  }
}
