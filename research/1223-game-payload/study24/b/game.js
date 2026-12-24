function game(site) {
  const start = {result:'play', t:0, note:''}
  if(site.key==='bank') return {
    title:"Nim's crooked furrow",
    intro:"A thief has Val's boat rope wound round his wrist. As Nim (N), drive him (T) east with your rake. Sink him in all three mud holes (~) in 7 moves so he lets go before the tide lifts the boat. Hook moves him one column east and one row up or down. Tap moves one east, jab two east. Only landings count. Off the bank, he escapes.",
    actions:['Hook up','Hook down','Tap','Jab'],
    start:{...start,x:4,hits:0}
  }
  if(site.key==='raft') return {
    title:"A board for Sen's roof",
    intro:"You're Sen (S), poles locked with a challenger (C). Push him off the right end in 8 beats. Fall left or run out of time and you swim. Both slide by your push minus his. On a loose cedar (~) under you, his push gains 1. Press pushes 1 and gains 1 breath. Inhale gains 2. Vault pushes 4 for 2 breath. If he's on ~, spin his trunk to cancel his push, push 1 and gain 2. Failed moves do nothing against his push.",
    actions:['Press','Inhale','Vault','Spin'],
    start:{...start,x:4,breath:2}
  }
  return {
    title:"The second shoe",
    intro:"A raider (R) comes inland for Ma Lin's boat money. As Lin (L), trip him twice in 8 beats. Pin a leather sail corner (P) where you stand and step left one, replacing any old pin. Back steps left one. Flick the cloth to shorten his advance by one. He moves left after you act. If he starts a beat on P, haul to trip him up to two spots right instead, freeing the pin. A missed haul wastes the beat. If he reaches you or you step off, you lose.",
    actions:['Pin','Back','Flick','Haul'],
    start:{...start,x:site.spots.length-4,r:site.spots.length-1,p:-1,hits:0}
  }
}
function beat(site) {
  return site.key==='raft'?[1,2,1,3,2,1,2,1]:[2,2,1,2,1,2,2,1]
}
function step(site,s,i) {
  if(s.result!=='play') return {...s}
  let n={...s,t:s.t+1}, end=site.spots.length-1
  const finish=(result,note)=>({...n,result,note})
  if(site.key==='bank') {
    if((i===0&&s.x%3===0)||(i===1&&s.x%3===2))
      return finish('loss','He slips round the end of the rake.')
    n.x+=[2,4,3,6][i]
    if(n.x>end) { n.x=s.x; return finish('loss','He gets away with the boat.') }
    if(site.mud.includes(n.x)) {
      n.hits++
      n.note='Another bootful of mud.'
      if(n.hits===site.mud.length) return finish('win','Both knees go under. Val has the rope!')
    } else n.note='His boots crunch on shell.'
    if(n.t===7) return finish('loss','The boat lifts. The rope pulls free.')
  } else if(site.key==='raft') {
    const spin=i===3&&site.loose.includes(s.x+1)
    const vault=i===2&&s.breath>=2
    const push=spin||i===0?1:vault?4:0
    const rival=spin?0:beat(site)[s.t]+Number(site.loose.includes(s.x))
    n.breath=Math.min(3,s.breath+(spin||i===1?2:vault?-2:i===0?1:0))
    n.x+=push-rival
    n.note=(spin?'He windmills! ':i===3?'Bound tight. ':i===2&&!vault?'Out of breath. ':'')+'You pushed '+push+', he pushed '+rival+'.'
    if(n.x>=end) { n.x=end; return finish('win','Splash! One more board for the roof.') }
    if(n.x<0) { n.x=-1; return finish('loss','You go under. Your niece fishes out your pole.') }
    if(n.t===8) return finish('loss','The pot rings. He holds his ground.')
  } else {
    if(i===3&&s.r===s.p) {
      n.r=Math.min(end,s.r+2)
      n.p=-1
      n.hits++
      n.note='His heel catches. Down he goes!'
      if(n.hits===2) return finish('win','He drops his knife and swims for it.')
    } else {
      if(i<2) {
        if(s.x===0) return finish('loss','You step off the planks.')
        if(i===0) n.p=s.x
        n.x--
      }
      n.r-=beat(site)[s.t]-Number(i===2)
      if(n.r<=n.x) {n.r=n.x; return finish('loss','He takes the purse.') }
      n.note=n.r===n.p?'His boot is on the leather!':i===3?'The cloth comes up empty.':'The bell sounds across the water.'
    }
    if(n.t===8) return finish('loss','His crew arrives on the flood.')
  }
  return n
}
function view(site,s) {
  const markers=[], green='#12604f', red='#aa3926', gold='#876116'
  function at(i,label,color) {
    if(site.spots[i]) {
      let [x,y]=site.spots[i]
      markers.push({x,y,label,color})
    }
  }
  let status
  const next=beat(site).slice(s.t).join(' ')
  if(site.key==='bank') {
    for(let m of site.mud) if(m!==s.x&&m!==s.x-3) at(m,'~',gold)
    at(s.x-3,site.mud.includes(s.x-3)?'N~':'N',green)
    at(s.x,site.mud.includes(s.x)?'T~':'T',red)
    status='Move '+s.t+'/7 · Mud '+s.hits+'/'+site.mud.length
  } else if(site.key==='raft') {
    for(let m of site.loose) if(m!==s.x&&m!==s.x+1) at(m,'~',gold)
    const free=i=>site.loose.includes(i)
    at(s.x,free(s.x)?'S~':'S',green)
    at(s.x+1,free(s.x+1)?'C~':'C',red)
    status='Beat '+s.t+'/8 · Breath '+s.breath+'/3'
    if(s.result==='play') status+=' · His pushes '+next+(free(s.x)?' (+1 now)':'')
  } else {
    if(s.p!==s.r) at(s.p,'P',gold)
    if(s.x!==s.r) at(s.x,'L',green)
    at(s.r,s.r===s.p?'RP':'R',red)
    status='Beat '+s.t+'/8 · Trips '+s.hits+'/2'
    if(s.result==='play') status+=' · Advances '+next
  }
  return {message:s.note||['','Keep the rake low.','The pot sounds.','His knife is out.'][['','bank','raft','pier'].indexOf(site.key)],status,markers}
}
