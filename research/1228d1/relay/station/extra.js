// Physical clearance, vessel-service fittings and exposed connections.
function service(x,y,s,j){
 let u=x+(j%4===0?.77:-.77),v=y-.09*s
 // Comms stalk, flexure, head and recessed service cover
 let P=[u,y+.325*s,1.781],Q=[u+.128,y+.33*s,1.984]
 line(P,Q,.019,ink);line(Q,add(Q,X,.256),.024,steel)
 line(add(Q,X,.197),add(Q,X,.335),.047,ink)
 line(add(Q,X,.22),add(Q,X,.232),.048,amber,2)
 for(let k of [-1,1]){
 let xx=x+k*1.136
 for(let t=0;t<3;t++){
 let p=[xx,y+s*(.32-.133*t),.93],q=[x+1.01*k,y+s*(.2-.065*t),.29]
 let corner=[xx+k*.096,y-.202*s,.51]
 line(p,add(p,Z,-.087),.041,steel)
 cable(add(p,Z,-.08),corner,.023,.02+t*.004,t===0?ochre:ink)
 cable(corner,q,.1,.023,ink)}
 for(let z of [.29,.84])for(let i=0;i<3;i++)line([x+k*.92,y-.55*s,z+i*.044],[x+k*.92,y-.59*s,z+i*.044],.012,steel,4,6)
 }
 if(j==0||j==5){
 let u=x-.83*s,v=y-.51*s
 profile(u,v,[[.082,1.083],[.108,1.112],[.102,1.3],[.096,1.32],[.091,1.33],[.088,1.13],[.001,1.13]],pale,4,44)
 profile(u,v,[[.103,1.16],[.104,1.185]],ochre,4,44)
 ring([u+.113,v,1.203],X,Z,.056,.012,pale,4,14)
 drum(u,v,1.218,.088,.002,0x241c19,4,.088,15)
 }
}
