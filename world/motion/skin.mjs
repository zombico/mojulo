import {add,sub,mul,mix,dot,cross,unit,len} from './math.mjs'
function basis(up,hint){
 const z=unit(up),y=unit(cross(z,hint)),x=unit(cross(y,z))
 return [x,y,z]
}
export function matrices(r,p){
 const result=[],X=[1,0,0],Y=[0,1,0],width=(b,t)=>sub(b[t+'R'],b[t+'L'])
 function align(a,b,h,k,base=r[a],target=p[a]){
  const q=sub(r[b],r[a]),v=sub(p[b],p[a]),A=basis(q,h),B=basis(v,k)
  const stretch=len(v)/len(q)
  B[2]=mul(B[2],stretch)
  const rot=axis=>B.reduce((out,t,i)=>add(out,mul(t,dot(A[i],axis))),[0,0,0])
  const matrix=[...rot(X),...rot(Y),...rot([0,0,1]),...sub(target,rot(base))]
  // Transform normals by the inverse transpose for the length change.
  B[2]=mul(B[2],1/(stretch*stretch))
  matrix.push(...rot(X),...rot(Y),...rot([0,0,1]))
  result.push(matrix)
 }
 align('pelvisHub','navel',X,width(p,'hip'))
 align('neckHub','navel',X,width(p,'shoulder'))
 align('headBase','headTop',X,X)
 for(const s of ['R','L']){
  const d=unit(sub(p['elbow'+s],p['shoulder'+s])),e=unit(sub(p['wrist'+s],p['elbow'+s]))
  let h=unit(cross(d,e))
  if(len(h)<.01)h=X
  align('shoulder'+s,'elbow'+s,X,h)
  align('elbow'+s,'wrist'+s,X,h)
  align('wrist'+s,'fist'+s,X,h)
 }
 for(const s of ['R','L']){
  align('hip'+s,'knee'+s,X,X)
  align('knee'+s,'ankle'+s,X,X)
  const d=sub(p['toe'+s],p['ankle'+s]);align('ankle'+s,'toe'+s,X,[d[1],-d[0],0])
 }
 return result
}
export const point=(a,v)=>[0,1,2].map(i=>a[i]*v[0]+a[i+3]*v[1]+a[i+6]*v[2]+a[i+9])
const binary=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
export function decode(view){
 return {v:binary(view.data,Int16Array),indices:binary(view.faces,Uint16Array)}
}
export function poseVertices(model,rest,p,ms=matrices(rest,p)){
 const v=model.v,out=model.out??=new Float32Array(v.length)
 for(let i=0;i<v.length;i+=10){
  const a=ms[v[i+6]],b=ms[v[i+7]],q=v[i+8]/1024,k=1-q
  const x=v[i]*.25,y=v[i+1]*.25,z=v[i+2]*.25,nx=v[i+3]/8192,ny=v[i+4]/8192,nz=v[i+5]/8192
  for(let j=0;j<3;j++){
   const u=a[j]*k+b[j]*q,t=a[j+3]*k+b[j+3]*q,w=a[j+6]*k+b[j+6]*q
   out[i+j]=(u*x+t*y+w*z+a[j+9]*k+b[j+9]*q)
   out[i+j+3]=(a[j+12]*k+b[j+12]*q)*nx+(a[j+15]*k+b[j+15]*q)*ny+(a[j+18]*k+b[j+18]*q)*nz
  }
  out[i+6]=v[i+9];out[i+7]=x;out[i+8]=y;out[i+9]=z
 }
 return out
}
export const mirror=(p,d)=>Object.fromEntries(Object.entries(p).map(([k,[x,y,z]])=>[k,[-x,d-y,z]]))
