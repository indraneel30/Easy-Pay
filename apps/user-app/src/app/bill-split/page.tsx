"use client";
import React, { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function BillSplitPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [totalAmount, setTotalAmount] = useState(0);
  const [description, setDescription] = useState("");
  const [participants, setParticipants] = useState<any[]>([]);
  const [splits, setSplits] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const initialized = useRef(false);

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).phone) {
      router.push("/login");
      return;
    }
    const phone = (session.user as any).phone;
    if (!initialized.current) {
      setParticipants([{ phone, amount: 0 }]);
      initialized.current = true;
    }
    fetch(`/api/bill-split?phone=${phone}`)
      .then(async (res) => {
        if (!res.ok) {
          try {
            const data = await res.json();
            setError(data.error || "Failed to fetch bill splits");
          } catch {
            setError("Failed to fetch bill splits");
          }
          setSplits([]);
          return;
        }
        const data = await res.json();
        setSplits(data || []);
      })
      .catch(() => setError("Network error"));
  }, [session, status, router]);

  const addParticipant = () => {
    setParticipants([...participants, { phone: "", amount: 0 }]);
  };

  const updateParticipant = (idx: number, field: string, value: string | number) => {
    setParticipants(
      participants.map((p, i) =>
        i === idx ? { ...p, [field]: value } : p
      )
    );
  };

  const handleCreateSplit = async () => {
    if (!session || !session.user || !(session.user as any).phone) return;
    setLoading(true);
    setError("");
    const phone = (session.user as any).phone;
    let data;
    try {
      const res = await fetch("/api/bill-split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorPhone: phone,
          totalAmount,
          description,
          participants,
        }),
      });
      if (res.ok) {
        data = await res.json();
      } else {
        try {
          data = await res.json();
        } catch {
          const text = await res.text();
          data = { error: text || "Error creating bill split" };
        }
      }
    } catch (err) {
      setError("Network error");
      setLoading(false);
      return;
    }
    if (data.id) {
      setSplits([data, ...splits]);
      setTotalAmount(0);
      setDescription("");
      setParticipants([{ phone, amount: 0 }]);
      initialized.current = true;
    } else {
      setError(data.error || "Error creating bill split");
    }
    setLoading(false);
  };

  const handleMarkPaid = async (participantId: string) => {
    setLoading(true);
    await fetch("/api/bill-split", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId }),
    });
    if (!session || !session.user || !(session.user as any).phone) return;
    const phone = (session.user as any).phone;
    fetch(`/api/bill-split?phone=${phone}`)
      .then((res) => res.json())
      .then((data) => setSplits(data || []));
    setLoading(false);
  };

  if (status === "loading") return <div>Loading...</div>;
  if (!session || !session.user || !(session.user as any).phone) return null;
  const phone = (session.user as any).phone;

  return (
    <div className="max-w-xl mx-auto p-6 text-gray-900 font-bold bg-white min-h-screen">
      <h1 className="text-2xl font-extrabold mb-4">Bill Split</h1>
      <div className="bg-white rounded shadow p-4 mb-6">
        <div className="mb-2 font-bold text-lg">Create New Bill Split</div>
        <input
          type="text"
          className="border rounded px-2 py-1 mb-2 w-full font-bold text-gray-900 bg-white"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          type="number"
          className="border rounded px-2 py-1 mb-2 w-full font-bold text-gray-900 bg-white"
          placeholder="Total Amount"
          value={totalAmount}
          onChange={(e) => setTotalAmount(Number(e.target.value))}
        />
        <div className="mb-2 font-bold">Participants:</div>
        {participants.map((p, idx) => (
          <div key={idx} className="flex gap-2 mb-2">
            <input
              type="text"
              className="border rounded px-2 py-1 flex-1 font-bold text-gray-900 bg-white"
              placeholder="Phone Number"
              value={p.phone}
              onChange={(e) => updateParticipant(idx, "phone", e.target.value)}
            />
            <input
              type="number"
              className="border rounded px-2 py-1 w-24 font-bold text-gray-900 bg-white"
              placeholder="Amount"
              value={p.amount}
              onChange={(e) => updateParticipant(idx, "amount", Number(e.target.value))}
            />
          </div>
        ))}
        <button
          className="bg-gray-300 px-2 py-1 rounded mr-2 font-bold text-gray-900"
          onClick={addParticipant}
        >
          Add Participant
        </button>
        <button
          className="bg-blue-700 text-white px-4 py-1 rounded font-bold"
          onClick={handleCreateSplit}
          disabled={loading || totalAmount <= 0 || participants.some(p => !p.phone || p.amount <= 0)}
        >
          {loading ? "Creating..." : "Create Split"}
        </button>
        {error && <div className="text-red-700 mt-2 font-bold">{error}</div>}
      </div>
      <div className="bg-white rounded shadow p-4">
        <div className="font-bold mb-2 text-lg">Your Bill Splits</div>
        <ul className="divide-y">
          {splits.length === 0 && <li className="text-gray-500 font-bold">No bill splits</li>}
          {splits.map((split) => (
            <li key={split.id} className="py-2">
              <div className="font-bold text-base">{split.billSplit?.description || split.description} (₹{split.billSplit?.totalAmount || split.totalAmount})</div>
              <div className="text-sm text-gray-700 mb-1 font-bold">Created: {new Date(split.billSplit?.createdAt || split.createdAt).toLocaleString()}</div>
              <div className="flex flex-wrap gap-2">
                {(split.billSplit?.participants || split.participants || []).map((p: any) => (
                  <span key={p.id} className={`px-2 py-1 rounded text-xs font-bold ${p.paid ? "bg-green-200 text-green-900" : "bg-yellow-100 text-yellow-900"}`}>
                    {p.phone === phone ? "You" : p.phone}: ₹{p.amount} {p.paid ? "(Paid)" : <button className="ml-2 underline text-blue-700 font-bold" onClick={() => handleMarkPaid(p.id)}>Mark Paid</button>}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
} 