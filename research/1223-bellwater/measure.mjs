// Private Bellwater comparison. No world state, search, ranking or publication.
import {readFileSync} from 'node:fs'
import {isAbsolute, join} from 'node:path'
import {pathToFileURL} from 'node:url'

const root = process.argv[2]
if (!root || !isAbsolute(root)) throw Error('Expected an absolute world-engine directory')
const {weather, codes, fields} = JSON.parse(readFileSync(0, 'utf8'))
const ranges = [[0.55, 3.3], [-54, 54], [-0.32, 0.32]]
if (!Array.isArray(weather) || weather.length !== 3 ||
    !weather.every((n, i) => Number.isFinite(n) && n >= ranges[i][0] && n <= ranges[i][1]))
  throw Error('Weather outside Bellwater instrument range')

function distinct(items, valid) {
  return Array.isArray(items) && items.length > 0 &&
    new Set(items).size === items.length && items.every(valid)
}
if (!distinct(codes, c => typeof c === 'string' && /^[012]{12}$/.test(c)))
  throw Error('Expected distinct Bellwater screen codes')
if (!distinct(fields, f => ['rain', 'view', 'speech'].includes(f)))
  throw Error('Expected a nonempty subset of rain, view, speech')

const fixture = file => import(pathToFileURL(join(root, 'geometry', 'fixtures', file)))
const {make} = await fixture('engine.mjs')
const {weave} = await fixture('loom.mjs')
const {test: rain} = await fixture('shelter/test.mjs')
const {test: view} = await fixture('open/test.mjs')
const {test: speech} = await fixture('sound/test.mjs')

const [slope, bearing, height] = weather
const output = {}
for (const code of codes) {
  // make reuses its triangle buffer. Finish this mesh before building another.
  const triangles = make([weave(code)], false).t
  const row = {}
  if (fields.includes('rain')) {
    const {left, middle, right} = rain(triangles, slope, bearing)
    row.rain = [left, middle, right]
  }
  if (fields.includes('view')) row.view = 1320 - view(triangles).blocked
  if (fields.includes('speech')) row.speech = speech(triangles, height).blockedRays
  output[code] = row
}
console.log(JSON.stringify(output))
