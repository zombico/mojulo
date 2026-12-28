if(capture) window.take=([t,a,cut,n])=>{
 const p=site(16,106,.12), m=(...v)=>relative(p,...v)
 const eye=m(...a.slice(0,3)),target=m(...a.slice(3,6))
 beginScene(12+t)
 rose.visible=false
 viewLimit=n
 lens(eye,target,a[6],a[7]||0)
 braceRhino(p,PI,t,2.25,4.04,5.58)
 present(cut)
 const pt=q=>{const pos=q.clone().sub(p).toArray(),v=q.clone().project(cam);return [pos.map(x=>+x.toFixed(2)),+((v.x+1)*W/2).toFixed(2),+((1-v.y)*H/2).toFixed(2),v.z<1&&v.z>0&&abs(v.x)<1&&abs(v.y)<1]}
 const at=(id,...v)=>pt(rhino.by[id].e.localToWorld(V(...v)))
 const tags={lamp:at('head',0,.772,0), muzzle:pt(rhino.muzzle('backR')),portLow:at('core',1.33,2.115,.749),portHigh:at('core',1.33,2.115,1.607),starLow:at('core',-1.33,2.115,.749),starHigh:at('core',-1.33,2.115,1.607)}
 return {t,a,cut,n,report,tags,clear:eye.y-ground(eye.x,eye.z),tri:renderer.info.render.triangles,calls:renderer.info.render.calls,img:canvas.toDataURL('image/jpeg',.951).split(',')[1]}
}
