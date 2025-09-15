"use client";
import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [balance, setBalance] = useState<number | null>(null);
  const [amount, setAmount] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).phone) {
      router.push("/login");
      return;
    }
    const phone = (session.user as any).phone;
    fetch(`/api/wallet?phone=${phone}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.balance !== undefined) setBalance(data.balance);
      });
    fetch(`/api/transaction-history?phone=${phone}`)
      .then((res) => res.json())
      .then((data) => setTransactions(data.transactions || []));
  }, [session, status, router]);

  // Check for success message from URL params
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    if (success) {
      setSuccessMessage(success);
      // Clear URL params
      window.history.replaceState({}, document.title, window.location.pathname);
      // Auto-hide success message after 5 seconds
      setTimeout(() => setSuccessMessage(""), 5000);
    }
  }, []);

  const handleAddFunds = () => {
    if (amount <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    // Redirect to bank page for adding funds
    router.push(`/bank?amount=${amount}&type=add`);
  };

  const handleWithdrawFunds = () => {
    if (amount <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    if (balance !== null && amount > balance) {
      setError("Insufficient balance");
      return;
    }
    // Redirect to bank page for withdrawing funds
    router.push(`/bank?amount=${amount}&type=withdraw`);
  };

  if (status === "loading") return <div>Loading...</div>;
  if (!session || !session.user || !(session.user as any).phone) return null;
  const phone = (session.user as any).phone;

  return (
    <div className="max-w-xl mx-auto p-6 text-gray-900 font-bold bg-white min-h-screen">
      <div className="flex justify-end mb-2">
        <button
          className="text-sm text-blue-700 underline font-bold"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          Logout
        </button>
      </div>
      {session?.user && (
        <div className="text-xs text-gray-700 mb-2 flex items-center font-bold">
          Your Phone: {(session.user as any).phone}
          <button
            onClick={() => navigator.clipboard.writeText((session.user as any).phone)}
            className="ml-2 text-xs text-blue-700 underline font-bold"
          >
            Copy
          </button>
        </div>
      )}
      <h1 className="text-2xl font-extrabold mb-4">Dashboard</h1>
      
      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
          <div className="flex items-center">
            <div className="text-green-600 mr-2">✅</div>
            <p className="text-green-800 font-bold">{successMessage}</p>
          </div>
        </div>
      )}
      <div className="bg-white rounded shadow p-4 mb-6">
        <div className="mb-4">
          <div className="text-sm font-bold text-gray-600">Wallet Balance:</div>
          <div className="text-2xl font-mono font-extrabold text-gray-900">
            ₹ {balance !== null ? balance.toFixed(2) : "..."}
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <input
            type="number"
            className="w-full border rounded px-3 py-2 font-bold text-gray-900 bg-white"
            placeholder="Enter amount"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
          <div className="flex gap-2">
            <button
              className="flex-1 bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700 transition-colors"
              onClick={handleAddFunds}
              disabled={amount <= 0}
            >
              💰 Add Funds
            </button>
            <button
              className="flex-1 bg-orange-600 text-white px-4 py-2 rounded font-bold hover:bg-orange-700 transition-colors"
              onClick={handleWithdrawFunds}
              disabled={amount <= 0 || (balance !== null && amount > balance)}
            >
              🏦 Withdraw
            </button>
          </div>
        </div>
        {error && <div className="text-red-700 mt-2 font-bold">{error}</div>}
      </div>
      <div className="bg-white rounded shadow p-4">
        <div className="font-bold mb-2 text-lg">Recent Transactions</div>
        <ul className="divide-y">
          {transactions.length === 0 && <li className="text-gray-500">No transactions</li>}
          {transactions.map((tx) => {
            const isSent = tx.fromPhone === phone;
            return (
              <li key={tx.id} className="py-2 flex justify-between font-bold text-lg text-gray-900">
                <span className="text-left">
                  {isSent
                    ? `Sent to ${tx.toPhone}`
                    : `Received from ${tx.fromPhone}`}
                </span>
                <span className={isSent ? "text-red-700" : "text-green-700"}>
                  {isSent ? `-₹${tx.amount}` : `+₹${tx.amount}`}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
} 