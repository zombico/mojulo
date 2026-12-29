export const heights=[0,.45,.75,1.05]
export function checkpoint(sneakRoutes,h){
 const boxes=h?[{min:[2.4,5,0],max:[2.8,24,h]}]:[]
 const watcher={id:'post',at:[5.5,20],heading:-Math.PI/2,cone:1.2,range:14,hear:0}
 const {direct,sneak}=sneakRoutes({bounds:[0,0,9,30],start:[4.5,1],goal:[4.5,29],seconds:60,boxes,watchers:[watcher]})
 return {h,seen:direct.seen,seconds:sneak?.seconds??null,path:sneak?.path.map(p=>[...p.at,p.t,p.stance])??[]}
}
