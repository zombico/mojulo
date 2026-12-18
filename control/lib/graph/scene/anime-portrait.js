// For frontal, Y-up posed heads. Project cheek and lip marks into a
// frame that follows the eye line and the most prominent point below it.
export function portraitUV(face, eyes) {
  if (eyes.length !== 2) throw Error('Expected two iris centres');
  const [a, b] = eyes.slice().sort((a, b) => a.x - b.x);
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d2 = dx * dx + dy * dy;
  if (!(d2 > 0)) throw Error('Coincident eyes');
  const height = (x, y) => ((y - a.y) * dx - (x - a.x) * dy) / d2;
  let tip = -1;
  for (let i = 0; i < face.length; i += 3) {
    if (height(face[i], face[i + 1]) < -0.16 && (tip < 0 || face[i + 2] > face[tip + 2])) tip = i;
  }
  if (tip < 0) throw Error('No face below eye line');
  const uv = [];
  for (let i = 0; i < face.length; i += 3) {
    const x = face[i] - face[tip],
      y = face[i + 1] - face[tip + 1];
    uv.push((x * dx + y * dy) / d2, (y * dx - x * dy) / d2);
  }
  return uv;
}
