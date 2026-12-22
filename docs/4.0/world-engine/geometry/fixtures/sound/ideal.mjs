export function build({box}) {
  const a=-42*Math.PI/180, c=Math.cos(a), s=Math.sin(a)
  const depth=2.95*Math.cos(17.25*Math.PI/180)+.062
  box([18.48+c*depth,1.11,4.30+s*depth],1.61,.50,.038,[-s,0,c],.79,.005)
}
