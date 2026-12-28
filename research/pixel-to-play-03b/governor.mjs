// Track browser presentation cadence independently from optional GPU queries.
export function summary(a){
 if(!a.length)return {fps:0,p95:0,late:0}
 const sorted=a.slice().sort((x,y)=>x-y)
 return {fps:1000*a.length/a.reduce((a,b)=>a+b,0),p95:sorted[Math.ceil(.95*a.length)-1],late:a.filter(v=>v>17.17).length}
}
export function governor(gl){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const pending=[],gpu=[],samples=[]
 let started=null,previous=null,cool=0,level=0,calm=0
 function clear(){
 for(const q of pending)gl.deleteQuery(q)
 pending.length=gpu.length=samples.length=0
 previous=null;cool=calm=0
 }
 function begin(now,auto){
 if(ext){
 const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
 while(pending.length&&(disjoint||gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE))){
 const q=pending.shift()
 if(!disjoint){gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);if(gpu.length>45)gpu.shift()}
 gl.deleteQuery(q)
 }
 if(pending.length<6){
 started=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,started)
 }
 }
 const dt=previous===null?0:now-previous;previous=now
 if(dt>0){samples.push(dt);if(samples.length>90)samples.shift()}
 if(!auto||++cool<24)return false
 const s=summary(samples.slice(-24)),g=gpu.length?summary(gpu.slice(-24)).p95:0
 const old=level
 if(s.fps<56||s.p95>21||g>16.7){level=Math.min(4,level+1);calm=0}
 else if(s.fps>=59&&s.p95<17.3&&(!g||g<12.2)){
 if(++calm>=5){level=Math.max(0,level-1);calm=0}
 }else calm=0
 cool=0
 if(level!==old){samples.length=0;gpu.length=0;return true}
 return false
 }
 function end(){if(started){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(started);started=null}}
 return {clear,begin,end,get scale(){return [1,.9,.8,.68,.55][level]},get quality(){return 1-level*.25},
 read(){return {...summary(samples),gpu:gpu.length?summary(gpu).p95:null}}}
}
