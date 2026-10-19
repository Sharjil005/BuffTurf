import { createContext } from 'react';
import type { AppNotification } from '../services/api/notification';

export interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
  removeNotification: (id: number) => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);
