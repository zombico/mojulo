function game(site) {
  return {
    title: "The Heel Turn",
    intro: "A thief with a gutting knife has come for Ma Lin’s takings. His boots are on her sail. She feels each rush in the cloth.\n\nYou are Ma. Each bell, hold or walk backward 1 or 2 spots inland (left), then the thief runs left by the first number shown. Once per fight, Feed lets you hold and give him slack, cutting this rush by 1. After that, Feed counts as Hold.\n\nMake him land exactly on you at a fresh red cleat. Ma pivots and whips the sail tight, throwing him back to spot 9 and bending that cleat shut. Three throws disarm him. If he passes you, lands on you anywhere else, or you step off the pier, you lose. Win by bell 8. Spots count from 1 inland.",
    actions: ["Hold", "Back 1", "Back 2", "Feed"],
    start: {turn:0, ma:7, thief:8, spent:[], feed:true, rush:[1,2,2,1,2,1,1,2],
      result:"play", note:"A wrinkle lifts. His boot is off the boards."}
  }
}

function step(site,s,index) {
  const n = {...s,spent:[...s.spent],rush:[...s.rush]}
  if (s.result !== "play") return n
  if (index === 3 && !s.feed) index = 0
  const speed = n.rush[n.turn++] - (index === 3 ? 1 : 0)
  if (index === 3) n.feed = false
  else n.ma -= index
  n.thief -= speed
  function lose(message) { n.result = "loss"; n.note = message }
  if (n.ma < 0) lose("Ma’s heel slips off the last plank.")
  else if (n.thief < n.ma) lose("He runs past the fold and catches Ma with the knife.")
  else if (n.thief === n.ma) {
    if (!site.grips.includes(n.ma)) lose("Bare boards. Ma has nothing to brace against.")
    else if (n.spent.includes(n.ma)) lose("The flattened iron won’t hold a loop.")
    else {
      n.spent.push(n.ma)
      n.thief = site.spots.length - 1
      n.note = ["A leather corner catches. He rolls all the way back to the edge.",
        "Ma turns in the worn crescent. He lands hard by the water.",
        "The knife spins into the flood. Ma puts a foot on his sleeve."][n.spent.length-1]
      if(n.spent.length===3) n.result="win"
    }
  } else n.note = speed ? "He runs " + speed + ". The sail draws tight." : "His boot sinks into the loose fold."
  if(n.turn===8 && n.result==="play") lose("The flood lifts the sail off the pier. Ma gives up the purse.")
  return n
}

function view(site,s) {
  const markers=[]
  function pin(i,label,color) {
    const [x,y]=site.spots[Math.max(0,i)]
    markers.push({x,y,label,color})
  }
  for (const i of site.grips) {
    if(i===s.ma || i===s.thief) continue
    if(s.spent.includes(i)) pin(i,"×","#767676")
    else pin(i,"C","#b62c20")
  }
  if (s.ma===s.thief) pin(s.ma,"M/T","#7a2434")
  else {
    pin(s.ma,"Ma","#00766b")
    pin(s.thief,"T","#452568")
  }
  const fresh=site.grips.filter(i=>!s.spent.includes(i)).map(i=>i+1)
  const lead=s.result==="play" ? "Bell "+(s.turn+1)+"/8 · Rushes "+s.rush.slice(s.turn).join(" → ") : s.result.toUpperCase()
  return {markers,message:s.note,status:lead+" · Throws "+s.spent.length+"/3 · Feed "+(s.feed?"ready":"used")+
    " · Fresh C "+(fresh.join(", ")||"none")+" · Ma "+Math.max(0,s.ma+1)+" · T "+Math.max(0,s.thief+1)}
}
