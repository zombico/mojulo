// Private recovery data lives only in the transport copy of the control database.
// Snapshot the resident's active regional files, never the whole parent directory.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const catalog = 'mojulo_backup_catalog'
const payload = 'mojulo_backup_files'
const isRef = ref => typeof ref === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(ref)
const digest = data => createHash('sha256').update(data).digest('hex')
const region = name => typeof name === 'string' && /^\.delta-[a-zA-Z0-9]{6}$/.test(name)
const stat = p => fs.lstatSync(p, { throwIfNoEntry: false })
export const worldRoot = dbPath => dbPath + '.prime-world'

function runtime() {
  const script = fileURLToPath(import.meta.url)
  if (!script.split(path.sep).includes('node_modules')) {
    const dev = fileURLToPath(new URL('../../world/', import.meta.url))
    if (fs.existsSync(path.join(dev,'snapshot.mjs'))) return dev
  }
  return path.join(path.dirname(createRequire(import.meta.url).resolve('@mojulo/world-runtime/package.json')), 'world')
}

export function listWorlds(dbPath) {
  const root = worldRoot(dbPath)
  if (!stat(root)) return []
  if (!stat(root).isDirectory()) throw Error('Expected a local studio world directory')
  const refs = []
  for (const entry of fs.readdirSync(root,{withFileTypes:true})) {
    if (entry.isSymbolicLink()) throw Error('Cannot back up linked world entries')
    if (!entry.isDirectory()) continue
    const file = stat(path.join(root,entry.name,'delta.sqlite'))
    if (!file && !isRef(entry.name)) continue
    if (!isRef(entry.name) || !file?.isFile()) throw Error('Incomplete or invalid named world: ' + entry.name)
    refs.push(entry.name)
  }
  return refs.sort()
}

function expectedFiles(dir, Database) {
  const db = new Database(path.join(dir,'delta.sqlite'),{readonly:true})
  try {
    if (db.pragma('integrity_check',{simple:true}) !== 'ok') throw Error('Bad resident database')
    const {b,r} = db.prepare('SELECT b,r FROM resident WHERE id=1').get()
    const files = ['delta.sqlite']
    for (const [key,names] of [[b,['bellwater.db','bellwater.db.host']],[r,['river.sqlite']]]) {
      if (!key) continue
      if (!region(key) || !stat(path.join(dir,key))?.isDirectory()) throw Error('Invalid region pointer')
      for (const name of names) files.push(key+'/'+name)
    }
    return files.sort()
  } finally { db.close() }
}

export async function captureWorlds(db, dbPath, work, Database) {
  const refs = listWorlds(dbPath)
  const worlds = []
  const snap = refs.length && (await import(pathToFileURL(path.join(runtime(),'snapshot.mjs')).href)).snapshot
  db.pragma('journal_mode = DELETE')
  db.exec('CREATE TABLE '+catalog+'(manifest TEXT NOT NULL) STRICT; CREATE TABLE '+payload+'(ref TEXT, name TEXT, body BLOB NOT NULL, PRIMARY KEY(ref,name)) STRICT')
  const write = db.prepare('INSERT INTO '+payload+' VALUES(?,?,?)')
  for (const ref of refs) {
    const dir = path.join(work,ref)
    const {tick,revision} = await snap(path.join(worldRoot(dbPath),ref),dir)
    const files = []
    const names = expectedFiles(dir,Database)
    for (const name of names) {
      const file = path.join(dir,name)
      if (!stat(file)?.isFile()) throw Error('Missing world data: '+ref)
      const bytes = fs.readFileSync(file)
      write.run(ref,name,bytes)
      files.push({name,bytes:bytes.length,sha256:digest(bytes)})
    }
    worlds.push({ref,tick,revision,files})
  }
  if (JSON.stringify(listWorlds(dbPath)) !== JSON.stringify(refs)) throw Error('World list changed during backup. Stop writers and retry.')
  db.prepare('INSERT INTO '+catalog+' VALUES(?)').run(JSON.stringify({version:1,worlds}))
  return refs
}

function verifyResident(dir, entry, Database) {
  const files = expectedFiles(dir,Database)
  if (JSON.stringify(files) !== JSON.stringify(entry.files.map(f => f.name).sort())) throw Error('Incomplete world payload')
  const result = JSON.parse(execFileSync(process.execPath,[path.join(runtime(),'cli.mjs'),dir,'inspect'],{
    encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000,maxBuffer:32*1024*1024
  }))
  if (result.tick !== entry.tick || result.revision !== entry.revision) throw Error('Saved turn or revision does not match the catalog')
}

// A legacy backup can restore the control database alone. Never silently mix
// that database with worlds already present at the destination.
export function stageWorlds(db, staging, Database) {
  const tables = db.prepare('SELECT name FROM sqlite_master WHERE type=? AND name IN (?,?)').all('table',catalog,payload)
  if (!tables.length) return null
  if (tables.length !== 2) throw Error('Incomplete recovery tables')
  const rows = db.prepare('SELECT manifest FROM '+catalog).all()
  if (rows.length !== 1) throw Error('Invalid recovery catalog')
  const data = JSON.parse(rows[0].manifest)
  if (data.version !== 1 || !Array.isArray(data.worlds)) throw Error('Unsupported recovery catalog')
  const read = db.prepare('SELECT body FROM '+payload+' WHERE ref=? AND name=?')
  const refs = new Set()
  let count = 0
  fs.mkdirSync(staging,{mode:0o700})
  for (const entry of data.worlds) {
    const {ref,files}=entry
    if (!isRef(ref) || refs.has(ref) || !Array.isArray(files) || files.length<1 || files.length>4) throw Error('Invalid recovery entry')
    refs.add(ref)
    const dir = path.join(staging,ref)
    fs.mkdirSync(dir,{mode:0o700})
    for (const f of files) {
      if (typeof f.name !== 'string' || (f.name !== 'delta.sqlite' && !/^\.delta-[a-zA-Z0-9]{6}\/(bellwater\.db(\.host)?|river\.sqlite)$/.test(f.name))) throw Error('Invalid world file')
      const bytes = read.get(ref,f.name)?.body
      if (!Buffer.isBuffer(bytes) || bytes.length !== f.bytes || digest(bytes) !== f.sha256) throw Error('World data mismatch: '+ref)
      const file = path.join(dir,f.name)
      fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700})
      fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600})
      count++
    }
    verifyResident(dir,entry,Database)
  }
  if (db.prepare('SELECT count(*) n FROM '+payload).get().n !== count) throw Error('Unexpected world data')
  db.pragma('journal_mode = DELETE')
  db.pragma('secure_delete = ON')
  db.exec('DROP TABLE '+payload+'; DROP TABLE '+catalog+'; VACUUM')
  return [...refs].sort()
}
