---
{
  "id": "assemble-sand-figure",
  "name": "Mount reusable Jigsaw Sand blocks",
  "summary": "Start with get_catalyst({id:'assemble-sand-figure',stage:'start'}). Attach one baked part at several pivots and rebuild only edited blocks.",
  "valueHook": "Attach one baked part at several pivots and rebuild only edited blocks.",
  "version": 1,
  "category": "substrate",
  "tier": "judge",
  "requires": {
    "protocols": [],
    "writeTarget": "none"
  },
  "parameters": [
    {
      "name": "intent",
      "description": "Subject, reference views and intended output."
    }
  ],
  "mcpTools": {
    "mojulo": [
      "get_catalyst"
    ]
  }
}
---

# Mount reusable Jigsaw Sand blocks

## @start

Use a local folder with a plan.json. Example follows at plan. Positions are mm, positive X right, Y up, Z front. Assets are shared by name. Use alpha or solid blue masks. A named .sand block can reuse an approved 16-byte grain stream. Continue to plan.

## @plan

{"version":1,"height":280,"spacing":2,"parts":{"vase":{"front":{"file":"front.png"},"size":[140,220,130],"material":"gold"}},"rig":[{"id":"root","part":"vase","s":0,"at":[0,0,0],"offset":[0,0,0],"apart":[0,0,0]}]}

Add side and back like front. For blue backgrounds set key to blue on the part. For batches read sheet. Otherwise continue to mount.

## @sheet

Add sheets to the plan. Each entry looks like {"file":"parts.png","columns":2,"pixels":512,"cards":[{"id":"vase","subject":"Gold vase"},{"id":"lid","subject":"Round lid"}]}. Omit front to match a card by part name. Continue to queue.

## @queue

Group up to 16 cards per sheet. Set style, optional palette and key alpha or blue. Run mojulo script sand-build sheet plan.json. Supply each prompt once. Keep its PNG beside the plan. Continue to mount, then inspect cells in the build report.

## @repair

Check identity and order by eye. Keep slots fixed. Set a bad view to {"file":"fix.png"} or {"slot":"another"} without moving its neighbours. Rerun the build. Only changed inputs need a new bake.

## @mount

List parents first. Set parentId, at for the local pivot, offset for the centre, rotate in degrees and apart for explosion. Set s to -1 to mirror X. Set center and height for framing. For motion read biped. Otherwise continue to build.

## @biped

Choose motion biped. Set origin and give moving mounts a role. Use pelvis, drape, torso, head, jaw, shoulder, upperArm, forearm, hand, thigh, knee, shin or foot. Set sole in mm from foot centre to ground. Continue to build.

## @build

Run mojulo script sand-build plan.json result.html --ladder with sharp available. In a checkout run node scripts/sand-build.mjs from control instead. Allowed materials are steel, gold, bone, velvet, leather and mail. Add gilded true for estimated gold trim. Continue to check.

## @check

Verify reports, compare Colour, Tags and Scene, orbit and spread the mounts. Repeat and check hit on unchanged images. For failed slots read repair. Return to create-sand-asset at review.
