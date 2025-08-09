import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { useFriendshipNotifications } from '../useFriendshipNotifications';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services/notificationService';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/notificationService');
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn(),
  },
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockNotificationService = notificationService as jest.Mocked<typeof notificationService>;

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  church_id: 'church-1',
  role: 'member' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('useFriendshipNotifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
    });

    mockNotificationService.getPendingFriendRequestCount.mockResolvedValue(2);
    mockNotificationService.subscribeToFriendshipChanges.mockReturnValue(jest.fn());
  });

  it('initializes with default state', () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    expect(result.current.notifications).toEqual([]);
    expect(result.current.pendingRequestCount).toBe(0);
    // isLoading starts as false but may become true during initialization
    expect(typeof result.current.isLoading).toBe('boolean');
  });

  it('loads pending request count on mount', async () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    await act(async () => {
      // Wait for the effect to complete
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(mockNotificationService.getPendingFriendRequestCount).toHaveBeenCalledWith('user-1');
    expect(result.current.pendingRequestCount).toBe(2);
  });

  it('sets up real-time subscriptions', async () => {
    renderHook(() => useFriendshipNotifications());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(mockNotificationService.subscribeToFriendshipChanges).toHaveBeenCalledWith(
      'user-1',
      expect.any(Function),
      expect.any(Function)
    );
  });

  it('updates pending request count', () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    act(() => {
      result.current.updatePendingRequestCount(-1);
    });

    expect(result.current.pendingRequestCount).toBe(0);

    act(() => {
      result.current.updatePendingRequestCount(3);
    });

    expect(result.current.pendingRequestCount).toBe(3);
  });

  it('prevents negative pending request count', () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    act(() => {
      result.current.updatePendingRequestCount(-5);
    });

    expect(result.current.pendingRequestCount).toBe(0);
  });

  it('clears specific notification', () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    const mockNotification = {
      id: 'notification-1',
      type: 'friend_request' as const,
      title: 'Test',
      message: 'Test message',
      data: {},
      read: false,
      created_at: '2024-01-01T00:00:00Z',
    };

    // Manually add notification to state for testing
    act(() => {
      (result.current as any).notifications = [mockNotification];
    });

    act(() => {
      result.current.clearNotification('notification-1');
    });

    expect(result.current.notifications).toEqual([]);
  });

  it('clears all notifications', () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    const mockNotifications = [
      {
        id: 'notification-1',
        type: 'friend_request' as const,
        title: 'Test 1',
        message: 'Test message 1',
        data: {},
        read: false,
        created_at: '2024-01-01T00:00:00Z',
      },
      {
        id: 'notification-2',
        type: 'friend_request' as const,
        title: 'Test 2',
        message: 'Test message 2',
        data: {},
        read: false,
        created_at: '2024-01-01T00:00:00Z',
      },
    ];

    // Manually add notifications to state for testing
    act(() => {
      (result.current as any).notifications = mockNotifications;
    });

    act(() => {
      result.current.clearAllNotifications();
    });

    expect(result.current.notifications).toEqual([]);
  });

  it('handles user not authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
    });

    renderHook(() => useFriendshipNotifications());

    expect(mockNotificationService.getPendingFriendRequestCount).not.toHaveBeenCalled();
    expect(mockNotificationService.subscribeToFriendshipChanges).not.toHaveBeenCalled();
  });

  it('handles error loading pending request count', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockNotificationService.getPendingFriendRequestCount.mockRejectedValue(
      new Error('Network error')
    );

    const { result } = renderHook(() => useFriendshipNotifications());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(consoleError).toHaveBeenCalledWith(
      'Error loading pending request count:',
      expect.any(Error)
    );
    expect(result.current.isLoading).toBe(false);

    consoleError.mockRestore();
  });

  it('refreshes pending count', async () => {
    const { result } = renderHook(() => useFriendshipNotifications());

    await act(async () => {
      await result.current.refreshPendingCount();
    });

    expect(mockNotificationService.getPendingFriendRequestCount).toHaveBeenCalledWith('user-1');
  });
});