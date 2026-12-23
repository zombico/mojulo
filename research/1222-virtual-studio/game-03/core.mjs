import {begin,state} from './rules.mjs'
import {step} from './kernel.js'
export function play(c,w,l,p,engine=step){
 let s=begin(c,w,l),a=[],touched=false,second=false
 for(let f=0;f<300;f++){
 let b=p.roll!=null?4*+(f===p.roll):+(f>=p.jumps?.[0]&&!p.jumps.includes(f+1))
 if(b===1&&!(s.held&1)&&!s.hero.grounded)second=true
 s=engine(s,[0,f<(p.delay||0)?0:127,b])
 if(s.hero.grounded&&s.hero.p[2]>1.6)touched=true
 const row=state(s,w);a.push(row);if(row[5])break
 }
 return {a,ok:a.at(-1)[5]==='Ferry',touched,second}
}
export function fix(w,key,v){
 let u=structuredClone(w)
 if(key==='plank'){let y=u.gaps[0].y[1];u.blocks.push({x:[-4,-2],y:[y-v,y+.2],h:.06})}
 if(key==='awning')u.shelters[0].y[0]=v
 if(key==='beam')u.sentries[1].y=u.sentries[1].y.map(x=>x+v)
 if(key==='cap')u.blocks[0].h=v
 if(key==='pit')u.gaps[0].y[1]=v
 return u
}
export const ranges=[[[60,115],[60,115]],[[40,90],[60,110]],[[180,245],[0,50],[0,0]],[[5,32],[5,32],[55,95]],[[25,85],[60,125],[0,100]]]
export function starts(i,q){
 let [a,b]=ranges[i][q]
 return i===2&&q===1?[0,50]:Array.from({length:b-a+1},(_,j)=>a+j)
}
export function script(i,q,t,d=0){
 let l=+(q>0),p={jumps:[t]}
 if(i===2){l=+(q===2);p=q?{delay:t}:{delay:50,roll:t}}
 if(i===3){l=+(q===2);p.jumps=[[t,t+19,74],[t,74],[32,t]][q]}
 if(i===4&&q===1)p.jumps=[19,t]
 if(d){p.delay=(p.delay||0)+d;if(p.jumps)p.jumps=p.jumps.map(x=>x+d);if(p.roll!=null)p.roll+=d}
 return {l,p}
}
export function wins(i,q,r){
 return r.ok&&(i!==3||(q===0?r.touched&&r.second:q===1||!r.second))
}
export function longest(a){
 let n=0,best=0,last=-2
 for(let x of a){n=x===last+1?n+1:1;best=Math.max(best,n);last=x}
 return best
}
export function pass(i,grid,c){
 let [a,b,d]=grid.map(longest)
 return [a>=2&&a<=8&&b>=16,grid[0].includes(60)&&!grid[0].includes(76)&&grid[1].includes(60)&&grid[1].includes(76)&&b>=28,a>=1&&a<=12&&!b&&d===1,a>=6&&!b&&d>=1&&c.air?.jumps>0,a>=2&&a<=9&&b>=12&&!d][i]
}
