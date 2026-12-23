function start(){return []}
function act(s,i){return s.length<4?s.concat(i):s}
function view(s){
 const [bird,big,where,crown]=s,n=s.length,animal=bird?'duck':'rabbit',part=bird?'bill':'ears',size=big?'great big':'little';
 let text,actions=[],end='';
 if(!n){
 text='“Mind your knees, please.” A girl squeezes past. First show here in eleven years and already there’s a fist on the screen. Hers. You put two fingers in the beam.';
 actions=['Point up behind her knuckles','Stick out sideways at the front']
 }else if(n===1){
 text='“A '+animal+'!” She crooks a finger to make an eye. “You do the '+part+'. I’ll follow.” Moving your hands back towards the projector makes the shadow grow.';
 actions=['Reach towards the screen','Lean back into the beam']
 }else if(n===2){
 text=(big?'Your '+part+' stretch across a whole patch of peeling whitewash.':'She tucks her elbow into yours to keep the tiny '+part+' in place.')+' A man up front puts a flat hand into the light. “That’s my dad,” she whispers. “He only knows how to do a shelf.”';
 actions=['Settle on his palm','Prop up his fingers','Nuzzle his fingertips']
 }else if(n===3){
 text=['He bends his wrist into a nest.','He lets his hand bob as if the '+animal+' has hiccups.','He tickles the '+(bird?'tip of the bill':'rabbit’s nose')+'.'][where]+' “I’ve still got this one.” She wiggles her free hand. You show her how to finish the picture.';
 actions=['Curl a tail at the back','Fan a crown on top']
 }else{
 end=(crown?'The royal ':'The curly-tailed ')+animal;
 text=['“A '+size+' '+animal+' on a '+(crown?'throne':'shelf')+'.” Her dad says it twice, like he’s reading the title.','“A '+size+' '+animal+' holding up the roof!” Her dad spreads his other arm all the way over the front row.','“Even a '+size+' '+(crown?'queen':'rascal')+' likes a scratch,” says her dad.'][where]+' '+(crown?'The feature starts. In the dark she wears three fingers on her own forehead.':'The feature starts. On the armrest beside you, her little finger stays curled.')
 }
 const dark='#302439',pink='#e75243',gold='#ffbb59';
 let v='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">';
 const path=(d,f=dark)=>v+='<path fill="'+f+'" d="'+d+'"/>',oval=(x,y,a,b,f)=>v+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"/>',g=t=>v+='<g transform="'+t+'">',close=()=>v+='</g>';
 path('M0 0H960V540H0Z','#651e3b');
 path('M94 26H866V410H94Z',gold);
 path('M102 34H858V402H102Z','#ffedbd');
 path('M110 42H850V394H110Z','#ffe2a4');
 oval(486,217,305,177,'#ffedbd');
 for(let i=0;i<54;i++)oval(135+i*143%690,55+i*77%319,i%3+1,1,'#efc889');
 for(let k=0;k<2;k++){
 g(k?'translate(960 0) scale(-1 1)':'translate(0 0)');
 path('M0 0H163Q154 116 75 252Q107 332 123 451H0Z','#a52941');
 for(let j=0;j<4;j++){
 let a=j*37;
 path('M'+a+' 0 q4 150 '+(j*-18)+' 248 Q'+(a+46)+' 99 '+(a+30)+' 0Z',j%2?'#751e39':pink);
 path('M'+(j*18)+' 259 L'+(j*31)+' 447h23Z',j%2?'#751e39':pink)
 }
 path('M0 244L81 252L80 266L0 275Z',gold);
 path('M68 264Q93 274 74 310L97 308Q100 272 68 264',gold);close()
 }
 for(let i=0;i<10;i++)path('M'+(i*96)+' 0q48 53 96 0Z',pink)
 v+='<defs><clipPath id="lit"><path d="M112 38H848V399H112Z"/></clipPath></defs><g clip-path="url(#lit)">';
 const scale=n<2?.96:big?1.12:.63;
 let x=n<2?461:350,y=235;
 if(n>=3){x=[584,565,514-(bird?175:91)*scale][where];y=[257-54*scale,143+(bird?69:157)*scale,230][where]}
 if(n>=2){
 g('translate('+(where===2?510:where===1?488:490)+' '+(where===2?231:where===1?119:257)+')');
 path('M425 149L205 38 Q148 48 87 28L7 15C-7 11 -4 -4 12 -4L112 0L59 -20Q45 -34 66 -36L158 -19L207 -10L422 54Z');close()
 }
 g('translate('+x+' '+y+') scale('+scale+')');
 path('M-228 560L-83 30Q-113 -43 -53 -60Q-32 -72 8 -63Q50 -67 57 -36Q78 -33 80 -11Q104 3 82 19Q87 51 20 52L-35 560Z');
 if(n){
 if(bird)path('M34 -27Q111 -31 163 -19C190 -12 178 3 160 3L97 2L160 15C179 20 173 33 151 33L47 21Z');
 else path('M-51 -36C-74 -97 -91 -147 -65 -148Q-45 -150 -19 -66Q-2 -161 20 -151Q42 -148 10 -37Z');
 path('M-54 19L-346 551H-496L-92 0Z');
 oval(39,-19,10,9,'#ffedbd');oval(43,-20,4,5,dark)
 }
 if(n===4){
 if(crown)path('M-5 -45L-2 -93Q0 -108 10 -92L23 -76L32 -108Q42 -124 47 -101L49 -75L69 -92Q84 -99 77 -78L59 -41Z');
 else path('M-63 20C-167 32 -174 -82 -118 -73C-77 -62 -106 -10 -122 -37Q-129 -58 -133 -37Q-131 -3 -77 -12Z')
 }
 close();close();
 path('M0 399H960V540H0Z','#331e34');
 for(let r=0;r<2;r++)for(let j=0;j<9;j++){
 g('translate('+(126*j-57*r)+' '+(430+r*78+(j%3)*6)+')');
 if((j+r)%3!==0){
 oval(0,-23,34,42,dark);oval(-12,-41,27,26,dark);
 if(j%2)oval(21,-55,20,19,dark);
 path('M-29 -47Q4 -81 25 -46Q-9 -64 -29 -39Z',r?'#a04149':'#f07c52')
 }
 path('M-60 90V13Q-60 -23 0 -21Q60 -23 60 13V90Z',r?'#782642':'#bf3944');
 path('M-56 16Q-53 -18 0 -16Q47 -17 54 10Q36 -10 0 -9Q-39 -10 -56 16',r?'#c44449':'#f78852');close()
 }
 return {svg:v+'</svg>',text,actions,end}
}
