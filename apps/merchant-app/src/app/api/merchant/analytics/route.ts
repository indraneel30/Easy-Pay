import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');
    const period = searchParams.get('period') || '7d'; // 7d, 30d, 90d, 1y

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Find merchant by phone
    const merchant = await (prisma as any).merchant.findUnique({
      where: { phone },
      include: { wallet: true }
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Calculate date range based on period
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
        startDate.setDate(now.getDate() - 7);
    }

    // Get detailed analytics data
    const [
      dailyRevenue,
      productPerformance,
      customerInsights,
      hourlyStats,
      comparisonData
    ] = await Promise.all([
      // Daily revenue for charts
      (prisma as any).merchantTransaction.groupBy({
        by: ['createdAt'],
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: { gte: startDate }
        },
        _sum: {
          merchantAmount: true,
          amount: true,
          platformFee: true
        },
        _count: true,
        orderBy: { createdAt: 'asc' }
      }),

      // Product performance
      (prisma as any).merchantTransaction.groupBy({
        by: ['productId'],
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: { gte: startDate }
        },
        _sum: {
          merchantAmount: true,
          amount: true
        },
        _count: true
      }),

      // Customer insights
      (prisma as any).merchantTransaction.groupBy({
        by: ['customerId'],
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: { gte: startDate }
        },
        _sum: {
          merchantAmount: true,
          amount: true
        },
        _count: true
      }),

      // Hourly statistics
      (prisma as any).merchantTransaction.findMany({
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: { gte: startDate }
        },
        select: {
          createdAt: true,
          merchantAmount: true
        }
      }),

      // Comparison with previous period
      (prisma as any).merchantTransaction.aggregate({
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: { 
            gte: new Date(startDate.getTime() - (now.getTime() - startDate.getTime())),
            lt: startDate
          }
        },
        _sum: {
          merchantAmount: true,
          amount: true
        },
        _count: true
      })
    ]);

    // Get product details for product performance
    const productIds = productPerformance.map((p: any) => p.productId).filter(Boolean);
    const products = await (prisma as any).product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, price: true }
    });

    const productMap = products.reduce((acc: any, product: any) => {
      acc[product.id] = product;
      return acc;
    }, {});

    // Process hourly data
    const hourlyRevenue = Array.from({ length: 24 }, (_, hour) => {
      const hourTransactions = hourlyStats.filter((tx: any) => {
        const txHour = new Date(tx.createdAt).getHours();
        return txHour === hour;
      });
      
      return {
        hour: `${hour}:00`,
        revenue: hourTransactions.reduce((sum: number, tx: any) => sum + tx.merchantAmount, 0),
        transactions: hourTransactions.length
      };
    });

    // Process daily revenue data
    const processedDailyRevenue = dailyRevenue.map((day: any) => ({
      date: new Date(day.createdAt).toISOString().split('T')[0],
      revenue: day._sum.merchantAmount || 0,
      transactions: day._count || 0,
      totalAmount: day._sum.amount || 0,
      platformFee: day._sum.platformFee || 0
    }));

    // Process product performance
    const processedProductPerformance = productPerformance.map((product: any) => ({
      productId: product.productId,
      productName: productMap[product.productId]?.name || 'Direct Payment',
      revenue: product._sum.merchantAmount || 0,
      transactions: product._count || 0,
      totalAmount: product._sum.amount || 0
    })).sort((a: any, b: any) => b.revenue - a.revenue);

    // Calculate growth metrics
    const currentPeriodRevenue = dailyRevenue.reduce((sum: number, day: any) => sum + (day._sum.merchantAmount || 0), 0);
    const previousPeriodRevenue = comparisonData._sum.merchantAmount || 0;
    const revenueGrowth = previousPeriodRevenue > 0 
      ? ((currentPeriodRevenue - previousPeriodRevenue) / previousPeriodRevenue) * 100 
      : 0;

    const currentPeriodTransactions = dailyRevenue.reduce((sum: number, day: any) => sum + (day._count || 0), 0);
    const previousPeriodTransactions = comparisonData._count || 0;
    const transactionGrowth = previousPeriodTransactions > 0 
      ? ((currentPeriodTransactions - previousPeriodTransactions) / previousPeriodTransactions) * 100 
      : 0;

    // Customer insights
    const totalCustomers = customerInsights.length;
    const repeatCustomers = customerInsights.filter((c: any) => c._count > 1).length;
    const avgOrderValue = currentPeriodTransactions > 0 ? currentPeriodRevenue / currentPeriodTransactions : 0;

    const analytics = {
      period,
      summary: {
        totalRevenue: currentPeriodRevenue,
        totalTransactions: currentPeriodTransactions,
        revenueGrowth,
        transactionGrowth,
        avgOrderValue,
        totalCustomers,
        repeatCustomers,
        repeatCustomerRate: totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0
      },
      charts: {
        dailyRevenue: processedDailyRevenue,
        hourlyRevenue,
        productPerformance: processedProductPerformance.slice(0, 10) // Top 10 products
      },
      insights: {
        bestSellingProduct: processedProductPerformance[0] || null,
        peakHour: hourlyRevenue.reduce((max: any, hour: any) => 
          hour.revenue > max.revenue ? hour : max, hourlyRevenue[0] || { hour: '0:00', revenue: 0 }),
        totalPlatformFees: dailyRevenue.reduce((sum: number, day: any) => sum + (day._sum.platformFee || 0), 0)
      }
    };

    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
