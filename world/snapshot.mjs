import sqlite, { DatabaseSync } from 'node:sqlite'
import { copyFileSync, chmodSync, mkdirSync, rmSync, lstatSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {separateOutput} from './destinations.mjs'
import { openWorld } from './index.mjs'

// Capture only the databases named by this commit. The supervisor credential
// belongs in a private backup, never in a shareable constitution.
export async function snapshot(source,target) {
  const path=resolve(target)
  const file=join(source,'delta.sqlite')
  separateOutput(path)
  if(!lstatSync(source).isDirectory()||!lstatSync(file).isFile())throw Error('Expected a trusted local save')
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
    try {
      const dest=join(path,'delta.sqlite')
      // Node 22.14 lacks sqlite.backup. Let SQLite include committed WAL
      // pages in the copy while the same supervisor lock excludes writers.
      if (sqlite.backup) await sqlite.backup(reader,dest)
      else reader.prepare('VACUUM INTO ?').run(dest)
    }
    finally { reader.close() }
    chmodSync(join(path,'delta.sqlite'),0o600)
    lock.exec('COMMIT')
    const copy=openWorld(path)
    return {path,private:true,tick:copy.current.tick,revision:copy.revision}
  } catch (error) {
    if (created) rmSync(path,{recursive:true,force:true})
    throw error
  } finally { lock.close() }
}
