import {privateDestination} from './destinations.mjs'
import {verified} from './recipe-node.mjs'
export function saveMotion(db,motion){
  db.exec('CREATE TABLE IF NOT EXISTS motion(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO motion VALUES(1,?)').run(JSON.stringify(motion))
}
export function saveWork(db,work){
  db.exec('CREATE TABLE IF NOT EXISTS commons(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO commons VALUES (1,?)').run(JSON.stringify(work))
}
export function saveCharacter(db,character){
  db.exec('CREATE TABLE IF NOT EXISTS resident_character(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO resident_character VALUES (1,?)').run(JSON.stringify(character))
}
export function saveBody(db,physical){
  db.exec('CREATE TABLE IF NOT EXISTS embodiment(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO embodiment VALUES (1,?)').run(JSON.stringify(physical))
}
export function saveEvidence(db,events){
  db.exec('CREATE TABLE IF NOT EXISTS evidence(id INTEGER PRIMARY KEY, data TEXT NOT NULL) STRICT')
  const insert=db.prepare('INSERT INTO evidence VALUES(?,?)')
  for(const e of events)insert.run(e.id,JSON.stringify(e))
}
export function saveUpkeep(db,records){
  db.exec('CREATE TABLE IF NOT EXISTS upkeep(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO upkeep VALUES(1,?)').run(JSON.stringify(records))
}
export function saveLandscape(db,rows){
  db.exec('CREATE TABLE IF NOT EXISTS landscape(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO landscape VALUES(1,?)').run(JSON.stringify(rows))
}
export function saveClocks(db,values){
  db.exec('CREATE TABLE IF NOT EXISTS local_clocks(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL) STRICT')
  db.prepare('INSERT OR REPLACE INTO local_clocks VALUES(1,?)').run(JSON.stringify(values))
}
import { primeWorld, validateEdit } from './constitution.mjs'
import { DatabaseSync } from 'node:sqlite'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'

// Preserve Delta's relative regional pointers so whole save directories can move.
function region(root, name) {
  if (!/^\.delta-[a-zA-Z0-9]{6}$/.test(name)) throw Error('Invalid region pointer')
  return join(root, name)
}

function programAt(dir) {
  const db = new DatabaseSync(join(dir, 'bellwater.db'), {readOnly:true})
  try {
    return JSON.parse(db.prepare('SELECT data FROM world WHERE singleton=1').get().data)
  } finally { db.close() }
}

