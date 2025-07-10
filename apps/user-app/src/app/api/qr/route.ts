import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';

// In-memory store for demo purposes (replace with DB in production)
const qrStore = new Map<string, { fromPhone: string; amount: number }>();

// POST /api/qr
// Body: { fromPhone, amount }
// Returns: { qrCode: string }
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { fromPhone, amount } = body;
  if (!fromPhone || typeof amount !== 'number' || amount <= 0) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }
  const qrCode = nanoid();
  qrStore.set(qrCode, { fromPhone, amount });
  return NextResponse.json({ qrCode });
}

// GET /api/qr?code=...
// Returns: { fromPhone, amount }
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  if (!code || !qrStore.has(code)) {
    return NextResponse.json({ error: 'QR code not found' }, { status: 404 });
  }
  const data = qrStore.get(code);
  return NextResponse.json(data);
} 