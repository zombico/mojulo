// Select finishes by the underlying part, even where a species paints it.
// Only the short runs of affected triangles and the finishes used travel with a rig.
const finishes = {
  lens: { roughness: .19 },
  lacquer: { roughness: .32 },
  jewel: { roughness: .29, metallic: .32, iridescence: .85 },
  membrane: { roughness: .38, alpha: .31 },
  scute: { roughness: .46 },
  worn: { roughness: .72 },
};

export function bugFinish(bug) {
  const wings = Array.isArray(bug.wings) ? bug.wings : bug.wings?.pairs;
  const membrane = new Set();
  wings?.forEach((w, i) => {
    if (['membrane', 'narrow'].includes(w.form)) membrane.add('wing' + (i === 0 ? 'Fore' : i === 1 ? 'Hind' : i));
  });
  return (part, group) => {
    if (/^eye\d*[RL]$/.test(part)) return 'lens';
    if (/^elytron\d*[RL]$/.test(part)) return bug.finish === 'matte' ? null : bug.finish === 'jewel' && group !== 'Spot' ? 'jewel' : 'lacquer';
    if (membrane.has(part.slice(0, -1)) && (group === 'Wing' || group === 'HindWing')) return 'membrane';
    return null;
  };
}

export function shellFinish(part, group) {
  if (part !== 'torso' || group === 'Belly' || group === 'ShellSeam') return null;
  return group === 'ShellEdge' || group === 'ShellWear' || group === 'Horn' ? 'worn' : 'scute';
}

export function withFinishes(pack) {
  const used = {};
  for (const part of pack.parts) {
    for (const [, , key] of part?.finishRuns || []) used[key] = finishes[key];
  }
  if (Object.keys(used).length) pack.finishes = used;
  return pack;
}
