import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../packages/db/client';

// POST /api/transaction
// Body: { fromPhone, toPhone, amount }
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { fromPhone, toPhone, amount } = body;
  if (!fromPhone || !toPhone || typeof amount !== 'number' || amount <= 0) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }
  if (fromPhone === toPhone) {
    return NextResponse.json({ error: 'Cannot send to self' }, { status: 400 });
  }
  // Look up users by phone
  const fromUser = await prisma.user.findUnique({ where: { phone: fromPhone } });
  const toUser = await prisma.user.findUnique({ where: { phone: toPhone } });
  if (!fromUser || !toUser) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }
  // Check sender wallet and balance
  const fromWallet = await prisma.wallet.findUnique({ where: { userId: fromUser.id } });
  if (!fromWallet || fromWallet.balance < amount) {
    return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
  }
  // Check recipient wallet
  let toWallet = await prisma.wallet.findUnique({ where: { userId: toUser.id } });
  if (!toWallet) {
    toWallet = await prisma.wallet.create({ data: { userId: toUser.id, balance: 0 } });
  }
  // Perform transaction
  await prisma.wallet.update({
    where: { userId: fromUser.id },
    data: { balance: { decrement: amount } },
  });
  await prisma.wallet.update({
    where: { userId: toUser.id },
    data: { balance: { increment: amount } },
  });
  const transaction = await prisma.transaction.create({
    data: {
      fromUserId: fromUser.id,
      toUserId: toUser.id,
      amount,
      status: 'success',
    },
  });
  return NextResponse.json(transaction);
} 