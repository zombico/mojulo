// Development-only static analysis. Parse the installed functions as data.
// Tests supply evidence of intended use, never proof of a successful run.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const [source,input,out]=process.argv.slice(2).map(p=>resolve(p));
const {parseSync}=createRequire(join(source,'package.json'))('rolldown/utils');
const read=path=>readFileSync(path,'utf8');
const {study}=JSON.parse(read(input));
const data={mentions:[],guards:[],returns:[],calls:[],expects:[],edges:[],files:0,parsed:0};
function parse(code,file){
  const {program,errors}=parseSync(file,code);
  assert(!errors.length,file+' '+errors[0]?.message);
  return program;
}
const key=n=>n&&!n.computed?(n.key??n.property)?.name:null;
const props=n=>n?.type==='ObjectExpression'?n.properties.filter(p=>p.type==='Property'&&key(p)):[];
const unwrap=n=>n?.type==='ChainExpression'?n.expression:n;
const bare=n=>n?.type==='AwaitExpression'?n.argument:n;
const line=(text,i)=>text.slice(0,i).split('\n').length;
function walk(n,see){
  if(!n||typeof n!=='object')return;
  if(Array.isArray(n)){for(const child of n)walk(child,see);return}
  if(!n.type||see(n)===false)return;
  for(const child of Object.values(n))if(child&&typeof child==='object')walk(child,see);
}
const fn=n=>/Function(Expression|Declaration)$/.test(n.type);
const names=new Map();
for(const {face,id,body} of study){
  const owner=face.name;
  if(id&&id!=='handler'){
    assert(!names.has(id));
    names.set(id,{owner,body});
  }
}
for(const {face,body} of study){
  const owner=face.name;
  const src='('+body+')';
  let handler=parse(src,'live.js').body[0].expression;
  if(handler.type==='ParenthesizedExpression')handler=handler.expression;
  const param=handler.params[0]?.name;
  const branches=[];
  walk(handler.body,n=>{
    if(fn(n))return false;
    // Name matches alone are review leads. An alias, helper or nested call
    // could be missed, or the same identifier could be bound to another value.
    if(n.type==='CallExpression'&&names.has(n.callee.name)){
      const target=names.get(n.callee.name).owner;
      if(owner!==target)data.mentions.push({owner,target,line:line(src,n.start),symbol:n.callee.name});
    }
    if(n.type==='IfStatement'){
      for(const [side,block] of [['then',n.consequent],['else',n.alternate]]){
        if(block)branches.push({side,start:block.start,end:block.end,test:src.slice(n.test.start,n.test.end)});
      }
      const first=n.consequent.body?.[0]??n.consequent;
      if(first.type!=='ThrowStatement')return;
      const fields=new Set();
      walk(n.test,v=>{
        if(fn(v))return false;
        if(param&&v.type==='MemberExpression'&&v.object.name===param&&
           Object.hasOwn(face.inputSchema.properties,key(v)))fields.add(key(v));
      });
      data.guards.push({owner,line:line(src,n.start),fields:[...fields],
        enclosing:branches.filter(b=>b.start<=n.start&&n.end<=b.end).map(({side,test})=>({side,test})),
        condition:src.slice(n.test.start,n.test.end),reject:src.slice(first.start,first.end)});
    }
    if(n.type==='ReturnStatement'){
      for(const p of props(n.argument))data.returns.push({owner,line:line(src,p.start),field:key(p)});
    }
  });
}
// Resolve only named imports whose source file contains the installed handler
// verbatim. Do not guess through wrappers, barrels, dynamic imports or mocks.
function matchingImports(file,tree){
  const bindings=new Map();
  for(const item of tree.body){
    if(item.type!=='ImportDeclaration')continue;
    const path=item.source.value;
    const here=path.startsWith('@/')?join(source,path.slice(2)):resolve(dirname(file),path);
    for(const spec of item.specifiers){
      const tool=names.get(spec.imported?.name);
      if(!tool)continue;
      const target=[here,here+'.js',here+'.mjs',join(here,'index.js')].find(f=>/\.m?js$/.test(f)&&existsSync(f));
      if(target&&target.startsWith(source+'/lib/')&&read(target).includes(tool.body))
        bindings.set(spec.local.name,tool.owner);
    }
  }
  return bindings;
}
function analyse(code,path,tree,bindings){
  // Mark negative examples by the surrounding expect(call).rejects chain.
  // Other calls are unclassified, even if the fixture name sounds positive.
  const negative=new Set();
  walk(tree,n=>{
    if(n.type==='MemberExpression'&&key(n)==='rejects'&&n.object.callee?.name==='expect')
      negative.add(n.object.arguments[0]);
  });
  const selectors=n=>Object.fromEntries(props(n.arguments[0])
    .filter(p=>['id','op','format','action','kind'].includes(key(p))&&typeof p.value.value==='string')
    .map(p=>[key(p),p.value.value]));
  const loc=n=>({path,line:line(code,n.start)});
  const owner=n=>n?.type==='CallExpression'&&bindings.get(n.callee.name);
  const prop=(obj,values)=>{
    const n=unwrap(obj);
    if(n?.type!=='MemberExpression'||!key(n)||!values.has(n.object.name))return;
    return {owner:values.get(n.object.name).owner,field:key(n)};
  };
  walk(tree,node=>{
    if(owner(node))data.calls.push({...loc(node),owner:owner(node),keys:props(node.arguments[0]).map(key)});
    if(node.type!=='BlockStatement')return;
    // Require prior const and later use in the same block. Ignore nested
    // blocks and functions so that a reused variable name cannot join tests.
    const values=new Map();
    for(const stmt of node.body){
      walk(stmt,n=>{
        if(fn(n)||n.type==='BlockStatement')return false;
        if(n.type!=='CallExpression')return;
        if(n.callee.name==='expect'){
          const got=prop(n.arguments[0],values);
          if(got)data.expects.push({...loc(n),...got});
        }
        if(!owner(n))return;
        for(const p of props(n.arguments[0])){
          const got=prop(p.value,values);
          if(got){
            const producer=values.get(unwrap(p.value).object.name).call;
            data.edges.push({...loc(n),...got,target:owner(n),input:key(p),producerLine:loc(producer).line,
              sourceOptions:selectors(producer),targetOptions:selectors(n),rejects:negative.has(n)});
          }
        }
      });
      if(stmt.type==='VariableDeclaration'&&stmt.kind==='const'){
        for(const {id,init} of stmt.declarations){
          const tool=owner(bare(init));
          if(tool&&id.type==='Identifier'&&init.type==='AwaitExpression')values.set(id.name,{owner:tool,call:bare(init)});
        }
      }
    }
  });
}
const pattern=new RegExp('\\b('+[...names.keys()].join('|')+')\\b');
const files=execFileSync('git',['ls-files','-z','--','lib/*.test.js'],{cwd:source,encoding:'utf8'}).split('\0').filter(Boolean);
for(const path of files){
  data.files++;
  const file=join(source,path),code=read(file);
  if(!pattern.test(code))continue;
  const tree=parse(code,file);
  const bindings=matchingImports(file,tree);
  if(!bindings.size)continue;
  data.parsed++;
  analyse(code,path,tree,bindings);
}
writeFileSync(out,JSON.stringify(data));
console.log(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length??v])));
