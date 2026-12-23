function start(){return {n:0,p:1,rail:0,pin:0,swap:0,print:0}}
function act(s,i){
 switch(s.n++){
 case 0:s.p=i;break
 case 1:s.rail=i;break
 case 2:s.pin=i;break
 case 3:s.swap=i;if(i)s.p=1-s.p;break
 case 4:s.print=i
 }
 return s
}
function view(s){
 const {n,p,rail,pin,swap,print}=s,done=n===5
 const who=p?'Papa':'You',other=p?'You':'Papa'
 const place=rail?'the valley':'the new doors'
 let text,actions=[],end=''
 switch(n){
 case 0:
 text='“Shall I take it?” Papa offers. It’s opening night at the summit. He hung the observatory doors. You’re its first astronomer. One glass plate survived the climb.'
 actions=['Show him the shutter','“I want one of you.”'];break
 case 1:
 text=p?'Papa gives you his good side. “I suppose you’ll want the doors in.” Down in the valley the first lamps are coming on.':'Papa takes the bulb in both hands. “Now where do you want your mountain?”'
 actions=['Frame the doors','Look down toward home'];break
 case 2:
 text=(rail?'Between the peaks you can just pick out the bend in your road. ':'One door hangs a thumb lower than the other. ')+ 'Papa has folded a prize ribbon from your first set of plans. “First place. Highest house in the parish.”'
 actions=['Pin it on Papa','Pin it on me','Save it in the camera case'];break
 case 3:
 text=['Papa smooths the little paper tails.','The crease of a staircase runs across your heart.','The ribbon fits neatly in the space left by the broken plates.'][pin]+' '+(p?'He squints. “Are you sure you don’t want a turn?”':'Papa draws a square in the air. “Does my head fit too, if we trade?”')
 actions=['Keep our places','Trade places'];break
 case 4:
 text=(swap?(p?'Papa’s head fits with an inch to spare. ':'Papa passes you on the left, careful of the tripod. '):(p?'Papa buttons his coat. ':'You plant your heels. '))+(p?'You hold':'Papa holds')+' the bulb. A minute with the shutter open. Enough time to walk into the picture halfway through.'
 actions=[p?'Take Papa’s portrait':'Let Papa take mine',p?'Join him halfway':'Wave him in halfway','Clear the frame for the whole minute'];break
 case 5:{
 let detail=pin===2?'The ribbon stays folded in its velvet bed.':(!print&&pin===1-p||print===1)?'On the paper tails you can count the steps to the dome.':'The ribbon rustles behind the camera.'
 if(!print){
 end=p?'The joiner':'The astronomer'
 text=(p?'Papa has kept perfectly still except for his left thumb. He rubbed a button the whole minute.':'Your chin is up at exactly the angle Papa used to hold it to tie your scarf.')+' '+detail
 }else if(print===1){
 end=rail?'Light through wool':'A double portrait'
 text=(p?'Papa is solid. You can see ':'You came out sharp. You can see ')+(rail?'the road home':'the grain of the door')+(p?' through your coat.':' through Papa’s coat.')+' “We’ll need two prints,” he says.'
 }else{
 end=rail?'The road up':'Opening night'
 text=(rail?'A cart lamp has drawn a little stitch of light along the road.':'On the print the doors hang level. The whole mountain leans a little to the left.')+' Papa writes both your names on the back.'
 }
 break}
 }
 return {svg:scene(s),text,actions,end}
}
function scene(s){
 const {n,p,rail,pin,print}=s,done=n===5
 const ink='#151733',sky='#28336a',blue='#465898',haze='#939ad2',ice='#b7e2e7',cream='#fff1c8',gold='#ffc565',red='#e55037',wine='#912f3e',skin='#ee9965',teal='#259096'
 let a='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><linearGradient id="d" x2="0" y2="1"><stop stop-color="'+ink+'"/><stop offset=".65" stop-color="'+blue+'"/><stop offset="1" stop-color="'+red+'"/></linearGradient></defs>'
 function path(d,f,l='none',w=1){a+='<path d="'+d+'" fill="'+f+'" stroke="'+l+'" stroke-width="'+w+'"/>'}
 function line(d,c,w=1){path(d,'none',c,w)}
 function rect(x,y,w,h,c){a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'}
 function dot(x,y,r,c){a+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'}
 function group(t,o=1){a+='<g transform="'+t+'" opacity="'+o+'">'}
 function close(){a+='</g>'}
 rect(0,0,960,540,'url(#d)')
 for(let j=1;j<129;j++){
 let x=(j*147.31)%960,y=(j*j*7.38)%240
 dot(x,y,j%4*.4+.5,cream)
 if(j%13===0)line('M'+x+' '+(y-6)+'v12m-5 -6h10',cream)
 }
 path('M768 55 A42 42 0 1 0 821 109 A48 48 0 0 1 768 55',cream)
 path('M0 310L172 151 282 243 379 169 524 290 639 215 692 232 810 160 960 260V540H0Z',haze)
 path('M281 244L379 169 442 222 379 201 355 228 343 219ZM609 242L639 215 692 232 810 160 874 203 820 188 790 217 798 199 699 252Z',ice)
 path('M0 142L109 205 191 175 327 278 492 348 635 317 766 252 856 219 960 137V540H0Z',sky)
 path('M0 219L124 237 232 308 488 378 701 321 960 205V540H0Z',ink)
 for(let j=0;j<56;j++){
 let x=282+(j*67.2)%480,y=380-Math.abs(x-493)*.19+(j*j*3.17)%36
 rect(x,y,2+j%6,2+j%3,j%3?gold:cream)
 }
 line('M324 360Q682 403 490 408T360 439',haze,2)
 if(done&&print===2)line('M441 382l50 6',gold,4)
 rect(0,438,960,102,ice)
 path('M0 465L960 444V478L642 470 290 504 750 497 520 540H0Z',haze)
 for(let x=35;x<960;x+=121)rect(x,388,9,76,ink)
 rect(0,383,960,11,ink);rect(0,381,960,3,cream)
 group('translate('+(rail?-443:-49)+' 0)')
 path('M0 224A245 208 0 0 1 490 224Z',teal)
 path('M81 71Q267 -78 438 97L415 111Q209 21 81 71',ice)
 path('M245 16Q368 62 351 222H266Q294 72 221 18Z',ink)
 for(let j=0;j<4;j++)line('M245 17Q'+(j*142-68)+' 60 '+(j*150+16)+' 224',sky,3)
 group('rotate(-27 313 109)')
 rect(303,85,184,46,ink);rect(303,86,184,9,cream);rect(303,95,184,17,gold)
 for(let x of [334,445,477])rect(x,80,11,56,red)
 close()
 rect(0,209,492,258,wine);rect(0,232,399,233,red)
 for(let y=255;y<465;y+=28)line('M0 '+y+'h397',wine,2)
 rect(0,200,501,19,ink);rect(0,197,501,6,cream)
 rect(89,242,240,225,ink);rect(99,251,221,216,gold)
 for(let j=0;j<2;j++){
 group('translate('+(100+j*112)+' '+(251+j*(done&&print===2?0:5))+')')
 rect(0,0,106,215,sky)
 for(let x=8;x<106;x+=18)line('M'+x+' 0v215',ink,2)
 rect(12,16,82,58,gold);rect(17,20,72,50,cream)
 line('M53 20v51M12 46h80',wine,5)
 dot(j?16:90,130,7,gold)
 close()
 }
 path('M65 466H363L407 489H34Z',ink)
 close()
 function person(dad,x,scale,opacity){
 group('translate('+x+' 540) scale('+(dad?scale:-scale)+' '+scale+')',opacity)
 const coat=dad?blue:teal,scarf=dad?gold:red
 path('M-154 12L-133 -135Q-130 -175 -58 -196L-30 -230 39 -227 52 -199Q113 -174 122 -144L142 12Z',ink)
 path('M-110 8L-111 -140Q-99 -177 -49 -189L-8 -144 49 -192 97 -159 116 7Z',coat)
 path('M-73 -178L-7 -118 61 -179 34 -96 11 -106V0H-6V-106L-44 -95Z',ink)
 for(let y=-83;y<0;y+=31)dot(3,y,5,gold)
 path('M-57 -295Q-18 -348 52 -302L57 -267 74 -238 56 -235Q51 -193 18 -189L-37 -202Z',skin)
 path('M5 -301L47 -294 56 -264 73 -239 49 -237 43 -218 21 -226Z',gold)
 dot(-29,-251,16,red)
 dot(33,-264,4,ink);line('M19 -275l24 -3',ink,5)
 if(dad){
 path('M-60 -300L2 -301 -12 -260 -30 -268 -32 -234 -50 -227Z',cream)
 path('M-27 -245Q-3 -204 20 -232L46 -239 68 -225 51 -224Q45 -179 -3 -181L-34 -205Z',cream)
 line('M27 -220l18 2',wine,3)
 path('M-75 -293Q-75 -362 -5 -359Q43 -361 57 -306L81 -300 84 -291Z',ink)
 path('M-73 -306Q-20 -321 56 -314L57 -303 -74 -292Z',red)
 }else{
 dot(-57,-251,42,ink)
 path('M-65 -247Q-95 -349 3 -345Q63 -343 65 -288L31 -300Q22 -273 -18 -261L-37 -274Z',ink)
 path('M-74 -289Q-62 -372 28 -346L57 -317Q-12 -331 -74 -289',red)
 dot(-28,-232,7,gold)
 line('M31 -223q12 7 22 0',wine,4)
 }
 path('M-51 -220Q2 -190 56 -210L65 -180 -12 -157 -66 -187Z',scarf)
 path('M-21 -176L-48 -44 -83 -56 -54 -194Z',scarf)
 line('M-78 -69l32 11M-76 -77l32 11M-52 -206Q6 -181 53 -199',cream,3)
 if(n>=3&&pin===(dad?0:1)){
 group('translate(65 -121) rotate(-12)')
 path('M-16 9L-20 66 -9 57 1 66 3 20 19 57 23 46 34 49 16 5Z',cream)
 for(let j=0;j<12;j++){group('rotate('+j*30+')');path('M0 0L-7 -21 5 -26Z',j%2?ice:cream);close()}
 dot(0,0,12,gold);line('M-12 25v18h6v6h6',blue,2);close()
 }
 close()
 }
 const x=rail?236:589
 if(n===0){person(true,650,.96,1);person(false,877,.76,1)}
 else if(!done||print!==2){
 person(p,x,1,1)
 if(done&&print===1)person(!p,x+208,.91,.48)
 }
 for(let j=0;j<230;j++)rect((j*61.9)%960,(j*j*13.76)%540,j%5+1,1,'#ffffff33')
 for(let j=0;j<4;j++){
 group('translate('+(j%2?960:0)+' '+(j>1?540:0)+') scale('+(j%2?-1:1)+' '+(j>1?-1:1)+')')
 line('M23 61V23H61',cream,3);close()
 }
 if(done){
 for(let [i,c] of [ink,sky,blue,haze,ice,cream,gold,red,wine,skin,teal].entries())a=a.split(c).join(['#101927','#23354d','#536783','#94a8b9','#bed0d8','#fff7db','#e6d6b1','#73899b','#384559','#c4bca8','#617b91'][i])
 }
 return a+'</svg>'
}