export function runWorld(root, c, execute, definition, decode) {
  const file = join(root, 'delta.sqlite')
  const init = c.op === 'init'
  if (init) { privateDestination(root); mkdirSync(root, {recursive:true}) }
  else if (!existsSync(file)) throw Error('Initialize first')
  const db = new DatabaseSync(file)
  const staged = [], retired = []
  let committed = false
  try {
    db.exec(c.op === 'look' ? 'BEGIN' : 'BEGIN IMMEDIATE')
    const ready = db.prepare("SELECT 1 FROM sqlite_master WHERE name='resident'").get()
    if (init && ready) throw Error('Already initialized')
    if (!init && !ready) throw Error('Initialize first')
    const version = db.prepare('PRAGMA user_version').get().user_version
    if (version > 2 || version < 0) throw Error('Unsupported save version')
    if (init) db.exec(`
      PRAGMA user_version=2;
      CREATE TABLE constitution (
        id INTEGER PRIMARY KEY CHECK(id=1), definition TEXT NOT NULL, learned TEXT NOT NULL
      ) STRICT;
      CREATE TABLE resident (
        id INTEGER PRIMARY KEY CHECK(id=1),
        tick INTEGER NOT NULL CHECK(tick BETWEEN 0 AND 24),
        at TEXT NOT NULL,
        b TEXT, r TEXT
      ) STRICT;
      CREATE TABLE crossing (
        seq INTEGER PRIMARY KEY CHECK(seq BETWEEN 1 AND 8),
        destination TEXT NOT NULL,
        guided INTEGER NOT NULL CHECK(guided IN (0,1))
      ) STRICT;
    `)
    const s = init ? {tick:0, at:definition.inhabitants[definition.resident].at} : db.prepare('SELECT * FROM resident').get()
    const saved = !init && version===2 && db.prepare('SELECT * FROM constitution WHERE id=1').get()
    s.definition = init ? definition : version===2 ? decode(saved.definition) : primeWorld()
    verified(s.definition)
    s.revision = saved ? saved.definition : JSON.stringify(s.definition)
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='resident_character'").get())
      s.character=JSON.parse(db.prepare('SELECT data FROM resident_character WHERE id=1').get().data)
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='embodiment'").get())
      s.physical=JSON.parse(db.prepare('SELECT data FROM embodiment WHERE id=1').get().data)
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='motion'").get())
      s.motion=JSON.parse(db.prepare('SELECT data FROM motion WHERE id=1').get().data)
    const commons=db.prepare("SELECT 1 FROM sqlite_master WHERE name='commons'").get()
    if(commons)s.work=JSON.parse(db.prepare('SELECT data FROM commons WHERE id=1').get().data)
    const evidence=db.prepare("SELECT 1 FROM sqlite_master WHERE name='evidence'").get()
    if(evidence)s.memory=db.prepare('SELECT data FROM evidence ORDER BY id').all().map(row=>JSON.parse(row.data))
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='upkeep'").get())
      s.upkeep=JSON.parse(db.prepare('SELECT data FROM upkeep WHERE id=1').get().data)
    const landscape=db.prepare("SELECT 1 FROM sqlite_master WHERE name='landscape'").get()
    if(landscape)s.land=JSON.parse(db.prepare('SELECT data FROM landscape WHERE id=1').get().data)
    const timed=db.prepare("SELECT 1 FROM sqlite_master WHERE name='local_clocks'").get()
    if(timed)s.clocks=JSON.parse(db.prepare('SELECT data FROM local_clocks WHERE id=1').get().data)
    const hasEdits = db.prepare("SELECT 1 FROM sqlite_master WHERE name='author_revision'").get()
    const previousRevision = hasEdits ? db.prepare('SELECT revision FROM author_revision').get().revision : 0
    s.authorRevision=previousRevision
    if (c.op!=='look' && !init && c.expectedRevision!==s.authorRevision) throw Error('Stale revision')
    s.learned = saved ? JSON.parse(saved.learned) : []
    if (!Object.hasOwn(s.definition.regions,s.at)) throw Error('Unknown saved region')
    const steps = db.prepare('SELECT * FROM crossing ORDER BY seq').all()
    s.walk = ['slip', ...steps.map(row => row.destination)]
    const kinds = Object.values(s.definition.regions)
    s.who = s.definition.resident
    if (!init && kinds.includes('river')) s.r = region(root, s.r)
    if (!init && kinds.includes('bellwater')) {
      s.b = region(root, s.b)

      const {instance, program} = programAt(s.b)
      s.who = instance
      if (program.runs) s.program = {
        version:program.version, abilities:{pilot:program.abilities.review},
        runs:steps.filter(row => row.guided).length+
          (db.prepare("SELECT 1 FROM sqlite_master WHERE name='imported_guidance'").get()
            ? db.prepare('SELECT runs FROM imported_guidance').get().runs : 0)
      }
    }
    // Each regional writer commits privately. Only the outer commit makes it visible.
    function edit(key) {
      const dir = mkdtempSync(join(root, '.delta-'))
      staged.push(dir)
      if (!init) {
        const files = key === 'r' ? ['river.sqlite'] : ['bellwater.db','bellwater.db.host']
        for (const name of files) copyFileSync(join(s[key], name), join(dir, name))
        retired.push(s[key])
      }
      s[key] = dir
      return dir
    }
    if (init) {
      if (kinds.includes('bellwater')) edit('b')
      if (kinds.includes('river')) edit('r')
    }
    if (c.op==='edit') {
      if (!saved) throw Error('Editing requires a version 2 save')
      if (c.tick!==s.tick) throw Error('Stale tick')
      const d=c.definition
      verified(d)
      validateEdit(s,d)
      const raw=JSON.stringify(d)
      if (raw!==saved.definition) {
        db.prepare('UPDATE constitution SET definition=? WHERE id=1').run(raw)
        s.definition=d
        s.revision=raw
        s.authorRevision++
      }
    }
    const previousEvidence=s.memory?.length??0
    const previousCharacter=s.character?.record.revision
    const result = execute(s, edit)
    if(s.authorRevision!==previousRevision){
      db.exec('CREATE TABLE IF NOT EXISTS author_revision (revision INTEGER NOT NULL) STRICT')
      if(!hasEdits)db.exec('INSERT INTO author_revision VALUES (0)')
      db.prepare('UPDATE author_revision SET revision=?').run(s.authorRevision)
    }
    if(s.character&&(c.op==='character'||s.character.record.revision!==previousCharacter))saveCharacter(db,s.character)
    const unchanged=['spin','attend'].includes(c.op)&&c.tick===s.tick
    if (init) {
      db.prepare("INSERT INTO constitution VALUES (1,?, '[]')").run(JSON.stringify(s.definition))
      db.prepare('INSERT INTO resident VALUES (1,0,?,?,?)').run(s.at,s.b ? basename(s.b) : null,s.r ? basename(s.r) : null)
    } else if (!unchanged && !['look','edit','character'].includes(c.op)) {
      if (c.op==='learn') db.prepare('UPDATE constitution SET learned=?').run(JSON.stringify(s.learned))
      db.prepare('UPDATE resident SET tick=?,at=?,b=?,r=?')
        .run(s.tick,s.at,s.b ? basename(s.b) : null,s.r ? basename(s.r) : null)
      if (c.op === 'step' || c.op === 'pilot') {
        db.prepare('INSERT INTO crossing VALUES (?,?,?)')
          .run(s.walk.length-1,s.walk.at(-1),Number(c.op === 'pilot'))
      }
    }
    if(!unchanged&&c.op!=='look'){
      if(s.upkeep)saveUpkeep(db,s.upkeep)
      if(s.land)saveLandscape(db,s.land)
      else if(landscape)db.exec('DROP TABLE landscape')
      if(s.motion)saveMotion(db,s.motion)
      if(s.work)saveWork(db,s.work)
      else if(commons)db.exec('DROP TABLE commons')
      if(s.physical)saveBody(db,s.physical)
      if(s.memory)saveEvidence(db,s.memory.slice(previousEvidence))
      else if(evidence)db.exec('DROP TABLE evidence')
      if(s.clocks)saveClocks(db,s.clocks)
      else if(timed)db.exec('DROP TABLE local_clocks')
    }
    db.exec('COMMIT')
    committed = true
    return result
  } finally {
    db.close()
    for (const dir of committed ? retired : staged) {
      try { rmSync(dir,{recursive:true,force:true}) } catch { /* unreferenced copy */ }
    }
  }
}
