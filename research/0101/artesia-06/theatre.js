// Replay the same inputs as the test pilot. No game state is edited to change scenes.
let screening=false,cursor=0,delay=0
const scenes=['stair','court','west','archive','foundry','gaoler','eye','knot']
function cue(name){
 const at=walkthrough.stops[name]
 if(at<cursor){game=expedition();cursor=0}
 while(cursor<at)game.tick(walkthrough.record[cursor++])
 mode=delay=0;keys={};acc=0;last=0
 render()
}
function screen(){
 screening=true;game=expedition();cursor=0;opening=false;paused=false;useKey=false
 el('cover').hidden=true;el('hud').hidden=false;el('show').hidden=false
 el('stage').classList.add('watching')
 cue('stair')
}
function screenStep(){
 if(delay>0){delay--;return}
 if(cursor===walkthrough.record.length){delay=1000000;return}
 const i=walkthrough.record[cursor++],line=game.dialog?.lines[0]
 tick(i)
 if(game.dialog&&line!==game.dialog.lines[0])delay=126
}
function closeShow(){
 screening=false;el('show').hidden=true;el('stage').classList.remove('watching')
}
function stopShow(){
 closeShow();paused=false;opening=true;mode=0;last=0;acc=0;game=expedition()
 el('hud').hidden=true;el('cover').hidden=false;el('book').hidden=true
 resumeState();draw()
}
function takeOver(){
 if(stored&&!confirm('Replace your saved journey with this point in the run?'))return
 closeShow();paused=false;keys={};useKey=false;last=0;acc=0;save();render()
}
let sound=null
function enableSound(){
 try{
  sound??=new AudioContext()
  if(sound.state==='suspended')sound.resume().catch(()=>{})
 }catch{}
}
function effect(type){
 if(!sound||sound.state!=='running')return
 const t=sound.currentTime
 function ping(f,end,len,volume,wave='sine'){
  const o=sound.createOscillator(),v=sound.createGain()
  o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+.009)
  v.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(v).connect(sound.destination);o.start();o.stop(t+len)
 }
 if(type==='bell'){for(const f of [330,676,910,1456])ping(f,f*.998,2.6,.039)}
 if(type==='metal')ping(1380,760,.31,.038,'triangle')
 if(type==='blade')ping(260,56,.12,.038,'triangle')
 if(type==='strike'){ping(175,28,.69,.093,'triangle');ping(89,32,.41,.053,'sawtooth')}
 if(type==='gate'){ping(240,42,.81,.071,'triangle');ping(632,279,.45,.03)}
 if(type==='glass'){ping(1850,1620,.51,.034);ping(840,822,.52,.042)}
}
