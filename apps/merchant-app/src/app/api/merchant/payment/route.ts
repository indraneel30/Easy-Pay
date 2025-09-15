import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { customerPhone, merchantPhone, amount, productId, qrCode } = body;

    if (!customerPhone || !merchantPhone || !amount || amount <= 0) {
      return NextResponse.json({ error: 'Invalid payment details' }, { status: 400 });
    }

    // Find customer and merchant
    const [customer, merchant] = await Promise.all([
      prisma.user.findUnique({ where: { phone: customerPhone } }),
      (prisma as any).merchant.findUnique({ 
        where: { phone: merchantPhone },
        include: { wallet: true }
      })
    ]);

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Check if customer has sufficient balance
    const customerWallet = await prisma.wallet.findUnique({
      where: { userId: customer.id }
    });

    if (!customerWallet || customerWallet.balance < amount) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }

    // Calculate transaction fees (2.5% platform fee)
    const platformFee = amount * 0.025;
    const merchantAmount = amount - platformFee;

    // Verify product if provided
    let product = null;
    if (productId) {
      product = await (prisma as any).product.findUnique({
        where: { id: productId }
      });
      
      if (!product || product.merchantId !== merchant.id) {
        return NextResponse.json({ error: 'Invalid product' }, { status: 400 });
      }
    }

    // Verify QR code if provided
    if (qrCode && product && product.qrCode !== qrCode) {
      return NextResponse.json({ error: 'Invalid QR code' }, { status: 400 });
    }

    // Perform transaction using Prisma transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct amount from customer wallet
      await tx.wallet.update({
        where: { userId: customer.id },
        data: { balance: { decrement: amount } }
      });

      // Add amount to merchant wallet (or create if doesn't exist)
      if (merchant.wallet) {
        await (tx as any).merchantWallet.update({
          where: { id: merchant.wallet.id },
          data: { 
            balance: { increment: merchantAmount },
            totalEarnings: { increment: merchantAmount },
            totalFees: { increment: platformFee }
          }
        });
      } else {
        await (tx as any).merchantWallet.create({
          data: {
            merchantId: merchant.id,
            balance: merchantAmount,
            totalEarnings: merchantAmount,
            totalFees: platformFee
          }
        });
      }

      // Create transaction record
      const transaction = await (tx as any).merchantTransaction.create({
        data: {
          merchantId: merchant.id,
          customerId: customer.id,
          productId: productId || null,
          amount,
          platformFee,
          merchantAmount,
          status: 'completed',
          paymentMethod: 'qr'
        }
      });

      return transaction;
    });

    return NextResponse.json({
      success: true,
      transaction: result,
      message: 'Payment processed successfully'
    });

  } catch (error) {
    console.error('Error processing payment:', error);
    return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 });
  }
}
