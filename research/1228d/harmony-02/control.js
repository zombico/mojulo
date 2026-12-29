const rockButton=$('rock')
function labelRock(){
 rockButton.textContent=highRung?'Strata · G':'Before · G'
 rockButton.title='Toggle quarry treatment (G)'
 rockButton.setAttribute('aria-pressed',String(highRung))
}
function cycleRock(){
 selectRock(!highRung)
 labelRock()
 if(mode==='study')plateDraw()
 else if(mode==='play')live()
 else if(mode==='film'||mode==='victory')frameDraw(filmTime)
 else if(mode==='inspect')hangar.draw(0)
 else if(mode==='home')cover(homeTime)
}
labelRock()
rockButton.onclick=()=>{cycleRock();rockButton.blur()}
window.addEventListener('keydown',e=>{
 if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyG')cycleRock()
})
