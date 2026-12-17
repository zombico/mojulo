const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};

// Prepare independent arm-driven offsets for the space above each armhole.
// The same correction is baked into the packed pose stream after skin pins.
export function fitReach(mesh,recipe,{language}) {
  if(!mesh.layerMotion || mesh.reachFit) return mesh;
  const coat=language.outer;
  const {shoulderR,navel}=recipe.rig.joints;
  const [span,,z]=shoulderR.at,height=z-navel.at[2];
  const sleeveless=coat?.sleeve==='none';
  const mantle=recipe.parts.mantle_cape;
  if(!(height>0 && span>0) || !(sleeveless || mantle)) return mesh;
  const pins=[...(mesh.clothPins??[])],reachFit={R:[],L:[]};
  const anchor=mesh.pointIds.indexOf('torso/tip');
  for(const [i,{part}] of mesh.provenance.entries()) {
    const [x,y,h]=mesh.vertices[i],u=Math.abs(x)/span,v=(h-z)/height;
    const side=x>0?'R':'L';
    if(part==='mantle_cape' && anchor>=0) {
      // Keep the throat clasp over the sternum while the free sides ride up.
      const wing=smooth((u-.18)/1.12);
      pins.push([i,[anchor,i],[1-.30*wing,.30*wing]]);
      reachFit[side].push([i,-x*.13*wing,y*.30*wing,wing*height*(.39-.25*v),height*wing*smooth((y/span+.53)/.95)]);
    }
    if(!/^outer_(body|torso)$/.test(part) || /\/(back|tip)$/.test(mesh.pointIds[i])) continue;
    const mask=smooth((v+.91)/.46)*smooth((.47-v)/.34)*smooth((u-.18)/.44);
    if(!mask) continue;
    const r=Math.hypot(x,y),lift=mask*.008;
    reachFit[side].push([i,x/r*lift,y/r*lift,mask*.003]);
  }
  return reachFit.R.length || reachFit.L.length ? {...mesh,reachFit,clothPins:pins}:mesh;
}
