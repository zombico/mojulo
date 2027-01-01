// Authoring only. No world mutation, material bake, canvas or GPU allocation.
import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'

import {assessRoom} from './stage-checks.mjs'
const require=createRequire(import.meta.url)
function core(){
  let root=fileURLToPath(new URL('../control/',import.meta.url))
  if(!existsSync(join(root,'lib/graph/era/compose-dress.js')))
    root=dirname(require.resolve('mojulo/package.json'))
  const {propFaces}=require(join(root,'lib/graph/era/compose-dress.js'))
  const {FORM_PAGE}=require(join(root,'lib/graph/scene/channels/form.js'))
  return {propFaces,capacity:FORM_PAGE.live}
}

export function reviewStage(m,options){
  return assessRoom(m,options,core)
}
