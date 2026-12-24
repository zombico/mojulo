function game(site) {
  return {
    title: "The Weight in the Wrinkle",
    intro: "Ma Lin offers you the leather corner. Throw her onto the sail before she throws you. You're AP, facing inland toward Ma. Her steps run rush, draw, draw, rush, draw, rush, draw, draw. On a rush you both move 2 planks out (+), on a draw both move 1 inland (−). Gather adds one ridge per plank moved. Glide keeps the count. Instead, Post at a red cleat (3, 5, 7) to stay put and spend 1 ridge while Ma takes just one plank in her direction. Flip to throw her as she draws, with your heel at a cleat and exactly 3 ridges plus one per plank of distance between your spots. A mistimed Flip or impossible Post, touching Ma, leaving spots 0–8 with either foot, or failing to throw by the end of turn 8 loses.",
    actions: ["Gather", "Glide", "Post", "Flip"],
    start: {turn:0, you:3, ma:1, ridges:1, result:"play", last:"The buoy rings. A single fold rises under your hands."}
  }
}

function rushAt(turn) {
  return [0,3,5].includes(turn)
}

function step(site,state,index) {
  const s = {...state}
  if (s.result !== "play") return s
  const rush = rushAt(s.turn++)
  const cleat = site.grips.includes(s.you)
  const need = s.you - s.ma + 3
  function lose(reason) {
    s.result = "loss"
    s.last = reason
    return s
  }
  if (index === 3) {
    if (rush) return lose("Ma runs straight over the fold. You land on your back.")
    if (!cleat) return lose("Your heel skates on the boards. Ma pulls you down.")
    if (s.ridges < need) return lose("The sail snaps taut before her foot lifts. Ma has you down.")
    if (s.ridges > need) return lose("Too much slack. Ma steps clear and rolls you over.")
    s.result = "win"
    s.last = "You feel her heel lift and turn the leather corner. Ma lands laughing on the sail. “Now do it with wet cloth.”"
    return s
  }
  if (index === 2) {
    if (!cleat) return lose("Your heel misses iron. Ma pulls you off balance.")
    if (!s.ridges) return lose("No fold to pay out. The leather jerks you off your feet.")
    s.ridges--
    s.ma += rush ? 1 : -1
    s.last = "You hook a heel in the worn crescent. One ridge slips away."
  } else {
    const move = rush ? 2 : -1
    s.you += move
    s.ma += move
    if (index === 0) {
      s.ridges += Math.abs(move)
      s.last = rush ? "You give ground. Two ridges roll up the sail." : "You follow Ma inland, pinching up one more ridge."
    } else s.last = "The sail slides with you. Every fold holds."
  }
  if (s.ma >= s.you) return lose("Ma gets a shoulder under your arm and tips you over.")
  if (s.ma < 0 || s.you >= site.spots.length) return lose("A foot leaves the marked boards. Ma calls the bout.")
  if (s.turn === 8) return lose("The bell rings again. Ma is still standing.")
  return s
}

function view(site,s) {
  const markers = []
  function mark(i,label,color) {
    if (site.spots[i]) {
      const [x,y] = site.spots[i]
      markers.push({x,y,label,color})
    }
  }
  for (const i of site.grips) if (i !== s.you && i !== s.ma) mark(i,String(i),"#bb3928")
  mark(s.ma,"Ma","#65348b")
  mark(s.you,"AP","#006f71")
  const cue = s.result === "play" ? "Turn " + (s.turn+1) + "/8 · " + (rushAt(s.turn) ? "Rush +2" : "Draw −1") : s.result === "win" ? "You win" : "Ma wins"
  const status = cue + " · AP " + s.you + (site.grips.includes(s.you) ? " on iron" : " on wood") + " · Ma " + s.ma + " · Ridges " + s.ridges + " (Flip needs " + (3+s.you-s.ma) + ")"
  return {message:s.last,status,markers}
}
