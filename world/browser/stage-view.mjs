import {crossing} from '../crossing.mjs'
// The generated stage runs in its own opaque origin. Only camera messages and
// surface observations cross the boundary. The parent owns world edits.
function bridge(){
  const send=stage=>parent.postMessage({stage},'*')
  let picking=false
  window.addEventListener('message',({source,data})=>{
    if(source!==parent)return
    const {camera:pose,inspect}=data??{}
    if(inspect!==undefined)picking=inspect
    if(Number.isInteger(data?.layer)&&typeof __applyMatter==='function'){
      try{
        const work=__applyMatter(data.layer)
        updateCutaway()
        renderer.render(scene,camera)
        requestAnimationFrame(()=>send({ready:true,work}))
      }catch{send({failed:true})}
      return
    }
    if(data?.motion&&typeof __motion==='function'){
      __motion(data.motion,()=>renderer.render(scene,camera))
        .then(result=>send({ready:true,motion:result})).catch(()=>send({failed:true}))
      return
    }
    if(pose){
      if(walkOn)exitWalk()
      camera.position.fromArray(pose.pos)
      controls.target.fromArray(pose.target)
      camera.fov=pose.vfov
      camera.updateProjectionMatrix()
      controls.update()
      updateCutaway()
      requestAnimationFrame(()=>send({ready:true}))
    }
  })
  canvas.addEventListener('pointerdown',event=>{
    if(!picking)return
    const request=picking
    picking=false
    event.stopImmediatePropagation()
    event.preventDefault()
    const r=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height
    const x=Math.floor((event.clientX-r.left)*w/r.width),y=Math.floor((event.clientY-r.top)*h/r.height)
    const ray=new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((x+.5)*2/w-1,1-(y+.5)*2/h),camera)
    const hit=ray.intersectObjects(scene.children,true).find(({object:o})=>
      o.visible&&o.parent?.visible&&o.userData.g&&o.material.visible&&o.material.opacity>0)
    renderer.render(scene,camera)
    const gl=renderer.getContext(),rgba=new Uint8Array(4)
    gl.readPixels(x,h-y-1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    const lit=hit?.object.geometry.attributes.aLit
    const light=lit&&hit.face?[hit.face.a,hit.face.b,hit.face.c].map(i=>[lit.getX(i),lit.getY(i),lit.getZ(i)]):undefined
    send({request,pixel:{x,y,light,material:hit?.object.userData.key,rgba:[...rgba],group:hit?.object.userData.g,face:hit?.faceIndex,point:hit?.point.toArray()}})
  },true)
  requestAnimationFrame(()=>send({ready:true}))
}

async function unfold({gzip,sha}){
  const bytes=Uint8Array.from(atob(gzip),c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw=await new Response(stream).arrayBuffer()
  const digest=await crypto.subtle.digest('SHA-256',raw)
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==sha)
    throw Error('Damaged stage. Export this world again.')
  const html=new TextDecoder().decode(raw)
  const end=html.lastIndexOf('</scr'+'ipt>')
  if(end<0)throw Error('Invalid stage page')
  return html.slice(0,end)+'\n;('+bridge.toString()+')()\n'+html.slice(end)
}

// Camera space is Z-up in stages. Reuse the crossing's quarter-unit grid
// in Y-up coordinates. The hit is scoped to the room, never Bellwater's field.
let lattice
export function locateStageHit(region,p,lights){
  if(!p.point?.every(Number.isFinite)||p.point.length!==3||!p.group)return null
  lattice??=crossing()
  const [x,y,z]=p.point,cell=lattice.grid([x,z,-y]),address=lattice.address(...cell)
  const candidates=lights.flatMap((lamp,i)=>{
    if(!Number.isFinite(lamp.radius))return []
    return Math.hypot(...lamp.at.map((v,j)=>v-p.point[j]))<lamp.radius?[i]:[]
  })
  return {region,cell,address:address<0?null:address,group:p.group,material:p.material??null,
    triangle:p.face,candidates}
}

