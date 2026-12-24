function game(site) {
  const start = {result:"play", t:0}
  if (site.key === "bank") return {
    title:"Two strips of red",
    intro:"As Val (V), backstep east one column per beat. The grabber lunges straight down your old row into the next column (X). Sidestep one row up or down as you go, or hold your row. Trying to step past an edge holds your row. He grabs you if you land on X. Dodge a lunge into mud (M) to throw him. A grab or stepping in mud costs one strip. Make two throws before losing both strips or running out of bank.",
    actions:["Up","Hold row","Down"],
    start:{...start,c:1,row:1,strips:2,hits:0,msg:"Show him the red."}
  }
  if (site.key === "raft") return {
    title:"The cedar roll",
    intro:"Sen (S) and the challenger (C) lock arms. Roll C off the right by beat 8. Both move together. Fall left and you lose. Rush pushes 3 left, Jab 1 left, Brace blocks Shove. Shove adds 2 right. Hook changes Rush to 2 right and does nothing otherwise. Add the raft’s roll to the total, 1 log in the last movement’s direction or 2 if you Ride. A standstill stops the roll.",
    actions:["Shove","Hook","Ride"],
    start:{...start,p:Math.floor(site.spots.length/2)-1,roll:0,msg:"He stakes a board of black pine."}
  }
  return {
    title:"The cobbler’s corner",
    intro:"As Ma Lin, slide the leather corner (L) under the thief (T). Out moves it 2 planks seaward, In moves it 1 inland. Ends stop it. Snap when both share a red cleat (+) to trip him 2 planks seaward and break that cleat. Otherwise he runs 1 inland after your move, 2 on beats 4 and 7. Trip him twice in 8 beats before he reaches shore.",
    actions:["Out 2","In 1","Snap"],
    start:{...start,l:5,q:site.spots.length-1,broken:[],msg:"His boots pound the sail."}
  }
}

function cedarMove(t) {
  return ["Rush","Brace","Jab","Rush","Jab","Brace","Rush","Jab"][t]
}
function step(site,state,index) {
  const s={...state}
  if (s.result!=="play") return s
  const last=site.spots.length-1
  s.t++
  if (site.key==="bank") {
    s.c++
    const target=s.c*3+s.row
    s.row=Math.max(0,Math.min(2,s.row+index-1))
    const landing=s.c*3+s.row
    if (target===landing || site.mud.includes(landing)) {
      s.strips--
      s.msg=target===landing?"He tears away a strip.":"Your heel sinks. He takes a strip."
    } else if (site.mud.includes(target)) {
      s.hits++
      s.msg="You turn his wrist. He lands in the mud."
    } else s.msg="His hand closes on air."
    if (s.hits===2) s.result="win"
    else if (!s.strips || s.c===Math.floor(last/3)) s.result="loss"
  } else if (site.key==="raft") {
    const move=cedarMove(state.t)
    const force=move==="Rush"?(index===1?2:-3):move==="Jab"?-1:0
    const d=force+(index===0 && move!=="Brace"?2:0)+s.roll*(index===2?2:1)
    s.p+=d
    s.roll=Math.sign(d)
    s.msg=move+" · "+(d?Math.abs(d)+(d>0?" right.":" left."):"Dead still.")
    if (s.p>=last) {s.p=last;s.result="win";s.msg="He swims. Sen keeps the pine."}
    else if (s.p<0) {s.p=-1;s.result="loss";s.msg="Sen swims for the pot."}
  } else {
    if (index===2 && s.l===s.q && site.grips.includes(s.l) && !s.broken.includes(s.l)) {
      s.broken=[...s.broken,s.l]
      s.q=Math.min(last,s.q+2)
      s.msg="The corner catches his heels. The iron gives."
      if (s.broken.length===2) s.result="win"
    } else {
      s.l=Math.min(last,Math.max(0,s.l+[2,-1,0][index]))
      s.q=Math.max(0,s.q-([4,7].includes(s.t)?2:1))
      s.msg=index===2?"The sail cracks harmlessly.":"The leather slides under the cloth."
      if (!s.q) {s.result="loss";s.msg="He reaches shore with the sail."}
    }
  }
  if (s.result==="play" && s.t>=8) {s.result="loss";s.msg="Eight beats gone."}
  return s
}
function view(site,s) {
  const markers=[], green="#146252", red="#b53625", gold="#99601b"
  function mark(i,label,color) {
    const [x,y]=site.spots[i]
    markers.push({x,y,label,color})
  }
  const live=s.result==="play"
  let status=live?"Beat "+(s.t+1):s.result==="win"?"Won":"Lost"
  if (site.key==="bank") {
    const v=s.c*3+s.row, target=v+3
    for (const i of site.mud) if (i!==v && (!live || i!==target)) mark(i,"M",gold)
    mark(v,"V",green)
    if (live) mark(target,site.mud.includes(target)?"XM":"X",red)
    status+=" · Throws "+s.hits+"/2 · Strips "+s.strips
  } else if (site.key==="raft") {
    if (s.p>=0) mark(s.p,"S",green)
    if (s.p+1<site.spots.length) mark(s.p+1,"C",red)
    if (live) status+=" · "+cedarMove(s.t)+" · Roll "+["left","none","right"][s.roll+1]
  } else {
    const active=i=>site.grips.includes(i)&&!s.broken.includes(i)
    for (const i of site.grips) if (active(i)&&i!==s.q&&i!==s.l) mark(i,"+",gold)
    if (s.q!==s.l) mark(s.l,active(s.l)?"L+":"L",green)
    mark(s.q,(s.q===s.l?"LT":"T")+(active(s.q)?"+":""),red)
    status+=" · Trips "+s.broken.length+"/2"
    if (live) status+=" · Run "+([4,7].includes(s.t+1)?2:1)+(s.q===s.l&&active(s.q)?" · Can snap":"")
  }
  return {message:s.msg,status,markers}
}
