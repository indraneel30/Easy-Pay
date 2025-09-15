import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { prisma } from '../../../../../../../packages/db/client';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');
    const format = searchParams.get('format') || 'csv'; // csv or pdf
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const type = searchParams.get('type') || 'transactions'; // transactions, products, analytics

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

    // Set date range (inclusive of whole days)
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: last 30 days
    const end = endDate ? new Date(endDate) : new Date();
    // Normalize to whole-day boundaries to avoid missing same-day data
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    let data: any = {};
    let filename = '';

    switch (type) {
      case 'transactions':
        const transactions = await (prisma as any).merchantTransaction.findMany({
          where: {
            merchantId: merchant.id,
            createdAt: {
              gte: start,
              lte: end
            }
          },
          include: {
            customer: {
              select: { phone: true, name: true, email: true }
            },
            product: {
              select: { name: true, price: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        });

        data = {
          type: 'transactions',
          merchant: {
            businessName: merchant.businessName,
            phone: merchant.phone,
            email: merchant.email
          },
          period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
          },
          transactions: transactions.map((tx: any) => ({
            id: tx.id,
            date: tx.createdAt.toISOString().split('T')[0],
            time: tx.createdAt.toTimeString().split(' ')[0],
            customerName: tx.customer.name || 'Unknown',
            customerPhone: tx.customer.phone,
            customerEmail: tx.customer.email || '',
            productName: tx.product?.name || 'Direct Payment',
            productPrice: tx.product?.price || 0,
            transactionAmount: tx.amount,
            platformFee: tx.platformFee,
            merchantAmount: tx.merchantAmount,
            status: tx.status,
            paymentMethod: tx.paymentMethod
          }))
        };
        filename = `transactions_${merchant.businessName}_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}`;
        break;

      case 'products':
        const products = await (prisma as any).product.findMany({
          where: {
            merchantId: merchant.id
          },
          include: {
            _count: {
              select: { transactions: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        });

        // Get revenue for each product
        const productStats = await Promise.all(
          products.map(async (product: any) => {
            const stats = await (prisma as any).merchantTransaction.aggregate({
              where: {
                productId: product.id,
                status: 'completed',
                createdAt: {
                  gte: start,
                  lte: end
                }
              },
              _sum: {
                amount: true,
                merchantAmount: true,
                platformFee: true
              },
              _count: true
            });

            return {
              id: product.id,
              name: product.name,
              description: product.description || '',
              price: product.price,
              category: product.category || '',
              isActive: product.isActive,
              createdAt: product.createdAt.toISOString().split('T')[0],
              totalTransactions: stats._count || 0,
              totalRevenue: stats._sum.merchantAmount || 0,
              totalAmount: stats._sum.amount || 0,
              totalFees: stats._sum.platformFee || 0
            };
          })
        );

        data = {
          type: 'products',
          merchant: {
            businessName: merchant.businessName,
            phone: merchant.phone,
            email: merchant.email
          },
          period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
          },
          products: productStats
        };
        filename = `products_${merchant.businessName}_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}`;
        break;

      case 'analytics':
        const analyticsData = await (prisma as any).merchantTransaction.aggregate({
          where: {
            merchantId: merchant.id,
            status: 'completed',
            createdAt: {
              gte: start,
              lte: end
            }
          },
          _sum: {
            amount: true,
            merchantAmount: true,
            platformFee: true
          },
          _count: true
        });

        const customerCount = await (prisma as any).merchantTransaction.groupBy({
          by: ['customerId'],
          where: {
            merchantId: merchant.id,
            status: 'completed',
            createdAt: {
              gte: start,
              lte: end
            }
          }
        });

        data = {
          type: 'analytics',
          merchant: {
            businessName: merchant.businessName,
            phone: merchant.phone,
            email: merchant.email
          },
          period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
          },
          summary: {
            totalTransactions: analyticsData._count || 0,
            totalRevenue: analyticsData._sum.merchantAmount || 0,
            totalAmount: analyticsData._sum.amount || 0,
            totalFees: analyticsData._sum.platformFee || 0,
            uniqueCustomers: customerCount.length,
            averageOrderValue: analyticsData._count > 0 ? (analyticsData._sum.merchantAmount || 0) / analyticsData._count : 0
          }
        };
        filename = `analytics_${merchant.businessName}_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}`;
        break;

      default:
        return NextResponse.json({ error: 'Invalid export type' }, { status: 400 });
    }

    if (format === 'csv') {
      return generateCSV(data, filename);
    } else if (format === 'pdf') {
      return await generatePDF(data, filename);
    } else {
      return NextResponse.json({ error: 'Invalid format' }, { status: 400 });
    }

  } catch (error) {
    console.error('Error generating export:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function generateCSV(data: any, filename: string) {
  let csv = '';
  
  // Add header information
  csv += `Business Report - ${data.merchant.businessName}\n`;
  csv += `Period: ${data.period.start} to ${data.period.end}\n`;
  csv += `Generated: ${new Date().toISOString().split('T')[0]}\n\n`;

  if (data.type === 'transactions') {
    // CSV headers
    csv += 'Transaction ID,Date,Time,Customer Name,Customer Phone,Customer Email,Product,Product Price,Transaction Amount,Platform Fee,Merchant Amount,Status,Payment Method\n';
    
    // CSV data
    data.transactions.forEach((tx: any) => {
      csv += `"${tx.id}","${tx.date}","${tx.time}","${tx.customerName}","${tx.customerPhone}","${tx.customerEmail}","${tx.productName}","${tx.productPrice}","${tx.transactionAmount}","${tx.platformFee}","${tx.merchantAmount}","${tx.status}","${tx.paymentMethod}"\n`;
    });
  } else if (data.type === 'products') {
    csv += 'Product ID,Name,Description,Price,Category,Status,Created Date,Total Transactions,Total Revenue,Total Amount,Total Fees\n';
    
    data.products.forEach((product: any) => {
      csv += `"${product.id}","${product.name}","${product.description}","${product.price}","${product.category}","${product.isActive ? 'Active' : 'Inactive'}","${product.createdAt}","${product.totalTransactions}","${product.totalRevenue}","${product.totalAmount}","${product.totalFees}"\n`;
    });
  } else if (data.type === 'analytics') {
    csv += 'Metric,Value\n';
    csv += `Total Transactions,${data.summary.totalTransactions}\n`;
    csv += `Total Revenue,${data.summary.totalRevenue}\n`;
    csv += `Total Amount,${data.summary.totalAmount}\n`;
    csv += `Total Platform Fees,${data.summary.totalFees}\n`;
    csv += `Unique Customers,${data.summary.uniqueCustomers}\n`;
    csv += `Average Order Value,${data.summary.averageOrderValue.toFixed(2)}\n`;
  }

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${filename}.csv"`
    }
  });
}

