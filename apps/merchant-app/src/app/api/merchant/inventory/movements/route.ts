import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../../packages/db/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');
    const limit = parseInt(searchParams.get('limit') || '50');

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    // Find the product
    const product = await (prisma as any).product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Get stock movements for the product
    const movements = await (prisma as any).stockMovement.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
      take: limit
    });

    return NextResponse.json({ movements });

  } catch (error) {
    console.error('Error fetching stock movements:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
