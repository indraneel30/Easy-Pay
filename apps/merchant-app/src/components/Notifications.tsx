"use client";
import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface Notification {
  id: string;
  type: 'payment' | 'product' | 'system' | 'alert';
  title: string;
  message: string;
  data: any;
  read: boolean;
  createdAt: string;
  uniqueKey?: string;
}

interface NotificationsProps {
  merchantId: string;
}

export default function Notifications({ merchantId }: NotificationsProps) {
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [displayedCount, setDisplayedCount] = useState(9); // Show first 9 notifications
  const [showBadgeAnimation, setShowBadgeAnimation] = useState(false);

  useEffect(() => {
    if (merchantId && session?.user) {
      const phone = (session.user as any).phone;
      if (!phone) return;

      // Use Server-Sent Events for real-time updates
      const eventSource = new EventSource(`/api/merchant/notifications/stream?phone=${phone}`);
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'notifications') {
            // Sort notifications by creation date (newest first) and ensure unique keys
            const sortedNotifications = (data.notifications || [])
              .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((notification: any, index: number) => ({
                ...notification,
                uniqueKey: `${notification.id}-${index}` // Ensure unique keys
              }));
            
            const newUnreadCount = data.unreadCount || 0;
            const previousUnreadCount = unreadCount;
            
            setNotifications(sortedNotifications);
            setUnreadCount(newUnreadCount);
            
            // Trigger animation if new notifications arrived
            if (newUnreadCount > previousUnreadCount) {
              setShowBadgeAnimation(true);
              setTimeout(() => setShowBadgeAnimation(false), 1000);
              
              // Play notification sound (optional)
              try {
                const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBS13yO/eizEIHWq+8+OWT');
                audio.volume = 0.3;
                audio.play().catch(() => {
                  // Ignore audio play errors (user might have disabled audio)
                });
              } catch (error) {
                // Ignore audio errors
              }
            }
          } else if (data.type === 'error') {
            console.error('SSE Error:', data.message);
          }
        } catch (error) {
          console.error('Error parsing SSE data:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        // Fallback to polling if SSE fails
        const fallbackInterval = setInterval(fetchNotifications, 10000);
        return () => clearInterval(fallbackInterval);
      };

      return () => {
        eventSource.close();
      };
    }
  }, [merchantId, session]);

  const fetchNotifications = async () => {
    if (!session?.user) return;
    const phone = (session.user as any).phone;
    try {
      const url = `/api/merchant/notifications?phone=${phone}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    setLoading(true);
    try {
      // Get merchant ID from session or use the prop
      const currentMerchantId = (session?.user as any)?.id || merchantId;
      console.log('🔔 Marking as read - merchantId:', currentMerchantId, 'notificationId:', notificationId);
      
      const res = await fetch('/api/merchant/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: currentMerchantId,
          phone: (session?.user as any)?.phone,
          notificationId,
          read: true
        })
      });
      
      if (res.ok) {
        setNotifications(prev => 
          prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
    setLoading(false);
  };

  const markAllAsRead = async () => {
    setLoading(true);
    try {
      // Get merchant ID from session or use the prop
      const currentMerchantId = (session?.user as any)?.id || merchantId;
      console.log('🔔 Marking all as read - merchantId:', currentMerchantId);
      
      const unreadNotifications = notifications.filter(n => !n.read);
      await Promise.all(
        unreadNotifications.map(n => 
          fetch('/api/merchant/notifications', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              merchantId: currentMerchantId,
              phone: (session?.user as any)?.phone,
              notificationId: n.id,
              read: true
            })
          })
        )
      );
      
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    }
    setLoading(false);
  };

  const showMoreNotifications = () => {
    setDisplayedCount(prev => prev + 5);
  };

  const resetDisplayCount = () => {
    setDisplayedCount(9);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return '💰';
      case 'product':
        return '🛍️';
      case 'system':
        return '⚙️';
      case 'alert':
        return '⚠️';
      default:
        return '📢';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'payment':
        return 'text-green-600 bg-green-50';
      case 'product':
        return 'text-blue-600 bg-blue-50';
      case 'system':
        return 'text-gray-600 bg-gray-50';
      case 'alert':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            fetchNotifications(); // Fetch notifications when opening
            resetDisplayCount(); // Reset to show first 9 when opening
          }
        }}
        className={`relative p-2 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg transition-all duration-300 ${
          showBadgeAnimation ? 'text-blue-600' : ''
        }`}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4.828 7l2.586 2.586a2 2 0 002.828 0L12.828 7H4.828zM4.828 17l2.586-2.586a2 2 0 012.828 0L12.828 17H4.828z" />
        </svg>
        {unreadCount > 0 && (
          <span className={`absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold ${
            showBadgeAnimation ? 'animate-pulse scale-110' : ''
          } transition-all duration-300`}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={fetchNotifications}
                  className="text-sm text-gray-600 hover:text-gray-800"
                  title="Refresh notifications"
                >
                  🔄
                </button>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    disabled={loading}
                    className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No notifications yet
              </div>
            ) : (
              notifications.slice(0, displayedCount).map((notification) => (
                <div
                  key={notification.uniqueKey || notification.id}
                  className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                    !notification.read ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => !notification.read && markAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-full ${getNotificationColor(notification.type)}`}>
                      <span className="text-sm">{getNotificationIcon(notification.type)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`text-sm font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          
          {/* Show More Button */}
          {notifications.length > displayedCount && (
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              <button
                onClick={showMoreNotifications}
                className="w-full text-sm text-blue-600 hover:text-blue-800 font-medium py-2 px-3 rounded-md hover:bg-blue-50 transition-colors"
              >
                Show previous notifications ({notifications.length - displayedCount} more)
              </button>
            </div>
          )}
          
          {notifications.length > 0 && (
            <div className="p-4 border-t border-gray-200">
              <button
                onClick={() => setIsOpen(false)}
                className="w-full text-sm text-gray-600 hover:text-gray-800"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
