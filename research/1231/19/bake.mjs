// Last Rotation, study 19. Consume the trusted single-level Studio export from 18.
// Keep the event reducer and renderer intact. Refuse a different export format.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {hash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const digest=x=>hash('sha256',x)
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const size=x=>Buffer.byteLength(x)
function one(s,token,replacement){
  const pieces=s.split(token)
  assert.equal(pieces.length,2,'Unexpected number of matches for '+token.slice(0,32))
  return pieces[0]+replacement+pieces[1]
}
function literal(source,name,change){
  const tag='const '+name+' = '
  const text=source.slice(source.indexOf(tag)+tag.length).split(';\n')[0]
  const value=JSON.parse(text)
  change(value)
  return one(source,tag+text,tag+json(value))
}
// Optional authoring policy. Use a fresh counter per attempt. Inventory may
// include prior rewards, so it cannot establish collection during this run.
export function requirePickups(events,hud,{item,minimum}){
  const guards=events.reactions.filter(r=>r.type==='goal:reached')
  const pickups=events.reactions.filter(r=>r.type==='pickup:'+item)
  assert.equal(guards.length,1)
  const [exit]=guards
  assert(exit.on==='enter'&&exit.do==='emit'&&!exit.if)
  assert(Number.isInteger(minimum)&&minimum>0&&minimum<=pickups.length)
  const key='run:'+item
  assert(!Object.hasOwn(events.vars,key))
  events.vars[key]=0
  for(const r of pickups){
    assert(r.on==='enter'&&r.do==='emit'&&r.if?.field==='on'&&r.if.eq===true)
    const index=events.reactions.indexOf(r)
    events.reactions.splice(index,0,{on:r.on,match:r.match,if:r.if,do:'inc',var:key,by:1})
  }
  exit.if={var:key,gte:minimum}
  const label='Need '+minimum+' · Apples'
  const readout=hud.find(w=>w.var==='held:bag:'+item)
  assert(readout)
  Object.assign(readout,{label,var:key})
  const legend=hud.find(w=>w.kind==='legend')
  legend.text='Collect '+minimum+' glowing pickups, then reach the flag · W / S walk · A / D turn · I bag'
  events.hud=[{...events.hud[0],text:legend.text},{var:key,label}]
}
// This is a closed player, with no live authoring, spawns or weapon changes.
// Only used after pinning ALL source bytes, including the recipe.
function specialize(stage,recipe){
  assert.equal(recipe.entities.length,1)
  const [player]=recipe.entities
  assert(player.pilotable&&player.rule.type==='walk'&&player.body.type==='none')
  assert(recipe.camera.rule==='follow'&&recipe.camera.target===player.id)
  assert.deepEqual(recipe.game.mechanics.map(m=>m.kind),['collect','bag','reach-exit'])
  const start=stage.indexOf('\nfunction buildCore(E) {')
  const stop=stage.indexOf(',\nfunction buildRulesPlatform(E) {',start)
  const end=stage.indexOf('\n]);\nconst __world = __CW.createWorld',stop)
  assert(start>0&&stop>start&&end>stop)
  const names=s=>[...s.matchAll(/^function build(\w+)\(E\) \{/gm)].map(x=>x[1])
  const kept=names(stage.slice(start,stop)),removed=names(stage.slice(stop,end))
  assert.deepEqual(kept,['Core','Gait','RulesBasic'])
  assert.equal(removed.length,17)
  let output=stage.slice(0,stop)+stage.slice(end)
  output=one(output,'cast: (ops) => __CW.castOps(__world, ops), facts: (prev) => __CW.castFacts(__world, prev), ','')
  return {output,cut:{kept,removed,bytes:size(stage)-size(output)}}
}
export function bake(folder,out,policy=null,lean=false){
  const files=JSON.parse(readFileSync(new URL('../18/results.json',import.meta.url))).files.game
  const read=path=>{
    const bytes=readFileSync(join(folder,path))
    assert.equal(digest(bytes),files['sk_xy9v1r6eu8-game/'+path],'Unexpected input '+path)
    return bytes.toString()
  }
  let shell=read('game.html')
  const configText=shell.split('})({"revision":')[1].split(', K);')[0]
  const original='{"revision":'+configText
  const cfg=JSON.parse(original)
  assert(cfg.preload&&cfg.levels.length===1&&cfg.warm[0]===cfg.levels[0].src)
  let stage=read(cfg.warm[0])
  // Let shorter laptop windows see the ground and the bottom legend.
  stage=one(stage,'height:780px;max-width:100%;aspect-ratio:', 'height:min(780px,100dvh);max-width:100%;aspect-ratio:')
  const banks={}
  for(const path of cfg.warm.slice(1)){
    assert(/^assets\/(figures|geometry)\/[\w-]+\.json$/.test(path))
    banks['../'+path]=JSON.parse(read(path))
  }
  const loader=stage.slice(stage.indexOf('const __mojGet ='),stage.indexOf("import * as THREE from 'three'"))
  assert.deepEqual(Object.keys(banks),Object.keys(JSON.parse(loader.split('const T = ')[1].split(', total =')[0])))
  const data='<script type="application/json" id="banks">'+json(banks)+'</script>'
  stage=one(stage,'<script type="module">',data+'\n<script type="module">')
  stage=one(stage,loader,`const banks=JSON.parse(document.getElementById('banks').textContent)
document.getElementById('banks').remove()
const __mojGet=async u=>{
  if(!Object.hasOwn(banks,u))throw Error('Missing baked resource '+u)
  return banks[u]
}
`)
  const parent=cfg.revision
  const recipe=JSON.parse(read('recipe/'+cfg.levels[0].ref+'.json'))
  let cut
  if(lean){
    assert(policy)
    const slim=specialize(stage,recipe)
    stage=slim.output
    cut=slim.cut
  }
  if(policy){
    assert.equal(policy.item,'apple')
    let hud
    stage=literal(stage,'__HUD',v=>{hud=v})
    stage=literal(stage,'EVENTS',v=>requirePickups(v,hud,policy))
    stage=literal(stage,'__HUD',v=>v.splice(0,v.length,...hud))
    cfg.revision=digest(json({parent,policy,stage:digest(stage)}))
  }
  // Compress the whole ready-to-load level, including its inline import map.
  const packed=gzipSync(stage,{level:9})
  const boot=`(async function(){
    const bytes=Uint8Array.from(atob('${packed.toString('base64')}'),c=>c.charCodeAt(0))
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const levelURL=URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:'text/html'}))
    return levelURL
  })()`
  cfg.levels[0].src='__SINGLE_LEVEL_URL__'
  cfg.warm=['__SINGLE_LEVEL_URL__']
  shell=one(shell,original,json(cfg).replaceAll('"__SINGLE_LEVEL_URL__"','levelURL'))
  if(policy)shell=shell.replaceAll(parent,cfg.revision)
  const meta={parent,revision:cfg.revision,policy,stage:digest(stage)}
  shell=one(shell,'<script>','<script type="application/json" id="bake">'+json(meta)+'</script>\n<script>\n'+boot+'.then(function(levelURL){\n')
  shell=one(shell,', K);\n</script>',`, K);
}).catch(e=>{document.body.textContent='Cannot open the local level. '+e.message})
</script>`)
  writeFileSync(out,shell)
  return {...meta,cut,packed:packed.length,expanded:size(stage),bytes:size(shell),sha256:digest(shell)}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [folder,out]=process.argv.slice(2)
  mkdirSync(out,{recursive:true})
  const proof={control:bake(folder,join(out,'Control.html')),
    gated:bake(folder,join(out,'Orchard-Night.html'),{item:'apple',minimum:3}),
    lean:bake(folder,join(out,'Orchard-Lite.html'),{item:'apple',minimum:3},true)}
  writeFileSync(join(out,'bake.json'),JSON.stringify(proof,null,2)+'\n')
  console.log(proof)
}
