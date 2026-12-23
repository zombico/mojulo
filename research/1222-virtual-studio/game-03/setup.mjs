import fs from 'node:fs'
import {cards} from './lab.mjs'
import {mergeDeep} from './cards.js'
import {play,fix} from './core.mjs'
export const read=n=>JSON.parse(fs.readFileSync(n+'.json')),worlds=Array.from('ABCDE',read),fifth=read('fifth'),rails=[...cards,mergeDeep(cards[1],fifth.patch)]
// Each batch run owns its initial state and discards it after each step.
const source=fs.readFileSync('kernel.js','utf8').replace('const S = copy(S0);','const S = S0;').replace("'./cards.js'","'"+new URL('./cards.js',import.meta.url).href+"'")
export const fast=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).step
export const changes=[
 [0,'Storm tide','Water advances 68 cm beyond the landing.',w=>w.gaps[0].y[1]=1.70],
 [1,'New watch','The exposed patrol starts 4 frames later.',w=>w.sentries[0].phase-=4],
 [2,'Night shift','The second watch resets its pulse.',w=>w.sentries[1].phase=0],
 [3,'Deck cargo','An extra layer raises the cargo to 3.08 m.',w=>w.blocks[0].h=3.08],
 [4,'Spring boots','A new spring raises the jump to 3.15 m.',(w,c)=>c.jump.height=3.15],
 [1,'Torn canvas','A gale tears away the near end of the awning.',w=>w.shelters[0].y[0]=-1.95],
 [0,'New mooring','A western bollard moves 40 cm inland.',w=>w.blocks[2].x=w.blocks[2].x.map(x=>x+.4)],
 [3,'Heavy cargo','A carried load locks out the air jump.',(w,c)=>c.air.jumps=0]
]
export const ids=['M','T','J','S','V','H','R','P']
export const keys=['plank','awning','beam','cap','pit']
export function scene(n,baseline=false,v=null){
 let [i,name,desc,change]=changes[n],w=structuredClone(worlds[i]),c=structuredClone(rails[i]);if(!baseline)change(w,c)
 if(v!=null)w=fix(w,keys[i],v)
 return {i,name,desc,w,c}
}
export function probe(n,v=null,base=false,stride=1){
 const {i,w,c}=scene(n,base,v),go=(l,p)=>play(c,w,l,p,fast),scan=(l,a,b,fn,test=x=>x.ok)=>{let ok=[];for(let t=a;t<=b;t+=stride)if(test(go(l,fn(t))))ok.push(t);return ok}
 const jump=t=>({jumps:[t]}),roll=t=>({delay:50,roll:t}),one=(l,a,b)=>scan(l,a,b,jump)
 if(i===0)return [one(0,60,115),one(1,60,115)]
 if(i===1)return [one(0,40,90),one(1,60,110)]
 if(i===2)return [scan(0,180,245,roll),[0,50].filter(delay=>go(0,{delay}).ok),[0].filter(()=>go(1,{}).ok)]
 if(i===3)return [scan(0,5,32,t=>({jumps:[t,t+19,74]}),r=>r.ok&&r.touched&&r.second),scan(0,5,32,t=>({jumps:[t,74]})),scan(1,55,95,t=>({jumps:[32,t]}),r=>r.ok&&!r.second)]
 return [one(0,25,85),scan(1,60,125,t=>({jumps:[19,t]})),one(1,0,100)]
}
