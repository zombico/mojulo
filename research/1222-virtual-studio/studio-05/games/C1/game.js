function start(){return {g:[],finish:0}}
function act(s,i){
 if(s.finish||![0,1].includes(i))return s
 if(s.g.length===4)s.finish=i+1
 else s.g.push(1-i)
 return s
}
const requests=[
 ["At the bathhouse, the old men want a ramp. They've been crawling up the icy steps.","Send a ramp","The men go up arm in arm.","bare feet drumming on the ramp"],
 ["The twins want runners for a sail sled. They plan to outrun the mail train.","Send runners","The twins unfurl a bedsheet.","a white sail racing the train"],
 ["The night baker wants a bench. Her customers have taken to sitting on the flour sacks.","Send a bench","Three small boys try it for size.","three boys eating buns in a row"],
 ["The bell keeper wants shutters. In winter the snow blows straight across his bed.","Send shutters","The keeper hangs his quilt out to dry.","a quilt billowing from the tower"]
]
function view(s){
 let t=s.g.length,n=5-s.g.reduce((a,b)=>a+b,0),e=s.finish
 let scene=paint(s,n)
 let last=t?(s.g[t-1]?requests[t-1][2]:"We keep the wood. " + ["The old men take turns lifting each other.","The twins fold up their sail.","The baker shakes out her sacks.","The keeper shifts his bed."][t-1])+" ":""
 let size=["","a close embrace","two couples","a small ring","a long reel","the whole village"][n]
 if(t<4)return {svg:scene,text:(t?last:"The last raft before freeze-up is our ballroom floor. We're taking it across for the winter dances. ")+requests[t][0]+" Each gift costs one section. "+n+" left, enough for "+size+".",actions:[requests[t][1],"Keep the floor"],end:""}
 if(!e)return {svg:scene,text:last+"At the far bank we have room for "+size+". The cooks ask if we'd put the floor on trestles instead. They've never had a supper table for "+n*6+".",actions:["Open the dancing","Set the table"],end:""}
 let echoes=requests.filter((_,k)=>s.g[k]).map(x=>x[3])
 return {svg:scene,text:(e===1?["","We take turns, cheek to cheek. Even the fiddler gets a turn.","Two couples trade partners until dawn.","We join hands. The circle spins faster and faster.","The dancers thread past one another like needles through wool.","The village dances as one. The boards dip and spring back."][n]:"We pull up "+n*6+" stools. The soup comes down the table in the very pot it was cooked in.")+(echoes.length?" Across the new ice we remember "+echoes.join(", ")+".":" Every last flower in the parquet is here."),end:e===1?"Room for "+size:"Supper for "+n*6,actions:[]}
}
function paint(s,n){
 let t=s.g.length,e=s.finish
 let ink="#19213b",sea="#096074",foam="#94d7cf",milk="#fff0bf",gold="#ffc04f",red="#ed4332",rose="#ff9270",pine="#113f50",blue="#3897a5"
 let a='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">'
 function p(d,f){a+='<path d="'+d+'" fill="'+f+'"/>'}
 function r(x,y,w,h,f){a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'"/>'}
 function c(x,y,b,f){a+='<circle cx="'+x+'" cy="'+y+'" r="'+b+'" fill="'+f+'"/>'}
 function g(x,y,k=1,u=''){a+='<g transform="translate('+x+' '+y+') scale('+k+') '+u+'">'}
 function z(){a+='</g>'}
 function star(x,y,k,f){g(x,y,k);p("M0 -12L3 -3 10 0 3 3 0 12 -3 3 -10 0 -3 -3Z",f);z()}
 r(0,0,960,540,[rose,"#fe8061","#d45757","#903e59","#533659",ink][t+(e?1:0)])
 c(329-t*19,63+t*14,58,milk)
 for(let j=0;j<30;j++)star((j*159+23)%960,(j*57)%111,.16+j%4*.06,milk)
 for(let j=0;j<12;j++){
  let x=j*96-80,h=(j*43+t*17)%81+9
  g(x,h)
  p("M-140 160L0 0 145 160Z","#68516b")
  p("M0 0L-21 80 110 123Z",pine)
  p("M-49 56L0 0 38 42 4 22 -2 35 -7 23Z",milk);z()
 }
 function tree(x,y,k){
 g(x,y,k);r(-2,-36,4,36,ink)
 p("M0 -112L-25 -12H25Z",pine);p("M0 -112V-12H25Z",ink)
 p("M0 -112L-14 -56 0 -71 9 -65Z",milk);z()
 }
 for(let j=0;j<65;j++)tree(j*15,145,.15+((j*47+t*3)%29)/100)
 r(0,143,960,397,e?blue:sea)
 for(let j=0;j<168;j++){
 let x=(j*193+t*29)%1027-45,y=(j*j*17+9*j)%390+146
 r(x,y,10+j%44,1+j%3,Math.abs(x-312+t*19)<42?(j%2?rose:gold):[blue,pine,blue,foam][j%4])
 }
 function ice(x,y,k){
 g(x,y,k);p("M-85 0L12 -13 88 4 15 16 -85 6Z",blue);p("M-85 0L12 -13 88 0 15 10Z",foam);p("M-85 0L12 -13 55 -6 -5 -7Z",milk);z()
 }
 for(let j=0;j<13+t*3;j++)ice((j*247+t*54)%1040-40,153+(j*83)%390,.25+j%6*.14)
 p("M530 173L748 122H960V238L735 216Z",ink)
 p("M530 173L748 119H960V204L735 198Z",milk)
 for(let j=0;j<7;j++)tree(849+21*j,157+j*4,.79+j%3*.31)
 function house(x,y,k){
 g(x,y,k)
 r(-33,-88,13,47,ink);r(-47,-57,94,57,red);r(10,-57,37,57,ink)
 p("M-64 -48L-17 -99 24 -48Z",red)
 p("M-17 -99H33L69 -48H24Z",pine)
 p("M-69 -49L-18 -106H35L75 -49H64L28 -94H-16L-58 -49Z",milk)
 r(-34,-35,21,35,ink);r(-5,-34,12,17,gold);r(21,-34,13,17,gold)
 c(-17,-65,7,gold);z()
 }
 house(799,168,[.86,.55,1,1.26,.94][t])
 if(t===1||t===4)house(873,184,.75)
 if(t===3) {r(789,4,14,20,ink);c(796,6,7,gold)}
 function person(x,y,k,f,flip=1,dance=false){
 g(x,y,k,'scale('+flip+' 1)')
 p("M-12 -31L-6 -5H-16V0H-1L4 -30ZM3 -31L11 0H26V-5H17L15 -32Z",ink)
 p("M-8 -69L9 -68 24 -20H-23Z",f)
 r(-19,-30,39,4,gold);star(1,-44,.7,ink)
 p("M-9 -67L-32 -53 -26 -46 0 -56Z",f)
 if(dance){p("M6 -67L25 -57 40 -77 46 -70 29 -42 3 -53Z",f);c(44,-76,5,ink)}
 else p("M3 -67L24 -43 14 -39 -3 -57Z",f)
 c(0,-79,13,ink);c(6,-78,10,rose);c(10,-80,1.8,ink)
 p("M-16 -80L-9 -96 9 -96 16 -84Z",f);c(-5,-97,5,gold)
 p("M12 -71L-13 -72 -42 -84 -63 -79 -40 -78 -15 -63 9 -65Z",gold)
 z()
 }
 person(714,185,.56,ink,-1,true)
 if(t===1||t===4)person(673,178,.48,red,-1,true)
 let X=409,Y=348
 if(e){p("M0 289L322 204 828 243 960 371V540H0Z",foam);p("M0 331L355 214 805 257 960 432V540H0Z",milk)}
 const strips=[-2,2,-1,1,0].filter((v,j)=>!s.g[j]).sort((a,b)=>a-b)
 let shift=(strips[0]+strips[n-1])/2
 function loc(u,v){return [X+.88*u-.9*v,Y+.33*u+.43*v]}
 function plane(y){a+='<g transform="matrix(.88 .33 -.9 .43 '+X+' '+(Y+y)+')">'}
 for(let depth=22;depth>=0;depth-=2){
 plane(depth)
 r(-55*n,-143,110*n,286,depth===0?ink:depth===10?gold:depth>10?ink:"#aa432d")
 z()
 }
 plane(0)
 for(let b of strips){
 g((b-shift)*110,0)
 r(-53,-140,106,280,red);r(-49,-136,98,272,gold);r(-45,-132,90,264,ink)
 for(let j=-1;j<=1;j++){
 g(0,j*86)
 p("M0 -42L43 0 0 42 -43 0Z",b%2?blue:red)
 for(let m=0;m<4;m++){
 g(0,0,1,'rotate('+m*90+')')
 p("M0 -36L9 -19 0 -4 -9 -19Z",milk)
 p("M15 -15L30 -15 30 -30 15 -30Z",gold)
 z()}
 c(0,0,8,gold);c(0,0,4,ink);z()
 }
 z()}
 z()
 if(e===2){
 for(let j=0;j<n;j++)for(let q=-1;q<=1;q++){
 let [x,y]=loc((j-(n-1)/2)*110,q*88)
 g(x,y,.94);c(0,0,23,milk);c(0,-3,18,ink);c(0,-4,14,red);c(-5,-8,4,gold);r(25,-19,3,33,milk);c(26,-19,5,milk);z()
 }
 }else{
 let crew=[]
 if(!e){
 crew.push([-22,44,red,1],[23,-38,milk,-1])
 }else for(let j=0;j<n;j++){
 let u=(j-(n-1)/2)*110
 crew.push([u-23,30,j%2?ink:red,1],[u+23,-30,j%2?red:milk,-1])
 }
 crew.sort((a,b)=>loc(...a)[1]-loc(...b)[1])
 for(let [u,v,f,d] of crew){
 let [x,y]=loc(u,v)
 g(x,y);p("M-23 0L0 -7 26 0 0 7Z",pine);z()
 person(x,y,e?.88:1.15,f,d,true)
 }
 }
 for(let j=0;j<54+t*10;j++)star((j*137+19*t)%960,(j*j*3+j*31+13*t)%540,.13+j%5*.075,milk)
 return a+'</svg>'
}
