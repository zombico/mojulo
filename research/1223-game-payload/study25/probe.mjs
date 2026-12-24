import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
let paths=JSON.parse(read('paths.json')),config=JSON.parse(read('config.json')),out=[]
for(let e of [...paths,{name:'reference',wins:['012213']}]){
 let cfg=config[e.name];if(!cfg)continue
 let src=e.name==='reference',api=Function(read(src?'reference.js':e.name+'/game.js')+';return {step,view,'+(src?'world':'game')+'}')()
 let site=src?api.world(30):JSON.parse(read(e.name+'/site.json')),g=src?site:api.game(site)
 let x=cfg.x,key=cfg.key,summary={name:e.name,wins:e.wins.length,examples:[],matching:0,changed:0,chain:0},good
 function run(p,cut=-1){
 let s=g.start,trace=[s]
 for(let [j,a] of Array.from(p,Number).entries()){
 if(s.result!=='play')break
 if(j===cut)s={...s,[key]:0}
 s=api.step(site,s,a)
 trace.push(s)
 }
 return trace
 }
 for(let p of e.wins){
 let t=run(p),changed=key&&t.at(-2)[key]>0&&run(p,p.length-1).at(-1).result!=='win'
 let added=0,kept=false,matched=false
 for(let j=1;j<t.length;j++){
 let a=t[j-1],b=t[j],dx=(b[x]-a[x])*(cfg.sign||1)
 if(dx>0&&b[key]>a[key])added++
 if(dx<0&&added>0&&b[key]===a[key]&&a[key]>0)kept=true
 }
 let list=t.map(s=>[(s[x]??0)+(cfg.offset||0),s[key]])
 let rows=[[3,1],[5,3],[4,3],[3,3],[5,5]]
 matched=JSON.stringify(list).includes(JSON.stringify(rows).slice(1,-1))
 if(matched)summary.matching++
 if(changed)summary.changed++
 if(changed&&added>=2&&kept){
 summary.chain++
 if(!good||matched)good=p
 if(summary.examples.length<4)summary.examples.push([p,list])
 }
 }
 let tape=cfg.tape||good||e.wins[0],trace=run(tape),cut=cfg.cut??(key&&trace.at(-2)[key]>0&&run(tape,tape.length-1).at(-1).result!=='win'?tape.length-1:null)
 if(cut!==null&&run(tape,cut).at(-1).result==='win')throw Error(e.name)
 console.log(e.name,summary.wins,summary.chain,summary.changed,summary.matching,tape,cut,JSON.stringify(trace.map(s=>[s[x],s[key]])))
 let cuts=trace.slice(0,-1).map((s,k)=>s[key]>0?run(tape,k).at(-1).result:null)
 out.push({...cfg,cuts,tape,cut,trace,altered:cut===null?null:run(tape,cut),summary})
}
fs.writeFileSync('results.json',JSON.stringify(out))
