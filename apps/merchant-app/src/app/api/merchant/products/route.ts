import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';
import { nanoid } from 'nanoid';

// GET /api/merchant/products?phone=...
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Find merchant by phone
    const merchant = await (prisma as any).merchant.findUnique({
      where: { phone },
      include: { products: true }
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    return NextResponse.json({ products: merchant.products });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/merchant/products
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, price, description, category, imageUrl, stock, minStock, maxStock, trackStock, phone } = body;

    if (!name || !price || !phone) {
      return NextResponse.json({ error: 'Name, price, and phone are required' }, { status: 400 });
    }

    if (price <= 0) {
      return NextResponse.json({ error: 'Price must be greater than 0' }, { status: 400 });
    }

    // Find merchant by phone
    const merchant = await (prisma as any).merchant.findUnique({
      where: { phone }
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Generate unique QR code
    const qrCode = nanoid();

    // Create product
    const product = await (prisma as any).product.create({
      data: {
        merchantId: merchant.id,
        name,
        price: Number(price),
        description: description || null,
        category: category || null,
        imageUrl: imageUrl || null,
        stock: trackStock ? (Number(stock) || 0) : 0,
        minStock: trackStock ? (Number(minStock) || 0) : 0,
        maxStock: trackStock && maxStock ? Number(maxStock) : null,
        trackStock: trackStock || false,
        qrCode
      }
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
