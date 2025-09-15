import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';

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
      include: { wallet: true }
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Get today's date (start and end)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get transaction statistics
    const [totalStats, todayStats] = await Promise.all([
      // Total stats
      (prisma as any).merchantTransaction.aggregate({
        where: {
          merchantId: merchant.id,
          status: 'completed'
        },
        _sum: {
          amount: true,
          merchantAmount: true,
          platformFee: true
        },
        _count: true
      }),
      // Today's stats
      (prisma as any).merchantTransaction.aggregate({
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: {
            gte: today,
            lt: tomorrow
          }
        },
        _sum: {
          amount: true,
          merchantAmount: true,
          platformFee: true
        },
        _count: true
      })
    ]);

    const stats = {
      totalEarnings: totalStats._sum.merchantAmount || 0, // Merchant's actual earnings (after platform fee)
      totalFees: totalStats._sum.platformFee || 0,
      totalTransactions: totalStats._count || 0,
      todayEarnings: todayStats._sum.merchantAmount || 0, // Merchant's actual earnings today (after platform fee)
      todayTransactions: todayStats._count || 0,
      walletBalance: merchant.wallet?.balance || 0,
      totalTransactionAmount: totalStats._sum.amount || 0, // Total transaction amount (before platform fee)
      todayTransactionAmount: todayStats._sum.amount || 0 // Today's transaction amount (before platform fee)
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching merchant stats:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
