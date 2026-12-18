import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {connectLevel} from './session.js';

it('exports all four directed quick channels through the CLI loader',()=>{
 execFileSync(process.execPath,['scripts/check-arena-production.mjs'],{timeout:90000,stdio:'pipe'});
},100000);

it('accepts the parent init and reports the primary outcome once',async()=>{
 const win=new EventTarget(),sent=[];
 win.parent={postMessage:m=>sent.push(m)};
 const event={type:'pitch',cfg:{seed:1,wire:{version:1,ready:'ready',init:'init',outcome:'out'}},clips:[{}]};
 const pending=connectLevel(event,win);
 const init=source=>win.dispatchEvent(Object.assign(new Event('message'),{source,data:{moj:'init',contractVersion:1,params:{pitch:{seed:2}}}}));
 init({});init(win.parent);
 const level=await pending;
 expect(event.cfg.seed).toBe(2);
 expect(event.clips).toEqual([]);
 level.parent.postMessage({moj:'ready'});
 level.parent.postMessage({moj:'out'});
 level.parent.postMessage({moj:'out'});
 expect(sent.map(m=>m.moj)).toEqual(['ready','out']);
});
