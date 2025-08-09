import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { notificationService } from '../services/notificationService';
import { AppNotification } from '../types';

interface FriendshipNotificationState {
  notifications: AppNotification[];
  pendingRequestCount: number;
  isLoading: boolean;
}

export const useFriendshipNotifications = () => {
  const { user } = useAuth();
  const [state, setState] = useState<FriendshipNotificationState>({
    notifications: [],
    pendingRequestCount: 0,
    isLoading: false,
  });

  // Load initial pending request count
  const loadPendingRequestCount = useCallback(async () => {
    if (!user?.id) return;

    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const count = await notificationService.getPendingFriendRequestCount(user.id);
      setState(prev => ({ 
        ...prev, 
        pendingRequestCount: count,
        isLoading: false 
      }));
    } catch (error) {
      console.error('Error loading pending request count:', error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [user?.id]);

  // Handle new friend request notification
  const handleFriendRequestReceived = useCallback((notification: AppNotification) => {
    setState(prev => ({
      ...prev,
      notifications: [notification, ...prev.notifications],
      pendingRequestCount: prev.pendingRequestCount + 1,
    }));

    // Show in-app notification
    Alert.alert(
      notification.title,
      notification.message,
      [
        { text: 'OK', style: 'default' },
        {
          text: 'View',
          style: 'default',
          onPress: () => {
            // This would navigate to the requests tab
            // Navigation logic would be handled by the consuming component
          },
        },
      ]
    );
  }, []);

  // Handle friend request accepted notification
  const handleFriendRequestAccepted = useCallback((notification: AppNotification) => {
    setState(prev => ({
      ...prev,
      notifications: [notification, ...prev.notifications],
    }));

    // Show success notification
    Alert.alert(notification.title, notification.message);
  }, []);

  // Update pending request count when requests are handled
  const updatePendingRequestCount = useCallback((delta: number) => {
    setState(prev => ({
      ...prev,
      pendingRequestCount: Math.max(0, prev.pendingRequestCount + delta),
    }));
  }, []);

  // Clear a specific notification
  const clearNotification = useCallback((notificationId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.filter(n => n.id !== notificationId),
    }));
  }, []);

  // Clear all notifications
  const clearAllNotifications = useCallback(() => {
    setState(prev => ({
      ...prev,
      notifications: [],
    }));
  }, []);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user?.id) return;

    loadPendingRequestCount();

    const unsubscribe = notificationService.subscribeToFriendshipChanges(
      user.id,
      handleFriendRequestReceived,
      handleFriendRequestAccepted
    );

    return unsubscribe;
  }, [user?.id, loadPendingRequestCount, handleFriendRequestReceived, handleFriendRequestAccepted]);

  return {
    notifications: state.notifications,
    pendingRequestCount: state.pendingRequestCount,
    isLoading: state.isLoading,
    updatePendingRequestCount,
    clearNotification,
    clearAllNotifications,
    refreshPendingCount: loadPendingRequestCount,
  };
};