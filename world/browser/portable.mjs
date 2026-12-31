import {bakeLight} from '../crossing.mjs'
// Only the trusted build supplies code. Save data is always parsed as JSON.
export function standalone(bundle,checkpoint){
  if(!checkpoint.bell){
    const modules={...bundle.modules}
    modules['world/browser/mesh.mjs']="throw Error('Bellwater is absent from this constitution')"
    bundle={...bundle,modules}
  }
  const id='play-'+crypto.randomUUID().replaceAll('-','')
  const gems=bakeLight(checkpoint.definition)
  const payload=JSON.stringify({id,bundle,checkpoint,gems}).replaceAll('<','\\u003c')
  async function boot(){
    const {id,bundle,checkpoint,gems}=JSON.parse(document.getElementById('payload').textContent)
    const urls=new Map()
    function moduleURL(name){
      if(urls.has(name))return urls.get(name)
      const source=bundle.modules[name]
      if(!source)throw Error('Missing embedded module '+name)
      const code=source.replace(/@embedded\/([\w./-]+)/g,(_,dep)=>moduleURL(dep))
      const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
      urls.set(name,url)
      return url
    }
    const {standalone}=await import(moduleURL('world/browser/portable.mjs'))
    globalThis.mojuloFile={id,checkpoint,gems,stages:bundle.stages,save:next=>standalone(bundle,next)}
    await import(moduleURL('world/browser/client.mjs'))
  }
  const policy=bundle.stages?
    "default-src 'none'; script-src 'unsafe-inline' blob: data:; frame-src blob:; img-src data: blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'":
    "default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
  return bundle.shell.replace('<meta charset="utf-8">',m=>m+'<meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace('<!--entry-->',()=>'<scr'+'ipt type="application/json" id="payload">'+payload+'</scr'+'ipt>'+
      '<scr'+'ipt type="module">await ('+boot.toString()+')().catch(e=>document.getElementById("status").textContent=e.message)</scr'+'ipt>')
}
