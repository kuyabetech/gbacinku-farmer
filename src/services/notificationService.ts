import { Platform } from 'react-native';
import { db } from '../firebaseConfig';
import { collection, addDoc } from 'firebase/firestore';

interface Notification {
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
}

export const sendNotification = async (notification: Omit<Notification, 'read'>) => {
  try {
    await addDoc(collection(db, 'notifications'), {
      ...notification,
      read: false,
      createdAt: new Date(),
      platform: Platform.OS,
    });
  } catch (error) {
    console.error('Error sending notification:', error);
  }
};

export const markNotificationAsRead = async (notificationId: string) => {
  // Implementation for marking notifications as read
};

export const getUnreadNotifications = async (userId: string) => {
  // Implementation for fetching unread notifications
};
