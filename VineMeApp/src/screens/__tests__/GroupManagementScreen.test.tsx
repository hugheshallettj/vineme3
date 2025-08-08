import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert, Share } from 'react-native';
import { GroupManagementScreen } from '../GroupManagementScreen';
import { useAuth } from '../../contexts/AuthContext';
import { groupService } from '../../services/groupService';
import { GroupWithDetails, GroupMembershipWithUser } from '../../types';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/groupService');
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({
    params: { groupId: 'test-group-id' },
  }),
  useNavigation: () => ({
    goBack: jest.fn(),
  }),
}));

// Mock React Native modules
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  RefreshControl: 'RefreshControl',
  StyleSheet: {
    create: (styles: any) => styles,
    flatten: (styles: any) => styles,
  },
  Alert: {
    alert: jest.fn(),
  },
  Share: {
    share: jest.fn(),
  },
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockGroupService = groupService as jest.Mocked<typeof groupService>;

describe('GroupManagementScreen', () => {
  const mockUser = {
    id: 'user-1',
    email: 'leader@test.com',
    name: 'Test Leader',
    church_id: 'church-1',
    role: 'member' as const,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
  };

  const mockGroup: GroupWithDetails = {
    id: 'test-group-id',
    title: 'Test Bible Study',
    description: 'A test group',
    church_id: 'church-1',
    leader_id: 'user-1',
    meeting_day: 'Wednesday',
    meeting_time: '7:00 PM',
    location: 'Church Hall',
    status: 'active',
    created_at: '2023-01-01T00:00:00Z',
    leader: {
      id: 'user-1',
      name: 'Test Leader',
      avatar_url: null,
    },
    member_count: 5,
    is_member: true,
    membership_status: 'approved',
  };

  const mockMembers: GroupMembershipWithUser[] = [
    {
      id: 'membership-1',
      group_id: 'test-group-id',
      user_id: 'user-1',
      status: 'approved',
      role: 'leader',
      joined_at: '2023-01-01T00:00:00Z',
      user: {
        id: 'user-1',
        name: 'Test Leader',
        email: 'leader@test.com',
        avatar_url: null,
      },
    },
    {
      id: 'membership-2',
      group_id: 'test-group-id',
      user_id: 'user-2',
      status: 'approved',
      role: 'member',
      joined_at: '2023-01-02T00:00:00Z',
      user: {
        id: 'user-2',
        name: 'Test Member',
        email: 'member@test.com',
        avatar_url: null,
      },
    },
  ];

  const mockPendingRequests: GroupMembershipWithUser[] = [
    {
      id: 'membership-3',
      group_id: 'test-group-id',
      user_id: 'user-3',
      status: 'pending',
      role: 'member',
      joined_at: '2023-01-03T00:00:00Z',
      user: {
        id: 'user-3',
        name: 'Pending User',
        email: 'pending@test.com',
        avatar_url: null,
      },
    },
  ];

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

    mockGroupService.getGroupById.mockResolvedValue(mockGroup);
    mockGroupService.getGroupMembers.mockResolvedValue(mockMembers);
    mockGroupService.getPendingMembershipRequests.mockResolvedValue(mockPendingRequests);
    mockGroupService.getGroupReferralMessage.mockReturnValue('Test referral message');
  });

  it('renders loading state initially', () => {
    render(<GroupManagementScreen />);
    
    expect(screen.getByText('Loading group management...')).toBeTruthy();
  });

  it('renders group management interface for group leader', async () => {
    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Manage Test Bible Study')).toBeTruthy();
    });

    expect(screen.getByText('Group Leader Tools')).toBeTruthy();
    expect(screen.getByText('Share Group')).toBeTruthy();
    expect(screen.getByText('Pending Requests (1)')).toBeTruthy();
    expect(screen.getByText('Current Members (2)')).toBeTruthy();
  });

  it('displays pending requests correctly', async () => {
    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Pending User')).toBeTruthy();
    });

    expect(screen.getByText('pending@test.com')).toBeTruthy();
    expect(screen.getByText('Approve')).toBeTruthy();
    expect(screen.getByText('Reject')).toBeTruthy();
  });

  it('displays current members correctly', async () => {
    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Leader')).toBeTruthy();
      expect(screen.getByText('Test Member')).toBeTruthy();
    });

    expect(screen.getByText('Group Leader')).toBeTruthy();
    expect(screen.getByText('Member')).toBeTruthy();
  });

  it('handles approve request correctly', async () => {
    mockGroupService.updateMembershipStatus.mockResolvedValue({
      id: 'membership-3',
      group_id: 'test-group-id',
      user_id: 'user-3',
      status: 'approved',
      role: 'member',
      joined_at: '2023-01-03T00:00:00Z',
    });

    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Approve')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Approve'));

    // Check if confirmation alert is shown
    expect(Alert.alert).toHaveBeenCalledWith(
      'Approve Request',
      "Are you sure you want to approve Pending User's request to join this group?",
      expect.any(Array)
    );
  });

  it('handles reject request correctly', async () => {
    mockGroupService.updateMembershipStatus.mockResolvedValue({
      id: 'membership-3',
      group_id: 'test-group-id',
      user_id: 'user-3',
      status: 'rejected',
      role: 'member',
      joined_at: '2023-01-03T00:00:00Z',
    });

    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Reject')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Reject'));

    // Check if confirmation alert is shown
    expect(Alert.alert).toHaveBeenCalledWith(
      'Reject Request',
      "Are you sure you want to reject Pending User's request to join this group?",
      expect.any(Array)
    );
  });

  it('handles share group functionality', async () => {
    (Share.share as jest.Mock).mockResolvedValue({ action: 'sharedAction' });

    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Share Group')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Share Group'));

    await waitFor(() => {
      expect(mockGroupService.getGroupReferralMessage).toHaveBeenCalledWith(mockGroup);
      expect(Share.share).toHaveBeenCalledWith({
        message: 'Test referral message',
        title: 'Join Test Bible Study',
      });
    });
  });

  it('shows error when user is not group leader', async () => {
    mockUseAuth.mockReturnValue({
      user: { ...mockUser, id: 'different-user' },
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

    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('You do not have permission to manage this group')).toBeTruthy();
    });
  });

  it('handles service errors gracefully', async () => {
    mockGroupService.getGroupById.mockRejectedValue(new Error('Service error'));

    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Failed to load group data. Please try again.'
      );
    });
  });

  it('displays group statistics correctly', async () => {
    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Group Statistics')).toBeTruthy();
    });

    expect(screen.getByText('2')).toBeTruthy(); // Total Members
    expect(screen.getByText('Total Members')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy(); // Pending Requests
    expect(screen.getByText('Pending Requests')).toBeTruthy();
  });

  it('handles refresh functionality', async () => {
    render(<GroupManagementScreen />);
    
    await waitFor(() => {
      expect(screen.getByText('Manage Test Bible Study')).toBeTruthy();
    });

    // Since we can't easily test RefreshControl, we'll just verify the data loading functions are called
    expect(mockGroupService.getGroupById).toHaveBeenCalledWith('test-group-id');
    expect(mockGroupService.getGroupMembers).toHaveBeenCalledWith('test-group-id');
    expect(mockGroupService.getPendingMembershipRequests).toHaveBeenCalledWith('test-group-id');
  });
});