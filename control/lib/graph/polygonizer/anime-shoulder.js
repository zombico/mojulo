// Use the same three landmarks, bone names and half-angle helper as Law 90.
// Fit the blade to the anime rib loft instead of the realistic distance field.
const round = x => Math.round(x * 1e6) / 1e6;
const sides = ['R', 'L'];

export function withAnimeShoulders(recipe) {
  const { rig, parts } = recipe;
  if (!rig?.folds || rig.directionalBlades || !parts.torso?.bind?.blend || !rig.joints.navel?.at ||
      sides.some(s => !rig.joints['girdle'+s] || !rig.joints['clavicle'+s] ||
        !rig.joints['shoulder'+s]?.at || !rig.joints['elbow'+s]?.at || !parts['upperArm'+s]?.bind?.blend)) return recipe;
  const torso = structuredClone(parts.torso);
  const fitted = { ...parts, torso };
  const joints = { ...rig.joints }, bones = [...rig.bones], folds = { ...rig.folds };
  for (const s of sides) {
    const arm = 'upperArm'+s, blade = 'scapula'+s, fold = 'shoulderFold'+s;
    const socket = joints['shoulder'+s].at, [x, y, z] = socket, span = Math.abs(x);
    const back = torso.stations.map(row => row.points['back'+s]);
    if (back.some(p => !p) || !span) return recipe;
    const depth = h => {
      const i = back.findIndex(p => p[2] >= h);
      if (i < 1) return (i === 0 ? back[0] : back.at(-1))[1];
      const a = back[i-1], b = back[i];
      return a[1] + (b[1]-a[1]) * (h-a[2]) / (b[2]-a[2]);
    };
    const low = z - .63 * (z - joints.navel.at[2]);
    const acr = 'scapulaAcr'+s, sup = 'scapulaSup'+s, inf = 'scapulaInf'+s;
    joints[acr] = [.93*x, y-.1*span, z+.2*span].map(round);
    joints[sup] = [.45*x, depth(z)+.09*span, z].map(round);
    joints[inf] = [.5*x, depth(low)+.09*span, low].map(round);
    bones.push({ id: blade, head: acr, tail: inf, aux: [acr, sup] });
    const tail = 'shoulderFoldTip'+s, aim = 'shoulderFoldAim'+s;
    folds[fold] = { joint: 'shoulder'+s, to: 'elbow'+s, bones: [blade,arm],
      inAxis: joints['elbow'+s].at.map((v,i) => round(v-socket[i])),
      front: [0,1,0], push: 0, head: fold, tail, aim };
    // Tiered frames can already carry a clavicle-driven fold. Reuse its index.
    const index = bones.findIndex(b => b.id === fold);
    bones[index < 0 ? bones.length : index] = { id: fold, head: fold, tail, aux: [fold,aim] };

    // Let the shoulder dome roll with the arm. Leave the sleeve pin and
    // the biceps on the rigid shaft, well clear of the elbow transition.
    const part = fitted[arm] = structuredClone(parts[arm]);
    const blend = part.bind.blend;
    blend.back = { [blade]: .68, [fold]: .32 };
    blend.st0 = { [blade]: .34, [fold]: .66 };
    blend.st0_st1_25 = { [fold]: .68, [arm]: .32 };
    blend.st0_st1_60 = { [fold]: .18, [arm]: .82 };
    for (const row of torso.stations) {
      if (row.id !== 'st3' && row.id !== 'st2_st3_50') continue;
      const crown = row.id === 'st3';
      const edge = row.points['side'+s];
      if (!edge) return recipe;
      edge[0] = round(x + (edge[0]-x) * .52);
      torso.bind.blend[row.id+'.side'+s] = crown
        ? { [blade]: .62, [fold]: .3, torso: .08 }
        : { [blade]: .28, [fold]: .26, torso: .46 };
    }
  }
  return { ...recipe, parts: fitted, rig: { ...rig, joints, bones, folds, directionalBlades: true } };
}
