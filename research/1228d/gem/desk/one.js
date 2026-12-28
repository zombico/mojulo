function craft(t,fx,glyph,k,read) {
  const candidates = [];
  for (let j = 0; j < 8; j++) {
    let match = true;
    for (let i = 0; i < glyph.length; i++) {
      let v = t & glyph[i][0];
      v ^= v >> 2;
      v ^= v >> 1;
      if ((v & 1) !== ((glyph[i][1] >> j) & 1)) {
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
      label: "Vent frost through the turbine",
      parts: [
        ["halo","48DFFF",0,0,0.32,1.42,1.42,0.2,0],
        ["fin","C4F8FF",0,0,0.53,0.74,1.06,0.16,-35]
      ]
    };
  }
  if (fx === "charge") {
    return {
      at,
      label: "Strike the amber ignition cell",
      parts: [
        ["diamond","FF952C",0,0,0.29,1.12,1.62,0.32,0],
        ["lamp","FFF593",0,0,0.55,0.27,0.95,0.2,-24]
      ]
    };
  }
  return {
    at,
    label: "Lock the scarlet arrestor",
    parts: [
      ["disk","D82542",0,0,0.32,1.48,1.48,0.32,22.5],
      ["box","FFF0DE",0,0,0.56,1.12,0.29,0.16,0]
    ]
  };
}
