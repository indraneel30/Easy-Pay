import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');
    const limit = parseInt(searchParams.get('limit') || '10');
    const page = parseInt(searchParams.get('page') || '1');

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Find merchant by phone
    const merchant = await (prisma as any).merchant.findUnique({
      where: { phone }
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get transactions with customer and product information
    const transactions = await (prisma as any).merchantTransaction.findMany({
      where: {
        merchantId: merchant.id
      },
      include: {
        customer: {
          select: {
            phone: true,
            name: true
          }
        },
        product: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: limit
    });

    // Get total count for pagination
    const totalCount = await (prisma as any).merchantTransaction.count({
      where: {
        merchantId: merchant.id
      }
    });

    // Transform data for frontend
    const transformedTransactions = transactions.map((tx: any) => ({
      id: tx.id,
      amount: tx.amount,
      platformFee: tx.platformFee,
      merchantAmount: tx.merchantAmount,
      status: tx.status,
      paymentMethod: tx.paymentMethod,
      createdAt: tx.createdAt,
      customerPhone: tx.customer.phone,
      customerName: tx.customer.name,
      productName: tx.product?.name || null
    }));

    return NextResponse.json({
      transactions: transformedTransactions,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
