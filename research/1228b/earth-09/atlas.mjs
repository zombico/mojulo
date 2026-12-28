// The field study needs atlas heights and water only. Load a separate module
// instance so a Studio caller can still import the ordinary, coloured atlas.
import {registerHooks} from 'node:module'

const url = new URL('../../../control/lib/graph/terrain/terrain-atlas.js?earth09', import.meta.url)
const palette = new Map([
  ['../color-theorist/solve.js', 'solvePalette'],
  ['../color-theorist/ground.js', 'atlasGround']
])

async function loadAtlas() {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL !== url.href || !palette.has(specifier)) return next(specifier, context)
      const name = palette.get(specifier)
      const source = `export function ${name}() { throw new Error('Earth 09 cannot use a Studio palette') }`
      return {shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(source)}
    }
  })
  try {
    return await import(url.href)
  } finally {
    hooks.deregister()
  }
}

export const {atlasField, composeAtlas} = await loadAtlas()
