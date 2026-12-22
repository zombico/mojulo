function start(){return {minutes:"",page:""}}
function act(s,i){
  if(s.page)return s
  if(s.minutes.length<4)s.minutes+=i?"w":"g"
  else s.page=i?"words":"plate"
  return s
}
function view(s){
  const m=s.minutes,t=m.length,w=m.split("w").length-1,g=t-w,done=!!s.page,writing=m.endsWith("w")
  const stories=[
    "“I split my trousers on that sill.”",
    "“Six of us hauled the lens up here on a door.”",
    "“We took turns sleeping under it. Lovely dry spot.”",
    "“Your mother brought the hinges up in her apron.”"
  ]
  const guide=[
    "Dad slips a folded sack between your knees and the cold brass.",
    "Dad catches the end of your scarf before it winds into the screw.",
    "A peeled orange segment appears against your lips. You bite.",
    "Dad holds his palm under your fist as you let go of the handle."
  ]
  const notes=[
    "He points out the offending nail with his knife.",
    "He counts on his fingers. “Seven. Count the man on the door.”",
    "He sketches the slope of the door in the air.",
    "He rubs a spot of orange oil off the margin with his elbow."
  ]
  let feedback=t?(writing?notes:guide)[t-1]:""
  let text,actions=[],end=""
  if(t<4){
    text=t===0?stories[0]+" Dad helped build the summit observatory. On opening night you’re guiding its first four-minute exposure. Each minute you stop to take down his words, the stars drag a little farther.":feedback+" "+stories[t]+" "+(4-t)+(t===3?" minute left. Writing extends the trails.":" minutes left. Writing extends the trails.")
    actions=["Turn the guide screw","Write down his words"]
  }else if(!done){
    text=feedback+" One space in the first-night register. The plate shows "+["pinpoints","short dashes","slivers of light","long strokes","four minutes of the earth turning"][w]+". "+(w?"You wrote down "+w+(w===1?" line":" lines")+" in Dad’s words.":"You could enter Dad’s name beside the other builders.")
    actions=["Mount the star plate",w?"Copy his words":"Enter his name"]
  }else if(s.page==="plate"){
    end=["The still sky","A little drift","Silver strokes","A long exposure","The moving mountain"][w]
    text=["“There’s two in that one.” He’s right. You give him the glass again.","Dad finds a pair of stars just touching. “See where they’ve sewn themselves together?”","Dad turns the book a quarter turn. “Snow. Just like the day we got the roof on.”","He runs a thick nail along a streak, careful to keep it on the facing page.","“That’s how fast we go?” Dad braces his boots on the floorboards."][w]+(w?" He folds your notes into the lining of his cap.":" At breakfast he draws the pair in spilled salt.")
  }else{
    end=w?"In his own words":"Elias Bell, mason"
    text=w?stories.filter((_,j)=>m[j]==="w").join(" ")+" Dad reads it twice. "+(m[0]==="w"?"“You can put in that I mended them myself.”":"He borrows your pencil to add the date he started."):"He checks the spelling of every name above his. “That one has two n’s.” You leave him the pencil and take the plate downstairs to show the night porter."
  }
  const ink="#100f29",sun="#ffae49",hot="#ffe99c",rust="#b84237",blue="#4365a9",ice="#a4ddf0"
  const p=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const line=(d,c,b=2)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+b+'" stroke-linecap="round"/>'
  const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
  const group=(a,x)=>'<g transform="'+a+'">'+x+'</g>'
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("")
  const star=(x,y,size,l)=>line('M'+x+' '+y+'l'+(0.1+l)+' '+(-l*.39),hot,size)
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><linearGradient id="h" x2="0" y2="1"><stop stop-color="#13164e"/><stop offset=".61" stop-color="#446ecd"/><stop offset="1" stop-color="#fc8e80"/></linearGradient></defs>'
  svg+=p("M0 0H960V420H0Z","url(#h)")
  svg+=many(110,j=>star(30+(j*127.72+t*5)%620,6+(j*j*12.81)%290,j%7===0?3:1.4,0))
  svg+=group('translate('+t*13+' '+(-t*4)+')',circle(370,88,32,hot)+circle(381,80,30,"#263c88"))
  svg+=p("M0 230L118 281 242 204 373 314 500 198 620 279 720 210V460H0Z",blue)
  svg+=p("M95 310L242 204 298 251 237 225 211 277 220 238ZM380 310L500 198 553 233 498 221 469 263 475 237Z",ice)
  svg+=p("M0 312L128 276 236 338 332 310 410 338 640 270V540H0Z","#222351")
  svg+=p("M0 0H224Q74 85 76 312H590Q592 82 446 0H960V540H0Z",ink)
  svg+=line("M42 316Q38 103 172 0M495 0Q636 109 623 318M0 326H613","#594058",10)
  svg+=p("M645 0H960V416H645Z","#492643")+many(5,j=>line('M'+(654+j*72)+' 0v413',"#301d39",5))
  svg+=p("M263 501L342 279H383L448 501H411L364 335 301 501Z","#985041")
  svg+=group("rotate("+(-t*1.4)+" 358 254)",group("rotate(34 358 254)",
    p("M70 213H410V235H498V273H410V295H70Z",ink)+p("M72 218H405V234H72Z",blue)+p("M72 279H407V292H72Z",rust)+
    many(3,j=>group('translate('+(69+j*161)+' 0)',p("M0 207H20V301H0Z",sun)+p("M0 207H20V227H0Z",hot)+p("M0 251H20V296H0Z","#ae5340")))+line("M420 244h70",sun,5)))
  svg+=circle(357,262,45,ink)+circle(357,262,33,rust)+circle(357,262,18,sun)+line("M357 262L390 373",sun,10)
  let a=g*1.65,x=390+48*Math.cos(a),y=374+48*Math.sin(a)
  svg+=circle(390,374,56,sun)+circle(390,374,48,ink)+many(4,j=>group('rotate('+(j*90+g*94)+' 390 374)',line("M390 374h50",sun,6)))+circle(390,374,12,hot)+circle(x,y,10,hot)
  // The observer, seen from the door
  svg+=p("M377 540L418 377Q428 330 475 326L548 339Q592 365 590 540Z","#27376d")+p("M413 391Q420 329 475 326L516 343 465 364Z",blue)
  svg+=group("translate("+(writing?16:0)+" 0)",p("M459 271L508 243 543 280 544 310 555 320 539 323 529 350 481 332Z",sun)+circle(494,282,48,ink)+circle(457,307,27,ink)+p("M465 257Q511 214 542 266L540 282 520 258Z",blue)+p("M461 321L538 343 532 365 454 343Z",rust))
  if(!writing)svg+=line("M460 416L439 446 "+x+" "+y,blue,30)+circle(x,y,12,sun)
  // The mason
  svg+=p("M685 474L722 328 807 286Q910 302 960 400V540Z","#872e39")+p("M720 363L739 309 818 273 875 313 801 321Z",sun)
  svg+=group("translate("+(-t*3)+" "+t*3+")",p("M727 198L826 178 826 279 788 312 764 286 738 281 739 261 717 257 731 235Z",sun)+p("M735 257L764 248 788 267 807 225 833 222 804 290 745 312Z","#eed6ab")+line("M739 234l13 2",ink,5)+p("M688 223L722 196Q753 128 829 180L843 219 787 213Z",ink)+line("M720 204l112 -7",rust,8)+circle(794,233,11,"#ed7850"))
  svg+=p("M525 433L960 383V540H510Z","#693042")+p("M525 433L960 383 960 396 526 451Z",sun)
  svg+=p("M559 465L741 435 821 501 599 526Z",hot)+many(w,j=>line("M"+(594+j*8)+" "+(472+j*12)+"l119 -18","#773d40",3))
  svg+=line("M888 360L849 406  "+(769-t*7)+" 400","#bb4637",41)+circle(765-t*7,401,18,sun)+circle(737,406,24,"#ff731f")+many(t,j=>group('translate('+(783+j*32)+' 426)',p("M0 0Q17 28 30 -4Z",hot)))
  if(writing)svg+=line("M522 386L559 466 624 478",blue,35)+circle(633,476,13,sun)+line("M612 416L648 488",ink,5)
  // Glass negative
  const plate=p("M0 0H218V140H0Z",sun)+p("M5 5H213V135H5Z","#191d47")+many(t?44:0,j=>star(14+(j*83.38)%165,24+(j*j*37.7)%101,j%6?1.8:4,w*7))+many(t?2:0,j=>star(91+j*6, 60,4,w*7))
  svg+=group("translate(683 21)",plate)
  if(done)svg+=group("translate(65 352) rotate(-4)",p("M-10 -9H245V163H-10Z",rust)+p("M0 0H233V153H0Z",hot)+(s.page==="plate"?group("translate(7 6)",plate):many(w||1,j=>line("M25 "+(30+j*27)+"l38 0 7 -5 11 6 26 -4 7 4h78",ink,4))))
  return {svg:svg+"</svg>",text,actions,end}
}
