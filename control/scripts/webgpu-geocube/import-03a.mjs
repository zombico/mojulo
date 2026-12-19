// Read data only from the archived Steel-Serpents-03A.html. No project JS or WGSL runs.
import {recipeFile} from '../recipes.mjs'
import {readFileSync, writeFileSync} from 'node:fs'

const [source, output] = process.argv.slice(2)
if (!output) throw Error('Usage: node import-03a.mjs Steel-Serpents-03A.html recipe.json')
const files = JSON.parse(readFileSync(source,'utf8').match(/const embeddedPack = (\{.*?\});\n/)[1])
const get = name => Buffer.from(files['packs/inbound/' + name], 'base64')
const scene = JSON.parse(get('scene.json'))
const bin = get('scene.bin')
const roles = {hall:'shell', hallInk:'sign', hallGlow:'lamp', pump:'enamel',
  pumpInk:'stencil', footing:'aggregate', forging:'alloy'}
const west = [-3.13,4.7,0]
const room = [0,0,0]
const parts = []
for (const mesh of scene.meshes) {
  if (!Object.hasOwn(roles,mesh.name)) continue
  const material = scene.materials[mesh.material]
  const hero = !mesh.name.startsWith('hall')
  const frame = hero ? west : room
  const start = mesh.baseVertex * 28
  const vertices = Buffer.from(bin.subarray(start, start + 28 * mesh.vertices))
  // Original quay travelled -135m at berth. Store local positions with no motion dependency.
  for (let i=0;i<vertices.length;i+=28) {
    for (const [k,x] of [16,162,.35].entries()) {
      const offset = i+4*k
      vertices.writeFloatLE(vertices.readFloatLE(offset)-x-frame[k],offset)
    }
    if (!hero) vertices[i+15]=0
  }
  const offset = scene.vertexBytes + 4 * mesh.firstIndex
  parts.push({id:mesh.name+'-'+parts.length, frame:hero?'west':'room',
    role:roles[mesh.name], normalW:hero?'contact':'unused',
    vertices:vertices.toString('base64'),
    indices:bin.subarray(offset,offset+mesh.indexCount*4).toString('base64'),
    stamp:material.tex ? get(material.tex).toString('base64') : undefined})
}
const local = v => v.map((x,i)=>x-[16,27,.35][i])
const cameras = scene.cameras.slice(0,8).map(({name,at,look,yfov})=>
  ({name,at:local(at),look:local(look),yfov}))
if (parts.length !== 20 || cameras[0].name !== 'Unit03A') throw Error('Unexpected source revision')
const inspection = {
  overhead:[2.25,7.53,12.7].map(y=>[0,y,5.89]),
  sides:[-5.43,5.43].flatMap(x=>[3,8,13].map(y=>[x,y,3.02])),
  rear:[[-2.28,15.37,2.75],[-3.65,15.37,5.95],[4.87,15.37,5.92]],
  sweep:[4.48,8.22,4.94], time:22,
  aisle:[1.38,1.65,6,16], cool:[.62,.88,1], warm:[1,.31,.069],
  walk:{bounds:[-5.45,5.45,.28,15.04],height:1.66,
    blocks:[[3.24,6,1.64,3.02],[-4.17,-2.81,6.93,8.27],[2.78,4.22,13.47,14.19],
      ...[[3.13,5],[3.13,10.45],[-3.13,10.45]].map(([x,y])=>[x-1.91,x+1.91,y-2.1,y+1.83])]},
  footprints:[[3.13,5,1.44,1.56],[3.13,10.45,1.44,1.56],[-3.13,10.45,1.44,1.56]],
}
const frames = {room:{at:room},west:{at:west,
  blocks:[[-2.225,1.53,-1.8,1.64],[-1.91,1.91,-1.8,2.13]],
  footprint:[0,.3,1.44,1.56], flange:[1.42,.803,.855,.583],
  pads:[[-1.36,-.375,.63,.37],[0,-.46,.71,.57],[.57,-.768,.205,.47]]}}
const manifest={kind:'mesh-assembly',version:1,frames,cameras,inspection,parts}
const {version}=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url)))
writeFileSync(output,recipeFile({ref:'challenger03a',title:'West pump · 03A',manifest},version),{flag:'wx'})
