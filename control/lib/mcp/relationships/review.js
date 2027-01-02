// Compare on the caller's side of visibility and routing. A ticket identifies
// guidance, never a save, permission, execution result or world revision.
import { createHash } from 'node:crypto';

export function reviewGuidance(answer, visible, since) {
  const {tool,field,matched,...body}=answer;
  const owner=visible.find(t=>t.face.name===tool);
  // No reuse of guesses, ties, missing links or generic tool descriptions.
  if(!owner||!field||!Object.hasOwn(owner.extra?.handoffs??{},field))return answer;
  const [root]=field.split('.');
  const inputs=owner.face.inputSchema;
  if(!Object.hasOwn(inputs.properties??{},root))return answer;
  const ticket=createHash('sha256').update(JSON.stringify([
    'guidance-v1',tool,field,body,inputs.required,inputs.properties[root],
    owner.extra.fields?.[root],owner.extra.handoffs[field]
  ])).digest('hex');
  // Matching words can change with the phrasing. Always send the current ones.
  if(since===ticket)return {tool,field,matched,unchanged:'guidance only',ticket};
  return {...answer,ticket};
}
