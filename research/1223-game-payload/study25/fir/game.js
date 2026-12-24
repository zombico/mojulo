function game(site) {
  return {
    title: "Two Leather Corners",
    intro: "A thief with a boat hook is chasing Ma Lin down a customer's sail. Pin both corners to catch him in the cloth before the flood brings the boats in.\n\nMa (M) acts first. Back 1 or 2 walks her backwards that many spots toward the sea (right), drawing the sail tight. Going past the last spot loses. The thief (T) then advances the number shown. If he reaches or passes Ma, she loses.\n\nHook holds position. On a free red cleat (C), if his advance would reach or pass Ma this turn, she hooks a corner and snaps the sail under his lifted foot. He falls in place, losing that advance. The cleat stays pinned (P). Otherwise Hook just waits and he advances normally. The second fall wins. Lose if he's still loose after turn 8. Spots are numbered from 1.",
    actions: ["Back 1", "Back 2", "Hook"],
    start: {m:2, t:0, turn:0, pins:[], result:"play",
            last:"A wrinkle runs up the sail to Ma's fingertips."}
  }
}

function step(site, state, index) {
  const s = {...state, pins:state.pins.slice()}
  if (s.result !== "play") return s
  const pace = firPace(s.turn++)
  const free = site.grips.includes(s.m) && !s.pins.includes(s.m)
  if (index === 2 && free && s.t + pace >= s.m) {
    s.pins.push(s.m)
    if (s.pins.length === 2) {
      s.result = "win"
      s.last = "The second corner holds. He rolls into a fold of sail and the boat hook clatters into the tide."
    } else {
      s.last = "The shoe leather bites on the iron. He lands on his knees and scrambles back up."
    }
  } else {
    if (index === 2) {
      s.last = free ? "His weight is still too far inland. Ma waits." :
        s.pins.includes(s.m) ? "That iron already holds a corner." : "Ma feels bare wood under her heel. No cleat."
    } else {
      s.m += index + 1
      if (s.m >= site.spots.length) {
        s.m = site.spots.length - 1
        s.result = "loss"
        s.last = "Ma steps off the end of the pier. The thief takes the sail."
        return s
      }
      s.last = "Ma draws the cloth back " + (index === 0 ? "one spot." : "two spots.")
    }
    s.t = Math.min(s.t + pace, s.m)
    if (s.t === s.m) {
      s.result = "loss"
      s.last += " His boat hook catches her apron. She lets go."
    } else s.last += " He advances " + pace + "."
  }
  if (s.turn === 8 && s.result === "play") {
    s.result = "loss"
    s.last += " The boats come alongside. He escapes with the sail."
  }
  return s
}

function firPace(turn) {
  return [1,1,1,2,1,1,1,2][turn]
}

function view(site, s) {
  const play = s.result === "play"
  const here = !site.grips.includes(s.m) ? "bare plank" :
    s.pins.includes(s.m) ? "pinned" : "free cleat"
  const status = (play ? "Turn " + (s.turn+1) + "/8" : s.result === "win" ? "Won" : "Lost") +
    " · Corners " + s.pins.length + "/2 · Ma " + (s.m+1) + " (" + here + ") · Thief " + (s.t+1)
  const message = s.last + (play ? " Next advance " + firPace(s.turn) +
    " · Gap " + (s.m-s.t) + "." : "")
  const markers = site.spots.map(([x,y], i) => {
    let label = String(i+1), color = "#756655"
    if (site.grips.includes(i)) {
      label = "C"+label
      color = "#bd3022"
    }
    if (s.pins.includes(i)) {
      label = "P"+(i+1)
      color = "#876120"
    }
    if (s.t === i) {label = "T"+(i+1); color = "#572357"}
    if (s.m === i) {label = s.t === i ? "MT" : "M"+(i+1); color = "#006e73"}
    return {x,y,label,color}
  })
  return {message,status,markers}
}
