import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { prisma } from '../../../../../../packages/db/client';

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
// Returns: { fromPhone, amount } or { productId, merchantId, amount, productName, merchantName }
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  if (!code) {
    return NextResponse.json({ error: 'QR code not found' }, { status: 404 });
  }

  // First check in-memory store for user-to-user payments
  if (qrStore.has(code)) {
    const data = qrStore.get(code);
    return NextResponse.json(data);
  }

  // Then check database for merchant product QR codes
  try {
    const product = await (prisma as any).product.findUnique({
      where: { qrCode: code },
      include: {
        merchant: {
          select: {
            businessName: true,
            phone: true
          }
        }
      }
    });

    if (product) {
      return NextResponse.json({
        type: 'merchant_product',
        productId: product.id,
        merchantId: product.merchantId,
        amount: product.price,
        productName: product.name,
        merchantName: product.merchant.businessName,
        merchantPhone: product.merchant.phone,
        description: product.description,
        category: product.category
      });
    }
  } catch (error) {
    console.error('Error fetching product QR:', error);
  }

  return NextResponse.json({ error: 'QR code not found' }, { status: 404 });
} 