function shader(v,f){
 let p=gl.createProgram()
 for(let [s,k] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
 let a=gl.createShader(k);gl.shaderSource(a,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(a)
 if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))fail(gl.getShaderInfoLog(a));gl.attachShader(p,a)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))fail(gl.getProgramInfoLog(p));return p
}
const tex=()=>gl.createTexture(),U=(p,n)=>gl.getUniformLocation(p,n),bind=(p,s,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U(p,s),i)}
