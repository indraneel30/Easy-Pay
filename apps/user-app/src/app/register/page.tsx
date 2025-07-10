"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setPhoneError("");
    if (!/^\d{10}$/.test(phone)) {
      setPhoneError("Phone number must be exactly 10 digits");
      setLoading(false);
      return;
    }
    setLoading(true);
    let data;
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, password, phone }),
      });
      if (res.ok) {
        data = await res.json();
      } else {
        // Try to parse error JSON, fallback to text
        try {
          data = await res.json();
        } catch {
          const text = await res.text();
          data = { error: text || "Registration failed" };
        }
      }
    } catch (err) {
      setError("Network error");
      setLoading(false);
      return;
    }
    if (data.id) {
      setSuccess("Registration successful! Redirecting to login...");
      setTimeout(() => router.push("/login"), 1500);
    } else {
      setError(data.error || "Registration failed");
    }
    setLoading(false);
  };

  return (
    <div className="max-w-xs mx-auto mt-20 p-6 bg-white rounded shadow">
      <h1 className="text-xl font-bold mb-4">Register</h1>
      <form onSubmit={handleRegister} className="flex flex-col gap-3">
        <input
          type="email"
          placeholder="Email"
          className="border rounded px-2 py-1"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Name"
          className="border rounded px-2 py-1"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          className="border rounded px-2 py-1"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
        />
        <input
          type="tel"
          placeholder="Phone Number"
          className="border rounded px-2 py-1"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          required
        />
        {phoneError && <div className="text-red-600">{phoneError}</div>}
        <button className="bg-blue-600 text-white px-4 py-1 rounded" type="submit" disabled={loading}>
          {loading ? "Registering..." : "Register"}
        </button>
        {error && <div className="text-red-600">{error}</div>}
        {success && <div className="text-green-600">{success}</div>}
      </form>
      <div className="mt-4 text-sm text-center">
        Already have an account? <Link href="/login" className="text-blue-600 underline">Login</Link>
      </div>
    </div>
  );
} 