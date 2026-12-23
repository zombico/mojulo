export function build({quad,box}){
  const a=-42*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const p=(r,t,y)=>[18.48+c*r-s*t,y,4.30+s*r+c*t]
  // Two stiles fixed to the backs of the fork posts.
  for(const t of [-.764,.764])box(p(2.907,t,1.512),.077,.687,.163,[-s,0,c],.78,.009)
  for(let i=0;i<5;i++){
    const h=1.555+.129*i
    const end=t=>[p(2.838,t,h+.067),p(2.98,t,h),p(2.98,t,h+.026),p(2.838,t,h+.093)]
    const l=end(-.742),r=end(.742)
    quad(...l,.78);quad(...r.reverse(),.78);r.reverse()
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      quad(l[j],r[j],r[k],l[k],[.85,.74,1.04,1.12][j])
    }
  }
}
