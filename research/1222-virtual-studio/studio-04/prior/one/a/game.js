function start(){return {bend:0,pulls:0,words:0,dust:0,last:"The last boat before freeze-up. Your brother holds Ma’s ashes in her good biscuit tin. He stayed to nurse her. You came back yesterday."}}
function options(s){
 let a=["Pull for town",["Ask about her last day","Ask what he needs","Offer him your room","Ask him to stay till spring","Give him your key"][s.words]]
 if(!s.dust) a.push("Scatter her ashes here")
 return a
}
const places=["the reed beds","the mill race","the deep pool","the net poles","the ferry chain"]
function act(s,i){
 if(s.bend>=5||!options(s)[i])return s
 if(i===0)s.last=["The oar catches in a raft of leaves. Your brother clears it with his boot.","You pull hard enough to split the seam of your coat. He sees it go.","You’ve made the town current. You’ll be in time for the service.","You pass the long queue at the public steps.","You bring her boat right up to the chapel wall."][s.pulls++]
 if(i===1)s.last=["“She asked me to wash her hair. I did it twice, just to keep her talking.”","“A bed where I can’t hear that little bell. Sometimes I still get up to answer it.”","“That narrow thing? You still got the stars stuck on the ceiling?”","“I’d like that. What about your landlord?”","He slips the key onto the string round his neck."][s.words++]
 if(i===2){s.dust=s.bend+1;s.last=["A thread of ash catches on each reed.","The wheel turns once in a cloud of white.","For a moment you can see the whole slow turn of the pool.","The wet ropes go pale. He draws a finger along one.","The chain rattles under the hull as the last of her goes over."][s.bend]}
 s.bend++
 return s
}
function view(s){
 const ended=s.bend===5,town=s.pulls>=3
 let end="",text=s.last
 if(ended){
 end=town?(s.dust?"The empty tin":"Under the chapel floor"):(s.dust?"At the island stove":"One more night together")
 text+="\n"+(town?(s.dust?"At the service you pass the tin round. People put in slips of paper.":"The sexton lifts a square of oak. The tin fits with an inch to spare."):(s.dust?"From the island hut you can just hear the hymns. You melt snow in the tin.":"The service goes ahead without you. In the island hut you set her on the warm bricks."))+" "+["Your brother goes out alone for a smoke.","You touch his hair, still damp under his cap.","He sleeps through the bells.","He asks if you could pick him up on Sunday.","He starts making plans for a garden.","He tries the word “home” out loud."][s.words]
 }else{
 let need=3-s.pulls
 text+="\nAt "+places[s.bend]+". "+(5-s.bend)+" bends left. "+(need>5-s.bend?"You’ll miss the service and sleep in the island hut.":need>0?need+" more pull"+(need===1?"":"s")+" to reach Ma’s service. Otherwise you’ll sleep on the island.":"Town is certain. Each pull brings you closer to the chapel.")
 }
 return {svg:printRiver(s),text,actions:ended?[]:options(s),end}
}
function printRiver(s){
 let n=s.bend,r=s.pulls,d=s.dust,w=s.words
 const ink="#141e35",blue="#28516a",ice="#a5d3c7",paper="#ffe9bb",red="#e74629",rose="#b04140",gold="#ffae40"
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">'
 function p(c,v){out+='<path fill="'+c+'" d="M'+v+'Z"/>'}
 function oval(c,x,y,a,b=a){out+='<ellipse fill="'+c+'" cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"/>'}
 function group(x,y,a=1,b=a){out+='<g transform="translate('+x+' '+y+') scale('+a+' '+b+')">'}
 function close(){out+='</g>'}
 let seed=88
 function rand(m){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*m)}
 p([red,red,"#d84131",rose,"#89354a","#562a49"][n],"0 0H960V540H0")
 let sun=615-48*n
 oval(n<4?paper:gold,sun,119+20*n,101)
 for(let j=0;j<35;j++){
 let x=rand(1020)-80,y=rand(152)
 p(j%3?gold:red,x+" "+y+"l"+(22+rand(133))+" -3 -34 3Z")
 }
 p(rose,"0 86L111 129 180 114 287 166 374 147 452 190 622 145 668 158 812 85 891 121 960 91V241H0")
 p(blue,"0 115L96 133 197 191 329 173 463 212 545 199 724 192 849 148 960 144V250H0")
 function fir(x,y,h,c){
 group(x,y,h/100)
 p(c,"0 -100L-12 -56 -6 -60 -20 -32 -10 -36 -28 -7 -3 -13 -2 0H3L3 -12 23 -8 12 -29 20 -27 7 -62 12 -58")
 close()
 }
 for(let j=0;j<100;j++){let x=rand(960);fir(x,243,24+rand(50)+Math.max(0,Math.abs(480-x)-300)*.45,ink)}
 group(844-43*r,228,0.62+r*.132)
 for(let k=-2;k<3;k++){
 let x=k*51
 group(x,0)
 p(paper,"-23 0V-32L0 -58 23 -32V0")
 p(ink,"-30 -30L0 -63 31 -30 24 -29 0 -51 -20 -28")
 p(rose,"2 -49L23 -31V0H2")
 if(!k){p(ink,"-14 -35V-98L-19 -96 0 -169 19 -96 14 -98V-35");oval(gold,0,-84,6)}
 p(gold,"-15 -23h9v14h-9M8 -23h8v14h-8")
 close()
 }
 close()
 p(ink,"0 207Q259 216 385 235L625 226 960 212V540H0")
 p(blue,"0 247L960 237V540H0")
 for(let j=0;j<245;j++){
 let y=248+rand(300),x=rand(1040)-110,h=2+rand(7)
 p(Math.abs(x-sun)<80+rand(70)?(j%2?gold:paper):j%5?ink:ice,x+" "+y+"l"+(35+rand(140))+" -4 -30 "+h+"Z")
 }
 group(42+n*28,271,.65+n*.067)
 p(ink,"-260 0L-70 -57 63 -29 149 -4 89 4")
 for(let j=0;j<9;j++)fir(-110+j*18,-26,50+rand(120),ink)
 p(rose,"30 -19V-60L59 -91 96 -57V-19")
 p(ink,"15 -55L55 -99 113 -54 92 -54 56 -84 30 -52M73 -77V-103H84V-65")
 p(gold,"46 -55h18v19H46")
 close()
 for(let j=0;j<6;j++){
 group(196+j*42-n*24,42+Math.abs(3-j)*13,.65+rand(6)/10)
 p(ink,"-24 -10Q-9 -11 0 1Q10 -7 24 -4Q10 -4 0 9Q-10 -6 -24 -10")
 close()
 }
 group(r*24-44,0)
 oval(ink,482,452,343,21)
 p(ink,"117 360Q464 411 848 339L787 421Q537 476 218 442Z")
 function figure(x,y,a,c){
 group(x,y,a,1)
 p(ink,"-91 135L-72 38 -36 4 7 2 40 63 108 88 132 142")
 p(c,"-80 126L-65 42 -35 10 10 18 30 80 87 99 119 144")
 p(paper,"-27 -46L16 -51 23 -27 35 -14 24 -13 19 4 -5 4 -9 18 -34 -1")
 p(ink,"-35 3L-46 -43Q-37 -83 6 -67L24 -41 -14 -33 -12 -10 -22 -18 -21 0M10 -26L19 -28 14 -23")
 p(c,"-48 -35L-39 -67Q-12 -92 18 -63L27 -45")
 p(ink,"-48 -42L26 -54 29 -44 -49 -32")
 p(ink,"-51 2L18 8 20 23 -55 13M-29 40L4 76 88 60 101 79 3 107 -43 84")
 p(paper,"87 61L111 56 118 68 99 79")
 for(let j=0;j<7;j++)p(ink,(-63+4*j)+" "+(67+5*j)+"l-9 40 1 -23")
 close()
 }
 figure(360+w*6,264,1,gold)
 figure(629-w*6,270,-1,red)
 p(red,"325 266Q266 223 225 253T100 232Q155 298 222 272T320 277")
 group(520-w*6,346)
 p(ice,"-28 -34H28V23H-28")
 p(blue,"-26 -29H-9V23H-26M16 -31H26V23H16")
 oval(d?ink:gold,0,-34,30,6)
 oval(paper,3,-5,10,14)
 close()
 if(d)for(let j=0;j<127;j++){
 let u=rand(375),y=306-u*.47-rand(13+u*.22)+26*Math.sin(u/66)
 p(paper,(520-w*6-u)+" "+y+"l"+(2+rand(10))+" -3 -4 6Z")
 }
 p(red,"117 360Q464 411 848 339L832 360Q478 427 143 382")
 p(paper,"116 355Q496 403 850 334L847 342Q478 412 120 363")
 p(blue,"207 409Q465 451 765 395L739 408Q448 459 207 409")
 p(ink,"467 317L485 332 259 488 215 487 233 459")
 p(gold,"466 319L473 325 240 483 216 485 238 462")
 close()
 for(let j=0;j<15+n*6;j++){
 let x=rand(1100)-120,y=475+rand(74)
 p(ice,x+" "+y+"l72 -9 52 6 -60 10Z")
 }
 for(let j=0;j<n*27;j++)oval(paper,rand(960),rand(540),1+rand(3))
 return out+"</svg>"
}
