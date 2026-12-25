import { DatabaseSync, backup } from 'node:sqlite'
import { copyFileSync, chmodSync, mkdirSync, rmSync, lstatSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { openWorld } from './index.mjs'

// Capture only the databases named by this commit. The supervisor credential
// belongs in a private backup, never in a shareable constitution.
export async function snapshot(source,target) {
  const path=resolve(target)
  const file=join(source,'delta.sqlite')
  const lock=new DatabaseSync(file)
  let created=false
  try {
    lock.exec('BEGIN IMMEDIATE')
    const {b,r}=lock.prepare('SELECT b,r FROM resident WHERE id=1').get()
    mkdirSync(path,{mode:0o700})
    created=true
    for (const [dir,names] of [[b,['bellwater.db','bellwater.db.host']],[r,['river.sqlite']]]) {
      if (!dir) continue
      if (!/^\.delta-[a-zA-Z0-9]{6}$/.test(dir) || !lstatSync(join(source,dir)).isDirectory())
        throw Error('Invalid region directory')
      mkdirSync(join(path,dir),{mode:0o700})
      for (const name of names) {
        const from=join(source,dir,name),to=join(path,dir,name)
        if (!lstatSync(from).isFile()) throw Error('Invalid region file')
        copyFileSync(from,to)
        chmodSync(to,0o600)
      }
    }
    const reader=new DatabaseSync(file,{readOnly:true})
    try { await backup(reader,join(path,'delta.sqlite')) }
    finally { reader.close() }
    lock.exec('COMMIT')
    const copy=openWorld(path)
    return {path,private:true,tick:copy.current.tick,revision:copy.revision}
  } catch (error) {
    if (created) rmSync(path,{recursive:true,force:true})
    throw error
  } finally { lock.close() }
}
