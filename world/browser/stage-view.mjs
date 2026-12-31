// The generated stage runs in its own opaque origin. Only camera messages and
// surface observations cross the boundary. The parent owns world edits.
function bridge(){
  const send=stage=>parent.postMessage({stage},'*')
  let picking=false
  window.addEventListener('message',({source,data})=>{
    if(source!==parent)return
    const {camera:pose,inspect}=data??{}
    if(inspect!==undefined)picking=inspect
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
    picking=false
    event.stopImmediatePropagation()
    event.preventDefault()
    const r=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height
    const x=Math.floor((event.clientX-r.left)*w/r.width),y=Math.floor((event.clientY-r.top)*h/r.height)
    const ray=new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((x+.5)*2/w-1,1-(y+.5)*2/h),camera)
    const hit=ray.intersectObjects(scene.children,true).find(({object:o})=>
      o.visible&&o.userData.g&&o.material.visible&&o.material.opacity>0)
    renderer.render(scene,camera)
    const gl=renderer.getContext(),rgba=new Uint8Array(4)
    gl.readPixels(x,h-y-1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    send({pixel:{x,y,rgba:[...rgba],group:hit?.object.userData.g,face:hit?.faceIndex,point:hit?.point.toArray()}})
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

export function stageScreen(canvas){
  let root,iframe,url,key,receive,readout,pick,move,cancel
  function close(){
    if(!root)return
    cancel?.()
    window.removeEventListener('message',receive)
    root.remove()
    URL.revokeObjectURL(url)
    root=key=null
  }
  async function show({frame,record,lens},onMove){
    const {scope,region,packet,stage,light}=frame
    const choices=globalThis.mojuloFile.stages[scope].choices?.[region]??[]
    const next=choices[(choices.findIndex(x=>x.id===scope)+1)%choices.length]
    const send=data=>iframe.contentWindow.postMessage(data,'*')
    const fresh=key!==scope||light.mode==='initiate'||light.mode==='rebuild'
    if(fresh){
      const page=await unfold(stage)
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
        send({inspect:true})
        readout.textContent='Click a surface to read its pixel and nearest named geometry.'
      }
      move=document.createElement('button')
      move.textContent='Move lamp'
      readout=document.createElement('p')
      readout.setAttribute('aria-live','polite')
      row.append(pick,move)
      root.append(iframe,row,readout)
      canvas.after(root)
      url=URL.createObjectURL(new Blob([page.replace('</head>','<style>#wrap{width:100vw;height:100vh}</style></head>')],{type:'text/html'}))
    }
    move.hidden=choices.length<2
    move.onclick=()=>onMove(scope,next)
    delete root.dataset.pixel
    root.dataset.mode=light.mode
    const lamps=choices.find(x=>x.id===scope)?.lights.map(l=>l.at.join(', ')).join(' / ')
    const title=region+' · '+record.ref+' · '+scope.slice(7,19)+' · Lamp ('+lamps+')'
    readout.textContent=title+' · '+light.mode
    if(!fresh&&light.mode==='preserve')return
    if(receive)window.removeEventListener('message',receive)
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{close();reject(Error('Stage did not start. Check WebGL 2 support.'))},90000)
      cancel=()=>clearTimeout(timer)
      let adjust=fresh&&!!(lens.angle||lens.pitch)
      receive=({source,data})=>{
        if(source!==iframe.contentWindow||!data?.stage)return
        if(data.stage.ready){
          if(adjust){adjust=false;send({camera:packet.camera});return}
          cancel()
          key=scope
          resolve()
        }
        const p=data.stage.pixel
        if(!p)return
        const hit=packet.groups.includes(p.group)?p.group+' · face '+p.face+' · ('+p.point.map(v=>v.toFixed(3)).join(', ')+')':'No named surface'
        root.dataset.pixel=JSON.stringify(p)
        readout.textContent=title+' · Pixel '+p.x+', '+p.y+' · RGBA '+p.rgba.join(' ')+' · '+hit
      }
      window.addEventListener('message',receive)
      if(fresh)iframe.src=url
      else send({camera:packet.camera})
    })
  }
  return {show,close}
}
