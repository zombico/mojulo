// A close greeting. One key per twelfth of the loop keeps the beats on
// the skeletal preview's sample grid. Lift forward before opening the palm.
export function vesperWave() {
  const key = (yaw, pitch, roll, elbowR, twist, deviation, curl, look) => ({
    shL: { yaw: 10, pitch: 5 }, elbowL: 12,
    shR: { yaw, pitch, roll }, elbowR,
    wristR: { twist, deviation, flex: 4 },
    fingersR: { index: curl, middle: curl + 2, ring: curl + 5, little: curl + 9 },
    head: { yaw: look, pitch: -2 },
  });
  const beat = (elbow, tilt, look) => key(-35, 63, 85, elbow, -90, tilt, 2, look);
  return { seconds: 2.6, keys: [
    key(-10, -5, 0, 15, 0, 0, 15, 0),
    key(-13, 14, 18, 45, -18, 0, 13, 2),
    key(-23, 43, 59, 105, -60, 0, 6, 5),
    beat(109, 13, 7), beat(101, -10, 7),
    beat(108, 12, 6), beat(102, -8, 5),
    beat(107, 9, 4), beat(106, 3, 3),
    key(-26, 48, 63, 102, -65, 0, 6, 2),
    key(-16, 22, 27, 58, -24, 0, 11, 1),
    key(-10, -3, 2, 18, -2, 0, 15, 0),
  ] };
}
