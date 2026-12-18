# Opposed rack fit study

Run `mojulo script gripper-study request.json new-folder` with a request like

```json
{"report":"pick_gripper_v0.json","master":"example.json","options":{"rackHeight":7},"build":true}
```

Paths resolve beside the request. Use the simulated report from the robotics
composer and its matching gripper master. Omit build for dimensions only.
An optional base array overrides the master's length, width and height in mm.
The screen preserves report ranking, checks full rack sweep and filters against
the envelope. The width includes both rack backs, side gaps and walls. The
selected drive must use an even pinion and even rack tooth count for this
centred tooth phase. See gripper.js for the option defaults.

Build requires openscad on PATH and manifold-3d. Use true for the first
fitting candidate or a ranked name such as E01_z30. Only generated OEM calls
are compiled. The solver moves the two racks in opposite directions. At
each sampled pose the exported parts are checked at mid-face for interference
and both racks are deliberately offset in either direction by half a module
to probe for missed engagement. This is a sampled geometric check. It cannot
establish backlash, strength, manufacturing accuracy or loaded behaviour.

Run `mojulo script print-bed new-folder/bed.json new-plate` to lay out an
open manual jig. Follow design.json for assembly. Align both rack marks to
the centre rail marks with teeth facing inwards and a pinion tooth pointing
towards each rack. Test gently by hand. No powered drive, vertical restraint,
motor mount or jaws are provided. Check your slice, material and clearances.
Changing geometry does not update the upstream simulation or its mass model.
