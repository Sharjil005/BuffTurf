import { useEffect, useState, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import * as notificationApi from '../services/api/notification';
import type { AppNotification } from '../services/api/notification';
import { NotificationContext } from './notification-context';

const POLL_INTERVAL = 30_000;

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const userId = user?.id;
  const inFlight = useRef(false);

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const [list, count] = await Promise.all([
        notificationApi.getMyNotifications(),
        notificationApi.getUnreadCount(),
      ]);
      setNotifications(list);
      setUnreadCount(count);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications();

    // Pause polling while the tab is hidden to save requests/battery.
    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible' || inFlight.current) return;
      inFlight.current = true;
      notificationApi
        .getUnreadCount()
        .then(setUnreadCount)
        .catch(() => {})
        .finally(() => {
          inFlight.current = false;
        });
    }, POLL_INTERVAL);

    function handleVisibility() {
      if (document.visibilityState === 'visible') void fetchNotifications();
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [userId, fetchNotifications]);

  const markRead = useCallback(async (id: number) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  }, []);

  const removeNotification = useCallback(async (id: number) => {
    try {
      await notificationApi.deleteNotification(id);
      setNotifications((prev) => {
        const target = prev.find((n) => n.id === id);
        if (target && !target.isRead) setUnreadCount((count) => Math.max(0, count - 1));
        return prev.filter((n) => n.id !== id);
      });
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      fetchNotifications,
      markRead,
      markAllRead,
      removeNotification,
    }),
    [notifications, unreadCount, loading, fetchNotifications, markRead, markAllRead, removeNotification]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
