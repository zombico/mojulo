// The owner supplies a finite set of operations. No caller-provided path is
// evaluated. A proposal changes one input, and predicts the stored recipe.
import { isDeepStrictEqual as equal } from 'node:util';

export const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export const only=(value,keys)=>record(value)&&Object.keys(value).every(k=>keys.includes(k));

function container(root,path){
  let item=root;
  for(const key of path.slice(0,-1)){
    if(!Object.hasOwn(item,key))throw Error('Missing source field.');
    item=item[key];
  }
  return item;
}

export function availableChanges(operations){
  return Object.fromEntries(Object.entries(operations).map(([name,op])=>[name,op.accepts]));
}

export function planDifference(recipe,operations,change){
  if(!record(change)||Object.keys(change).length!==1)throw Error('Choose exactly one change.');
  const [name]=Object.keys(change);
  if(!Object.hasOwn(operations,name))throw Error('Unavailable change. Inspect work with read:"changes".');
  const op=operations[name];
  const {path,value,forecast}=op.resolve(change[name]);
  const proposed=structuredClone(recipe);
  const target=container(proposed,path);
  const leaf=path.at(-1);
  if(typeof leaf!=='string'||Object.hasOwn(Object.prototype,leaf))throw Error('Invalid change field.');
  const prior=target[leaf];
  target[leaf]=structuredClone(value);
  // Some transient commands (e.g. controller runs) produce a different
  // stored field. Predict it with the owner's pure controller before export.
  const expected=op.project?op.project(structuredClone(proposed)):proposed;
  const output=op.output??path;
  const control=structuredClone(recipe);
  const key=output.at(-1);
  const predicted=container(expected,output);
  if(!Object.hasOwn(predicted,key))throw Error('Missing expected output.');
  container(control,output)[key]=predicted[key];
  if(!equal(control,expected))throw Error('Proposed change crossed its field boundary.');
  const preview={operation:name,input:path.join('.'),writes:output.join('.'),
    before:prior,after:Array.isArray(value)&&value.length>12?{items:value.length}:value,
    preserve:'Every other stored recipe field.',...forecast};
  return {preview,request:structuredClone(proposed),
    verify(actual){
      if(!equal(actual,expected))throw Error('Result differed from the proposed recipe. No new reference issued.');
    }};
}

// The exact object previewed must also be accepted as a direct operation.
export function requestedChange(work,operations){
  const {from,...rest}=work;
  if(only(rest,['read'])&&rest.read==='changes')
    return {reply:{ok:true,from,changes:availableChanges(operations),
      use:'Send work:{from,preview:{...one change}} to check it without saving. Send work:{from,...one change} to execute.'}};
  const preview=Object.hasOwn(rest,'preview');
  if(preview&&!only(rest,['preview']))throw Error('Use preview on its own with from.');
  return {preview,change:preview?rest.preview:rest};
}
