function world(years=30){
 const nodes=[],shapes=[]
 function add(id,parents,name,fact){nodes.push({id,parents,name,fact})}
 add('root',[],'The fighter','A fighter who has spent thirty years perfecting the art of yielding ground to gain an advantage lives here.')
 add('run',['root'],'The winter run','Sen rode logs down from the hills. To keep a bully off her raft she backed away until he put both boots on the same turning trunk.')
 add('bay',['run'],'The dead arm','Here the current doubles back. Sen could practice falling all day and still find her pole in the reeds.')
 add('walk',['bay','run'],'The long raft','Sen moored eleven cedars side by side between two cables and began taking challengers. Each paid a board to try.')
 const loose=[7]
 if(years>=8) loose.push(4)
 if(years>=17) loose.push(3)
 if(years>=24) loose.push(9)
 add('roll',['walk'],'Rollers','A single loop lets a trunk spin in place. Sen has left '+loose.length+' free. The red crosses are for swimmers climbing out.')
 add('chase',['roll','root'],'The third pace','Show three logs of distance and even Sen takes two in a stride. Wait on firm wood and kick the roller as her weight comes down.')
 add('home',['walk'],'A house won in bouts',years<5?'Until she wins enough planks Sen sleeps under an oilcloth on the landing.':'The oldest prize boards form the floor. When the river rises Sen wakes to the knock of the raft against her bed.')
 if(years>=12)add('bell',['home','chase'],'The supper iron','A cookpot cracked by a stray heel now hangs at the end of the walk. The last swimmer rings it to call the crew in to eat.')
 if(years>=20)add('boat',['bay','home'],'The pole boat','The reeds are full of lost poles. Sen’s niece fishes them out and sells them back, newly painted, from this skiff.')
 let id='bay'
 const put=(color,key,v)=>shapes.push({id,color,[key]:v}),
 r=(c,...v)=>put(c,'rect',v),l=(c,...v)=>put(c,'line',v),p=(c,...v)=>put(c,'poly',v),d=(c,...v)=>put(c,'circle',v),t=(...v)=>put(cream,'label',v),
 ink='#162f34',deep='#18444a',jade='#286663',foam='#76aaa0',wood='#b37543',gold='#dfa45b',cream='#ffe2a5',red='#c53f29',rope='#e1be7e'
 r(jade,0,0,100,72)
 p(deep,[0,12],[29,8],[54,21],[100,19],[100,48],[65,58],[30,51],[0,68])
 for(let i=1;i<130;i++){
 let x=i*47%95,y=i*i*13.41%71
 l(i%4?jade:foam,x,y,x+2+i%4,y,.22)
 }
 for(let j=0;j<2;j++){
 let a=j?100:0,b=j?72:0,h=j?-1:1
 for(let k=0;k<3;k++)p([foam,'#536b48','#344d38'][k],[a,b],[a+h*(51-5*k),b],[a+h*29,b+h*(11-2*k)],[a+h*7,b+h*(14-2*k)],[a,b+h*(26-3*k)])
 for(let i=0;i<46;i++){
 let x=i*13%38,y=(i*3.74%7)+12-x*.22
 l(i%3?'#879554':rope,a+h*x,b+h*y,a+h*(x+1.6),b+h*(y-3),.52)
 }
 }
 id='home'
 let boards=Math.min(27,10+years)
 for(let i=0;i<boards;i++){
 let x=40+i*1.65
 r(ink,x,3,1.7,15.6)
 r(i%3?wood:gold,x,2+i%2*.4,1.5,15)
 }
 for(let i=0;i<5;i++)r(wood,43+2*i,16,1.83,9)
 p(ink,[41,16],[44,4],[55,4],[58,16])
 p(red,[40,14],[43,2],[53,2],[56,14])
 l(cream,48,2,48,14,.7)
 if(years>=5){
 for(let i=0;i<12;i++)l(i%2?'#ea6835':'#963f2d',43-i*.23,2+i,53+i*.23,2+i,.65)
 l(ink,48,2,48,14,1.3)
 r(ink,51,4,2,2)
 for(let i=0;i<4;i++)d(foam,52+i*1.3,5-i,.65+i*.22)
 }
 for(let i=0;i<Math.min(Math.floor(years/2),10);i++){
 d(ink,59+i*2.3,10,.81)
 l(cream,59+i*2.3,8,59+i*2.3,11,.65)
 }
 if(years>=20){
 id='boat'
 p(ink,[10,60],[15,56],[33,56],[38,60],[31,64],[16,64])
 p(red,[10,59],[16,55],[32,55],[38,59],[32,63],[16,63])
 r(ink,16,56,16,6)
 for(let i=0;i<4;i++)l(i%2?cream:gold,13+i,58+i,34-i,57+i,.53)
 for(let x of [18,29])r(wood,x,55,1.5,8)
 }
 id='walk'
 for(let y of [27,46]){
 l(ink,2,y,98,y,1.9)
 l(rope,2,y,98,y,.7)
 for(let x of [2,98]){d(ink,x,y,1.8);d(wood,x,y,1.25)}
 }
 for(let i=0;i<=10;i++){
 let x=9+8*i,y=21+i*7%4,z=52-i*5%3,u=loose.includes(i)
 id=u?'roll':'walk'
 r(ink,x-3.5,y-1,7.7,z-y+2.8)
 r(wood,x-3.4,y,6.7,z-y)
 r(gold,x-2.6,y,4.6,z-y)
 r(cream,x-2.4,y,.46,z-y)
 for(let k=0;k<6;k++){
 let a=x-1.6+(k*3+i)%4,b=y+2+(k*7+i)%19
 l(wood,a,b,a+.2,b+3,.23)
 }
 d(wood,x+.4,30+i%3, .85)
 for(let b of [27,46]){
 if(u){
 r(red,x-3.4,b-2.6,6.7,5.2)
 for(let h of [-1,1])l(cream,x-1.8,b+h*1.8,x+1.8,b-h*1.8,.8)
 }else for(let h of [-1,1]){
 l(ink,x-3.6,b+h,x+3.6,b+h,1.5)
 l(rope,x-3.6,b+h,x+3.6,b+h,.94)
 }
 }
 }
 if(years>=12){
 id='bell'
 l(wood,95,31,95,42,1)
 d(ink,95,36,2.8);d(gold,95,36,2.2);d(wood,95,36,1)
 }
 id='chase'
 r(ink,39,56,43,8)
 t(41,61,'X  ROLLER    =  BOUND',2.15)
 return {title:'Eleven Cedars',intro:'You’re Sen’s apprentice. Back right until Sen (S) rushes two logs onto a red X. Hold on bound wood to let her close, then kick from one log away. A touch ends the bout.',
 nodes,shapes,actions:['Hold','Back 1','Leap 2','Kick'],start:{s:0,you:2,loose,result:'play',message:'Sen drops her pole. Open a gap of three to draw a rush.'}}
}
function step(w,state,actionIndex){
 const a={...state},i=actionIndex
 if(a.result!=='play')return a
 const {s,you,loose}=a,g=you-s,v=g>=3?2:1
 function end(message,result='loss'){return {...a,result,message}}
 if(i===3)return a.open?end('You stamp the near edge. Sen spins into the river, laughing. You win!','win'):end('Sen catches your heel. Kick only when she rushes onto red one log behind you.')
 if(!i&&loose.includes(you))return end('The roller turns under your planted feet. Only hold on bound logs.')
 if(you+i>10)return end('You run out of wood. Sen offers you her pole.')
 a.you+=i
 a.s+=v
 if(a.you<=a.s)return end('A tap on the shoulder. Sen wins.')
 a.open=v===2&&loose.includes(a.s)&&a.you===a.s+1
 a.message=a.open?'Her feet land together on the roller. Kick now!':a.you-a.s===3&&!loose.includes(a.you)?'Sen lowers her head to rush. Hold on bound wood to let her close.':loose.includes(a.you)?'You’re on red. Keep moving or the log will roll!':'Draw a two-log rush onto red. Finish one log ahead.'
 return a
}
function view(w,a){
 const g=a.you-a.s
 return {message:a.message,markers:[{x:9+8*a.s,y:a.result==='win'?55:36,label:'S',color:'#a12626'},{x:9+8*a.you,y:36,label:'YOU',color:'#1253a4'}],status:a.result==='play'?'Gap '+g+'   /   Sen advances '+(g>=3?2:1)+'   /   '+(a.loose.includes(a.you)?'Roller':'Bound wood'):a.result==='win'?'You win':'Sen wins'}
}
