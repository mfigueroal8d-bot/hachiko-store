import { NextResponse } from 'next/server';
import { getSiteTexts } from '@/lib/site-texts';

export const dynamic = 'force-dynamic';

export async function GET() {
  const texts = await getSiteTexts();
  return NextResponse.json({ texts });
}
