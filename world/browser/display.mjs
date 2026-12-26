import data from './stillwater.mjs'
import {createProjection,createMaterials,cpuFrame} from '../render/frame.mjs'
import {openGPU} from '../render/webgpu.mjs'

function paint(canvas,{w,h,rgb}){
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h)
  for(let y=0,p=0,i=0;y<h;y++){
    i++
    for(let x=0;x<w;x++){
      for(let c=0;c<3;c++)image.data[p++]=rgb[i++]
      image.data[p++]=255
    }
  }
  ctx.putImageData(image,0,0)
}

export function display(el){
  const gpuCanvas=el('gpu'),canvas=el('frame'),label=el('backend')
  let gpu,materials,last,owner,project,disabled=false
  function status(active,text){
    gpuCanvas.hidden=!active
    canvas.hidden=active
    label.textContent=text
    el('compare').hidden=!active
  }
  function fallback(reason){
    if(!disabled&&reason)console.warn("Mojulo WebGPU",reason)
    disabled=true
    gpu?.close()
    gpu=null
    if(last){
      paint(canvas,cpuFrame(last,materials))
      status(false,'Mojulo CPU · WebGPU unavailable')
    }
  }
  async function show(session,options){
    if(owner!==session){owner=session;project=createProjection()}
    const projection=await session.render({...options,project})
    last=projection.frame
    if(!last){
      paint(canvas,projection)
      status(false,'Mojulo CPU · Overview')
    }else{
      materials??=createMaterials(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
      if(!disabled){
        try{
          gpu??=await openGPU(gpuCanvas,materials,fallback)
          await gpu.draw(last)
          status(true,'Mojulo WebGPU · Shrine')
        }catch(error){fallback(error)}
      }else fallback()
    }
    return projection
  }
  async function compare(){
    if(!gpu||!last)return
    try{
      const result=await gpu.draw(last,true)
      const cpu=cpuFrame(last,materials)
      let sum=0,bad=0
      for(let y=0,i=0;y<cpu.h;y++){
        i++
        for(let x=0;x<cpu.w;x++){
          let peak=0
          for(let k=0;k<3;k++,i++){
            const delta=Math.abs(cpu.rgb[i]-result.rgb[i])
            peak=Math.max(peak,delta);sum+=delta
          }
          if(peak>8)bad++
        }
      }
      const n=cpu.w*cpu.h
      status(true,'Mojulo WebGPU · Mean channel error '+(sum/(3*n)).toFixed(3)+
        ' / 255 · '+(100*bad/n).toFixed(2)+'% of pixels differ by >8')
    }catch(error){fallback(error)}
  }
  // Read the submitted texture explicitly. The browser may already have
  // discarded the presentation buffer by the time the user clicks Save.
  async function capture(){
    if(!last)throw Error('No resident view')
    if(!gpu)return canvas
    try{
      const pixels=await gpu.draw(last,true)
      const copy=document.createElement('canvas')
      copy.width=pixels.w;copy.height=pixels.h
      paint(copy,pixels)
      return copy
    }catch(error){fallback(error);return canvas}
  }
  return {show,compare,capture}
}
