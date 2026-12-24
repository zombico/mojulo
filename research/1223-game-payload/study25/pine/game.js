function game(site) {
  return {
    title: "The weight of a foot",
    intro: "Ma Lin hands you the shoe-leather corners and steps onto the sail. “Tell me when my foot comes up.”\n"+
      "You’re her apprentice. Trip Ma at two different red cleats by bell 8. Spots count from 0 ashore to 8 at sea. You act first each bell. Ma steps one spot toward you on bells 2, 3, 5, 6, 7, 8 and plants on 1 and 4. If she reaches you, you lose.\n"+
      "Back away one spot toward shore, adding one ridge if you leave a cleat. Pleat adds two ridges in place. Feed lets out one ridge to stall Ma for this bell (no ridge, no stall).\n"+
      "Snap spends all ridges. To trip Ma, stand at an unused cleat ("+site.grips.join(", ")+") on a step bell with exactly one ridge per spot of gap before she moves. A trip cancels her step and uses up that cleat. A miss leaves the cleat free. Backing past 0 or running out of bells loses.",
    actions: ["Back", "Pleat", "Feed", "Snap"],
    start: {bell:0, you:7, ma:8, folds:2, used:[], result:"play",
      note:"The bell sounds over the water. Two ridges press against your thumbs."}
  }
}

function step(site,state,index) {
  let s={...state,used:[...state.used]}
  if(s.result!=="play") return s
  const gap=s.ma-s.you, grip=site.grips.includes(s.you)
  s.bell++
  let moving=s.bell!==1 && s.bell!==4
  if(index===0) {
    s.you--
    if(grip) s.folds++
    s.note=grip?"Your heel rolls out of the crescent. One new ridge.":"You draw the sail back a plank."
  } else if(index===1) {
    s.folds+=2
    s.note="Two quick tucks under the leather."
  } else if(index===2) {
    if(s.folds) {
      s.folds--
      s.note=moving?"You feed a ridge under her raised foot. She checks her step.":"You ease out one ridge."
      moving=false
    } else s.note="The cloth lies flat. Nothing to feed."
  } else {
    if(!grip) s.note="Your heel slides. No cleat here."
    else if(s.used.includes(s.you)) s.note="Ma knows that cleat now."
    else if(!moving) s.note="Both soles pin the sail."
    else if(s.folds!==gap) s.note=s.folds+" ridges for a gap of "+gap+". The last wrinkle falls "+(s.folds<gap?"short.":"past her foot.")
    else {
      s.used.push(s.you)
      s.note="You hook a heel and snap. Ma drops to one knee."
      moving=false
    }
    s.folds=0
  }
  if(moving) s.ma--
  if(s.used.length===2) {
    s.result="win"
    s.note="Ma lands sitting on a patch of old shoe leather. “Tomorrow you take the flood shift.”"
  } else if(s.you<0 || s.ma===s.you || s.bell===8) {
    s.result="loss"
    s.note+=s.you<0?" You step off the pier onto shore.":s.ma===s.you?" Ma taps your shoulder. Caught.":" The eighth bell fades. Practice is over."
  }
  return s
}

function view(site,s) {
  const pin=(i,label,color)=>({x:site.spots[i][0],y:site.spots[i][1],label,color})
  let markers=site.grips.filter(i=>i!==s.you && i!==s.ma)
    .map(i=>pin(i,s.used.includes(i)?"×":String(i),s.used.includes(i)?"#69615b":"#ba392b"))
  if(s.ma===s.you) markers.push(pin(s.ma,"Tag","#9b2c24"))
  else {
    if(s.you>=0) markers.push(pin(s.you,"You","#006962"))
    markers.push(pin(s.ma,"Ma","#603686"))
  }
  const live=s.result==="play", b=s.bell+1
  const here=site.grips.includes(s.you)?s.used.includes(s.you)?" (used)":" (cleat)":""
  return {message:s.note,markers,status:[
    live?"Bell "+b+"/8 · Ma "+(b===1||b===4?"plants":"steps"):s.result==="win"?"Won":"Lost",
    "You "+(s.you<0?"ashore":s.you)+here,"Ma "+s.ma,"Gap "+(s.ma-s.you),
    "Ridges "+s.folds,"Trips "+s.used.length+"/2"
  ].join(" | ")}
}
