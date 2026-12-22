import {scene,fast} from './setup.mjs'
import {play} from './core.mjs'
export function verify(a,b){
 let {c,w}=scene(2)
 w.sentries[1].y=[a,b]
 const pass=(l,p)=>play(c,w,l,p,fast).ok
 let scan=(f,z,fn)=>{let o=[];for(let i=f;i<=z;i++)if(pass(0,fn(i)))o.push(i);return o}
 return {open:scan(0,79,delay=>({delay})),roll:scan(50,299,roll=>({delay:50,roll})),walk:pass(1,{})}
}
function span(a){return a.reduce((o,t)=>{if(!o.length||t!==o.at(-1)[1]+1)o.push([t,t]);else o.at(-1)[1]=t;return o},[])}
for(let input of process.argv.slice(2)){
 const [a,b]=input.split(',').map(Number),r=verify(a,b)
 console.log(input,JSON.stringify({free:span(r.open),roll:span(r.roll),walk:r.walk}))
}
