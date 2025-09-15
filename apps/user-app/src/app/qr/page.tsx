"use client";
import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";

export default function QRPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [amount, setAmount] = useState(0);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payMessage, setPayMessage] = useState("");

  if (status === "loading") return <div>Loading...</div>;
  if (!session || !session.user || !(session.user as any).phone) {
    router.push("/login");
    return null;
  }
  const phone = (session.user as any).phone;

  // Generate QR code for payment request
  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    const res = await fetch("/api/qr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromPhone: phone, amount }),
    });
    const data = await res.json();
    if (data.qrCode) setQrCode(data.qrCode);
    else setError(data.error || "Error generating QR code");
    setLoading(false);
  };

  // Simulate scanning a QR code
  const handleScan = async () => {
    setLoading(true);
    setError("");
    const res = await fetch(`/api/qr?code=${scanCode}`);
    const data = await res.json();
    if (data.fromPhone || data.type === 'merchant_product') {
      setScanResult(data);
    } else {
      setError(data.error || "QR code not found");
    }
    setLoading(false);
  };

  const handlePay = async () => {
    if (!session || !session.user || !(session.user as any).phone || !scanResult) return;
    setPaying(true);
    setPayMessage("");
    const fromPhone = (session.user as any).phone;
    
    try {
      let res;
      
      if (scanResult.type === 'merchant_product') {
        // Handle merchant product payment
        res = await fetch("/api/merchant/payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerPhone: fromPhone,
            productId: scanResult.productId,
            amount: scanResult.amount
          }),
        });
      } else {
        // Handle user-to-user payment
        const toPhone = scanResult.fromPhone;
        const amount = scanResult.amount;
        res = await fetch("/api/transaction", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fromPhone, toPhone, amount }),
        });
      }
      
      const data = await res.json();
      if (res.ok) {
        setPayMessage("Payment successful!");
        setScanResult(null); // Clear the result after successful payment
      } else {
        setPayMessage(data.error || "Payment failed");
      }
    } catch (error) {
      setPayMessage("Network error occurred");
    }
    
    setPaying(false);
  };

  return (
    <div className="max-w-xl mx-auto p-6 text-gray-900 font-bold bg-white min-h-screen">
      <h1 className="text-2xl font-extrabold mb-4">QR Code Payment</h1>
      <div className="bg-white rounded shadow p-4 mb-6">
        <div className="mb-2 font-bold text-lg">Generate Payment QR</div>
        <input
          type="number"
          className="border rounded px-2 py-1 mb-2 w-full font-bold text-gray-900 bg-white"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
        />
        <button
          className="bg-blue-700 text-white px-4 py-1 rounded font-bold"
          onClick={handleGenerate}
          disabled={loading || amount <= 0}
        >
          {loading ? "Generating..." : "Generate QR"}
        </button>
        {qrCode && (
          <div className="mt-4 flex flex-col items-center">
            <QRCodeCanvas value={qrCode} size={180} />
            <div className="mt-2 text-xs text-gray-700 font-bold">QR Code: {qrCode}</div>
          </div>
        )}
        {error && <div className="text-red-700 mt-2 font-bold">{error}</div>}
      </div>
      <div className="bg-white rounded shadow p-4">
        <div className="mb-2 font-bold text-lg">Scan Payment QR</div>
        <input
          type="text"
          className="border rounded px-2 py-1 mb-2 w-full font-bold text-gray-900 bg-white"
          placeholder="Enter QR code value"
          value={scanCode}
          onChange={(e) => setScanCode(e.target.value)}
        />
        <button
          className="bg-green-700 text-white px-4 py-1 rounded font-bold"
          onClick={handleScan}
          disabled={loading || !scanCode}
        >
          {loading ? "Scanning..." : "Scan QR"}
        </button>
        {scanResult && (
          <div className="mt-4">
            {scanResult.type === 'merchant_product' ? (
              <>
                <div className="font-bold text-base">Product Purchase</div>
                <div className="font-bold text-gray-900">Product: {scanResult.productName}</div>
                <div className="font-bold text-gray-900">Merchant: {scanResult.merchantName}</div>
                <div className="font-bold text-gray-900">Category: {scanResult.category}</div>
                {scanResult.description && (
                  <div className="font-bold text-gray-700 text-sm">Description: {scanResult.description}</div>
                )}
                <div className="font-bold text-gray-900">Amount: ₹{scanResult.amount}</div>
              </>
            ) : (
              <>
                <div className="font-bold text-base">Payment Request</div>
                <div className="font-bold text-gray-900">From: {scanResult.fromPhone}</div>
                <div className="font-bold text-gray-900">Amount: ₹{scanResult.amount}</div>
              </>
            )}
            <button
              className="bg-green-700 text-white px-4 py-1 rounded mt-2 font-bold"
              onClick={handlePay}
              disabled={paying}
            >
              {paying ? "Paying..." : scanResult.type === 'merchant_product' ? "Buy Product" : "Pay"}
            </button>
            {payMessage && <div className="mt-2 text-sm font-bold text-green-700">{payMessage}</div>}
          </div>
        )}
        {error && <div className="text-red-700 mt-2 font-bold">{error}</div>}
      </div>
    </div>
  );
} 