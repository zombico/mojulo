// Frozen materials for the Causeway A/B view only.
export const previousCutSource=`function previousCut(L,trail){
  if(trail){
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uCore: { value: new THREE.Color(L.ramp[0]) }, uHue: { value: new THREE.Color(L.ramp[1]) }, uDeep: { value: new THREE.Color(L.ramp[2]) }, uCoreW: { value: __SLASH.core } },
    vertexShader: 'varying vec2 vUv;\\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uCore; uniform vec3 uHue; uniform vec3 uDeep; uniform float uCoreW;\\nvarying vec2 vUv;\\n'
      + 'void main() {\\n  float age = vUv.x, r = vUv.y;\\n'
      + '  float body = smoothstep(0.0, 0.45, r) * (1.0 - smoothstep(0.96, 1.0, r));\\n'
      + '  float core = smoothstep(1.0 - uCoreW - 0.1, 1.0 - uCoreW * 0.3, r);\\n'
      + '  vec3 c = mix(mix(uDeep, uHue, smoothstep(0.0, 0.7, r)), uCore, core);\\n'
      + '  float al = body * pow(max(0.0, 1.0 - age), 1.4);\\n  gl_FragColor = vec4(c * al, al);\\n}' });
  }
  // (light added, never alpha: the frame's alpha left as it was, so its composite never darkens what the slash crosses)
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uCore: { value: new THREE.Color(L.ramp[0]) }, uHue: { value: new THREE.Color(L.ramp[1]) }, uDeep: { value: new THREE.Color(L.ramp[2]) }, uHead: { value: 0 }, uFade: { value: 0 }, uCoreW: { value: __SLASH.core } },
    vertexShader: 'varying vec2 vUv;\\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uCore; uniform vec3 uHue; uniform vec3 uDeep; uniform float uHead; uniform float uFade; uniform float uCoreW;\\nvarying vec2 vUv;\\n'
      + 'void main() {\\n  float a = vUv.x, r0 = vUv.y;\\n  if (a > uHead) discard;\\n'
      // (the part swept so far a CRESCENT of its own: its width tapering to a point at its head as at its tail, the light's
      // ramp across whatever width shows, so the cut never ends in a straight edge)
      + '  float gw = pow(max(sin(3.14159 * a), 1e-3), 0.75), ww = pow(sin(3.14159 * clamp(a / max(uHead, 1e-3), 0.0, 1.0)), 0.75), k = clamp(ww / gw, 0.0, 1.0);\\n'
      + '  if (r0 < 1.0 - k) discard;\\n  float r = (r0 - (1.0 - k)) / max(k, 1e-3);\\n'
      + '  float tail = clamp(1.0 - (uHead - a) / 0.6, 0.0, 1.0);\\n'
      + '  float body = smoothstep(0.0, 0.45, r) * (1.0 - smoothstep(0.94, 1.0, r));\\n'
      + '  float core = smoothstep(1.0 - uCoreW - 0.1, 1.0 - uCoreW * 0.3, r);\\n'
      + '  vec3 c = mix(mix(uDeep, uHue, smoothstep(0.0, 0.7, r)), uCore, core);\\n'
      + '  float al = body * (0.2 + 0.8 * tail * tail) * uFade;\\n  gl_FragColor = vec4(c * al, al);\\n}' });
}
`;
