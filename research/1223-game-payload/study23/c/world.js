function world(years=30){
 const nodes=[],shapes=[],n=(id,p,name,fact)=>nodes.push({id,parents:p?p.split(" "):[],name,fact}),
 s=(id,color,k,v)=>shapes.push({id,color:"#"+color,[k]:v}),
 r=(i,c,...v)=>s(i,c,"rect",v),d=(i,c,...v)=>s(i,c,"circle",v),
 l=(i,c,...v)=>s(i,c,"line",v),p=(i,c,...v)=>s(i,c,"poly",v),
 t=(i,c,...v)=>s(i,c,"label",v)
 const age=Math.floor(years),wear=Math.floor(age/5),wood="9c593b",ink="302534",rope="f1bf76",red="b03929",white="fff1c4"
 n("ma","","Ma Lin","A fighter who has spent thirty years perfecting the art of yielding ground to gain an advantage lives here.")
 n("work","ma","Day wages","Ma needed a living she could earn walking backwards. She stitches split sails, drawing the finished cloth after her.")
 n("bay","work","Mullet Sound","The boats bring torn sails right to her door on the flood.")
 n("pier","bay work","The long table","Ma rented a disused fish pier for its clear run of planks. One plank takes one backward step.")
 n("hut","pier ma","Home","She sleeps across the landward end. A kettle hung over the little charcoal stove sings through her drills.")
 n("sail","work pier","Foot of the sail","While sewing, Ma once drew a wrinkle under a customer's boot. She could feel the instant his weight left the floor.")
 n("fold","sail ma","Five folds","Match a pursuer step for step and the loose canvas piles up at their heels. Five folds can throw a charging adult. The innermost grip gives enough leverage to do it with four.")
 n("haul","fold","A short haul","Crowd a walking partner back one plank with your shoulder, pinching the gathered sail in your fist. A rush will break this guard.")
 n("grip","pier fold","Red grips","To snap the sail Ma needs a toe hold. She paints each cleat red. After ten years she adds one near the lip. After twenty she adds another inland for a shorter retreat.")
 n("tracks","grip haul","The return stroke",age?age+" years of shoving back inland have scoured crescents beside the grips.":"The new planks still smell of pine tar.")
 n("patch","tracks work","Shoe leather","Ma saves the uppers of worn shoes to reinforce the corners where she pulls.")
 n("bell","bay haul","The lesson","You take the seaward end. Ma calls out her steps in time with the buoy bell. She gives you two bruises before she puts the kettle on.")
 r("bay","105061",0,0,100,72)
 for(let j=1;j<12;j++)p("bay",["14636d","19757a","156a74"][j%3],[Math.max(0,j*11-21),0],[Math.min(100,j*11-10),0],[Math.min(100,j*11+8),72],[Math.min(100,j*11-3),72])
 for(let j=0;j<245;j++){
 let x=j*43.78%95,y=1+(j*j*7.53)%71
 l("bay",j%5?"2b8889":"69b7ab",x,y,x+1+j%5,y-.4,.19+j%3*.11)}
 p("pier","45323a",[0,0],[12,0],[9,27],[14,54],[10,72],[0,72])
 for(let j=0;j<30;j++)d("pier","765245",10+j%4,3+j*2.25,1+j%3)
 r("pier","123943",8,23,89,35)
 r("pier",ink,5,19,89,35)
 for(let j=0;j<14;j++){
 let x=4+j*6.4
 r("pier",["ba744a","d89057","c07c50"][j%3],x,19.5,6.2,34)
 l("pier",wood,x+.5,20,x+.5,53,.24)
 for(let y of [21,52])d("pier",ink,x+3,y,.3)
 for(let k=0;k<5;k++)l("pier",wood,x+k+.8,22+k%3,x+k+.7,24+k%4,.15)}
 for(let x of [20,46,72,93])for(let y of [19,54]){
 d("pier",ink,x,y,1.8);d("pier",wood,x,y,1.35);d("pier",rope,x,y,.72)}
 // A skiff tied up under the north rail
 l("bay",rope,46,19,50,11,.4);l("bay",rope,72,19,76,10,.4)
 p("bay","103e48",[46,8],[72,5],[82,11],[72,16],[46,16])
 p("bay",rope,[46,6],[68,4],[80,9],[69,14],[46,13])
 p("bay",ink,[47,7],[68,5],[77,9],[68,13],[47,12])
 for(let x of [50,56,62,68])r("bay",wood,x,6,1.7,6)
 l("bay",rope,52,6,64,13,.6);l("bay",rope,52,12,64,6,.6)
 d("bell",ink,84,62,2.5);d("bell",red,84,61,2.1);d("bell",rope,84,60.6,1)
 l("bell",rope,84,59,84,56,.4)
 r("hut",ink,3,12,24,47);r("hut","754339",4,13,22,45)
 for(let y=14;y<58;y+=3)l("hut",wood,4,y,26,y,.3)
 for(let y of [12,56])r("hut","462938",2,y,26,3)
 r("hut",ink,6,17,16,9);r("hut","52887a",6.5,17.5,15,8)
 r("hut",white,7,18,4,7)
 for(let x of [13,15,17,19])r("hut","89b397",x,17.5,.6,8)
 d("hut",ink,13,47,5);d("hut","db5634",13,47,4);d("hut",rope,13,47,3)
 d("hut",ink,13,47,2.4);d("hut",wood,13,47,1.6)
 l("hut",ink,14,47,16.6,45,.84)
 for(let j=0;j<3;j++)d("hut","e3b28a",13+j%2,44-j*1.7,.42+j*.17)
 for(let j=0;j<4;j++){
 d("work",ink,8+j*4,32+j%2,2.1);d("work",j%2?red:rope,8+j*4,32+j%2,1.6);d("work",ink,8+j*4,32+j%2,.6)}
 t("hut",white,7,39,"MA LIN",2)
 p("sail","754139",[28,26],[93,31],[93,45],[28,49])
 p("sail","eed5a3",[28,24],[93,30],[93,44],[28,48])
 for(let j=0;j<10;j++){
 let x=29.6+6.4*j
 r("sail",j%2?"f9e5bb":"f5dbad",x,31,6.2,12)
 l("sail","b28a64",x,25+.57*j,x,47.6-.4*j,.17)
 for(let y=31;y<43;y+=1)l("sail",white,x+.33,y,x+.33,y+.48,.17)}
 for(let y of [24,48])p("patch",wood,[28,y],[33,y+(y==24?.5:-.35)],[28,y+(y==24?5:-5)])
 for(let y of [25.6,46.4])d("patch",ink,29.4,y,.58)
 let grips=[3]
 if(age>=10)grips.push(5)
 if(age>=20)grips.push(1)
 for(let g of grips){
 let x=52+6.4*g
 r("grip",ink,x-2.7,43.6,5.4,2.5);r("grip",red,x-2.7,43,5.4,2.5)
 for(let a of [-2,2])d("grip",white,x+a,44.3,.31)
 for(let j=0;j<wear;j++)l("tracks","a36547",x-2+j*.62,42,x-3+j*.62,41-j%2,.19)}
 for(let j=0;j<age;j++)l("tracks",rope,31+1.9*j,49,31.4+j*1.9,50.2,.3)
 t("pier",ink,37,24,"LAND",1.8);t("pier",ink,80,24,"SEA",1.8)
 return {title:"A Fistful of Wind",intro:"You hold the sail. Match Ma’s walk with Give 1 or rush with Give 2 to gather one fold per plank. Shove on a walk to move inland one plank and keep folds. Snap on a rush at a red grip when the fold count meets its target. Two hits or a swim ends it.",
 nodes,shapes,actions:["Give 1","Give 2","Shove","Snap sail"],
 start:{grips,pos:0,folds:0,hits:0,beat:0,result:"play",msg:"Ma takes the inland end."}}
}
function step(w,state,a){
 let q={...state}
 if(q.result!="play")return q
 let speed=[1,2,1,1,2,2][q.beat]
 q.beat=(q.beat+1)%6
 if(a===3&&speed===2&&q.folds>=(q.pos===1?4:5)&&q.grips.includes(q.pos)){
 q.result="win";q.msg="The folds leap. Ma lands sitting down, laughing.";return q}
 if(a===2&&speed===1&&q.pos>-2){
 q.pos--;q.msg="Shoulder in. You keep every fold."}
 else if(a+1===speed){
 q.pos+=speed;q.folds+=speed;q.msg="You draw "+speed+(speed===1?" fold.":" folds.")}
 else if(a===1&&speed===1){
 q.pos+=2;q.folds=0;q.msg="Too fast. The cloth slips free."}
 else{
 q.hits++;q.folds=0;q.msg="Ma clips your ear. You lose the cloth."}
 if(q.pos>6){q.result="loss";q.msg="Splash! Ma tosses you a rope."}
 else if(q.hits===2){q.result="loss";q.msg="Two bruises. Ma goes to make tea."}
 return q
}
function view(w,q){
 let x=Math.min(97,52+6.4*q.pos)
 let pace=["Walk","Rush","Walk","Walk","Rush","Rush"]
 return {message:q.msg,status:q.result==="play"?("Ma: "+pace[q.beat]+" → "+pace[(q.beat+1)%6]+" · Folds "+q.folds+"/"+(q.pos===1&&q.grips.includes(1)?4:5)+" · Hits "+q.hits+"/2 · "+(6-q.pos)+" to edge"+(q.grips.includes(q.pos)?" · GRIP":"")):q.result==="win"?"You win":"Lesson over",
 markers:[{x:Math.min(90.4,x-6.4),y:37,label:"MA",color:"#a83423"},{x,y:37,label:"YOU",color:"#174f65"}]}
}
