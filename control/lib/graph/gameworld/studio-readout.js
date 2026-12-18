// A resumable index into the ordinary book, never a second workflow or a stored cursor.
// Human questions and machine readiness are independent. Use a chapter for the full evidence.
export function studioReadout(full, world = {}, { ran = false } = {}) {
  const { ref, producer, compile: C, made, audits, mode } = full;
  const out = { ok: true, readout: 'studio', stored: !!ref, ref, mode };
  if (producer) out.producer = { step: producer.step, ask: producer.ask };
  if (!ref) return { ...out, stage: 'book', ...(full.pitch ? { pitch: full.pitch } : {}) };

  const moves = full.next ?? [];
  const pending = moves.find((m) => m.step === 'run')?.pending;
  const review = moves.find((m) => m.step === 'review');
  const job = moves.find((m) => m.step === 'req');
  const delivery = C?.delivery;
  const maps = C?.estimate?.exportMaps;
  const current = !!made?.game && C?.ready === true && C.make === 0 && C.waiting === 0 && !pending && !C.held;
  const gap = delivery && (!delivery.bound || !delivery.guided);

  out.stage = gap ? 'delivery' : current ? 'play' : 'build';
  out.name = world.name ?? world.id;
  const brief = typeof world.brief === 'string' ? world.brief : (world.brief?.text ?? world.brief?.prompt);
  if (!ran && brief) out.brief = brief;
  const workshop = moves.find((m) => m.step === 'workshop');
  if (workshop) out.workshop = workshop;
  if (review) out.review = review.parts;
  if (job) out.job = { id: job.id, unit: job.unit, status: job.status };
  if (pending) out.pending = pending;
  if (made?.game) {
    if (current) out.gameRef = made.game;
    else out.previousGameRef = made.game;
  }
  if (C) {
    out.machine = { ready: C.ready, make: C.make, waiting: C.waiting };
    if (C.held) out.machine.held = C.held;
    if (C.blockers?.length) Object.assign(out.machine, { blockers: C.blockers.length, first: C.blockers[0] });
    if (C.advises?.length) out.machine.advises = C.advises[0];
    if (maps) out.map = { step: maps.largest.step, tiles: maps.largest.tiles, total: maps.totalTiles, next: maps.next };
    if (delivery) out.delivery = { level: delivery.level, bound: delivery.bound, guided: delivery.guided,
      required: delivery.required, dusk: delivery.dusk, exit: delivery.exit };
  }
  if (delivery?.checkCredit && !C.held && !C.blockers?.length) {
    out.suggestion = {
      id: 'create-level', stage: 'consequence',
      reason: 'The plan has two couriers and one bag. Delivery zones watch the lead.',
      check: 'Confirm who may deliver. Try each courier at the same door in fresh rounds, then revisit. Check receipts against that rule.',
    };
  }
  if (audits) out.walk = { proved: audits.proved, of: audits.of };
  if (full.goalposts?.next) out.focus = full.goalposts.next.chapter;
  return out;
}
