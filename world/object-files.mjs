// Browser and installed runtime use the same design, packing and export code.
export const objectFiles=[
  'world/object.mjs','world/object-forms.mjs','world/browser/object-editor.mjs','world/browser/object-view.mjs',
  ...['tooling/parts','tooling/print-bed','scene/scene-stl','figures/face-mesh','polygonizer/ring-cap']
    .map(file=>'control/lib/graph/'+file+'.js')
]
