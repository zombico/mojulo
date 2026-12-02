import { NextResponse } from 'next/server';
import { CreditDefaults } from '@/lib/db/repositories/app-settings';

// How the operator is credited on the games they make (gameworld/credits.js): a default, stamped on each game when it is
// first stored. GET reads it; PUT { by?, agent? } saves a value, forgets a null, leaves an absent key as it is.
export async function GET() {
  return NextResponse.json(CreditDefaults.get());
}

export async function PUT(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'expected { by?, agent? }' }, { status: 400 });
  const blank = (v) => (typeof v === 'string' && !v.trim() ? null : v);
  try {
    return NextResponse.json(CreditDefaults.set({ by: blank(body.by), agent: blank(body.agent) }));
  } catch (err) {
    return NextResponse.json({ error: err.message.replace(/^gameworld: /, '') }, { status: 400 });
  }
}
