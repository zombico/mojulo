import {existsSync,realpathSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'

// Resolve the nearest existing parent before walking up, including symlinked parents.
function check(target,creatingSave){
  let dir=creatingSave?resolve(target):dirname(resolve(target))
  while(!existsSync(dir)&&dirname(dir)!==dir)dir=dirname(dir)
  dir=realpathSync(dir)
  for(;;){
    const published=existsSync(join(dir,'handoff.json'))&&existsSync(join(dir,'recipe'))
    if(published||existsSync(join(dir,'desktop','handoff.json'))||
       (!creatingSave&&existsSync(join(dir,'delta.sqlite'))))
      throw Error('Choose a destination outside saves and published targets')
    if(dirname(dir)===dir)return
    dir=dirname(dir)
  }
}

export const separateOutput=target=>check(target,false)
export const privateDestination=target=>check(target,true)
