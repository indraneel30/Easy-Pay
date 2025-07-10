import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../packages/db/client';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  const { email, name, password, phone } = await req.json();
  if (!email || !name || !password) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }
  if (!/^\d{10}$/.test(phone)) {
    return NextResponse.json({ error: 'Phone number must be exactly 10 digits' }, { status: 400 });
  }
  if (phone) {
    const existingPhone = await prisma.user.findUnique({ where: { phone } });
    if (existingPhone) {
      return NextResponse.json({ error: 'Phone number already registered' }, { status: 400 });
    }
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, name, password: hashed, phone },
  });
  return NextResponse.json({ id: user.id });
} 