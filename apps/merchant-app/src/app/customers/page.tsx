"use client";
import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface CustomerInsights {
  period: string;
  summary: {
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    repeatCustomers: number;
    repeatCustomerRate: number;
    avgCustomerLifetimeValue: number;
    totalRevenue: number;
    totalTransactions: number;
  };
  topCustomers: Array<{
    customerId: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    totalSpent: number;
    totalAmount: number;
    transactionCount: number;
    averageOrderValue: number;
  }>;
  customerLifetimeValue: Array<{
    customerId: string;
    totalSpent: number;
    totalAmount: number;
    transactionCount: number;
    firstPurchase: string;
    lastPurchase: string;
    daysSinceFirstPurchase: number;
    averageOrderValue: number;
    purchaseFrequency: number;
  }>;
  segments: {
    newCustomers: number;
    returningCustomers: number;
    repeatCustomers: number;
  };
  insights: {
    bestCustomer: any;
    avgOrderValue: number;
    customerRetentionRate: number;
  };
}

export default function CustomersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [insights, setInsights] = useState<CustomerInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).businessName) {
      router.push("/login");
      return;
    }
    fetchCustomerInsights();
  }, [session, status, router, selectedPeriod]);

  const fetchCustomerInsights = async () => {
    if (!session?.user) return;
    const phone = (session.user as any).phone;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/merchant/customers?phone=${phone}&period=${selectedPeriod}`);
      const data = await res.json();
      if (res.ok) setInsights(data);
    } catch (error) {
      console.error("Error fetching customer insights:", error);
    }
    setLoading(false);
  };

  if (status === "loading" || loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  if (!session || !session.user || !(session.user as any).businessName) return null;

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Prepare data for charts
  const segmentData = [
    { name: 'New Customers', value: insights?.segments.newCustomers || 0, color: '#3B82F6' },
    { name: 'Returning Customers', value: insights?.segments.returningCustomers || 0, color: '#10B981' },
    { name: 'Repeat Customers', value: insights?.segments.repeatCustomers || 0, color: '#F59E0B' }
  ];

  const topCustomersChartData = insights?.topCustomers.slice(0, 5).map(customer => ({
    name: customer.customerName || 'Unknown',
    spent: customer.totalSpent,
    transactions: customer.transactionCount
  })) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard" className="text-blue-600 hover:text-blue-800">
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">Customer Insights</h1>
            </div>
            <div className="flex items-center space-x-4">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="1y">Last Year</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {insights && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <div className="text-blue-600 text-xl">👥</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Customers</p>
                    <p className="text-2xl font-bold text-gray-900">{insights.summary.totalCustomers}</p>
                    <p className="text-sm text-gray-600">
                      {insights.summary.newCustomers} new, {insights.summary.returningCustomers} returning
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <div className="text-green-600 text-xl">🔄</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Repeat Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{insights.summary.repeatCustomerRate.toFixed(1)}%</p>
                    <p className="text-sm text-gray-600">
                      {insights.summary.repeatCustomers} repeat customers
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <div className="text-purple-600 text-xl">💰</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Avg Lifetime Value</p>
                    <p className="text-2xl font-bold text-gray-900">₹{insights.summary.avgCustomerLifetimeValue.toFixed(2)}</p>
                    <p className="text-sm text-gray-600">Per customer</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <div className="text-orange-600 text-xl">🛒</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
                    <p className="text-2xl font-bold text-gray-900">₹{insights.insights.avgOrderValue.toFixed(2)}</p>
                    <p className="text-sm text-gray-600">Per transaction</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Customer Segments */}
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Customer Segments</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={segmentData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {segmentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Top Customers */}
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Customers by Revenue</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topCustomersChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Revenue']}
                    />
                    <Bar dataKey="spent" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Customers Table */}
            <div className="bg-white rounded-lg shadow-sm border mb-8">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Top Customers</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Spent</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transactions</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Order Value</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {insights.topCustomers.map((customer) => (
                      <tr key={customer.customerId} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {customer.customerName || 'Unknown'}
                            </div>
                            <div className="text-sm text-gray-500">
                              ID: {customer.customerId.slice(0, 8)}...
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          ₹{customer.totalSpent.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {customer.transactionCount}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          ₹{customer.averageOrderValue.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div>{customer.customerPhone}</div>
                          {customer.customerEmail && <div>{customer.customerEmail}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Customer Insights */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Insights</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-green-600 text-2xl mr-3">⭐</div>
                    <div>
                      <p className="font-medium text-gray-900">Best Customer</p>
                      <p className="text-sm text-gray-600">
                        {insights.insights.bestCustomer?.customerName || 'No data'}
                      </p>
                      <p className="text-sm font-bold text-green-600">
                        ₹{insights.insights.bestCustomer?.totalSpent.toFixed(2) || '0.00'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-blue-600 text-2xl mr-3">📈</div>
                    <div>
                      <p className="font-medium text-gray-900">Retention Rate</p>
                      <p className="text-sm text-gray-600">Customer retention</p>
                      <p className="text-sm font-bold text-blue-600">
                        {insights.insights.customerRetentionRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-purple-600 text-2xl mr-3">🎯</div>
                    <div>
                      <p className="font-medium text-gray-900">Growth Opportunity</p>
                      <p className="text-sm text-gray-600">
                        {insights.summary.newCustomers} new customers to nurture
                      </p>
                      <p className="text-sm font-bold text-purple-600">
                        Focus on retention
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
