import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const ctx=new Proxy({},{get:(_,k)=>()=>({width:12,addColorStop(){}})})
const element=()=>({children:[],setAttribute(){},getContext:()=>ctx,querySelectorAll:()=>[],replaceChildren(){this.children=[]},append(b){this.children.push(b)}})
const nodes={}
const run=vm.createContext({document:{querySelector:s=>nodes[s]??=element(),createElement:element},requestAnimationFrame(){},assert})
vm.runInContext(readFileSync(new URL('./light.js',import.meta.url),'utf8'),run)
vm.runInContext(`
let now=0
function advance(n){for(let i=0;i<n;i++)frame(now+=50)}
function press(){interact();advance(30)}
for(let i=0;i<=4;i++){go(i);advance(1)}
press();assert.equal(x,158);press();assert(joined)
press();assert.equal(x,231);press();assert(bridged)
press();advance(35);press();advance(90);assert.equal(boat,376)
go(0);$('#options').children[1].onclick();assert(lit);assert(!night)
go(2);$('#options').children[1].onclick();go(4);assert(!friend&&!lit)
press();advance(10);press();assert(!bridged);assert(message.includes('second'))
go(1);$('#options').children[1].onclick();go(4);assert(!high)
press();advance(75);press();advance(90);assert.equal(boat,376)
`,run)
console.log('Passed both crossings, blocked route, lighting and cast revisions')
