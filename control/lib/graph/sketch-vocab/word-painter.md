---
{ "id":"word-painter", "name":"Word painter · brushes and Rendrant dots", "summary":"painter brushes Rendrant dots · paint a game landscape from words with paintPicture, rBrush doubleDot stamps and measured light", "when":"Paint an illustration, concept art or a game world from a text-only model. Keep the route, lighting and hierarchy legible without seeing a render.", "tier":"recipe" }
---

## Paint a choice

Write down who must be clear against what, the intended direction of travel and which area must stay empty. For a game, read design_game with the book ref and readout "changed". Use the returned practice to rehearse the crossing before painting it. Keep the camera and the time of the choice fixed. Project the feet, landing lip and destination from the same world coordinates. Separate world facts from colour and gesture.

## Try the instruments

This is local Node code. From the Mojulo package root, pass the block to node --input-type=module on stdin. No assets, API key or image service. Paint one dark vertical gesture against warm air. Check that it is darker. Expand a separate curved or straight trail into paired dots linked to one gesture. The example counts dots before depositing them.

```js
import { canvas } from './scripts/from-memory/brush.mjs'
import { readings } from './scripts/from-memory/readings.mjs'
import { paintPicture } from './lib/graph/paint-2d/painter.js'
import { expandNeoRembrandt } from './lib/graph/neo-rembrandt/index.js'
const w=256,h=144, sheet=canvas(w,h,'f7d99b',7)
const owner=new Uint8Array(w*h), lit=new Uint8Array(w*h).fill(1)
const before=sheet.rgb.slice()
sheet.stroke('203054',36,1,[128,106,128,34],1)
for(let k=0;k<w*h;k++) owner[k]=sheet.rgb[3*k]===before[3*k]?1:2
const picture=paintPicture({standers:[{id:2,mh:72,mw:36}]},
 {w,h,rgb:sheet.rgb,seen:{owner,lit}},{seed:7,accents:0})
const {marks}=expandNeoRembrandt({marks:[{kind:'rBrush',mode:'2d',
 role:'wake',points:[[153,68],[221,92]],matter:{phase:'ink',mode:'2d',
 envelope:{profile:'ink-pen',width:4}},print:{mode:'stamp',
 strokeId:'wake',spacingPx:7,die:{family:'doubleDot',radius:1.5}}}]})
const dots=marks.filter(m=>m.kind==='circle'&&m.rBrushStrokeId==='wake')
const contrast=readings(picture,1).stands([128,70,5],[98,70,5])
if(!dots.length||!picture.strokes||!(contrast.light<0))throw Error('Check the marks and the light')
console.log({strokes:picture.strokes,dots:dots.length,contrast})
```

## Make it your own

Use the artist's masks for owner and lit in a full composition. Use a single owner ID for each actor. The brush takes hex without #, width, opacity, flat coordinates and tip. Use RGB bytes in row order. First mass the light, then separate the actor, then spend the smallest strokes where the decision happens. Deposit the returned circles at cx,cy with radius r and retain rBrushStrokeId. The r-brush card details alternative dies. The reservoir API in lib/graph/paint-2d/index.js supports newBrush and dragBrush.

Read stands(subject, surround) before and after a local change. Each point takes [x,y,halfWidth]. Check ownership and breaks with owned and shapes in scripts/from-memory/readings.mjs. A difference in light measures separation. Ask a viewer whether the gesture reads. Save the recipe, seed, masks or mask generator, readings and revision separately from the final PNG.

## Compose after painting · Jigsaw Sand

Spend pixels on the subject at its intended screen size, with room for a soft rim and stray hairs. Freeze the lens, light direction and shadow colour across all parts. Give each piece a stable ID, a local pivot, a destination in frame coordinates, a depth order and a protected relationship. For a leap, the scarf trails opposite motion, the wake ends at the boots and the beacon stands on the destination. Give the deck the contact shadow, the atmosphere the spill, and the actor the silhouette. Paint colour and coverage on transparent ground. Keep at least one clear gutter around each slot.

Start with this two-part cut test from the same package root. Replace its simple masks with real brush deposits.

```js
import {compileSheet,fitCuts} from './lib/graph/jigsaw-sand/sheets.js'
import {silhouette} from './lib/graph/jigsaw-sand/field.js'
const sheet=compileSheet({file:'parts.png',pixels:128,columns:2,key:'alpha',
 cards:[{id:'lantern',subject:'warm light'},{id:'runner',subject:'violet coat'}]})
const rgba=new Uint8Array(4*sheet.width*sheet.height)
for(const {id,crop:[x,y]} of sheet.slots){
 for(let j=24;j<104;j++)for(let i=24;i<104;i++){
  const light=id==='lantern'
  if(Math.abs(i-64)+(light?1:.5)*Math.abs(j-64)>36)continue
  rgba.set(light?[255,196,72,255]:[67,47,113,255],4*((y+j)*sheet.width+x+i))
 }
}
const cuts=fitCuts(sheet,rgba)
for(const [i,[x,y,width,height]] of cuts.entries()){
 const data=new Uint8Array(4*width*height)
 for(let j=0;j<height;j++){
  const k=4*((y+j)*sheet.width+x)
  data.set(rgba.subarray(k,k+width*4),j*width*4)
 }
 console.log(sheet.slots[i].id,silhouette({width,height,data}).bounds)
}
```

Keep a table keyed by slot ID. Order by depth independently of sheet order. Confirm the fitted crops contain all pigment including translucent edges. fitCuts checks alpha at 128, so guard faint pixels separately. Place each crop at destination minus local pivot. With straight RGB, source coverage a and an opaque backdrop, use a × foreground + (1 − a) × background. Never bake the sky into a transferable piece.

Read the composite. Compare the subject with its immediate surround, verify the open gap and recheck the contact points. If glow connected two separate islands, repair the glow alone. If the pose reads backwards, repair its shape or motion cues. Changing the camera requires reprojection and may require new silhouettes. Keep the original world and the intermediate parts available for the next painter.
