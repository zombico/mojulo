// Validate the candidate at the target size and across distinct views.
// Screens are compared after display transfer, per pixel, including weather.
export async function verify(T,r,pipe,plan,scene,camera,world,choice,progress){
 const cam=camera.clone(),w=1280,h=720,rows=[],target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
 const preserve=r.getRenderTarget(),gl=r.getContext(),one=new Uint8Array(4)
 cam.aspect=w/h;cam.updateProjectionMatrix()
 try{
 for(const j of [-1,0,1,2]){
  const row={},frames={},v=world.views[[0,3,5][Math.max(0,j)]]
  cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3));cam.position.z-=.13
  cam.updateMatrixWorld();world.update(2,0,cam,1)
  for(const name of j===1?[choice,'normal']:['normal',choice]){
   await progress(j,name)
   pipe.resize(w,h)
   const t=performance.now(),m=pipe.draw(scene,cam,true,1,plan,name,target)
   const submit=performance.now()-t
   r.readRenderTargetPixels(target,0,0,1,1,one)
   row[name]={...m,submit,ms:performance.now()-t}
   const rgba=new Uint8Array(w*h*4);r.readRenderTargetPixels(target,0,0,w,h,rgba)
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!rgba.some((v,i)=>i%4!==3&&v))throw Error('Invalid validation frame')
   frames[name]=rgba
  }
  row.changed=0
  const a=frames.normal,b=frames[choice]
  for(let p=0;p<a.length;p+=4)if(a[p]!==b[p]||a[p+1]!==b[p+1]||a[p+2]!==b[p+2])row.changed++
  if(j>=0)rows.push(row)
 }
 return rows
 }finally{r.setRenderTarget(preserve);target.dispose();pipe.dispose()}
}
export function verdict(rows,choice){
 const base=rows.reduce((n,v)=>n+v.normal.ms,0),test=rows.reduce((n,v)=>n+v[choice].ms,0)
 const changed=rows.reduce((n,v)=>n+v.changed,0),gain=1-test/base
 const wins=rows.filter(v=>v.normal.ms>v[choice].ms).length
 const use=changed===0&&wins>=2&&gain>=.05
 return {use,gain,changed,wins,base,test}
}
