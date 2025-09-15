import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../../../packages/db/client";

export async function POST(req: NextRequest) {
  try {
    const { customerPhone, productId, amount } = await req.json();

    if (!customerPhone || !productId || !amount) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Find the customer
    const customer = await (prisma as any).user.findUnique({
      where: { phone: customerPhone },
      include: { wallet: true }
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    if (!customer.wallet) {
      return NextResponse.json({ error: "Customer wallet not found" }, { status: 404 });
    }

    // Find the product and merchant
    const product = await (prisma as any).product.findUnique({
      where: { id: productId },
      include: {
        merchant: {
          include: { wallet: true }
        }
      }
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (!product.merchant.wallet) {
      return NextResponse.json({ error: "Merchant wallet not found" }, { status: 404 });
    }

    // Check if customer has sufficient balance
    if (customer.wallet.balance < amount) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
    }

    // Calculate platform fee (2.5%)
    const platformFee = amount * 0.025;
    const merchantAmount = amount - platformFee;

    // Process the payment in a transaction
    const result = await (prisma as any).$transaction(async (tx: any) => {
      // Update customer wallet
      await tx.wallet.update({
        where: { userId: customer.id },
        data: { balance: { decrement: amount } }
      });

      // Update merchant wallet
      await tx.merchantWallet.update({
        where: { merchantId: product.merchantId },
        data: {
          balance: { increment: merchantAmount },
          totalEarnings: { increment: merchantAmount },
          totalFees: { increment: platformFee }
        }
      });

      // Create merchant transaction record
      const transaction = await tx.merchantTransaction.create({
        data: {
          merchantId: product.merchantId,
          customerId: customer.id,
          productId: productId,
          amount: amount,
          platformFee: platformFee,
          merchantAmount: merchantAmount,
          status: "completed",
          paymentMethod: "qr"
        }
      });

      return transaction;
    });

    // Create notification for merchant (outside transaction to avoid blocking)
    try {
      const notificationUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/merchant/notifications`;
      
      const notificationResponse = await fetch(notificationUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: product.merchantId,
          type: 'payment',
          title: 'New Payment Received!',
          message: `You received ₹${merchantAmount.toFixed(2)} for ${product.name} from ${customer.phone}`,
          data: {
            customerPhone: customer.phone,
            productName: product.name,
            amount: merchantAmount
          }
        })
      });
      
      if (!notificationResponse.ok) {
        const errorText = await notificationResponse.text();
        console.error('Notification failed:', errorText);
      }
    } catch (notificationError) {
      console.error('Failed to create notification:', notificationError);
      // Don't fail the transaction if notification fails
    }

    return NextResponse.json({
      success: true,
      transactionId: result.id,
      amount: amount,
      platformFee: platformFee,
      merchantAmount: merchantAmount,
      message: "Payment successful"
    });

  } catch (error) {
    console.error("Payment error:", error);
    return NextResponse.json({ error: "Payment failed" }, { status: 500 });
  }
}
