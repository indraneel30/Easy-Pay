import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');
    const period = searchParams.get('period') || '30d';

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Find merchant by phone
    const merchant = await (prisma as any).merchant.findUnique({
      where: { phone }
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Calculate date range
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Get all transactions for trend analysis
    const transactions = await (prisma as any).merchantTransaction.findMany({
      where: {
        merchantId: merchant.id,
        status: 'completed',
        createdAt: { gte: startDate }
      },
      include: {
        product: {
          select: { name: true, category: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    // Analyze hourly trends
    const hourlyData = Array.from({ length: 24 }, (_, hour) => {
      const hourTransactions = transactions.filter((tx: any) => {
        const txHour = new Date(tx.createdAt).getHours();
        return txHour === hour;
      });
      
      return {
        hour: hour,
        hourLabel: `${hour}:00`,
        revenue: hourTransactions.reduce((sum: number, tx: any) => sum + tx.merchantAmount, 0),
        transactions: hourTransactions.length,
        avgOrderValue: hourTransactions.length > 0 
          ? hourTransactions.reduce((sum: number, tx: any) => sum + tx.merchantAmount, 0) / hourTransactions.length 
          : 0
      };
    });

    // Analyze daily trends
    const dailyData = new Map();
    transactions.forEach((tx: any) => {
      const date = new Date(tx.createdAt).toISOString().split('T')[0];
      if (!dailyData.has(date)) {
        dailyData.set(date, {
          date,
          revenue: 0,
          transactions: 0,
          avgOrderValue: 0,
          products: new Set(),
          categories: new Set()
        });
      }
      const dayData = dailyData.get(date);
      dayData.revenue += tx.merchantAmount;
      dayData.transactions += 1;
      if (tx.product) {
        dayData.products.add(tx.product.name);
        if (tx.product.category) {
          dayData.categories.add(tx.product.category);
        }
      }
    });

    // Convert daily data to array and calculate averages
    const processedDailyData = Array.from(dailyData.values()).map(day => ({
      ...day,
      avgOrderValue: day.transactions > 0 ? day.revenue / day.transactions : 0,
      uniqueProducts: day.products.size,
      uniqueCategories: day.categories.size,
      products: Array.from(day.products),
      categories: Array.from(day.categories)
    })).sort((a, b) => a.date.localeCompare(b.date));

    // Analyze weekly trends
    const weeklyData = new Map();
    transactions.forEach((tx: any) => {
      const date = new Date(tx.createdAt);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!weeklyData.has(weekKey)) {
        weeklyData.set(weekKey, {
          weekStart: weekKey,
          revenue: 0,
          transactions: 0,
          days: new Set()
        });
      }
      const weekData = weeklyData.get(weekKey);
      weekData.revenue += tx.merchantAmount;
      weekData.transactions += 1;
      weekData.days.add(date.toISOString().split('T')[0]);
    });

    const processedWeeklyData = Array.from(weeklyData.values()).map(week => ({
      ...week,
      avgOrderValue: week.transactions > 0 ? week.revenue / week.transactions : 0,
      activeDays: week.days.size,
      days: Array.from(week.days)
    })).sort((a, b) => a.weekStart.localeCompare(b.weekStart));

    // Analyze monthly trends (if period is long enough)
    const monthlyData = new Map();
    if (period === '1y' || period === '90d') {
      transactions.forEach((tx: any) => {
        const date = new Date(tx.createdAt);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData.has(monthKey)) {
          monthlyData.set(monthKey, {
            month: monthKey,
            revenue: 0,
            transactions: 0,
            days: new Set()
          });
        }
        const monthData = monthlyData.get(monthKey);
        monthData.revenue += tx.merchantAmount;
        monthData.transactions += 1;
        monthData.days.add(date.toISOString().split('T')[0]);
      });
    }

    const processedMonthlyData = Array.from(monthlyData.values()).map(month => ({
      ...month,
      avgOrderValue: month.transactions > 0 ? month.revenue / month.transactions : 0,
      activeDays: month.days.size,
      days: Array.from(month.days)
    })).sort((a, b) => a.month.localeCompare(b.month));

    // Find peak times and trends
    const peakHour = hourlyData.reduce((max, hour) => hour.revenue > max.revenue ? hour : max, hourlyData[0] || { hour: 0, revenue: 0 });
    const peakDay = processedDailyData.reduce((max, day) => day.revenue > max.revenue ? day : processedDailyData[0] || { date: '', revenue: 0 }, processedDailyData[0] || { date: '', revenue: 0 });
    
    // Calculate growth trends
    const firstHalf = processedDailyData.slice(0, Math.floor(processedDailyData.length / 2));
    const secondHalf = processedDailyData.slice(Math.floor(processedDailyData.length / 2));
    
    const firstHalfAvg = firstHalf.length > 0 ? firstHalf.reduce((sum, day) => sum + day.revenue, 0) / firstHalf.length : 0;
    const secondHalfAvg = secondHalf.length > 0 ? secondHalf.reduce((sum, day) => sum + day.revenue, 0) / secondHalf.length : 0;
    
    const growthRate = firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;

    // Analyze product trends
    const productTrends = new Map();
    transactions.forEach((tx: any) => {
      const productName = tx.product?.name || 'Direct Payment';
      const date = new Date(tx.createdAt).toISOString().split('T')[0];
      
      if (!productTrends.has(productName)) {
        productTrends.set(productName, {
          name: productName,
          totalRevenue: 0,
          totalTransactions: 0,
          dailySales: new Map()
        });
      }
      const product = productTrends.get(productName);
      product.totalRevenue += tx.merchantAmount;
      product.totalTransactions += 1;
      
      if (!product.dailySales.has(date)) {
        product.dailySales.set(date, { revenue: 0, transactions: 0 });
      }
      const daySales = product.dailySales.get(date);
      daySales.revenue += tx.merchantAmount;
      daySales.transactions += 1;
    });

    const processedProductTrends = Array.from(productTrends.values()).map(product => ({
      name: product.name,
      totalRevenue: product.totalRevenue,
      totalTransactions: product.totalTransactions,
      avgOrderValue: product.totalTransactions > 0 ? product.totalRevenue / product.totalTransactions : 0,
      dailySales: Array.from(product.dailySales.entries()).map(([date, sales]) => ({
        date,
        revenue: sales.revenue,
        transactions: sales.transactions
      })).sort((a, b) => a.date.localeCompare(b.date))
    })).sort((a, b) => b.totalRevenue - a.totalRevenue);

    const trends = {
      period,
      summary: {
        totalRevenue: transactions.reduce((sum: number, tx: any) => sum + tx.merchantAmount, 0),
        totalTransactions: transactions.length,
        avgOrderValue: transactions.length > 0 ? transactions.reduce((sum: number, tx: any) => sum + tx.merchantAmount, 0) / transactions.length : 0,
        growthRate,
        peakHour: peakHour.hour,
        peakHourRevenue: peakHour.revenue,
        peakDay: peakDay.date,
        peakDayRevenue: peakDay.revenue
      },
      hourlyTrends: hourlyData,
      dailyTrends: processedDailyData,
      weeklyTrends: processedWeeklyData,
      monthlyTrends: processedMonthlyData,
      productTrends: processedProductTrends.slice(0, 10), // Top 10 products
      insights: {
        bestPerformingHour: peakHour,
        bestPerformingDay: peakDay,
        growthTrend: growthRate > 0 ? 'increasing' : growthRate < 0 ? 'decreasing' : 'stable',
        busiestDayOfWeek: getBusiestDayOfWeek(transactions),
        seasonalPattern: getSeasonalPattern(processedDailyData)
      }
    };

    return NextResponse.json(trends);
  } catch (error) {
    console.error('Error fetching trends:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function getBusiestDayOfWeek(transactions: any[]) {
  const dayStats = Array.from({ length: 7 }, (_, day) => ({
    day,
    dayName: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day],
    revenue: 0,
    transactions: 0
  }));

  transactions.forEach((tx: any) => {
    const day = new Date(tx.createdAt).getDay();
    dayStats[day].revenue += tx.merchantAmount;
    dayStats[day].transactions += 1;
  });

  return dayStats.reduce((max, day) => day.revenue > max.revenue ? day : max, dayStats[0]);
}

function getSeasonalPattern(dailyData: any[]) {
  if (dailyData.length < 7) return 'insufficient_data';
  
  // Simple pattern detection
  const recentWeek = dailyData.slice(-7);
  const previousWeek = dailyData.slice(-14, -7);
  
  if (recentWeek.length === 0 || previousWeek.length === 0) return 'insufficient_data';
  
  const recentAvg = recentWeek.reduce((sum, day) => sum + day.revenue, 0) / recentWeek.length;
  const previousAvg = previousWeek.reduce((sum, day) => sum + day.revenue, 0) / previousWeek.length;
  
  const change = ((recentAvg - previousAvg) / previousAvg) * 100;
  
  if (change > 10) return 'growing';
  if (change < -10) return 'declining';
  return 'stable';
}
