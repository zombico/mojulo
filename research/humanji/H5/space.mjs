// Positive volume overlap. Contact at a face is allowed.
export function overlaps(u,v){
 return !!u&&!!v&&u.a.every((x,j)=>x<v.b[j]&&u.b[j]>v.a[j])
}
export function passage(x,X,z,width,height,margin=0){
 if(!(x<X&&width>0&&height>0&&margin>=0))throw Error('invalid dimensions')
 let r=width/2
 return {a:[x-r,0,z-r],b:[X+r,height+margin,z+r]}
}
export function reconsider(region,{old,next}){
 return overlaps(region,old)||overlaps(region,next)
}
export function inspect(region,boxes,{revision,complete=false}){
 const witnesses=boxes.filter(b=>overlaps(region,b)).map(b=>b.id)
 return {revision,region,witnesses,status:witnesses.length?'occupied':complete?'clear':'unknown'}
}
