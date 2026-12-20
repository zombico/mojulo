export function choose(packet) {
  const recent = Number(packet[3]) + Number(packet[4]);
  return recent >= 5 ? 'F' : recent <= 3 ? 'S' : packet[0];
}
