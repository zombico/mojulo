const fs=require('fs'),vm=require('vm'),assert=require('assert')
const dir=process.argv[2],src=fs.readFileSync(dir+'/game.js','utf8')
const {start,act,view}=vm.runInNewContext(src+';({start,act,view})',{}, {timeout:2000})
let paths=0,nodes=0,ends={},depth={},art=new Set(),bad=new Set()
function step(s,i){return act(JSON.parse(JSON.stringify(s)),i)}
function walk(s,n){
 assert(n<=7)
 const v=view(s);nodes++
 assert(v.svg.includes('<svg')&&v.svg.includes('960 540')&&v.text&&typeof v.text==='string')
 assert(!/<script|onload=|\sonclick=|foreignObject|<image\b/i.test(v.svg))
 if(!art.has(v.svg)){art.add(v.svg)}
 if(v.end){assert(!v.actions.length);paths++;ends[v.end]=(ends[v.end]||0)+1;depth[n]=(depth[n]||0)+1;return}
 assert(v.actions.length>=2&&v.actions.length<=4)
 for(let j=0;j<v.actions.length;j++)walk(step(s,j),n+1)
}
walk(start(),0)
const log=[]
for(const j of [0,1]){
 let s=start()
 log.push(j?'Last option each turn':'First option each turn')
 for(let n=0;n<=7;n++){
 const v=view(s)
 if(!j&&[0,2].includes(n))fs.writeFileSync(dir+'/frame'+n+'.svg',v.svg)
 log.push([v.text,v.end||v.actions.join(' / ')].join('\n'))
 if(v.end)break
 s=step(s,j?v.actions.length-1:0)
 }
}
fs.writeFileSync(dir+'/walk.txt',log.join('\n\n'))
const q={paths,nodes,distinctImages:art.size,depth,ends}
fs.writeFileSync(dir+'/audit.json',JSON.stringify(q,null,2))
if(process.env.XML){fs.writeFileSync(dir+"/images.tmp",Array.from(art,s=>JSON.stringify(s)).join("\n"))}
console.log(dir,paths,nodes,art.size,depth,Object.keys(ends).length)
