// Replaces all five slats. Box origins are on their lower faces.
export function build({box}){
  const angle=-42*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  const half=17.25*Math.PI/180,r=2.95*Math.cos(half)
  for(let i=0;i<2;i++){
    box([18.48+c*r,.558+i*.2,4.3+s*r],5.9*Math.sin(half)-.16,.184,.088,[-s,0,c],[.86,.93][i],.012)
  }
}
