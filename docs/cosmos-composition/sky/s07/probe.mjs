export function indexForms(forms,axis=1){
 let cells=new Map()
 for(let f of forms)if(f.role!='decor')for(let i=0;i<f.xyz.length;i+=9){
 let ids=[0,3-axis,axis], [a,b,h,c,d,k,e,g,l]=[0,3,6].flatMap(j=>ids.map(t=>f.xyz[i+j+t]))
 let det=(c-a)*(g-b)-(e-a)*(d-b);if(Math.abs(det)<1e-9)continue
 let tr=[a,b,h,c-a,d-b,k-h,e-a,g-b,l-h,det]
 for(let x=Math.floor(Math.min(a,c,e)/6);x<=Math.floor(Math.max(a,c,e)/6);x++)
 for(let y=Math.floor(Math.min(b,d,g)/6);y<=Math.floor(Math.max(b,d,g)/6);y++){
 let z=x*10000+y;if(!cells.has(z))cells.set(z,[]);cells.get(z).push(tr)}
 }
 return (x,y)=>{
 let top=-1000
 for(let [a,b,h,c,d,k,e,g,l,det] of cells.get(Math.floor(x/6)*10000+Math.floor(y/6))||[]){
 let u=((x-a)*g-(y-b)*e)/det,v=((y-b)*c-(x-a)*d)/det
 if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)top=Math.max(top,h+k*u+l*v)}
 return top}
}
