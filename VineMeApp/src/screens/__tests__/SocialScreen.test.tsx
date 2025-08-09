import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SocialScreen } from '../SocialScreen';
import { useAuth } from '../../contexts/AuthContext';
import { friendshipService } from '../../services/friendshipService';
import { useFriendshipNotifications } from '../../hooks/useFriendshipNotifications';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/friendshipService');
jest.mock('../../hooks/useFriendshipNotifications');

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockFriendshipService = friendshipService as jest.Mocked<typeof friendshipService>;
const mockUseFriendshipNotifications = useFriendshipNotifications as jest.MockedFunction<typeof useFriendshipNotifications>;

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock user data
const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  church_id: 'church-1',
  role: 'member' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const mockFriend = {
  id: 'friend-1',
  email: 'friend@example.com',
  name: 'Friend User',
  church_id: 'church-1',
  role: 'member' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const mockPendingRequest = {
  id: 'request-1',
  requester_id: 'requester-1',
  addressee_id: 'user-1',
  status: 'pending' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  requester: {
    id: 'requester-1',
    name: 'Requester User',
  },
  addressee: {
    id: 'user-1',
    name: 'Test User',
  },
};

const mockSearchResult = {
  user: {
    id: 'search-1',
    name: 'Search User',
    email: 'search@example.com',
    church_id: 'church-1',
  },
  friendship_status: 'none' as const,
};

describe('SocialScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
    });

    mockUseFriendshipNotifications.mockReturnValue({
      notifications: [],
      pendingRequestCount: 1,
      isLoading: false,
      updatePendingRequestCount: jest.fn(),
      clearNotification: jest.fn(),
      clearAllNotifications: jest.fn(),
      refreshPendingCount: jest.fn(),
    });

    // Mock service methods
    mockFriendshipService.getUserFriends.mockResolvedValue([mockFriend]);
    mockFriendshipService.getPendingFriendRequests.mockResolvedValue([mockPendingRequest]);
    mockFriendshipService.getSentFriendRequests.mockResolvedValue([]);
    mockFriendshipService.searchPotentialFriends.mockResolvedValue([mockSearchResult]);
    mockFriendshipService.validateFriendRequest.mockResolvedValue({ canSend: true });
  });

  it('renders correctly with initial state', async () => {
    render(<SocialScreen />);

    // Wait for data to load first
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Check if tabs are rendered with correct counts
    expect(screen.getByText('Friends (1)')).toBeTruthy();
    expect(screen.getByText('Requests (1)')).toBeTruthy();
    expect(screen.getByText('Search')).toBeTruthy();
  });

  it('loads social data on mount', async () => {
    render(<SocialScreen />);

    await waitFor(() => {
      expect(mockFriendshipService.getUserFriends).toHaveBeenCalledWith('user-1');
      expect(mockFriendshipService.getPendingFriendRequests).toHaveBeenCalledWith('user-1');
      expect(mockFriendshipService.getSentFriendRequests).toHaveBeenCalledWith('user-1');
    });
  });

  it('switches between tabs correctly', async () => {
    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (1)'));
    
    await waitFor(() => {
      expect(screen.getByText('Pending Requests (1)')).toBeTruthy();
      expect(screen.getByText('Requester User')).toBeTruthy();
    });

    // Switch to search tab
    fireEvent.press(screen.getByText('Search'));
    
    expect(screen.getByPlaceholderText('Search for people...')).toBeTruthy();
    expect(screen.getByText('Start typing to search')).toBeTruthy();
  });

  it('handles friend search correctly', async () => {
    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to search tab
    fireEvent.press(screen.getByText('Search'));

    // Type in search input
    const searchInput = screen.getByPlaceholderText('Search for people...');
    fireEvent.changeText(searchInput, 'Search User');

    // Wait for search to complete
    await waitFor(() => {
      expect(mockFriendshipService.searchPotentialFriends).toHaveBeenCalledWith(
        'Search User',
        'user-1',
        'church-1'
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Search User')).toBeTruthy();
      expect(screen.getByText('Add Friend')).toBeTruthy();
    });
  });

  it('sends friend request correctly', async () => {
    mockFriendshipService.sendFriendRequest.mockResolvedValue({
      id: 'new-request',
      requester_id: 'user-1',
      addressee_id: 'search-1',
      status: 'pending',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    });

    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to search tab and search
    fireEvent.press(screen.getByText('Search'));
    const searchInput = screen.getByPlaceholderText('Search for people...');
    fireEvent.changeText(searchInput, 'Search User');

    await waitFor(() => {
      expect(screen.getByText('Add Friend')).toBeTruthy();
    });

    // Send friend request
    fireEvent.press(screen.getByText('Add Friend'));

    await waitFor(() => {
      expect(mockFriendshipService.sendFriendRequest).toHaveBeenCalledWith({
        addressee_id: 'search-1',
      });
      expect(Alert.alert).toHaveBeenCalledWith('Success', 'Friend request sent successfully!');
    });
  });

  it('accepts friend request correctly', async () => {
    mockFriendshipService.respondToFriendRequest.mockResolvedValue({
      id: 'request-1',
      requester_id: 'requester-1',
      addressee_id: 'user-1',
      status: 'accepted',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    });

    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Accept')).toBeTruthy();
    });

    // Accept friend request
    fireEvent.press(screen.getByText('Accept'));

    await waitFor(() => {
      expect(mockFriendshipService.respondToFriendRequest).toHaveBeenCalledWith({
        friendship_id: 'request-1',
        status: 'accepted',
      });
      expect(Alert.alert).toHaveBeenCalledWith('Success', 'Friend request accepted!');
    });
  });

  it('rejects friend request correctly', async () => {
    mockFriendshipService.respondToFriendRequest.mockResolvedValue({
      id: 'request-1',
      requester_id: 'requester-1',
      addressee_id: 'user-1',
      status: 'rejected',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    });

    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Reject')).toBeTruthy();
    });

    // Reject friend request
    fireEvent.press(screen.getByText('Reject'));

    await waitFor(() => {
      expect(mockFriendshipService.respondToFriendRequest).toHaveBeenCalledWith({
        friendship_id: 'request-1',
        status: 'rejected',
      });
      expect(Alert.alert).toHaveBeenCalledWith('Success', 'Friend request rejected.');
    });
  });

  it('removes friend with confirmation', async () => {
    // Mock Alert.alert to simulate user confirmation
    (Alert.alert as jest.Mock).mockImplementation((title, message, buttons) => {
      // Simulate user pressing "Remove" button
      if (buttons && buttons[1] && buttons[1].onPress) {
        buttons[1].onPress();
      }
    });

    mockFriendshipService.removeFriendshipByUsers.mockResolvedValue();

    render(<SocialScreen />);

    await waitFor(() => {
      expect(screen.getByText('Remove')).toBeTruthy();
    });

    // Remove friend
    fireEvent.press(screen.getByText('Remove'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Remove Friend',
        'Are you sure you want to remove this friend?',
        expect.any(Array)
      );
      expect(mockFriendshipService.removeFriendshipByUsers).toHaveBeenCalledWith(
        'user-1',
        'friend-1'
      );
    });
  });

  it('handles empty states correctly', async () => {
    // Mock empty responses
    mockFriendshipService.getUserFriends.mockResolvedValue([]);
    mockFriendshipService.getPendingFriendRequests.mockResolvedValue([]);
    mockFriendshipService.getSentFriendRequests.mockResolvedValue([]);
    
    // Mock empty notification state
    mockUseFriendshipNotifications.mockReturnValue({
      notifications: [],
      pendingRequestCount: 0,
      isLoading: false,
      updatePendingRequestCount: jest.fn(),
      clearNotification: jest.fn(),
      clearAllNotifications: jest.fn(),
      refreshPendingCount: jest.fn(),
    });

    render(<SocialScreen />);

    await waitFor(() => {
      expect(screen.getByText('No friends yet')).toBeTruthy();
      expect(screen.getByText('Search for people to connect with!')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (0)'));

    await waitFor(() => {
      expect(screen.getByText('No pending requests')).toBeTruthy();
      expect(screen.getByText('Friend requests will appear here')).toBeTruthy();
    });
  });

  it('handles search with short query', async () => {
    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to search tab
    fireEvent.press(screen.getByText('Search'));

    // Type short query
    const searchInput = screen.getByPlaceholderText('Search for people...');
    fireEvent.changeText(searchInput, 'a');

    // Should show instruction message
    expect(screen.getByText('Start typing to search')).toBeTruthy();
    expect(screen.getByText('Enter at least 2 characters to find people')).toBeTruthy();

    // Should not call search service
    expect(mockFriendshipService.searchPotentialFriends).not.toHaveBeenCalled();
  });

  it('handles errors gracefully', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    mockFriendshipService.getUserFriends.mockRejectedValue(new Error('Network error'));

    render(<SocialScreen />);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Failed to load social data. Please try again.'
      );
      expect(consoleError).toHaveBeenCalledWith(
        'Error loading social data:',
        expect.any(Error)
      );
    });

    consoleError.mockRestore();
  });

  it('renders user avatars correctly', async () => {
    const friendWithAvatar = {
      ...mockFriend,
      avatar_url: 'https://example.com/avatar.jpg',
    };

    mockFriendshipService.getUserFriends.mockResolvedValue([friendWithAvatar]);

    render(<SocialScreen />);

    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Should render image for user with avatar_url
    // Note: In a real test, you might want to check for Image component props
  });

  it('renders user initials when no avatar', async () => {
    render(<SocialScreen />);

    await waitFor(() => {
      expect(screen.getByText('FU')).toBeTruthy(); // Friend User initials
    });
  });

  it('validates friend request before sending', async () => {
    mockFriendshipService.validateFriendRequest.mockResolvedValue({
      canSend: false,
      reason: 'You are already friends with this user',
    });

    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to search tab and search
    fireEvent.press(screen.getByText('Search'));
    const searchInput = screen.getByPlaceholderText('Search for people...');
    fireEvent.changeText(searchInput, 'Search User');

    await waitFor(() => {
      expect(screen.getByText('Add Friend')).toBeTruthy();
    });

    // Try to send friend request
    fireEvent.press(screen.getByText('Add Friend'));

    await waitFor(() => {
      expect(mockFriendshipService.validateFriendRequest).toHaveBeenCalledWith('search-1');
      expect(Alert.alert).toHaveBeenCalledWith(
        'Cannot Send Request',
        'You are already friends with this user'
      );
      expect(mockFriendshipService.sendFriendRequest).not.toHaveBeenCalled();
    });
  });

  it('shows notification badge for pending requests', async () => {
    mockUseFriendshipNotifications.mockReturnValue({
      notifications: [],
      pendingRequestCount: 3,
      isLoading: false,
      updatePendingRequestCount: jest.fn(),
      clearNotification: jest.fn(),
      clearAllNotifications: jest.fn(),
      refreshPendingCount: jest.fn(),
    });

    render(<SocialScreen />);

    await waitFor(() => {
      expect(screen.getByText('3')).toBeTruthy(); // Badge count
    });
  });

  it('shows batch accept button when multiple pending requests', async () => {
    const multiplePendingRequests = [
      mockPendingRequest,
      {
        ...mockPendingRequest,
        id: 'request-2',
        requester: {
          id: 'requester-2',
          name: 'Another Requester',
        },
      },
    ];

    mockFriendshipService.getPendingFriendRequests.mockResolvedValue(multiplePendingRequests);

    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Accept All')).toBeTruthy();
    });
  });

  it('handles batch accept all requests', async () => {
    const multiplePendingRequests = [
      mockPendingRequest,
      {
        ...mockPendingRequest,
        id: 'request-2',
        requester: {
          id: 'requester-2',
          name: 'Another Requester',
        },
      },
    ];

    mockFriendshipService.getPendingFriendRequests.mockResolvedValue(multiplePendingRequests);
    mockFriendshipService.batchRespondToFriendRequests.mockResolvedValue({
      successful: ['request-1', 'request-2'],
      failed: [],
    });

    // Mock Alert.alert to simulate user confirmation
    (Alert.alert as jest.Mock).mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1] && buttons[1].onPress) {
        buttons[1].onPress();
      }
    });

    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Accept All')).toBeTruthy();
    });

    // Press Accept All
    fireEvent.press(screen.getByText('Accept All'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Accept All Requests',
        'Are you sure you want to accept all 2 friend requests?',
        expect.any(Array)
      );
      expect(mockFriendshipService.batchRespondToFriendRequests).toHaveBeenCalledWith([
        { friendship_id: 'request-1', status: 'accepted' },
        { friendship_id: 'request-2', status: 'accepted' },
      ]);
    });
  });

  it('shows loading states for actions', async () => {
    render(<SocialScreen />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Accept')).toBeTruthy();
    });

    // Mock a slow response to test loading state
    mockFriendshipService.respondToFriendRequest.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    // Press Accept button
    fireEvent.press(screen.getByText('Accept'));

    // Should show loading indicator (ActivityIndicator component)
    await waitFor(() => {
      expect(screen.getAllByTestId('activity-indicator')).toHaveLength(2);
    });
  });

  it('handles partial batch operation failures', async () => {
    const multiplePendingRequests = [
      mockPendingRequest,
      {
        ...mockPendingRequest,
        id: 'request-2',
        requester: {
          id: 'requester-2',
          name: 'Another Requester',
        },
      },
    ];

    mockFriendshipService.getPendingFriendRequests.mockResolvedValue(multiplePendingRequests);
    mockFriendshipService.batchRespondToFriendRequests.mockResolvedValue({
      successful: ['request-1'],
      failed: [{ friendship_id: 'request-2', error: 'Request already processed' }],
    });

    // Mock Alert.alert to simulate user confirmation
    (Alert.alert as jest.Mock).mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1] && buttons[1].onPress) {
        buttons[1].onPress();
      }
    });

    render(<SocialScreen />);

    // Wait for initial load and switch to requests tab
    await waitFor(() => {
      expect(screen.getByText('Friend User')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Accept All')).toBeTruthy();
    });

    // Press Accept All
    fireEvent.press(screen.getByText('Accept All'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Partial Success',
        '1 requests accepted, 1 failed.'
      );
    });
  });
});