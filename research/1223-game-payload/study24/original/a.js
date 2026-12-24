function world(years=30){
 const nodes=[],shapes=[],N=(id,p,name,fact)=>nodes.push({id,parents:p?p.split(' '):[],name,fact})
 N('root','','The long lesson','A fighter who has spent thirty years perfecting the art of yielding ground to gain an advantage lives here.')
 N('bay','root','Low water','Nim chose a bay where the sea gives up a field twice a day. She can practise falling here without losing teeth.')
 N('bed','bay','Cockle bank','She earns her keep digging cockles from the exposed bank. The little blue pools are holes left by her rake.')
 N('pot','bed','The boil house','She sleeps above the copper where she cooks the meat loose. Her steps open onto the bank so she can carry a full pot out to drain.')
 N('boat','pot bay','Hot cargo','Her son Val rows the meat across the inlet wrapped in blankets. He brings the empty crocks home on the ebb.')
 N('path','pot bed root','The white runs',years?'After '+years+' years of tipping shells into her own backward tracks, Nim can feel the runs under her bare soles.':'Nim has stamped three runs into the sand. The first pail of empty shells waits at her door.')
 N('pit','path bed','Three soft spots','Nim keeps three holes open among the shells. She rakes them first each morning, even on days when they turn up empty.')
 N('flag','boat pit','Red tails','Val learned to run on the shells carrying hot crocks. Now he wears two strips of the blanket in his belt and dares her to take them.')
 N('game','flag path','One more stride','Nim gives him two steps to get up speed. On the third he runs straight through her old position. If he sinks, she can pluck a tail as he passes.')
 let id='bay'
 const D=(color,k,v)=>shapes.push({id,color,[k]:v}),r=(c,...v)=>D(c,'rect',v),o=(c,...v)=>D(c,'circle',v),l=(c,...v)=>D(c,'line',v),p=(c,...v)=>D(c,'poly',v),t=(c,...v)=>D(c,'label',v)
 const sea='#176168',deep='#14434a',aqua='#65b5a5',foam='#b1dbbf',sand='#cd9967',mud='#98694d',milk='#ffebbc',ink='#3f3232',red='#c74832',gold='#edaa4c'
 r(sea,0,0,100,72)
 for(let i=0;i<135;i++)r(i%3?'#287980':aqua,(i*37)%96,(i*i*7+i*3)%71,1+i%4,.19)
 const edge=[[0,23],[15,20],[28,21],[40,17],[53,18],[71,8],[96,7],[100,12],[100,61],[84,58],[68,61],[56,58],[31,62],[23,59],[6,60],[0,57]]
 for(let i=3;i>=0;i--)p([sand,'#daae73',foam,'#39918b'][i],...edge.map(([x,y])=>[x,y+(y>35?i:-i)*.95]))
 id='bed'
 for(let i=0;i<270;i++){
 let x=(i*41.3)%99,y=23+(i*13.72)%34
 l(i%2?'#b78057':'#e0af76',x,y,x+.3+i%3*.45,y-.2,.22)
 }
 for(let i=0;i<21;i++){
 let x=2+i*3.1,y=19+Math.sin(i*.38)*2-i*.08
 l(deep,x,y,x+.9,y+1.8,.85)
 o('#678549',x,y,1.15);o('#9ca853',x-.3,y-.5,.78)
 }
 id='pot'
 for(let i=0;i<14;i++)r(mud,63+i*2,11,1.86,8)
 r(ink,70,9,23,8);r('#e4b371',69,9,23,7)
 r(ink,76,12,4,4);r(deep,85,12,4,3)
 for(let i=0;i<4;i++)r('#ebc088',75-i*.3,16+i*.96,6+i*.6,.75)
 p(ink,[65,12],[70,3],[91,3],[96,12])
 p(red,[65,11],[70,2],[91,2],[96,11])
 for(let i=0;i<10;i++)l('#963729',70+i*2.3,2,66+i*3.2,11,.32)
 for(let i=0;i<3;i++)l('#ea7141',69-i*1.5,3+i*3,92+i*1.5,3+i*3,.48)
 r(ink,86,1.5,3,5);r(milk,85.5,1,4,.9)
 for(let i=0;i<8;i++)o('#c9d8b9',88+i*1.4,1.1+Math.sin(i)*.35,.6+i*.08)
 for(let i=0;i<3;i++){o(ink,65+i*2.7,15,1.28);o(milk,65+i*2.7,14.6,1)}
 t(milk,23,9,'THE BOIL HOUSE',2.6)
 id='boat'
 l(ink,8,57,21,65,.34);l(ink,8,54,8,59,.9)
 p(deep,[12,67],[18,63],[33,63],[39,67],[33,71],[18,71])
 p(gold,[12,66],[18,62],[33,62],[39,66],[33,70],[18,70])
 p(mud,[14,66],[19,63],[32,63],[37,66],[32,69],[19,69])
 for(let i=0;i<5;i++)r(ink,19+i*3,63,.6,6)
 l(milk,25,61,30,71,.55)
 id='flag'
 r(red,19,63,5,5)
 for(let i=0;i<3;i++)r('#ff9871',20+i*1.4,63,.39,5)
 id='path'
 for(let y of [29,39,49]){
 r('#b7855d',6,y-3.8,88,7.6)
 for(let i=0;i<=10;i++){
 let x=10+i*8
 if(y===pools(i)){
 id='pit'
 o(mud,x,y,3.86);o(deep,x,y,3.45);o(sea,x,y+.35,3.06)
 for(let j=-1;j<=1;j++)l(aqua,x-1.7+j*.42,y+j,x+1.4+j*.42,y+j,.33)
 id='path'
 }else{
 o('#ddaf79',x,y,3.74)
 for(let j=0;j<years*1.3;j++){
 let a=j*2.4+i+y,b=Math.sqrt(j/40)*3.58
 o([milk,'#ebcc99','#fbdfa6'][j%3],x+Math.cos(a)*b,y+Math.sin(a)*b,.49)
 }
 o(mud,x,y,.48)
 }
 }
 }
 id='game'
 for(let i of [4,7,10]){
 let x=10+i*8
 l(ink,x,24,x,20,.38);p(red,[x,20],[x+4,21],[x,22])
 }
 t(ink,50,56,'RED FLAGS   /   CHARGE',1.95)
 return {title:'The White Runs',intro:'You are Nim. Retreat east and take two tails from Val in three charges. A step up or down also moves east. Blue holes sink either runner. On a charge, line up a hole directly ahead and dodge diagonally.',nodes,shapes,start:{result:'play',i:1,y:39,vy:39,tails:0,msg:'Val follows your footprints. Set him up for the top hole.'},actions:['Back ↗','Back →','Back ↘']}
}
function pools(i){return ({4:29,7:49,10:39})[i]}
function step(w,s,a){
 let n={...s}
 if(n.result!=='play')return n
 let y=s.y+10*(a-1)
 if(y<29||y>49){n.msg='Edge of the bank. Choose another step.';return n}
 let hole=pools(++n.i)
 n.y=y
 n.vy=hole?y:s.y
 n.msg='Val steps into the print you left.'
 if(y===hole){n.result='loss';n.msg='Cold mud grips your ankle. Val takes your hand.'}
 else if(hole){
 if(y===s.y){n.result='loss';n.msg='Val catches you around the waist. Both of you go down.'}
 else{
 if(s.y===hole){n.tails++;n.msg='He sinks to the knee. You snatch a tail!'}
 else n.msg='He skids past on dry shell and turns.'
 if(n.tails===2){n.result='win';n.msg='Both tails! Val bows and goes to put the kettle on.'}
 else if(n.i===10){n.result='loss';n.msg='Out of ground. Val still has red at his belt.'}
 else n.msg+=' He circles back behind you.'
 }
 }
 return n
}
function view(w,s){
 let x=10+8*s.i,k=3-(s.i-1)%3
 let target=pools(s.i+k)
 let row=target===29?'top':target===49?'bottom':'middle'
 return {message:s.msg,status:s.tails+'/2 tails  ·  '+(s.result==='play'?(k===1?'Charge now! Dodge up or down.':'Charge in '+k+' moves · Aim for the '+row+' row') :s.result==='win'?'Nim wins':'Val wins'),markers:[{x:x-8,y:s.vy,label:'Val',color:'#b82721'},{x,y:s.y,label:'Nim',color:'#283762'}]}
}
