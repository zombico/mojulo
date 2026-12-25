import {createHash} from 'node:crypto'

// Library edits also protect title changes. The portable pin covers only the manifest.
export function libraryRevision(row){
  return createHash('sha256').update(JSON.stringify([row.ref,row.title,row.manifest])).digest('hex')
}
