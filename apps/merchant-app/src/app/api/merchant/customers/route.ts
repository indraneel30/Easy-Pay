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

    // Get customer analytics
    const [
      customerStats,
      topCustomers,
      customerSegments,
      customerLifetimeValue,
      repeatCustomerAnalysis
    ] = await Promise.all([
      // Overall customer statistics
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
        _count: true,
        _avg: {
          merchantAmount: true
        }
      }),

      // Top customers by revenue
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
        _count: true,
        orderBy: {
          _sum: {
            merchantAmount: 'desc'
          }
        },
        take: 10
      }),

      // Customer segments (new vs returning)
      (prisma as any).merchantTransaction.findMany({
        where: {
          merchantId: merchant.id,
          status: 'completed',
          createdAt: { gte: startDate }
        },
        include: {
          customer: {
            select: { phone: true, name: true, email: true }
          }
        },
        orderBy: { createdAt: 'asc' }
      }),

      // Customer lifetime value calculation
      (prisma as any).merchantTransaction.groupBy({
        by: ['customerId'],
        where: {
          merchantId: merchant.id,
          status: 'completed'
        },
        _sum: {
          merchantAmount: true,
          amount: true
        },
        _count: true,
        _min: {
          createdAt: true
        },
        _max: {
          createdAt: true
        }
      }),

      // Repeat customer analysis
      (prisma as any).merchantTransaction.groupBy({
        by: ['customerId'],
        where: {
          merchantId: merchant.id,
          status: 'completed'
        },
        _count: true,
        having: {
          customerId: {
            _count: {
              gt: 1
            }
          }
        }
      })
    ]);

    // Get customer details for top customers
    const topCustomerIds = topCustomers.map((c: any) => c.customerId);
    const customerDetails = await (prisma as any).user.findMany({
      where: { id: { in: topCustomerIds } },
      select: { id: true, phone: true, name: true, email: true }
    });

    const customerMap = customerDetails.reduce((acc: any, customer: any) => {
      acc[customer.id] = customer;
      return acc;
    }, {});

    // Process customer segments
    const customerFirstPurchase = new Map();
    const newCustomers = new Set();
    const returningCustomers = new Set();

    customerSegments.forEach((transaction: any) => {
      const customerId = transaction.customerId;
      if (!customerFirstPurchase.has(customerId)) {
        customerFirstPurchase.set(customerId, transaction.createdAt);
        newCustomers.add(customerId);
      } else {
        returningCustomers.add(customerId);
      }
    });

    // Calculate metrics
    const totalCustomers = customerStats.length;
    const newCustomerCount = newCustomers.size;
    const returningCustomerCount = returningCustomers.size;
    const repeatCustomerCount = repeatCustomerAnalysis.length;
    const repeatCustomerRate = totalCustomers > 0 ? (repeatCustomerCount / totalCustomers) * 100 : 0;

    // Process top customers with details
    const processedTopCustomers = topCustomers.map((customer: any) => ({
      customerId: customer.customerId,
      customerName: customerMap[customer.customerId]?.name || 'Unknown',
      customerPhone: customerMap[customer.customerId]?.phone || '',
      customerEmail: customerMap[customer.customerId]?.email || '',
      totalSpent: customer._sum.merchantAmount || 0,
      totalAmount: customer._sum.amount || 0,
      transactionCount: customer._count || 0,
      averageOrderValue: customer._count > 0 ? (customer._sum.merchantAmount || 0) / customer._count : 0
    }));

    // Process customer lifetime value
    const processedLifetimeValue = customerLifetimeValue.map((customer: any) => {
      const daysSinceFirstPurchase = Math.ceil(
        (now.getTime() - new Date(customer._min.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      );
      
      return {
        customerId: customer.customerId,
        totalSpent: customer._sum.merchantAmount || 0,
        totalAmount: customer._sum.amount || 0,
        transactionCount: customer._count || 0,
        firstPurchase: customer._min.createdAt,
        lastPurchase: customer._max.createdAt,
        daysSinceFirstPurchase,
        averageOrderValue: customer._count > 0 ? (customer._sum.merchantAmount || 0) / customer._count : 0,
        purchaseFrequency: daysSinceFirstPurchase > 0 ? customer._count / daysSinceFirstPurchase : 0
      };
    }).sort((a: any, b: any) => b.totalSpent - a.totalSpent);

    // Calculate average customer lifetime value
    const avgCustomerLifetimeValue = processedLifetimeValue.length > 0 
      ? processedLifetimeValue.reduce((sum: number, c: any) => sum + c.totalSpent, 0) / processedLifetimeValue.length 
      : 0;

    const customerInsights = {
      period,
      summary: {
        totalCustomers,
        newCustomers: newCustomerCount,
        returningCustomers: returningCustomerCount,
        repeatCustomers: repeatCustomerCount,
        repeatCustomerRate,
        avgCustomerLifetimeValue,
        totalRevenue: customerStats.reduce((sum: number, c: any) => sum + (c._sum.merchantAmount || 0), 0),
        totalTransactions: customerStats.reduce((sum: number, c: any) => sum + (c._count || 0), 0)
      },
      topCustomers: processedTopCustomers,
      customerLifetimeValue: processedLifetimeValue.slice(0, 20), // Top 20 customers
      segments: {
        newCustomers: newCustomerCount,
        returningCustomers: returningCustomerCount,
        repeatCustomers: repeatCustomerCount
      },
      insights: {
        bestCustomer: processedTopCustomers[0] || null,
        avgOrderValue: customerStats.length > 0 
          ? customerStats.reduce((sum: number, c: any) => sum + (c._avg.merchantAmount || 0), 0) / customerStats.length 
          : 0,
        customerRetentionRate: totalCustomers > 0 ? (returningCustomerCount / totalCustomers) * 100 : 0
      }
    };

    return NextResponse.json(customerInsights);
  } catch (error) {
    console.error('Error fetching customer insights:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
