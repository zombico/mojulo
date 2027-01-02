---
{ "id":"word-painter", "name":"Word painter · brushes and Rendrant dots", "summary":"painter brushes Rendrant dots · paint a game landscape from words with paintPicture, rBrush doubleDot stamps and measured light", "when":"Paint an illustration, concept art or a game world from a text-only model. Keep the route, lighting and hierarchy legible without seeing a render.", "tier":"recipe" }
---

## Paint through the CLI or MCP

Use design_game with the following JSON. In packed MCP use pack_game with tool "design_game" and the JSON as args. This works without a game, image service, code access or an existing save. The caller chooses the shapes, light and gestures.

```json
{
  "rehearse": {
    "study": "painting",
    "painting": {
      "w": 480, "h": 270, "seed": 7, "paper": "#ffd696", "finish": 0.24,
      "layers": [
        {"id":"ridge","marks":[
          {"tool":"fill","color":"#484069","points":[[0,183],[126,117],[260,212],[456,134],[480,145],[480,270],[0,270]]},
          {"tool":"brush","color":"#34365b","width":54,"points":[[0,218],[134,171],[320,262],[480,190]]}
        ]},
        {"id":"sail","marks":[
          {"tool":"fill","color":"#f75e38","points":[[274,54],[278,176],[182,162]]},
          {"tool":"ink","color":"#36233d","width":5,"points":[[277,47],[281,185]]}
        ]},
        {"id":"trail","marks":[
          {"tool":"dots","color":"#fff4be","width":4,"spacing":9,"points":[[183,187],[236,207],[345,205]]}
        ]}
      ]
    }
  }
}
```

Read path for the PNG, files for the transparent sheet, base, placement and recipe. Reuse the returned recipe. Parts composite in list order. Move the sail with offset [24,-8], hide with opacity 0 or reorder the layers. Check visible and covered in report.parts for pixels at half coverage before the optional finish. An absent part can be hidden behind another. Sheet crops and at are in pixels. Keep the original sheet, report and ground together. The finish is a separate Painter pass over the assembled picture.

Choose 48–1280 pixels on each side, at most 1,048,576 pixels. Use up to 16 unique layer IDs starting with a letter. Each layer accepts up to 256 marks. Give #rrggbb, [x,y] pairs from the top left and optional opacity 0–1. Fill closes a polygon. A brush uses width and tip 0–1. Dots use width as diameter (up to 48) and spacing of at least 2. Ink shares the layer's finite capacity. Set dip from 0 to 1 on a later ink mark to recharge before drawing. Finish 0 keeps the flat composite. A small, off-centre warm subject can request lighting advice with accent {"x":0.8,"span":0.05,"blocked":[]} in normalized screen units. The advice never moves the subject.

## Check the work before rendering

Read paintingGuide on the course or painting reply. Its triangleFillsAlone uses the current canvas. Every layer shares 64,000,000 units, including hidden layers. Each fill costs height × (width + point count), even a tiny glint. Ink charges the whole canvas plus 48 per pixel of travel. A brush charges 5 × (path length + 1) × (width + 2). Use a brush for small lines. Splitting marks across more layers cannot reduce the total.

Set painting.fit to true to drop consecutive repeated points and fit a valid canvas to the work budget in the same render. It scales points, offsets, line widths and dot spacing together subject to pixel rounding and tool minima. Inspect preflight.adjustedFrom and keep the rendered recipe for the next edit. Without fit the studio reports problems and a possible size without changing the request. Set painting.preflight to true for a separate static check without replay or rendering. This cannot establish coverage, brush deposits or camera visibility.

For an isolated visibility change, keep finish at 0 in both editions. Reuse the first files.recipe.json with only the chosen layer's opacity changed to 0. Give the editable highlight its own layer ID. The optional painting.accent object is for lighting advice only. Check the ground and parts files. A nonzero finish can repaint distant pixels.

## Paint from a saved crossing

Use the book ref with design_game and readout "changed". Start with workingEdits.painting. Its camera uses world pos, target and vertical field of view in degrees, with Z up. Read report.guide for projected floor polygons, the feet and goal. Red locates the pilot, gold the exit. Change the camera if the subject is outside the picture. The map omits occlusion and does not certify depth or appearance.

To freeze an actual move, copy the decision from a successful rehearsal into rehearse.decision alongside painting. Set painting.sample to "landing" for the first arrival on the target floor with the press, or to a zero-based tick after the takeoff press. Read report.guide.landing at arrival. Its material.added counts new marks at that instant only when status is observed. Keep absent and unobserved separate from zero.

A painting returns observation "inherited" when the recorded controls and current course match the local measurement. Camera, image size and paint are applied afresh. Otherwise the browser must measure both runs. Use a decision rehearsal to force a new measurement. A blocked approach returns no invented pose. Keep the returned recording and compare the original and omitted press. Use the coordinates to paint a free edition without ref if you want a different background. A painting never changes the save.

## Paint a choice

Write down who must be clear against what, the intended direction of travel and which area must stay empty. For a game, read design_game with the book ref and readout "changed". Use the returned practice to rehearse the crossing before painting it. Keep the camera and the time of the choice fixed. Project the feet, landing lip and destination from the same world coordinates. Separate world facts from colour and gesture.

## Try the instruments directly in Node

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
