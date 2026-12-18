// Condense existing readings only. No geometry changes, extra probes or slicer calls.
export function stlWarnings({ closure, union, print_advisories = [], printer, print_measure }) {
  const warnings = [];
  if (!closure?.audited) warnings.push('Closure was not checked. Inspect the mesh for open surfaces.');
  else if (!closure.closed) warnings.push('Open edges detected. Inspect the affected surfaces before slicing.');
  if (union && !union.applied) warnings.push('The requested union failed. Check that every intended part is present.');
  else if (union?.non_manifold?.length) warnings.push('The union omitted geometry. Check the rejected shells.');
  else if (union?.components > 1) warnings.push('Multiple connected surfaces detected. Check intended joints and internal cavities.');
  if (!print_measure) warnings.push('Surface measurements unavailable. Review walls and overhangs in your slicer.');
  const kinds = new Set(print_advisories.map(a => a.kind));
  if (kinds.has('overhang')) {
    const angle = printer?.self_support_deg;
    const why = Number.isFinite(angle) ? `Overhangs exceed the profile’s ${angle}° limit.` : 'Overhangs detected.';
    warnings.push(why + ' Supports may be needed. Check orientation and access for support removal.');
  }
  if (kinds.has('thin_wall') || kinds.has('thin_wall_measured') || kinds.has('tiny_feature')) {
    warnings.push('Thin walls or small features may disappear. Inspect the sliced layers at the intended scale.');
  }
  if (kinds.has('over_bed')) warnings.push('The current orientation exceeds the selected build volume.');
  if (kinds.has('trapped_volume')) warnings.push('Check any enclosed cavities for drain or escape holes.');
  return warnings;
}
