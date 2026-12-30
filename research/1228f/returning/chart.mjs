import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const pkg=resolve(process.argv[2])
const {registerMojuloLoader}=await import(pkg+'/scripts/register-loader.mjs')
await registerMojuloLoader()
const {renderStoredSketchSvg}=await import(pkg+'/lib/graph/sketch/stored-sketch-svg.js')
const chart=JSON.parse(readFileSync(process.argv[3],'utf8'))
writeFileSync(process.argv[4],await renderStoredSketchSvg(chart,{backdrop:true}))
