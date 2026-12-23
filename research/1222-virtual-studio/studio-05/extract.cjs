const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
let results={}
const mode=process.argv[2]||'anonymous'
for(const id of fs.readdirSync('games').sort()){
 const src=fs.readFileSync('games/'+id+'/game.js','utf8')
 const {start,view,act}=vm.runInNewContext(src+';({start,view,act})',{})
 let a=new Map(),z=new Map()
 function token(m,key){if(!m.has(key))m.set(key,m.size);return m.get(key)}
 function walk(s,d){
  let v=view(s)
  assert(d<=7)
  if(v.end){assert(v.actions.length===0&&d>=4);return token(z,mode==='ending'?v.end+'\n'+v.text:v.end)}
  assert(v.actions.length>=2&&v.actions.length<=4)
  return v.actions.map((name,j)=>[token(a,mode==='numbers'?name.replace(/\d+/g,'#'):mode==='stem'?name.split(' · ')[0]:name),walk(act(structuredClone(s),j),d+1)])
 }
 results[id]=walk(start(),0)
}
fs.writeFileSync(mode+'.json',JSON.stringify(results))
