function start(){return {notes:[]}}
function keys(a){return [0,1,2].filter(k=>Math.abs(k-(a.length?a[a.length-1]:1))<2)}
function act(s,i){let k=keys(s.notes)[i];if(k!==undefined&&s.notes.length<5)s.notes.push(k);return s}
function view(s){
 const a=s.notes,n=a.length,last=n?a[n-1]:1,u=a.join(''),dad='01010',kid='21212',D=u.includes('010'),K=u.includes('212'),pitch=['Low','Middle','High']
 let t=[
 'Dad remembers my fly was open the last time I pumped the dragon. Nineteen years later the cinema’s full again. I hold his wrist steady on the slide and work the bellows. He wants his old door call in gold. My girl drew her school whistle in blue. Hold or move one rung.',
 'The paper neck unfolds a joint with each squeeze. The slide can move one rung or stay put. Either call can get an answer with three matching notes in a row.',
 'Dad’s cuff slips down. I catch it with my little finger before it goes into the teeth. The dragon can still hold a note or climb or drop one rung.',
 'Two folds to open. My girl stands on the very seat where Dad used to spread his jacket for me.',
 'One fold left. Dad’s wrist is warm now. Under my palm I feel him marking the beat with one tendon.'
 ][n]
 let answer=D&&K?'The old ushers and the school benches whistle over each other.':D?'Somebody by the doors whistles through two fingers.':K?'Six kids whistle through the gaps in their teeth.':u.includes('101')||u.includes('121')?'A thin whistle comes from the middle stalls.':'The seat springs squeak in tune.'
 if(n>=3&&n<5)t=answer+' '+t
 let end=''
 if(n===5){
  if(u===dad){end='Doors open';t='All along the back wall, the old ushers whistle the door call. Dad leans out of the booth to count them. My girl tugs his belt. “You missed you.”'}
  else if(u===kid){end='School’s out';t='The school benches answer in one enormous breath. Dad tries it. Just air. My girl shows him how to tuck his bottom lip over the plate.'}
  else if(D||K||u.includes('101')||u.includes('121')){
   end=D?'At the doors':K?'Up in the gods':'Half a tune'
   t=answer+' '+(D?'Dad’s fingers keep moving under mine. My girl sings the last two notes back wrong, on purpose. He does it her way.':K?'My girl turns round to check we heard. Dad puts his hand flat to the glass. She fits hers over it from eight rows away.':'Dad knows the sound. “That’s your aunt. Can’t carry the ends.” My girl whistles the ends for her.')
  }else if(new Set(a).size===1){end='The foghorn';t='A long low laugh rolls out of the dark. Dad folds my little finger back round the handle. “That’s how we used to call your mother off the ferry.”'}
  else {end=['Down in the stalls','Level with the booth','Up in the rafters'][last];t='No one whistles. Then a man in the aisle draws our dragon’s neck in the air with his cane. My girl follows it with her chin. Dad follows her with his.'}
 }
 const ink='#21172f',gold='#e89319',blue='#08789a',cream='#fff2c2',x=i=>195+i*110,y=k=>276-k*84
 let v='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><radialGradient id="lamp"><stop stop-color="#fffde1"/><stop offset="1" stop-color="#ffdc91"/></radialGradient><linearGradient id="velvet"><stop stop-color="#521633"/><stop offset=".6" stop-color="#d54336"/><stop offset="1" stop-color="#661930"/></linearGradient></defs>'
 function p(d,c=ink,b='none',w=1){v+='<path d="'+d+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'}
 function o(X,Y,r,c){v+='<circle cx="'+X+'" cy="'+Y+'" r="'+r+'" fill="'+c+'"/>'}
 function label(X,Y,T,c,size){v+='<text x="'+X+'" y="'+Y+'" text-anchor="middle" font-family="sans-serif" font-size="'+size+'" font-weight="bold" fill="'+c+'">'+T+'</text>'}
 p('M0 0H960V540H0Z','#391730')
 p('M83 0H877L898 383H62Z','#a53a32')
 p('M109 24H851L860 362H100Z',ink,'#eda957',5)
 p('M121 35H839L845 346H115Z','url(#lamp)')
 for(let i=0;i<2;i++){
 v+='<g transform="'+(i?'translate(960 0) scale(-1 1)':'')+'">'
 for(let j=0;j<5;j++)p('M'+(j*29)+' 0 Q'+(j*21)+' 145 32 230 Q'+(j*31)+' 290 '+(j*26)+' 402 H-40V0Z','url(#velvet)')
 p('M0 215L48 226L46 243L0 236Z','#efac45')
 p('M43 237Q72 259 59 292L49 320H71L63 293','#e6a14a','#e6a14a',3)
 v+='</g>'
 }
 for(let i=0;i<95;i++)o(133+(i*167)%690,41+(i*i*37)%296,i%3*.6,'#eec785')
 for(let k=0;k<3;k++)p('M165 '+y(k)+'H805','none','#dfbb83',1.6)
 label(214,65,'DOOR CALL', '#a75217',15);label(218,327,'SCHOOL',blue,15)
 for(let j=1;j<=5;j++){
 let X=x(j)
 for(let k=0;k<3;k++){
 let Y=y(k)
 if(j===n+1&&keys(a).includes(k))o(X,Y,27,'#fffcef')
 o(X,Y,4,'#d6aa76')
 if(+dad[j-1]===k)p('M'+(X-18)+' '+Y+'l9 -12 9 12 -9 12Z',gold)
 if(+kid[j-1]===k)o(X+10,Y,10,blue)
 }
 }
 // Small printed scores remain visible after the shadow covers the cues.
 for(let j=0;j<5;j++){
 let X=301+j*26
 o(X,67-10*(+dad[j]),6,gold);o(X,336-10*(+kid[j]),6,blue)
 }
 if(n<5)for(let k of keys(a))p('M'+x(n)+' '+y(last)+'L'+x(n+1)+' '+y(k),'none','#996654',2)
 let neck='M119 280Q135 192 195 192'
 for(let j=0;j<n;j++)neck+='L'+x(j+1)+' '+y(a[j])
 p(neck,'none',ink,48);p(neck,'none','#753046',29)
 for(let j=0;j<=n;j++){
 let X=x(j),Y=y(j?a[j-1]:1)
 p('M'+(X-20)+' '+(Y-17)+'l-8 -28 38 23Z')
 o(X,Y,22,ink);o(X,Y,13,'#f19a47');o(X,Y,6,ink)
 if(j>0){if(a[j-1]===+dad[j-1])o(X-8,Y,6,gold);if(a[j-1]===+kid[j-1])o(X+8,Y,6,'#49cbe0')}
 }
 v+='<g transform="translate('+x(n)+' '+y(last)+')">'
 p('M-18 8Q-45 -26 -41 -44L-15 -33L-29 -63Q-4 -54 6 -36Q35 -46 43 -13L66 -13Q83 -11 75 4L37 10L68 19Q70 34 42 31L16 23Q-7 35 -18 8')
 o(19,-17,12,cream);o(24,-17,6,ink);o(64,-6,3,cream)
 p('M45 9l5 7 4 -8',cream)
 p('M6 -33L33 -38','none',ink,6)
 if(n===5)for(let i=-1;i<=1;i++)p('M80 '+(9+i*9)+'l11 '+i*9,'none','#bd4231',4)
 v+='</g>'
 for(let r=0;r<3;r++)for(let j=-1;j<12;j++){
 let X=j*97+45+r%2*40,Y=397+r*55+(j*17%9)
 o(X,Y-10,22+r*3,r?'#1a1429':'#48203a')
 if((j+r)%3===0)o(X-12,Y-31,11,ink)
 p('M'+(X-44)+' '+(Y+65)+'v-43q0 -29 44 -29t44 29v43',r===2?ink:'#722039','#b43c37',4)
 }
 p('M0 462L286 438L686 438L960 462V540H0Z','#100f22')
 // Accordion bellows and the brass slide.
 for(let j=0;j<9;j++)p('M'+(229+j*22)+' 531l-12 -79 14 -17 15 17 11 79Z',j%2?'#d45437':'#85223b','#321429',4)
 p('M425 430H478V535H425Z','#dc843b')
 p('M478 470H764V490H478Z','#f5bc55')
 for(let j=0;j<3;j++)o(530+j*73,480,7,ink)
 v+='<g transform="translate('+(last*73)+' 0)">'
 p('M515 493v-72h31v72Z','#ae592e');o(530,422,24,'#fac66d')
 p('M777 540L615 467Q580 423 546 419L500 428Q485 442 503 453L537 450Q521 464 530 477L576 499L622 540Z','#bb593e',ink,4)
 p('M750 540L624 457Q586 410 555 406L505 409Q490 418 504 430L548 427L516 435Q502 446 514 455L565 449L596 483L670 540Z','#ffaf67',ink,4)
 p('M561 429L577 441M581 425L592 436','none','#c35b41',3)
 v+='</g>'
 p('M0 510L128 456Q158 406 222 414L252 429Q260 448 237 446L208 441L241 466Q247 481 225 482L201 465Q212 508 153 518L128 540H0Z','#ffaf67',ink,5)
 p('M0 477L110 447L155 540H0Z','#16607a')
 v+='</svg>'
 return {svg:v,text:t,actions:n===5?[]:keys(a).map(k=>pitch[k]+(k===+dad[n]&&k===+kid[n]?' · both':k===+dad[n]?' · door':k===+kid[n]?' · school':'')),end}
}
