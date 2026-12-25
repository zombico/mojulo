import { readFileSync } from 'node:fs'
export * from './world/index.mjs'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
export const version = read('./package.json').version
export {exportHTML} from './world/standalone.mjs'
export {importWorld} from './world/restore.mjs'
