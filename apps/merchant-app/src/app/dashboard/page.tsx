"use client";
import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import Link from "next/link";
import Notifications from "../../components/Notifications";
import ThemeToggle from "../../components/ThemeToggle";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).businessName) {
      router.push("/login");
      return;
    }
    fetchBusinessData();
  }, [session, status, router]);

  const fetchBusinessData = async () => {
    if (!session?.user) return;
    const phone = (session.user as any).phone;
    
    try {
      const statsRes = await fetch(`/api/merchant/stats?phone=${phone}`);
      const statsData = await statsRes.json();
      if (statsRes.ok) setStats(statsData);

      const transactionsRes = await fetch(`/api/merchant/transactions?phone=${phone}&limit=5`);
      const transactionsData = await transactionsRes.json();
      if (transactionsRes.ok) setRecentTransactions(transactionsData.transactions || []);
    } catch (error) {
      console.error("Error fetching business data:", error);
    }
  };

  if (status === "loading") return <div>Loading...</div>;
  if (!session || !session.user || !(session.user as any).businessName) return null;

  const phone = (session.user as any).phone;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Business Dashboard</h1>
            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <Notifications merchantId={(session.user as any).id} />
              <span className="text-sm text-gray-600 dark:text-gray-300">Phone: {phone}</span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/qr-generator" className="bg-blue-600 text-white p-4 rounded-lg hover:bg-blue-700">
              <div className="text-center">
                <div className="text-2xl font-bold">📱</div>
                <div className="font-medium">Generate QR Code</div>
                <div className="text-sm opacity-90">Create payment QR for products</div>
              </div>
            </Link>
            <Link href="/products" className="bg-green-600 text-white p-4 rounded-lg hover:bg-green-700">
              <div className="text-center">
                <div className="text-2xl font-bold">🛍️</div>
                <div className="font-medium">Manage Products</div>
                <div className="text-sm opacity-90">Add/edit products & prices</div>
              </div>
            </Link>
            <Link href="/inventory" className="bg-amber-600 text-white p-4 rounded-lg hover:bg-amber-700">
              <div className="text-center">
                <div className="text-2xl font-bold">📦</div>
                <div className="font-medium">Inventory</div>
                <div className="text-sm opacity-90">Stock management & tracking</div>
              </div>
            </Link>
            <Link href="/analytics" className="bg-indigo-600 text-white p-4 rounded-lg hover:bg-indigo-700">
              <div className="text-center">
                <div className="text-2xl font-bold">📈</div>
                <div className="font-medium">Analytics</div>
                <div className="text-sm opacity-90">Charts and insights</div>
              </div>
            </Link>
            <Link href="/trends" className="bg-rose-600 text-white p-4 rounded-lg hover:bg-rose-700">
              <div className="text-center">
                <div className="text-2xl font-bold">📊</div>
                <div className="font-medium">Sales Trends</div>
                <div className="text-sm opacity-90">Peak hours & patterns</div>
              </div>
            </Link>
            <Link href="/reports" className="bg-gray-600 text-white p-4 rounded-lg hover:bg-gray-700">
              <div className="text-center">
                <div className="text-2xl font-bold">📄</div>
                <div className="font-medium">Export Reports</div>
                <div className="text-sm opacity-90">CSV & PDF exports</div>
              </div>
            </Link>
            <Link href="/customers" className="bg-teal-600 text-white p-4 rounded-lg hover:bg-teal-700">
              <div className="text-center">
                <div className="text-2xl font-bold">👥</div>
                <div className="font-medium">Customer Insights</div>
                <div className="text-sm opacity-90">Customer analytics & segments</div>
              </div>
            </Link>
            <Link href="/transactions" className="bg-purple-600 text-white p-4 rounded-lg hover:bg-purple-700">
              <div className="text-center">
                <div className="text-2xl font-bold">📊</div>
                <div className="font-medium">View Transactions</div>
                <div className="text-sm opacity-90">Complete payment history</div>
              </div>
            </Link>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <div className="text-green-600 text-xl">💰</div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Earnings</p>
                  <p className="text-2xl font-bold text-gray-900">₹{stats.totalEarnings?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <div className="text-blue-600 text-xl">📈</div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Today's Earnings</p>
                  <p className="text-2xl font-bold text-gray-900">₹{stats.todayEarnings?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <div className="text-purple-600 text-xl">🔄</div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Transactions</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalTransactions || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <div className="text-orange-600 text-xl">📊</div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Platform Fees</p>
                  <p className="text-2xl font-bold text-gray-900">₹{stats.totalFees?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Transactions</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentTransactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {transaction.customerPhone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {transaction.productName || 'Direct Payment'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      ₹{transaction.amount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        transaction.status === 'completed' ? 'bg-green-100 text-green-800' :
                        transaction.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {transaction.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(transaction.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {recentTransactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                      No transactions yet. Start by generating QR codes for your products!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
