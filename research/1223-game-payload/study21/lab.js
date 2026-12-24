function bout(n){
 if(!n)return Object.assign(start(),{step:.3,punish:true,watchful:true,stride:10,check:12})
 let seed=17421, pick=m=>Math.floor((seed=seed*16807%2147483647)*m/2147483647),s
 for(let i=0;i<n;i++)s=Object.assign(start(Array.from({length:7},()=>pick(2)?'line':'arc'),pick(21)-10),{step:(1+pick(89))/100,check:8+pick(12),stride:7+pick(7),watchful:true,punish:true})
 return s
}
function run(d,n,lag=0,tape){
 let v=bout(n),inputs=[],q=[],idle=[0,0,false,false],labels={},walk=0
 while(v.status==='play'){
 let p=tape?(tape[v.t]||idle):d.demo(v)
 if(!(Math.hypot(p[0],p[1])<=1.000001))throw Error('stick '+p)
 q.push(p)
 let u=q.length>lag?q.shift():idle,x=v.x,y=v.y
 inputs.push(u)
 advance(v,...u,act)
 walk+=Math.hypot(v.x-x,v.y-y)
 if(v.events.includes('score'))labels[v.k.label]=(labels[v.k.label]||0)+1
 if(v.t>1000)throw Error('time')
 }
 return {inputs,won:+(v.status==='won'),clean:+(v.status==='won'&&v.hp===3),hp:v.hp,score:4-v.foe.hp,t:v.t,walk,labels,history:v.history}
}
