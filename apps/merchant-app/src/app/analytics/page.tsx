"use client";
import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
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
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

interface AnalyticsData {
  period: string;
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    revenueGrowth: number;
    transactionGrowth: number;
    avgOrderValue: number;
    totalCustomers: number;
    repeatCustomers: number;
    repeatCustomerRate: number;
  };
  charts: {
    dailyRevenue: Array<{
      date: string;
      revenue: number;
      transactions: number;
      totalAmount: number;
      platformFee: number;
    }>;
    hourlyRevenue: Array<{
      hour: string;
      revenue: number;
      transactions: number;
    }>;
    productPerformance: Array<{
      productId: string;
      productName: string;
      revenue: number;
      transactions: number;
      totalAmount: number;
    }>;
  };
  insights: {
    bestSellingProduct: any;
    peakHour: any;
    totalPlatformFees: number;
  };
}

export default function AnalyticsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('7d');

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).businessName) {
      router.push("/login");
      return;
    }
    fetchAnalytics();
  }, [session, status, router, selectedPeriod]);

  const fetchAnalytics = async () => {
    if (!session?.user) return;
    const phone = (session.user as any).phone;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/merchant/analytics?phone=${phone}&period=${selectedPeriod}`);
      const data = await res.json();
      if (res.ok) setAnalytics(data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    }
    setLoading(false);
  };

  if (status === "loading" || loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  if (!session || !session.user || !(session.user as any).businessName) return null;

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'];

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
              <h1 className="text-2xl font-bold text-gray-900">Business Analytics</h1>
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
        {analytics && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <div className="text-green-600 text-xl">💰</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900">₹{analytics.summary.totalRevenue.toFixed(2)}</p>
                    <p className={`text-sm ${analytics.summary.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {analytics.summary.revenueGrowth >= 0 ? '↗' : '↘'} {Math.abs(analytics.summary.revenueGrowth).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <div className="text-blue-600 text-xl">📊</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Transactions</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.summary.totalTransactions}</p>
                    <p className={`text-sm ${analytics.summary.transactionGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {analytics.summary.transactionGrowth >= 0 ? '↗' : '↘'} {Math.abs(analytics.summary.transactionGrowth).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <div className="text-purple-600 text-xl">👥</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Customers</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.summary.totalCustomers}</p>
                    <p className="text-sm text-gray-600">
                      {analytics.summary.repeatCustomers} repeat ({analytics.summary.repeatCustomerRate.toFixed(1)}%)
                    </p>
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
                    <p className="text-2xl font-bold text-gray-900">₹{analytics.summary.avgOrderValue.toFixed(2)}</p>
                    <p className="text-sm text-gray-600">Per transaction</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Revenue Trend */}
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analytics.charts.dailyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Revenue']}
                      labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Hourly Revenue */}
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Peak Hours</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.charts.hourlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Revenue']}
                    />
                    <Bar dataKey="revenue" fill="#10B981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Product Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Products</h3>
                <div className="space-y-4">
                  {analytics.charts.productPerformance.slice(0, 5).map((product, index) => (
                    <div key={product.productId} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600">
                          {index + 1}
                        </div>
                        <div className="ml-3">
                          <p className="font-medium text-gray-900">{product.productName}</p>
                          <p className="text-sm text-gray-600">{product.transactions} transactions</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">₹{product.revenue.toFixed(2)}</p>
                        <p className="text-sm text-gray-600">₹{(product.revenue / product.transactions).toFixed(2)} avg</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Business Insights</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Best Selling Product</p>
                      <p className="text-sm text-gray-600">
                        {analytics.insights.bestSellingProduct?.productName || 'No sales yet'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">
                        ₹{analytics.insights.bestSellingProduct?.revenue.toFixed(2) || '0.00'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Peak Hour</p>
                      <p className="text-sm text-gray-600">
                        {analytics.insights.peakHour?.hour || 'No data'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-blue-600">
                        ₹{analytics.insights.peakHour?.revenue.toFixed(2) || '0.00'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Platform Fees</p>
                      <p className="text-sm text-gray-600">Total fees paid</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-orange-600">
                        ₹{analytics.insights.totalPlatformFees.toFixed(2)}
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
