import { it, expect } from 'vitest';
import { inspectPrintPaths } from './print-paths.js';

const start = '; layer_height = 0.2\n; first_layer_height = 0.2\nM82\nG92 E0\nG1 X0 Y0\n;Z:0.2\n;TYPE:External perimeter\n';
it('separates model, supports, travel, retract and priming across E resets', () => {
  const r = inspectPrintPaths(start + 'G1 X1 E1\nG1 E0\nG1 E1\nG92 E0\nG1 Y1 E.4\n;Z:0.3\n;TYPE:Support material\nG1 X5 E1\n;Z:0.4\n;TYPE:Overhang perimeter\nM83\nG1 X6 E.1');
  expect(r).toMatchObject({status:'no_flags', model_layers:2, model_moves:3, support_layers:1, bridge_or_overhang_layers:1, first_bridge_or_overhang_z_mm:.4});
});
it('does not confuse a header or a skirt with model extrusion', () => {
  expect(inspectPrintPaths(start+';TYPE:Skirt/Brim\nG1 X1 E1').issues).toContain('no_recognized_model_extrusion');
});
it('keeps multiline warnings and flags missing levels or a short model', () => {
  const r = inspectPrintPaths(start+'G1 X1 E1\n;Z:0.8\nG1 Y2 E2', { sizeZ:3, log:'print warning: Stability\n\nLoose extrusions\n89 => Done' });
  expect(r.issues).toEqual(['slicer_warning','check_top_height','check_model_layer_spacing']);
  expect(r.warnings).toEqual(['print warning: Stability Loose extrusions']);
});
it('identifies unsupported motion and a late model start', () => {
  expect(inspectPrintPaths(start+'G2 X2 Y3 E1\n;Z:1\nG1 Y4 E2').issues).toEqual(['partial_path_coverage','check_first_model_layer']);
});
