function game(site) {
  return {
    title:"The Five-Ridge Throw",
    intro:"You’re Ma Lin’s apprentice (Ap). Put Ma on her back by the eighth bell. Each bell she rushes or feints. You move together, Ma one plank inland of you. Planks run from 0 inland to 8 at sea.\n\nYield backs you seaward. On a rush, take two steps and gather two ridges of sail. On a feint, take one step and lose one ridge.\nPress drives you both one step inland. Keep your ridges on a feint. Spend one on a rush.\nHook holds you still at a red cleat ("+site.grips.join(", ")+"). On a feint you keep your ridges. On a rush, hook with at least five ridges to throw Ma and win. With fewer she throws you.\n\nHook off a cleat, spend or lose a ridge you lack, or let either fighter leave the pier and you lose.",
    actions:["Yield","Press","Hook"],
    start:{p:3,r:1,t:0,result:"play",note:"One ridge lies in your palm. Ma leans into the cloth."}
  }
}

function step(site,state,index) {
  const s={...state}
  if(s.result!=="play") return s
  const rush="RFFRFRFR"[s.t++]==="R"
  function lose(note) {s.note=note;s.result="loss";return s}
  if(index===2) {
    if(!site.grips.includes(s.p)) return lose("Your heel finds bare wood. Ma sweeps your feet.")
    if(rush) {
      if(s.r<5) return lose("Too little sail to catch her. Ma turns the throw on you.")
      s.result="win"
      s.note="You feel her weight lift through the cloth. One turn on the iron and Ma lands laughing on the sail."
      return s
    }
    s.note="You wedge a heel against the iron. Her feint draws no cloth from you."
  } else {
    const back=index===0
    if(back!==rush) {
      if(!s.r) return lose("No ridge left to give. The stitched edge slips free.")
      s.r--
    }
    s.p+=back?(rush?2:1):-1
    if(s.p<1 || s.p>=site.spots.length) {
      const sea=s.p>=site.spots.length
      s.p=sea?site.spots.length-1:1
      return lose(sea?"You step into the flood. Ma hauls you back.":"Ma steps ashore. The bout is out of bounds.")
    }
    if(back && rush) s.r+=2
    s.note=back?(rush?"Two steps back. Two new ridges bunch against your thumb.":"You fall for the feint. A ridge slips out as you back up."):
      (rush?"One ridge pays for a step into her rush.":"You walk her inland, keeping every ridge.")
  }
  if(s.t===8) return lose(s.note+" The last bell fades. Ma is still standing.")
  return s
}

function view(site,s) {
  const marker=(i,label,color)=>({x:site.spots[i][0],y:site.spots[i][1],label,color})
  const markers=site.grips.filter(i=>i!==s.p&&i!==s.p-1).map(i=>marker(i,String(i),"#b32c20"))
  markers.push(marker(s.p-1,"Ma","#482674"),marker(s.p,"Ap","#006458"))
  const remaining=Array.from("RFFRFRFR".slice(s.t),c=>c==="R"?"Rush":"Feint")
  const status=s.result==="play"?"Bell "+(s.t+1)+"/8 • "+remaining.join(" → "):
    (s.result==="win"?"You win":"You lose")+" on bell "+s.t
  return {markers,status,message:"Plank "+s.p+(site.grips.includes(s.p)?" (cleat)":"")+" • "+s.r+" ridge"+(s.r===1?"":"s")+". "+s.note}
}
