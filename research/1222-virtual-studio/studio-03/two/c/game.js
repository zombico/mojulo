function start(){return {cuts:[],place:0}}
function act(s,i){
 if(s.cuts.length<4)s.cuts.push(i===0)
 else if(!s.place)s.place=i+1
 return s
}
function view(s){
 const n=s.cuts.length,k=s.cuts.filter(Boolean).length,l=4-k,e=s.place,
 ink='#132341',dark='#101936',blue='#33518a',ice='#9bd4dd',snow='#fff0ce',red='#c83934',gold='#ffbd50',fire='#ff6a32',mint='#4bb5ad'
 const row=(a,f)=>Array.from({length:a},(_,i)=>f(i)).join(''),
 g=(x,y,b,r=0,z=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})">${b}</g>`,
 p=(d,c=ink,w=0)=>`<path d="${d}" ${w?'fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"':'fill="'+c+'"'} />`,
 o=(x,y,r,c,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}"/>`,
 b=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`,
 star=(x,y,r,c)=>g(x,y,p('M0 -10 Q1 0 8 0 Q0 1 0 10 Q-1 0 -8 0 Q0 -1 0 -10',c),0,r/10),
 motif=(i,c,d)=>[
 o(0,0,39,c)+o(0,0,35,d)+o(0,0,22,c)+row(8,j=>g(0,0,star(0,-47,6,c),45*j)),
 p('M-13 4 Q-41 -32 -55 3 Q-39 -6 -39 13 Q-36 35 -8 24 L0 32 7 32 1 20 23 19 31 31 38 31 30 13 49 1 34 -4 34 -29 19 -15 7 -25 9 -6Z',c)+o(29,1,2,d)+p('M-55 3 Q-47 -13 -38 -11 L-35 -3 Q-47 -5 -55 3',d),
 row(3,j=>g(-30+j*28,9+(j%2)*18,p('M-3 -6 L1 -67 3 -6Z',c)+star(0,0,13,c),36)),
 row(6,j=>g(0,0,p('M-7 -47 H7 L11 -23 0 -11 -11 -23Z',c)+o(0,-22,4,d),60*j))+o(0,0,12,c)
 ][i]
 let a='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+(e?blue:dark)+'"/><stop offset=".62" stop-color="'+(e?'#ff9573':'#4564a5')+'"/></linearGradient><radialGradient id="lit"><stop stop-color="#fff5a6"/><stop offset=".7" stop-color="#ffbb46"/><stop offset="1" stop-color="#ff6734"/></radialGradient></defs>'
 a+=b(0,0,960,540,'url(#sky)')+row(e?28:108,i=>star((i*137)%960,(i*73)%207,2+i%5,snow))
 a+=g(e?780:187,e?145:87,motif(0,snow,e?'#b47d92':'#293e70'),0,1.35)
 if(n>=2&&!e)a+=g(657,103,motif(2,snow,blue),0,1.5)
 a+=row(9,i=>g(i*135-55,95+[38,100,33,67,12,80,52,21,65][i],p('M-200 227 L0 0 195 227Z',blue)+p('M-200 227L0 0 -37 100 -29 100 -75 227Z',mint)+p('M-66 75L0 0 58 67 9 33 18 61 -6 33 -32 74 -24 37Z',ice)))
 a+=p('M0 163 Q225 300 448 165 Q642 238 960 127 V540 H0Z',ink)
 // The slit in the copper roof
 a+=g(466,163,b(-98,-16,196,62,dark)+b(-85,-18,170,50,blue)+row(8,j=>b(-78+j*21,-10,10,20,gold))+p('M-87 -18 A87 87 0 0 1 87 -18Z',mint)+p('M-83 -32 Q-67 -100 0 -105 Q-49 -89 -55 -32Z',ice)+p('M-27 -18 Q-25 -94 0 -105 Q39 -94 41 -18Z',dark)+g(5,-48,b(-4,-12,123,24,dark)+b(18,-9,96,5,mint)+b(101,-17,14,34,fire)+b(113,-19,6,38,gold),-35)+b(-94,-25,188,10,dark)+b(-95,-25,190,4,snow))
 a+=row(32,i=>g(i*32,190+i*31%63,p('M-28 55L-12 27H-21L0 -26 21 27H12L28 55Z',dark)))
 a+=p('M0 305 Q550 480 960 277 V540 H0Z',blue)+p('M0 354 Q450 507 960 336 V540 H0Z',ice)+p('M0 416 Q395 540 960 390 V540 H0Z',e?ink:blue)
 if(!e){
 a+=row(3,i=>p('M0 '+(385+32*i)+' Q490 '+(575+i*15)+' 960 '+(365+i*32),snow,3))
 if(n===1)a+=g(772,459,motif(1,fire,ink),-9,.76)
 }else if(e===1){
 a+=b(0,376,960,145,red)+b(0,388,960,80,dark)+row(16,i=>b(11+60*i,398,45,55,gold))+b(0,475,960,7,snow)
 }else a+=row(9,i=>g(i*120,352,p('M-80 84L0 0 80 84Z',red)+p('M-34 84L0 0 34 84Z',snow)+b(-5,0,10,170,ink)))
 const person=(x,y,c,r,z)=>g(x,y,p('M-10 0L-9 -22H11L18 0M-15 -18L-25 -6M8 -22L23 -14',dark,7)+p('M-20 -11L-12 -39H8L18 -11Z',c)+o(0,-45,11,snow)+o(5,-46,2,dark)+p('M-14 -45Q-14 -67 10 -55L14 -49Z',c)+o(-9,-59,5,c)+p('M10 -36L-35 -48 -21 -38 -33 -35 8 -31',gold),r,z)
 if(!e)a+=row(4,i=>s.cuts[i]?'':g([105,323,540,831][i],[437,478,482,446][i],o(0,4,58,ink,2)+p('M-40 -4H30Q48 -5 48 -18',fire,6)+person(-8,-9,i%2?mint:red,-16,.89),[11,4,-3,-11][i]))
 else a+=row(10,i=>person(65+95*i,518+i%3*10,[mint,fire,red][i%3],i%2?6:-5,1+i%3*.19))
 a+=p('M0 132Q480 260 960 132',dark,7)
 for(let i=0;i<4;i++){
 const x=129+234*i,y=132+256*x/960*(1-x/960),cut=s.cuts[i],now=n===i
 let t=b(-3,0,6,33,dark)
 if(cut)t+=b(-77,20,154,176,snow)+b(-70,27,140,162,red)+b(-65,32,130,152,snow)+row(2,j=>row(6,h=>g(-50+h*20,46+j*124,p('M0 -7L7 0 0 7 -7 0Z',red))))+g(0,108,motif(i,ink,snow),0,1.1)+b(-86,16,172,8,dark)+b(-86,194,172,7,dark)
 else t+=o(0,99,85,'url(#lit)',78)+row(9,j=>{let v=j*16-64,w=84*Math.sqrt(1-v*v/6084);return p('M'+(-w)+' '+(99+v)+' q'+w+' 10 '+2*w+' 0','#ea8138',2)})+row(2,j=>b(-38,18+150*j,76,13,red)+b(-41,17+150*j,82,5,dark))+g(0,100,motif(i,red,gold))+b(-4,181,8,19,gold)+p('M0 190L12 218H-12Z',fire)
 if(now)t+=star(0,-19,17,gold)+star(-15,-30,7,snow)
 a+=g(x,y,t)
 }
 a+='</svg>'
 const names=['moon ring','fox','falling stars','six mittens']
 const lines=['A ring opens round the moon.','A fox takes the inside bend ahead of us.','Three stars fall together. We hear the whole slope gasp.','The dome sticks. Six mittened hands turn it the last inch.']
 let text,actions=[],end=''
 if(n<4){
 text=(n===0?'We open our mountain observatory tonight. Four paper lanterns light four sled runs. Each print takes one lantern’s skin. ':s.cuts[n-1]?'We hang the '+names[n-1]+' to dry. '+l+' runs still lit. ':'We leave the run lit. '+['','The bakers get another ride.','Two sisters swap sleds.','The night porter takes a turn.'][n]+' ')+lines[n]
 actions=['Print the '+names[n],'Keep the run lit']
 }else if(!e){
 text='Daybreak. We carry '+(k?k+' print'+(k===1?'':'s'):'')+(k&&l?' and ':'')+(l?l+' lantern'+(l===1?'':'s'):'')+' down the mountain. Where shall we string them up?'
 actions=['First train','Fish market']
 }else{
 end=e===1?'The seven o’clock local':'Before the first sale'
 text=(e===1?[l?'We light the steps for the first shift.':'',k?'Through the carriage windows, children trace the '+names[s.cuts.indexOf(true)]+' in the steam.':'A conductor borrows one light to find a lost glove.']:[l?'The fishwives sort the silver catch by our light.':'',k?'We watch a boy copy the '+names[s.cuts.indexOf(true)]+' in the crushed ice.':'Four little suns swim in the herring tubs.']).join(' ').trim()
 }
 return {svg:a,text,actions,end}
}
