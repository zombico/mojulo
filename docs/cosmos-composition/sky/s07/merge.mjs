import {build as original} from './Original/world.mjs'
import {build as donor} from './Right/world.mjs'
import {indexForms} from './probe.mjs'
export function merge(base,source){
 const forms=[],routes={},ids=new Map(),{sin,cos,abs,min,max,hypot}=Math
 const front=indexForms(base.forms.filter(f=>f.group==='arch'),2)
 const clamp=t=>max(0,min(1,t))
 function move(g,[x,y,z]){
 if(g==='ruin'||(g==='shore'&&x<0))return [x-3-26*clamp((98-z)/55),y,z]
 if(g==='harbour')return [x,y,z+49]
 const rise=13*clamp((27-z)/33)*clamp((x-66)/32)
 return [x+clamp((30-z)/35)*(33-35*clamp((x-92)/76)),y+(g==='shore'&&y<0?0:rise),z+49]
 }
 for(let f of source.forms){
 let g=f.group
 if(!['shore','town','trail','harbour','ruin'].includes(g))continue
 if(g==='shore'&&(f.role==='decor'||['#eec24f','#977595','#858530','#b28132'].includes(f.color)))continue
 const thin=g==='shore'&&['#66712d','#35472a','#4f672d','#233e31','#777b31','#314328'].includes(f.color)
 let xyz=[]
 for(let i=0;i<f.xyz.length;i+=9){
 if(thin&&Math.floor(i/90)%5<3)continue
 let x=f.xyz[i],z=f.xyz[i+2]
 if(g==='trail'&&x<0)continue
 if(g==='harbour'&&z<0)continue
 if(g==='harbour'&&x<30&&z>48&&z<64&&f.role==='decor')continue
 for(let j=i;j<i+9;j+=3)xyz.push(...move(g,f.xyz.slice(j,j+3)))
 }
 if(xyz.length)forms.push({...f,id:'added/'+f.id,decision:'added/'+g,xyz})
 }
 function tri(g,color,a,b,c){
 const id='fit/'+g+'/'+color
 if(!ids.has(id)){let f={id,color,group:g,decision:g==='shore'?'fit/trees':'fit/'+g,role:'solid',xyz:[]};forms.push(f);ids.set(id,f)}
 ids.get(id).xyz.push(...a,...b,...c)
 }
 function quad(g,c,a,b,d,e){tri(g,c,a,b,d);tri(g,c,a,d,e)}
 function strip(name,points,width,drop,axis=false){
 routes[name]=points
 let last
 points.forEach(([x,y,z],i)=>{
 const a=points[max(0,i-1)],b=points[min(i+1,points.length-1)],dx=b[0]-a[0],dz=b[2]-a[2],k=width/2/hypot(dx,dz)
 const sides=axis?[[x,y,z+width*.45],[x,y,min(z-width*1.5,max(z-17,front(x,y)-.8))]]:[[x-dz*k,y,z+dx*k],[x+dz*k,y,z-dx*k]]
 let row=sides.concat([...sides].reverse().map(([u,v,w])=>[u,name==="east approach"?min(v-drop,max(-1,ground(u,w)-.4)):v-drop,w]))
 if(last){
 for(let t=0;t<4;t++)quad('trail',t===0?'#f4d290':t===3&&i%4===0?'#ae7954':'#96654d',last[t],row[t],row[(t+1)%4],last[(t+1)%4])
 }
 last=row
 })
 }
 let turns=[[-72,12,-5],[-47,18,-6],[-66,25,-5],[-44,32,-5],[-64,39,-6],[-43,46,-10],[-62,53,-12],[-44,60,-19],[-54,65,-37],[-43,68,-48]]
 let path=[]
 for(let i=1;i<turns.length;i++){
 const a=turns[i-1],b=turns[i]
 for(let j=0;j<18;j++){
 let [x,y,z]=a.map((v,k)=>v+(b[k]-v)*j/18)
 let face=max(...[-1,0,1].map(u=>front(x+u,y)))
 path.push([x,y,face< -100?z:face+2])
 }}
 path.push([-43,68,-50])
 let smooth=path.map(([x,y,z],i)=>[x,y,max(...path.slice(max(0,i-3),i+4).map(p=>p[2]))])
 strip('switchbacks',smooth,2.8,2.65,true)
 strip('summit',[smooth.at(-1),[-43,68.1,-54],[-44,68.15,-58.5]],2.8,2.1)
 strip('west approach',[[-72,12,0],[-75,12,0],[-76,12.2,-2],smooth[0]],3,1.3)
 // The existing bank and the new hill provide the grade samples for the link.
 const ground=indexForms([...base.forms,...forms].filter(f=>f.group==='shore'))
 let road=[]
 for(let i=0;i<=80;i++){
 let x=72+i*.694,z=i*.325+13*sin(Math.PI*i/80)
 let y=max(12,ground(x,z),ground(x-1,z+1),ground(x+1,z-1))
 road.push([x,y+.32,z])
 }
 for(let j=1;j<road.length;j++)road[j][1]=max(road[j][1],road[j-1][1]-.6)
 for(let j=road.length-2;j>=0;j--)road[j][1]=max(road[j][1],road[j+1][1]-.6)
 road.splice(0,5,[72,12,0],[74.5,12,0],[75,12.15,2])
 strip('east approach',road,3.5,5)
 // Tapered masonry corbels and planted cypresses at the landings
 for(let i=6;i<smooth.length-6;i+=6){
 let [x,y,z]=smooth[i],a=z+1,b=max(z-18,min(z-3,front(x,y-4)-.8))
 for(let dx of [-.36,.36])tri('trail','#825344',[x+dx,y-2.6,a],[x+dx,y-2.6,b],[x+dx,y-6,b])
 quad('trail','#b58c6a',[x-.36,y-2.6,a],[x+.36,y-2.6,a],[x+.36,y-6,b],[x-.36,y-6,b])
 }
 for(let [x,z] of [[-84,13],[-79,19],[-88,41],[-78,44],[-81,47],[-93,29],[-100,28],[-73,60],[-88,71],[-66,57],[-50,73],[-49,72],[85,25],[91,30],[99,34],[94,19],[95,16],[103,10],[103,12],[106,14],[105,35],[114,20],[120,22],[113,34],[114,35],[119,34],[94,43],[86,42],[87,42],[123,35]]){
 let y=ground(x,z),h=4+2.3*sin(x*31+z*11)
 if(y<2)continue
 const leaf=i=>[x+.75*cos(i*1.256637),y+.24*h,z+.75*sin(i*1.256637)]
 for(let i=0;i<5;i++){
 tri('shore',i%2?'#364b2d':'#445027',leaf(i),leaf(i+1),[x,y+h,z])
 tri('shore','#2b3928',leaf(i),leaf(i+1),[x,y-.4,z])}
 }
 const anchors={...base.anchors}
 for(let g of ['town','harbour','ruin'])anchors[g]=move(g,source.anchors[g])
 const decisions=[...base.decisions]
 for(let [key,deps,note] of [
 ['shore',['shore'],'Set the outer slopes beyond the old banks. Lift the east hillside behind the harbour.'],
 ['town',['added/shore'],'Carry the settlement with its hillside.'],
 ['harbour',['sea','added/shore'],'Shift the port 49 m seaward to clear the existing bluff.'],
 ['ruin',['added/shore'],'Move the watchtower with its western shelf.'],
 ['trail',['added/shore'],'Carry the town road on the east hillside.']
 ])decisions.push({id:'added/'+key,depends:deps,kind:'propagated',intent:note,evidence:'S06 B / '+key})
 decisions.push({id:'fit/trail',depends:['bridge','arch','added/trail','beacon'],kind:'authored',intent:'Trace new switchbacks on the existing face and join the east landing to the hill.',evidence:'Local surface samples. Scenic only.'})
 decisions.push({id:'fit/trees',depends:['shore','added/shore'],kind:'propagated',intent:'Plant cypress accents at sampled landings.',evidence:'Terrain surface intersections.'})
 let all=[...base.forms,...forms],bounds=base.bounds.map(p=>p.slice())
 for(let f of forms)f.xyz.forEach((x,i)=>{bounds[0][i%3]=min(bounds[0][i%3],x);bounds[1][i%3]=max(bounds[1][i%3],x)})
 return {...base,bounds,revision:'tide-07',parent:base.revision,forms:all,anchors,decisions,routes,change:{preserved:base.forms.map(f=>f.id),added:forms.map(f=>f.id),changed:[],review:['fit/trail','added/harbour'],bounds},status:'proposal',reason:'Additive regional extension under review',limits:[...base.limits,'Only the original bridge was checked for walking.']}
}
export function build(){return merge(original(),donor())}
