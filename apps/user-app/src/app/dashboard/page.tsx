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

  const handleAddFunds = async () => {
    if (!session || !session.user || !(session.user as any).phone) return;
    setLoading(true);
    setError("");
    const phone = (session.user as any).phone;
    const res = await fetch("/api/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount }),
    });
    const data = await res.json();
    if (data.balance !== undefined) setBalance(data.balance);
    else setError(data.error || "Error adding funds");
    setLoading(false);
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
      <div className="bg-white rounded shadow p-4 mb-6">
        <div className="text-lg font-bold">Wallet Balance:</div>
        <div className="text-3xl font-mono font-extrabold text-gray-900">
          ₹ {balance !== null ? balance.toFixed(2) : "..."}
        </div>
        <div className="mt-4 flex gap-2">
          <input
            type="number"
            className="border rounded px-2 py-1 font-bold text-gray-900 bg-white"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
          <button
            className="bg-blue-700 text-white px-4 py-1 rounded font-bold"
            onClick={handleAddFunds}
            disabled={loading || amount <= 0}
          >
            {loading ? "Adding..." : "Add Funds"}
          </button>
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