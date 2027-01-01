// Trace operands by identity, even when many inputs happen to have the same value.
const tags=new WeakMap()
function scalar(value,paths,log){
  const x={toJSON:()=>value,[Symbol.toPrimitive](){log.opaque=true;return value}}
  tags.set(x,{value,paths,log})
  return x
}
export function recorder(){
  const log={ops:[],opaque:false}
  function read(path,value){
    return Number.isFinite(value)?scalar(value,[path],log):value
  }
  function graph(candidates){
    if(log.opaque||!log.ops.length)return
    const used=new Set(log.ops.flatMap(o=>o.paths))
    const nodes=[...candidates].filter(([k])=>used.has(k)).map(([path,v])=>({path,...v}))
    if(nodes.length!==used.size)return
    return {nodes,ops:log.ops}
  }
  return {read,graph}
}
const operations={
  '+':(x,y)=>x+y,'-':(x,y)=>x-y,'/':(x,y)=>x/y,'*':(x,y)=>x*y,
  '>':(x,y)=>x>y,'<':(x,y)=>x<y,'>=':(x,y)=>x>=y,'<=':(x,y)=>x<=y,
  '===':(x,y)=>x===y,'!==':(x,y)=>x!==y,
  'Math.max':Math.max,'Math.min':Math.min,'Number.isFinite':Number.isFinite,
  'Number.isInteger':Number.isInteger
}
export function measure(op,...args){
  const branch=op.startsWith("?")
  if(branch)op=op.slice(1)
  const inputs=args.map(x=>tags.get(x))
  const log=inputs.find(Boolean)?.log
  if(!log)return operations[op](...args)
  if(branch)log.opaque=true
  const value=operations[op](...args.map((x,i)=>inputs[i]?.value??x))
  const paths=[...new Set(inputs.flatMap(x=>x?.paths??[]))]
  // A reduction depends on all contenders, even those that lost this time.
  log.ops.push({op,paths,...(typeof value==='boolean'?{outcome:value}:{})})
  return typeof value==='number'?scalar(value,paths,log):value
}
