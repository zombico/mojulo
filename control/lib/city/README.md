# City modules

Import the functions your host needs. Streets, occupations, evidence and district planning run independently of the graph engine with modern JavaScript and structuredClone. Shift clients use Prime's event bus and errand mechanics. Hosts own rendering, input and save slots.

## A street in another game

Run this from control/lib as an ES module.

```js
import {createStreets} from './city/streets.mjs'
const street = createStreets({columns:3, rows:2, gate:0, road:'=', empty:'.'})
const plan = street.scan('===.H.')
console.log(plan.connected, plan.access[4], street.cell(plan.access[4]))
// true 1 { x: 1, z: 0 }
```

Each non-empty, non-road tile needs an edge beside a reachable road. The closest street to the entrance wins, with ties resolved north, east, south, west in array order. Rows advance toward negative Z. Read isolated and unserved before committing a plan. The host decides costs, terrain and collision.

walkRoute(start, dest, options) takes positions with x and z, positive goal tolerance, and an open(x,z,radius) function for endpoints and midpoints. Set diagonal to false to stay on four-way streets. The returned list omits the starting point. An empty list means arrived. A null result means the route failed or reached its search limit.

## A local occupation

```js
import {createOccupations} from './city/occupations.mjs'
function makeKeeper() {
  let lamps = 0
  return {
    light() { lamps++ },
    capture() { return {lamps} },
    restore(record) {
      if (!Number.isSafeInteger(record?.lamps) || record.lamps < 0) throw Error('Invalid lamp count')
      lamps = record.lamps
    }
  }
}
const roles = createOccupations([{id:'keeper', since:2, create:makeKeeper}])
const jobs = roles.restore({}, 1)
jobs.keeper.light()
const resumed = roles.restore(roles.capture(jobs), 2)
console.log(resumed.keeper.capture()) // { lamps: 1 }
```

A factory owns its state. Pass it only the queries it needs about the place. Keep restore free of external effects. Capture returns detached records. Restore checks exact IDs for the indicated version, constructs fresh roles, rehydrates existing jobs, and leaves later additions fresh. Replace live state only after all validation succeeds. Unknown records fail closed. Dropping a role from an existing save needs an explicit migration. This is an ownership convention, with no sandbox for arbitrary game code.

## Shifts and evidence

- shifts.mjs exports createShiftBus(job, context, backend). Each call creates new rules, a bus, its variables v and send(type, fields). The default backend uses buildBus and lowerShift from the graph engine. A host may inject compatible buildBus and lowerShift functions. The host supplies collision events and advances timers. See routePost in the Lantern Post example for a three-stop route and how to rehydrate it from a count. That replay works for this fixed route. Timed jobs need their own richer records.
- evidence.mjs checks host-measured range, subject ID, framing, visibility and separation of at least 35 degrees. Pass validated finite measurements in world units and radians. assessPhoto returns an empty string on acceptance, otherwise a reason. deskAction(album, uploadedIndices, category, note, pay) checks completion, attachment indices, optional site stage, category and caption, files once, calls album.save and credits the job. The host owns persistence, image capture, captions and presentation. See lightPress for a model with no image bytes.

## District planning

Use makeDistrict(spec, definitions) from district.mjs for a walkable grid. The specification supplies id, columns, rows, tile size, gate, tiles, generate(seed) and optional obstructed. See the [Bellwater example](../../../research/0102/hijack-city/hc17/src/bellwater.mjs). The definitions default to an empty list.

Call spawn(seed) or open(record) on the returned host. The instance can edit parcels, undo or redo with back(), walk to a parcel with go(index) and tick(seconds), and save a detached checkpoint. Route and collision checks use the current plan. Reopening recomputes any pending route. Undo history belongs to the current session.

index.mjs re-exports all five modules, including the graph dependencies of shifts.mjs. Keep LICENSE.txt with copies.
