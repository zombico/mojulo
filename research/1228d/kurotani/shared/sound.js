// Short, event-synchronous impacts, air and rain. All noise is local.
export function sound(){
 let a,out,noise,on=true
 const mix=(src,vol,f,filter,when=0,duration=.2)=>{
  let start=a.currentTime+when,end=start+duration,g=a.createGain()
  if(filter){let q=a.createBiquadFilter();q.type=filter;q.frequency.value=f;q.Q.value=.89;src.connect(q);q.connect(g)}
  else{src.frequency.setValueAtTime(f,start);src.frequency.exponentialRampToValueAtTime(f*.97,end);src.connect(g)}
  g.gain.setValueAtTime(.00001,start);g.gain.exponentialRampToValueAtTime(vol,start+.005);g.gain.exponentialRampToValueAtTime(.00001,end);g.connect(out)
  src.start(start);src.stop(end+.01)
 }
 function hiss(v,f,d){let s=a.createBufferSource();s.buffer=noise;mix(s,v,f,'bandpass',0,d)}
 function wake(){
  if(!on||!window.AudioContext)return
  if(!a){
   a=new AudioContext();out=a.createGain();out.gain.value=.57;out.connect(a.destination)
   noise=a.createBuffer(1,2*a.sampleRate,a.sampleRate)
   let ar=noise.getChannelData(0);for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1
   let s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter()
   s.buffer=noise;s.loop=true;g.gain.value=.054;f.frequency.value=1650
   s.connect(f);f.connect(g);g.connect(out);s.start()
  }
  a.resume().catch(()=>{});out.gain.value=.57
 }
 function layer(sec,d,v,pitch,end,pan,delay=0,noiseType=''){
  const s=noiseType?a.createBufferSource():a.createOscillator(),g=a.createGain(),lr=a.createStereoPanner()
  const start=a.currentTime+delay
  let node=s
  if(noiseType){
   s.buffer=noise
   node=a.createBiquadFilter();node.type=noiseType;node.Q.value=1.1
   s.connect(node)
  }
  node.frequency.setValueAtTime(pitch,start)
  node.frequency.exponentialRampToValueAtTime(end,start+d)
  g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(v,start+sec)
  g.gain.exponentialRampToValueAtTime(.00001,start+d)
  lr.pan.value=pan;node.connect(g);g.connect(lr);lr.connect(out)
  if(noiseType)s.start(start,(pitch%19)*.03)
  else s.start(start)
  s.stop(start+d+.01)
 }
 function weighted(v){
  const side=v.who==='e'?.28:-.28,point=v.act==='thrust'
  if(v.type==='swing'){
   layer(.069,.249,.39,point?930:440,point?2270:1310,side,0,'bandpass')
   layer(.085,.238,.42,346,88,-side,.013,'lowpass')
   layer(.043,.168,.089,4150,1270,-side,.059,'highpass')
  }
  if(v.type==='cue'&&v.act!=='return')layer(.021,.24,.14,1130,374,side,0,'bandpass')
  if(v.type==='parry'||v.type==='block'){
   const strong=v.type==='parry'
   layer(.001,.091,.69,5300,1170,side,0,'bandpass')
   layer(.001,.141,.282,227,strong?90:119,0)
   layer(.001,.16,.25,918,210,-side,.015,'bandpass')
   for(const [i,r] of [1,1.73,2.89,4.23,5.19,7.52].entries()){
    const f=(strong?781:513)*r
    layer(.0015,(strong?1.37:.51)/(1+i*.155),.091/(1+i*.44),f,f*.997,side,.002*i)
    if(i<3)layer(.013,strong?1.15:.43,.032/(1+i*.5),f+6,f+3,-side,.027+i*.004)
   }
  }
  if(v.type==='hit'){
   layer(.003,.34,.57,point?153:201,43,side)
   layer(.006,.235,.91,1040,133,0,0,'lowpass')
   layer(.003,.16,.39,3420,931,-side,0,'bandpass')
   layer(.017,.34,.38,669,232,side,.04,'bandpass')
   layer(.002,.43,.047,1938,1811,side,.03)
  }
  if(v.type==='dodge'||v.type==='step'){
   const d=v.type==='dodge'
   layer(.009,d?.34:.16,d?.46:.23,496,135,side,0,'lowpass')
   layer(.035,d?.39:.18,d?.134:.069,1532,516,side,.014,'bandpass')
  }
  if(v.type==='lock'){
   layer(.002,.39,.063,2680,2657,.16)
   layer(.009,.186,.25,4810,780,0,0,'bandpass')
  }
 }
 function play(v,weight=false){
  if(!on||!a)return
  if(v.type==='bell'){[1,2.71,4.13,5.4,8.06].forEach((h,i)=>mix(a.createOscillator(),.23/(1+i),v.f*h,null,0,4.7/(1+i*.46)));return}
  if(weight)return weighted(v)
  switch(v.type){
   case 'swing':hiss(.55,1070,.32);hiss(.33,3550,.21);break
   case 'block':case 'parry':
    hiss(.79,3900,.21)
    for(let [i,f] of [688,1874,2737,4391,6131].entries())mix(a.createOscillator(),.123/(i+1),f*(v.type==='parry'?1:.65),null,0,v.type==='parry'?1.13:.48)
    break
   case 'hit':hiss(.92,620,.43);hiss(.41,4300,.19);mix(a.createOscillator(),.44,103,null,0,.32);break
   case 'step':hiss(.15,450,.14);break
   case 'dodge':hiss(.49,630,.41);break
   case 'lock':hiss(.29,3100,.16);mix(a.createOscillator(),.064,2700,null,0,.5)
  }
 }
 return {wake,play,toggle(){on=!on;if(!on&&out)out.gain.value=0;else wake();return on}}
}
