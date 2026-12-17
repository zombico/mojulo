---
{
  "id": "sculpted-form",
  "name": "Model a ribbed lantern, spiral coil, branching flower or carved surface in 3D",
  "summary": "Build a lampshade with curved ribs or a twisting solid from scratch. Give an existing part grooves, flutes or a braid. RBrush shapes the mesh and preserves the result in GLB.",
  "when": "\"make a twisted lantern shade\", \"model a left-handed coil\", \"grow a branching bloom\", \"flute this vase\", \"braid the cord\", \"cut spiral grooves into a column\", \"give the pot uneven handmade rings\"",
  "entry": "mint_solid",
  "form": "object"
}
---
→ `mint_solid({kind:'workbench', spec})`. Read `get_solid_vocab({id:'workbench', section:'brush'})` for recipes. For a new silhouette use `spec.rbrush` with form `coil`, `lantern` or `bloom`. An inline field makes a static solid. Change its `chirality` to reverse the winding. For surface relief keep the shape and put `brush` on a lathe or sweep. Edit that part by id with `update_sketch`. Keep the seed fixed to compare handedness. For moving air around the object see the local-current card. Tools → `get_creative_toolset({ form: 'object' })`.
