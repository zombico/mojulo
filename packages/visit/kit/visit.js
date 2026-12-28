/* Mojulo Visit • experimental browser primitive for 4.0. Apache-2.0.
   A game owns its simulation. This module transports one declared instant. */
(() => {
 'use strict';
 if (window.MojuloVisit) throw Error('Mojulo Visit is already loaded');
 const tag=document.currentScript, root=document.documentElement.cloneNode(true);
 const slot='mojulo-visit-data', kind='mojulo.visit/1';
 const saved=document.getElementById(slot).textContent.trim();
 let adapter, count=0;
 const check=(ok,why)=>{if(!ok)throw new Error('Mojulo Visit · '+why)};
 function copy(v){
  const stack=new Set();
  function inspect(x){
   if(x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x))return;
   check(typeof x==='object'&&!stack.has(x),'expected finite JSON, no cycles or missing values');
   const proto=Object.getPrototypeOf(x);
   check(Array.isArray(x)||proto===Object.prototype||proto===null,'encode special objects first');
   stack.add(x);
   for(const y of Array.isArray(x)?x:Object.values(x))inspect(y);
   stack.delete(x);
  }
  inspect(v);
  return JSON.parse(JSON.stringify(v));
 }
 function valid(v){
  check(v&&typeof v==='object'&&Number.isFinite(v.clock)&&v.clock>=0,'expected numeric clock');
  check(v.rules&&typeof v.rules==='object'&&!Array.isArray(v.rules),'expected rules object');
  check(v.state!==undefined,'missing state');
  return v;
 }
 function snapshot(){
  check(adapter,'register first');
  return valid(copy(adapter.capture()));
 }
 function exportHTML(){
  check(adapter,'register first');
  adapter.pause();
  const data={kind,game:adapter.id,version:adapter.version,generation:count+1,visit:snapshot()};
  const source=root.cloneNode(true);
  source.querySelector('#'+slot).textContent=JSON.stringify(data).replaceAll('<','\\u003c');
  const final=source.querySelector('#mojulo-visit-code');
  let last=final;
  for(const el of document.scripts){
   if(!(tag.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))continue;
   check(!el.hasAttribute('src'),'inline scripts before packing');
   const next=el.cloneNode(true);last.after(next);last=next;
  }
  check(last!==final,'missing game code');
  return '<!doctype html>\n'+source.outerHTML;
 }
 function download(){
  const page=exportHTML(), url=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download=adapter.id+'-visit-'+(count+1)+'.html';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),15000);
 }
 function register(a){
  check(!adapter,'one registration per game');
  check(a&&typeof a.id==='string'&&/^[a-z0-9_-]+$/i.test(a.id)&&Number.isSafeInteger(a.version)&&a.version>=1,'expected game id and positive integer version');
  for(const k of ['pause','capture','restore'])check(typeof a[k]==='function','supply '+k+'()');
  adapter=a;
  if(saved){
   const x=JSON.parse(saved);
   check(x.kind===kind&&x.game===a.id,'wrong game or format');
   check(x.version===a.version,'save version differs');
   check(Number.isSafeInteger(x.generation)&&x.generation>0,'invalid generation');
   a.restore(valid(copy(x.visit)));a.pause();count=x.generation;
  }
  let button=document.getElementById('handoff');
  if(!button){
   button=document.createElement('button');button.id='handoff';button.type='button';
   button.textContent='Save visit';
   button.style.cssText='position:fixed;inset:auto 10px 10px auto;display:block;z-index:2147483646;pointer-events:auto;padding:8px 12px;border-radius:6px;border:1px solid #143338;background:#fff7d8;color:#143338;font:700 14px system-ui;cursor:pointer';
   document.body.append(button);
  }
  button.addEventListener('click',e=>{
   e.stopPropagation();
   try{download()}catch(err){button.textContent='Save failed';button.title=err.message;console.error(err)}
  });
  return !!saved;
 }
 window.MojuloVisit=Object.freeze({register,snapshot,exportHTML,download,get generation(){return count}});
})();
