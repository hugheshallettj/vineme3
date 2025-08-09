import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { EventsScreen } from '../EventsScreen';
import { useAuth } from '../../contexts/AuthContext';
import { eventService } from '../../services/eventService';
import { EventWithDetails } from '../../types';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/eventService');

// Mock Alert
const mockAlert = jest.fn();
(Alert.alert as jest.Mock) = mockAlert;

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockEventService = eventService as jest.Mocked<typeof eventService>;

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
};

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

// Mock events data
const mockEvents: EventWithDetails[] = [
  {
    id: 'event-1',
    title: 'Bible Study',
    description: 'Weekly Bible study session',
    church_id: 'church-1',
    date: '2024-02-15',
    time: '19:00',
    location: 'Church Hall',
    created_by: 'admin-1',
    created_at: '2024-01-01T00:00:00Z',
    creator: {
      id: 'admin-1',
      name: 'Admin User',
      avatar_url: undefined,
    },
    attendee_count: 5,
    user_registration: {
      id: 'reg-1',
      event_id: 'event-1',
      user_id: 'user-1',
      status: 'interested',
      registered_at: '2024-01-01T00:00:00Z',
    },
  },
  {
    id: 'event-2',
    title: 'Prayer Meeting',
    description: 'Community prayer meeting',
    church_id: 'church-1',
    date: '2024-02-20',
    time: '18:30',
    location: 'Prayer Room',
    image_url: 'https://example.com/prayer.jpg',
    created_by: 'admin-1',
    created_at: '2024-01-01T00:00:00Z',
    creator: {
      id: 'admin-1',
      name: 'Admin User',
      avatar_url: undefined,
    },
    attendee_count: 12,
  },
];

describe('EventsScreen', () => {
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
    mockEventService.getEventsByChurch.mockResolvedValue(mockEvents);
  });

  it('renders loading state initially', async () => {
    mockEventService.getEventsByChurch.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<EventsScreen navigation={mockNavigation as any} />);

    expect(screen.getByTestId('activity-indicator')).toBeTruthy();
    expect(screen.getByText('Loading events...')).toBeTruthy();
  });

  it('loads and displays events for user church', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(mockEventService.getEventsByChurch).toHaveBeenCalledWith('church-1');
    });

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
      expect(screen.getByText('Prayer Meeting')).toBeTruthy();
    });
  });

  it('displays event details correctly', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
    });

    // Check event details
    expect(screen.getByText('Weekly Bible study session')).toBeTruthy();
    expect(screen.getByText('Feb 15')).toBeTruthy();
    expect(screen.getByText('7:00 PM')).toBeTruthy();
    expect(screen.getByText('📍 Church Hall')).toBeTruthy();
    expect(screen.getByText('5 attending')).toBeTruthy();
    expect(screen.getAllByText('by Admin User')).toHaveLength(2); // Both events have same creator
  });

  it('shows correct registration status', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Interested')).toBeTruthy(); // For event-1
      expect(screen.getByText('Register')).toBeTruthy(); // For event-2
    });
  });

  it('handles search functionality', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
      expect(screen.getByText('Prayer Meeting')).toBeTruthy();
    });

    const searchInput = screen.getByPlaceholderText('Search events...');
    fireEvent.changeText(searchInput, 'Bible');

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
      expect(screen.queryByText('Prayer Meeting')).toBeNull();
    });
  });

  it('handles date filter functionality', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
    });

    // Open date filter
    const filterButton = screen.getByText('All Events ▼');
    fireEvent.press(filterButton);

    await waitFor(() => {
      expect(screen.getByText('Today')).toBeTruthy();
      expect(screen.getByText('This Week')).toBeTruthy();
      expect(screen.getByText('This Month')).toBeTruthy();
    });

    // Select "Today" filter
    fireEvent.press(screen.getByText('Today'));

    await waitFor(() => {
      expect(screen.getByText('Today ▼')).toBeTruthy();
    });
  });

  it('handles event press', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
    });

    const eventCard = screen.getByText('Bible Study');
    fireEvent.press(eventCard);

    expect(mockNavigation.navigate).toHaveBeenCalledWith('EventDetail', { eventId: 'event-1' });
  });

  it('handles refresh functionality', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByTestId('events-list')).toBeTruthy();
    });

    const eventsList = screen.getByTestId('events-list');
    
    // Simulate pull to refresh by calling onRefresh directly
    const refreshControl = eventsList.props.refreshControl;
    if (refreshControl && refreshControl.props.onRefresh) {
      refreshControl.props.onRefresh();
    }

    await waitFor(() => {
      expect(mockEventService.getEventsByChurch).toHaveBeenCalledTimes(2);
    });
  });

  it('displays empty state when no events', async () => {
    mockEventService.getEventsByChurch.mockResolvedValue([]);

    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('No events available')).toBeTruthy();
      expect(screen.getByText('Check back later for upcoming events')).toBeTruthy();
    });
  });

  it('displays filtered empty state with clear filters option', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
    });

    // Apply search filter that returns no results
    const searchInput = screen.getByPlaceholderText('Search events...');
    fireEvent.changeText(searchInput, 'NonExistentEvent');

    await waitFor(() => {
      expect(screen.getByText('No events found')).toBeTruthy();
      expect(screen.getByText('Try adjusting your search or filters')).toBeTruthy();
      expect(screen.getByText('Clear filters')).toBeTruthy();
    });

    // Test clear filters
    fireEvent.press(screen.getByText('Clear filters'));

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
    });
  });

  it('handles service error gracefully', async () => {
    const errorMessage = 'Network error';
    mockEventService.getEventsByChurch.mockRejectedValue(new Error(errorMessage));

    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Failed to load events. Please try again.',
        [{ text: 'OK' }]
      );
    });
  });

  it('does not load events when user has no church_id', () => {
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

    render(<EventsScreen navigation={mockNavigation as any} />);

    expect(mockEventService.getEventsByChurch).not.toHaveBeenCalled();
  });

  it('formats time correctly', async () => {
    const eventWithMorningTime: EventWithDetails = {
      ...mockEvents[0],
      time: '09:30',
    };
    
    mockEventService.getEventsByChurch.mockResolvedValue([eventWithMorningTime]);

    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('9:30 AM')).toBeTruthy();
    });
  });

  it('renders events list component', async () => {
    render(<EventsScreen navigation={mockNavigation as any} />);

    await waitFor(() => {
      expect(screen.getByText('Bible Study')).toBeTruthy();
    });

    const eventsList = screen.getByTestId('events-list');
    expect(eventsList).toBeTruthy();
  });
});