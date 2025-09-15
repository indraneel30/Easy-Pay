import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../packages/db/client';

// GET /api/wallet?phone=...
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
  const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) {
    return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
  }
  return NextResponse.json({
    ...wallet,
    bankBalance: user.bankBalance
  });
}

// POST /api/wallet (create or add funds)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { phone, amount } = body;
  if (!phone || typeof amount !== 'number') {
    return NextResponse.json({ error: 'Missing phone or amount' }, { status: 400 });
  }
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }
  let wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) {
    wallet = await prisma.wallet.create({ data: { userId: user.id, balance: amount } });
  } else {
    wallet = await prisma.wallet.update({
      where: { userId: user.id },
      data: { balance: { increment: amount } },
    });
  }
  return NextResponse.json(wallet);
} 