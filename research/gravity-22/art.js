const m=p.marks||[],has=x=>m.includes(x)
function keeper(x,y,s){
 person(x,y,s,dir)
 local(x,y,s*dir,s,()=>{path('#37597a',-10,-20,-7,-41,0,-46,7,-42,10,-21);path('#91b9c6',-7,-42,-3,-46,7,-43,6,-40)})
}
if(has('iva_pier'))keeper(ex+15,ey-8,.83)
if(has('iva_door'))keeper(H-12,S-9,.76)
if(has('skiff')){path(ink,950,472,1040,468,1024,484,964,484);path(2,944,472,1043,467)}
if(has('basket')){path('#ac7648',782,410,803,401,802,413,785,420);path(2,786,411,788,398,797,395,801,405)}
if(has('gulls'))for(let [x,y] of [[305,235],[323,230],[290,222]])path(2,x-6,y-3,x,y,x+5,y-5)
for(const place of ['pier','window'])if(has('pennant_'+place)){
 const x=place==='pier'?ex+35:H-41,y=place==='pier'?ey-(p.hold?3:22):S-48
 path(2,x,y,x,y-71);path('#ff6648',x,y-71,x-44,y-64,x,y-51);path('#ffefd0',x-12,y-69,x-18,y-68,x-18,y-59,x-12,y-56)
}
for(const place of ['rail','window'])if(has('scarf_'+place)){
 const x=place==='rail'?H-54:H+24,y=place==='rail'?S-27:S-51
 if(place==='rail'){path(3,x-15,y,x+20,y);path(2,x-15,y,x-15,y+25);path(2,x+19,y,x+19,y+20)}
 path('#ffbd42',x-8,y,x+6,y,x+5,y+12,x-4,y+28,x-14,y+26,x-6,y+10);path('#d78926',x+1,y,x+9,y,x+12,y+22,x+4,y+23)
}
if(p.hold){
 path(5,ex+10,ey-42,ex+2,ey-51,ex-9,ey-67)
 dot(ex-9,ey-67,3,ink)
}
