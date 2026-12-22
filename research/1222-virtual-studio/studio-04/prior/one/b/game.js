const gifts=['rye loaf','fiddle','honey pot','red boots','quilt','winter apples','lamp','old letters']
const visits=[
'My wedding is tonight, across the river. After this run we lay up till spring. Three gifts will fit. At the first landing Dad holds out his best loaf and his old fiddle.',
'At the mill my sisters are arguing over honey from our hives and the boots I learned to dance in. One gift per house.',
'Gran has brought a quilt stitched from our old clothes and the last apples of the year. She wants the basket back in May.',
'At the last jetty my brother has the hall lamp and a bundle of all the letters my sweetheart sent me. I can trade a gift back downriver.'
]
const stories=[
['Dad’s bread passes hand to hand until a heel comes back to me.','We pull the warm loaf apart in bed.'],
['The little doctor plays till his chin is stained with varnish.','I pick out our tune with one finger.'],
['Even the shy ones come up for a spoonful of honey.','We write our initials in honey on the cold glass.'],
['Every girl tries on my boots. They fit the blacksmith too.','We dance with a red boot each, stumbling on the turns.'],
['Three children fall asleep under Gran’s quilt.','We lie tracing old seams, trying to place each scrap.'],
['The children spit pips into the stove to hear them pop.','My love pares an apple in one long curl.'],
['Our lamp brings in two late strangers with snow in their hair.','Our two shadows meet high on the ceiling.'],
['I read the first letter aloud. Half the room knows it by heart.','We read the letters backwards to the day we met.']
]
function start(){return {t:0,load:[],note:'',quiet:null}}
function options(s){
 if(s.t>3)return []
 const a=s.t*2,b=a+1
 return [a,b,-1]
}
function act(s,i){
 if(s.t>=5)return s
 if(s.t===4){s.quiet=i;s.t++;return s}
 if(s.pending!=null){
 if(i<3){s.note='My brother takes back the '+gifts[s.load[i]]+'. ';s.load[i]=s.pending}
 else s.note='Everything stays aboard. '
 delete s.pending
 }else{
 const k=options(s)[i]
 if(k>=0&&s.load.length===3){s.pending=k;return s}
 if(k>=0){s.load.push(k);s.note='I stow the '+gifts[k]+'. '}
 else s.note='We leave both behind. '
 }
 s.t++
 return s
}
function view(s){
 let text,actions=[],end=''
 if(s.t===5){
 end=s.quiet?'Just us':'Every chair taken'
 text=(s.quiet?'We sign the book and slip upstairs. ':'We sign the book and throw the doors wide. ')+s.load.map(k=>stories[k][s.quiet]).join(' ')+(s.load.length?'':s.quiet?'We have nothing to unpack. I put my cold feet between warm knees.':'We have nothing to serve. Someone runs home and comes back with a pot of soup.')
 }else if(s.t===4){
 text=s.note+'Ice closes over our wake. My love waits on the bank, key in hand. “Shall we have the whole town in, or keep tonight for ourselves?”'
 actions=['Open the hall','Slip away together']
 }else if(s.pending!=null){
 text='To take the '+gifts[s.pending]+', I must send something home. On shore my brother holds out both hands.'
 actions=s.load.map(k=>'Return '+gifts[k]).concat('Keep my load')
 }else{
 text=s.note+visits[s.t]+'  •  '+(3-s.load.length)+(s.load.length===2?' space left.':' spaces left.')
 actions=options(s).map(k=>k<0?'Pass both':(s.load.length===3?'Trade for ':'Take ')+gifts[k])
 }
 return {svg:scene(s),text,actions,end}
}
function scene(s){
 const t=s.t,N='#132338',R='#e94930',G='#ffc554',W='#fff0ca',B='#3ab8b1',D='#0a404b',P='#c65a67'
 let h='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">'
 function p(d,c,l='none',w=1){h+='<path d="'+d+'" fill="'+c+'" stroke="'+l+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'}
 function e(x,y,r,c,b=r){h+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+b+'" fill="'+c+'"/>'}
 function g(x,y,z=1,a=0){h+='<g transform="translate('+x+' '+y+') rotate('+a+') scale('+z+')">'}
 function q(){h+='</g>'}
 function line(d,c,w){p(d,'none',c,w)}
 function star(x,y,z,c){g(x,y,z);p('M0 -13L3 -3 10 0 3 3 0 13 -3 3 -10 0 -3 -3Z',c);q()}
 let sky=['#ffa35c','#fb8155','#ee6661','#bf5369','#794874','#39416b'][t]
 p('M0 0H960V540H0Z',sky)
 let X=655-t*48,Y=92+t*14
 e(X,Y,80,W)
 for(let i=0;i<32;i++)if(i%6<=t)star((i*243+18)%955,10+i*79%128,.25+i%4*.1,W)
 for(let i=0;i<7;i++){g(204+i*41-t*32,55+Math.abs(i-3)*10,.65+i%3*.12);p('M-24 -7Q-8 -8 0 0Q9 -12 23 -11Q8 -5 1 6Z',N);q()}
 for(let j=0;j<2;j++){
 let c=j?D:'#6a5171'
 for(let i=-1;i<66;i++){
 let x=i*15,y=158+28*Math.sin(x*.009+1.4+t*.58+j)+j*35
 g(x,y);p('M-12 58V0H12V58Z',c)
 g(0,2,.4+((i+7)*13%17)/28);p('M-19 1L-9 -22H-15L-5 -40H-10L0 -72L10 -40H5L15 -22H9L19 1Z',c);q();q()
 }}
 if(t>=4)for(let i=0;i<5;i++){
 g(595+i*82,213-i%2*17,.9)
 p('M-35 0V-56L0 -95L35 -56V0Z',R);p('M-49 -52L0 -108L51 -52H36L0 -90L-36 -52Z',W)
 p('M-10 -50H10V-22H-10Z',G);line('M0 -50V-22M-10 -36H10',N,3);q()}
 p('M0 210H960V540H0Z','#096276')
 for(let i=0;i<130;i++){
 let x=(i*197+19*t)%990-35,y=214+i*67%323
 e(x,y,6+i*19%49,Math.abs(x-X)<85?G:i%4?D:B,1+i%3)}
 for(let i=0;i<24;i++)e(X+Math.sin(i*7)*38,212+i*5,15+i*23%56,W,1.5)
 for(let i=0;i<17+t*5;i++){
 g(i*157%1050-45,234+i*67%300,.3+i%6*.18);p('M-68 0L-18 -9L70 -3L35 6L-33 9Z',i%3?'#a1e0d6':W);q()}
 g((t-2)*14,0)
 e(480,428,348,D,27)
 for(let i=0;i<4;i++)e(464+Math.sin(i*2)*60,448+i*11,220-i*41,'#234557',3)
 // passenger
 p('M310 207Q255 208 240 273L208 368H383L352 268Z',R)
 p('M292 179Q259 193 248 239L219 346L307 323L354 238Z',N)
 p('M276 205Q277 163 314 172L333 190L332 201L345 215H333Q331 245 299 229Z',W)
 e(322,205,3,N);e(311,218,7,P)
 p('M259 234Q250 143 310 154Q335 157 340 186Q293 172 290 229L307 251Z',R)
 line('M262 213Q272 159 318 166',G,4)
 p('M300 232Q210 195 112 247L161 247L135 270Q186 240 270 252Z',R)
 p('M259 222Q296 244 340 227L332 251Q288 274 249 240Z',G)
 line('M272 280L308 311L366 283',R,32);e(369,281,13,W)
 line('M393 258L152 458',G,9);p('M212 394L226 409L147 484L111 461Z',G)
 function fruit(x,y){e(x,y,16,R);line('M'+x+' '+(y-13)+'l3 -9',N,3);e(x-7,y-8,4,W)}
 function item(k,x){
 g(x,343)
 if(k===0){e(0,-24,51,G,33);for(let i=-1;i<2;i++)line('M'+(i*23+6)+' -49l-12 23',W,7)}
 if(k===1){g(-7,-49,1,22);e(0,13,32,R,38);e(0,-29,25,R,24);line('M0 -8V-89',N,12);e(0,-91,10,G);line('M0 -85V36',W,2);for(let j of [-1,1])line('M'+j*17+' -7l-4 21',N,4);q()}
 if(k===2){p('M-28 -70H28Q61 -24 28 1H-28Q-61 -24 -28 -70Z',G);p('M-32 -77H32L41 -56L18 -60L0 -49L-39 -59Z',W);star(0,-25,1.4,R)}
 if(k===3)for(let j=0;j<2;j++){g(j*33-30,0);p('M-14 -83H18V-27Q50 -25 45 0H-14Z',R,N,3);line('M-12 -74H16',G,9);star(2,-48,.8,W);q()}
 if(k===4){for(let i=0;i<12;i++){g(i%4*24-48,Math.floor(i/4)*24-72);p('M0 0H24V24H0Z',i%2?W:G);p('M12 0L24 12 12 24 0 12Z',i%3?R:D);q()}}
 if(k===5){for(let j=0;j<5;j++)fruit(j<2?j*32-16:j*32-96,j<2?-60:-38);p('M-51 -39H51L39 0H-39Z',G);line('M-42 -22H42',R,6)}
 if(k===6){e(0,-80,21,N);e(0,-80,16,B);p('M-30 -69H30L22 -5H-22Z',G,N,7);p('M-40 -68L0 -92L40 -68ZM-34 0H34L20 -15H-20Z',N);star(0,-38,1.7,W)}
 if(k===7){g(0,-12,1,-9);p('M-44 0V-61H44V0Z',W);line('M-44 -60L0 -21L44 -60',G,4);e(0,-24,10,R);q()}
 q()}
 s.load.forEach((k,i)=>item(k,444+i*120))
 p('M96 295Q201 358 762 323Q847 317 851 249Q790 429 697 429H241Q153 404 96 295Z',N)
 line('M108 309Q243 365 742 333Q818 330 842 287',G,8)
 p('M150 342Q420 393 804 344L736 403Q561 431 220 399Z',R)
 for(let i=0;i<10;i++){g(241+i*54,382+9*Math.sin(i*.36));star(0,0,1.15,W);e(0,0,4,G);p('M11 0Q24 -17 32 0Q24 17 11 0Z',D);q()}
 e(851,249,14,G);e(851,249,6,R)
 q()
 for(let i=0;i<t*23;i++)e(i*113%960,(i*i*19+39)%528,1+i%3,W)
 return h+'</svg>'
}
