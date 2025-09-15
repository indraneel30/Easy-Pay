import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../../packages/db/client';

export async function POST(req: NextRequest) {
  try {
    const { productId, type, quantity, reason, reference } = await req.json();

    if (!productId || !type || !quantity || quantity <= 0) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // Find the product
    const product = await (prisma as any).product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Calculate new stock based on movement type
    let newStock = product.stock;
    let movementQuantity = quantity;

    switch (type) {
      case 'in':
        newStock += quantity;
        break;
      case 'out':
        newStock -= quantity;
        movementQuantity = -quantity; // Store as negative for 'out'
        if (newStock < 0) {
          return NextResponse.json({ error: 'Insufficient stock' }, { status: 400 });
        }
        break;
      case 'adjustment':
        newStock = quantity; // Set stock to specific amount
        movementQuantity = quantity - product.stock; // Calculate difference
        break;
      default:
        return NextResponse.json({ error: 'Invalid movement type' }, { status: 400 });
    }

    // Use transaction to ensure atomicity
    const result = await (prisma as any).$transaction(async (tx: any) => {
      // Update product stock
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { stock: newStock }
      });

      // Create stock movement record
      const stockMovement = await tx.stockMovement.create({
        data: {
          productId,
          type,
          quantity: movementQuantity,
          reason: reason || null,
          reference: reference || null
        }
      });

      return { updatedProduct, stockMovement };
    });

    return NextResponse.json({
      success: true,
      product: result.updatedProduct,
      movement: result.stockMovement
    });

  } catch (error) {
    console.error('Error updating stock:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
