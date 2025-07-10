import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../packages/db/client';

// GET /api/transaction-history?phone=...
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const phone = searchParams.get('phone');
  if (!phone) {
    return NextResponse.json({ error: 'Missing phone' }, { status: 400 });
  }
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }
  const transactions = await prisma.transaction.findMany({
    where: {
      OR: [
        { fromUserId: user.id },
        { toUserId: user.id },
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      fromUser: { select: { phone: true } },
      toUser: { select: { phone: true } },
    },
  });
  // Map transactions to include fromPhone and toPhone
  const mapped = transactions.map(tx => ({
    ...tx,
    fromPhone: tx.fromUser.phone,
    toPhone: tx.toUser.phone,
  }));
  return NextResponse.json({ transactions: mapped });
} 