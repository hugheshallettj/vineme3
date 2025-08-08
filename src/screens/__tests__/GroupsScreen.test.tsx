import React from 'react';
import { render, waitFor, screen } from '@testing-library/react-native';
import { GroupsScreen } from '../GroupsScreen';
import { useAuth } from '../../contexts/AuthContext';
import { groupService } from '../../services/groupService';
import { GroupWithDetails } from '../../types';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/groupService');
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockGroupService = groupService as jest.Mocked<typeof groupService>;

// Mock data
const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  church_id: 'church-1',
  role: 'member' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const mockGroups: GroupWithDetails[] = [
  {
    id: 'group-1',
    title: 'Young Adults Bible Study',
    description: 'A group for young adults to study the Bible together',
    church_id: 'church-1',
    leader_id: 'leader-1',
    meeting_day: 'Wednesday',
    meeting_time: '7:00 PM',
    location: 'Room 101',
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    leader: {
      id: 'leader-1',
      name: 'John Doe',
      avatar_url: undefined,
    },
    member_count: 8,
    is_member: false,
    membership_status: undefined,
  },
  {
    id: 'group-2',
    title: 'Couples Study Group',
    description: 'Bible study for married couples',
    church_id: 'church-1',
    leader_id: 'leader-2',
    meeting_day: 'Friday',
    meeting_time: '6:30 PM',
    location: 'Fellowship Hall',
    whatsapp_link: 'https://chat.whatsapp.com/test',
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    leader: {
      id: 'leader-2',
      name: 'Jane Smith',
      avatar_url: undefined,
    },
    member_count: 12,
    is_member: true,
    membership_status: 'approved',
  },
];

describe('GroupsScreen', () => {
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

    mockGroupService.getGroupsByChurch.mockResolvedValue(mockGroups);
  });

  it('renders loading state initially', async () => {
    mockGroupService.getGroupsByChurch.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve(mockGroups), 100))
    );

    render(<GroupsScreen />);

    expect(screen.getByText('Loading groups...')).toBeTruthy();

    await waitFor(() => {
      expect(screen.queryByText('Loading groups...')).toBeNull();
    });
  });

  it('loads and displays groups on mount', async () => {
    render(<GroupsScreen />);

    await waitFor(() => {
      expect(mockGroupService.getGroupsByChurch).toHaveBeenCalledWith(
        'church-1',
        { church_id: 'church-1', status: 'active' }
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Young Adults Bible Study')).toBeTruthy();
    });

    expect(screen.getByText('Couples Study Group')).toBeTruthy();
  });

  it('displays group information correctly', async () => {
    render(<GroupsScreen />);

    await waitFor(() => {
      expect(screen.getByText('Young Adults Bible Study')).toBeTruthy();
    });

    // Check group details
    await waitFor(() => {
      expect(screen.getByText('A group for young adults to study the Bible together')).toBeTruthy();
      expect(screen.getByText('Wednesdays at 7:00 PM')).toBeTruthy();
      expect(screen.getByText('Room 101')).toBeTruthy();
      expect(screen.getByText('Led by John Doe')).toBeTruthy();
      expect(screen.getByText('8 members')).toBeTruthy();
    });
  });

  it('shows correct membership status', async () => {
    render(<GroupsScreen />);

    await waitFor(() => {
      expect(screen.getByText('Young Adults Bible Study')).toBeTruthy();
    });

    // Check membership status
    await waitFor(() => {
      expect(screen.getByText('Join')).toBeTruthy(); // Not a member
      expect(screen.getByText('Joined')).toBeTruthy(); // Is a member
    });
  });

  it('shows empty state when no groups are available', async () => {
    mockGroupService.getGroupsByChurch.mockResolvedValue([]);

    render(<GroupsScreen />);

    await waitFor(() => {
      expect(screen.getByText('No groups available')).toBeTruthy();
      expect(screen.getByText('Check back later for new groups')).toBeTruthy();
    });
  });

  it('does not load groups if user has no church_id', () => {
    mockUseAuth.mockReturnValue({
      user: { ...mockUser, church_id: '' },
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

    render(<GroupsScreen />);

    expect(mockGroupService.getGroupsByChurch).not.toHaveBeenCalled();
  });
});