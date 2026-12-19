// Deterministic policies. Only the brief and the metered callback cross this boundary.
export function reader(brief, ask) {
  let offset = 0;
  do {
    const page = ask({op:'locate',text:brief,offset});
    if (!page || page.error) return null;
    for (const [id,path] of page.rows) {
      if (!path.includes('/routing-cards/')) continue;
      const card = ask({op:'inspect',id});
      if (!card || card.error) return null;
      if (card.card?.tool) return {id,tool:card.card.tool};
    }
    offset = page.next;
  } while (offset !== null);
  return null;
}

export function shelter({x,z,anchors}, ask, retry) {
  const sorted = [...anchors].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));
  for (const at of sorted) {
    const result = ask({op:'move',x:at,z});
    if (!result) return;
    if (result.ok || !retry) break;
  }
}
