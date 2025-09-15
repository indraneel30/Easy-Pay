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
  ComposedChart
} from 'recharts';

interface TrendsData {
  period: string;
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    avgOrderValue: number;
    growthRate: number;
    peakHour: number;
    peakHourRevenue: number;
    peakDay: string;
    peakDayRevenue: number;
  };
  hourlyTrends: Array<{
    hour: number;
    hourLabel: string;
    revenue: number;
    transactions: number;
    avgOrderValue: number;
  }>;
  dailyTrends: Array<{
    date: string;
    revenue: number;
    transactions: number;
    avgOrderValue: number;
    uniqueProducts: number;
    uniqueCategories: number;
  }>;
  weeklyTrends: Array<{
    weekStart: string;
    revenue: number;
    transactions: number;
    avgOrderValue: number;
    activeDays: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    revenue: number;
    transactions: number;
    avgOrderValue: number;
    activeDays: number;
  }>;
  productTrends: Array<{
    name: string;
    totalRevenue: number;
    totalTransactions: number;
    avgOrderValue: number;
    dailySales: Array<{
      date: string;
      revenue: number;
      transactions: number;
    }>;
  }>;
  insights: {
    bestPerformingHour: any;
    bestPerformingDay: any;
    growthTrend: string;
    busiestDayOfWeek: any;
    seasonalPattern: string;
  };
}

export default function TrendsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [trends, setTrends] = useState<TrendsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).businessName) {
      router.push("/login");
      return;
    }
    fetchTrends();
  }, [session, status, router, selectedPeriod]);

  const fetchTrends = async () => {
    if (!session?.user) return;
    const phone = (session.user as any).phone;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/merchant/trends?phone=${phone}&period=${selectedPeriod}`);
      const data = await res.json();
      if (res.ok) setTrends(data);
    } catch (error) {
      console.error("Error fetching trends:", error);
    }
    setLoading(false);
  };

  if (status === "loading" || loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  if (!session || !session.user || !(session.user as any).businessName) return null;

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
              <h1 className="text-2xl font-bold text-gray-900">Sales Trends & Analysis</h1>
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
        {trends && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <div className="text-green-600 text-xl">📈</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Growth Rate</p>
                    <p className={`text-2xl font-bold ${trends.summary.growthRate >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {trends.summary.growthRate >= 0 ? '+' : ''}{trends.summary.growthRate.toFixed(1)}%
                    </p>
                    <p className="text-sm text-gray-600">
                      {trends.insights.growthTrend} trend
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <div className="text-blue-600 text-xl">⏰</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Peak Hour</p>
                    <p className="text-2xl font-bold text-gray-900">{trends.summary.peakHour}:00</p>
                    <p className="text-sm text-gray-600">
                      ₹{trends.summary.peakHourRevenue.toFixed(2)} revenue
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <div className="text-purple-600 text-xl">📅</div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Best Day</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {new Date(trends.summary.peakDay).toLocaleDateString('en-US', { weekday: 'short' })}
                    </p>
                    <p className="text-sm text-gray-600">
                      ₹{trends.summary.peakDayRevenue.toFixed(2)} revenue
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
                    <p className="text-2xl font-bold text-gray-900">₹{trends.summary.avgOrderValue.toFixed(2)}</p>
                    <p className="text-sm text-gray-600">Per transaction</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Hourly Trends */}
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Hourly Sales Pattern</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart data={trends.hourlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hourLabel" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip 
                      formatter={(value: any, name: string) => [
                        name === 'revenue' ? `₹${value.toFixed(2)}` : value,
                        name === 'revenue' ? 'Revenue' : 'Transactions'
                      ]}
                    />
                    <Bar yAxisId="left" dataKey="revenue" fill="#3B82F6" name="revenue" />
                    <Line yAxisId="right" type="monotone" dataKey="transactions" stroke="#10B981" strokeWidth={2} name="transactions" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Daily Trends */}
              <div className="bg-white p-6 rounded-lg shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Revenue Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={trends.dailyTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Revenue']}
                      labelFormatter={(label) => new Date(label).toLocaleDateString()}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Weekly/Monthly Trends */}
            {(trends.weeklyTrends.length > 0 || trends.monthlyTrends.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {trends.weeklyTrends.length > 0 && (
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Trends</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={trends.weeklyTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="weekStart" />
                        <YAxis />
                        <Tooltip 
                          formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Revenue']}
                          labelFormatter={(label) => new Date(label).toLocaleDateString()}
                        />
                        <Bar dataKey="revenue" fill="#10B981" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {trends.monthlyTrends.length > 0 && (
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trends</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={trends.monthlyTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip 
                          formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Revenue']}
                        />
                        <Bar dataKey="revenue" fill="#8B5CF6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {/* Product Trends */}
            <div className="bg-white rounded-lg shadow-sm border mb-8">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Top Performing Products</h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {trends.productTrends.slice(0, 6).map((product, index) => (
                    <div key={product.name} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{product.name}</h4>
                        <span className="text-sm text-gray-500">#{index + 1}</span>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Revenue:</span>
                          <span className="font-medium">₹{product.totalRevenue.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Transactions:</span>
                          <span className="font-medium">{product.totalTransactions}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Avg Order:</span>
                          <span className="font-medium">₹{product.avgOrderValue.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Key Insights */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Insights</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-green-600 text-2xl mr-3">⏰</div>
                    <div>
                      <p className="font-medium text-gray-900">Peak Hour</p>
                      <p className="text-sm text-gray-600">
                        {trends.insights.bestPerformingHour.hourLabel}
                      </p>
                      <p className="text-sm font-bold text-green-600">
                        ₹{trends.insights.bestPerformingHour.revenue.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-blue-600 text-2xl mr-3">📅</div>
                    <div>
                      <p className="font-medium text-gray-900">Busiest Day</p>
                      <p className="text-sm text-gray-600">
                        {trends.insights.busiestDayOfWeek.dayName}
                      </p>
                      <p className="text-sm font-bold text-blue-600">
                        ₹{trends.insights.busiestDayOfWeek.revenue.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-purple-600 text-2xl mr-3">📈</div>
                    <div>
                      <p className="font-medium text-gray-900">Growth Trend</p>
                      <p className="text-sm text-gray-600">
                        {trends.insights.growthTrend}
                      </p>
                      <p className="text-sm font-bold text-purple-600">
                        {trends.summary.growthRate >= 0 ? '+' : ''}{trends.summary.growthRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-orange-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="text-orange-600 text-2xl mr-3">🎯</div>
                    <div>
                      <p className="font-medium text-gray-900">Pattern</p>
                      <p className="text-sm text-gray-600">
                        {trends.insights.seasonalPattern}
                      </p>
                      <p className="text-sm font-bold text-orange-600">
                        Sales pattern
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
