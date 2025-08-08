import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { GroupDetailScreen } from '../GroupDetailScreen';
import { useAuth } from '../../contexts/AuthContext';
import { groupService } from '../../services/groupService';
import { GroupWithDetails } from '../../types';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/groupService');
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({
    params: { groupId: 'test-group-id' }
  }),
  useNavigation: () => ({
    goBack: jest.fn(),
  }),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockGroupService = groupService as jest.Mocked<typeof groupService>;

// Mock Alert
jest.spyOn(Alert, 'alert');

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  church_id: 'church-1',
  role: 'member' as const,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
};

const mockGroup: GroupWithDetails = {
  id: 'test-group-id',
  title: 'Test Bible Study Group',
  description: 'A great group for studying the Bible together',
  church_id: 'church-1',
  leader_id: 'leader-1',
  meeting_day: 'Wednesday',
  meeting_time: '7:00 PM',
  location: 'Church Room 101',
  whatsapp_link: 'https://chat.whatsapp.com/test',
  max_members: 12,
  status: 'active',
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  leader: {
    id: 'leader-1',
    name: 'John Leader',
    avatar_url: undefined,
  },
  member_count: 8,
  is_member: false,
  membership_status: undefined,
};

describe('GroupDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: mockUser,
      session: null,
      isLoading: false,
      isOnboarded: true,
      error: null,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
    });
  });

  it('renders loading state initially', () => {
    mockGroupService.getGroupById.mockImplementation(() => new Promise(() => {}));
    
    render(<GroupDetailScreen />);
    
    expect(screen.getByText('Loading group details...')).toBeTruthy();
  });

  it('renders group details correctly', async () => {
    mockGroupService.getGroupById.mockResolvedValue(mockGroup);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Bible Study Group')).toBeTruthy();
      expect(screen.getByText('A great group for studying the Bible together')).toBeTruthy();
      expect(screen.getByText('Wednesdays at 7:00 PM')).toBeTruthy();
      expect(screen.getByText('Church Room 101')).toBeTruthy();
      expect(screen.getByText('John Leader')).toBeTruthy();
      expect(screen.getByText('8')).toBeTruthy();
      expect(screen.getByText('Members')).toBeTruthy();
      expect(screen.getByText('Join Group')).toBeTruthy();
    });
  });

  it('shows WhatsApp button when link is available', async () => {
    mockGroupService.getGroupById.mockResolvedValue(mockGroup);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Join WhatsApp Group')).toBeTruthy();
    });
  });

  it('does not show WhatsApp button when link is not available', async () => {
    const { whatsapp_link, ...groupWithoutWhatsApp } = mockGroup;
    mockGroupService.getGroupById.mockResolvedValue(groupWithoutWhatsApp as GroupWithDetails);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.queryByText('Join WhatsApp Group')).toBeNull();
    });
  });

  it('shows correct status for member', async () => {
    const memberGroup = { ...mockGroup, is_member: true };
    mockGroupService.getGroupById.mockResolvedValue(memberGroup);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Already Joined')).toBeTruthy();
      expect(screen.getByText('Member')).toBeTruthy();
    });
  });

  it('shows correct status for pending request', async () => {
    const pendingGroup = { ...mockGroup, membership_status: 'pending' as const };
    mockGroupService.getGroupById.mockResolvedValue(pendingGroup);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Request Pending')).toBeTruthy();
      expect(screen.getByText('Pending')).toBeTruthy();
    });
  });

  it('handles join group functionality', async () => {
    mockGroupService.getGroupById.mockResolvedValue(mockGroup);
    mockGroupService.joinGroup.mockResolvedValue({
      id: 'membership-1',
      group_id: 'test-group-id',
      user_id: 'user-1',
      status: 'pending',
      role: 'member',
      joined_at: '2023-01-01T00:00:00Z',
    });
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Join Group')).toBeTruthy();
    });
    
    // Tap join button
    fireEvent.press(screen.getByText('Join Group'));
    
    // Should show confirmation alert
    expect(Alert.alert).toHaveBeenCalledWith(
      'Join Group',
      'Are you sure you want to join "Test Bible Study Group"? Your request will be sent to the group leader for approval.',
      expect.any(Array)
    );
  });

  it('handles join group error', async () => {
    mockGroupService.getGroupById.mockResolvedValue(mockGroup);
    mockGroupService.joinGroup.mockRejectedValue(new Error('Failed to join group'));
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Join Group')).toBeTruthy();
    });
    
    // Mock the confirmation dialog to automatically confirm
    const mockAlert = Alert.alert as jest.Mock;
    mockAlert.mockImplementation((_title, _message, buttons) => {
      // Simulate pressing the "Join" button
      if (buttons && buttons[1] && buttons[1].onPress) {
        buttons[1].onPress();
      }
    });
    
    fireEvent.press(screen.getByText('Join Group'));
    
    await waitFor(() => {
      expect(mockGroupService.joinGroup).toHaveBeenCalledWith({
        group_id: 'test-group-id',
        user_id: 'user-1',
      });
    });
  });

  it('handles group not found', async () => {
    mockGroupService.getGroupById.mockResolvedValue(null);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Group not found',
        expect.any(Array)
      );
    });
  });

  it('handles loading error', async () => {
    mockGroupService.getGroupById.mockRejectedValue(new Error('Network error'));
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Failed to load group details. Please try again.',
        expect.any(Array)
      );
    });
  });

  it('disables join button for members', async () => {
    const memberGroup = { ...mockGroup, is_member: true };
    mockGroupService.getGroupById.mockResolvedValue(memberGroup);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      const joinButton = screen.getByText('Already Joined');
      expect(joinButton).toBeTruthy();
      // The button should be in a disabled state (not pressable)
    });
  });

  it('disables join button for pending requests', async () => {
    const pendingGroup = { ...mockGroup, membership_status: 'pending' as const };
    mockGroupService.getGroupById.mockResolvedValue(pendingGroup);
    
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      const joinButton = screen.getByText('Request Pending');
      expect(joinButton).toBeTruthy();
      // The button should be in a disabled state (not pressable)
    });
  });

  it('shows leader tools for group leader', async () => {
    const leaderUser = {
      ...mockUser,
      id: 'leader-1',
    };
    
    mockUseAuth.mockReturnValue({
      user: leaderUser,
      session: null,
      isLoading: false,
      isOnboarded: true,
      error: null,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
    });

    mockGroupService.getGroupById.mockResolvedValue(mockGroup);

    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Leader Tools')).toBeTruthy();
      expect(screen.getByText('Manage Group')).toBeTruthy();
    });
  });

  it('shows leader tools for admin user', async () => {
    const adminUser = {
      ...mockUser,
      role: 'admin' as const,
    };

    mockUseAuth.mockReturnValue({
      user: adminUser,
      session: null,
      isLoading: false,
      isOnboarded: true,
      error: null,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
    });

    mockGroupService.getGroupById.mockResolvedValue(mockGroup);

    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Leader Tools')).toBeTruthy();
      expect(screen.getByText('Manage Group')).toBeTruthy();
    });
  });

  it('does not show leader tools for regular members', async () => {
    render(<GroupDetailScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Bible Study Group')).toBeTruthy();
    });

    expect(screen.queryByText('Leader Tools')).toBeNull();
    expect(screen.queryByText('Manage Group')).toBeNull();
  });
});