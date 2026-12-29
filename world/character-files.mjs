// Ship the same performance solver in Node and standalone worlds. No head assets or project fixtures.
export const characterFiles=[
  'world/character.mjs','control/lib/world/character-editor.mjs',
  ...['axes','foot','ground','step','shape','join','band','waist','performance']
    .map(file=>'research/1228d1/groundfall/'+file+'.mjs'),
  ...['identity/character','shared/cast','shared/config','shared/attachments','shared/anatomy',
    'origin/memory','origin/inherit','origin/passage','origin/steps','action/observe']
    .map(file=>'research/1228e/character/'+file+'.mjs')
]
