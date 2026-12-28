// Still pond. x,y in pond metres, time in seconds. No dependence on a clock or a canvas.
export function pond({t,stones,pads,speed,reach}){
 return {rings:[],rise:(x,y)=>0,lit:pads.map(()=>null)}
}
