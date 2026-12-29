// Recover the two offline releases from source. No generated pages are tracked.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const releases = {
  bell: 'Kurotani-The-Last-Bell.html',
  ward: 'Kurotani-Village-Beyond-the-Gate.html'
}
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const vendor = '../../../control/public/vendor/three/'
const shared = ['adaptive', 'gpu', 'machine', 'motion', 'rig', 'sound']
export function sources(version) {
  if (!Object.hasOwn(releases, version)) throw Error('Choose bell or ward')
  const names = ['slate','adaptive','gpu','machine','rig','fight','sound','stage','motion','chapter','props']
  if (version === 'ward') names.push('gas', 'ward')
  const modules = {
    three: read(vendor + 'three.module.min.js').replaceAll('./three.core.min.js', 'three-core'),
    'three-core': read(vendor + 'three.core.min.js')
  }
  for (const name of names) modules[name] = read((shared.includes(name) ? 'shared' : version) + '/' + name + '.js')
  return modules
}

export function build(version) {
  // Preserve the import order and spacing of both measured pages.
  const entries = Object.entries(sources(version)).map(([name, js]) =>
    JSON.stringify(name) + ': "data:text/javascript;base64,' + Buffer.from(js).toString('base64') + '"')
  const imports = '{"imports": {' + entries.join(', ') + '}}'
  return read(version + '/shell.html.in') + '<script type="importmap">' + imports +
    '</script>\n<script type="module">' + read(version + '/main.js') + '</script></body></html>'
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv[2]) throw Error('Pass a fresh output directory for the two games')
  const dest = resolve(process.argv[2])
  mkdirSync(dest, { recursive: true })
  for (const [version, file] of Object.entries(releases)) {
    writeFileSync(join(dest, file), build(version), { flag: 'wx' })
    console.log(join(dest, file))
  }
}
