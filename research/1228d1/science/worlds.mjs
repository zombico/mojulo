import { readFileSync } from 'node:fs'
import { constructionBudget } from '../../../world/render/construction-budget.mjs'
import { performance08 } from '../groundfall/performance.mjs'
import { cases14 } from '../groundfall/cases.mjs'

const load = file => JSON.parse(readFileSync(new URL('../../town-harvest/'+file, import.meta.url)))
const {costs,cases} = load('probes.json')
const {cap,ids} = load('plan.json')

export const street = {
  revision:'town-harvest/1', source:'research/town-harvest/probes.json',
  units:{triangles:'triangles', pages:'detail pages', order:'tier per object'},
  frame:'Square, fixed camera. Tier order: '+ids.join(', '),
  assumptions:['Saved light probes', 'Additive loss estimate', cap],
  observe({lamps,protectPost}) {
    if (typeof lamps !== 'boolean' || typeof protectPost !== 'boolean') throw Error('Expected switches')
    const {losses} = cases[lamps?'01':'00']
    const parts = ids.map((id,i)=>({id,cost:costs[id],loss:losses[i],min:id==='post' && protectPost?1:0}))
    const {modes,triangles,spent} = constructionBudget(parts,cap)
    return {order:modes.join(''),triangles,pages:spent}
  }
}

export const step = {
  revision:'groundfall/14',source:'research/1228d1/groundfall/performance.mjs',
  units:{time:'s',pelvis:'mm',feet:'mm'},frame:'First step, Z up, +X toward subject left',
  assumptions:['Prescribed foot paths','Kinematic pose. No force measurement.'],
  observe({time,transfer,actor}) {
    if (!['Ren','Erik','Anika'].includes(actor) || !Number.isFinite(time) || time<0 || time>4.4 || typeof transfer!=='boolean')
      throw RangeError('Invalid step')
    const {walk,ground} = performance08({actor,clip:'first',...cases14.first,t:time,
      version:transfer?'14':'centre',hips:0,ribs:0,breath:1,toe:6}).body
    return {pelvis:[...walk.mid],feet:ground.legs.map(leg=>[leg.heel,leg.ball,leg.toe,leg.ankle].map(p=>[...p]))}
  }
}
