// A Thevenin source feeding a star of two-wire branches. Each branch requests
// constant useful power at a fixed conversion efficiency. SI units.
function positive(n, label, allowZero = false) {
  if (!Number.isFinite(n) || n < 0 || (!allowZero && n === 0)) throw Error('Invalid ' + label);
  return n;
}

// High-voltage solution of V = supply - R P/V. A negative discriminant
// means the requested power cannot be delivered at any positive voltage.
function terminal(supply, ohm, watts) {
  const d = supply * supply - 4 * ohm * watts;
  return d < 0 ? null : (supply + Math.sqrt(d)) / 2;
}

export function solveBus(source, branches) {
  const { openV, internalOhm, maxA } = source;
  positive(openV, 'openV');
  positive(internalOhm, 'internalOhm', true);
  positive(maxA, 'source maxA');
  const ids = new Set();
  const loads = branches.map(({ id, outputW, efficiency = 1, loopOhm, minV, maxV, maxA }) => {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw Error('Invalid branch ID');
    ids.add(id);
    positive(outputW, 'outputW', true);
    positive(efficiency, 'efficiency');
    positive(loopOhm, 'loopOhm', true);
    positive(minV, 'minV');
    positive(maxV, 'maxV');
    positive(maxA, 'branch maxA');
    if (efficiency > 1 || minV > maxV) throw Error('Invalid branch limits');
    return { id, outputW, inputW: outputW / efficiency, loopOhm, minV, maxV, maxA };
  });
  let busV = openV;
  const unavailable = reason => ({ status: 'unresolved', reason });
  for (let iteration = 0; iteration < 256; iteration++) {
    let sourceA = 0, usefulW = 0, lossW = 0;
    const readings = [], flags = [];
    for (const b of loads) {
      const volts = terminal(busV, b.loopOhm, b.inputW);
      if (volts === null) return unavailable('branch power infeasible: ' + b.id);
      const amps = b.inputW / volts;
      const wireW = amps * amps * b.loopOhm;
      const conversionW = b.inputW - b.outputW;
      sourceA += amps;
      usefulW += b.outputW;
      lossW += wireW + conversionW;
      readings.push({ id: b.id, volts, amps, wireW, conversionW, outputW: b.outputW });
      if (volts < b.minV) flags.push(b.id + ':undervoltage');
      if (volts > b.maxV) flags.push(b.id + ':overvoltage');
      if (amps > b.maxA) flags.push(b.id + ':overcurrent');
    }
    // Descend from open circuit to the highest fixed point.
    const next = openV - sourceA * internalOhm;
    if (next <= 0) return unavailable('source power infeasible');
    if (Math.abs(next - busV) <= 1e-11 * openV) {
      const sourceW = openV * sourceA;
      const sourceLossW = sourceA * sourceA * internalOhm;
      lossW += sourceLossW;
      const residualW = sourceW - usefulW - lossW;
      if (![residualW, sourceW, busV].every(Number.isFinite)) throw Error('Non-finite power balance');
      if (sourceA > maxA) flags.push('source:overcurrent');
      return { status: flags.length ? 'review' : 'within-model', busV, sourceA, sourceW,
        sourceLossW, usefulW, lossW, residualW, readings, flags };
    }
    busV = next;
  }
  return unavailable('no convergence');
}

// Exact constant-voltage series RL step. The energy state is continuous
// across intervals, including discharge into the closed resistive loop.
export function coilStep({ volts, ohm, henry, seconds, initialA = 0 }) {
  positive(ohm, 'ohm');
  positive(henry, 'henry');
  positive(seconds, 'seconds', true);
  if (![volts, initialA].every(Number.isFinite)) throw Error('Invalid coil state');
  const tau = henry / ohm, dc = volts / ohm;
  const change = -Math.expm1(-seconds / tau);
  const amps = initialA + (dc - initialA) * change;
  const sourceJ = volts * (dc * seconds + (initialA - dc) * tau * change);
  const magneticJ = henry * amps * amps / 2;
  const heatJ = sourceJ + henry * initialA * initialA / 2 - magneticJ;
  return { amps, magneticJ, sourceJ, heatJ };
}

// Field Observatory circular-loop quadrature with SI scaling in free space.
// Sample away from the ideal filament. This is a field probe, not an
// inductance estimate. Do not add probe density to the circuit energy.
export function loopProbe(loops, zM, rM, samples = 192) {
  const mu0 = 4 * Math.PI * 1e-7; // approximate H/m
  if (!Number.isFinite(zM) || !Number.isInteger(samples) || samples < 8 || samples > 16384)
    throw Error('Invalid probe');
  positive(rM, 'rM', true);
  let axialT = 0, radialT = 0;
  for (const { centerM, radiusM, amps } of loops) {
    positive(radiusM, 'radiusM');
    if (![centerM, amps].every(Number.isFinite)) throw Error('Invalid loop');
    const dz = zM - centerM;
    if (Math.hypot(dz, radiusM - rM) <= 2 * Math.PI * radiusM / samples)
      throw Error('Probe too close to filament for sample spacing');
    for (let i = 0; i < samples; i++) {
      const c = Math.cos(2 * Math.PI * (i + .5) / samples);
      const q = dz*dz + rM*rM + radiusM*radiusM - 2*radiusM*rM*c;
      const w = mu0 * amps * radiusM / (2 * samples * q * Math.sqrt(q));
      axialT += w * (radiusM - rM * c);
      radialT += w * dz * c;
    }
  }
  return { axialT, radialT, joulesPerM3: (axialT**2 + radialT**2) / (2 * mu0) };
}