async function generatePDF(data: any, filename: string) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const margin = 40;
  let y = 800;
  const line = (txt: string, size = 11, color = rgb(0, 0, 0)) => {
    page.drawText(String(txt), { x: margin, y, size, font, color });
    y -= size + 6;
  };

  const drawTableHeader = (headers: string[], widths: number[]) => {
    let x = margin;
    headers.forEach((h, i) => {
      page.drawText(h, { x, y, size: 10, font, color: rgb(0, 0, 0) });
      x += widths[i];
    });
    y -= 14;
    page.drawLine({ start: { x: margin, y }, end: { x: margin + widths.reduce((a, b) => a + b, 0), y }, thickness: 0.5, color: rgb(0.8, 0.8, 0.8) });
    y -= 6;
  };

  const drawTableRow = (cells: (string | number)[], widths: number[]) => {
    if (y < 60) {
      const newPage = pdfDoc.addPage([595.28, 841.89]);
      page.drawText(''); // finalize old page
      // switch to new page
      (page as any) = newPage;
      y = 800;
    }
    let x = margin;
    cells.forEach((c, i) => {
      const text = String(c ?? '');
      page.drawText(text.length > 42 ? text.slice(0, 39) + '...' : text, { x, y, size: 10, font });
      x += widths[i];
    });
    y -= 14;
  };

  const formatMoney = (value: number) => `INR ${Number(value || 0).toFixed(2)}`;

  // Header
  line(`Business Report - ${data.merchant.businessName}`, 18);
  line(`Period: ${data.period.start} to ${data.period.end}`, 11, rgb(0.33, 0.33, 0.33));
  line(`Generated: ${new Date().toISOString().split('T')[0]}`, 11, rgb(0.33, 0.33, 0.33));
  y -= 6;

  if (data.type === 'transactions') {
    line('Transaction Report', 14);
    y -= 2;
    const tWidths = [70, 120, 120, 70, 70, 60];
    drawTableHeader(['Date', 'Customer', 'Product', 'Amount', 'You Get', 'Status'], tWidths);
    data.transactions.forEach((tx: any) => {
      drawTableRow([
        tx.date,
        tx.customerName || '-',
        tx.productName || '-',
        formatMoney(tx.transactionAmount),
        formatMoney(tx.merchantAmount),
        tx.status
      ], tWidths);
    });
  } else if (data.type === 'products') {
    line('Products Report', 14);
    y -= 2;
    const pWidths = [160, 90, 70, 70, 90];
    drawTableHeader(['Product', 'Category', 'Price', 'Tx', 'Revenue'], pWidths);
    data.products.forEach((p: any) => {
      drawTableRow([
        p.name,
        p.category || '-',
        formatMoney(p.price),
        String(p.totalTransactions || 0),
        formatMoney(p.totalRevenue)
      ], pWidths);
    });
  } else if (data.type === 'analytics') {
    line('Analytics Summary', 14);
    y -= 2;
    const rows = [
      [`Total Transactions`, String(data.summary.totalTransactions || 0)],
      [`Total Revenue`, `${formatMoney(data.summary.totalRevenue)}`],
      [`Total Amount`, `${formatMoney(data.summary.totalAmount)}`],
      [`Platform Fees`, `${formatMoney(data.summary.totalFees)}`],
      [`Unique Customers`, String(data.summary.uniqueCustomers || 0)],
      [`Average Order Value`, `${formatMoney(data.summary.averageOrderValue)}`],
    ];
    rows.forEach(([k, v]) => line(`${k}: ${v}`));
  }

  const buffer = await pdfDoc.save();
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}.pdf"`
    }
  });
}
