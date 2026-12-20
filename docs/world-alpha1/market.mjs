// Frozen Study 46 observations. Used only by the Alpha 1 replay.
import {readFileSync} from 'node:fs'
import {design} from './design.mjs'
export {alternatives, bays} from './design.mjs'

const fixture = JSON.parse(readFileSync(new URL('market.json', import.meta.url)))
export const briefs = fixture.cases
export const {solve, market} = design(fixture)
