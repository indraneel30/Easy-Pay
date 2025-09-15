"use client";

import Image from "next/image";
import styles from "./page.module.css";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function Home() {
  const { data: session } = useSession();
  // Check if it's a merchant session (has businessName)
  const isLoggedIn = !!(session && session.user && (session.user as any).businessName);
  
  // Debug: Log session data
  console.log("Merchant App Session:", session);
  console.log("Is Logged In:", isLoggedIn);
  console.log("User Type:", (session?.user as any)?.businessName ? "Merchant" : "Regular User");

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1 style={{ fontSize: "2.5rem", fontWeight: 900, margin: 0, letterSpacing: "-1px" }}>Easy Pay Business</h1>
        <p style={{ fontSize: "1.25rem", fontWeight: 900, color: "#fff", marginBottom: 24, letterSpacing: "-0.5px" }}>
          Accept Digital Payments, Grow Your Business
        </p>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center", marginBottom: 32 }}>
          <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
            <Image src="/file.svg" alt="QR Payments" width={32} height={32} style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>QR Payments</h2>
            <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>Generate QR codes for products and accept instant payments.</p>
            <Link href="/qr-generator" style={{ display: "inline-block", marginTop: 16, background: "#2563eb", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>Generate QR</Link>
          </div>
          <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
            <Image src="/window.svg" alt="Business Dashboard" width={32} height={32} style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>Business Dashboard</h2>
            <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>Track sales, earnings, and business analytics in real-time.</p>
            <Link href="/dashboard" style={{ display: "inline-block", marginTop: 16, background: "#2563eb", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>View Dashboard</Link>
          </div>
          <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
            <Image src="/globe.svg" alt="Product Management" width={32} height={32} style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>Product Management</h2>
            <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>Manage your products, prices, and inventory easily.</p>
            <Link href="/products" style={{ display: "inline-block", marginTop: 16, background: "#2563eb", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>Manage Products</Link>
          </div>
        </div>
        <div className={styles.ctas}>
          {isLoggedIn ? (
            <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                style={{ background: "#ef4444", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 32, padding: "12px 32px", border: "none", cursor: "pointer" }}
              >
                Logout
              </button>
              <button
                onClick={() => {
                  localStorage.clear();
                  sessionStorage.clear();
                  window.location.reload();
                }}
                style={{ background: "#f59e0b", color: "#fff", fontWeight: 800, fontSize: 14, borderRadius: 32, padding: "8px 16px", border: "none", cursor: "pointer" }}
              >
                Force Clear
              </button>
            </div>
          ) : (
            <>
              <Link href="/login" className="primary" style={{ background: "#2563eb", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 32, padding: "12px 32px", textDecoration: "none" }}>
                Business Login
              </Link>
              <Link href="/register" className="secondary" style={{ border: "2px solid #2563eb", color: "#2563eb", fontWeight: 800, fontSize: 18, borderRadius: 32, padding: "12px 32px", textDecoration: "none" }}>
                Register Business
              </Link>
            </>
          )}
        </div>
      </main>
      <footer className={styles.footer}>
        <span style={{ color: "#888", fontWeight: 700 }}>© {new Date().getFullYear()} Easy Pay Business. All rights reserved.</span>
      </footer>
    </div>
  );
}
