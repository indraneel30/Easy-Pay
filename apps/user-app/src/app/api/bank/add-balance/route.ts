import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../../../packages/db/client";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const { userPhone, amount, email, password } = await req.json();

    if (!userPhone || !amount || !email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const transactionAmount = Number(amount);

    if (transactionAmount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    // Find user and validate credentials
    const user = await (prisma as any).user.findUnique({
      where: { phone: userPhone }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Validate user credentials (email and password)
    if (user.email !== email || !await bcrypt.compare(password, user.password)) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Add money to bank balance
    const updatedUser = await (prisma as any).user.update({
      where: { id: user.id },
      data: { bankBalance: { increment: transactionAmount } }
    });

    return NextResponse.json({
      success: true,
      message: `Successfully added ₹${transactionAmount} to your bank balance`,
      newBankBalance: updatedUser.bankBalance
    });

  } catch (error) {
    console.error("Add bank balance error:", error);
    return NextResponse.json({ error: "Failed to add bank balance" }, { status: 500 });
  }
}