export function stageScreen(canvas){
  let serial=0,pending
  let root,iframe,url,key,receive,readout,pick,move,cancel,selector,body
  function close(){
    if(!root)return
    cancel?.()
    window.removeEventListener('message',receive)
    root.remove()
    URL.revokeObjectURL(url)
    root=key=body=null
  }
  async function show({frame,record,lens},onMove){
    const {scope,region,packet,stage,light}=frame
    const choices=globalThis.mojuloFile.stages[scope].choices?.[region]??[]
    const next=choices[(choices.findIndex(x=>x.id===scope)+1)%choices.length]
    const send=data=>iframe.contentWindow.postMessage(data,'*')
    const matter=stage.matter
    const shared=matter&&globalThis.mojuloFile.stages[matter.base]?.body
    if(matter&&(!shared||shared.sha!==matter.sha))throw Error('Missing resident room')
    const relight=light.mode==='relight'&&body===matter?.sha&&!!body
    const fresh=!relight&&(key!==scope||light.mode==='initiate'||light.mode==='rebuild')
    if(fresh){
      const page=await unfold(shared??stage)
      close()
      root=document.createElement('section')
      const row=document.createElement('div')
      row.className='row'
      row.style.marginTop='12px'
      iframe=document.createElement('iframe')
      root.style.margin='14px 0'
      iframe.title='Resident stage'
      iframe.setAttribute('sandbox','allow-scripts allow-pointer-lock')
      iframe.style.cssText='display:block;width:100%;aspect-ratio:1120 / 780;border:0'
      pick=document.createElement('button')
      pick.textContent='Inspect pixel'
      pick.onclick=()=>{
        pending=++serial
        send({inspect:pending})
        readout.textContent='Click a surface to read its pixel and nearest named geometry.'
      }
      move=document.createElement('button')
      move.textContent='Move lamp'
      readout=document.createElement('p')
      readout.setAttribute('aria-live','polite')
      selector=document.createElement('select')
      selector.setAttribute('aria-label','Lighting')
      row.append(pick,move,selector)
      root.append(iframe,row,readout)
      canvas.after(root)
      url=URL.createObjectURL(new Blob([page.replace('</head>','<style>#wrap{width:100vw;height:100vh}</style></head>')],{type:'text/html'}))
    }
    selector.hidden=choices.length<3
    selector.replaceChildren(...choices.map(({lights,id},i)=>{
      const desc=lights.map(l=>(l.cast==='authored'?l.color:'Kit light')+' · '+l.at.join(', ')).join(' / ')
      return new Option((i+1)+' · '+desc,id,false,id===scope)
    }))
    selector.onchange=()=>{
      const choice=choices.find(c=>c.id===selector.value)
      selector.value=scope
      if(choice&&choice.id!==scope)onMove(scope,choice)
    }
    move.hidden=choices.length<2
    move.textContent=choices.length>2?'Next light':'Move lamp'
    move.onclick=()=>onMove(scope,next)
    pending=undefined
    delete root.dataset.pixel
    delete root.dataset.work
    root.dataset.mode=light.mode
    const lights=choices.find(x=>x.id===scope)?.lights??[]
    const lamps=lights.map(l=>l.at.join(', ')).join(' / ')
    const title=region+' · '+record.ref+' · '+scope.slice(7,19)+' · Lamp ('+lamps+')'
    readout.textContent=title+' · '+light.mode

    if(receive)window.removeEventListener('message',receive)
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{close();reject(Error('Stage did not start. Check WebGL 2 support.'))},90000)
      cancel=()=>clearTimeout(timer)
      let switchLayer=fresh&&matter?.index>0
      let adjust=fresh&&!!(packet.sample||lens.angle||lens.pitch)
      let animate=packet.sample&&(fresh||relight||light.mode==='motion')
      receive=({source,data})=>{
        if(source!==iframe.contentWindow||!data?.stage)return
        if(data.stage.failed){close();reject(Error('Stage update failed. Reopen the room.'));return}
        if(data.stage.ready){
          if(data.stage.motion){
            const result=data.stage.motion
            root.dataset.motion=JSON.stringify(result)
            readout.textContent=region+' · Turn '+record.tick+' · '+result.actors.map(a=>
              a.id+(a.action?' · '+a.action+' · '+a.ref:'')+' · '+['L','R'].filter(s=>a.feet[s].down).join('+')+' support').join('　')
            if(result.samples>1)readout.textContent+=' · '+result.samples+' poses · '+result.shared+' draws shared'
          }
          if(switchLayer){switchLayer=false;send({layer:matter.index});return}
          if(data.stage.work){
            const w=data.stage.work
            root.dataset.work=JSON.stringify(w)
            readout.textContent=title+' · '+w.retained+' surface buffers kept · '+(w.bytes/1024).toFixed(1)+' KiB marked for upload'
          }
          if(adjust){adjust=false;send({camera:packet.camera});return}
          if(animate){animate=false;send({motion:{...packet.sample,lights}});return}
          cancel()
          body=matter?.sha
          key=scope
          resolve()
        }
        const p=data.stage.pixel
        if(!p||!pending||data.stage.request!==pending)return
        pending=undefined
        const hit=packet.groups.includes(p.group)?p.group+' · face '+p.face+' · ('+p.point.map(v=>v.toFixed(3)).join(', ')+')':'No named surface'
        p.cca=locateStageHit(region,p,lights)
        const prop=packet.props?.find(v=>'stage:prop:'+v.id===p.group)
        if(prop&&p.cca&&packet.groups.includes(p.group)){
          const form=packet.forms.find(f=>f.id===prop.id)
          if(!form||form.group!==p.group||record.recipe!==scope||record.at!==region||
            !p.point.every((v,i)=>v>=form.min[i]-.001&&v<=form.max[i]+.001))return
          p.cca.prop={...prop,ref:record.ref,recipe:scope}
          p.owner={key:[region,record.ref,prop.id],revision:scope,turn:record.tick,
            form,resource:matter?.sha??stage.sha,layer:matter?.index??0,
            mode:light.mode,jobs:light.jobs}
        }
        const actor=packet.sample?.performer
        if(actor&&p.cca&&p.group==='actor:'+actor.role&&packet.groups.includes(p.group)){
          p.cca.performer={...actor,part:p.material,sample:packet.sample.index}
          p.owner={key:[region,actor.ref,p.material],revision:actor.source,turn:record.tick,
            resource:actor.resource,mode:light.mode,jobs:light.jobs}
        }
        root.dataset.pixel=JSON.stringify(p)
        readout.textContent=title+' · Pixel '+p.x+', '+p.y+' · RGBA '+p.rgba.join(' ')+' · '+hit+(p.cca?.prop?' · '+prop.kind+' / '+prop.finish:'')+(p.cca?' · CCA '+p.cca.cell.join(', '):'')
        if(p.owner)readout.textContent+=' · '+p.owner.key.join(' / ')+' · '+p.owner.jobs.join(' → ')
      }
      window.addEventListener('message',receive)
      if(fresh)iframe.src=url
      else if(light.mode==='preserve'){cancel();resolve()}
      else if(relight)send({layer:matter.index})
      else if(animate){animate=false;send({motion:{...packet.sample,lights}})}
      else send({camera:packet.camera})
    })
  }
  return {show,close}
}
