const score=new Audio();score.preload="none";score.src=URL.createObjectURL(new Blob([bin("score.mp3")],{type:"audio/mpeg"}));delete DATA["score.mp3"]
let audioContext,sfx,prevFx=-1,boostFx=-5,bold=0,imp=-1
const sounds={walk:[.03,1.26],jet:[1.96,2.59],lock:[5,.7],shot:[6.35,.56],hit:[6.25,2.25],burn:[10.83,5.86]}
const cues=[[6.97,'jet',.34,.7],[16.93,'walk',.58],[17.51,'jet',.54],[18.95,'jet',.38,.82],[22.83,'walk',.61],[25.35,'jet',.47,1.15],[29.73,'lock',.09,1.5],[32.65,'jet',.4],[32.93,'shot',.43,1.65],[34.07,'hit',.62,1.18],[36.37,'hit',.74,1.54],[38,'hit',.59,1.1],[42.45,'jet',.72,1.29],[46.88,'walk',.97,.75],[48.75,'shot',.78,.82],[49.48,'hit',.97,.77],[51.32,'jet',.48,2],[53.05,'burn',.71,1.41],[58.2,'walk',.7],[59.36,'jet',.39,.72],[61.52,'jet',.4,.86],[63.67,'hit',.8,.8],[64.21,'hit',.84,.84],[66.8,'burn',.95,.79],[67.4,'burn',.5,.96]]
function soundInit(){
 if(!audioContext&&window.AudioContext){
  audioContext=new AudioContext()
  audioContext.decodeAudioData(bin('effects.mp3').buffer).then(x=>sfx=x).catch(()=>{})
 }
 if(audioContext?.state==='suspended')audioContext.resume().catch(()=>{})
}
function fx(name,vol=.65,rate=1){
 if(!sfx||!musicOn||paused)return
 const a=audioContext,g=a.createGain(),s=a.createBufferSource(),[at,len]=sounds[name]
 s.buffer=sfx;s.playbackRate.value=rate;s.connect(g);g.connect(a.destination)
 let t=a.currentTime,d=len/rate
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*.79,t+.022);g.gain.setValueAtTime(vol*.79,t+d*.61);g.gain.linearRampToValueAtTime(0,t+d-.001)
 s.start(t,at,len)
}
function scoreAt(t){
 score.volume=.6;score.muted=!musicOn;score.loop=mode==='play';score.currentTime=t
 prevFx=t-.001;if(!paused)score.play().catch(()=>{})
}
function liveSounds(){
 let t=run.time
 if(t<boostFx-4){boostFx=-5;imp=-1;bold=-1}
 if(run.engine>.86&&t-boostFx>2){fx('jet',.28);boostFx=t}
 if(t>bold&&run.shots.length){fx('shot',.28,1.91);bold=t+.31}
 for(const e of run.impacts)if(e.at>imp){fx('hit',.5,e.k<1?1.53:1.09);imp=e.at}
}
function movieSounds(t){
 for(let [at,key,v,r] of cues)if(prevFx<at&&at<=t)fx(key,v,r)
 prevFx=t
}
