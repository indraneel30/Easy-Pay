import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../../../packages/db/client";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const { email, password, amount, type, userPhone } = await req.json();

    if (!email || !password || !amount || !type || !userPhone) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Find user and validate credentials
    const user = await (prisma as any).user.findUnique({
      where: { phone: userPhone },
      include: { wallet: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Validate user credentials (email and password)
    if (user.email !== email || !await bcrypt.compare(password, user.password)) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (!user.wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    const transactionAmount = Number(amount);

    if (transactionAmount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    // Process transaction based on type
    if (type === 'add') {
      // Check if user has sufficient bank balance
      if (user.bankBalance < transactionAmount) {
        return NextResponse.json({ 
          error: `Insufficient bank balance. Available: ₹${user.bankBalance.toFixed(2)}` 
        }, { status: 400 });
      }

      // Add funds to wallet and deduct from bank balance
      await (prisma as any).$transaction(async (tx: any) => {
        await tx.wallet.update({
          where: { userId: user.id },
          data: { balance: { increment: transactionAmount } }
        });
        
        await tx.user.update({
          where: { id: user.id },
          data: { bankBalance: { decrement: transactionAmount } }
        });
      });

      return NextResponse.json({
        success: true,
        message: `Successfully added ₹${transactionAmount} to your wallet`,
        newWalletBalance: user.wallet.balance + transactionAmount,
        newBankBalance: user.bankBalance - transactionAmount
      });

    } else if (type === 'withdraw') {
      // Check if user has sufficient wallet balance
      if (user.wallet.balance < transactionAmount) {
        return NextResponse.json({ 
          error: "Insufficient wallet balance" 
        }, { status: 400 });
      }

      // Withdraw funds from wallet and add to bank balance
      await (prisma as any).$transaction(async (tx: any) => {
        await tx.wallet.update({
          where: { userId: user.id },
          data: { balance: { decrement: transactionAmount } }
        });
        
        await tx.user.update({
          where: { id: user.id },
          data: { bankBalance: { increment: transactionAmount } }
        });
      });

      return NextResponse.json({
        success: true,
        message: `Successfully withdrew ₹${transactionAmount} to your bank`,
        newWalletBalance: user.wallet.balance - transactionAmount,
        newBankBalance: user.bankBalance + transactionAmount
      });

    } else {
      return NextResponse.json({ error: "Invalid transaction type" }, { status: 400 });
    }

  } catch (error) {
    console.error("Bank transaction error:", error);
    return NextResponse.json({ error: "Transaction failed" }, { status: 500 });
  }
}
