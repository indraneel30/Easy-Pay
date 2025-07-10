"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function TransferPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [toPhone, setToPhone] = useState("");
  const [amount, setAmount] = useState(0);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (status === "loading") return <div>Loading...</div>;
  if (!session || !session.user || !(session.user as any).phone) {
    router.push("/login");
    return null;
  }
  const fromPhone = (session.user as any).phone;

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    const res = await fetch("/api/transaction", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromPhone, toPhone, amount }),
    });
    const data = await res.json();
    if (res.ok) setMessage("Transfer successful!");
    else setMessage(data.error || "Transfer failed");
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Send Money</h1>
      <form onSubmit={handleTransfer} className="mb-4">
        <input
          type="text"
          placeholder="Recipient Phone Number"
          value={toPhone}
          onChange={e => setToPhone(e.target.value)}
          className="border rounded px-2 py-1 mr-2"
          required
        />
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={e => setAmount(Number(e.target.value))}
          className="border rounded px-2 py-1 mr-2"
          required
        />
        <button className="bg-green-600 text-white px-4 py-1 rounded" type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send"}
        </button>
      </form>
      {message && <div className="mt-2 text-sm">{message}</div>}
    </div>
  );
} 