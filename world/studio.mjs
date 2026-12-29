// Standalone Studio entry. Installed callers use the same session via the core worker.
import {readFileSync} from 'node:fs'
import {studio} from './studio-session.mjs'

try {
  const request=JSON.parse(readFileSync(0,'utf8'))
  console.log(JSON.stringify(await studio(process.argv[2],request)))
} catch(error) {
  const message=error.code?'Local save unavailable':error.message
  console.log(JSON.stringify({error:message}))
}
