function start(){return {notes:[]}}
function act(s,i){if(s.notes.length<5 && [0,1,2].includes(i))s.notes.push(i);return s}
function view(s){
 const a=[0,2,1,0,2],b=[2,1,2,1,0],n=s.notes.length,p=['low','middle','high']
 const parts=s.notes.map((v,k)=>v===a[k]?0:v===b[k]?1:2)
 const counts=[0,1,2].map(i=>parts.filter(v=>v===i).length)
 const lead=counts.findIndex(v=>v>=3),last=parts[n-1]
 const scenes=[
 'After twelve dark years the Lyric opens with a silent cartoon. Nell, the old usher, whistles for the canary. Jo, still in his school coat, joins in.',
 'The bird steps out on a chimney. Nell used to whistle this part alone, checking the seats for lost things.',
 'Its first flight carries it over the laundry. Jo whistles through the gap where his front teeth should be.',
 'The bird finds a light on above the bakery. Somebody behind you starts tapping a shoe.',
 'All the windows light up. The canary opens its beak for the last note.'
 ]
 const response=['Nell leans close to hear the two of you sound like one.','Jo beams. You caught his pitch.','Three different notes ring together. Even the seat backs buzz.']
 let text=(n?response[last]+' ':'')+scenes[n]
 if(n<5)text+=' Nell sings '+p[a[n]]+', Jo sings '+p[b[n]]+'. Match either for a duet or fill the gap for a chord.'
 let end=''
 if(n===5){
 end=['The usher’s tune','A song for the stalls','The walls sing','A little of each'][lead<0?3:lead]
 text=response[last]+' '+([
 'You kept finding Nell’s line. When the lights rise she teaches you the verse she made up for sweeping the aisles. Jo supplies the rhymes.',
 'You followed Jo’s crooked tune. On the way out he calls to his classmates, “That’s the other half of my whistle!” They make room on the steps.',
 'You held the harmony together. Outside, you hear three separate whistles from three different streets, all hitting the chord at the corner.',
 'Sometimes you doubled a voice, sometimes you threaded a third between them. As the credits roll, Jo names your part “the stitching.” Nell asks if you’ll do it again next week.'
 ][lead<0?3:lead])
 }
 const gold='#ffb62e',mint='#50e6d1',rose='#ff7290',ink='#170e2b'
 let g='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><linearGradient id="night" x2="0" y2="1"><stop stop-color="#182552"/><stop offset="1" stop-color="#b45075"/></linearGradient><linearGradient id="velvet"><stop stop-color="#480d32"/><stop offset=".62" stop-color="#ba2947"/><stop offset="1" stop-color="#570e32"/></linearGradient><clipPath id="frame"><rect x="120" y="47" width="720" height="323" rx="14"/></clipPath></defs>'
 function r(x,y,w,h,c,t=0){g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+t+'" fill="'+c+'"/>'}
 function o(x,y,d,c){g+='<circle cx="'+x+'" cy="'+y+'" r="'+d+'" fill="'+c+'"/>'}
 function f(d,c,stroke='none',w=1){g+='<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'}
 function label(x,y,v,c,size){g+='<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="'+size+'" letter-spacing="2" fill="'+c+'">'+v+'</text>'}
 r(0,0,960,540,ink)
 for(let side of [0,1]){
 g+='<g transform="translate('+side*960+' 0) scale('+(side?-1:1)+' 1)">'
 for(let j=0;j<5;j++)r(j*22-6,0,28,425,'url(#velvet)',13)
 f('M0 0H480Q285 74 0 100Z','url(#velvet)','#e5954e',4)
 for(let j=0;j<9;j++)o(99,115+28*j,4,'#ffd784')
 g+='</g>'
 }
 r(115,42,730,333,'#ffcf83',18)
 g+='<g clip-path="url(#frame)">'
 r(120,47,720,330,'url(#night)')
 for(let j=1;j<55;j++){let x=120+(j*211)%720,y=52+(j*89)%213
 f('M'+x+' '+y+'l2 5 4 1-4 1-2 5-1-5-4-1 4-1Z','#ffe9b3')}
 o(715,157,75,'#ffe5a0')
 for(let j=0;j<15;j++){
 let x=106+51*j,y=240+(j*37)%73
 r(x,y,53,140,'#41284e')
 f('M'+x+' '+y+'l26 -25 27 25Z','#382141')
 r(x+7,y-33,8,27,'#382141')
 for(let h=0;h<3;h++)for(let l=0;l<2;l++)r(x+10+19*l,y+12+24*h,10,14,(j+l+h)%5<=n?'#ffc75f':'#221837')
 }
 if(n===2){f('M160 294Q330 345 566 293','none','#fff0be',2);for(let x of [273,333,453,510]) f('M'+x+' '+(319-Math.pow(x-350,2)/1400)+'l28 -2 5 27 -26 4Z','#ffeab4')}
 f('M104 355L263 310 367 350 478 319 606 366 764 294 866 350V385H104Z',ink)
 r(187,288,74,74,ink);r(180,283,88,12,'#28153c')
 const bx=[231,246,398,542,711,707][n],by=[240,236,271,266,251,249][n]
 g+='<g transform="translate('+bx+' '+by+') scale('+(n>=4?-1:1)+' 1)">'
 f('M-20 24l-6 19h-10M3 25l4 18h10','none',gold,4)
 f('M-20 6L-109 -7 -91 7 -104 17 -30 22Z','#ff871f')
 f('M-75 -9Q-25 3 -11 -35C14 -94 85 -45 51 6Q11 75 -75 -9Z','#ffda42')
 f(n===2||n===3?'M9 7Q-53 8 -69 -77L-48 -56 -51 -75Q6 -46 9 7Z':'M9 -4Q-4 36 -64 8Q-21 -19 9 -4Z','#fa941d')
 o(31,-31,8,ink);o(33,-34,3,'white');o(24,-14,7,'#f57935')
 f('M55 -29L81 -37 60 -21 78 -14 53 -16Z','#ff8336')
 g+='</g>'
 g+='</g>'
 r(319,64,322,126,'#161637',12)
 for(let k=0;k<3;k++){let y=161-34*k;r(386,y-1,236,2,'#61577e');label(354,y+4,p[k].toUpperCase(), '#fff3cd',10)}
 for(let k=0;k<5;k++){
 let x=410+k*48
 if(k===n)r(x-21,73,42,108,'#504267',9)
 if(k>n){o(x,127,3,'#9b8eb3');continue}
 o(x,161-34*a[k],9,gold);o(x,161-34*b[k],9,mint)
 if(k<n)g+='<circle cx="'+x+'" cy="'+(161-34*s.notes[k])+'" r="13" fill="none" stroke="'+rose+'" stroke-width="4"/>'
 }
 label(480,29,'◆   L Y R I C   ◆','#ffd281',17)
 for(let j=0;j<16;j++){o(j*65,410+(j%3)*5,22,'#3a1a39');r(j*65-30,428,62,86,'#82213f',20)}
 for(let j=0;j<7;j++){
 let x=60+140*j,y=444+(j%2)*6,c=[gold,rose,mint][j-2]||'#91314a'
 o(x,y,38,c);o(x,y+4,37,ink)
 if(j===2)for(let z=-1;z<=1;z++){o(x+22*z,y-24,18,gold);o(x+22*z,y-20,17,ink)}
 if(j===4){f('M580 432Q595 377 655 414L666 427Z',mint);o(615,401,8,mint)}
 r(x-61,y+25,122,116,c,34);r(x-61,y+30,122,116,'#421635',34)
 if(j>=2&&j<=4)label(x,515,['NELL','YOU','JO'][j-2],c,17)
 }
 return {svg:g+'</svg>',text,actions:n===5?[]:p.map(v=>'Whistle '+v),end}
}
