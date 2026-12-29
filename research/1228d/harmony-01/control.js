const artButton=$('art')
function labelArt(){
 artButton.textContent=treatments[treatment]+' · H'
 artButton.title='Art pass (H) · Original / Iron Rose / Harmony'
}
function cycleArt(){
 issue((treatment+1)%3)
 labelArt()
 if(mode==='study')plateDraw()
 else if(mode==='play')live()
 else if(mode==='film'||mode==='victory')frameDraw(filmTime)
 else if(mode==='inspect')hangar.draw(0)
 else if(mode==='home')cover(homeTime)
}
labelArt()
artButton.onclick=()=>{cycleArt();artButton.blur()}
window.addEventListener('keydown',e=>{
 if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyH')cycleArt()
})
