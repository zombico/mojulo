// Shared by the focused runner and the 1228e handoff.
export function worldSuites({control=false,pcb=false}={}){
  const suites=[
    'world/object.test','world/performance.test','world/character.test','world/agency.test','world/cooperation.test','world/interaction.test','world/eyes.test','world/spatial.test','world/recipes.test','world/test','world/time.test','world/sati.test','world/stand.test','world/attention.test',
    'world/cosmos.test','world/market.test','world/workshop.test','world/production.test',
    'world/browser/test','world/browser/standalone.test','world/studio.test','world/core.test',
    'packages/world-runtime/test','packages/world-runtime/cli.test','world/audit','world/game-audit','world/render/test','world/render/sparse.test','world/render/fused.test','world/render/adaptive.test','world/render/reuse.test','world/render/manifestation.test','world/render/crossover.test','world/render/resident-merit.test','world/render/merit.test','world/render/observation.test','world/render/illumination.test','world/render/retention.test','world/viewport.test','world/shrine.test'
  ]
  if(control)suites.push('world/agents.test','world/creator.test')
  if(pcb)suites.push('research/pcb-integration-01/test','research/pcb-integration-02/test')
  return suites
}
