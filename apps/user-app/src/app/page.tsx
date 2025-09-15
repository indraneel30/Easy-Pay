"use client";

import Image from "next/image";
import styles from "./page.module.css";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function Home() {
  const { data: session } = useSession();
  const isLoggedIn = !!(session && session.user && (session.user as any).phone);

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1 style={{ fontSize: "2.5rem", fontWeight: 900, margin: 0, letterSpacing: "-1px" }}>Easy Pay</h1>
        <p style={{ fontSize: "1.25rem", fontWeight: 900, color: "#fff", marginBottom: 24, letterSpacing: "-0.5px" }}>
          Fast, Secure, and Effortless Payments for Everyone
        </p>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center", marginBottom: 32 }}>
          {isLoggedIn && (
            <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
              <div style={{ width: 32, height: 32, background: "#10b981", borderRadius: 8, margin: "0 auto 8px auto", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 18, fontWeight: 900 }}>₹</div>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>Dashboard</h2>
              <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>View detailed wallet balance and transaction history.</p>
              <Link href="/dashboard" style={{ display: "inline-block", marginTop: 16, background: "#10b981", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>Go to Dashboard</Link>
            </div>
          )}
          <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
            <Image src="/file.svg" alt="Bill Split" width={32} height={32} style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>Bill Split</h2>
            <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>Easily split bills with friends and track payments in real time.</p>
            <Link href="/bill-split" style={{ display: "inline-block", marginTop: 16, background: "#2563eb", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>Go to Bill Split</Link>
          </div>
          <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
            <Image src="/window.svg" alt="QR Payments" width={32} height={32} style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>QR Payments</h2>
            <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>Send or receive money instantly using QR codes.</p>
            <Link href="/qr" style={{ display: "inline-block", marginTop: 16, background: "#2563eb", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>Go to QR Payments</Link>
          </div>
          <div style={{ minWidth: 220, background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", padding: 24, textAlign: "center", fontWeight: 900 }}>
            <Image src="/globe.svg" alt="Instant Transfers" width={32} height={32} style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 900, margin: 0, color: "#111" }}>Instant Transfers</h2>
            <p style={{ fontSize: 15, color: "#111", margin: 0, fontWeight: 900 }}>Transfer money securely to anyone, anytime.</p>
            <Link href="/transfer" style={{ display: "inline-block", marginTop: 16, background: "#2563eb", color: "#fff", fontWeight: 800, borderRadius: 24, padding: "8px 20px", textDecoration: "none", fontSize: 15 }}>Go to Transfers</Link>
          </div>
        </div>
        <div className={styles.ctas}>
          {isLoggedIn ? (
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              style={{ background: "#ef4444", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 32, padding: "12px 32px", border: "none", cursor: "pointer" }}
            >
              Logout
            </button>
          ) : (
            <>
              <Link href="/login" className="primary" style={{ background: "#2563eb", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 32, padding: "12px 32px", textDecoration: "none" }}>
                Login
              </Link>
              <Link href="/register" className="secondary" style={{ border: "2px solid #2563eb", color: "#2563eb", fontWeight: 800, fontSize: 18, borderRadius: 32, padding: "12px 32px", textDecoration: "none" }}>
                Register
              </Link>
            </>
          )}
        </div>
      </main>
      <footer className={styles.footer}>
        <span style={{ color: "#888", fontWeight: 700 }}>© {new Date().getFullYear()} Easy Pay. All rights reserved.</span>
      </footer>
    </div>
  );
}
