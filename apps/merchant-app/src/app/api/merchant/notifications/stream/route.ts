import { NextRequest } from 'next/server';
import { prisma } from '../../../../../../../../packages/db/client';
import { redis } from '../../../../../lib/redis';

const memoryNotifications = new Map<string, any[]>();

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const phone = searchParams.get('phone');

  if (!phone) {
    return new Response('Phone number is required', { status: 400 });
  }

  // Find merchant by phone
  const merchant = await (prisma as any).merchant.findUnique({
    where: { phone }
  });

  if (!merchant) {
    return new Response('Merchant not found', { status: 404 });
  }

  // Create a readable stream for SSE
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection message
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'connected' })}\n\n`));

      // Function to send notifications update
      const sendUpdate = async () => {
        try {
          let merchantNotifications: any[] = [];
          
          if (redis) {
            const redisKey = `merchant:notifications:${merchant.id}`;
            const rawNotifications = await redis.lrange(redisKey, 0, 49) as any[];
            merchantNotifications = rawNotifications.map((s: any) => 
              typeof s === 'string' ? JSON.parse(s) : s
            );
          } else {
            merchantNotifications = memoryNotifications.get(merchant.id) || [];
          }

          const unreadCount = merchantNotifications.filter(n => !n.read).length;
          
          const data = {
            type: 'notifications',
            notifications: merchantNotifications,
            unreadCount
          };

          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch (error) {
          console.error('Error sending SSE update:', error);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', message: 'Failed to fetch notifications' })}\n\n`));
        }
      };

      // Send initial notifications
      sendUpdate();

      // Poll for updates every 5 seconds (more frequent than the old 30s)
      const interval = setInterval(sendUpdate, 5000);

      // Cleanup function
      const cleanup = () => {
        clearInterval(interval);
        try {
          controller.close();
        } catch (error) {
          // Stream might already be closed
        }
      };

      // Handle client disconnect
      req.signal?.addEventListener('abort', cleanup);
      
      // Store cleanup function for potential manual cleanup
      (controller as any).cleanup = cleanup;
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    },
  });
}
