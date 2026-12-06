import { NextResponse } from 'next/server';
import { getSiteTexts } from '@/lib/site-texts';

export const dynamic = 'force-dynamic';

export async function GET() {
  const texts = await getSiteTexts();
  return NextResponse.json(
    { texts },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}
