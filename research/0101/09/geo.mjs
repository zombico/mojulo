// Source adapter. The release imports some modules through @/lib paths.
// Use the archive only for its CPU plan, topology, visibility and map laws.
import {registerHooks} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export const stamp=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
export const revision='33bfcca60649096c29784ab57d3e294a92470556'
export const commission={kind:'stage',geocube:'gothic-night',seed:1,program:{use:'crypt',seed:1},dress:false}

export async function load(root){
  const base=pathToFileURL(resolve(root)+'/')
  const hook=registerHooks({resolve(spec,ctx,next){
    return next(spec.startsWith('@/lib/')?new URL(spec.slice(2)+(spec.endsWith('.js')?'':'.js'),base).href:spec,ctx)
  }})
  const use=p=>import(new URL('lib/graph/'+p+'.js',base))
  const [reader,programs,geo,graph,laws]=await Promise.all([
    'arena-map/read-geocube','era/programs','era/geocube','arena-map/map','arena-map/laws'
  ].map(use))
  hook.deregister()
  const source=programs.withProgram(structuredClone(commission))
  const style=stamp(geo.readGeocube(source.geocube))
  assert.equal(source._program.findings.length,0)
  function read(stage,cell,full=false){
    const plan=reader.planOf(stage)
    const map=reader.readBuildingMap(plan,{cell,props:false})
    // A released arena doorway always consumes one edge. At 1 m the
    // original 2 m opening occupies two. Keep both for the width audit.
    if(full){
      assert.equal(cell,1)
      const before=map.walls.length
      map.walls=map.walls.filter(({at:[x,y],side})=>!plan.links.some(l=>{
        const east=l.wall.endsWith('x')
        return side===(east?'e':'n')&&(east?x:y)+1===l.at&&
          (east?y:x)>=l.lo&&(east?y:x)<l.hi
      }))
      assert.equal(before-map.walls.length,plan.links.length)
    }
    const index=graph.indexMap(map)
    assert.deepEqual(map.read.origin,[0,0])
    assert.equal(map.nz,1)
    assert(!map.read.rooms.some(r=>r.lost))
    assert.equal(map.read.doors.length,stage.links.length)
    return {stage,plan,map,index,cell,sees:graph.sees}
  }
  function checks({map,cell}){
    assert.equal(cell,3) // physical constants in 3.3 mapLaws assume 3 m cells
    return laws.mapLaws(map).laws.map(r=>({id:r.law,ok:r.holds}))
  }
  return {read,source,style,checks}
}
