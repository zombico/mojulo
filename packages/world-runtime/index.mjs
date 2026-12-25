import { readFileSync } from 'node:fs'
export { createWorld, openWorld, livingWorld, inheritanceWorld,workshopWorld,marketWorld,commonsWorld,ferryWorld,wharfWorld, schoolWorld, primeWorld, constitute } from './world/index.mjs'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
export const version = read('./package.json').version
const harbour = read('./world/harbour.json')
export const harbourWorld = () => structuredClone(harbour)
export {exportHTML} from './world/standalone.mjs'
export {importWorld} from './world/restore.mjs'
