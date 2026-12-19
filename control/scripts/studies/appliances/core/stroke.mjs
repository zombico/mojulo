import {changeover,envelope} from './changeover.mjs'
export const tool={height:110,reach:110,face:107,lip:8,thickness:8,back:129.5,margin:15}
export const spec=envelope(tool)
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
export function stroke(t,withdraw=true,verified=true){
 const retreat=withdraw?150:0
 const before={mode:'comb',speed:0,load:0,free:24+retreat,locked:true}
 const decision=changeover(before,'blade',spec)
 const ready=decision==='INDEX'
 const lock=ready&&verified&&changeover({...before,mode:'blade',locked:verified},'blade',spec)==='READY'
 const progress=ready?smooth((t-4)/2):0
 const x=300*smooth(t/2)-retreat*smooth((t-2.5)/1.25)+(lock?590*smooth((t-6.6)/3.4):0)
 const phase=t<2?'Loosen':t<2.5?'Stop':t<3.75&&withdraw?'Back clear':!ready?'Blocked · withdraw':t<4?'Check clearance':t<6?'Index':t<6.6?'Check lock':!lock?'Hold · no lock':t<10?'Plow':'Park'
 return {x,phase,progress,decision,free:before.free,locked:t<4||!ready||t>=6.6&&lock}
}
