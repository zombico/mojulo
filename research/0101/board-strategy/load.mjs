// Run directly on Node 24 in a checkout or against the installed CLI package.
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const root = process.env.BOARD_CONTROL ? pathToFileURL(resolve(process.env.BOARD_CONTROL) + '/') : new URL('../../../control/', import.meta.url)
registerHooks({ resolve(id, parent, next) {
  if (id.startsWith('@/')) id = new URL(id.slice(2), root).href
  try { return next(id, parent) } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND' || !/^(file:|\.)/.test(id) || id.endsWith('.js')) throw e
    return next(id + '.js', parent)
  }
}})
export const load = id => import(new URL('lib/graph/tabletop/' + id + '.js', root))
