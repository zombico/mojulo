function game(site) {
  const base={result:'play',turn:0,note:''}
  if(site.key==='bank') return {
    title:'The Crock Sling',
    intro:'Three mud thieves are after the boil house. Val feeds Nim empty crocks to sling in his delivery blanket. Pick a row. Its thief reels 3 columns east while the other thieves still ashore run 1 west. Drive all three past the right edge in 8 throws. One thief reaching the leftmost column (1) costs you the catch. An empty row wastes a throw.',
    actions:['Top','Middle','Bottom'],
    start:{...base,feet:[3,5,7]}
  }
  if(site.key==='raft') return {
    title:'The Supper Roll',
    intro:'Win a board for Sen. In a clinch both slide together by your push minus theirs. East is positive. The challenger (C) pushes 1 then 2, repeating. Roll a loose cedar under their feet for an automatic +1 when they start on one. Rest pushes 0 and restores 2 breath. Lean pushes 1 and restores 1. Drive pushes 3 and spends 2. Breath caps at 3. Overdraw, land on a loose log or fall west and you swim. Push them off the east end in 8 moves.',
    actions:['Rest','Lean','Drive'],
    start:{...base,p:5,air:1}
  }
  return {
    title:'The Heel and Hem',
    intro:'A knife man runs inland over Ma Lin’s sail. Back left 1 or 2 planks before he runs, or hold still. On a red cleat, Snap holds still and trips him only if his run would end exactly on Ma. He tumbles 3 planks seaward from her, up to the end, tearing that loop free. Trip him on two different cleats in 8 beats. Lose if he reaches or passes Ma, or she backs off the pier.',
    actions:['Back 1','Back 2','Hold','Snap'],
    start:{...base,m:6,x:site.spots.length-1,used:[]}
  }
}
function cedarShift(site,s,i) {
  return [0,1,3][i]-(1+s.turn%2)+Number(site.loose.includes(s.p+1))
}
function hemRun(t) { return [1,2,2][t%3] }
function step(site,s,i) {
  const a={...s}
  if(s.result!=='play') return a
  a.turn++
  const n=site.spots.length
  function end(result,note) { a.result=result; a.note=note }
  if(site.key==='bank'){
    const edge=n/3
    a.feet=s.feet.map((f,j)=>f>=edge?f:f+(i===j?3:-1))
    a.note=s.feet[i]>=edge?'Crock lost in the mud.':a.feet[i]>=edge?'One in the inlet!':'The crock drives one back.'
    if(a.feet.some(f=>f<=0)) end('loss','A thief gets through to the boil house.')
    else if(a.feet.every(f=>f>=edge)) end('win','Three splashes. Val rows home with the catch.')
  } else if(site.key==='raft'){
    const d=cedarShift(site,s,i)
    if(i===2 && s.air<2) end('loss','Out of breath, Sen loses her hold and swims.')
    else {
      a.air=Math.min(3,s.air+[2,1,-2][i])
      a.p+=d
      a.note=d===0?'Locked in place.':'Both slide '+Math.abs(d)+(d>0?' east.':' west.')
      if(a.p<0 || site.loose.includes(a.p)) end('loss','Sen slips into the river. Supper bell duty.')
      else if(a.p+1>=n) end('win','The challenger goes swimming. Another board for Sen.')
    }
  } else {
    a.m-= [1,2,0,0][i]
    a.x-=hemRun(s.turn)
    a.note=['One heel back.','Two planks back.','Ma waits.','The cloth slips slack.'][i]
    if(a.m<0) end('loss','Ma runs out of pier.')
    else if(i===3 && site.grips.includes(a.m) && !s.used.includes(a.m) && a.x===a.m){
      a.used=[...s.used,a.m]
      a.x=Math.min(n-1,a.m+3)
      a.note='The sail bucks. One loop tears away.'
      if(a.used.length===2) end('win','The second fall sends his knife between the planks into the sea.')
    } else if(a.x<=a.m) end('loss','The knife man catches Ma.')
  }
  if(a.turn>=8 && a.result==='play') end('loss',({bank:'The tide cuts off Nim’s stand.',raft:'The challenger holds on and claims Sen’s stake.',pier:'The flood lifts the sail off the pier.'})[site.key])
  return a
}
function view(site,s) {
  const markers=[],live=s.result==='play'
  const mark=(j,label,color,dy=0)=>{
    if(site.spots[j]){
      const [x,y]=site.spots[j]
      markers.push({x,y:y+dy,label,color})
    }
  }
  const red='#b32d23',blue='#125784',gold='#996200'
  let status=live?'Turn '+(s.turn+1)+'/8':s.result==='win'?'Victory':'Defeat'
  let message=s.note
  if(site.key==='bank'){
    s.feet.forEach((f,i)=>{if(f<site.spots.length/3)mark(f*3+i,'T',red)})
    mark(1,'N',blue,s.feet[1]===0?7:0)
    if(live)status+=' · Columns (top down) '+s.feet.map(f=>f>=site.spots.length/3?'out':f+1).join(' / ')
    message ||= 'Nim winds the blanket. Val has eight crocks.'
  } else if(site.key==='raft'){
    site.loose.forEach(j=>mark(j,'~',gold,7))
    mark(s.p,'Sen',blue)
    mark(s.p+1,'C',red)
    if(live){
      const delta=[0,1,2].map(i=>{
        const d=cedarShift(site,s,i)
        return i===2&&s.air<2?'loss':d>0?'+'+d:d
      })
      status+=' · Breath '+s.air+'/3 · Their push '+(1+s.turn%2)
      message+=(message?' ':'')+'~ loose. Net shifts in button order '+delta.join(' / ')+'.'
    }
  } else {
    site.grips.forEach(j=>mark(j,s.used.includes(j)?'×':'U',s.used.includes(j)?'#565656':red,7))
    mark(s.m,'Ma',blue)
    mark(s.x,'K',red,s.x===s.m?-7:0)
    if(live){
      status+=' · Trips '+s.used.length+'/2 · Gap '+(s.x-s.m)+' · Runs '+Array.from({length:8-s.turn},(_,i)=>hemRun(i+s.turn)).join(' ')
      message ||= 'U marks a fresh loop. Read the runs from left to right.'
    }
  }
  return {message,status,markers}
}
