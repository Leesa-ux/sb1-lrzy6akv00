import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, email, role } = body;
    if (!phone) return NextResponse.json({ error: 'Phone required' }, { status: 400 });

    const normalized = phone.replace(/\s/g, '');

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://yubmsrvzzcrubmshflpk.supabase.co';
    const supabaseKey = process.env.SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    const res = await fetch(`${supabaseUrl}/functions/v1/send-sms-code`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ phone: normalized, email, role }),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
