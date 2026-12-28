function install(commands,cap=24){
 const parts=[],acts=[],notes=[],reject=[],tokens=new Set(['pulse'])
 const names=['eye','left','right','west','east','crown','muzzle']
 const shapes=['box','ring','disk','diamond','rod','fin','lamp','halo']
 const valid=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,23}$/.test(s)
 for(let i=0;i<commands.length;i++){
  const row=commands[i]
  if(!Array.isArray(row)||i>=cap){reject.push(i);continue}
  const [op,id,from,to,fx,...v]=row
  if(op==='act'&&row.length===5&&typeof id==='string'&&id.length<=64&&id.length&&tokens.has(from)&&valid(to)&&!tokens.has(to)&&['cool','charge','brake','none'].includes(fx)){
   tokens.add(to);acts.push({id,from,to,fx,i})
  }else if(op==='note'&&row.length===2&&typeof id==='string'&&id.length<=200)notes.push(id)
  else if(op==='part'&&typeof id==='string'&&tokens.has(id.replace(/^\+/,''))&&id.replace(/^\+/,'')!=='pulse'&&names.includes(from)&&shapes.includes(to)&&typeof fx==='string'&&/^[a-fA-F0-9]{6}$/.test(fx)&&v.length===7&&v.every(Number.isFinite)&&v.slice(0,3).every(n=>Math.abs(n)<=6)&&v.slice(3,6).every(n=>n>=.04&&n<=4))parts.push({when:id,anchor:from,shape:to,colour:fx,v,i})
  else reject.push(i)
 }
 return {parts,acts,notes,reject}
}
function playCold(book,path,event=true){
 const spent=[],claims=[],indices=[]
 let token=event?'pulse':null
 for(const dest of path){
  let a=book.acts.find(x=>x.from===token&&x.to===dest)
  if(!a||claims.includes(a.fx))return null
  spent.push(token);token=a.to;indices.push(a.i)
  if(a.fx!=='none')claims.push(a.fx)
 }
 const solids=book.parts.filter(p=>p.when===token||p.when[0]==='+'&&[...spent,token].includes(p.when.slice(1)))
 return {token,spent,claims,indices,solids}
}
function applyClaims(s,claims){
 for(const c of claims){
  if(c==='brake'){s.v.x=0;s.v.z=0}
  if(c==='cool'){s.heat=0;s.over=0}
  if(c==='charge')s.boost=1
 }
}
if(typeof module!=='undefined')module.exports={install,playCold,applyClaims}
