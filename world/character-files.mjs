// Ship the same performance solver in Node and standalone worlds. No head assets or project fixtures.
export const characterFiles=[
  'world/character.mjs','world/performance.mjs',
  ...['actor/interpolate','shoot/time','animation2d/rig-track','animation2d/acting','animation2d/coverage','animation2d/lighting']
    .map(file=>'control/lib/graph/'+file+'.js'),
  'research/1228e/character/action/measure.mjs','control/lib/world/character-editor.mjs',
  ...['axes','foot','ground','step','shape','join','band','waist','performance']
    .map(file=>'research/1228d1/groundfall/'+file+'.mjs'),
  ...['identity/character','shared/cast','shared/config','shared/attachments','shared/anatomy',
    'origin/memory','origin/inherit','origin/passage','origin/steps','action/observe']
    .map(file=>'research/1228e/character/'+file+'.mjs')
]
