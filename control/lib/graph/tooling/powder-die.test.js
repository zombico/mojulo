import {it,expect} from 'vitest'
import {loadManifold} from '../scene/manifold-union.js'
import {powderDie,pressProbe} from './powder-die.js'

const plan={die:[60,60,40],clearance:.02,liftSamples:[0,.1,1,4,12],powder:{apparent:3,green:6.9,pressure:600}}
const kit=async()=>{
  const {Manifold:M}=await loadManifold()
  const rod=(r,a,b)=>M.cylinder(b-a,r,r,48).translate([0,0,a])
  const press=(body,p=plan)=>powderDie(M,[{id:'a',body,at:[0,0]}],p)
  return {M,rod,press,bushing:rod(10,0,10).subtract(rod(4,-1,11))}
}
const sides=r=>r.punches.map(p=>p.side)

it('derives a die, two punches and a core rod, and fills by the compaction ratio',async()=>{
  const {press,bushing}=await kit()
  const r=press(bushing), [c]=r.audit.cavities
  expect(sides(r)).toEqual(['upper','lower'])
  expect(r.cores).toHaveLength(1)
  expect(r.audit).toMatchObject({sampled_clear:true,findings:[],tool_overlap_mm3:0})
  expect(r.audit.fill_mm).toBeCloseTo(23)
  expect(r.audit.engagement_mm).toBeCloseTo(17)
  expect(c.eject_mm).toBeCloseTo(16.5)
  expect(c.charge_g).toBeCloseTo(bushing.volume()*6.9/1000)
  expect(r.audit.press_kN).toBeCloseTo(c.area_mm2*.6)
  expect(r.punches[0].face_mm2).toBeLessThan(c.area_mm2)
  expect(r.die.volume()).toBeCloseTo(60*60*40-(c.area_mm2+r.cores[0].area_mm2)*40,3)
  expect(r.punches[1].press_mm).toBeCloseTo(-16.5)
})
it('sizes the die for springback and sintering change',async()=>{
  const {press,bushing}=await kit()
  const r=press(bushing,{...plan,sizeChange:{springback:.002,sinter:-.01}})
  expect(r.audit.die_scale).toBeCloseTo(1/(1.002*.99))
  expect(r.audit.cavities[0].height_mm).toBeCloseTo(10/(1.002*.99))
})
it('gives each level its own punch and fill, and flags a step that faces up',async()=>{
  const {rod,press}=await kit()
  const hub=rod(5,0,10).add(rod(10,6,10)).subtract(rod(2,-1,11))
  const down=press(hub)
  expect(sides(down)).toEqual(['upper','lower','lower'])
  expect(down.punches.slice(1).map(p=>p.fill_mm)).toEqual([expect.closeTo(23),expect.closeTo(9.2)])
  expect(down.audit.findings).toEqual([])
  const up=press(hub.mirror([0,0,1]))
  expect(sides(up)).toEqual(['upper','upper','lower'])
  expect(up.audit.findings).toEqual([expect.stringMatching(/lower-1: columns of 4.00 to 10.00 mm/)])
  expect(up.audit.sampled_clear).toBe(true)
  const profiled=press(hub.mirror([0,0,1]),{...plan,guide:{faceStep:1}})
  expect(sides(profiled)).toEqual(['upper','lower'])
  expect(profiled.punches[0].relief_mm).toBeCloseTo(6,2)
})
it('reports side features, trapped punches, feather edges and thin sections',async()=>{
  const {M,rod,press,bushing}=await kit()
  const cross=press(bushing.subtract(M.cylinder(30,1.5,1.5,32,true).rotate([0,90,0]).translate([0,0,5])))
  expect(cross.audit.cavities[0].secondary_mm3).toBeGreaterThan(50)
  expect(cross.compact.volume()).toBeCloseTo(bushing.volume(),1)
  expect(cross.audit).toMatchObject({sampled_clear:true,findings:[expect.stringMatching(/secondary/)]})
  const trap=press(rod(10,0,10).subtract(rod(3,6,11)).subtract(rod(5,5,7)))
  expect(trap.audit.sampled_clear).toBe(false)
  expect(trap.punches[0].interference_mm3[2]).toBeGreaterThan(0)
  expect(trap.punches[0].interference_mm3.at(-1)).toBe(0)
  expect(press(M.sphere(8,48)).audit.findings.join()).toMatch(/feather edge.*face relief/)
  const thin=press(rod(10,0,10).subtract(rod(9,-1,11))).audit.findings.join()
  expect(thin).toMatch(/slenderness 5\.0/)
  expect(thin).toMatch(/upper-1: sections thinner than 1.5 mm/)
})
it('rejects a short die, a breakthrough, a collision and a duplicate',async()=>{
  const {M,press,bushing}=await kit()
  expect(()=>press(bushing,{...plan,die:[60,60,20]})).toThrow(/deeper than its 23.00 mm fill/)
  expect(()=>press(bushing,{...plan,die:[20,60,40]})).toThrow(/breaks through/)
  const a={id:'a',body:bushing,at:[-8,0]}
  expect(()=>powderDie(M,[a,{...a,id:'b',at:[8,0]}],plan)).toThrow(/collision/)
  expect(()=>powderDie(M,[a,a],plan)).toThrow(/Duplicate/)
})
it('probes a bare part for the process study',async()=>{
  const {M,bushing}=await kit()
  expect(pressProbe(M,bushing)).toEqual({upper_punches:1,lower_punches:1,core_rods:1,sampled_clear:true,findings:[]})
})
