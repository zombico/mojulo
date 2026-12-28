function craft(t,fx,glyph,k,read) {
  const candidates = [];
  for (let j = 0; j < 8; j++) {
    let match = true;
    for (const [mask, byte] of glyph) {
      let p = t & mask;
      p ^= p >> 2;
      p ^= p >> 1;
      if ((p & 1) !== ((byte >> j) & 1)) {
        match = false;
        break;
      }
    }
    if (match) candidates.push(j);
  }
  let i = 0;
  while (i < k && i + 1 < candidates.length) {
    if (read(candidates[i]) === t) break;
    i++;
  }
  const at = candidates[i];
  if (fx === "cool") {
    return {
      at,
      label: "Vent the frost turbine",
      parts: [
        ["halo","50E7FF",0,0,0.25,1.46,1.46,0.18,0],
        ["fin","D4FAFF",0,0,0.44,0.73,1.03,0.22,-32]
      ]
    };
  }
  if (fx === "charge") {
    return {
      at,
      label: "Spark the amber coil",
      parts: [
        ["diamond","FFAC20",0,0,0.26,1.12,1.61,0.32,0],
        ["lamp","FFF69A",0,0,0.53,0.26,1.07,0.21,-24]
      ]
    };
  }
  return {
    at,
    label: "Clamp the iron rotor",
    parts: [
      ["disk","687A91",0,0,0.25,1.36,1.36,0.3,0],
      ["box","FF4938",0,0,0.53,1.58,0.38,0.25,0]
    ]
  };
}
