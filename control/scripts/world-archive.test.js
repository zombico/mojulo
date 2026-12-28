import {describe,it,expect} from 'vitest'
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,statSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {unpackData} from './unpack-data.mjs'
import {worldRoot} from './world-archive.mjs'
const Database=createRequire(import.meta.url)('better-sqlite3')
const command=(argv,env)=>JSON.parse(execFileSync(process.execPath,argv,{env,encoding:'utf8',stdio:['ignore','pipe','pipe']}))
describe('First Recovery',()=>{
  it('keeps two named worlds together, validates before replacement and keeps an independently usable prior set',()=>{
    const temp=mkdtempSync(join(tmpdir(),'recovery-stage-'))
    try{
      const live=join(temp,'live.db'),dest=join(temp,'dest.db'),file=join(temp,'backup.gz')
      const env={...process.env,MOJULO_HOME:temp,SQLITE_PATH:live,MOJULO_DATA_DIR:join(temp,'data'),MOJULO_OUTCOMES_DIR:join(temp,'out'),STORAGE_ROOT:join(temp,'storage')}
      const before=new Database(live)
      before.exec("CREATE TABLE sketches(ref TEXT PRIMARY KEY); INSERT INTO sketches VALUES ('a')")
      before.close()
      const cli=resolve('../world/cli.mjs')
      const world=(db,ref,...args)=>command([cli,'--studio',ref,...args],{...env,SQLITE_PATH:db})
      for(const ref of ['dock','quay']) world(live,ref,'create','harbour')
      world(live,'quay','learn','Ren','signals')
      const saved=world(live,'quay','inspect')
      const pack=()=>command([resolve('scripts/pack-data.mjs'),'--out',file],env)
      expect(pack()).toMatchObject({private:true,worlds:['dock','quay'],rows:{sketches:1}})
      if(process.platform!=='win32')expect(statSync(file).mode&0o077).toBe(0)
      const restore=(source=file)=>unpackData({file:source,dbPath:dest,Database,now:new Date(0)})
      const bytes=readFileSync(file)
      mkdirSync(join(worldRoot(live),'bad'))
      expect(pack).toThrow()
      expect(readFileSync(file)).toEqual(bytes)
      rmSync(worldRoot(live),{recursive:true})
      expect(restore().worlds).toEqual(['dock','quay'])
      expect(world(dest,'quay','inspect').state).toEqual(saved.state)
      world(dest,'quay','walk','Tower')
      const bad=join(temp,'broken')
      writeFileSync(bad,gunzipSync(bytes))
      const edit=new Database(bad)
      edit.exec("UPDATE mojulo_backup_files SET body=X'0102' WHERE ref='quay'")
      edit.close()
      writeFileSync(bad+'.gz',gzipSync(readFileSync(bad)))
      expect(()=>restore(bad+'.gz')).toThrow(/mismatch/)
      expect(world(dest,'quay','inspect').state.at).toBe('Tower')
      const prior=restore(), repeated=restore()
      expect(prior.worlds_moved_aside).toBe(worldRoot(prior.moved_aside))
      expect(repeated.moved_aside).not.toBe(prior.moved_aside)
      expect(existsSync(prior.moved_aside)).toBe(true)
      expect(world(prior.moved_aside,'quay','inspect').state.at).toBe('Tower')
      expect(world(dest,'quay','inspect').state.at).toBe('Quay')
    }finally{rmSync(temp,{recursive:true,force:true})}
  },90000)
})
