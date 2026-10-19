import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';

export async function createNotification(userId: number, type: string, message: string) {
  return prisma.notification.create({
    data: {
      userId,
      type,
      message,
    },
  });
}

/**
 * Fire-and-forget notification. Notifications are a side effect of the main
 * operation, so they must not add latency to (or fail) the user's request.
 */
export function notify(userId: number, type: string, message: string): void {
  createNotification(userId, type, message).catch((err) => {
    console.error(`[notification] failed to deliver ${type} to user ${userId}`, err);
  });
}

export async function getUserNotifications(userId: number, limit = 30) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function getUnreadNotificationCount(userId: number) {
  return prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });
}

export async function markNotificationAsRead(notificationId: number, userId: number) {
  // Scoped update: avoids the read-then-write round trip and leaks nothing.
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true },
  });

  if (result.count === 0) {
    throw new ApiError(404, 'Notification not found');
  }

  return prisma.notification.findUnique({ where: { id: notificationId } });
}

export async function markAllNotificationsAsRead(userId: number) {
  return prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: { isRead: true },
  });
}

export async function deleteNotification(notificationId: number, userId: number) {
  const result = await prisma.notification.deleteMany({
    where: { id: notificationId, userId },
  });

  if (result.count === 0) {
    throw new ApiError(404, 'Notification not found');
  }
}
