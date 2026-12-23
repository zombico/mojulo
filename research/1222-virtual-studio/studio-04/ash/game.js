function start(){return {rows:[],cue:null}}
function carry(r,i){
 return r.map((v,k)=>Number(i!==1&&v>0)+Number(i!==0&&r[k-1]>0)+Number(i!==0&&r[k+1]>0))
}
function act(s,i){
 let n=s.rows.length
 if(!n)s.rows.push(Array.from({length:9},(_,k)=>Number([k===4,k===0||k===8,k%2===0][i])))
 else if(n<5)s.rows.push(carry(s.rows[n-1],i))
 else if(s.cue===null)s.cue=i
 return s
}
function view(s){
 let n=s.rows.length,c=s.cue,done=c!==null,r=s.rows[n-1]||[]
 let count=a=>a.filter(Boolean).length, meet=a=>a.filter(v=>v>1).length
 let actions=[],end='',text=''
 let where=['the front row','row B','row C','row D','the back row'][n-1]
 let all=[].concat(...s.rows),m=meet(all)
 if(!n){
 text='Eleven years with the shutters down. Tonight we can smell the hot dust in the projector again. We promised the new usher a wave she could see from the booth. Who starts?'
 actions=['One in the middle','Both aisle seats','Every other seat']
 }else if(n<5){
 let lines=['We see the first hands in the light.','The twins stand on their seats to see the rule.','Even the man with his coat still buttoned knows how it goes.','The usher puts her chin on the brass rail.']
 text=lines[n-1]+' Everyone waving in '+where+' cues the next row. Catch one signal and wave. Catch two or more and make a sun with both hands.'
 actions=['Straight back','Both diagonals','All three ways'].map((a,i)=>{
 let q=carry(r,i),j=meet(q)
 return a+' · '+count(q)+' waving'+(j?' · '+j+(j===1?' sun':' suns'):'')
 })
 }else if(!done){
 text='She waves back. We’ve made a house sign with '+count(all)+' people waving'+(m?' and '+m+(m===1?' little sun':' little suns'):'')+'. The twins want to know when we’ll use it.'
 actions=['When the film breaks','When our street appears','When the credits roll']
 }else{
 end=['We’re still here','That’s our corner','All the way to the last name'][c]
 let shape=m===0?'a pattern of single hands':m===1?'one sun among the hands':m+' suns'
 text=[
 'A white flare. The reel slips. Up goes our sign. Through the little window the new usher sees '+shape+'. “Take your time,” we call. She threads the film herself.',
 'There’s the launderette, before they bricked up the windows. We put '+shape+' over the washing. A boy in row C points at the woman in the door. “That’s my gran’s coat.”',
 'The woman who stitched the costumes came alone. As her name climbs the wall we lift '+shape+'. She stays standing in the aisle, waving with both sleeves.'
 ][c]
 }
 const ink='#151934',cream='#fff0b2',gold='#ffbb43',pink='#f95956',green='#6ad5b8'
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">'
 function path(d,f,st='none',w=1){svg+='<path d="'+d+'" fill="'+f+'" stroke="'+st+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'}
 function dot(x,y,z,f){svg+='<circle cx="'+x+'" cy="'+y+'" r="'+z+'" fill="'+f+'"/>'}
 function group(t){svg+='<g transform="'+t+'">'}
 function close(){svg+='</g>'}
 function label(x,y,v,z,f){svg+='<text x="'+x+'" y="'+y+'" fill="'+f+'" font-family="sans-serif" font-size="'+z+'" font-weight="bold" text-anchor="middle">'+v+'</text>'}
 path('M0 0H960V540H0Z',ink)
 let beam=done?[cream,green,pink][c]:gold
 for(let a=-75;a<=75;a+=10){
 group('translate(480 83) rotate('+a+')')
 path('M0 0L-11 -330H11Z',done?'#574055':'#35304c')
 close()
 }
 for(let side of [0,1]){
 group(side?'translate(960 0) scale(-1 1)':'translate(0 0)')
 path('M0 0H342Q262 94 65 102L51 540H0Z','#92254b')
 for(let j=0;j<6;j++){
 path('M'+(95+j*44)+' 0Q'+(80+j*33)+' '+(41+j*7)+' 42 92L'+(6+j*7)+' 540','none',j%2?pink:'#501e42',5)
 }
 path('M0 102Q250 104 342 0M0 110Q250 112 355 0','none',gold,3)
 for(let k=0;k<9;k++)dot(63+32*k,114-1.23*k*k,4,cream)
 close()
 }
 path('M347 104V22H613V104Z',ink,gold,3)
 path('M367 94V33H593V94Z','#3c4862',green,2)
 for(let x of [390,570]){dot(x,60,17,ink);for(let j=-1;j<=1;j++)dot(x+9*j,60,3,beam)}
 dot(480,61,24,ink);dot(480,61,17,beam);dot(475,56,5,cream)
 if(n===5){
 group('translate(531 74) scale(.7)')
 path('M-20 32Q0 -9 20 32',pink);dot(0,-7,14,ink);dot(0,-4,10,'#bd714a')
 path('M11 16L26 -12','none',cream,7);dot(26,-12,6,cream);close()
 }
 svg+='<g opacity="'+(done?.22:.09)+'">'
 path('M480 61L24 540H936Z',beam);close()
 for(let j=4;j>=0;j--){
 let y=485-81*j
 group('translate(0 '+y+')')
 for(let x of [35,925]){
 path('M'+x+' -22l19 22 -19 22 -19 -22Z',j===n?gold:ink,gold,2)
 label(x,6,'ABCDE'[j],17,j===n?ink:gold)
 }
 for(let k=0;k<9;k++){
 let t=9*j+k,v=(s.rows[j]||[])[k]||0,h=v>1
 let fabric=v?(h?'#b84041':'#116465'):j===n?'#9a3850':'#532546'
 let trim=v?(h?gold:green):j===n?pink:'#96405a'
 let skin=['#e18c54','#9e5043','#ffbf80','#ae614a','#f49b62'][(7*t+j*j)%5]
 let shirt=v?(h?gold:green):['#795283','#36677a','#b45254','#35646a'][(t*3+j)%4]
 group('translate('+(104+94*k)+' '+((k-4)**2*-.48)+')')
 path('M-45 46V-6Q-45 -36 -15 -36H15Q45 -36 45 -6V46Z',fabric,ink,4)
 path('M-39 29V-7Q-39 -30 -13 -30H13Q39 -30 39 -7V29','none',trim,2)
 if(h)for(let a=-60;a<=60;a+=20){
 group('translate(0 -8) rotate('+a+')')
 path('M-2 -29L0 -44L2 -29Z',gold);close()
 }
 let shift=(t%3-1)*3
 group('translate('+shift+' 0)')
 path('M-26 39Q-26 8 0 7Q26 8 26 39Z',shirt,ink,2)
 path('M-11 10L0 24L11 10',cream)
 let hair=t%7===1?'#cf9f8b':ink
 dot(0,-5,19,hair)
 if(t%3===0)dot(8,-20,9,hair)
 dot(0,-2,14,skin)
 path(t%2?'M-15 -1Q-3 -4 5 -14L15 -5Q11 -23 -7 -17Q-17 -12 -15 -1':'M-15 -7Q-12 -20 0 -20Q16 -18 15 -5L6 -11L4 -7Z',hair)
 for(let a of [-5,5])dot(a,-2,1.65,ink)
 path(v?'M-4 4Q0 9 4 4':'M-2 5H2','none',ink,1.7)
 close()
 for(let side of [-1,1]){
 group('scale('+side+' 1)')
 if(h||v&&side===(t%2?1:-1)){
 path('M19 24Q33 14 32 -16L'+(h?21:33)+' -35','none',ink,14)
 path('M19 24Q33 14 32 -16L'+(h?21:33)+' -35','none',shirt,10)
 group(h?'translate(21 -35) rotate(-36)':'translate(33 -35) rotate(12)')
 path('M-5 2L-10 -6M-4 0L-5 -12M0 0V-15M4 0L6 -12','none',cream,3)
 dot(0,0,6,cream);close()
 }else{path('M18 18L31 30','none',shirt,8);dot(32,30,5,skin)}
 close()
 }
 path('M-46 47V35H46V47Z',fabric,ink,2)
 for(let x of [-32,0,32])path('M'+x+' 36l7 5 -7 5 -7 -5Z',trim)
 close()
 }
 close()
 }
 return {svg:svg+'</svg>',actions,text,end}
}
