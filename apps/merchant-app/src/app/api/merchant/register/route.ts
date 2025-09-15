import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      businessName,
      businessType,
      category,
      phone,
      email,
      password,
      address,
      description
    } = body;

    // Validation
    if (!businessName || !businessType || !phone || !email || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    // Check if phone or email already exists
    const existingMerchant = await (prisma as any).merchant.findFirst({
      where: {
        OR: [
          { phone },
          { email }
        ]
      }
    });

    if (existingMerchant) {
      if (existingMerchant.phone === phone) {
        return NextResponse.json({ error: 'Phone number already registered' }, { status: 400 });
      }
      if (existingMerchant.email === email) {
        return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create merchant account
    const merchant = await (prisma as any).merchant.create({
      data: {
        businessName,
        businessType,
        category: category || null,
        phone,
        email,
        password: hashedPassword,
        address: address || null,
        description: description || null,
        isActive: true
      }
    });

    // Create merchant wallet
    await (prisma as any).merchantWallet.create({
      data: {
        merchantId: merchant.id,
        balance: 0,
        totalEarnings: 0,
        totalFees: 0
      }
    });

    // Return success (without password)
    const { password: _, ...merchantWithoutPassword } = merchant;
    
    return NextResponse.json({
      success: true,
      message: 'Business account created successfully',
      merchant: merchantWithoutPassword
    });

  } catch (error) {
    console.error('Error creating merchant account:', error);
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 });
  }
}
