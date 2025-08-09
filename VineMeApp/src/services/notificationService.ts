import { supabase } from '../config/supabase';
import { SupabaseService } from './supabaseService';
import { AppNotification } from '../types';

class NotificationService extends SupabaseService {
  // Create a friend request notification
  async createFriendRequestNotification(
    recipientId: string,
    requesterId: string,
    requesterName: string,
    friendshipId: string
  ): Promise<AppNotification> {
    try {
      return await this.withRetry(async () => {
        const notification: Omit<AppNotification, 'id'> = {
          type: 'friend_request',
          title: 'New Friend Request',
          message: `${requesterName} sent you a friend request`,
          data: {
            friendship_id: friendshipId,
            requester_id: requesterId,
            requester_name: requesterName,
          },
          read: false,
          created_at: new Date().toISOString(),
        };

        // In a real app, this would be stored in a notifications table
        // For now, we'll return the notification object for in-app use
        return {
          id: `notification-${Date.now()}`,
          ...notification,
        };
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Create a friend request accepted notification
  async createFriendRequestAcceptedNotification(
    recipientId: string,
    accepterId: string,
    accepterName: string
  ): Promise<AppNotification> {
    try {
      return await this.withRetry(async () => {
        const notification: Omit<AppNotification, 'id'> = {
          type: 'friend_request',
          title: 'Friend Request Accepted',
          message: `${accepterName} accepted your friend request`,
          data: {
            accepter_id: accepterId,
            accepter_name: accepterName,
          },
          read: false,
          created_at: new Date().toISOString(),
        };

        return {
          id: `notification-${Date.now()}`,
          ...notification,
        };
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get pending friend request count for badge display
  async getPendingFriendRequestCount(userId: string): Promise<number> {
    try {
      return await this.withRetry(async () => {
        const { count, error } = await supabase
          .from('friendships')
          .select('*', { count: 'exact', head: true })
          .eq('addressee_id', userId)
          .eq('status', 'pending');

        if (error) {
          throw error;
        }

        return count || 0;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Subscribe to real-time friendship changes
  subscribeToFriendshipChanges(
    userId: string,
    onFriendRequestReceived: (notification: AppNotification) => void,
    onFriendRequestAccepted: (notification: AppNotification) => void
  ) {
    // Subscribe to new friend requests where user is the addressee
    const friendRequestSubscription = supabase
      .channel('friend_requests')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'friendships',
          filter: `addressee_id=eq.${userId}`,
        },
        async (payload) => {
          if (payload.new.status === 'pending') {
            try {
              // Get requester information
              const { data: requester } = await supabase
                .from('users')
                .select('name')
                .eq('id', payload.new.requester_id)
                .single();

              if (requester) {
                const notification = await this.createFriendRequestNotification(
                  userId,
                  payload.new.requester_id,
                  requester.name,
                  payload.new.id
                );
                onFriendRequestReceived(notification);
              }
            } catch (error) {
              console.error('Error handling friend request notification:', error);
            }
          }
        }
      )
      .subscribe();

    // Subscribe to friend request status updates where user is the requester
    const statusUpdateSubscription = supabase
      .channel('friendship_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'friendships',
          filter: `requester_id=eq.${userId}`,
        },
        async (payload) => {
          if (payload.new.status === 'accepted' && payload.old.status === 'pending') {
            try {
              // Get accepter information
              const { data: accepter } = await supabase
                .from('users')
                .select('name')
                .eq('id', payload.new.addressee_id)
                .single();

              if (accepter) {
                const notification = await this.createFriendRequestAcceptedNotification(
                  userId,
                  payload.new.addressee_id,
                  accepter.name
                );
                onFriendRequestAccepted(notification);
              }
            } catch (error) {
              console.error('Error handling friend request accepted notification:', error);
            }
          }
        }
      )
      .subscribe();

    // Return cleanup function
    return () => {
      friendRequestSubscription.unsubscribe();
      statusUpdateSubscription.unsubscribe();
    };
  }
}

// Export singleton instance
export const notificationService = new NotificationService();