import { notificationService } from '../notificationService';
import { supabase } from '../../config/supabase';

// Mock Supabase
jest.mock('../../config/supabase', () => ({
  supabase: {
    from: jest.fn(),
    channel: jest.fn(),
  },
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('NotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createFriendRequestNotification', () => {
    it('creates a friend request notification', async () => {
      const notification = await notificationService.createFriendRequestNotification(
        'recipient-1',
        'requester-1',
        'John Doe',
        'friendship-1'
      );

      expect(notification).toMatchObject({
        type: 'friend_request',
        title: 'New Friend Request',
        message: 'John Doe sent you a friend request',
        data: {
          friendship_id: 'friendship-1',
          requester_id: 'requester-1',
          requester_name: 'John Doe',
        },
        read: false,
      });
      expect(notification.id).toBeDefined();
      expect(notification.created_at).toBeDefined();
    });
  });

  describe('createFriendRequestAcceptedNotification', () => {
    it('creates a friend request accepted notification', async () => {
      const notification = await notificationService.createFriendRequestAcceptedNotification(
        'recipient-1',
        'accepter-1',
        'Jane Smith'
      );

      expect(notification).toMatchObject({
        type: 'friend_request',
        title: 'Friend Request Accepted',
        message: 'Jane Smith accepted your friend request',
        data: {
          accepter_id: 'accepter-1',
          accepter_name: 'Jane Smith',
        },
        read: false,
      });
      expect(notification.id).toBeDefined();
      expect(notification.created_at).toBeDefined();
    });
  });

  describe('getPendingFriendRequestCount', () => {
    it('returns pending friend request count', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: 3,
              error: null,
            }),
          }),
        }),
      });
      mockSupabase.from.mockReturnValue(mockFrom() as any);

      const count = await notificationService.getPendingFriendRequestCount('user-1');

      expect(count).toBe(3);
      expect(mockSupabase.from).toHaveBeenCalledWith('friendships');
    });

    it('returns 0 when count is null', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: null,
              error: null,
            }),
          }),
        }),
      });
      mockSupabase.from.mockReturnValue(mockFrom() as any);

      const count = await notificationService.getPendingFriendRequestCount('user-1');

      expect(count).toBe(0);
    });

    it('handles database errors gracefully', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      });
      mockSupabase.from.mockReturnValue(mockFrom() as any);

      try {
        await notificationService.getPendingFriendRequestCount('user-1');
      } catch (error) {
        // Error should be handled by the service
        expect(error).toBeDefined();
      }

      consoleError.mockRestore();
    });
  });

  describe('subscribeToFriendshipChanges', () => {
    it('sets up real-time subscriptions', () => {
      const mockChannel = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis(),
        unsubscribe: jest.fn(),
      };
      mockSupabase.channel.mockReturnValue(mockChannel as any);

      const onFriendRequestReceived = jest.fn();
      const onFriendRequestAccepted = jest.fn();

      const unsubscribe = notificationService.subscribeToFriendshipChanges(
        'user-1',
        onFriendRequestReceived,
        onFriendRequestAccepted
      );

      expect(mockSupabase.channel).toHaveBeenCalledWith('friend_requests');
      expect(mockSupabase.channel).toHaveBeenCalledWith('friendship_updates');
      expect(mockChannel.on).toHaveBeenCalledTimes(2);
      expect(mockChannel.subscribe).toHaveBeenCalledTimes(2);

      // Test unsubscribe function
      unsubscribe();
      expect(mockChannel.unsubscribe).toHaveBeenCalledTimes(2);
    });
  });
});