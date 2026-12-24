function game(site) {
  return {
    title: "The Weight of a Wrinkle",
    intro: "You’re Ma Lin’s apprentice. Draw her from plank 8 to 6 by the eighth bell. Each bell, take one action. Back steps inland (−1 plank, −1 ridge). In steps seaward (+1 plank, +1 ridge). Gather removes two ridges. Feed adds two. Stay on the pier and short of Ma. Leave at least one ridge after your move or she catches you pulling and wins. On even bells Ma then snatches away one ridge. If it’s the last, you must have a heel against a red cleat (3, 5, 7) or she pulls you down. Braced, you turn her pull against her and take one plank. After her first stumble she shakes four fresh ridges into the sail.",
    actions: ["Back −1", "In +1", "Gather −2", "Feed +2"],
    start: {bell: 0, you: 5, ma: 8, folds: 3, result: "play",
      note: "A shoe-leather corner in each fist. Ma waits for the buoy bell."}
  }
}

function step(site, state, index) {
  const s = {...state}
  if (s.result !== "play") return s
  s.bell++
  const next = s.you + [-1, 1, 0, 0][index]
  function lose(note) {
    s.result = "loss"
    s.note = note
    return s
  }
  if (next < 0 || next >= s.ma)
    return lose(next < 0 ? "Your heel meets the bank. Ma takes the bout." :
      "You step into Ma’s reach. She catches your wrist.")
  s.you = next
  s.folds += [-1, 1, -2, 2][index]
  if (s.folds <= 0) {
    s.folds = 0
    return lose("The sail snaps tight too soon. Ma reads your pull and trips you.")
  }
  s.note = ["You walk the cloth backwards.", "You close the distance.",
    "You gather two folds against your hip.", "You let two ridges roll out."][index]
  if (s.bell % 2 === 0) {
    s.folds--
    if (s.folds) s.note += " Ma takes one ridge. The rest swallow her pull."
    else {
      if (!site.grips.includes(s.you))
        return lose("The last ridge goes flat. Your heels skid and Ma sits you down.")
      s.ma--
      if (s.ma === 6) {
        s.result = "win"
        s.note = "Your heel holds. Ma stumbles onto plank 6 and bows."
        return s
      }
      s.folds = 4
      s.note = "You pivot in the worn crescent. Ma gives a plank and flips four ridges into the sail."
    }
  }
  if (s.bell === 8) return lose(s.note + " Time’s up. Ma holds the pier.")
  return s
}

function view(site, s) {
  function mark(i,label,color) {
    const [x,y] = site.spots[i]
    return {x,y,label,color}
  }
  const braced = site.grips.includes(s.you)
  const timing = s.result === "play" ?
    "Bell " + (s.bell+1) + "/8" + (s.bell%2 ? " · Ma pulls after you" : " · Your move only") :
    (s.result === "win" ? "Won" : "Lost") + " on bell " + s.bell
  return {
    message: s.note,
    status: timing + " | Ridges " + s.folds + " | You " + s.you +
      (braced ? " (braced)" : " (open)") + " | Ma " + s.ma + " → 6",
    markers: [...site.grips.filter(i=>i!==s.you && i!==s.ma).map(i=>mark(i,"C","#bd3928")),
      mark(s.you,"You","#056653"), mark(s.ma,"Ma","#623781")]
  }
}
