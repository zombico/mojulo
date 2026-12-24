function game(site) {
  return {
    title: "The Shoemaker’s Throw",
    intro: "“Put me on my back and the next boat’s yours.” You’re Ma Lin’s apprentice (A), holding the leather corner of a sail under her boots. Ma (M) starts one plank inland of you. Land her safely by the eighth bell.\n\nGive ground lets Ma drive you both seaward (+1, or +2 on rushes at bells 1, 4 and 6). Gather one new ridge per plank. Press moves both inland one plank and keeps every ridge. Press against a rush only from a red cleat or she trips you. Either fighter going off planks 0–8 loses you the bout.\n\nHeel throw ends the bout. You need at least five ridges to lift her and a red cleat under your heel (3, 5 or 7). She lands two planks seaward of you. A failed throw or a landing in water costs you the bout.",
    actions: ["Give ground", "Press", "Heel throw"],
    start: {bell:1, a:3, m:2, ridges:1, result:"play", note:"One fold already tugs at your palm. Ma dips her shoulder."}
  }
}

function step(site, state, index) {
  const s = {...state}
  if (s.result !== "play") return s
  const rush = [1,4,6].includes(s.bell)
  const braced = site.grips.includes(s.a)
  const lose = note => ({...s, result:"loss", note})
  if (index === 2) {
    if (!braced) return lose("Your heel slides on bare wood. Ma sits you down with a palm to the chest.")
    if (s.ridges < 5) return lose("The folds flatten before her boots lift. Ma catches your sleeve and spins you down.")
    s.m = s.a + 2
    if (s.m >= site.spots.length) return lose("A clean arc over your shoulder, then a splash. You get the job of drying the sail.")
    return {...s, result:"win", note:"Your heel locks into the worn crescent. One snap and Ma lands laughing on the canvas at " + s.m + ". “Here comes your first customer.”"}
  }
  if (index === 1 && rush && !braced) return lose("No iron to catch your heel. Ma hooks your ankle and down you go.")
  const d = index === 1 ? -1 : rush ? 2 : 1
  s.a += d
  s.m += d
  s.ridges += Math.max(0,d)
  if (s.a >= site.spots.length) return lose("You step backwards into thin air. Ma hauls you up by the sail.")
  if (s.m < 0) return lose("Ma steps ashore and bows. You drove her out of the ring.")
  s.note = d < 0 ? (rush ? "Iron takes the shock. " : "") + "You walk Ma inland, fist tight around the same folds."
    : rush ? "Two long strides back. Two more ridges buckle into your fist."
    : "A short step back feeds you one more ridge."
  if (s.bell === 8) return lose("The last bell fades. Ma is still standing.")
  s.bell++
  return s
}

function view(site,s) {
  const markers = []
  function mark(i,label,color) {
    if (!site.spots[i]) return
    const [x,y] = site.spots[i]
    markers.push({x,y,label,color})
  }
  site.grips.forEach(i => {
    if (i !== s.a && i !== s.m) mark(i,String(i),"#b43528")
  })
  mark(s.m,"M","#754798")
  mark(s.a,"A",site.grips.includes(s.a) ? "#b43528" : "#006c74")
  const cue = s.result === "play" ? ([1,4,6].includes(s.bell) ? "Ma rushes +2" : "Ma steps +1") : s.result === "win" ? "Won" : "Lost"
  return {
    message:s.note,
    status:"Bell " + s.bell + "/8 · " + cue + " · A " + (site.spots[s.a] ? s.a + (site.grips.includes(s.a) ? " on cleat" : " on wood") : "overboard") + " · Ridges " + s.ridges,
    markers
  }
}
