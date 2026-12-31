import { readFileSync } from 'node:fs'
export * from './world/index.mjs'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
export const version = read('./package.json').version
export {handoffOptions,inspectHandoff} from './world/handoff.mjs'
export {snapshot} from './world/snapshot.mjs'
export {exportHTML,exportHTMLFile,exportTargets} from './world/standalone.mjs'
export {importWorld} from './world/restore.mjs'
