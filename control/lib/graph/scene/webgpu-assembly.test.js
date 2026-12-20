import {describe,it,expect} from 'vitest'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {bakeAssembly} from './webgpu-assembly.js'
import {moveInAisle} from './inspection/aisle.js'
import {writePage} from '../../../scripts/webgpu-geocube/page.mjs'

function fixture() {
  const vb=Buffer.alloc(84)
  vb.writeFloatLE(1,28)
  vb.writeFloatLE(1,60)
  vb[15]=100
  const bank=[1,2,3].map(y=>[0,y,4])
  return {version:1,frames:{unit:{at:[2,3,0],footprint:[0,0,1,1],blocks:[[-1,1,-1,1]]}},
    parts:[{id:'cabinet',role:'alloy',normalW:'contact',frame:'unit',
      vertices:vb.toString('base64'),indices:Buffer.from(new Uint32Array([0,1,2]).buffer).toString('base64')}],
    cameras:[{name:'Front',at:[0,1,2],look:[0,4,2],yfov:1}],
    inspection:{overhead:bank,sides:[...bank,...bank],rear:bank,sweep:[0,0,5],time:0,
      walk:{bounds:[-6,6,0,16],height:1.6},aisle:[1,2,6,16],cool:[1,1,1],warm:[1,.5,0]}}
}

async function run(manifest,check) {
  const root=await mkdtemp(join(tmpdir(),'assembly-'))
  try {
    const stats=await bakeAssembly(manifest,root)
    const pack=join(root,'packs','World')
    const scene=JSON.parse(await readFile(join(pack,'scene.json')))
    const bytes=await readFile(join(pack,'scene.bin'))
    if(check) await check(root,stats)
    return {scene,bytes}
  } finally {
    await rm(root,{recursive:true,force:true})
  }
}

describe('static assembly',()=>{
  it('keeps contact local while translating geometry, shading, clearance and floor occlusion together',async()=>{
    const manifest=fixture()
    const before=await run(manifest,async(root,stats)=>{
      expect(stats).toMatchObject({triangles:1,localLights:13,contact:1})
      const file=join(root,'page.html')
      writePage(root,'World',file,{},false,undefined,{maxLights:13,resolution:320},true)
      const page=await readFile(file,'utf8')
      expect(page).toContain('padDistance')
      expect(page).not.toContain('@inspection-')
      expect(page.match(/var pointDepth:/g)).toHaveLength(1)
    })
    manifest.frames.unit.at[0]++
    const after=await run(manifest)
    expect(after.bytes.subarray(0,96)).toEqual(before.bytes.subarray(0,96))
    expect(after.bytes[15]).toBe(100)
    expect(after.bytes.readFloatLE(96)).toBe(3)
    expect(after.scene.materials[0].inspection.slice(0,3)).toEqual([3,3,0])
    expect(after.scene.aisleRig.areas[0]).toEqual([3,3,1,1])
    const eye=[1.8,3,1.6],keys=new Set(['w'])
    moveInAisle(eye,0,keys,.1,after.scene.aisleRig.walk)
    expect(eye[0]).toBe(1.8)
    moveInAisle(eye,Math.PI/2,keys,.1,after.scene.aisleRig.walk)
    expect(eye[1]).toBeGreaterThan(3)
    manifest.frames.unit.at[0]--
    expect(await run(manifest)).toEqual(before)
  })
  it('rejects conflicting data, missing rig slots and out of range indices',async()=>{
    const m=fixture()
    m.parts[0].normalW='splat'
    await expect(run(m)).rejects.toThrow(/ownership/)
    m.parts[0].normalW='unused'
    await expect(run(m)).rejects.toThrow(/normal W value/)
    m.parts[0].normalW='contact'
    m.parts[0].indices=Buffer.alloc(12,255).toString('base64')
    await expect(run(m)).rejects.toThrow(/index/)
    m.inspection.sides.pop()
    await expect(run(m)).rejects.toThrow(/rig size/)
  })
})
