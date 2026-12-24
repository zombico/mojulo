function game(site) {
  return {
    title: "The Cobbler’s Throw",
    intro: "You’re Ma Lin’s apprentice. She stands on the sail one plank inland of you. Take her feet out from under her by the eighth bell. Planks run from 0 inland to " + (site.spots.length-1) + " seaward. Red cleats sit at " + site.grips.join(", ") + ".\n\nMa repeats Rush, Probe, Probe. Each bell, choose one move.\nGive ground — Both move seaward. A rush bunches two ridges under her feet and carries you two planks. A probe moves you one plank without adding ridges.\nDrive in — Both move one plank inland. Against a rush you must start at a cleat and spend two ridges or she bowls you over.\nHeel hook — On a probe, hook the leather corner over a cleat at your feet and kick the folds taut. With five or more ridges you win. A failed hook loses.\n\nIf either of you leaves the pier or time runs out, Ma wins.",
    actions: ["Give ground","Drive in","Heel hook"],
    start: {turn:0, spot:3, ridges:1, result:"play", message:"Ma lowers a shoulder. One wrinkle pulls against your thumbs."}
  }
}

function step(site,state,index) {
  const s = {...state}
  if (s.result !== "play") return s
  const rush = s.turn % 3 === 0
  const braced = site.grips.includes(s.spot)
  s.turn++
  function lose(reason) {
    return {...s,result:"loss",message:reason}
  }
  if (index === 2) {
    if (!braced) return lose("Your heel finds bare wood. Ma trips you with the loose corner.")
    if (rush) return lose("Both her feet are planted for the rush. She drives you flat.")
    if (s.ridges < 5) return lose("Too little cloth beneath her. Ma steps over the folds and sweeps your ankle.")
    return {...s,result:"win",message:"You feel her heel lift through the cloth. One kick and the folds snap flat. Ma lands sitting down, laughing."}
  }
  if (index === 0) {
    const distance = rush ? 2 : 1
    if (s.spot + distance >= site.spots.length) return lose("You step backwards into the flood. Ma hauls you in by the sail.")
    s.spot += distance
    if (rush) s.ridges += 2
    s.message = rush ? "You give two planks. Two new ridges gather at Ma’s toes." : "Ma follows you one plank on light feet. The cloth stays as it was."
  } else {
    if (rush && (!braced || s.ridges < 2)) return lose("You need a cleat and two ridges to turn a rush. Ma takes you down.")
    if (s.spot <= 1) return lose("Ma steps onto dry land. You’ve driven her clear of the sail.")
    s.spot--
    if (rush) s.ridges -= 2
    s.message = rush ? "You brace and pay out two folds, turning her rush one plank inland." : "You crowd Ma back one plank, keeping every fold."
  }
  if (s.turn === 8) return lose("The eighth bell sounds with Ma still standing.")
  return s
}

function view(site,state) {
  const p = state.spot
  function pin(i,label,color) {
    const [x,y] = site.spots[i]
    return {x,y,label,color}
  }
  const markers = site.grips.filter(i=>i!==p && i!==p-1).map(i=>pin(i,String(i),"#bb3422"))
  markers.push(pin(p-1,"Ma","#54315f"),pin(p,"You","#006862"))
  const cue = state.result === "play" ? "Bell " + (state.turn+1) + "/8 · " + (state.turn%3===0 ? "Rush" : "Probe") : (state.result==="win" ? "You win" : "Ma wins") + " · Bell " + state.turn
  return {message:state.message,status:cue+" · Plank "+p+(site.grips.includes(p)?" (cleat)":"")+" · Ridges "+state.ridges,markers}
}
