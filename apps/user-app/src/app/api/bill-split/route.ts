import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../packages/db/client';

// POST /api/bill-split
// Body: { creatorPhone, totalAmount, description, participants: [{ phone, amount }] }
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { creatorPhone, totalAmount, description, participants } = body;
  if (!creatorPhone || typeof totalAmount !== 'number' || !Array.isArray(participants) || participants.length === 0) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }
  const creator = await prisma.user.findUnique({ where: { phone: creatorPhone } });
  if (!creator) {
    return NextResponse.json({ error: 'Creator not found' }, { status: 404 });
  }
  // Map participant phones to user IDs
  const participantData = await Promise.all(participants.map(async (p: any) => {
    const user = await prisma.user.findUnique({ where: { phone: p.phone } });
    if (!user) throw new Error(`User with phone ${p.phone} not found`);
    return { userId: user.id, amount: p.amount };
  }));
  const billSplit = await prisma.billSplit.create({
    data: {
      creatorId: creator.id,
      totalAmount,
      description,
      participants: {
        create: participantData,
      },
    },
    include: { participants: true },
  });
  return NextResponse.json(billSplit);
}

// GET /api/bill-split?phone=...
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
  const splits = await prisma.billSplitParticipant.findMany({
    where: { userId: user.id },
    include: { billSplit: true },
  });
  return NextResponse.json(splits);
}

// PATCH /api/bill-split
// Body: { participantId }
export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { participantId } = body;
  if (!participantId) {
    return NextResponse.json({ error: 'Missing participantId' }, { status: 400 });
  }
  const updated = await prisma.billSplitParticipant.update({
    where: { id: participantId },
    data: { paid: true },
  });
  return NextResponse.json(updated);
} 