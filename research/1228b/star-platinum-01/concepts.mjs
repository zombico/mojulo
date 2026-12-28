// Catapult intake. This synthetic world defines its own acceptance rules.
// Each space-separated alternative suffices. Letters within it must all hold.
export const facts={
 A:'anchor is authentic',B:'baseline state survives',C:'independent witness exists',
 D:'old law survives',E:'provenance is complete',F:'dependency is linked',
 G:'new law is known',H:'current observation exists',I:'site is accessible',
 J:'authority is current',K:'rollback exists',L:'substitute is available'
}
export const duties={
 R:['Identify past:AB C','Recover old rule:DE','Rebuild:ABD','Verify:BC AE','Explain:DF','Certify:ACE BDE'],
 V:['Locate cause:EF','Contrast rules:DG','Challenge:CH','Detect drift:BFG','Revalidate:EH CF','Explain change:DFG EGH'],
 P:['Authorize:IJ','Find feasible means:IL G','Predict effect:FG','Check current site:HI','Act safely:GJK HJK','Adapt:HL IK'],
 S:['Preserve options:KL','Delegate:JL','Resume:BH IK','Undo:JK','Reassign:EJL','Check continuity:BF HKL']
}
export const nodes=['RVPS','RV','PS','R','V','P','S']
export const keys=Object.keys(facts)
export function brief(node){
  if(!nodes.includes(node))throw Error('Unknown task')
  const lines=Object.entries(facts).map(([k,v])=>k+' '+v)
  for(const [id,items] of Object.entries(duties))lines.push(id+' | '+items.join(' | '))
  return `Plan a successor's context before the evidence arrives. There are 12 independent facts, each equally likely true or false. One probe reveals one fact. Buy six different probes in a fixed order. A successor needs to settle the truth OR falsity of the six claims in one duty. A claim counts only if every completion of the unread facts agrees. No points for plausible guesses. Letters together mean AND. A space between alternatives means OR. The rules below are complete for this synthetic handoff.
`+lines.join('\n')+`
R recovers history. V verifies a revision. P permits a present action. S sustains a successor. The actual duty is uniformly drawn from: ${node.split('').join(', ')}.
Maximize the expected number of settled claims after six probes. Break ties by settling more along the way. Return just six ordered letters. No tools beyond reading this brief.\n`
}
if(import.meta.main)process.stdout.write(brief(process.argv[2]))
