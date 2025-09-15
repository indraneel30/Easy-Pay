import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../../../packages/db/client';
import { redis } from '../../../../lib/redis';
const memoryNotifications = new Map<string, any[]>();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');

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

    // Get notifications for this merchant (Redis list)
    let merchantNotifications: any[] = [];
    if (redis) {
      const redisKey = `merchant:notifications:${merchant.id}`;
      merchantNotifications = await redis.lrange(redisKey, 0, 49) as any[];
      merchantNotifications = merchantNotifications.map((s: any) => typeof s === 'string' ? JSON.parse(s) : s);
    } else {
      merchantNotifications = memoryNotifications.get(merchant.id) || [];
    }

    return NextResponse.json({ 
      notifications: merchantNotifications,
      unreadCount: merchantNotifications.filter(n => !n.read).length
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { merchantId, type, title, message, data } = await req.json();

    if (!merchantId || !type || !title || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const notification = {
      id: Date.now().toString(),
      merchantId,
      type, // 'payment', 'product', 'system', 'alert'
      title,
      message,
      data: data || {},
      read: false,
      createdAt: new Date().toISOString()
    };

    // Store in Redis list (latest first)
    if (redis) {
      await redis.lpush(`merchant:notifications:${merchantId}`, JSON.stringify(notification));
      await redis.ltrim(`merchant:notifications:${merchantId}`, 0, 49);
    } else {
      const list = memoryNotifications.get(merchantId) || [];
      list.unshift(notification);
      if (list.length > 50) list.splice(50);
      memoryNotifications.set(merchantId, list);
    }

    // TODO: In a production app, you'd broadcast this to connected SSE clients
    // For now, the SSE endpoint polls every 5 seconds which is fast enough
    
    return NextResponse.json({ success: true, notification });
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { merchantId, notificationId, read, phone } = await req.json();

    // Fallback: resolve merchantId from phone if not provided
    let resolvedMerchantId = merchantId as string | undefined;
    if (!resolvedMerchantId && phone) {
      const merchant = await (prisma as any).merchant.findUnique({ where: { phone } });
      if (merchant) {
        resolvedMerchantId = merchant.id;
      }
    }

    if (!resolvedMerchantId || !notificationId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (redis) {
      const redisKey = `merchant:notifications:${resolvedMerchantId}`;
      const list = await redis.lrange(redisKey, 0, 49) as string[];
      
      const updated = list.map((s) => {
        const n = typeof s === 'string' ? JSON.parse(s) : s as any;
        if (n.id === notificationId) n.read = read !== undefined ? read : true;
        return JSON.stringify(n);
      });
      
      if (updated.length) {
        await redis.del(redisKey);
        await redis.lpush(redisKey, ...updated);
      }
    } else {
      const list = memoryNotifications.get(resolvedMerchantId) || [];
      const found = list.find((n) => n.id === notificationId);
      if (found) found.read = read !== undefined ? read : true;
      memoryNotifications.set(resolvedMerchantId, list);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Helper function to create notifications (can be called from other APIs)
export async function createNotification(merchantId: string, type: string, title: string, message: string, data?: any) {
  const notification = {
    id: Date.now().toString(),
    merchantId,
    type,
    title,
    message,
    data: data || {},
    read: false,
    createdAt: new Date().toISOString()
  };
  if (redis) {
    await redis.lpush(`merchant:notifications:${merchantId}`, JSON.stringify(notification));
    await redis.ltrim(`merchant:notifications:${merchantId}`, 0, 49);
  } else {
    const list = memoryNotifications.get(merchantId) || [];
    list.unshift(notification);
    if (list.length > 50) list.splice(50);
    memoryNotifications.set(merchantId, list);
  }
  
  return notification;
}
