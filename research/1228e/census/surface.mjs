// Runs in a separate process with an extracted package as its working directory.
import {register} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const local = file => pathToFileURL(resolve(file)).href
register(local('scripts/mcp-stdio-loader.mjs'))
const server = await import(local('lib/mcp/server.js'))
await server.ensureToolsRegistered()
const {PACKS, SPINE, FOLDED} = await import(local('lib/mcp/packs.js'))
const {TOOL_LINES} = await import(local('lib/mcp/tool-lines.js'))
const {TOOL_TIERS} = await import(local('lib/mcp/tool-tiers.js'))
const {capabilityRegistry} = await import(local('lib/graph/cosmos/registry.js'))
const {templateNames, actionFields} = await import(local('lib/world/catalogue.mjs'))
function listed(mode) {
  process.env.MOJULO_TOOL_PACKS = mode
  return server.listTools().map(t => t.name).sort()
}
const flat = listed('off')
const packed = listed('on')
const normal = {flat, packed}
process.env.MOJULO_DISTRIBUTION = 'claude-plugin'
const plugin = {flat:listed('off'), packed:listed('on')}
const groups = [...PACKS,{id:'spine',members:SPINE},{id:'folded',members:FOLDED}]
const tools = flat.map(name => {
  const owners = groups.filter(p => p.members.includes(name))
  assert.equal(owners.length,1,name)
  const {verb,line} = TOOL_LINES[name]
  return {name,verb,line,home:owners[0].id,tier:TOOL_TIERS[name],plugin:plugin.flat.includes(name)}
})
const facets = []
for (const [facet,settings] of Object.entries(capabilityRegistry())) {
  for (const [setting,spec] of Object.entries(settings)) {
    for (const [value,info] of Object.entries(spec.values))
      facets.push({facet,setting,value,...info})
  }
}
const source = readFileSync('scripts/mcp-stdio.mjs','utf8')
const scripts = ['SCRIPT_COMMANDS','CREATIVE_SCRIPTS'].flatMap(key => {
  const match = source.match(new RegExp('const '+key+' = ([^;]+);'))
  assert.ok(match,'Review CLI script registration for '+key)
  return JSON.parse(match[1].replaceAll("'",'"'))
})
const primeOps = server.getRegisteredTool('prime_world').inputSchema.properties.op.enum
process.stdout.write(JSON.stringify({normal,plugin,tools,facets,primeOps,templateNames,actionFields,scripts}))
