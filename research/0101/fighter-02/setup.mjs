import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
export const control=process.env.BOARD_CONTROL||fileURLToPath(new URL('../../../control',import.meta.url))
const {registerMojuloLoader,enableCompileCache}=await import(resolve(control,'scripts/register-loader.mjs'))
enableCompileCache()
await registerMojuloLoader()
export const lib=id=>import('@/lib/graph/'+id+'.js')
