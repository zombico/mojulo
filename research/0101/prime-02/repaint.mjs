// Control only. Feed the already measured projection back to the installed painter.
// No gameplay, browser or persistent result cache participates in this edit.
export async function repaint(load,recipe,guide,hash){
  const {paint}=await load('lib/graph/visual-development/paint.js');
  const {encodePng,encodePngRgba}=await load('lib/graph/landscape/surface-textures.js');
  const {rgb,atlas,report,w,h}=paint(recipe.rehearse.painting,guide);
  return {hidden:hash(encodePng(Buffer.from(rgb),w,h)),
    sheet:hash(encodePngRgba(Buffer.from(atlas.data),atlas.w,atlas.h)),
    visible:report.parts[0].visible};
}
