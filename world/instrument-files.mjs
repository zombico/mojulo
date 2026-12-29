// The same explicit source lists drive the offline package and revision checks.
const d1='research/1228d1/'
const graph='control/lib/graph/'
const science=d1+'science/'
export const lab=d1+'robotics/01/'
export const designs=['before','after'].flatMap(phase=>['a','b','c'].map(id=>phase+'/'+id))
const machina=[graph+'machina/machines.js',graph+'worlds/motion-vocabulary.js']
const modules=(base,list)=>list.split(' ').map(n=>base+n+'.mjs')
export const sources={
  hydro:[science+'hydro.mjs',graph+'physics/hydro.js'],
  bridge:[science+'bridge.mjs',d1+'aqueduct/section.mjs',graph+'rupa/bearing.js'],
  step:[science+'worlds.mjs',...modules(d1+'groundfall/','performance step axes foot ground cases')],
  light:[science+'worlds.mjs','research/town-harvest/probes.json','research/town-harvest/plan.json',
    ...modules('world/render/','construction-budget surface-budget')],
  lever:machina,
  arm:[...machina,'control/lib/util/dmath.js',...[
    'construction/hardware','construction/prims','machina/quantities','scad/mech-lib','tooling/parts',
    ...'checks materials printed reading section tensile'.split(' ').map(n=>'strength/'+n),
    ...'articulated assembly-motion capabilities cartesian index inventory mech-tables oem/index place plan provenance sizing tags tooling'
      .split(' ').map(n=>'fabricator/'+n)
  ].map(n=>graph+n+'.js')],
  robot:['world/robot-instrument.mjs',...modules(lab,'world bench'),lab+'protocol.json',lab+'field.md']
}
export const common=['world/instruments.mjs',science+'investigate.mjs']
export const instrumentFiles=[...new Set([
  ...common,...Object.values(sources).flat(),'world/instrument-files.mjs','world/instrument-page.mjs','world/INSTRUMENTS.md',
  lab+'lock.txt',lab+'before.sha256',lab+'after.sha256',...designs.map(id=>lab+id+'/design.js')
])]
