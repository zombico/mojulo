# Studies in form

Run `node control/scripts/webgpu-geocube/body/bake.mjs` from the repository root with the project's dependencies installed. Open the generated index.html to enter the two-room Mojulo gallery. Either generated room also runs offline by itself. Use a desktop browser with JavaScript enabled. The rooms use a software depth buffer and Canvas 2D. They do not require a GPU adapter.

## Within

Choose Blood, then Reverse twist. The limb axes stay fixed while the signed displacement from a sampled Taiji strand is reflected and the forks change direction. Restore twist regenerates the initial paths. Choose Together and toggle systems or select Solo followed by a single part. Drag to rotate. The slider replays construction. The warm tips show the print frontier.

The starting point is the practice of contemplating the body in parts, particularly [Khuddakapāṭha 3](https://suttacentral.net/kp3/en/sujato). Eleven selectable layers mix a subset of those parts with contemporary schematic systems. Arteries, veins and lymphatic vessels are artistic additions. The model uses [regional lymph node clusters](https://www.training.seer.cancer.gov/anatomy/lymphatic/components/nodes.html) as a visual cue. It does not reproduce the entire list, anatomical connections, fluid flow or biological development. Organ shapes and trunk routes are authored. Branches are generated using the limb fields and recursive forks. Semi-transparent passes and superimposed vessel lines keep parts visible even where they overlap.

## The Weave

The figure specification supplies joints and twelve fields. The study scales them to a standing adult figure. The skull and jaw are point samples from Shadow Knight, stored as base64 little-endian xyz int16 at 1/32 units followed by three signed normal bytes per sample. The other bones, anatomy, cloth and finish use procedural profiles. The arm gesture uses rigid rotations. The internal networks in Within stay in the reference pose.

## Reproducibility

Open Within.html?still and run this in the browser console.

```js
exhibit.seek(23.9)
const paths = () => JSON.stringify(exhibit.systems.map(s => s.paths))
const start = paths()
const flip = document.querySelector('section button:last-child')
flip.click()
console.assert(start !== paths())
flip.click()
console.assert(start === paths())
```
